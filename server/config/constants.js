const STATUSES = [
  'Wishlist',
  'Applied',
  'Screening',
  'Interview',
  'Offer',
  'Rejected',
  'Withdrawn',
];

const TERMINAL_STATUSES = ['Offer', 'Rejected', 'Withdrawn'];
const ACTIVE_STATUSES = STATUSES.filter((s) => !TERMINAL_STATUSES.includes(s));
const RESPONSE_STATUSES = ['Screening', 'Interview', 'Offer'];
const INTERVIEW_STAGE_STATUSES = ['Interview', 'Offer'];

const PRIORITIES = ['Low', 'Medium', 'High'];
const WORK_MODES = ['Remote', 'Hybrid', 'Onsite'];
const SOURCES = [
  'LinkedIn',
  'Indeed',
  'Company Site',
  'Referral',
  'Naukri',
  'Wellfound',
  'Other',
];
const CURRENCIES = ['INR', 'USD', 'EUR', 'GBP'];
const INTERVIEW_TYPES = [
  'Phone Screen',
  'Online Assessment',
  'Technical',
  'System Design',
  'Managerial',
  'HR',
  'Final',
];
const INTERVIEW_STATUSES = ['Scheduled', 'Completed', 'Passed', 'Failed', 'Cancelled'];

module.exports = {
  STATUSES,
  TERMINAL_STATUSES,
  ACTIVE_STATUSES,
  RESPONSE_STATUSES,
  INTERVIEW_STAGE_STATUSES,
  PRIORITIES,
  WORK_MODES,
  SOURCES,
  CURRENCIES,
  INTERVIEW_TYPES,
  INTERVIEW_STATUSES,
};
