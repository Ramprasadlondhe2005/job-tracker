import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Search,
  LayoutDashboard,
  ListChecks,
  Kanban,
  CalendarClock,
  BarChart3,
  Settings,
  Plus,
  Download,
  Moon,
  Sun,
} from 'lucide-react';
import { CompanyAvatar, StatusBadge } from './StatusBadge.jsx';
import { useTheme } from '../context/ThemeContext.jsx';

export default function CommandPalette({
  open,
  applications,
  onClose,
  onNavigate,
  onAddApplication,
  onExportCsv,
  onSelectApplication,
}) {
  const { theme, toggleTheme } = useTheme();
  const [query, setQuery] = useState('');
  const inputRef = useRef(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const actions = useMemo(
    () => [
      { id: 'add', label: 'Add new application', hint: 'N', icon: Plus, run: () => onAddApplication() },
      { id: 'nav-dashboard', label: 'Go to Dashboard', icon: LayoutDashboard, run: () => onNavigate('dashboard') },
      { id: 'nav-apps', label: 'Go to Applications', icon: ListChecks, run: () => onNavigate('applications') },
      { id: 'nav-board', label: 'Go to Pipeline Board (Kanban)', icon: Kanban, run: () => onNavigate('board') },
      { id: 'nav-interviews', label: 'Go to Interviews & Follow-ups', icon: CalendarClock, run: () => onNavigate('interviews') },
      { id: 'nav-analytics', label: 'Go to Analytics', icon: BarChart3, run: () => onNavigate('analytics') },
      { id: 'nav-settings', label: 'Go to Settings', icon: Settings, run: () => onNavigate('settings') },
      { id: 'export', label: 'Export applications to CSV', icon: Download, run: () => onExportCsv() },
      {
        id: 'theme',
        label: `Switch to ${theme === 'dark' ? 'Light' : 'Dark'} mode`,
        icon: theme === 'dark' ? Sun : Moon,
        run: () => toggleTheme(),
      },
    ],
    [theme, toggleTheme, onAddApplication, onNavigate, onExportCsv]
  );

  if (!open) return null;

  const q = query.trim().toLowerCase();
  const matchedActions = actions.filter((a) => !q || a.label.toLowerCase().includes(q));
  const matchedApps = (applications || [])
    .filter(
      (app) =>
        !q ||
        app.company.toLowerCase().includes(q) ||
        app.role.toLowerCase().includes(q) ||
        app.status.toLowerCase().includes(q)
    )
    .slice(0, 6);

  const runAndClose = (fn) => {
    onClose();
    fn();
  };

  return (
    <div className="overlay" onMouseDown={onClose} role="dialog" aria-modal="true" style={{ alignItems: 'flex-start', paddingTop: '14vh' }}>
      <div className="modal cmd-modal" onMouseDown={(e) => e.stopPropagation()}>
        <div className="cmd-input-wrap">
          <Search size={17} style={{ color: 'var(--text-faint)' }} />
          <input
            ref={inputRef}
            className="cmd-input"
            placeholder="Search applications or jump to a command…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <kbd className="kbd">ESC</kbd>
        </div>

        <div className="cmd-list">
          {matchedApps.length > 0 && (
            <>
              <div className="cmd-group-label">Applications</div>
              {matchedApps.map((app) => (
                <button
                  key={app._id}
                  type="button"
                  className="cmd-item"
                  onClick={() => runAndClose(() => onSelectApplication(app._id))}
                >
                  <CompanyAvatar name={app.company} size={24} />
                  <span style={{ fontWeight: 500 }}>{app.company}</span>
                  <span style={{ color: 'var(--text-muted)', fontSize: 12.5 }}>— {app.role}</span>
                  <span className="cmd-item-hint">
                    <StatusBadge status={app.status} />
                  </span>
                </button>
              ))}
            </>
          )}

          {matchedActions.length > 0 && (
            <>
              <div className="cmd-group-label">Quick Actions</div>
              {matchedActions.map((act) => {
                const Icon = act.icon;
                return (
                  <button
                    key={act.id}
                    type="button"
                    className="cmd-item"
                    onClick={() => runAndClose(act.run)}
                  >
                    <Icon size={15} style={{ color: 'var(--text-muted)' }} />
                    <span>{act.label}</span>
                    {act.hint && <kbd className="kbd cmd-item-hint">{act.hint}</kbd>}
                  </button>
                );
              })}
            </>
          )}

          {matchedApps.length === 0 && matchedActions.length === 0 && (
            <div style={{ padding: '24px 12px', textAlign: 'center', fontSize: 13, color: 'var(--text-muted)' }}>
              No matching commands or applications for &ldquo;{query}&rdquo;.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
