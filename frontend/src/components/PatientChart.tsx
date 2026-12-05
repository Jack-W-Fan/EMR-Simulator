import { useRef, useState } from 'react';
import { api } from '../api';
import { useAuth } from '../hooks/useAuth';
import { usePatient } from '../hooks/usePatient';
import type { FullPatient } from '../types';
import { generateAddendumDocx, generateReportDocx } from '../lib/report';
import { Modal, statusStyle, useAlert, useConfirm, usePrompt } from './ui';
import { EncounterForm } from './EncounterForm';
import { NursingPanel } from './NursingPanel';
import { MedsPanel } from './MedsPanel';
import { AllergiesPanel } from './AllergiesPanel';
import { LabsPanel } from './LabsPanel';
import { ImagingPanel } from './ImagingPanel';
import { StudiesPanel } from './StudiesPanel';
import { OrdersPanel } from './OrdersPanel';
import { ConsultsPanel } from './ConsultsPanel';
import { ProblemsPanel } from './ProblemsPanel';
import { ProfileForm } from './ProfileForm';
import { Interview } from './Interview';

// Section tabs — labels, icons and order match main's emr.html exactly.
const SECTIONS = [
  { id: 'note', label: 'Note', icon: 'ti-notes' },
  { id: 'nursing', label: 'Nursing', icon: 'ti-stethoscope' },
  { id: 'meds', label: 'Medications', icon: 'ti-pill' },
  { id: 'allergies', label: 'Allergies', icon: 'ti-alert-triangle' },
  { id: 'labs', label: 'Lab Results', icon: 'ti-test-pipe' },
  { id: 'imaging', label: 'Imaging', icon: 'ti-photo-scan' },
  { id: 'studies', label: 'Studies', icon: 'ti-report-search' },
  { id: 'orders', label: 'Orders', icon: 'ti-clipboard-plus' },
  { id: 'consults', label: 'Consultations', icon: 'ti-users' },
  { id: 'problems', label: 'Problems', icon: 'ti-list-check' },
];

export function PatientChart({ mr, onBack }: { mr: string; onBack: () => void }) {
  const { user, logout } = useAuth();
  const { patient: loaded, loading, locked, notFound, error, verifyPassword, refresh } = usePatient(mr);

  const [section, setSection] = useState('note');
  const [status, setStatus] = useState<string | null>(null);
  const [pw, setPw] = useState('');
  const [pwError, setPwError] = useState('');
  const [showProfile, setShowProfile] = useState(false);
  const [interviewOpen, setInterviewOpen] = useState(false);
  const [editPatient, setEditPatient] = useState(false);
  const [editEncounter, setEditEncounter] = useState(false);
  // Main enables the Add Addendum button only after a report has been generated.
  const [addendumEnabled, setAddendumEnabled] = useState(false);
  const [addendumOpen, setAddendumOpen] = useState(false);
  const [addendumText, setAddendumText] = useState('');
  const picInputRef = useRef<HTMLInputElement>(null);
  // Dialog primitives — replace native alert/confirm/prompt popups.
  const alerts = useAlert();
  const conf = useConfirm();
  const prompts = usePrompt('Change Status');

  const patient = loaded;
  const effStatus = status ?? patient?.status ?? null;
  const isAdmin = user?.role === 'admin';
  const signedBy = user?.displayName || user?.email || 'Dr. Unknown';

  const changeStatus = async (s: string) => {
    setStatus(s);
    try {
      await api(`/api/patients/${encodeURIComponent(mr)}/status`, { method: 'PUT', body: { status: s } });
    } catch (e) {
      setStatus(null);
    }
  };

  const handleVerify = async () => {
    setPwError('');
    try {
      await verifyPassword(pw);
      setPw('');
    } catch (e) {
      setPwError(e instanceof Error ? e.message : 'Incorrect password');
    }
  };

  const handleDelete = async () => {
    if (!patient) return;
    const isAdmin = user?.role === 'admin';
    if (!isAdmin && !patient.is_generated) {
      alerts.show('Cannot delete seed/demo patients. Only AI-generated cases can be deleted by non-admin users.');
      return;
    }
    if (!(await conf.confirm(`Are you sure you want to delete ${patient.name || 'this patient'}?`))) return;
    try {
      const path = isAdmin
        ? `/api/patients/${encodeURIComponent(mr)}`
        : `/api/patients/${encodeURIComponent(mr)}/generate-only`;
      await api(path, { method: 'DELETE' });
      onBack();
    } catch (e) {
      alerts.show(e instanceof Error ? e.message : 'Error deleting patient');
    }
  };

  if (loading) return <div className="screen-loading">Loading…</div>;

  if (notFound) {
    return (
      <div className="screen-loading">
        Patient not found. <button onClick={onBack}>Back to schedule</button>
      </div>
    );
  }
  if (error) return <div className="screen-loading">{error}</div>;

  if (locked) {
    return (
      <div className="emr-page">
        <nav className="nav-bar">
          <button className="nav-item" onClick={onBack}>
            <i className="ti ti-arrow-left" /> Schedule
          </button>
          <div className="nav-title">Patient Record</div>
        </nav>
        <div className="password-prompt">
          <h2>
            <i className="ti ti-lock" /> Enter Patient Password
          </h2>
          <p>This patient record is password-protected.</p>
          <input
            type="password"
            value={pw}
            onChange={(e) => setPw(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleVerify()}
            placeholder="Password"
            autoFocus
          />
          {pwError && <div className="status-message" style={{ color: 'var(--red-text)' }}>{pwError}</div>}
          <div className="modal-actions">
            <button className="btn btn-outline" onClick={onBack}>
              Back
            </button>
            <button className="btn btn-blue" onClick={handleVerify}>Unlock</button>
          </div>
        </div>
      </div>
    );
  }

  if (!patient) return null;

  const handleGenerateReport = async () => {
    const confirmed = await conf.confirm('Generate the physician note report as a DOCX file?');
    if (!confirmed) return;
    try {
      await generateReportDocx(patient, signedBy);
      setAddendumEnabled(true);
    } catch (e) {
      alerts.show('Error generating report: ' + (e instanceof Error ? e.message : e));
    }
  };

  const openAddendum = () => {
    if (!addendumEnabled) {
      alerts.show('Please generate the report first before adding an addendum.');
      return;
    }
    setAddendumText('');
    setAddendumOpen(true);
  };

  const submitAddendum = async () => {
    const text = addendumText.trim();
    if (!text) {
      alerts.show('Please enter addendum text.');
      return;
    }
    setAddendumOpen(false);
    try {
      await generateAddendumDocx(patient, text, signedBy);
    } catch (e) {
      alerts.show('Error generating addendum: ' + (e instanceof Error ? e.message : e));
    }
  };

  const handlePhotoChange = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async (ev) => {
      try {
        await api(`/api/patients/${encodeURIComponent(mr)}/profile-pic`, {
          method: 'PUT',
          body: { profile_pic: ev.target?.result as string },
        });
        await refresh();
      } catch (e) {
        alerts.show('Error uploading profile picture: ' + (e instanceof Error ? e.message : e));
      }
    };
    reader.readAsDataURL(file);
  };

  const drugAllergies = (patient.allergies || [])
    .filter((a) => a.type === 'drug')
    .map((a) => a.allergen)
    .join(', ');

  return (
    <div className="emr-page">
      {/* Top bar — same structure as main's #patientScreen .top-bar */}
      <div className="top-bar">
        <div className="logo-circle">
          <i className="ti ti-building-hospital" />
        </div>
        <div className="top-title">
          Electronic Medical Record
          <small>EMR Simulator</small>
        </div>
        <div className="top-right">
          <span
            style={{ cursor: 'pointer', textDecoration: 'underline' }}
            title="Edit Profile"
            onClick={() => setShowProfile(true)}
          >
            {user?.displayName || user?.email || 'Dr. Smith'}
          </span>
          <i className="ti ti-arrow-left" title="Back to Schedule" style={{ cursor: 'pointer' }} onClick={onBack} />
          <i className="ti ti-logout" title="Logout" onClick={() => void logout().then(onBack)} />
        </div>
      </div>

      {/* Action row — main's .action-bar with .btn-tab buttons */}
      <div className="action-bar">
        <button className="btn-tab" onClick={onBack}>
          <i className="ti ti-arrow-left" /> Back
        </button>
        <button className="btn-tab" onClick={handleGenerateReport}>
          <i className="ti ti-file-download" /> Generate Report
        </button>
        <button
          className="btn-tab"
          onClick={openAddendum}
          aria-disabled={!addendumEnabled}
          title={addendumEnabled ? undefined : 'Generate the report first before adding an addendum'}
          style={addendumEnabled ? undefined : { opacity: 0.4 }}
        >
          <i className="ti ti-file-plus" /> Add Addendum
        </button>
        <button className="btn-tab btn-tab-ai" onClick={() => setInterviewOpen(true)}>
          <i className="ti ti-message-circle" /> Interview
        </button>
        <button className="btn-tab btn-tab-danger" onClick={handleDelete}>
          <i className="ti ti-trash" /> Delete Patient
        </button>
        <span style={{ marginLeft: 'auto', color: 'rgba(255,255,255,0.85)', fontSize: 11 }}>
          {patient.name} · {patient.mr}
        </span>
      </div>

      <div className="section-tabs">
        {SECTIONS.map((s) => (
          <button
            key={s.id}
            className={section === s.id ? 'sec-tab active' : 'sec-tab'}
            onClick={() => setSection(s.id)}
          >
            <i className={`ti ${s.icon}`} />{s.label}
          </button>
        ))}
      </div>

      <div className="content" style={{ overflowY: 'auto' }}>
        {/* Info cards — main's Patient's / Encounter's Information panels */}
        <div className="patient-layout" style={{ marginBottom: 16 }}>
          <div className="patient-col" style={{ maxWidth: 320 }}>
            <div className="info-card">
              <h2 className="info-card-header">
                <i className="ti ti-user" /> Patient's Information
                <button
                  className="header-edit-btn"
                  title="Edit Patient Info"
                  onClick={() => setEditPatient((v) => !v)}
                >
                  <i className="ti ti-pencil" />
                </button>
              </h2>
              <div className={editPatient ? 'info-card-body editing' : 'info-card-body'}>
                <div
                  className="patient-photo"
                  title={isAdmin ? 'Click to upload profile picture' : ''}
                  style={isAdmin ? { cursor: 'pointer' } : undefined}
                  onClick={() => isAdmin && picInputRef.current?.click()}
                >
                  {patient.profile_pic ? (
                    <img
                      src={patient.profile_pic}
                      alt="Patient photo"
                      style={{ width: 80, height: 80, borderRadius: '50%', objectFit: 'cover' }}
                    />
                  ) : (
                    <i className="ti ti-user" />
                  )}
                </div>
                <input
                  ref={picInputRef}
                  type="file"
                  accept="image/*"
                  style={{ display: 'none' }}
                  onChange={(e) => {
                    handlePhotoChange(e.target.files?.[0]);
                    e.target.value = '';
                  }}
                />
                {editPatient ? (
                  <PatientEditForm patient={patient} mr={mr} onSaved={() => { setEditPatient(false); void refresh(); }} />
                ) : (
                  <>
                    <div className="info-row"><span className="info-label">Full Name</span><span className="info-value">{patient.name}</span></div>
                    <div className="info-row"><span className="info-label">Date of Birth</span><span className="info-value">{patient.dob || '—'}</span></div>
                    <div className="info-row"><span className="info-label">Age</span><span className="info-value">{patient.age || '—'}</span></div>
                    <div className="info-row"><span className="info-label">Sex</span><span className="info-value">{patient.sex === 'M' ? 'Male' : patient.sex === 'F' ? 'Female' : 'Other'}</span></div>
                    <div className="info-row"><span className="info-label">MR Number</span><span className="info-value" style={{ color: 'var(--blue-mid)', fontWeight: 600 }}>{patient.mr}</span></div>
                    <div className="info-row"><span className="info-label">Phone</span><span className="info-value">{patient.phone || '—'}</span></div>
                    <div className="info-row"><span className="info-label">Insurance</span><span className="info-value">{patient.ins || '—'}</span></div>
                    <div className="info-row"><span className="info-label">Drug Allergies</span><span className="info-value" style={{ color: 'var(--red-text)' }}>{drugAllergies || 'None'}</span></div>
                  </>
                )}
              </div>
            </div>
          </div>
          <div className="patient-col">
            <div className="info-card">
              <h2 className="info-card-header">
                <i className="ti ti-clipboard-list" /> Encounter's Information
                <button
                  className="header-edit-btn"
                  title="Edit Encounter Info"
                  onClick={() => setEditEncounter((v) => !v)}
                >
                  <i className="ti ti-pencil" />
                </button>
              </h2>
              <div className={editEncounter ? 'info-card-body editing' : 'info-card-body'}>
                {editEncounter ? (
                  <EncounterEditForm patient={patient} mr={mr} onSaved={() => { setEditEncounter(false); void refresh(); }} />
                ) : (
                  <>
                    <div className="info-row"><span className="info-label">Appt Date</span><span className="info-value">{new Date().toLocaleDateString()}</span></div>
                    <div className="info-row"><span className="info-label">Appt Time</span><span className="info-value">{patient.appt || '—'}</span></div>
                    <div className="info-row"><span className="info-label">Physician</span><span className="info-value">{patient.sched || '—'}</span></div>
                    <div className="info-row"><span className="info-label">Chief Complaint</span><span className="info-value">{patient.cc || '—'}</span></div>
                    <div className="info-row">
                      <span className="info-label">Status</span>
                      <span className="info-value">
                        <span
                          className={`badge ${statusStyle(effStatus).badge}`}
                          style={{ cursor: 'pointer' }}
                          onClick={async () => {
                            const next = await prompts.prompt('New status (waiting/ready/complete/cancelled):', effStatus || '');
                            if (next) changeStatus(next);
                          }}
                        >
                          <span className={`badge-dot ${statusStyle(effStatus).dot}`} />
                          {statusStyle(effStatus).label}
                        </span>
                      </span>
                    </div>
                    <div className="info-row"><span className="info-label">Temperature</span><span className="info-value">{patient.temp || '—'}</span></div>
                    <div className="info-row"><span className="info-label">Blood Pressure</span><span className="info-value">{patient.bp || '—'}</span></div>
                    <div className="info-row"><span className="info-label">Pulse Rate</span><span className="info-value">{patient.hr ? `${patient.hr} bpm` : '—'}</span></div>
                    <div className="info-row"><span className="info-label">Respiratory Rate</span><span className="info-value">{patient.resp_rate ? `${patient.resp_rate} breaths/min` : '—'}</span></div>
                    <div className="info-row"><span className="info-label">O2 Saturation</span><span className="info-value">{patient.o2_sat ? `${patient.o2_sat}%` : '—'}</span></div>
                    <div className="info-row"><span className="info-label">Height</span><span className="info-value">{patient.height || '—'}</span></div>
                    <div className="info-row"><span className="info-label">Weight</span><span className="info-value">{patient.wt || '—'}</span></div>
                    <div className="info-row"><span className="info-label">BMI</span><span className="info-value">{patient.bmi || '—'}</span></div>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="section-content" key={patient.id + ':' + section}>
          {section === 'note' && <EncounterForm patient={patient} />}
          {section === 'nursing' && <NursingPanel patient={patient} />}
          {section === 'meds' && <MedsPanel patient={patient} />}
          {section === 'allergies' && <AllergiesPanel patient={patient} />}
          {section === 'labs' && <LabsPanel patient={patient} />}
          {section === 'imaging' && <ImagingPanel patient={patient} />}
          {section === 'studies' && <StudiesPanel patient={patient} />}
          {section === 'orders' && <OrdersPanel patient={patient} />}
          {section === 'consults' && <ConsultsPanel patient={patient} />}
          {section === 'problems' && <ProblemsPanel patient={patient} />}
        </div>
      </div>

      <Modal open={showProfile} title="My Profile" onClose={() => setShowProfile(false)}>
        <ProfileForm user={user} onClose={() => setShowProfile(false)} />
      </Modal>

      {/* Add Addendum modal — main's #addendumModal (shares Modal for ×/Escape/overlay-close) */}
      <Modal
        open={addendumOpen}
        title={<><i className="ti ti-file-plus" aria-hidden="true" /> Add Addendum</>}
        onClose={() => setAddendumOpen(false)}
      >
        <p style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 12 }}>
          Write an addendum to be appended to the physician note.
        </p>
        <div className="field">
          <label>Addendum Text</label>
          <textarea
            rows={8}
            value={addendumText}
            onChange={(e) => setAddendumText(e.target.value)}
            placeholder="Enter addendum text..."
            style={{ width: '100%', border: '1px solid var(--border)', borderRadius: 4, padding: 10, fontSize: 12, resize: 'vertical' }}
          />
        </div>
        <div className="modal-footer">
          <button className="btn btn-outline" onClick={() => setAddendumOpen(false)}>Cancel</button>
          <button className="btn btn-green" onClick={submitAddendum}>Submit Addendum</button>
        </div>
      </Modal>

      <Interview mr={mr} open={interviewOpen} onClose={() => setInterviewOpen(false)} />
      {alerts.modal}
      {conf.modal}
      {prompts.modal}
    </div>
  );
}

// Edit form for Patient's Information — main's toggleEditPatient() form.
function PatientEditForm({ patient, mr, onSaved }: { patient: FullPatient; mr: string; onSaved: () => void }) {
  const [name, setName] = useState(patient.name || '');
  const [dob, setDob] = useState(patient.dob || '');
  const [age, setAge] = useState(String(patient.age ?? ''));
  const [sex, setSex] = useState(patient.sex || 'M');
  const [phone, setPhone] = useState(patient.phone || '');
  const [ins, setIns] = useState(patient.ins || '');
  const [busy, setBusy] = useState(false);
  const alerts = useAlert('Error Saving');

  const save = async () => {
    setBusy(true);
    try {
      await api(`/api/patients/${encodeURIComponent(mr)}`, {
        method: 'PUT',
        body: {
          name,
          dob,
          age: parseInt(age) || null,
          sex,
          phone,
          ins,
        },
      });
      onSaved();
    } catch (e) {
      alerts.show('Error saving: ' + (e instanceof Error ? e.message : e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="edit-form">
      <div className="edit-row"><label>Full Name</label><input type="text" autoComplete="off" value={name} onChange={(e) => setName(e.target.value)} /></div>
      <div className="edit-row"><label>Date of Birth</label><input type="text" autoComplete="off" value={dob} onChange={(e) => setDob(e.target.value)} /></div>
      <div className="edit-row"><label>Age</label><input type="number" min={0} autoComplete="off" value={age} onChange={(e) => setAge(e.target.value)} /></div>
      <div className="edit-row">
        <label>Sex</label>
        <select value={sex} onChange={(e) => setSex(e.target.value)}>
          <option value="M">Male</option>
          <option value="F">Female</option>
          <option value="O">Other</option>
        </select>
      </div>
      <div className="edit-row"><label>Phone</label><input type="text" autoComplete="off" value={phone} onChange={(e) => setPhone(e.target.value)} /></div>
      <div className="edit-row"><label>Insurance</label><input type="text" autoComplete="off" value={ins} onChange={(e) => setIns(e.target.value)} /></div>
      <div className="edit-actions">
        <button className="btn btn-outline" onClick={onSaved}>Cancel</button>
        <button className="btn btn-blue" disabled={busy} onClick={save}><i className="ti ti-check" /> Save</button>
      </div>
      {alerts.modal}
    </div>
  );
}

// Edit form for Encounter's Information — main's toggleEditEncounter() form.
function EncounterEditForm({ patient, mr, onSaved }: { patient: FullPatient; mr: string; onSaved: () => void }) {
  const [appt, setAppt] = useState(patient.appt || '');
  const [sched, setSched] = useState(patient.sched || '');
  const [cc, setCc] = useState(patient.cc || '');
  const [bp, setBp] = useState(patient.bp || '');
  const [hr, setHr] = useState(patient.hr || '');
  const [temp, setTemp] = useState(patient.temp || '');
  const [respRate, setRespRate] = useState(patient.resp_rate || '');
  const [o2Sat, setO2Sat] = useState(patient.o2_sat || '');
  const [height, setHeight] = useState(patient.height || '');
  const [wt, setWt] = useState(patient.wt || '');
  const [bmi, setBmi] = useState(patient.bmi || '');
  const [busy, setBusy] = useState(false);
  const alerts = useAlert('Error Saving');

  const save = async () => {
    setBusy(true);
    try {
      await api(`/api/patients/${encodeURIComponent(mr)}`, {
        method: 'PUT',
        body: { appt, sched, cc, bp, hr, temp, resp_rate: respRate, o2_sat: o2Sat, height, wt, bmi },
      });
      onSaved();
    } catch (e) {
      alerts.show('Error saving: ' + (e instanceof Error ? e.message : e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="edit-form">
      <div className="edit-row"><label>Appt Time</label><input type="text" autoComplete="off" value={appt} onChange={(e) => setAppt(e.target.value)} /></div>
      <div className="edit-row"><label>Physician</label><input type="text" autoComplete="off" value={sched} onChange={(e) => setSched(e.target.value)} /></div>
      <div className="edit-row"><label>Chief Complaint</label><input type="text" autoComplete="off" value={cc} onChange={(e) => setCc(e.target.value)} /></div>
      <div className="edit-row"><label>Blood Pressure</label><input type="text" autoComplete="off" value={bp} onChange={(e) => setBp(e.target.value)} /></div>
      <div className="edit-row"><label>Pulse Rate</label><input type="text" autoComplete="off" value={hr} onChange={(e) => setHr(e.target.value)} /></div>
      <div className="edit-row"><label>Temperature</label><input type="text" autoComplete="off" value={temp} onChange={(e) => setTemp(e.target.value)} /></div>
      <div className="edit-row"><label>Respiratory Rate</label><input type="text" autoComplete="off" value={respRate} onChange={(e) => setRespRate(e.target.value)} /></div>
      <div className="edit-row"><label>O2 Saturation</label><input type="text" autoComplete="off" value={o2Sat} onChange={(e) => setO2Sat(e.target.value)} /></div>
      <div className="edit-row"><label>Height</label><input type="text" autoComplete="off" value={height} onChange={(e) => setHeight(e.target.value)} /></div>
      <div className="edit-row"><label>Weight</label><input type="text" autoComplete="off" value={wt} onChange={(e) => setWt(e.target.value)} /></div>
      <div className="edit-row"><label>BMI</label><input type="text" autoComplete="off" value={bmi} onChange={(e) => setBmi(e.target.value)} /></div>
      <div className="edit-actions">
        <button className="btn btn-outline" onClick={onSaved}>Cancel</button>
        <button className="btn btn-blue" disabled={busy} onClick={save}><i className="ti ti-check" /> Save</button>
      </div>
      {alerts.modal}
    </div>
  );
}
