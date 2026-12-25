const CSV_COLUMNS = [
  'company',
  'role',
  'status',
  'priority',
  'workMode',
  'location',
  'salaryMin',
  'salaryMax',
  'currency',
  'source',
  'appliedDate',
  'followUpDate',
  'jobUrl',
  'resumeVersion',
  'contactName',
  'contactEmail',
  'tags',
  'notes',
];

/**
 * Prevents CSV formula injection (CWE-1236) in Excel/Google Sheets
 * by prefixing leading formula trigger characters with a single quote.
 */
function sanitizeCsvCell(value) {
  if (value === null || value === undefined) return '';
  let str = String(value);
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function formatDateCell(date) {
  if (!date) return '';
  const d = new Date(date);
  if (Number.isNaN(d.getTime())) return '';
  return d.toISOString().split('T')[0];
}

function applicationsToCsv(apps) {
  const header = CSV_COLUMNS.join(',');
  const rows = apps.map((app) => {
    const record = {
      company: app.company,
      role: app.role,
      status: app.status,
      priority: app.priority || 'Medium',
      workMode: app.workMode || 'Hybrid',
      location: app.location || '',
      salaryMin: app.salaryMin ?? '',
      salaryMax: app.salaryMax ?? '',
      currency: app.currency || 'INR',
      source: app.source || 'LinkedIn',
      appliedDate: formatDateCell(app.appliedDate),
      followUpDate: formatDateCell(app.followUpDate),
      jobUrl: app.jobUrl || '',
      resumeVersion: app.resumeVersion || '',
      contactName: app.contact?.name || '',
      contactEmail: app.contact?.email || '',
      tags: Array.isArray(app.tags) ? app.tags.join('; ') : '',
      notes: app.notes || '',
    };
    return CSV_COLUMNS.map((col) => sanitizeCsvCell(record[col])).join(',');
  });
  return [header, ...rows].join('\r\n');
}

/**
 * RFC-4180 compliant CSV line/document parser supporting quoted newlines and escaped quotes.
 */
function parseCsv(csvText) {
  const text = String(csvText || '').replace(/^\uFEFF/, '');
  const rows = [];
  let row = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    const next = text[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(cell);
      cell = '';
    } else if (ch === '\r' && next === '\n') {
      row.push(cell);
      if (row.some((v) => v.trim() !== '')) rows.push(row);
      row = [];
      cell = '';
      i += 1;
    } else if (ch === '\n' || ch === '\r') {
      row.push(cell);
      if (row.some((v) => v.trim() !== '')) rows.push(row);
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }

  row.push(cell);
  if (row.some((v) => v.trim() !== '')) rows.push(row);

  if (rows.length < 2) return [];

  const headers = rows[0].map((h) => h.trim());
  return rows.slice(1).map((cols) => {
    const obj = {};
    headers.forEach((h, idx) => {
      let val = (cols[idx] ?? '').trim();
      // Remove leading quote added by formula neutralization on round-trip
      if (/^'[=+\-@\t\r]/.test(val)) {
        val = val.slice(1);
      }
      obj[h] = val;
    });
    return obj;
  });
}

module.exports = {
  CSV_COLUMNS,
  sanitizeCsvCell,
  applicationsToCsv,
  parseCsv,
};
