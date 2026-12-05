import { useState } from 'react';
import { api } from '../api';
import { useAuth } from '../hooks/useAuth';
import type { FullPatient, Imaging } from '../types';
import { EmptyState, Field, ImageCell, ImageUploadField, useAlert, useConfirm } from './ui';

export function ImagingPanel({ patient }: { patient: FullPatient }) {
  const alerts = useAlert('Error Deleting');
  const conf = useConfirm('Delete Image');
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const mr = patient.mr;
  const [imaging, setImaging] = useState<Imaging[]>(patient.imaging || []);
  const [label, setLabel] = useState('');
  const [annotations, setAnnotations] = useState('');
  const [imageData, setImageData] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const add = async () => {
    if (!label) {
      setError('Please enter an image label.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await api(`/api/patients/${encodeURIComponent(mr)}/imaging`, {
        method: 'POST',
        body: { label, image_data: imageData, annotations },
      });
      setImaging((prev) => [
        ...prev,
        { id: Date.now(), patient_mr: mr, user_id: 0, label, annotations, image_data: imageData || null },
      ]);
      setLabel('');
      setAnnotations('');
      setImageData('');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error saving image');
    } finally {
      setBusy(false);
    }
  };

  const remove = async (id: number) => {
    if (!(await conf.confirm('Delete this image?'))) return;
    try {
      await api(`/api/patients/${encodeURIComponent(mr)}/imaging/${id}`, { method: 'DELETE' });
      setImaging((prev) => prev.filter((i) => i.id !== id));
    } catch (e) {
      alerts.show(e instanceof Error ? e.message : 'Error deleting image');
    }
  };

  return (
    <div className="info-card">
      <h2 className="info-card-header">
        <i className="ti ti-image" /> Imaging
      </h2>
      <div className="info-card-body" style={{ padding: 0 }}>
        {imaging.length ? (
          <table className="med-table">
            <thead>
              <tr>
                <th>Label</th>
                <th>Annotations</th>
                <th>Image</th>
                {isAdmin && <th style={{ width: 50 }}></th>}
              </tr>
            </thead>
            <tbody>
              {imaging.map((img) => (
                <tr key={img.id}>
                  <td className="row-primary">{img.label}</td>
                  <td>{img.annotations || '—'}</td>
                  <td>
                    <ImageCell value={img.image_data} />
                  </td>
                  {isAdmin && (
                    <td>
                      <button className="remove-btn" title="Remove" onClick={() => remove(img.id)}>
                        <i className="ti ti-x" />
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <EmptyState icon="ti-image" text="No imaging on file" />
        )}
      </div>
      {isAdmin && (
        <div className="info-card-body" style={{ borderTop: '1px solid var(--border)' }}>
          <div className="lab-form">
            <Field label="Image Label">
              <input value={label} onChange={(e) => setLabel(e.target.value)} placeholder="e.g. Chest X-Ray" />
            </Field>
            <Field label="Annotations">
              <input value={annotations} onChange={(e) => setAnnotations(e.target.value)} placeholder="e.g. Clear lungs" />
            </Field>
            <Field label="Upload Image">
              <ImageUploadField value={imageData} onChange={setImageData} />
            </Field>
            {error && <div className="status-message" style={{ color: 'var(--red-text)' }}>{error}</div>}
            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 8 }}>
              <button className="btn btn-green" onClick={add} disabled={busy}>
                <i className="ti ti-plus" /> Add Imaging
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
