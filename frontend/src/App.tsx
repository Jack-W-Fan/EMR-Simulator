import { useState, type ReactNode } from 'react';
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './hooks/useAuth';
import { Login } from './components/Login';
import { Schedule } from './components/Schedule';
import { PatientChart } from './components/PatientChart';
import { WellnessGrove } from './components/WellnessGrove';

// App-level auth gate: redirect to the landing page when not signed in
// (backed by GET /api/auth/me).
function RequireAuth({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="screen-loading">Loading…</div>;
  if (!user) return <Navigate to="/" replace />;
  return <>{children}</>;
}

function EmrShell() {
  const [mr, setMr] = useState<string | null>(null);
  if (mr) return <PatientChart mr={mr} onBack={() => setMr(null)} />;
  return <Schedule onSelect={setMr} />;
}

export function App() {
  return (
    <HashRouter>
      <Routes>
        <Route path="/" element={<Login />} />
        <Route
          path="/emr"
          element={
            <RequireAuth>
              <EmrShell />
            </RequireAuth>
          }
        />
        <Route
          path="/wellness-grove"
          element={
            <RequireAuth>
              <WellnessGrove />
            </RequireAuth>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </HashRouter>
  );
}
