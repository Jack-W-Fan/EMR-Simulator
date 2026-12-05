import { lazy, useState, Suspense, type ReactNode } from 'react';
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './hooks/useAuth';
import { Login } from './components/Login';

// EMR + Wellness Grove are route-level chunks so their code (and emr.css)
// stays out of the landing-page bundle — the landing page must carry only
// style.css, exactly like the original site.
const EmrRoute = lazy(() => import('./EmrRoute').then((m) => ({ default: m.EmrRoute })));
const WellnessRoute = lazy(() => import('./WellnessRoute').then((m) => ({ default: m.WellnessRoute })));

// App-level auth gate: redirect to the landing page when not signed in
// (backed by GET /api/auth/me).
function RequireAuth({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="screen-loading">Loading…</div>;
  if (!user) return <Navigate to="/" replace />;
  return <>{children}</>;
}

export function App() {
  return (
    <HashRouter>
      <Suspense fallback={<div className="screen-loading">Loading…</div>}>
        <Routes>
          <Route path="/" element={<Login />} />
          <Route
            path="/emr"
            element={
              <RequireAuth>
                <EmrRoute />
              </RequireAuth>
            }
          />
          <Route
            path="/wellness-grove"
            element={
              <RequireAuth>
                <WellnessRoute />
              </RequireAuth>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </HashRouter>
  );
}