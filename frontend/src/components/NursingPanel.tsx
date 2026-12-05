import { useState } from 'react';
import { api } from '../api';
import type { FullPatient, NursingNote } from '../types';
import { EmptyState, Field, useAlert, useConfirm } from './ui';

export function NursingPanel({ patient }: { patient: FullPatient }) {
  const alerts = useAlert('Error Deleting');
  const conf = useConfirm('Delete Nursing Note');
  const mr = patient.mr;
  const [notes, setNotes] = useState<NursingNote[]>(patient.nursingNotes || []);
  const [nurseName, setNurseName] = useState('');
  const [time, setTime] = useState('');
  const [bp, setBp] = useState(patient.bp || '');
  const [hr, setHr] = useState(patient.hr ? `${patient.hr} bpm` : '');
  const [temp, setTemp] = useState(patient.temp || '');
  const [weight, setWeight] = useState(patient.wt || '');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const clearForm = () => {
    setNurseName('');
    setTime('');
    setNote('');
  };

  const save = async () => {
    setBusy(true);
    setError('');
    try {
      await api(`/api/patients/${encodeURIComponent(mr)}/nursing-notes`, {
        method: 'POST',
        body: {
          nurse_name: nurseName,
          time,
          blood_pressure: bp,
          heart_rate: hr,
          temperature: temp,
          weight,
          note,
        },
      });
      setNotes((prev) => [
        ...prev,
        {
          id: Date.now(),
          patient_mr: mr,
          user_id: 0,
          nurse_name: nurseName,
          time,
          blood_pressure: bp,
          heart_rate: hr,
          temperature: temp,
          weight,
          note,
          is_shared: 0,
          created_at: new Date().toISOString(),
        },
      ]);
      clearForm();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error saving note');
    } finally {
      setBusy(false);
    }
  };

  const remove = async (id: number) => {
    if (!(await conf.confirm('Delete this nursing note?'))) return;
    try {
      await api(`/api/patients/${encodeURIComponent(mr)}/nursing-notes/${id}`, { method: 'DELETE' });
      setNotes((prev) => prev.filter((n) => n.id !== id));
    } catch (e) {
      alerts.show(e instanceof Error ? e.message : 'Error deleting note');
    }
  };

  return (
    <div className="info-card">
      <h2 className="info-card-header">
        <i className="ti ti-stethoscope" /> Nursing Notes
      </h2>
      <div className="info-card-body">
        {notes.length ? (
          <div style={{ marginBottom: 16 }}>
            <div style={{ fontWeight: 600, fontSize: 12, color: 'var(--text-muted)', marginBottom: 8 }}>
              Previous Notes:
            </div>
            {notes.map((n) => (
              <div
                key={n.id}
                style={{
                  background: 'var(--blue-pale)',
                  border: '1px solid var(--blue-mid)',
                  borderRadius: 4,
                  padding: 12,
                  marginBottom: 8,
                }}
              >
                <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 8 }}>
                  {n.time || '—'} · {n.nurse_name || '—'} · {n.created_at}
                </div>
                {n.blood_pressure && (
                  <div style={{ marginBottom: 4 }}>
                    <strong>BP:</strong> {n.blood_pressure}
                  </div>
                )}
                {n.heart_rate && (
                  <div style={{ marginBottom: 4 }}>
                    <strong>HR:</strong> {n.heart_rate}
                  </div>
                )}
                {n.temperature && (
                  <div style={{ marginBottom: 4 }}>
                    <strong>Temp:</strong> {n.temperature}
                  </div>
                )}
                {n.weight && (
                  <div style={{ marginBottom: 4 }}>
                    <strong>Weight:</strong> {n.weight}
                  </div>
                )}
                {n.note && (
                  <div style={{ marginBottom: 4 }}>
                    <strong>Note:</strong> {n.note}
                  </div>
                )}
                <button
                  className="btn btn-outline"
                  style={{ fontSize: 10, padding: '4px 8px', marginTop: 8 }}
                  onClick={() => remove(n.id)}
                >
                  Delete
                </button>
              </div>
            ))}
          </div>
        ) : (
          <EmptyState icon="ti-stethoscope" text="No nursing notes on file" />
        )}

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 12 }}>
          <Field label="Nurse Name">
            <input value={nurseName} onChange={(e) => setNurseName(e.target.value)} placeholder="Nurse name" />
          </Field>
          <Field label="Time">
            <input type="time" value={time} onChange={(e) => setTime(e.target.value)} />
          </Field>
          <Field label="Blood Pressure">
            <input value={bp} onChange={(e) => setBp(e.target.value)} placeholder="e.g. 120/80 mmHg" />
          </Field>
          <Field label="Heart Rate">
            <input value={hr} onChange={(e) => setHr(e.target.value)} placeholder="e.g. 72 bpm" />
          </Field>
          <Field label="Temperature">
            <input value={temp} onChange={(e) => setTemp(e.target.value)} placeholder="e.g. 98.6°F" />
          </Field>
          <Field label="Weight">
            <input value={weight} onChange={(e) => setWeight(e.target.value)} placeholder="e.g. 150 lbs" />
          </Field>
        </div>
        <Field label="Nursing Note">
          <textarea
            className="note-area"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Nursing observations, interventions, and patient response..."
          />
        </Field>
        {error && <div className="status-message" style={{ color: 'var(--red-text)' }}>{error}</div>}
        <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 8 }}>
          <button className="btn btn-outline" onClick={clearForm}>
            Clear
          </button>
          <button className="btn btn-green" onClick={save} disabled={busy}>
            <i className="ti ti-device-floppy" /> Save Note
          </button>
        </div>
      </div>
      {alerts.modal}
      {conf.modal}
    </div>
  );
}
