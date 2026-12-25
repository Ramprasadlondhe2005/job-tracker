import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';
import { BarChart3, IndianRupee, DollarSign, Layers, Tag } from 'lucide-react';
import { EmptyState, KpiCard } from './Primitives.jsx';
import { useTheme } from '../context/ThemeContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { formatSalaryValue } from '../utils/format.js';

const WORK_MODE_COLORS = {
  Remote: '#10B981',
  Hybrid: '#4F46E5',
  Onsite: '#F59E0B',
};

const PRIORITY_COLORS = {
  High: '#EF4444',
  Medium: '#F59E0B',
  Low: '#64748B',
};

const FUNNEL_COLORS = ['#4F46E5', '#0891B2', '#D97706', '#059669'];

export default function AnalyticsView({ stats, onAddApplication }) {
  const { theme } = useTheme();
  const { user } = useAuth();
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

  if (!stats || stats.total === 0) {
    return (
      <div className="card">
        <EmptyState
          icon={BarChart3}
          title="No analytics data yet"
          description="Add a few applications to see source conversion rates, funnel drop-off, work mode split, and salary benchmarks."
          actions={
            <button type="button" className="btn btn-primary" onClick={onAddApplication}>
              Add Application
            </button>
          }
        />
      </div>
    );
  }

  const workModeData = Object.entries(stats.byWorkMode || {})
    .map(([name, value]) => ({ name, value, color: WORK_MODE_COLORS[name] || '#64748B' }))
    .filter((d) => d.value > 0);

  const priorityData = Object.entries(stats.byPriority || {}).map(([name, count]) => ({
    name,
    count,
    fill: PRIORITY_COLORS[name] || '#64748B',
  }));

  const maxFunnel = Math.max(1, stats.funnel?.[0]?.count || 1);
  const currency = user?.defaultCurrency || 'INR';
  const salaryStats = stats.salaryStats;
  const SalaryIcon = currency === 'INR' ? IndianRupee : DollarSign;

  return (
    <>
      <div className="kpi-grid">
        <KpiCard
          label="Response Rate"
          value={`${stats.rates.responseRate}%`}
          icon={Layers}
          accentBg="var(--accent-soft)"
          accentColor="var(--accent-text)"
          meta="Reached screening, interview, or offer"
        />
        <KpiCard
          label="Interview Rate"
          value={`${stats.rates.interviewRate}%`}
          icon={BarChart3}
          accentBg="var(--warning-soft)"
          accentColor="var(--warning)"
          meta="Of submitted (excluding Wishlist)"
        />
        <KpiCard
          label="Avg Target Max"
          value={salaryStats?.avgMax ? formatSalaryValue(salaryStats.avgMax, currency) : '—'}
          icon={SalaryIcon}
          accentBg="var(--success-soft)"
          accentColor="var(--success)"
          meta={
            salaryStats
              ? `Across ${salaryStats.count} ${currency} roles`
              : `No ${currency} salary ranges logged`
          }
        />
        <KpiCard
          label="Highest Target"
          value={salaryStats?.highest ? formatSalaryValue(salaryStats.highest, currency) : '—'}
          icon={Tag}
          accentBg="var(--info-soft)"
          accentColor="var(--info)"
          meta={
            salaryStats?.avgMin
              ? `Avg min: ${formatSalaryValue(salaryStats.avgMin, currency)}`
              : 'Add min/max CTC to benchmark'
          }
        />
      </div>

      <div className="analytics-grid-2">
        {/* Funnel Card */}
        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Conversion Funnel</h2>
              <p className="card-subtitle">Stage progression relative to submitted applications</p>
            </div>
          </div>
          <div className="card-body">
            <div className="funnel-list">
              {(stats.funnel || []).map((step, i) => {
                const width = Math.round((step.count / maxFunnel) * 100);
                return (
                  <div key={step.stage} className="funnel-row">
                    <div className="funnel-meta">
                      <span style={{ fontWeight: 500 }}>{step.stage}</span>
                      <span className="mono" style={{ color: 'var(--text-muted)' }}>
                        <strong style={{ color: 'var(--text-primary)' }}>{step.count}</strong> ({width}%)
                      </span>
                    </div>
                    <div className="funnel-track">
                      <div
                        className="funnel-bar"
                        style={{
                          width: `${Math.max(step.count > 0 ? 4 : 0, width)}%`,
                          background: FUNNEL_COLORS[i % FUNNEL_COLORS.length],
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Source Performance */}
        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Source ROI Breakdown</h2>
              <p className="card-subtitle">Which platforms convert best to interviews</p>
            </div>
          </div>
          <div className="card-body" style={{ height: 260 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.bySource} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                <XAxis dataKey="source" tick={{ fill: tickColor, fontSize: 11.5 }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fill: tickColor, fontSize: 12 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="total" name="Total" fill="#4F46E5" radius={[5, 5, 0, 0]} maxBarSize={32} />
                <Bar dataKey="interviews" name="Interviews+" fill="#10B981" radius={[5, 5, 0, 0]} maxBarSize={32} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Work Mode Split */}
        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Work Mode Mix</h2>
              <p className="card-subtitle">Remote vs. Hybrid vs. Onsite roles targeted</p>
            </div>
          </div>
          <div className="card-body" style={{ height: 250, display: 'flex', alignItems: 'center' }}>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={workModeData}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={50}
                  outerRadius={82}
                  paddingAngle={3}
                  strokeWidth={0}
                >
                  {workModeData.map((d) => (
                    <Cell key={d.name} fill={d.color} />
                  ))}
                </Pie>
                <Tooltip contentStyle={tooltipStyle} />
                <Legend wrapperStyle={{ fontSize: 12.5 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Priority & Top Tags */}
        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Priority &amp; Top Skill Tags</h2>
              <p className="card-subtitle">Where your focus and target stack cluster</p>
            </div>
          </div>
          <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            <div style={{ height: 130 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={priorityData} layout="vertical" margin={{ top: 0, right: 16, left: 0, bottom: 0 }}>
                  <XAxis type="number" allowDecimals={false} hide />
                  <YAxis type="category" dataKey="name" width={64} tick={{ fill: tickColor, fontSize: 12.5 }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Bar dataKey="count" name="Applications" radius={[0, 6, 6, 0]} barSize={20}>
                    {priorityData.map((p) => (
                      <Cell key={p.name} fill={p.fill} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div>
              <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                Most Used Tags
              </div>
              {stats.topTags?.length ? (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7 }}>
                  {stats.topTags.map((t) => (
                    <span key={t.tag} className="badge badge-tag">
                      <span>{t.tag}</span>
                      <span className="mono" style={{ color: 'var(--accent-text)', fontWeight: 600 }}>
                        {t.count}
                      </span>
                    </span>
                  ))}
                </div>
              ) : (
                <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>No tags logged yet.</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
