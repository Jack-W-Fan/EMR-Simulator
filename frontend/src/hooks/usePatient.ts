import { useCallback, useEffect, useState } from 'react';
import { api, ApiError } from '../api';
import type { FullPatient } from '../types';

export interface PatientState {
  patient: FullPatient | null;
  loading: boolean;
  // 401 from GET /:mr — the patient is password-locked for this user.
  locked: boolean;
  notFound: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  verifyPassword: (password: string) => Promise<void>;
}

// Loads a full patient chart. The server now returns 401 for locked patients
// (audit #4), so we surface that as `locked` rather than a generic error.
export function usePatient(mr: string | null): PatientState {
  const [patient, setPatient] = useState<FullPatient | null>(null);
  const [loading, setLoading] = useState(true);
  const [locked, setLocked] = useState(false);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!mr) {
      setPatient(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    setNotFound(false);
    setError(null);
    try {
      const data = await api<FullPatient>(`/api/patients/${encodeURIComponent(mr)}`);
      setPatient(data);
      setLocked(false);
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) {
        setLocked(true);
        setPatient(null);
      } else if (e instanceof ApiError && e.status === 404) {
        setNotFound(true);
        setPatient(null);
      } else {
        setError(e instanceof Error ? e.message : 'Failed to load patient');
        setPatient(null);
      }
    } finally {
      setLoading(false);
    }
  }, [mr]);

  useEffect(() => {
    setPatient(null);
    setLocked(false);
    setNotFound(false);
    setError(null);
    void load();
  }, [load]);

  const verifyPassword = useCallback(
    async (password: string) => {
      if (!mr) return;
      // Throws ApiError(401) on a wrong password; caller shows the message.
      await api(`/api/patients/${encodeURIComponent(mr)}/verify-password`, {
        method: 'POST',
        body: { password },
      });
      setLocked(false);
      await load();
    },
    [mr, load],
  );

  return { patient, loading, locked, notFound, error, refresh: load, verifyPassword };
}
