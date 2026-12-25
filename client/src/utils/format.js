import { AVATAR_COLORS, TERMINAL_STATUSES } from './constants.js';

export function getInitials(name = '') {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

export function getAvatarColor(seed = '') {
  let hash = 0;
  const str = String(seed);
  for (let i = 0; i < str.length; i += 1) {
    hash = str.charCodeAt(i) + ((hash << 5) - hash);
  }
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
}

export function formatDate(value, options) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-IN', options || {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

export function formatDateTime(value) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function toDateInputValue(value) {
  if (!value) return '';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  return d.toISOString().split('T')[0];
}

export function getTodayInputValue() {
  return new Date().toISOString().split('T')[0];
}

export function addDaysToDateInput(days) {
  const d = new Date();
  d.setUTCHours(0, 0, 0, 0);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().split('T')[0];
}

export function getStartOfTodayUTC() {
  const d = new Date();
  d.setUTCHours(0, 0, 0, 0);
  return d;
}

export function isFollowUpOverdue(app) {
  if (!app?.followUpDate) return false;
  if (TERMINAL_STATUSES.includes(app.status)) return false;
  return new Date(app.followUpDate) < getStartOfTodayUTC();
}

export function getDaysFromToday(value) {
  if (!value) return null;
  const target = new Date(value);
  if (Number.isNaN(target.getTime())) return null;
  target.setUTCHours(0, 0, 0, 0);
  const diffMs = target.getTime() - getStartOfTodayUTC().getTime();
  return Math.round(diffMs / 86400000);
}

export function formatRelativeDay(value) {
  const diff = getDaysFromToday(value);
  if (diff === null) return '—';
  if (diff === 0) return 'Today';
  if (diff === 1) return 'Tomorrow';
  if (diff === -1) return 'Yesterday';
  if (diff < -1) return `${Math.abs(diff)}d overdue`;
  return `In ${diff}d`;
}

export function formatRelativeTime(value) {
  if (!value) return '';
  const diffSec = Math.floor((Date.now() - new Date(value).getTime()) / 1000);
  if (diffSec < 60) return 'just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  const days = Math.floor(diffSec / 86400);
  if (days < 30) return `${days}d ago`;
  return formatDate(value);
}

export function formatSalaryValue(amount, currency = 'INR') {
  if (amount === null || amount === undefined || Number.isNaN(Number(amount))) return '';
  const num = Number(amount);
  if (currency === 'INR') {
    if (num >= 10000000) return `₹${(num / 10000000).toFixed(1).replace(/\.0$/, '')} Cr`;
    if (num >= 100000) return `₹${(num / 100000).toFixed(1).replace(/\.0$/, '')} LPA`;
    return `₹${num.toLocaleString('en-IN')}`;
  }
  const symbolMap = { USD: '$', EUR: '€', GBP: '£' };
  const sym = symbolMap[currency] || '';
  if (num >= 1000) return `${sym}${(num / 1000).toFixed(0)}k`;
  return `${sym}${num.toLocaleString('en-US')}`;
}

export function formatSalaryRange(min, max, currency = 'INR') {
  const hasMin = min !== null && min !== undefined;
  const hasMax = max !== null && max !== undefined;
  if (!hasMin && !hasMax) return '—';
  if (hasMin && hasMax) {
    if (currency === 'INR' && min >= 100000 && max >= 100000) {
      const a = (min / 100000).toFixed(1).replace(/\.0$/, '');
      const b = (max / 100000).toFixed(1).replace(/\.0$/, '');
      return `₹${a}–${b} LPA`;
    }
    return `${formatSalaryValue(min, currency)} – ${formatSalaryValue(max, currency)}`;
  }
  if (hasMin) return `${formatSalaryValue(min, currency)}+`;
  return `Up to ${formatSalaryValue(max, currency)}`;
}

export function extractErrorMessage(err, fallback = 'Something went wrong') {
  return (
    err?.response?.data?.message ||
    err?.response?.data?.errors?.[0] ||
    err?.message ||
    fallback
  );
}
