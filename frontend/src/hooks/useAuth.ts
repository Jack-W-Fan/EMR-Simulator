import { useCallback, useEffect, useState } from 'react';
import { api, ApiError } from '../api';
import type { User } from '../types';

export interface AuthState {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<User>;
  register: (email: string, password: string, displayName: string) => Promise<User>;
  logout: () => Promise<void>;
  saveProfile: (fields: { displayName?: string; email?: string; password?: string }) => Promise<User>;
}

// Session-cookie based auth. The real source of truth is the server session;
// we read it via GET /api/auth/me on mount.
export function useAuth(): AuthState {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api<{ user: User }>('/api/auth/me');
      setUser(data.user);
    } catch (e) {
      setUser(e instanceof ApiError && e.status === 401 ? null : null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const login = useCallback(
    async (email: string, password: string) => {
      await api('/api/auth/login', { method: 'POST', body: { email, password } });
      // /me returns the full user including role.
      const data = await api<{ user: User }>('/api/auth/me');
      setUser(data.user);
      return data.user;
    },
    [],
  );

  const register = useCallback(
    async (email: string, password: string, displayName: string) => {
      await api('/api/auth/register', { method: 'POST', body: { email, password, displayName } });
      const data = await api<{ user: User }>('/api/auth/me');
      setUser(data.user);
      return data.user;
    },
    [],
  );

  const logout = useCallback(async () => {
    try {
      await api('/api/auth/logout', { method: 'POST' });
    } catch {
      /* best-effort */
    }
    setUser(null);
  }, []);

  const saveProfile = useCallback(
    async (fields: { displayName?: string; email?: string; password?: string }) => {
      const data = await api<{ user: User }>('/api/auth/me', { method: 'PUT', body: fields });
      setUser(data.user);
      return data.user;
    },
    [],
  );

  return { user, loading, login, register, logout, saveProfile };
}
