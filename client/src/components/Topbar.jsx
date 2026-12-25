import { Menu, Moon, Plus, Search, Sun } from 'lucide-react';
import { useTheme } from '../context/ThemeContext.jsx';

const VIEW_META = {
  dashboard: {
    title: 'Dashboard',
    subtitle: 'Track pipeline momentum, goals, and upcoming actions',
  },
  applications: {
    title: 'Applications',
    subtitle: 'Search, filter, sort, bulk-manage, and import/export jobs',
  },
  board: {
    title: 'Pipeline Board',
    subtitle: 'Drag and drop applications across stages with live updates',
  },
  interviews: {
    title: 'Interviews & Follow-ups',
    subtitle: 'Stay ahead of overdue follow-ups and scheduled rounds',
  },
  analytics: {
    title: 'Analytics',
    subtitle: 'Conversion funnels, source ROI, and compensation insights',
  },
  settings: {
    title: 'Settings',
    subtitle: 'Customize goals, currency, appearance, and workspace data',
  },
};

export default function Topbar({ activeView, onOpenMobileMenu, onOpenPalette, onAddApplication }) {
  const { theme, toggleTheme } = useTheme();
  const meta = VIEW_META[activeView] || VIEW_META.dashboard;

  return (
    <header className="topbar">
      <div className="topbar-left">
        <button
          type="button"
          className="icon-btn icon-btn-bordered mobile-menu-btn"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
        >
          <Menu size={18} />
        </button>
        <div style={{ minWidth: 0 }}>
          <h1 className="topbar-title">{meta.title}</h1>
          <p className="topbar-subtitle">{meta.subtitle}</p>
        </div>
      </div>

      <div className="topbar-actions">
        <button
          type="button"
          className="cmd-trigger"
          onClick={onOpenPalette}
          aria-label="Open command palette"
        >
          <Search size={15} />
          <span>Quick search…</span>
          <kbd className="kbd">Ctrl K</kbd>
        </button>

        <button
          type="button"
          className="icon-btn icon-btn-bordered"
          onClick={toggleTheme}
          title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
          aria-label="Toggle dark mode"
        >
          {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
        </button>

        <button type="button" className="btn btn-primary" onClick={onAddApplication}>
          <Plus size={16} />
          <span>Add Job</span>
        </button>
      </div>
    </header>
  );
}
