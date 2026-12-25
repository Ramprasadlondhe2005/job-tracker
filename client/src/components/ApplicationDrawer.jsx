import { useEffect, useState } from 'react';
import {
  X,
  Edit3,
  Trash2,
  ExternalLink,
  Copy,
  Plus,
  Send,
  Calendar,
  FileText,
  Mail,
  User,
  Video,
  Clock,
} from 'lucide-react';
import {
  INTERVIEW_STATUSES,
  INTERVIEW_TYPES,
  STATUSES,
} from '../utils/constants.js';
import { CompanyAvatar, PriorityBadge, StatusBadge } from './StatusBadge.jsx';
import {
  formatDate,
  formatDateTime,
  formatRelativeDay,
  formatRelativeTime,
  formatSalaryRange,
  isFollowUpOverdue,
  extractErrorMessage,
} from '../utils/format.js';

export default function ApplicationDrawer({
  app,
  open,
  onClose,
  onEdit,
  onDuplicate,
  onDelete,
  onStatusChange,
  onAddNote,
  onAddInterview,
  onUpdateInterview,
  onDeleteInterview,
}) {
  const [tab, setTab] = useState('overview');
  const [noteText, setNoteText] = useState('');
  const [noteBusy, setNoteBusy] = useState(false);

  const [showInterviewForm, setShowInterviewForm] = useState(false);
  const [roundForm, setRoundForm] = useState({
    round: '',
    date: '',
    type: 'Technical',
    interviewer: '',
    status: 'Scheduled',
    meetingLink: '',
    notes: '',
  });
  const [roundError, setRoundError] = useState('');
  const [roundBusy, setRoundBusy] = useState(false);

  useEffect(() => {
    if (open) {
      setTab('overview');
      setNoteText('');
      setShowInterviewForm(false);
      setRoundError('');
    }
  }, [open, app?._id]);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open || !app) return null;

  const overdue = isFollowUpOverdue(app);
  const timelineSorted = [...(app.timeline || [])].sort(
    (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
  );
  const interviewsSorted = [...(app.interviews || [])].sort(
    (a, b) => new Date(a.date) - new Date(b.date)
  );

  const handleNoteSubmit = async (e) => {
    e.preventDefault();
    if (!noteText.trim()) return;
    setNoteBusy(true);
    try {
      await onAddNote(app._id, noteText.trim());
      setNoteText('');
    } finally {
      setNoteBusy(false);
    }
  };

  const handleRoundSubmit = async (e) => {
    e.preventDefault();
    setRoundError('');
    if (!roundForm.round.trim() || !roundForm.date) {
      setRoundError('Round name and date/time are required.');
      return;
    }
    setRoundBusy(true);
    try {
      await onAddInterview(app._id, {
        ...roundForm,
        date: new Date(roundForm.date).toISOString(),
      });
      setRoundForm({
        round: '',
        date: '',
        type: 'Technical',
        interviewer: '',
        status: 'Scheduled',
        meetingLink: '',
        notes: '',
      });
      setShowInterviewForm(false);
    } catch (err) {
      setRoundError(extractErrorMessage(err, 'Could not add interview round'));
    } finally {
      setRoundBusy(false);
    }
  };

  return (
    <div className="drawer-overlay" onMouseDown={onClose} role="dialog" aria-modal="true">
      <div className="drawer" onMouseDown={(e) => e.stopPropagation()}>
        <div className="drawer-header">
          <div className="drawer-top">
            <div className="drawer-company-row">
              <CompanyAvatar name={app.company} size={44} />
              <div style={{ minWidth: 0 }}>
                <h2 className="drawer-title">{app.company}</h2>
                <p className="drawer-subtitle">{app.role}</p>
              </div>
            </div>
            <button type="button" className="icon-btn icon-btn-sm" onClick={onClose} aria-label="Close details">
              <X size={18} />
            </button>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <select
              className="select"
              style={{ width: 'auto', height: 30, fontSize: 12.5, padding: '0 8px' }}
              value={app.status}
              onChange={(e) => onStatusChange(app._id, e.target.value)}
              aria-label="Update stage"
            >
              {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
            <PriorityBadge priority={app.priority || 'Medium'} />
            {overdue && <span className="badge badge-overdue">{formatRelativeDay(app.followUpDate)}</span>}

            <div style={{ marginLeft: 'auto', display: 'flex', gap: 4 }}>
              {app.jobUrl && (
                <a
                  href={app.jobUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="icon-btn icon-btn-bordered icon-btn-sm"
                  title="Open job posting"
                >
                  <ExternalLink size={14} />
                </a>
              )}
              <button
                type="button"
                className="icon-btn icon-btn-bordered icon-btn-sm"
                title="Duplicate application"
                onClick={() => onDuplicate(app)}
              >
                <Copy size={14} />
              </button>
              <button
                type="button"
                className="icon-btn icon-btn-bordered icon-btn-sm"
                title="Edit application"
                onClick={() => onEdit(app)}
              >
                <Edit3 size={14} />
              </button>
              <button
                type="button"
                className="icon-btn icon-btn-bordered icon-btn-sm"
                title="Delete application"
                onClick={() => onDelete(app)}
                style={{ color: 'var(--danger)' }}
              >
                <Trash2 size={14} />
              </button>
            </div>
          </div>
        </div>

        <div className="tabs">
          <button type="button" className={`tab-btn ${tab === 'overview' ? 'active' : ''}`} onClick={() => setTab('overview')}>
            Overview
          </button>
          <button type="button" className={`tab-btn ${tab === 'interviews' ? 'active' : ''}`} onClick={() => setTab('interviews')}>
            Interviews <span className="tab-count mono">{interviewsSorted.length}</span>
          </button>
          <button type="button" className={`tab-btn ${tab === 'timeline' ? 'active' : ''}`} onClick={() => setTab('timeline')}>
            Timeline <span className="tab-count mono">{timelineSorted.length}</span>
          </button>
        </div>

        <div className="drawer-body">
          {tab === 'overview' && (
            <>
              <div className="detail-grid">
                <div className="detail-item">
                  <div className="detail-label">Current Stage</div>
                  <div className="detail-value"><StatusBadge status={app.status} /></div>
                </div>
                <div className="detail-item">
                  <div className="detail-label">Compensation</div>
                  <div className="detail-value mono">
                    {formatSalaryRange(app.salaryMin, app.salaryMax, app.currency)}
                  </div>
                </div>
                <div className="detail-item">
                  <div className="detail-label">Work Mode &amp; Location</div>
                  <div className="detail-value">
                    {app.workMode || '—'} {app.location ? `· ${app.location}` : ''}
                  </div>
                </div>
                <div className="detail-item">
                  <div className="detail-label">Source</div>
                  <div className="detail-value">{app.source || '—'}</div>
                </div>
                <div className="detail-item">
                  <div className="detail-label">Applied On</div>
                  <div className="detail-value mono">{formatDate(app.appliedDate)}</div>
                </div>
                <div className="detail-item">
                  <div className="detail-label">Follow-up Due</div>
                  <div className="detail-value mono" style={overdue ? { color: 'var(--danger)' } : undefined}>
                    {app.followUpDate ? `${formatDate(app.followUpDate)} (${formatRelativeDay(app.followUpDate)})` : 'Not set'}
                  </div>
                </div>
              </div>

              {app.resumeVersion && (
                <div className="detail-item" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <FileText size={16} style={{ color: 'var(--accent)' }} />
                  <div>
                    <div className="detail-label">Resume Version</div>
                    <div className="detail-value mono" style={{ fontSize: 13 }}>{app.resumeVersion}</div>
                  </div>
                </div>
              )}

              {(app.contact?.name || app.contact?.email) && (
                <div className="detail-item" style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <div className="detail-label">Recruiter / Hiring Contact</div>
                  {app.contact.name && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13.5, fontWeight: 500 }}>
                      <User size={14} style={{ color: 'var(--text-muted)' }} />
                      <span>{app.contact.name}</span>
                      {app.contact.role && (
                        <span style={{ color: 'var(--text-muted)', fontWeight: 400 }}>· {app.contact.role}</span>
                      )}
                    </div>
                  )}
                  {app.contact.email && (
                    <a
                      href={`mailto:${app.contact.email}`}
                      style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: 13 }}
                    >
                      <Mail size={14} />
                      <span>{app.contact.email}</span>
                    </a>
                  )}
                </div>
              )}

              {app.tags?.length > 0 && (
                <div>
                  <div className="detail-label" style={{ marginBottom: 8 }}>Tags</div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {app.tags.map((t) => (
                      <span key={t} className="badge badge-tag">{t}</span>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <div className="detail-label" style={{ marginBottom: 8 }}>Notes &amp; Prep</div>
                <div
                  style={{
                    padding: 14,
                    borderRadius: 10,
                    background: 'var(--bg-surface-subtle)',
                    border: '1px solid var(--border-subtle)',
                    fontSize: 13.5,
                    lineHeight: 1.65,
                    whiteSpace: 'pre-wrap',
                    color: app.notes ? 'var(--text-primary)' : 'var(--text-faint)',
                  }}
                >
                  {app.notes || 'No notes recorded yet. Click Edit to add prep details or links.'}
                </div>
              </div>
            </>
          )}

          {tab === 'interviews' && (
            <>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h3 style={{ fontSize: 14, fontWeight: 600 }}>Interview Rounds</h3>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => setShowInterviewForm((v) => !v)}
                >
                  <Plus size={14} />
                  <span>{showInterviewForm ? 'Close Form' : 'Schedule Round'}</span>
                </button>
              </div>

              {showInterviewForm && (
                <form
                  onSubmit={handleRoundSubmit}
                  className="interview-card"
                  style={{ background: 'var(--bg-surface)', borderColor: 'var(--accent-border)' }}
                >
                  {roundError && <div className="alert alert-danger">{roundError}</div>}
                  <div className="form-grid-2">
                    <div className="field">
                      <label className="field-label">Round Name *</label>
                      <input
                        className="input"
                        placeholder="e.g. DSA & Coding"
                        value={roundForm.round}
                        onChange={(e) => setRoundForm((p) => ({ ...p, round: e.target.value }))}
                        required
                      />
                    </div>
                    <div className="field">
                      <label className="field-label">Type</label>
                      <select
                        className="select"
                        value={roundForm.type}
                        onChange={(e) => setRoundForm((p) => ({ ...p, type: e.target.value }))}
                      >
                        {INTERVIEW_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                      </select>
                    </div>
                  </div>
                  <div className="form-grid-2">
                    <div className="field">
                      <label className="field-label">Date &amp; Time *</label>
                      <input
                        type="datetime-local"
                        className="input"
                        value={roundForm.date}
                        onChange={(e) => setRoundForm((p) => ({ ...p, date: e.target.value }))}
                        required
                      />
                    </div>
                    <div className="field">
                      <label className="field-label">Interviewer</label>
                      <input
                        className="input"
                        placeholder="e.g. Vikram Singh"
                        value={roundForm.interviewer}
                        onChange={(e) => setRoundForm((p) => ({ ...p, interviewer: e.target.value }))}
                      />
                    </div>
                  </div>
                  <div className="field">
                    <label className="field-label">Meeting Link (optional)</label>
                    <input
                      type="url"
                      className="input"
                      placeholder="https://meet.google.com/…"
                      value={roundForm.meetingLink}
                      onChange={(e) => setRoundForm((p) => ({ ...p, meetingLink: e.target.value }))}
                    />
                  </div>
                  <div className="field">
                    <label className="field-label">Round Notes</label>
                    <textarea
                      className="textarea"
                      style={{ minHeight: 60 }}
                      placeholder="Topics to revise, questions asked, feedback…"
                      value={roundForm.notes}
                      onChange={(e) => setRoundForm((p) => ({ ...p, notes: e.target.value }))}
                    />
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                    <button type="button" className="btn btn-secondary btn-sm" onClick={() => setShowInterviewForm(false)}>
                      Cancel
                    </button>
                    <button type="submit" className="btn btn-primary btn-sm" disabled={roundBusy}>
                      {roundBusy ? 'Saving…' : 'Save Round'}
                    </button>
                  </div>
                </form>
              )}

              {interviewsSorted.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '28px 16px', color: 'var(--text-muted)', fontSize: 13.5 }}>
                  <Video size={24} style={{ opacity: 0.4, marginBottom: 8 }} />
                  <p>No interview rounds logged yet. Scheduling one automatically moves Wishlist/Applied roles to Interview!</p>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {interviewsSorted.map((round) => (
                    <div key={round._id} className="interview-card">
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
                        <div>
                          <div style={{ fontWeight: 600, fontSize: 14 }}>{round.round}</div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 3, fontSize: 12, color: 'var(--text-muted)', flexWrap: 'wrap' }}>
                            <span className="badge badge-tag">{round.type}</span>
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                              <Calendar size={12} /> {formatDateTime(round.date)}
                            </span>
                            {round.interviewer && <span>· {round.interviewer}</span>}
                          </div>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <select
                            className="select"
                            style={{ width: 'auto', height: 28, fontSize: 12, padding: '0 6px' }}
                            value={round.status}
                            onChange={(e) => onUpdateInterview(app._id, round._id, { status: e.target.value })}
                          >
                            {INTERVIEW_STATUSES.map((st) => <option key={st} value={st}>{st}</option>)}
                          </select>
                          <button
                            type="button"
                            className="icon-btn icon-btn-sm"
                            style={{ color: 'var(--danger)' }}
                            title="Delete round"
                            onClick={() => onDeleteInterview(app._id, round._id)}
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </div>
                      {round.meetingLink && (
                        <a
                          href={round.meetingLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{ fontSize: 12.5, display: 'inline-flex', alignItems: 'center', gap: 5 }}
                        >
                          <ExternalLink size={12} />
                          <span>Join meeting link</span>
                        </a>
                      )}
                      {round.notes && (
                        <p style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.5, whiteSpace: 'pre-wrap' }}>
                          {round.notes}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </>
          )}

          {tab === 'timeline' && (
            <>
              <form onSubmit={handleNoteSubmit} style={{ display: 'flex', gap: 8 }}>
                <input
                  className="input"
                  placeholder="Log a quick note (e.g. sent LinkedIn message to recruiter)…"
                  value={noteText}
                  onChange={(e) => setNoteText(e.target.value)}
                />
                <button type="submit" className="btn btn-primary" disabled={noteBusy || !noteText.trim()}>
                  <Send size={15} />
                  <span>Add</span>
                </button>
              </form>

              {timelineSorted.length === 0 ? (
                <p style={{ color: 'var(--text-muted)', fontSize: 13 }}>No timeline events yet.</p>
              ) : (
                <div className="timeline">
                  {timelineSorted.map((entry, idx) => (
                    <div key={entry._id || idx} className="timeline-item">
                      <span
                        className="timeline-dot"
                        style={{
                          borderColor:
                            entry.type === 'status_change'
                              ? 'var(--success)'
                              : entry.type === 'interview'
                              ? 'var(--warning)'
                              : 'var(--accent)',
                        }}
                      />
                      <div className="timeline-msg">{entry.message}</div>
                      <div className="timeline-time" style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                        <Clock size={11} />
                        <span>{formatDateTime(entry.createdAt)} · {formatRelativeTime(entry.createdAt)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
