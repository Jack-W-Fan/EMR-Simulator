import { useState, type FormEvent } from 'react';
import { api } from '../api';

// EHR document upload (admin-only endpoint). Accepts a PDF or DOCX up to
// 10MB; the backend parses it and creates a patient.
export function EhrUploadForm({ onSaved, onClose }: { onSaved: () => void; onClose: () => void }) {
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [ok, setOk] = useState('');

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!file) {
      setError('Please select a file.');
      return;
    }
    setBusy(true);
    setError('');
    setOk('');
    const fd = new FormData();
    fd.append('file', file);
    try {
      await api('/api/ehr/upload', { method: 'POST', body: fd });
      setOk('Patient created successfully!');
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit}>
      <p>Upload a patient EHR document (PDF or DOCX, max 10MB).</p>
      <input
        type="file"
        accept=".pdf,.docx"
        onChange={(e) => setFile(e.target.files?.[0] || null)}
      />
      {error && <div className="status-message" style={{ color: 'var(--red-text)' }}>{error}</div>}
      {ok && <div className="status-message" style={{ color: 'var(--green)' }}>{ok}</div>}
      <div className="modal-actions">
        <button type="button" className="btn btn-outline" onClick={onClose}>
          Cancel
        </button>
        <button type="submit" className="btn btn-blue" disabled={busy}>
          {busy ? 'Uploading…' : 'Upload'}
        </button>
      </div>
    </form>
  );
}
