import { STATUS_META, PRIORITY_META } from '../utils/constants.js';
import { getAvatarColor, getInitials } from '../utils/format.js';
import { useTheme } from '../context/ThemeContext.jsx';

export function StatusBadge({ status }) {
  const { theme } = useTheme();
  const meta = STATUS_META[status] || STATUS_META.Applied;
  const bg = theme === 'dark' ? meta.bgDark : meta.bgLight;
  const color = theme === 'dark' ? meta.textDark : meta.textLight;

  return (
    <span className="badge" style={{ background: bg, color }}>
      <span className="badge-dot" style={{ background: meta.color }} />
      {status}
    </span>
  );
}

export function PriorityBadge({ priority }) {
  const { theme } = useTheme();
  const meta = PRIORITY_META[priority] || PRIORITY_META.Medium;
  const bg = theme === 'dark' ? meta.bgDark : meta.bgLight;

  return (
    <span className="badge" style={{ background: bg, color: meta.color }}>
      {priority}
    </span>
  );
}

export function CompanyAvatar({ name, size = 36 }) {
  const bg = getAvatarColor(name);
  const fontSize = Math.round(size * 0.36);

  return (
    <span
      className="monogram"
      style={{
        width: size,
        height: size,
        background: bg,
        fontSize,
        borderRadius: Math.max(7, Math.round(size * 0.26)),
      }}
      aria-hidden="true"
    >
      {getInitials(name)}
    </span>
  );
}
