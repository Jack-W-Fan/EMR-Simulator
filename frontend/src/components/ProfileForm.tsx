import { useState, type FormEvent } from 'react';
import { useAuth } from '../hooks/useAuth';
import { Field } from './ui';

export function ProfileForm({ user, onClose }: { user: { displayName: string; email: string } | null; onClose: () => void }) {
  const { saveProfile } = useAuth();
  const [displayName, setDisplayName] = useState(user?.displayName || '');
  const [email, setEmail] = useState(user?.email || '');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [ok, setOk] = useState('');

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (password && password !== confirm) {
      setError('Passwords do not match');
      return;
    }
    setBusy(true);
    setError('');
    setOk('');
    try {
      // audit #22: never send a null displayName — fall back to email.
      const fields: { displayName?: string; email?: string; password?: string } = {};
      fields.displayName = displayName.trim() || email;
      if (email) fields.email = email;
      if (password) fields.password = password;
      await saveProfile(fields);
      setOk('Profile saved.');
      setPassword('');
      setConfirm('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error saving profile');
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit}>
      <Field label="Display Name">
        <input value={displayName} onChange={(e) => setDisplayName(e.target.value)} />
      </Field>
      <Field label="Email">
        <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
      </Field>
      <Field label="New Password (optional)">
        <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
      </Field>
      <Field label="Confirm Password">
        <input type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
      </Field>
      {error && <div className="status-message" style={{ color: 'var(--red-text)' }}>{error}</div>}
      {ok && <div className="status-message" style={{ color: 'var(--green)' }}>{ok}</div>}
      <div className="modal-actions">
        <button type="button" className="btn btn-outline" onClick={onClose}>
          Close
        </button>
        <button type="submit" className="btn btn-blue" disabled={busy}>
          {busy ? 'Saving…' : 'Save'}
        </button>
      </div>
    </form>
  );
}
