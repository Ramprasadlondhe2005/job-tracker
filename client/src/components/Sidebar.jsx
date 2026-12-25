import {
  Briefcase,
  LayoutDashboard,
  ListChecks,
  Kanban,
  CalendarClock,
  BarChart3,
  Settings,
  LogOut,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { CompanyAvatar } from './StatusBadge.jsx';

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, group: 'Workspace' },
  { id: 'applications', label: 'Applications', icon: ListChecks, group: 'Workspace', countKey: 'total' },
  { id: 'board', label: 'Pipeline Board', icon: Kanban, group: 'Workspace' },
  { id: 'interviews', label: 'Interviews & Due', icon: CalendarClock, group: 'Workspace', badgeKey: 'overdue' },
  { id: 'analytics', label: 'Analytics', icon: BarChart3, group: 'Insights' },
  { id: 'settings', label: 'Settings', icon: Settings, group: 'Insights' },
];

export default function Sidebar({ activeView, onNavigate, stats, mobileOpen, onCloseMobile }) {
  const { user, logout } = useAuth();

  const workspaceItems = NAV_ITEMS.filter((i) => i.group === 'Workspace');
  const insightItems = NAV_ITEMS.filter((i) => i.group === 'Insights');

  const handleNav = (id) => {
    onNavigate(id);
    onCloseMobile();
  };

  return (
    <>
      {mobileOpen && (
        <div className="sidebar-backdrop" onClick={onCloseMobile} aria-hidden="true" />
      )}
      <aside className={`sidebar ${mobileOpen ? 'open' : ''}`}>
        <div className="sidebar-brand">
          <span className="brand-mark">
            <Briefcase size={16} />
          </span>
          <span className="brand-name">JobTrail</span>
          <span className="brand-badge">Pro</span>
          <button
            type="button"
            className="icon-btn icon-btn-sm mobile-menu-btn"
            style={{ marginLeft: 'auto' }}
            onClick={onCloseMobile}
            aria-label="Close navigation"
          >
            <X size={16} />
          </button>
        </div>

        <nav className="sidebar-nav" aria-label="Main navigation">
          <div className="nav-section-label">Workspace</div>
          {workspaceItems.map((item) => {
            const Icon = item.icon;
            const total = stats?.total;
            const overdue = stats?.overdue || 0;
            return (
              <button
                key={item.id}
                type="button"
                className={`nav-item ${activeView === item.id ? 'active' : ''}`}
                onClick={() => handleNav(item.id)}
              >
                <Icon size={17} />
                <span>{item.label}</span>
                {item.countKey === 'total' && total > 0 && (
                  <span className="nav-item-badge mono">{total}</span>
                )}
                {item.badgeKey === 'overdue' && overdue > 0 && (
                  <span className="nav-item-badge danger mono">{overdue}</span>
                )}
              </button>
            );
          })}

          <div className="nav-section-label" style={{ marginTop: 12 }}>
            Insights &amp; Config
          </div>
          {insightItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                className={`nav-item ${activeView === item.id ? 'active' : ''}`}
                onClick={() => handleNav(item.id)}
              >
                <Icon size={17} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          <div className="user-card">
            <CompanyAvatar name={user?.name || 'U'} size={34} />
            <div className="user-info">
              <div className="user-name">{user?.name || 'User'}</div>
              <div className="user-role">
                {user?.isDemo ? 'Demo Workspace' : user?.targetRole || user?.email}
              </div>
            </div>
            <button
              type="button"
              className="icon-btn icon-btn-sm"
              onClick={logout}
              title="Sign out"
              aria-label="Sign out"
            >
              <LogOut size={15} />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
