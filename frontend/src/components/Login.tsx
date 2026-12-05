import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

export function Login() {
  const navigate = useNavigate();
  const { user, loading, login, register, logout } = useAuth();

  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirm, setRegConfirm] = useState('');
  const [teamTab, setTeamTab] = useState<'old' | 'new'>('old');
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setStatus('');
    try {
      await login(loginEmail, loginPassword);
      navigate('/emr');
    } catch (err) {
      setStatus(err instanceof Error ? err.message : 'Login failed');
    } finally {
      setBusy(false);
    }
  };

  const handleRegister = async (e: FormEvent) => {
    e.preventDefault();
    if (regPassword !== regConfirm) {
      setStatus('Passwords do not match');
      return;
    }
    setBusy(true);
    setStatus('');
    try {
      await register(regEmail, regPassword, '');
      navigate('/emr');
    } catch (err) {
      setStatus(err instanceof Error ? err.message : 'Registration failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="landing">
      <main>
        <section className="hero">
          <div className="hero-copy">
            <h1>Welcome to CNU Tech</h1>
            <p className="subtitle">Technology • Engineering • Collaborative Healthcare</p>
          </div>
          <div className="hero-brand">
            <img
              src="/images/cnu-logo.png"
              alt="California Northstate University logo"
              className="brand-logo"
            />
            <p>California Northstate University</p>
          </div>
        </section>

        <section className="intro-section" aria-label="CNU Tech overview">
          <section className="programs-section" aria-label="CNU Tech programs">
            <h2>Explore Our Programs</h2>
            <div className="program-grid">
              <a className="program-card unlocked" href="#/wellness-grove">
                <span className="lock-icon" aria-hidden="true">
                  {user ? 'Open' : 'Locked'}
                </span>
                <h3>Wellness Grove</h3>
                <p>Welcome to a digital city that will help to grow your quantitative thinking about health data</p>
              </a>
              <a className="program-card unlocked" href="#/emr">
                <span className="lock-icon" aria-hidden="true">
                  {user ? 'Open' : 'Locked'}
                </span>
                <h3>EMR</h3>
                <p>Try our EMR simulator developed by faculty and students of our College of Medicine</p>
              </a>
              <button className="program-card locked" type="button">
                <span className="lock-icon" aria-hidden="true">
                  Locked
                </span>
                <h3>Anatomy Tutor</h3>
                <p>Interactive tools for learning and teaching human anatomy.</p>
              </button>
            </div>
          </section>

          <div className="team-photo-wrap">
            <img src="/images/team-photo.jpg" alt="CNU Tech student team" className="team-photo" />
          </div>

          <div className="intro-text">
            <article>
              <h2>Our Mission</h2>
              <p>To deliver medical solutions through the collaboration of technology and healthcare.</p>
            </article>

            <div className="team-tabs">
              <div className="team-tab-buttons">
                <button
                  className={`team-tab${teamTab === 'old' ? ' active' : ''}`}
                  type="button"
                  onClick={() => setTeamTab('old')}
                >
                  Old Team
                </button>
                <button
                  className={`team-tab${teamTab === 'new' ? ' active' : ''}`}
                  type="button"
                  onClick={() => setTeamTab('new')}
                >
                  New Team
                </button>
              </div>
              <div className="team-tab-content">
                {teamTab === 'old' && (
                  <article>
                    <h2>Old Team</h2>
                    <p>A group of students passionate about building technology that improves lives and supports healthcare.</p>
                  </article>
                )}
                {teamTab === 'new' && (
                  <article>
                    <h2>New Team</h2>
                    <p>The next generation of CNU Tech students continuing to innovate in healthcare technology.</p>
                  </article>
                )}
              </div>
            </div>
          </div>
        </section>

        <section className="auth-section" aria-label="Account access">
          {user && !loading ? (
            <div className="auth-card">
              <h2>Welcome, {user.displayName || user.email}</h2>
              <p>You are now logged in and can access all programs.</p>
              <button
                type="button"
                onClick={() => {
                  void logout();
                }}
              >
                Log Out
              </button>
            </div>
          ) : (
            <>
              <form className="auth-card" onSubmit={handleLogin}>
                <h2>Login</h2>
                <label htmlFor="loginEmail">Email</label>
                <input
                  type="email"
                  id="loginEmail"
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  autoComplete="email"
                  required
                />
                <label htmlFor="loginPassword">Password</label>
                <input
                  type="password"
                  id="loginPassword"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  autoComplete="current-password"
                  required
                />
                <div className="form-row">
                  <label className="checkbox-label">
                    <input type="checkbox" name="remember" />
                    <span>Remember me</span>
                  </label>
                  <a href="#" className="text-link">Forgot password</a>
                </div>
                <button type="submit" disabled={busy}>
                  Log In
                </button>
              </form>

              <form className="auth-card" onSubmit={handleRegister}>
                <h2>Register</h2>
                <label htmlFor="regEmail">Email</label>
                <input
                  type="email"
                  id="regEmail"
                  value={regEmail}
                  onChange={(e) => setRegEmail(e.target.value)}
                  autoComplete="email"
                  required
                />
                <label htmlFor="regPassword">Password</label>
                <input
                  type="password"
                  id="regPassword"
                  value={regPassword}
                  onChange={(e) => setRegPassword(e.target.value)}
                  autoComplete="new-password"
                  required
                />
                <label htmlFor="regConfirm">Confirm Password</label>
                <input
                  type="password"
                  id="regConfirm"
                  value={regConfirm}
                  onChange={(e) => setRegConfirm(e.target.value)}
                  autoComplete="new-password"
                  required
                />
                <label className="checkbox-label terms">
                  <input type="checkbox" name="terms" required />
                  <span>Terms and conditions</span>
                </label>
                <button type="submit" disabled={busy}>
                  Create Account
                </button>
              </form>
            </>
          )}
        </section>

        {status && (
          <p className="status-message" role="status" aria-live="polite">
            {status}
          </p>
        )}
      </main>

      <footer>&copy; 2026 CNU Tech • California Northstate University</footer>
    </div>
  );
}
