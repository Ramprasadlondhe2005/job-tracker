import {
  Briefcase,
  TrendingUp,
  AlertCircle,
  Trophy,
  Plus,
  Sparkles,
  CalendarClock,
  ArrowRight,
  Target,
  Activity,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { KpiCard, EmptyState } from './Primitives.jsx';
import { CompanyAvatar, StatusBadge } from './StatusBadge.jsx';
import { STATUS_META, STATUSES } from '../utils/constants.js';
import { formatDate, formatRelativeDay, formatRelativeTime } from '../utils/format.js';
import { useTheme } from '../context/ThemeContext.jsx';

export default function DashboardView({
  stats,
  loading,
  onOpenApplication,
  onNavigate,
  onAddApplication,
  onLoadSample,
  sampleLoading,
}) {
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  const gridColor = isDark ? '#253044' : '#ECEEF2';
  const tickColor = isDark ? '#94A3B8' : '#64748B';
  const tooltipStyle = {
    background: isDark ? '#111827' : '#FFFFFF',
    border: `1px solid ${isDark ? '#253044' : '#E2E6EC'}`,
    borderRadius: 10,
    fontSize: 12.5,
    color: isDark ? '#F1F5F9' : '#0F172A',
    boxShadow: '0 8px 24px rgba(15,23,42,0.14)',
  };

  if (loading && !stats) {
    return (
      <>
        <div className="kpi-grid">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="kpi-card">
              <div className="skeleton" style={{ height: 14, width: '55%' }} />
              <div className="skeleton" style={{ height: 32, width: '40%', marginTop: 4 }} />
              <div className="skeleton" style={{ height: 12, width: '70%' }} />
            </div>
          ))}
        </div>
        <div className="dashboard-grid-main">
          <div className="card card-body"><div className="skeleton" style={{ height: 260 }} /></div>
          <div className="card card-body"><div className="skeleton" style={{ height: 260 }} /></div>
        </div>
      </>
    );
  }

  if (!stats || stats.total === 0) {
    return (
      <div className="card">
        <EmptyState
          icon={Briefcase}
          title="Welcome to your JobTrail workspace"
          description="Add your first job application to unlock live KPIs, conversion funnels, Kanban stages, and interview tracking — or load 14 realistic sample roles to explore instantly."
          actions={
            <>
              <button type="button" className="btn btn-primary" onClick={onAddApplication}>
                <Plus size={16} />
                <span>Add First Application</span>
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={onLoadSample}
                disabled={sampleLoading}
              >
                <Sparkles size={16} style={{ color: 'var(--accent)' }} />
                <span>{sampleLoading ? 'Loading sample data…' : 'Load 14 Sample Jobs'}</span>
              </button>
            </>
          }
        />
      </div>
    );
  }

  const donutData = STATUSES.map((status) => ({
    name: status,
    value: stats.byStatus[status] || 0,
    color: STATUS_META[status].color,
  })).filter((d) => d.value > 0);

  const weeklyGoal = stats.weeklyGoal || 10;
  const appliedThisWeek = stats.appliedThisWeek || 0;
  const goalPct = Math.min(100, Math.round((appliedThisWeek / weeklyGoal) * 100));

  return (
    <>
      {/* Weekly Goal Banner */}
      <div className="goal-banner">
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <span
            style={{
              width: 42,
              height: 42,
              borderRadius: 12,
              background: 'var(--accent-soft)',
              color: 'var(--accent-text)',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <Target size={20} />
          </span>
          <div>
            <div style={{ fontWeight: 600, fontSize: 14.5 }}>
              Weekly Application Goal: <span className="mono">{appliedThisWeek} / {weeklyGoal}</span>
            </div>
            <div style={{ fontSize: 12.5, color: 'var(--text-muted)', marginTop: 2 }}>
              {goalPct >= 100
                ? 'Goal smashed this week! Keep following up on active leads.'
                : `${weeklyGoal - appliedThisWeek} more application${weeklyGoal - appliedThisWeek === 1 ? '' : 's'} to hit this week's target.`}
            </div>
          </div>
        </div>
        <div className="goal-progress-wrap">
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: 'var(--text-muted)' }}>
            <span>Momentum</span>
            <span className="mono" style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{goalPct}%</span>
          </div>
          <div className="progress-track">
            <div className="progress-fill" style={{ width: `${goalPct}%` }} />
          </div>
        </div>
      </div>

      {/* KPI Row */}
      <div className="kpi-grid">
        <KpiCard
          label="Total Applications"
          value={stats.total}
          icon={Briefcase}
          accentBg="var(--accent-soft)"
          accentColor="var(--accent-text)"
          meta={
            <>
              <span className="mono" style={{ color: 'var(--text-primary)', fontWeight: 600 }}>
                {stats.active}
              </span>{' '}
              active in pipeline
            </>
          }
        />
        <KpiCard
          label="Response Rate"
          value={`${stats.rates.responseRate}%`}
          icon={TrendingUp}
          accentBg="var(--info-soft)"
          accentColor="var(--info)"
          meta={`${stats.rates.interviewRate}% reached interview stage`}
        />
        <KpiCard
          label="Offers Received"
          value={stats.byStatus.Offer || 0}
          icon={Trophy}
          accentBg="var(--success-soft)"
          accentColor="var(--success)"
          meta={`${stats.rates.offerRate}% offer conversion`}
        />
        <KpiCard
          label="Overdue Follow-ups"
          value={stats.overdue}
          icon={AlertCircle}
          accentBg={stats.overdue > 0 ? 'var(--danger-soft)' : 'var(--bg-surface-hover)'}
          accentColor={stats.overdue > 0 ? 'var(--danger)' : 'var(--text-muted)'}
          meta={
            stats.overdue > 0
              ? 'Action needed — active applications'
              : 'All caught up on follow-ups!'
          }
        />
      </div>

      {/* Charts Row */}
      <div className="dashboard-grid-main">
        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Application Momentum</h2>
              <p className="card-subtitle">Applications vs. responses over the last 6 months</p>
            </div>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => onNavigate('analytics')}
            >
              <span>Deep dive</span>
              <ArrowRight size={14} />
            </button>
          </div>
          <div className="card-body" style={{ height: 270 }}>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={stats.monthlyTrend} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
                <defs>
                  <linearGradient id="jtAppsGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#4F46E5" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#4F46E5" stopOpacity={0.02} />
                  </linearGradient>
                  <linearGradient id="jtRespGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10B981" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#10B981" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                <XAxis dataKey="label" tick={{ fill: tickColor, fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fill: tickColor, fontSize: 12 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Area
                  type="monotone"
                  dataKey="applications"
                  name="Applications"
                  stroke="#4F46E5"
                  strokeWidth={2.2}
                  fill="url(#jtAppsGrad)"
                />
                <Area
                  type="monotone"
                  dataKey="responses"
                  name="Responses"
                  stroke="#10B981"
                  strokeWidth={2.2}
                  fill="url(#jtRespGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Pipeline Breakdown</h2>
              <p className="card-subtitle">Distribution across current stages</p>
            </div>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => onNavigate('board')}
            >
              <span>Board</span>
              <ArrowRight size={14} />
            </button>
          </div>
          <div className="card-body">
            <div style={{ height: 175 }}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={donutData}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={52}
                    outerRadius={76}
                    paddingAngle={2.5}
                    strokeWidth={0}
                  >
                    {donutData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={tooltipStyle} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="status-legend">
              {donutData.map((d) => (
                <div key={d.name} className="status-legend-row">
                  <span className="status-legend-left">
                    <span className="badge-dot" style={{ background: d.color, width: 8, height: 8 }} />
                    <span>{d.name}</span>
                  </span>
                  <span className="mono" style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                    {d.value}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Action Panels */}
      <div className="dashboard-grid-bottom">
        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Follow-ups Due &amp; Upcoming</h2>
              <p className="card-subtitle">Active applications needing attention in the next 7 days</p>
            </div>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => onNavigate('interviews')}
            >
              <span>View all</span>
              <ArrowRight size={14} />
            </button>
          </div>
          <div className="card-body">
            {stats.upcomingFollowUps.length === 0 ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: 'var(--text-muted)', fontSize: 13 }}>
                <CalendarClock size={18} />
                <span>No urgent follow-ups due this week.</span>
              </div>
            ) : (
              <div className="action-list">
                {stats.upcomingFollowUps.slice(0, 5).map((item) => (
                  <div key={item._id} className="action-row">
                    <div
                      className="action-row-main"
                      onClick={() => onOpenApplication(item._id)}
                    >
                      <CompanyAvatar name={item.company} size={34} />
                      <div style={{ minWidth: 0 }}>
                        <div className="action-row-title">{item.company}</div>
                        <div className="action-row-sub">{item.role}</div>
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
                      <StatusBadge status={item.status} />
                      <span
                        className={`badge ${item.isOverdue ? 'badge-overdue' : 'badge-tag'}`}
                        title={formatDate(item.followUpDate)}
                      >
                        {formatRelativeDay(item.followUpDate)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Recent Activity</h2>
              <p className="card-subtitle">Latest pipeline moves, interviews, and notes</p>
            </div>
            <Activity size={17} style={{ color: 'var(--text-faint)' }} />
          </div>
          <div className="card-body">
            {stats.recentActivity.length === 0 ? (
              <p style={{ color: 'var(--text-muted)', fontSize: 13 }}>No activity yet.</p>
            ) : (
              <div className="action-list">
                {stats.recentActivity.slice(0, 5).map((ev, idx) => (
                  <div key={`${ev.applicationId}-${idx}`} className="action-row">
                    <div
                      className="action-row-main"
                      onClick={() => onOpenApplication(ev.applicationId)}
                    >
                      <CompanyAvatar name={ev.company} size={32} />
                      <div style={{ minWidth: 0 }}>
                        <div className="action-row-title">{ev.company}</div>
                        <div className="action-row-sub">{ev.message}</div>
                      </div>
                    </div>
                    <span className="mono" style={{ fontSize: 11.5, color: 'var(--text-faint)', flexShrink: 0 }}>
                      {formatRelativeTime(ev.createdAt)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
