import { useState } from 'react';
import {
  Briefcase,
  CheckCircle2,
  Moon,
  Sun,
  Sparkles,
  Loader2,
  ArrowRight,
  BarChart3,
  Kanban,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useTheme } from '../context/ThemeContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { extractErrorMessage } from '../utils/format.js';

export default function AuthScreen() {
  const { login, register, demoLogin } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const toast = useToast();

  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    targetRole: '',
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (error) setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (mode === 'login') {
        await login({ email: form.email, password: form.password });
        toast.success('Welcome back to JobTrail!');
      } else {
        await register({
          name: form.name,
          email: form.email,
          password: form.password,
          targetRole: form.targetRole,
        });
        toast.success('Account created! Your workspace is ready.');
      }
    } catch (err) {
      setError(extractErrorMessage(err, 'Authentication failed'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemo = async () => {
    setError('');
    setDemoLoading(true);
    try {
      await demoLogin();
      toast.success('Loaded interactive demo workspace with sample applications');
    } catch (err) {
      setError(extractErrorMessage(err, 'Could not start demo session'));
    } finally {
      setDemoLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <aside className="auth-hero">
        <div className="auth-hero-brand">
          <span className="brand-mark">
            <Briefcase size={17} />
          </span>
          <span>JobTrail</span>
        </div>

        <div>
          <h1 className="auth-hero-headline">
            Turn your job hunt into a high-signal pipeline.
          </h1>
          <p className="auth-hero-copy">
            Track every application, run drag-and-drop Kanban stages, manage interview rounds,
            visualize conversion funnels, and never miss a recruiter follow-up.
          </p>

          <div className="auth-preview-grid">
            <div className="auth-preview-card">
              <div className="auth-preview-value">42%</div>
              <div className="auth-preview-label">Response Rate</div>
            </div>
            <div className="auth-preview-card">
              <div className="auth-preview-value">6</div>
              <div className="auth-preview-label">Pipeline Stages</div>
            </div>
            <div className="auth-preview-card">
              <div className="auth-preview-value">CSV</div>
              <div className="auth-preview-label">Safe Import/Export</div>
            </div>
          </div>

          <div className="auth-features">
            <div className="auth-feature-item">
              <Kanban size={16} style={{ color: '#A5B4FC' }} />
              <span>Drag-and-drop Kanban board with optimistic updates &amp; audit trail</span>
            </div>
            <div className="auth-feature-item">
              <BarChart3 size={16} style={{ color: '#6EE7B7' }} />
              <span>MongoDB aggregation analytics — funnel, source ROI &amp; trends</span>
            </div>
            <div className="auth-feature-item">
              <ShieldCheck size={16} style={{ color: '#FCD34D' }} />
              <span>JWT + httpOnly cookies, Zod validation &amp; rate-limited REST API</span>
            </div>
          </div>
        </div>

        <div className="auth-hero-foot">
          Built with MongoDB · Express · React · Vite · Recharts
        </div>
      </aside>

      <main className="auth-panel">
        <button
          type="button"
          className="icon-btn icon-btn-bordered auth-theme-toggle"
          onClick={toggleTheme}
          title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
          aria-label="Toggle theme"
        >
          {theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
        </button>

        <div className="auth-card">
          <div>
            <h2 className="auth-card-title">
              {mode === 'login' ? 'Sign in to JobTrail' : 'Create your workspace'}
            </h2>
            <p className="auth-card-subtitle">
              {mode === 'login'
                ? 'Welcome back. Pick up right where your pipeline left off.'
                : 'Start tracking applications, interviews, and offers in seconds.'}
            </p>
          </div>

          <div className="auth-switch" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'login'}
              className={mode === 'login' ? 'active' : ''}
              onClick={() => { setMode('login'); setError(''); }}
            >
              Sign In
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'register'}
              className={mode === 'register' ? 'active' : ''}
              onClick={() => { setMode('register'); setError(''); }}
            >
              Create Account
            </button>
          </div>

          {error && <div className="alert alert-danger">{error}</div>}

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {mode === 'register' && (
              <>
                <div className="field">
                  <label className="field-label" htmlFor="auth-name">
                    Full Name <span className="field-required">*</span>
                  </label>
                  <input
                    id="auth-name"
                    name="name"
                    className="input"
                    placeholder="e.g. Ramprasad Sharma"
                    value={form.name}
                    onChange={handleChange}
                    required
                    minLength={2}
                  />
                </div>
                <div className="field">
                  <label className="field-label" htmlFor="auth-role">
                    Target Role (optional)
                  </label>
                  <input
                    id="auth-role"
                    name="targetRole"
                    className="input"
                    placeholder="e.g. Full Stack Engineer (SDE-1)"
                    value={form.targetRole}
                    onChange={handleChange}
                  />
                </div>
              </>
            )}

            <div className="field">
              <label className="field-label" htmlFor="auth-email">
                Email <span className="field-required">*</span>
              </label>
              <input
                id="auth-email"
                name="email"
                type="email"
                className="input"
                placeholder="you@example.com"
                value={form.email}
                onChange={handleChange}
                autoComplete="email"
                required
              />
            </div>

            <div className="field">
              <label className="field-label" htmlFor="auth-password">
                Password <span className="field-required">*</span>
              </label>
              <input
                id="auth-password"
                name="password"
                type="password"
                className="input"
                placeholder={mode === 'register' ? 'Minimum 6 characters' : 'Enter your password'}
                value={form.password}
                onChange={handleChange}
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                minLength={mode === 'register' ? 6 : 1}
                required
              />
            </div>

            <button type="submit" className="btn btn-primary btn-lg" disabled={submitting || demoLoading}>
              {submitting ? (
                <>
                  <Loader2 size={16} className="spin" />
                  <span>{mode === 'login' ? 'Signing in…' : 'Creating account…'}</span>
                </>
              ) : (
                <>
                  <span>{mode === 'login' ? 'Sign In' : 'Create Free Account'}</span>
                  <ArrowRight size={16} />
                </>
              )}
            </button>
          </form>

          <div className="auth-divider">OR</div>

          <button
            type="button"
            className="btn btn-secondary btn-lg"
            onClick={handleDemo}
            disabled={demoLoading || submitting}
          >
            {demoLoading ? (
              <>
                <Loader2 size={16} className="spin" />
                <span>Launching Demo…</span>
              </>
            ) : (
              <>
                <Sparkles size={16} style={{ color: 'var(--accent)' }} />
                <span>Explore Live Demo Workspace</span>
              </>
            )}
          </button>

          <p style={{ fontSize: 12, color: 'var(--text-faint)', textAlign: 'center', lineHeight: 1.5 }}>
            <CheckCircle2 size={12} style={{ verticalAlign: -2, marginRight: 4, color: 'var(--success)' }} />
            Demo mode opens a pre-seeded shared workspace with 14 sample tech applications.
          </p>
        </div>
      </main>
    </div>
  );
}
