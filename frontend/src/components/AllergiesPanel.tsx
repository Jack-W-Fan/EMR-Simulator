import { useState } from 'react';
import { api } from '../api';
import type { Allergy, FullPatient } from '../types';
import { EmptyState, Field, useAlert, useConfirm } from './ui';

export function AllergiesPanel({ patient }: { patient: FullPatient }) {
  const alerts = useAlert('Error Deleting');
  const conf = useConfirm('Remove Allergy');
  const mr = patient.mr;
  const [allergies, setAllergies] = useState<Allergy[]>(patient.allergies || []);
  const [allergen, setAllergen] = useState('');
  const [type, setType] = useState('drug');
  const [reaction, setReaction] = useState('');
  const [firstEncounter, setFirstEncounter] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const add = async () => {
    if (!allergen || !type) {
      setError('Please enter allergen and type.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await api(`/api/patients/${encodeURIComponent(mr)}/allergies`, {
        method: 'POST',
        body: { allergen, type, reaction, first_encounter: firstEncounter },
      });
      setAllergies((prev) => [
        ...prev,
        { id: Date.now(), patient_mr: mr, user_id: 0, allergen, type, reaction, first_encounter: firstEncounter },
      ]);
      setAllergen('');
      setReaction('');
      setFirstEncounter('');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error adding allergy');
    } finally {
      setBusy(false);
    }
  };

  const remove = async (id: number) => {
    if (!(await conf.confirm('Remove this allergy?'))) return;
    try {
      await api(`/api/patients/${encodeURIComponent(mr)}/allergies/${id}`, { method: 'DELETE' });
      setAllergies((prev) => prev.filter((a) => a.id !== id));
    } catch (e) {
      alerts.show(e instanceof Error ? e.message : 'Error removing allergy');
    }
  };

  return (
    <div className="info-card">
      <h2 className="info-card-header">
        <i className="ti ti-alert-triangle" /> Allergies
      </h2>
      <div className="info-card-body" style={{ padding: 0 }}>
        {allergies.length ? (
          <table className="med-table">
            <thead>
              <tr>
                <th>Allergen</th>
                <th>Type</th>
                <th>Reaction</th>
                <th>First Encountered</th>
                <th style={{ width: 50 }}></th>
              </tr>
            </thead>
            <tbody>
              {allergies.map((a) => (
                <tr key={a.id}>
                  <td className="row-primary">{a.allergen}</td>
                  <td>{a.type ? a.type.charAt(0).toUpperCase() + a.type.slice(1) : '—'}</td>
                  <td>{a.reaction || '—'}</td>
                  <td>{a.first_encounter || '—'}</td>
                  <td>
                    <button className="remove-btn" title="Remove" onClick={() => remove(a.id)}>
                      <i className="ti ti-x" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <EmptyState icon="ti-alert-triangle" text="No allergies on file" />
        )}
      </div>
      <div className="info-card-body" style={{ borderTop: '1px solid var(--border)' }}>
        <div className="lab-form">
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <Field label="Allergen">
              <input value={allergen} onChange={(e) => setAllergen(e.target.value)} placeholder="e.g. Penicillin" />
            </Field>
            <Field label="Type">
              <select value={type} onChange={(e) => setType(e.target.value)}>
                <option value="drug">Drug</option>
                <option value="food">Food</option>
                <option value="environmental">Environmental</option>
                <option value="other">Other</option>
              </select>
            </Field>
            <Field label="Reaction">
              <input value={reaction} onChange={(e) => setReaction(e.target.value)} placeholder="e.g. Hives, rash" />
            </Field>
            <Field label="First Encountered">
              <input value={firstEncounter} onChange={(e) => setFirstEncounter(e.target.value)} placeholder="e.g. 2020" />
            </Field>
          </div>
          {error && <div className="status-message" style={{ color: 'var(--red-text)' }}>{error}</div>}
          <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 8 }}>
            <button className="btn btn-green" onClick={add} disabled={busy}>
              <i className="ti ti-plus" /> Add Allergy
            </button>
          </div>
        </div>
      </div>
      {alerts.modal}
      {conf.modal}
    </div>
  );
}
