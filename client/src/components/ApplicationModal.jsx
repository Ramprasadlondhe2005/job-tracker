import { useEffect, useState } from 'react';
import { Loader2, X } from 'lucide-react';
import {
  CURRENCIES,
  PRIORITIES,
  SOURCES,
  STATUSES,
  WORK_MODES,
} from '../utils/constants.js';
import {
  extractErrorMessage,
  getTodayInputValue,
  toDateInputValue,
} from '../utils/format.js';
import { useAuth } from '../context/AuthContext.jsx';

export default function ApplicationModal({
  open,
  initialData,
  defaultStatus = 'Applied',
  onSave,
  onClose,
}) {
  const { user } = useAuth();
  const isEdit = Boolean(initialData?._id);

  const buildInitialForm = () => ({
    company: initialData?.company || '',
    role: initialData?.role || '',
    status: initialData?.status || defaultStatus,
    priority: initialData?.priority || 'Medium',
    workMode: initialData?.workMode || 'Hybrid',
    location: initialData?.location || '',
    salaryMin: initialData?.salaryMin ?? '',
    salaryMax: initialData?.salaryMax ?? '',
    currency: initialData?.currency || user?.defaultCurrency || 'INR',
    source: initialData?.source || 'LinkedIn',
    jobUrl: initialData?.jobUrl || '',
    resumeVersion: initialData?.resumeVersion || '',
    appliedDate: toDateInputValue(initialData?.appliedDate) || getTodayInputValue(),
    followUpDate: toDateInputValue(initialData?.followUpDate) || '',
    contactName: initialData?.contact?.name || '',
    contactEmail: initialData?.contact?.email || '',
    contactRole: initialData?.contact?.role || '',
    tags: Array.isArray(initialData?.tags) ? [...initialData.tags] : [],
    notes: initialData?.notes || '',
  });

  const [form, setForm] = useState(buildInitialForm);
  const [tagDraft, setTagDraft] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setForm(buildInitialForm());
      setTagDraft('');
      setError('');
    }
  }, [open, initialData, defaultStatus]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (error) setError('');
  };

  const addTag = (raw) => {
    const cleaned = raw.trim().slice(0, 32);
    if (!cleaned) return;
    setForm((prev) =>
      prev.tags.includes(cleaned) || prev.tags.length >= 12
        ? prev
        : { ...prev, tags: [...prev.tags, cleaned] }
    );
    setTagDraft('');
  };

  const handleTagKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      addTag(tagDraft);
    } else if (e.key === 'Backspace' && !tagDraft && form.tags.length > 0) {
      setForm((prev) => ({ ...prev, tags: prev.tags.slice(0, -1) }));
    }
  };

  const removeTag = (tag) => {
    setForm((prev) => ({ ...prev, tags: prev.tags.filter((t) => t !== tag) }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const minVal = form.salaryMin === '' ? null : Number(form.salaryMin);
    const maxVal = form.salaryMax === '' ? null : Number(form.salaryMax);
    if (minVal !== null && maxVal !== null && maxVal < minVal) {
      setError('Maximum salary must be greater than or equal to minimum salary.');
      return;
    }

    const pendingTag = tagDraft.trim().slice(0, 32);
    const finalTags =
      pendingTag && !form.tags.includes(pendingTag) && form.tags.length < 12
        ? [...form.tags, pendingTag]
        : form.tags;

    const payload = {
      company: form.company.trim(),
      role: form.role.trim(),
      status: form.status,
      priority: form.priority,
      workMode: form.workMode,
      location: form.location.trim(),
      salaryMin: minVal,
      salaryMax: maxVal,
      currency: form.currency,
      source: form.source,
      jobUrl: form.jobUrl.trim(),
      resumeVersion: form.resumeVersion.trim(),
      appliedDate: form.appliedDate,
      followUpDate: form.followUpDate || null,
      contact: {
        name: form.contactName.trim(),
        email: form.contactEmail.trim(),
        role: form.contactRole.trim(),
      },
      tags: finalTags,
      notes: form.notes.trim(),
    };

    setSaving(true);
    try {
      await onSave(payload, initialData?._id);
      onClose();
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to save application'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="overlay" onMouseDown={onClose} role="dialog" aria-modal="true">
      <div className="modal modal-lg" onMouseDown={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h2 className="modal-title">{isEdit ? 'Edit Application' : 'Add New Application'}</h2>
            <p style={{ fontSize: 12.5, color: 'var(--text-muted)', marginTop: 2 }}>
              {isEdit
                ? 'Changes are automatically logged to the activity timeline.'
                : 'Log role details, compensation, recruiter contact, and follow-up date.'}
            </p>
          </div>
          <button type="button" className="icon-btn icon-btn-sm" onClick={onClose} aria-label="Close modal">
            <X size={17} />
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', flex: 1, overflow: 'hidden' }}>
          <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {error && <div className="alert alert-danger">{error}</div>}

            <div className="form-grid-2">
              <div className="field">
                <label className="field-label" htmlFor="app-company">
                  Company <span className="field-required">*</span>
                </label>
                <input
                  id="app-company"
                  name="company"
                  className="input"
                  placeholder="e.g. Razorpay"
                  value={form.company}
                  onChange={handleChange}
                  required
                />
              </div>
              <div className="field">
                <label className="field-label" htmlFor="app-role">
                  Role / Title <span className="field-required">*</span>
                </label>
                <input
                  id="app-role"
                  name="role"
                  className="input"
                  placeholder="e.g. SDE-1 Full Stack"
                  value={form.role}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>

            <div className="form-grid-3">
              <div className="field">
                <label className="field-label" htmlFor="app-status">Pipeline Stage</label>
                <select id="app-status" name="status" className="select" value={form.status} onChange={handleChange}>
                  {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="field">
                <label className="field-label" htmlFor="app-priority">Priority</label>
                <select id="app-priority" name="priority" className="select" value={form.priority} onChange={handleChange}>
                  {PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
              <div className="field">
                <label className="field-label" htmlFor="app-workMode">Work Mode</label>
                <select id="app-workMode" name="workMode" className="select" value={form.workMode} onChange={handleChange}>
                  {WORK_MODES.map((m) => <option key={m} value={m}>{m}</option>)}
                </select>
              </div>
            </div>

            <div className="form-grid-3">
              <div className="field">
                <label className="field-label" htmlFor="app-appliedDate">
                  Applied Date <span className="field-required">*</span>
                </label>
                <input
                  id="app-appliedDate"
                  name="appliedDate"
                  type="date"
                  className="input"
                  value={form.appliedDate}
                  onChange={handleChange}
                  required
                />
              </div>
              <div className="field">
                <label className="field-label" htmlFor="app-followUpDate">Follow-up Date</label>
                <input
                  id="app-followUpDate"
                  name="followUpDate"
                  type="date"
                  className="input"
                  value={form.followUpDate}
                  onChange={handleChange}
                />
              </div>
              <div className="field">
                <label className="field-label" htmlFor="app-source">Source</label>
                <select id="app-source" name="source" className="select" value={form.source} onChange={handleChange}>
                  {SOURCES.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
            </div>

            <div className="form-grid-3">
              <div className="field">
                <label className="field-label" htmlFor="app-salaryMin">Min Compensation</label>
                <input
                  id="app-salaryMin"
                  name="salaryMin"
                  type="number"
                  min="0"
                  className="input mono"
                  placeholder={form.currency === 'INR' ? '1200000' : '80000'}
                  value={form.salaryMin}
                  onChange={handleChange}
                />
              </div>
              <div className="field">
                <label className="field-label" htmlFor="app-salaryMax">Max Compensation</label>
                <input
                  id="app-salaryMax"
                  name="salaryMax"
                  type="number"
                  min="0"
                  className="input mono"
                  placeholder={form.currency === 'INR' ? '1800000' : '110000'}
                  value={form.salaryMax}
                  onChange={handleChange}
                />
              </div>
              <div className="field">
                <label className="field-label" htmlFor="app-currency">Currency</label>
                <select id="app-currency" name="currency" className="select" value={form.currency} onChange={handleChange}>
                  {CURRENCIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
            </div>

            <div className="form-grid-2">
              <div className="field">
                <label className="field-label" htmlFor="app-location">Location</label>
                <input
                  id="app-location"
                  name="location"
                  className="input"
                  placeholder="e.g. Bengaluru, India"
                  value={form.location}
                  onChange={handleChange}
                />
              </div>
              <div className="field">
                <label className="field-label" htmlFor="app-resume">Resume Version</label>
                <input
                  id="app-resume"
                  name="resumeVersion"
                  className="input"
                  placeholder="e.g. SDE_FullStack_v3.pdf"
                  value={form.resumeVersion}
                  onChange={handleChange}
                />
              </div>
            </div>

            <div className="field">
              <label className="field-label" htmlFor="app-jobUrl">Job Posting URL</label>
              <input
                id="app-jobUrl"
                name="jobUrl"
                type="url"
                className="input"
                placeholder="https://company.com/careers/role"
                value={form.jobUrl}
                onChange={handleChange}
              />
            </div>

            <div className="form-grid-3">
              <div className="field">
                <label className="field-label" htmlFor="app-contactName">Recruiter Name</label>
                <input
                  id="app-contactName"
                  name="contactName"
                  className="input"
                  placeholder="e.g. Ananya Verma"
                  value={form.contactName}
                  onChange={handleChange}
                />
              </div>
              <div className="field">
                <label className="field-label" htmlFor="app-contactEmail">Recruiter Email</label>
                <input
                  id="app-contactEmail"
                  name="contactEmail"
                  type="email"
                  className="input"
                  placeholder="recruiter@company.com"
                  value={form.contactEmail}
                  onChange={handleChange}
                />
              </div>
              <div className="field">
                <label className="field-label" htmlFor="app-contactRole">Contact Role</label>
                <input
                  id="app-contactRole"
                  name="contactRole"
                  className="input"
                  placeholder="e.g. Talent Partner"
                  value={form.contactRole}
                  onChange={handleChange}
                />
              </div>
            </div>

            <div className="field">
              <label className="field-label" htmlFor="app-tags">Skill / Context Tags</label>
              <div className="tag-input-box">
                {form.tags.map((tag) => (
                  <span key={tag} className="tag-chip-removable">
                    {tag}
                    <button type="button" onClick={() => removeTag(tag)} aria-label={`Remove ${tag}`}>
                      <X size={12} />
                    </button>
                  </span>
                ))}
                <input
                  id="app-tags"
                  value={tagDraft}
                  onChange={(e) => setTagDraft(e.target.value)}
                  onKeyDown={handleTagKeyDown}
                  onBlur={() => tagDraft.trim() && addTag(tagDraft)}
                  placeholder={form.tags.length ? 'Add another…' : 'Type tag & press Enter (e.g. React, Referral)'}
                />
              </div>
            </div>

            <div className="field">
              <label className="field-label" htmlFor="app-notes">Notes &amp; Prep Checklist</label>
              <textarea
                id="app-notes"
                name="notes"
                className="textarea"
                placeholder="Key requirements, referral context, interview prep topics…"
                value={form.notes}
                onChange={handleChange}
                rows={3}
              />
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose} disabled={saving}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? (
                <>
                  <Loader2 size={15} className="spin" />
                  <span>Saving…</span>
                </>
              ) : (
                <span>{isEdit ? 'Save Changes' : 'Add Application'}</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
