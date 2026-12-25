export const STATUSES = [
  'Wishlist',
  'Applied',
  'Screening',
  'Interview',
  'Offer',
  'Rejected',
  'Withdrawn',
];

export const KANBAN_STATUSES = [
  'Wishlist',
  'Applied',
  'Screening',
  'Interview',
  'Offer',
  'Rejected',
];

export const TERMINAL_STATUSES = ['Offer', 'Rejected', 'Withdrawn'];
export const PRIORITIES = ['Low', 'Medium', 'High'];
export const WORK_MODES = ['Remote', 'Hybrid', 'Onsite'];
export const SOURCES = [
  'LinkedIn',
  'Indeed',
  'Company Site',
  'Referral',
  'Naukri',
  'Wellfound',
  'Other',
];
export const CURRENCIES = ['INR', 'USD', 'EUR', 'GBP'];
export const INTERVIEW_TYPES = [
  'Phone Screen',
  'Online Assessment',
  'Technical',
  'System Design',
  'Managerial',
  'HR',
  'Final',
];
export const INTERVIEW_STATUSES = ['Scheduled', 'Completed', 'Passed', 'Failed', 'Cancelled'];

export const STATUS_META = {
  Wishlist: {
    color: '#64748B',
    bgLight: '#F1F5F9',
    textLight: '#475569',
    bgDark: 'rgba(148,163,184,0.14)',
    textDark: '#CBD5E1',
  },
  Applied: {
    color: '#2563EB',
    bgLight: '#EFF6FF',
    textLight: '#1D4ED8',
    bgDark: 'rgba(59,130,246,0.16)',
    textDark: '#93C5FD',
  },
  Screening: {
    color: '#0891B2',
    bgLight: '#ECFEFF',
    textLight: '#0E7490',
    bgDark: 'rgba(6,182,212,0.16)',
    textDark: '#67E8F9',
  },
  Interview: {
    color: '#D97706',
    bgLight: '#FFFBEB',
    textLight: '#B45309',
    bgDark: 'rgba(245,158,11,0.16)',
    textDark: '#FCD34D',
  },
  Offer: {
    color: '#059669',
    bgLight: '#ECFDF5',
    textLight: '#047857',
    bgDark: 'rgba(16,185,129,0.16)',
    textDark: '#6EE7B7',
  },
  Rejected: {
    color: '#E11D48',
    bgLight: '#FFF1F2',
    textLight: '#BE123C',
    bgDark: 'rgba(244,63,94,0.16)',
    textDark: '#FDA4AF',
  },
  Withdrawn: {
    color: '#78716C',
    bgLight: '#F5F5F4',
    textLight: '#57534E',
    bgDark: 'rgba(168,162,158,0.16)',
    textDark: '#D6D3D1',
  },
};

export const PRIORITY_META = {
  High: { color: '#DC2626', bgLight: '#FEF2F2', bgDark: 'rgba(239,68,68,0.16)' },
  Medium: { color: '#D97706', bgLight: '#FFFBEB', bgDark: 'rgba(245,158,11,0.16)' },
  Low: { color: '#64748B', bgLight: '#F1F5F9', bgDark: 'rgba(148,163,184,0.14)' },
};

export const AVATAR_COLORS = [
  '#4F46E5', '#2563EB', '#0891B2', '#059669', '#D97706',
  '#DC2626', '#7C3AED', '#DB2777', '#0D9488', '#475569',
];
