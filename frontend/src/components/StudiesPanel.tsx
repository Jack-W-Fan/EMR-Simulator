import { useState } from 'react';
import { api } from '../api';
import { useAuth } from '../hooks/useAuth';
import { STUDY_OPTIONS } from '../lib/catalog';
import type { FullPatient, Study } from '../types';
import { EmptyState, Field, ImageCell, ImageUploadField, StatusSelect, useAlert, useConfirm, type StatusOption } from './ui';

const STUDY_STATUS: StatusOption[] = [
  { value: 'Pending', label: 'Pending', badge: 'waiting', dot: 'dot-waiting' },
  { value: 'In Progress', label: 'In Progress', badge: 'ready', dot: 'dot-ready' },
  { value: 'Final', label: 'Final', badge: 'complete', dot: 'dot-complete' },
  { value: 'Cancelled', label: 'Cancelled', badge: 'cancelled', dot: 'dot-cancelled' },
];

export function StudiesPanel({ patient }: { patient: FullPatient }) {
  const alerts = useAlert('Error');
  const conf = useConfirm('Remove Study');
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const mr = patient.mr;
  const [studies, setStudies] = useState<Study[]>(patient.studies || []);
  const [name, setName] = useState('');
  const [nameCustom, setNameCustom] = useState('');
  const [studyDate, setStudyDate] = useState('');
  const [status, setStatus] = useState('Pending');
  const [result, setResult] = useState('');
  const [imageData, setImageData] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const add = async () => {
    let finalName = name;
    if (name === 'other') {
      finalName = nameCustom;
      if (!finalName) {
        setError('Please enter a custom study name.');
        return;
      }
    }
    if (!finalName) return;
    setBusy(true);
    setError('');
    try {
      await api(`/api/patients/${encodeURIComponent(mr)}/studies`, {
        method: 'POST',
        body: {
          name: finalName,
          study_date: studyDate || null,
          result,
          status,
          image_data: imageData,
        },
      });
      setStudies((prev) => [
        ...prev,
        {
          id: Date.now(),
          patient_mr: mr,
          user_id: 0,
          name: finalName,
          study_date: studyDate || null,
          result,
          status,
          ordered_by: '',
          notes: '',
          image_data: imageData || null,
          is_shared: 0,
          result_unlocked: 0,
        },
      ]);
      setName('');
      setNameCustom('');
      setStudyDate('');
      setStatus('Pending');
      setResult('');
      setImageData('');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error adding study');
    } finally {
      setBusy(false);
    }
  };

  const remove = async (id: number) => {
    if (!(await conf.confirm('Remove this study?'))) return;
    try {
      await api(`/api/patients/${encodeURIComponent(mr)}/studies/${id}`, { method: 'DELETE' });
      setStudies((prev) => prev.filter((s) => s.id !== id));
    } catch (e) {
      alerts.show(e instanceof Error ? e.message : 'Error removing study');
    }
  };

  const changeStatus = async (id: number, s: string) => {
    try {
      await api(`/api/patients/${encodeURIComponent(mr)}/studies/${id}/status`, {
        method: 'PUT',
        body: { status: s },
      });
      setStudies((prev) => prev.map((x) => (x.id === id ? { ...x, status: s } : x)));
    } catch (e) {
      alerts.show(e instanceof Error ? e.message : 'Error updating status');
    }
  };

  return (
    <div className="info-card">
      <h2 className="info-card-header">
        <i className="ti ti-report-search" /> Studies
      </h2>
      <div className="info-card-body" style={{ padding: 0 }}>
        {studies.length ? (
          <table className="med-table">
            <thead>
              <tr>
                <th>Study Name</th>
                <th>Study Date</th>
                <th>Result</th>
                <th>Status</th>
                <th>Image</th>
                {isAdmin && <th style={{ width: 50 }}></th>}
              </tr>
            </thead>
            <tbody>
              {studies.map((s) => (
                <tr key={s.id}>
                  <td style={{ fontWeight: 600 }}>{s.name}</td>
                  <td>{s.study_date || '—'}</td>
                  <td>{s.result || '—'}</td>
                  <td>
                    {isAdmin ? (
                      <StatusSelect value={s.status} options={STUDY_STATUS} onChange={(x) => changeStatus(s.id, x)} />
                    ) : (
                      s.status || 'Pending'
                    )}
                  </td>
                  <td>
                    <ImageCell value={s.image_data} />
                  </td>
                  {isAdmin && (
                    <td>
                      <button className="remove-btn" title="Remove" onClick={() => remove(s.id)}>
                        <i className="ti ti-x" />
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <EmptyState icon="ti-report-search" text="No studies on file" />
        )}
      </div>
      {isAdmin && (
        <div className="info-card-body" style={{ borderTop: '1px solid var(--border)' }}>
          <div className="lab-form">
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <Field label="Study Name">
                <select value={name} onChange={(e) => setName(e.target.value)}>
                  {STUDY_OPTIONS.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                  <option value="other">Other (custom)</option>
                </select>
              </Field>
              {name === 'other' && (
                <Field label="Custom Name">
                  <input value={nameCustom} onChange={(e) => setNameCustom(e.target.value)} placeholder="Enter custom study name" />
                </Field>
              )}
              <Field label="Study Date">
                <input type="date" value={studyDate} onChange={(e) => setStudyDate(e.target.value)} />
              </Field>
              <Field label="Status">
                <select value={status} onChange={(e) => setStatus(e.target.value)}>
                  <option value="Pending">Pending</option>
                  <option value="In Progress">In Progress</option>
                  <option value="Final">Final</option>
                  <option value="Cancelled">Cancelled</option>
                </select>
              </Field>
            </div>
            <Field label="Result">
              <input value={result} onChange={(e) => setResult(e.target.value)} placeholder="e.g. Normal" />
            </Field>
            <Field label="Upload Image (EKG, X-Ray, etc.)">
              <ImageUploadField value={imageData} onChange={setImageData} />
            </Field>
            {error && <div className="status-message" style={{ color: 'var(--red-text)' }}>{error}</div>}
            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 8 }}>
              <button className="btn btn-green" onClick={add} disabled={busy}>
                <i className="ti ti-plus" /> Add Study
              </button>
            </div>
          </div>
        </div>
      )}
      {alerts.modal}
      {conf.modal}
    </div>
  );
}
