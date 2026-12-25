const test = require('node:test');
const assert = require('node:assert/strict');

process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-secret-key-for-unit-tests-only-123456';

const { sanitizeCsvCell, applicationsToCsv, parseCsv } = require('../utils/csv');
const {
  parseValidDate,
  createApplicationSchema,
  updateApplicationSchema,
  bulkActionSchema,
  registerSchema,
} = require('../utils/validationSchemas');
const { signToken, verifyToken } = require('../utils/jwt');

test('sanitizeCsvCell neutralizes spreadsheet formula injection', () => {
  assert.equal(sanitizeCsvCell('=CMD|"/C calc"!A0'), '"\'=CMD|""/C calc""!A0"');
  assert.equal(sanitizeCsvCell('+1+1'), "'+1+1");
  assert.equal(sanitizeCsvCell('-SUM(A1)'), "'-SUM(A1)");
  assert.equal(sanitizeCsvCell('@evil'), "'@evil");
  assert.equal(sanitizeCsvCell('Acme Corp'), 'Acme Corp');
  assert.equal(sanitizeCsvCell('Senior, Full Stack'), '"Senior, Full Stack"');
});

test('applicationsToCsv and parseCsv round-trip safely', () => {
  const sample = [
    {
      company: 'Acme, Inc.',
      role: 'Full Stack Engineer',
      status: 'Interview',
      priority: 'High',
      workMode: 'Remote',
      location: 'Bengaluru',
      salaryMin: 1800000,
      salaryMax: 2400000,
      currency: 'INR',
      source: 'Referral',
      appliedDate: new Date('2026-11-01T00:00:00.000Z'),
      followUpDate: new Date('2026-11-10T00:00:00.000Z'),
      jobUrl: 'https://example.com/jobs/1',
      resumeVersion: 'v3.pdf',
      contact: { name: 'Jane Doe', email: 'jane@example.com' },
      tags: ['React', 'Node.js'],
      notes: '=HYPERLINK("https://bad.example")\nSecond line',
    },
  ];
  const csv = applicationsToCsv(sample);
  const parsed = parseCsv(csv);
  assert.equal(parsed.length, 1);
  assert.equal(parsed[0].company, 'Acme, Inc.');
  assert.equal(parsed[0].appliedDate, '2026-11-01');
  assert.equal(parsed[0].contactEmail, 'jane@example.com');
  assert.equal(parsed[0].notes, '=HYPERLINK("https://bad.example")\nSecond line');
});

test('parseValidDate rejects null/empty as null and invalid strings as INVALID', () => {
  assert.equal(parseValidDate(null), null);
  assert.equal(parseValidDate(''), null);
  assert.equal(parseValidDate('not-a-date'), 'INVALID');
  const d = parseValidDate('2026-12-25');
  assert.equal(d.toISOString(), '2026-12-25T00:00:00.000Z');
});

test('createApplicationSchema rejects javascript: URLs and inverted salary range', () => {
  const badUrl = createApplicationSchema.safeParse({
    company: 'Test',
    role: 'SDE',
    appliedDate: '2026-12-01',
    jobUrl: 'javascript:alert(1)',
  });
  assert.equal(badUrl.success, false);

  const badSalary = createApplicationSchema.safeParse({
    company: 'Test',
    role: 'SDE',
    appliedDate: '2026-12-01',
    salaryMin: 2000000,
    salaryMax: 1000000,
  });
  assert.equal(badSalary.success, false);
});

test('createApplicationSchema allows clearing followUpDate with null or empty string', () => {
  const res = createApplicationSchema.safeParse({
    company: 'Stripe',
    role: 'Frontend Engineer',
    status: 'Applied',
    appliedDate: '2026-12-01',
    followUpDate: '',
  });
  assert.equal(res.success, true);
  assert.equal(res.data.followUpDate, null);
});

test('updateApplicationSchema rejects empty payload and allows status-only update', () => {
  assert.equal(updateApplicationSchema.safeParse({}).success, false);
  const res = updateApplicationSchema.safeParse({ status: 'Offer', followUpDate: null });
  assert.equal(res.success, true);
  assert.equal(res.data.followUpDate, null);
});

test('bulkActionSchema requires status for updateStatus action', () => {
  const id = '507f1f77bcf86cd799439011';
  assert.equal(bulkActionSchema.safeParse({ ids: [id], action: 'updateStatus' }).success, false);
  assert.equal(
    bulkActionSchema.safeParse({ ids: [id], action: 'updateStatus', status: 'Rejected' }).success,
    true
  );
  assert.equal(bulkActionSchema.safeParse({ ids: [id], action: 'delete' }).success, true);
});

test('registerSchema normalizes email and enforces min password length', () => {
  const ok = registerSchema.safeParse({
    name: 'Ram',
    email: 'RAM@Example.COM',
    password: 'password123',
  });
  assert.equal(ok.success, true);
  assert.equal(ok.data.email, 'ram@example.com');

  const short = registerSchema.safeParse({
    name: 'Ram',
    email: 'ram@example.com',
    password: '123',
  });
  assert.equal(short.success, false);
});

test('JWT signToken and verifyToken round-trip user ID', () => {
  const token = signToken('507f1f77bcf86cd799439011');
  const decoded = verifyToken(token);
  assert.equal(decoded.sub, '507f1f77bcf86cd799439011');
});
