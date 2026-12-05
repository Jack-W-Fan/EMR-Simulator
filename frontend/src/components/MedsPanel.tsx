import { useState } from 'react';
import { api } from '../api';
import type { FullPatient, Medication } from '../types';
import { EmptyState, Field, useAlert, useConfirm } from './ui';

function medTypeBadge(type: string) {
  switch (type) {
    case 'prescribed':
      return { label: 'New Prescription', badge: 'complete', dot: 'dot-complete' };
    case 'otc':
      return { label: 'Over the Counter', badge: 'ready', dot: 'dot-ready' };
    case 'supplement':
      return { label: 'Supplement', badge: 'pending', dot: 'dot-pending' };
    default:
      return { label: 'Existing', badge: 'default', dot: 'dot-default' };
  }
}

export function MedsPanel({ patient }: { patient: FullPatient }) {
  const alerts = useAlert('Error Deleting');
  const conf = useConfirm('Remove Medication');
  const mr = patient.mr;
  const [meds, setMeds] = useState<Medication[]>(patient.medications || []);
  const [name, setName] = useState('');
  const [dose, setDose] = useState('');
  const [freq, setFreq] = useState('');
  const [route, setRoute] = useState('');
  const [start, setStart] = useState('');
  const [prescriber, setPrescriber] = useState('');
  const [type, setType] = useState('existing');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const add = async () => {
    if (!name) {
      setError('Please enter a medication name.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await api(`/api/patients/${encodeURIComponent(mr)}/medications`, {
        method: 'POST',
        body: { name, dose, freq, route, start, prescriber, type },
      });
      setMeds((prev) => [
        ...prev,
        {
          id: Date.now(),
          patient_mr: mr,
          user_id: 0,
          name,
          dose,
          freq,
          route,
          start,
          type,
          prescriber,
          is_shared: 0,
        },
      ]);
      setName('');
      setDose('');
      setFreq('');
      setRoute('');
      setStart('');
      setPrescriber('');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error adding medication');
    } finally {
      setBusy(false);
    }
  };

  const remove = async (id: number) => {
    if (!(await conf.confirm('Remove this medication?'))) return;
    try {
      await api(`/api/patients/${encodeURIComponent(mr)}/medications/${id}`, { method: 'DELETE' });
      setMeds((prev) => prev.filter((m) => m.id !== id));
    } catch (e) {
      alerts.show(e instanceof Error ? e.message : 'Error removing medication');
    }
  };

  return (
    <div className="info-card">
      <h2 className="info-card-header">
        <i className="ti ti-pill" /> Medications
      </h2>
      <div className="info-card-body" style={{ padding: 0 }}>
        {meds.length ? (
          <table className="med-table">
            <thead>
              <tr>
                <th>Type</th>
                <th>Medication</th>
                <th>Dose</th>
                <th>Frequency</th>
                <th>Route</th>
                <th>Start Date</th>
                <th>Prescriber</th>
                <th style={{ width: 50 }}></th>
              </tr>
            </thead>
            <tbody>
              {meds.map((m) => {
                const b = medTypeBadge(m.type);
                return (
                  <tr key={m.id}>
                    <td>
                      <span className={`badge ${b.badge}`}>
                        <span className={`badge-dot ${b.dot}`} />
                        {b.label}
                      </span>
                    </td>
                    <td className="row-primary">{m.name}</td>
                    <td>{m.dose || '—'}</td>
                    <td>{m.freq || '—'}</td>
                    <td>{m.route || '—'}</td>
                    <td>{m.start || '—'}</td>
                    <td>{m.prescriber || '—'}</td>
                    <td>
                      <button className="remove-btn" title="Remove" onClick={() => remove(m.id)}>
                        <i className="ti ti-x" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        ) : (
          <EmptyState icon="ti-pill" text="No medications on file" />
        )}
      </div>
      <div className="info-card-body" style={{ borderTop: '1px solid var(--border)' }}>
        <div className="lab-form">
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <Field label="Medication Type">
              <select value={type} onChange={(e) => setType(e.target.value)}>
                <option value="existing">Existing Prescription</option>
                <option value="prescribed">New Prescription</option>
                <option value="otc">Over the Counter</option>
                <option value="supplement">Supplement</option>
              </select>
            </Field>
            <Field label="Medication Name">
              <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Lisinopril" />
            </Field>
            <Field label="Dose">
              <input value={dose} onChange={(e) => setDose(e.target.value)} placeholder="e.g. 10mg" />
            </Field>
            <Field label="Frequency">
              <input value={freq} onChange={(e) => setFreq(e.target.value)} placeholder="e.g. Once daily" />
            </Field>
            <Field label="Route">
              <input value={route} onChange={(e) => setRoute(e.target.value)} placeholder="e.g. Oral" />
            </Field>
            <Field label="Start Date">
              <input type="date" value={start} onChange={(e) => setStart(e.target.value)} />
            </Field>
            <Field label="Prescriber">
              <input value={prescriber} onChange={(e) => setPrescriber(e.target.value)} placeholder="e.g. Dr. Smith" />
            </Field>
          </div>
          {error && <div className="status-message" style={{ color: 'var(--red-text)' }}>{error}</div>}
          <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 8 }}>
            <button className="btn btn-green" onClick={add} disabled={busy}>
              <i className="ti ti-plus" /> Add Medication
            </button>
          </div>
        </div>
      </div>
      {alerts.modal}
      {conf.modal}
    </div>
  );
}
