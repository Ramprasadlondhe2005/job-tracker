const { z } = require('zod');
const {
  STATUSES,
  PRIORITIES,
  WORK_MODES,
  SOURCES,
  CURRENCIES,
  INTERVIEW_TYPES,
  INTERVIEW_STATUSES,
} = require('../config/constants');

function parseValidDate(value) {
  if (value === null || value === undefined || value === '') return null;
  if (typeof value === 'number' && !Number.isFinite(value)) return 'INVALID';
  if (typeof value === 'boolean') return 'INVALID';
  const dateStr = String(value).trim();
  // Normalize bare YYYY-MM-DD to UTC midnight to avoid timezone shift bugs
  const normalized = /^\d{4}-\d{2}-\d{2}$/.test(dateStr)
    ? `${dateStr}T00:00:00.000Z`
    : dateStr;
  const parsed = new Date(normalized);
  if (Number.isNaN(parsed.getTime())) return 'INVALID';
  return parsed;
}

const requiredDateSchema = z
  .any()
  .refine((v) => v !== null && v !== undefined && String(v).trim() !== '', {
    message: 'Date is required',
  })
  .transform((v, ctx) => {
    const parsed = parseValidDate(v);
    if (parsed === null || parsed === 'INVALID') {
      ctx.addIssue({ code: 'custom', message: 'Must be a valid date' });
      return z.NEVER;
    }
    return parsed;
  });

const optionalNullableDateSchema = z
  .any()
  .transform((v, ctx) => {
    if (v === undefined) return undefined;
    const parsed = parseValidDate(v);
    if (parsed === 'INVALID') {
      ctx.addIssue({ code: 'custom', message: 'Must be a valid date' });
      return z.NEVER;
    }
    return parsed;
  })
  .optional();

const safeUrlSchema = z
  .string()
  .trim()
  .max(500)
  .refine(
    (val) => {
      if (!val) return true;
      try {
        const parsed = new URL(val);
        return parsed.protocol === 'http:' || parsed.protocol === 'https:';
      } catch {
        return false;
      }
    },
    { message: 'URL must start with http:// or https://' }
  );

const nullableNumberSchema = z
  .union([z.number(), z.string(), z.null()])
  .transform((val, ctx) => {
    if (val === null || val === '') return null;
    const num = Number(val);
    if (!Number.isFinite(num) || num < 0) {
      ctx.addIssue({ code: 'custom', message: 'Must be a non-negative number' });
      return z.NEVER;
    }
    return num;
  })
  .optional();

const contactSchema = z
  .object({
    name: z.string().trim().max(100).optional().default(''),
    email: z
      .string()
      .trim()
      .max(150)
      .refine((v) => !v || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), {
        message: 'Invalid contact email',
      })
      .optional()
      .default(''),
    role: z.string().trim().max(100).optional().default(''),
  })
  .optional();

const tagsSchema = z
  .union([z.array(z.string()), z.string()])
  .transform((val) => {
    const list = Array.isArray(val) ? val : val.split(',');
    const cleaned = list.map((t) => String(t).trim()).filter(Boolean);
    return [...new Set(cleaned)].slice(0, 12).map((t) => t.slice(0, 32));
  })
  .optional();

const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(80),
  email: z.string().trim().toLowerCase().email('Please provide a valid email'),
  password: z.string().min(6, 'Password must be at least 6 characters').max(128),
  targetRole: z.string().trim().max(100).optional().default(''),
  defaultCurrency: z.enum(CURRENCIES).optional().default('INR'),
});

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('Please provide a valid email'),
  password: z.string().min(1, 'Password is required'),
});

const profileUpdateSchema = z
  .object({
    name: z.string().trim().min(2).max(80).optional(),
    targetRole: z.string().trim().max(100).optional(),
    weeklyGoal: z.coerce.number().int().min(1).max(100).optional(),
    defaultCurrency: z.enum(CURRENCIES).optional(),
  })
  .refine((obj) => Object.keys(obj).length > 0, {
    message: 'At least one profile field must be provided',
  });

const applicationBaseObject = {
  company: z.string().trim().min(1, 'Company is required').max(120),
  role: z.string().trim().min(1, 'Role is required').max(140),
  status: z.enum(STATUSES).default('Applied'),
  priority: z.enum(PRIORITIES).default('Medium'),
  workMode: z.enum(WORK_MODES).default('Hybrid'),
  location: z.string().trim().max(120).optional().default(''),
  salaryMin: nullableNumberSchema,
  salaryMax: nullableNumberSchema,
  currency: z.enum(CURRENCIES).default('INR'),
  source: z.enum(SOURCES).default('LinkedIn'),
  jobUrl: safeUrlSchema.optional().default(''),
  resumeVersion: z.string().trim().max(100).optional().default(''),
  contact: contactSchema,
  tags: tagsSchema,
  appliedDate: requiredDateSchema,
  followUpDate: optionalNullableDateSchema,
  notes: z.string().trim().max(5000).optional().default(''),
};

const createApplicationSchema = z
  .object(applicationBaseObject)
  .refine(
    (d) =>
      d.salaryMin === undefined ||
      d.salaryMin === null ||
      d.salaryMax === undefined ||
      d.salaryMax === null ||
      d.salaryMax >= d.salaryMin,
    { message: 'Maximum salary must be greater than or equal to minimum salary', path: ['salaryMax'] }
  );

const updateApplicationSchema = z
  .object({
    company: z.string().trim().min(1, 'Company cannot be empty').max(120).optional(),
    role: z.string().trim().min(1, 'Role cannot be empty').max(140).optional(),
    status: z.enum(STATUSES).optional(),
    priority: z.enum(PRIORITIES).optional(),
    workMode: z.enum(WORK_MODES).optional(),
    location: z.string().trim().max(120).optional(),
    salaryMin: nullableNumberSchema,
    salaryMax: nullableNumberSchema,
    currency: z.enum(CURRENCIES).optional(),
    source: z.enum(SOURCES).optional(),
    jobUrl: safeUrlSchema.optional(),
    resumeVersion: z.string().trim().max(100).optional(),
    contact: contactSchema,
    tags: tagsSchema,
    appliedDate: requiredDateSchema.optional(),
    followUpDate: optionalNullableDateSchema,
    notes: z.string().trim().max(5000).optional(),
  })
  .refine((obj) => Object.keys(obj).length > 0, {
    message: 'At least one field is required to update',
  })
  .refine(
    (d) =>
      d.salaryMin === undefined ||
      d.salaryMin === null ||
      d.salaryMax === undefined ||
      d.salaryMax === null ||
      d.salaryMax >= d.salaryMin,
    { message: 'Maximum salary must be greater than or equal to minimum salary', path: ['salaryMax'] }
  );

const statusPatchSchema = z.object({
  status: z.enum(STATUSES),
  note: z.string().trim().max(500).optional(),
});

const interviewCreateSchema = z.object({
  round: z.string().trim().min(1, 'Round title is required').max(100),
  date: requiredDateSchema,
  type: z.enum(INTERVIEW_TYPES).default('Technical'),
  interviewer: z.string().trim().max(120).optional().default(''),
  status: z.enum(INTERVIEW_STATUSES).default('Scheduled'),
  meetingLink: safeUrlSchema.optional().default(''),
  notes: z.string().trim().max(2000).optional().default(''),
});

const interviewUpdateSchema = z
  .object({
    round: z.string().trim().min(1).max(100).optional(),
    date: requiredDateSchema.optional(),
    type: z.enum(INTERVIEW_TYPES).optional(),
    interviewer: z.string().trim().max(120).optional(),
    status: z.enum(INTERVIEW_STATUSES).optional(),
    meetingLink: safeUrlSchema.optional(),
    notes: z.string().trim().max(2000).optional(),
  })
  .refine((obj) => Object.keys(obj).length > 0, {
    message: 'At least one field is required to update interview',
  });

const noteSchema = z.object({
  message: z.string().trim().min(1, 'Note message is required').max(1000),
});

const bulkActionSchema = z
  .object({
    ids: z.array(z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid application ID')).min(1).max(100),
    action: z.enum(['delete', 'updateStatus']),
    status: z.enum(STATUSES).optional(),
  })
  .refine((d) => d.action !== 'updateStatus' || Boolean(d.status), {
    message: 'Status is required for updateStatus bulk action',
    path: ['status'],
  });

module.exports = {
  parseValidDate,
  registerSchema,
  loginSchema,
  profileUpdateSchema,
  createApplicationSchema,
  updateApplicationSchema,
  statusPatchSchema,
  interviewCreateSchema,
  interviewUpdateSchema,
  noteSchema,
  bulkActionSchema,
};
