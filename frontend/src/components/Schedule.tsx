import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { api, ApiError } from '../api';
import { useAuth } from '../hooks/useAuth';
import type { AccessMap, Patient } from '../types';
import { Modal, StatusBadge, statusStyle, Field } from './ui';
import { EhrUploadForm } from './EhrUpload';

const STATUSES = ['waiting', 'ready', 'complete', 'cancelled'] as const;

export function Schedule({ onSelect }: { onSelect: (mr: string) => void }) {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';

  const [patients, setPatients] = useState<Patient[]>([]);
  const [access, setAccess] = useState<AccessMap>({});
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [loadError, setLoadError] = useState('');
  const [menuFor, setMenuFor] = useState<string | null>(null);

  const [showAdd, setShowAdd] = useState(false);
  const [showGen, setShowGen] = useState(false);
  const [showUpload, setShowUpload] = useState(false);
  const [pwPatient, setPwPatient] = useState<Patient | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    setLoadError('');
    try {
      const [p, a] = await Promise.all([
        api<Patient[]>('/api/patients'),
        api<AccessMap>('/api/patients/access-status-all'),
      ]);
      setPatients(p);
      setAccess(a || {});
    } catch (e) {
      // Load failures are shown only while no patient data is on screen, so a
      // failed access-status-all fetch can't leave a stray message behind.
      setLoadError(e instanceof Error ? e.message : 'Failed to load patients');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  // Filtered rows (audit #1: render the filtered array, not the global one).
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return patients;
    return patients.filter(
      (p) =>
        (p.name || '').toLowerCase().includes(q) ||
        (p.mr || '').toLowerCase().includes(q) ||
        (p.cc || '').toLowerCase().includes(q), // audit #7: guard null cc
    );
  }, [patients, query]);

  const stats = useMemo(
    () => ({
      total: filtered.length,
      ready: filtered.filter((p) => p.status === 'ready').length,
      waiting: filtered.filter((p) => p.status === 'waiting').length,
      complete: filtered.filter((p) => p.status === 'complete').length,
      cancelled: filtered.filter((p) => p.status === 'cancelled').length,
    }),
    [filtered],
  );

  const updateStatus = async (mr: string, status: string) => {
    setMenuFor(null);
    try {
      await api(`/api/patients/${encodeURIComponent(mr)}/status`, {
        method: 'PUT',
        body: { status },
      });
      setPatients((prev) => prev.map((p) => (p.mr === mr ? { ...p, status } : p)));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error updating status');
    }
  };

  const colCount = isAdmin ? 10 : 9;

  // Matches main's emr.js: "Friday, December 4, 2026".
  const dateLabel = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  return (
    <div className="emr-page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Daily Schedule</h1>
          <div className="page-sub">{dateLabel}</div>
        </div>
        <div className="page-sub header-meta" style={{ textAlign: 'right' }}>
          <span>{user?.displayName || user?.email || 'EMR Simulator'}</span>
          <span aria-hidden="true">&middot;</span>
          <span>{stats.total} patients</span>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="btn btn-outline" onClick={() => { setQuery(''); void load(); }}>
            <i className="ti ti-refresh" /> Refresh
          </button>
          <button className="btn btn-green" onClick={() => setShowAdd(true)}>
            <i className="ti ti-plus" /> New Patient
          </button>
          <button className="btn btn-blue" onClick={() => setShowUpload(true)}>
            <i className="ti ti-file-upload" /> Upload EHR
          </button>
          <button className="btn btn-purple" onClick={() => setShowGen(true)}>
            <i className="ti ti-sparkles" /> Generate Case
          </button>
        </div>
      </div>

      {/* Main layout: .content wrapper like the original (flex child of
          .emr-page carrying 16px 20px padding). */}
      <div className="content">
      {loadError && patients.length === 0 && (
        <div className="status-message" style={{ color: 'var(--red-text)' }} role="status">
          {loadError}
        </div>
      )}
      {error && patients.length > 0 && (
        <div className="status-message" style={{ color: 'var(--red-text)' }} role="status">
          {error}
        </div>
      )}

      <div className="stats-row">
        <div className="stat-card">
          <div className="num" style={{ color: 'var(--blue-mid)' }}>{stats.total}</div>
          <div className="lbl">Total</div>
        </div>
        <div className="stat-card">
          <div className="num" style={{ color: 'var(--green)' }}>{stats.ready}</div>
          <div className="lbl">Ready</div>
        </div>
        <div className="stat-card">
          <div className="num" style={{ color: 'var(--orange-text)' }}>{stats.waiting}</div>
          <div className="lbl">Waiting</div>
        </div>
        <div className="stat-card">
          <div className="num" style={{ color: 'var(--blue-mid)' }}>{stats.complete}</div>
          <div className="lbl">Complete</div>
        </div>
        <div className="stat-card">
          <div className="num" style={{ color: 'var(--red-text)' }}>{stats.cancelled}</div>
          <div className="lbl">Cancelled</div>
        </div>
      </div>

      <div className="toolbar">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by name, MR#, or chief complaint…"
        />
        <button className="btn btn-blue" type="button">
          <i className="ti ti-search" /> Search
        </button>
      </div>

      <div className="table-wrap">
        <table className="schedule-table">
          <thead>
            <tr>
              <th>Patient Name</th>
              <th>DOB</th>
              <th>Sex</th>
              <th>MR Number</th>
              <th>Chief Complaint</th>
              <th>Appt Time</th>
              <th>Scheduled By</th>
              <th>Status</th>
              <th style={{ textAlign: 'center' }}>Open</th>
              {isAdmin && <th style={{ textAlign: 'center' }}>Set Password</th>}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={colCount} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '32px 20px' }}>
                  Loading…
                </td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={colCount} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '32px 20px' }}>
                  No patients found.
                </td>
              </tr>
            ) : (
              filtered.map((p) => {
                const acc = access[p.mr] || {};
                const isLocked = !isAdmin && p.has_password && !acc.isUnlocked;
                const ccDisplay = isLocked ? '••••••' : (p.cc || '—');
                return (
                  <tr
                    key={p.mr}
                    onClick={() => onSelect(p.mr)} // audit #1: pass the patient, not an index
                    onDoubleClick={() => onSelect(p.mr)}
                  >
                    <td style={{ fontWeight: 600 }}>{p.name}</td>
                    <td style={isLocked ? { color: 'var(--text-muted)', fontStyle: 'italic' } : undefined}>
                      {isLocked ? '••••••' : (p.dob || '—')}
                    </td>
                    <td>{p.sex || '—'}</td>
                    <td style={{ color: 'var(--blue-mid)', fontWeight: 500 }}>{p.mr}</td>
                    <td
                      title={isLocked ? '' : (p.cc || '')}
                      style={isLocked ? { color: 'var(--text-muted)', fontStyle: 'italic' } : { color: 'var(--text-main)' }}
                    >
                      {ccDisplay}
                    </td>
                    <td>{p.appt || '—'}</td>
                    <td>{p.sched || '—'}</td>
                    <td>
                      <span
                        className={`badge ${statusStyle(p.status).badge}`}
                        style={{ cursor: 'pointer' }}
                        onClick={(e) => {
                          e.stopPropagation();
                          setMenuFor(menuFor === p.mr ? null : p.mr);
                        }}
                      >
                        <span className={`badge-dot ${statusStyle(p.status).dot}`} />
                        {statusStyle(p.status).label}
                      </span>
                      {menuFor === p.mr && (
                        <StatusMenu
                          current={p.status}
                          onPick={(s) => updateStatus(p.mr, s)}
                          onClose={() => setMenuFor(null)}
                        />
                      )}
                    </td>
                    <td style={{ textAlign: 'center' }}>
                      <button
                        className="action-btn"
                        title="Open patient record"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelect(p.mr);
                        }}
                      >
                        <i className="ti ti-eye" />
                      </button>
                    </td>
                    {isAdmin && (
                      <td style={{ textAlign: 'center' }}>
                        <button
                          className="action-btn"
                          title={p.has_password ? 'Change password' : 'Set password'}
                          style={p.has_password ? { color: 'var(--green)' } : undefined}
                          onClick={(e) => {
                            e.stopPropagation();
                            setPwPatient(p);
                          }}
                        >
                          <i className="ti ti-key" />
                        </button>
                      </td>
                    )}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
      </div>

      <Modal open={showAdd} title="Add Patient" onClose={() => setShowAdd(false)}>
        <AddPatientForm
          onSaved={() => {
            setShowAdd(false);
            void load();
          }}
          onClose={() => setShowAdd(false)}
        />
      </Modal>

      <Modal open={showGen} title="Generate Case" onClose={() => setShowGen(false)}>
        <GenerateCaseForm
          onSaved={() => {
            setShowGen(false);
            void load();
          }}
          onClose={() => setShowGen(false)}
        />
      </Modal>

      <Modal open={showUpload} title="Upload EHR" onClose={() => setShowUpload(false)}>
        <EhrUploadForm
          onSaved={() => {
            setShowUpload(false);
            void load();
          }}
          onClose={() => setShowUpload(false)}
        />
      </Modal>

      <Modal open={!!pwPatient} title="Set Patient Password" onClose={() => setPwPatient(null)}>
        {pwPatient && (
          <SetPasswordForm
            patient={pwPatient}
            onSaved={() => {
              setPwPatient(null);
              void load();
            }}
            onClose={() => setPwPatient(null)}
          />
        )}
      </Modal>
    </div>
  );
}

function StatusMenu({
  current,
  onPick,
  onClose,
}: {
  current: string | null;
  onPick: (s: string) => void;
  onClose: () => void;
}) {
  return (
    <>
      <div style={{ position: 'fixed', inset: 0, zIndex: 999 }} onClick={onClose} />
      <div
        className="status-dropdown"
        style={{
          position: 'absolute',
          top: '100%',
          left: 0,
          zIndex: 1000,
          background: 'white',
          border: '1px solid #ccc',
          borderRadius: 6,
          boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
          minWidth: 120,
        }}
      >
        {STATUSES.map((s) => (
          <div
            key={s}
            style={{
              padding: '8px 12px',
              cursor: 'pointer',
              fontWeight: s === current ? 700 : 400,
            }}
            onClick={() => onPick(s)}
          >
            {statusStyle(s).label}
          </div>
        ))}
      </div>
    </>
  );
}

function AddPatientForm({ onSaved, onClose }: { onSaved: () => void; onClose: () => void }) {
  const [name, setName] = useState('');
  const [dob, setDob] = useState('');
  const [sex, setSex] = useState('M');
  const [cc, setCc] = useState('');
  const [appt, setAppt] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!name || !dob || !cc) {
      setError('Please fill in Name, DOB, and Chief Complaint.');
      return;
    }
    // audit #16: parse the date input value as local time (no UTC off-by-one).
    const apptFmt = appt
      ? new Date('1970-01-01T' + appt).toLocaleTimeString('en-US', {
          hour: 'numeric',
          minute: '2-digit',
        })
      : 'TBD';
    setBusy(true);
    setError('');
    try {
      // Send the raw ISO date; the backend parses it as local (calculateAge).
      await api('/api/patients', { method: 'POST', body: { name, dob, sex, cc, appt: apptFmt } });
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error adding patient');
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit}>
      <Field label="Name">
        <input value={name} onChange={(e) => setName(e.target.value)} required />
      </Field>
      <Field label="Date of Birth">
        <input type="date" value={dob} onChange={(e) => setDob(e.target.value)} required />
      </Field>
      <Field label="Sex">
        <select value={sex} onChange={(e) => setSex(e.target.value)}>
          <option value="M">M</option>
          <option value="F">F</option>
        </select>
      </Field>
      <Field label="Chief Complaint">
        <input value={cc} onChange={(e) => setCc(e.target.value)} required />
      </Field>
      <Field label="Appointment Time">
        <input type="time" value={appt} onChange={(e) => setAppt(e.target.value)} />
      </Field>
      {error && <div className="status-message" style={{ color: 'var(--red-text)' }}>{error}</div>}
      <div className="modal-actions">
        <button type="button" className="btn btn-outline" onClick={onClose}>
          Cancel
        </button>
        <button type="submit" className="btn btn-blue" disabled={busy}>
          {busy ? 'Adding…' : 'Add Patient'}
        </button>
      </div>
    </form>
  );
}

function GenerateCaseForm({ onSaved, onClose }: { onSaved: () => void; onClose: () => void }) {
  const [specialty, setSpecialty] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await api('/api/patients/generate-case', { method: 'POST', body: { specialty } });
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error generating case');
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit}>
      <Field label="Specialty (optional)">
        <input
          value={specialty}
          onChange={(e) => setSpecialty(e.target.value)}
          placeholder="e.g. Cardiology"
        />
      </Field>
      {error && <div className="status-message" style={{ color: 'var(--red-text)' }}>{error}</div>}
      <div className="modal-actions">
        <button type="button" className="btn btn-outline" onClick={onClose}>
          Cancel
        </button>
        <button type="submit" className="btn btn-blue" disabled={busy}>
          {busy ? 'Generating…' : 'Generate Case'}
        </button>
      </div>
    </form>
  );
}

function SetPasswordForm({
  patient,
  onSaved,
  onClose,
}: {
  patient: Patient;
  onSaved: () => void;
  onClose: () => void;
}) {
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [ok, setOk] = useState('');

  const save = async () => {
    if (!password || password.length < 1) {
      setError('Password cannot be empty.');
      return;
    }
    setBusy(true);
    setError('');
    setOk('');
    try {
      await api(`/api/patients/${encodeURIComponent(patient.mr)}/password`, {
        method: 'POST',
        body: { password },
      });
      setOk('Password set successfully!');
      setPassword('');
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error');
    } finally {
      setBusy(false);
    }
  };

  const clear = async () => {
    setBusy(true);
    setError('');
    try {
      await api(`/api/patients/${encodeURIComponent(patient.mr)}/password`, {
        method: 'POST',
        body: { password: '' },
      });
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <p>
        {patient.name} ({patient.mr})
      </p>
      <Field label="New Password">
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Enter a password"
        />
      </Field>
      {error && <div className="status-message" style={{ color: 'var(--red-text)' }}>{error}</div>}
      {ok && <div className="status-message" style={{ color: 'var(--green)' }}>{ok}</div>}
      <div className="modal-actions">
        <button type="button" className="btn btn-outline" onClick={onClose}>
          Close
        </button>
        {patient.has_password && (
          <button type="button" className="btn btn-blue" onClick={clear} disabled={busy}>
            Clear Password
          </button>
        )}
        <button type="button" className="btn btn-blue" onClick={save} disabled={busy}>
          {busy ? 'Saving…' : 'Save'}
        </button>
      </div>
    </div>
  );
}

