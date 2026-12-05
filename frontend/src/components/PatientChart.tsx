import { useEffect, useState } from 'react';
import { api } from '../api';
import { useAuth } from '../hooks/useAuth';
import { usePatient } from '../hooks/usePatient';
import type { FullPatient } from '../types';
import { Modal, StatusBadge, statusStyle } from './ui';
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
  const { patient: loaded, loading, locked, notFound, error, verifyPassword } = usePatient(mr);

  const [section, setSection] = useState('note');
  const [status, setStatus] = useState<string | null>(null);
  const [pw, setPw] = useState('');
  const [pwError, setPwError] = useState('');
  const [showProfile, setShowProfile] = useState(false);
  const [interviewOpen, setInterviewOpen] = useState(false);

  // Reset the local status override when the patient changes.
  useEffect(() => {
    setStatus(null);
  }, [loaded?.id]);

  const patient = loaded;
  const effStatus = status ?? patient?.status ?? null;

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
      alert('Cannot delete seed/demo patients. Only AI-generated cases can be deleted by non-admin users.');
      return;
    }
    if (!confirm(`Are you sure you want to delete ${patient.name || 'this patient'}?`)) return;
    try {
      const path = isAdmin
        ? `/api/patients/${encodeURIComponent(mr)}`
        : `/api/patients/${encodeURIComponent(mr)}/generate-only`;
      await api(path, { method: 'DELETE' });
      onBack();
    } catch (e) {
      alert(e instanceof Error ? e.message : 'Error deleting patient');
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
          {pwError && <div className="status-message" style={{ color: 'var(--red)' }}>{pwError}</div>}
          <div className="modal-actions">
            <button className="cancel" onClick={onBack}>
              Back
            </button>
            <button onClick={handleVerify}>Unlock</button>
          </div>
        </div>
      </div>
    );
  }

  if (!patient) return null;

  return (
    <div className="emr-page">
      <nav className="nav-bar">
        <button className="nav-item" onClick={onBack}>
          <i className="ti ti-arrow-left" /> Schedule
        </button>
        <div className="nav-title">
          {patient.name} ({patient.mr})
        </div>
        <div className="nav-actions">
          <button className="nav-item" onClick={() => setShowProfile(true)}>
            <i className="ti ti-user" /> {user?.displayName || user?.email}
          </button>
          <button className="nav-item" onClick={() => void logout().then(onBack)}>
            <i className="ti ti-logout" />
          </button>
        </div>
      </nav>

      <div className="patient-header">
        <div className="patient-identity">
          <div className="patient-name">{patient.name}</div>
          <div className="patient-meta">
            MR: {patient.mr} • {patient.age != null ? `${patient.age} yrs` : '—'} • {patient.sex || '—'}
          </div>
        </div>
        <div className="patient-header-actions">
          <span
            className={`badge ${statusStyle(effStatus).badge}`}
            style={{ cursor: 'pointer' }}
            onClick={() => {
              const next = prompt('New status (waiting/ready/complete/cancelled):', effStatus || '');
              if (next) changeStatus(next);
            }}
          >
            <span className={`badge-dot ${statusStyle(effStatus).dot}`} />
            {statusStyle(effStatus).label}
          </span>
          <button className="action-btn" title="AI Interview" onClick={() => setInterviewOpen(true)}>
            <i className="ti ti-brain"></i>
          </button>
          <button className="action-btn danger" title="Delete patient" onClick={handleDelete}>
            <i className="ti ti-trash" />
          </button>
        </div>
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

      <Modal open={showProfile} title="My Profile" onClose={() => setShowProfile(false)}>
        <ProfileForm user={user} onClose={() => setShowProfile(false)} />
      </Modal>

      <Interview mr={mr} open={interviewOpen} onClose={() => setInterviewOpen(false)} />
    </div>
  );
}
