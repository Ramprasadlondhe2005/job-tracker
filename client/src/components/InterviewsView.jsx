import {
  AlertCircle,
  CalendarCheck,
  CalendarClock,
  Check,
  Clock,
  ExternalLink,
  Video,
} from 'lucide-react';
import { CompanyAvatar, PriorityBadge, StatusBadge } from './StatusBadge.jsx';
import { EmptyState } from './Primitives.jsx';
import {
  addDaysToDateInput,
  formatDate,
  formatDateTime,
  formatRelativeDay,
  getStartOfTodayUTC,
  isFollowUpOverdue,
} from '../utils/format.js';
import { TERMINAL_STATUSES } from '../utils/constants.js';

export default function InterviewsView({
  applications,
  onSelectApplication,
  onUpdateFollowUp,
}) {
  const startOfToday = getStartOfTodayUTC();

  const overdueFollowUps = applications
    .filter((app) => isFollowUpOverdue(app))
    .sort((a, b) => new Date(a.followUpDate) - new Date(b.followUpDate));

  const upcomingFollowUps = applications
    .filter(
      (app) =>
        app.followUpDate &&
        !TERMINAL_STATUSES.includes(app.status) &&
        new Date(app.followUpDate) >= startOfToday
    )
    .sort((a, b) => new Date(a.followUpDate) - new Date(b.followUpDate));

  const scheduledInterviews = applications
    .flatMap((app) =>
      (app.interviews || [])
        .filter((r) => r.status === 'Scheduled')
        .map((round) => ({ app, round }))
    )
    .sort((a, b) => new Date(a.round.date) - new Date(b.round.date));

  const renderFollowUpRow = (app, isOverdue) => (
    <div key={app._id} className="action-row" style={{ flexWrap: 'wrap' }}>
      <div className="action-row-main" onClick={() => onSelectApplication(app._id)} style={{ flex: 1 }}>
        <CompanyAvatar name={app.company} size={36} />
        <div style={{ minWidth: 0 }}>
          <div className="action-row-title">{app.company} — {app.role}</div>
          <div className="action-row-sub">
            Due {formatDate(app.followUpDate)}
            {app.contact?.name ? ` · Contact: ${app.contact.name}` : ''}
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
        <StatusBadge status={app.status} />
        <PriorityBadge priority={app.priority || 'Medium'} />
        <span className={`badge ${isOverdue ? 'badge-overdue' : 'badge-tag'}`}>
          {formatRelativeDay(app.followUpDate)}
        </span>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          title="Snooze follow-up by 3 days"
          onClick={() => onUpdateFollowUp(app._id, addDaysToDateInput(3), 'Snoozed +3 days')}
        >
          <Clock size={13} />
          <span>+3d</span>
        </button>
        <button
          type="button"
          className="btn btn-primary btn-sm"
          title="Clear follow-up reminder"
          onClick={() => onUpdateFollowUp(app._id, null, 'Marked followed up')}
        >
          <Check size={13} />
          <span>Done</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Scheduled Interview Rounds */}
      <div className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Video size={17} style={{ color: 'var(--accent)' }} />
              Scheduled Interview Rounds
              <span className="badge badge-accent mono">{scheduledInterviews.length}</span>
            </h2>
            <p className="card-subtitle">Upcoming technical, design, and HR conversations</p>
          </div>
        </div>
        <div className="card-body">
          {scheduledInterviews.length === 0 ? (
            <EmptyState
              icon={CalendarCheck}
              title="No interviews scheduled yet"
              description="Open any application drawer and add an interview round under the Interviews tab to track dates, interviewers, and meeting links."
            />
          ) : (
            <div className="action-list">
              {scheduledInterviews.map(({ app, round }) => (
                <div key={round._id} className="action-row" style={{ flexWrap: 'wrap' }}>
                  <div
                    className="action-row-main"
                    onClick={() => onSelectApplication(app._id)}
                    style={{ flex: 1 }}
                  >
                    <CompanyAvatar name={app.company} size={38} />
                    <div style={{ minWidth: 0 }}>
                      <div className="action-row-title">
                        {app.company} — {round.round}
                      </div>
                      <div className="action-row-sub">
                        {round.type} · {formatDateTime(round.date)}
                        {round.interviewer ? ` · with ${round.interviewer}` : ''}
                      </div>
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span className="badge badge-accent">{formatRelativeDay(round.date)}</span>
                    {round.meetingLink && (
                      <a
                        href={round.meetingLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn btn-secondary btn-sm"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <ExternalLink size={13} />
                        <span>Join</span>
                      </a>
                    )}
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => onSelectApplication(app._id)}
                    >
                      Prep
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Overdue Follow-ups */}
      <div className="card" style={overdueFollowUps.length > 0 ? { borderColor: 'var(--danger-border)' } : undefined}>
        <div className="card-header">
          <div>
            <h2 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <AlertCircle size={17} style={{ color: overdueFollowUps.length > 0 ? 'var(--danger)' : 'var(--text-faint)' }} />
              Overdue Follow-ups
              {overdueFollowUps.length > 0 && (
                <span className="badge badge-overdue mono">{overdueFollowUps.length}</span>
              )}
            </h2>
            <p className="card-subtitle">Active applications whose follow-up date has passed</p>
          </div>
        </div>
        <div className="card-body">
          {overdueFollowUps.length === 0 ? (
            <p style={{ fontSize: 13.5, color: 'var(--text-muted)' }}>
              Zero overdue follow-ups — great discipline!
            </p>
          ) : (
            <div className="action-list">
              {overdueFollowUps.map((app) => renderFollowUpRow(app, true))}
            </div>
          )}
        </div>
      </div>

      {/* Upcoming Follow-ups */}
      <div className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <CalendarClock size={17} style={{ color: 'var(--info)' }} />
              Upcoming Follow-ups
              <span className="badge badge-tag mono">{upcomingFollowUps.length}</span>
            </h2>
            <p className="card-subtitle">Scheduled recruiter check-ins for active applications</p>
          </div>
        </div>
        <div className="card-body">
          {upcomingFollowUps.length === 0 ? (
            <p style={{ fontSize: 13.5, color: 'var(--text-muted)' }}>
              No upcoming follow-ups scheduled. Set a follow-up date on active applications to stay proactive.
            </p>
          ) : (
            <div className="action-list">
              {upcomingFollowUps.map((app) => renderFollowUpRow(app, false))}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
