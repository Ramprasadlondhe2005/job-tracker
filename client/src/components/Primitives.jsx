export function EmptyState({ icon: Icon, title, description, actions }) {
  return (
    <div className="empty-state">
      {Icon && (
        <div className="empty-state-icon">
          <Icon size={22} />
        </div>
      )}
      <h3>{title}</h3>
      {description && <p>{description}</p>}
      {actions && <div className="empty-state-actions">{actions}</div>}
    </div>
  );
}

export function KpiCard({ label, value, meta, icon: Icon, accentBg, accentColor }) {
  return (
    <div className="kpi-card">
      <div className="kpi-top">
        <span className="kpi-label">{label}</span>
        {Icon && (
          <span
            className="kpi-icon"
            style={{
              background: accentBg || 'var(--accent-soft)',
              color: accentColor || 'var(--accent-text)',
            }}
          >
            <Icon size={17} />
          </span>
        )}
      </div>
      <div className="kpi-value">{value}</div>
      {meta && <div className="kpi-meta">{meta}</div>}
    </div>
  );
}
