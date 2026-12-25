import { useState } from 'react';
import {
  Download,
  Loader2,
  Moon,
  Save,
  Sparkles,
  Sun,
  UserCheck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useTheme } from '../context/ThemeContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { CURRENCIES } from '../utils/constants.js';
import { extractErrorMessage } from '../utils/format.js';

export default function SettingsView({ onLoadSample, onExportCsv, sampleLoading }) {
  const { user, updateProfile } = useAuth();
  const { theme, setTheme } = useTheme();
  const toast = useToast();

  const [form, setForm] = useState({
    name: user?.name || '',
    targetRole: user?.targetRole || '',
    weeklyGoal: user?.weeklyGoal || 10,
    defaultCurrency: user?.defaultCurrency || 'INR',
  });
  const [saving, setSaving] = useState(false);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateProfile({
        name: form.name.trim(),
        targetRole: form.targetRole.trim(),
        weeklyGoal: Number(form.weeklyGoal),
        defaultCurrency: form.defaultCurrency,
      });
      toast.success('Profile preferences saved!');
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to save settings'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="settings-grid">
      <div className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <UserCheck size={17} style={{ color: 'var(--accent)' }} />
              Profile &amp; Goals
            </h2>
            <p className="card-subtitle">Personalize your weekly application target and currency</p>
          </div>
        </div>
        <div className="card-body">
          {user?.isDemo && (
            <div className="alert alert-info" style={{ marginBottom: 14 }}>
              You are exploring the shared <strong>Demo Workspace</strong>. Create a free account anytime to keep your real pipeline private.
            </div>
          )}
          <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="field">
              <label className="field-label" htmlFor="set-name">Display Name</label>
              <input
                id="set-name"
                className="input"
                value={form.name}
                onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                required
                minLength={2}
              />
            </div>

            <div className="field">
              <label className="field-label" htmlFor="set-email">Account Email</label>
              <input id="set-email" className="input" value={user?.email || ''} disabled />
            </div>

            <div className="field">
              <label className="field-label" htmlFor="set-role">Target Role</label>
              <input
                id="set-role"
                className="input"
                placeholder="e.g. Full Stack Engineer (SDE-1)"
                value={form.targetRole}
                onChange={(e) => setForm((p) => ({ ...p, targetRole: e.target.value }))}
              />
            </div>

            <div className="form-grid-2">
              <div className="field">
                <label className="field-label" htmlFor="set-goal">Weekly Goal (apps/week)</label>
                <input
                  id="set-goal"
                  type="number"
                  min={1}
                  max={100}
                  className="input mono"
                  value={form.weeklyGoal}
                  onChange={(e) => setForm((p) => ({ ...p, weeklyGoal: e.target.value }))}
                  required
                />
              </div>
              <div className="field">
                <label className="field-label" htmlFor="set-curr">Default Currency</label>
                <select
                  id="set-curr"
                  className="select"
                  value={form.defaultCurrency}
                  onChange={(e) => setForm((p) => ({ ...p, defaultCurrency: e.target.value }))}
                >
                  {CURRENCIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 4 }}>
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? <Loader2 size={15} className="spin" /> : <Save size={15} />}
                <span>{saving ? 'Saving…' : 'Save Preferences'}</span>
              </button>
            </div>
          </form>
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Appearance</h2>
              <p className="card-subtitle">Choose how JobTrail looks on this device</p>
            </div>
          </div>
          <div className="card-body" style={{ display: 'flex', gap: 10 }}>
            <button
              type="button"
              className={`btn ${theme === 'light' ? 'btn-primary' : 'btn-secondary'}`}
              style={{ flex: 1 }}
              onClick={() => setTheme('light')}
            >
              <Sun size={16} />
              <span>Light Mode</span>
            </button>
            <button
              type="button"
              className={`btn ${theme === 'dark' ? 'btn-primary' : 'btn-secondary'}`}
              style={{ flex: 1 }}
              onClick={() => setTheme('dark')}
            >
              <Moon size={16} />
              <span>Dark Mode</span>
            </button>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Workspace Data</h2>
              <p className="card-subtitle">Export backups safely or populate sample applications</p>
            </div>
          </div>
          <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <button type="button" className="btn btn-secondary" onClick={onExportCsv} style={{ justifyContent: 'flex-start' }}>
              <Download size={16} />
              <span>Export all applications as CSV (formula-safe)</span>
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              disabled={sampleLoading}
              onClick={() => onLoadSample(true)}
              style={{ justifyContent: 'flex-start' }}
            >
              <Sparkles size={16} style={{ color: 'var(--accent)' }} />
              <span>{sampleLoading ? 'Resetting sample data…' : 'Replace workspace with 14 sample jobs'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
