import { useState } from 'react';
import { api } from '../api';
import { CONSULT_SPECIALTIES } from '../lib/catalog';
import type { Consultation, FullPatient } from '../types';
import { EmptyState, Field, StatusSelect, useAlert, useConfirm, type StatusOption } from './ui';

const CONSULT_STATUS: StatusOption[] = [
  { value: 'Pending', label: 'Pending', badge: 'waiting', dot: 'dot-waiting' },
  { value: 'Scheduled', label: 'Scheduled', badge: 'ready', dot: 'dot-ready' },
  { value: 'Completed', label: 'Completed', badge: 'complete', dot: 'dot-complete' },
  { value: 'Cancelled', label: 'Cancelled', badge: 'cancelled', dot: 'dot-cancelled' },
];

export function ConsultsPanel({ patient }: { patient: FullPatient }) {
  const alerts = useAlert('Error');
  const conf = useConfirm('Remove Consultation');
  const mr = patient.mr;
  const [consults, setConsults] = useState<Consultation[]>(patient.consultations || []);
  const [specialty, setSpecialty] = useState('');
  const [requestedDate, setRequestedDate] = useState('');
  const [consultant, setConsultant] = useState('');
  const [status, setStatus] = useState('Pending');
  const [summary, setSummary] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const add = async () => {
    if (!specialty) return;
    setBusy(true);
    setError('');
    try {
      await api(`/api/patients/${encodeURIComponent(mr)}/consultations`, {
        method: 'POST',
        body: {
          specialty,
          requested_date: requestedDate || null,
          status,
          consultant,
          summary,
        },
      });
      setConsults((prev) => [
        ...prev,
        {
          id: Date.now(),
          patient_mr: mr,
          user_id: 0,
          specialty,
          requested_date: requestedDate || null,
          status,
          consultant,
          summary,
          requested_by: '',
        },
      ]);
      setSpecialty('');
      setRequestedDate('');
      setConsultant('');
      setStatus('Pending');
      setSummary('');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error requesting consult');
    } finally {
      setBusy(false);
    }
  };

  const remove = async (id: number) => {
    if (!(await conf.confirm('Remove this consultation?'))) return;
    try {
      await api(`/api/patients/${encodeURIComponent(mr)}/consultations/${id}`, { method: 'DELETE' });
      setConsults((prev) => prev.filter((c) => c.id !== id));
    } catch (e) {
      alerts.show(e instanceof Error ? e.message : 'Error removing consultation');
    }
  };

  const changeStatus = async (id: number, s: string) => {
    try {
      await api(`/api/patients/${encodeURIComponent(mr)}/consultations/${id}/status`, {
        method: 'PUT',
        body: { status: s },
      });
      setConsults((prev) => prev.map((c) => (c.id === id ? { ...c, status: s } : c)));
    } catch (e) {
      alerts.show(e instanceof Error ? e.message : 'Error updating status');
    }
  };

  return (
    <div className="info-card">
      <h2 className="info-card-header">
        <i className="ti ti-users" /> Consultations
      </h2>
      <div className="info-card-body" style={{ padding: 0 }}>
        {consults.length ? (
          <table className="med-table">
            <thead>
              <tr>
                <th>Specialty</th>
                <th>Requested Date</th>
                <th>Consultant</th>
                <th>Summary</th>
                <th>Status</th>
                <th style={{ width: 50 }}></th>
              </tr>
            </thead>
            <tbody>
              {consults.map((c) => (
                <tr key={c.id}>
                  <td className="row-primary">{c.specialty}</td>
                  <td>{c.requested_date || '—'}</td>
                  <td>{c.consultant || '—'}</td>
                  <td>{c.summary || '—'}</td>
                  <td>
                    <StatusSelect value={c.status} options={CONSULT_STATUS} onChange={(s) => changeStatus(c.id, s)} />
                  </td>
                  <td>
                    <button className="remove-btn" title="Remove" onClick={() => remove(c.id)}>
                      <i className="ti ti-x" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <EmptyState icon="ti-users" text="No consultations on file" />
        )}
      </div>
      <div className="info-card-body" style={{ borderTop: '1px solid var(--border)' }}>
        <div className="lab-form">
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <Field label="Specialty">
              <select value={specialty} onChange={(e) => setSpecialty(e.target.value)}>
                <option value="">Select...</option>
                {CONSULT_SPECIALTIES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Requested Date">
              <input type="date" value={requestedDate} onChange={(e) => setRequestedDate(e.target.value)} />
            </Field>
            <Field label="Consultant">
              <input value={consultant} onChange={(e) => setConsultant(e.target.value)} placeholder="e.g. Dr. Jones" />
            </Field>
            <Field label="Status">
              <select value={status} onChange={(e) => setStatus(e.target.value)}>
                <option value="Pending">Pending</option>
                <option value="Scheduled">Scheduled</option>
                <option value="Completed">Completed</option>
                <option value="Cancelled">Cancelled</option>
              </select>
            </Field>
          </div>
          <Field label="Summary">
            <input value={summary} onChange={(e) => setSummary(e.target.value)} placeholder="Reason for consultation..." />
          </Field>
          {error && <div className="status-message" style={{ color: 'var(--red-text)' }}>{error}</div>}
          <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 8 }}>
            <button className="btn btn-green" onClick={add} disabled={busy}>
              <i className="ti ti-plus" /> Request Consultation
            </button>
          </div>
        </div>
      </div>
      {alerts.modal}
      {conf.modal}
    </div>
  );
}
