import { useState } from 'react';
import { Calendar, MapPin, Plus, Search, AlertCircle } from 'lucide-react';
import { KANBAN_STATUSES, STATUS_META } from '../utils/constants.js';
import { CompanyAvatar, PriorityBadge } from './StatusBadge.jsx';
import {
  formatRelativeDay,
  formatSalaryRange,
  isFollowUpOverdue,
} from '../utils/format.js';

export default function KanbanView({
  applications,
  loading,
  onMoveStatus,
  onSelectApplication,
  onAddWithStatus,
}) {
  const [search, setSearch] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [draggingId, setDraggingId] = useState(null);
  const [dragOverCol, setDragOverCol] = useState(null);

  const filtered = applications.filter((app) => {
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      app.company.toLowerCase().includes(q) ||
      app.role.toLowerCase().includes(q) ||
      (app.location || '').toLowerCase().includes(q);
    const matchesPriority = !priorityFilter || app.priority === priorityFilter;
    return matchesSearch && matchesPriority;
  });

  const handleDragStart = (e, id) => {
    setDraggingId(id);
    e.dataTransfer.setData('text/plain', id);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragEnd = () => {
    setDraggingId(null);
    setDragOverCol(null);
  };

  const handleDragOver = (e, colStatus) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dragOverCol !== colStatus) setDragOverCol(colStatus);
  };

  const handleDrop = async (e, targetStatus) => {
    e.preventDefault();
    const id = e.dataTransfer.getData('text/plain') || draggingId;
    setDragOverCol(null);
    setDraggingId(null);
    if (!id) return;
    const item = applications.find((a) => a._id === id);
    if (!item || item.status === targetStatus) return;
    await onMoveStatus(item._id, targetStatus);
  };

  return (
    <>
      <div className="toolbar">
        <div className="toolbar-group">
          <div className="search-box">
            <Search size={15} className="search-box-icon" />
            <input
              className="input"
              placeholder="Filter board cards…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <select
            className="select filter-select"
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
          >
            <option value="">All Priorities</option>
            <option value="High">High Priority</option>
            <option value="Medium">Medium Priority</option>
            <option value="Low">Low Priority</option>
          </select>
        </div>
        <span style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
          Drag cards between columns to update pipeline stage
        </span>
      </div>

      {loading && applications.length === 0 ? (
        <div className="kanban-board">
          {KANBAN_STATUSES.map((s) => (
            <div key={s} className="kanban-col">
              <div className="kanban-col-header">
                <div className="skeleton" style={{ height: 14, width: 80 }} />
              </div>
              <div className="kanban-col-body">
                <div className="skeleton" style={{ height: 100 }} />
                <div className="skeleton" style={{ height: 100 }} />
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="kanban-board">
          {KANBAN_STATUSES.map((status) => {
            const items = filtered.filter((a) => a.status === status);
            const meta = STATUS_META[status];
            const isOver = dragOverCol === status;

            return (
              <div
                key={status}
                className={`kanban-col ${isOver ? 'drag-over' : ''}`}
                onDragOver={(e) => handleDragOver(e, status)}
                onDragLeave={(e) => {
                  if (!e.currentTarget.contains(e.relatedTarget)) {
                    setDragOverCol((cur) => (cur === status ? null : cur));
                  }
                }}
                onDrop={(e) => handleDrop(e, status)}
              >
                <div className="kanban-col-header">
                  <div className="kanban-col-title">
                    <span className="badge-dot" style={{ width: 8, height: 8, background: meta.color }} />
                    <span>{status}</span>
                    <span className="kanban-col-count">{items.length}</span>
                  </div>
                  <button
                    type="button"
                    className="icon-btn icon-btn-sm"
                    title={`Add application in ${status}`}
                    aria-label={`Add application in ${status}`}
                    onClick={() => onAddWithStatus(status)}
                  >
                    <Plus size={15} />
                  </button>
                </div>

                <div className="kanban-col-body">
                  {items.length === 0 ? (
                    <div
                      style={{
                        border: '1.5px dashed var(--border-default)',
                        borderRadius: 10,
                        padding: '22px 12px',
                        textAlign: 'center',
                        fontSize: 12,
                        color: 'var(--text-faint)',
                      }}
                    >
                      Drop card here
                    </div>
                  ) : (
                    items.map((app) => {
                      const overdue = isFollowUpOverdue(app);
                      const salary = formatSalaryRange(app.salaryMin, app.salaryMax, app.currency);
                      return (
                        <article
                          key={app._id}
                          draggable
                          onDragStart={(e) => handleDragStart(e, app._id)}
                          onDragEnd={handleDragEnd}
                          onClick={() => onSelectApplication(app._id)}
                          className={`kanban-card ${draggingId === app._id ? 'dragging' : ''}`}
                        >
                          <div className="kanban-card-head">
                            <div style={{ display: 'flex', gap: 9, alignItems: 'flex-start', minWidth: 0 }}>
                              <CompanyAvatar name={app.company} size={30} />
                              <div style={{ minWidth: 0 }}>
                                <div className="kanban-card-company">{app.company}</div>
                                <div className="kanban-card-role">{app.role}</div>
                              </div>
                            </div>
                          </div>

                          <div className="kanban-card-meta">
                            <PriorityBadge priority={app.priority || 'Medium'} />
                            {app.workMode && (
                              <span className="badge badge-tag">{app.workMode}</span>
                            )}
                            {salary !== '—' && (
                              <span className="mono" style={{ fontSize: 11.5, color: 'var(--text-secondary)', fontWeight: 500 }}>
                                {salary}
                              </span>
                            )}
                          </div>

                          {app.location && (
                            <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 11.5, color: 'var(--text-muted)' }}>
                              <MapPin size={12} />
                              <span>{app.location}</span>
                            </div>
                          )}

                          <div className="kanban-card-footer">
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                              {overdue ? (
                                <span style={{ color: 'var(--danger)', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                                  <AlertCircle size={12} />
                                  {formatRelativeDay(app.followUpDate)}
                                </span>
                              ) : app.followUpDate ? (
                                <>
                                  <Calendar size={12} />
                                  <span>{formatRelativeDay(app.followUpDate)}</span>
                                </>
                              ) : (
                                <span>Applied {formatRelativeDay(app.appliedDate)}</span>
                              )}
                            </span>
                            {app.interviews?.length > 0 && (
                              <span className="badge badge-accent" style={{ fontSize: 11, padding: '1px 7px' }}>
                                {app.interviews.length} rd{app.interviews.length > 1 ? 's' : ''}
                              </span>
                            )}
                          </div>
                        </article>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}
