import { useEffect, useState } from 'react';
import {
  Search,
  Download,
  Upload,
  Plus,
  Trash2,
  Edit3,
  ExternalLink,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  Briefcase,
  AlertCircle,
} from 'lucide-react';
import {
  STATUSES,
  PRIORITIES,
  WORK_MODES,
  SOURCES,
  STATUS_META,
} from '../utils/constants.js';
import { CompanyAvatar, PriorityBadge } from './StatusBadge.jsx';
import { EmptyState } from './Primitives.jsx';
import {
  formatDate,
  formatRelativeDay,
  formatSalaryRange,
  isFollowUpOverdue,
} from '../utils/format.js';
import { useTheme } from '../context/ThemeContext.jsx';

export default function ApplicationsView({
  applications,
  pagination,
  loading,
  filters,
  onFiltersChange,
  onSelectApplication,
  onEditApplication,
  onDeleteRequest,
  onInlineStatusChange,
  onBulkAction,
  onExportCsv,
  onOpenImportCsv,
  onAddApplication,
}) {
  const { theme } = useTheme();
  const [searchDraft, setSearchDraft] = useState(filters.q || '');
  const [selectedIds, setSelectedIds] = useState([]);
  const [bulkStatus, setBulkStatus] = useState('Interview');

  // Debounce search input by 280ms
  useEffect(() => {
    const timer = setTimeout(() => {
      if (searchDraft !== (filters.q || '')) {
        onFiltersChange({ q: searchDraft, page: 1 });
      }
    }, 280);
    return () => clearTimeout(timer);
  }, [searchDraft]); // eslint-disable-line react-hooks/exhaustive-deps

  // Clear selections when page/dataset changes
  useEffect(() => {
    setSelectedIds((prev) => prev.filter((id) => applications.some((a) => a._id === id)));
  }, [applications]);

  const allSelected =
    applications.length > 0 && selectedIds.length === applications.length;

  const toggleAll = () => {
    if (allSelected) setSelectedIds([]);
    else setSelectedIds(applications.map((a) => a._id));
  };

  const toggleOne = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleSort = (field) => {
    if (filters.sortBy === field) {
      onFiltersChange({
        sortOrder: filters.sortOrder === 'asc' ? 'desc' : 'asc',
        page: 1,
      });
    } else {
      onFiltersChange({ sortBy: field, sortOrder: 'desc', page: 1 });
    }
  };

  const hasActiveFilters = Boolean(
    filters.q ||
      filters.status ||
      filters.priority ||
      filters.workMode ||
      filters.source ||
      filters.overdue
  );

  const resetFilters = () => {
    setSearchDraft('');
    onFiltersChange({
      q: '',
      status: '',
      priority: '',
      workMode: '',
      source: '',
      overdue: '',
      page: 1,
    });
  };

  const executeBulkStatus = async () => {
    await onBulkAction({ ids: selectedIds, action: 'updateStatus', status: bulkStatus });
    setSelectedIds([]);
  };

  const executeBulkDelete = async () => {
    await onBulkAction({ ids: selectedIds, action: 'delete' });
    setSelectedIds([]);
  };

  const getStatusSelectStyle = (status) => {
    const meta = STATUS_META[status] || STATUS_META.Applied;
    return {
      backgroundColor: theme === 'dark' ? meta.bgDark : meta.bgLight,
      color: theme === 'dark' ? meta.textDark : meta.textLight,
    };
  };

  return (
    <>
      {/* Top Toolbar */}
      <div className="toolbar">
        <div className="toolbar-group">
          <div className="search-box">
            <Search size={15} className="search-box-icon" />
            <input
              className="input"
              placeholder="Search company, role, location, tag…"
              value={searchDraft}
              onChange={(e) => setSearchDraft(e.target.value)}
            />
          </div>

          <select
            className="select filter-select"
            value={filters.priority || ''}
            onChange={(e) => onFiltersChange({ priority: e.target.value, page: 1 })}
            aria-label="Filter by priority"
          >
            <option value="">All Priorities</option>
            {PRIORITIES.map((p) => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>

          <select
            className="select filter-select"
            value={filters.workMode || ''}
            onChange={(e) => onFiltersChange({ workMode: e.target.value, page: 1 })}
            aria-label="Filter by work mode"
          >
            <option value="">All Modes</option>
            {WORK_MODES.map((m) => (
              <option key={m} value={m}>{m}</option>
            ))}
          </select>

          <select
            className="select filter-select"
            value={filters.source || ''}
            onChange={(e) => onFiltersChange({ source: e.target.value, page: 1 })}
            aria-label="Filter by source"
          >
            <option value="">All Sources</option>
            {SOURCES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>

          {hasActiveFilters && (
            <button type="button" className="btn btn-ghost btn-sm" onClick={resetFilters}>
              <RotateCcw size={13} />
              <span>Clear</span>
            </button>
          )}
        </div>

        <div className="toolbar-group">
          <button type="button" className="btn btn-secondary btn-sm" onClick={onOpenImportCsv}>
            <Upload size={14} />
            <span>Import CSV</span>
          </button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={onExportCsv}>
            <Download size={14} />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* Status Filter Chips */}
      <div className="chip-bar">
        <button
          type="button"
          className={`chip-btn ${!filters.status && !filters.overdue ? 'active' : ''}`}
          onClick={() => onFiltersChange({ status: '', overdue: '', page: 1 })}
        >
          All
        </button>
        {STATUSES.map((s) => (
          <button
            key={s}
            type="button"
            className={`chip-btn ${filters.status === s ? 'active' : ''}`}
            onClick={() =>
              onFiltersChange({
                status: filters.status === s ? '' : s,
                overdue: '',
                page: 1,
              })
            }
          >
            <span className="badge-dot" style={{ background: STATUS_META[s].color }} />
            <span>{s}</span>
          </button>
        ))}
        <button
          type="button"
          className={`chip-btn danger ${filters.overdue === 'true' ? 'active' : ''}`}
          onClick={() =>
            onFiltersChange({
              overdue: filters.overdue === 'true' ? '' : 'true',
              status: '',
              page: 1,
            })
          }
        >
          <AlertCircle size={13} />
          <span>Overdue</span>
        </button>
      </div>

      {/* Bulk Action Bar */}
      {selectedIds.length > 0 && (
        <div className="bulk-bar">
          <span>
            <strong className="mono">{selectedIds.length}</strong> selected
          </span>
          <div className="toolbar-group">
            <select
              className="select filter-select"
              style={{ height: 32, minWidth: 130 }}
              value={bulkStatus}
              onChange={(e) => setBulkStatus(e.target.value)}
            >
              {STATUSES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
            <button type="button" className="btn btn-primary btn-sm" onClick={executeBulkStatus}>
              Move Stage
            </button>
            <button type="button" className="btn btn-danger-soft btn-sm" onClick={executeBulkDelete}>
              <Trash2 size={13} />
              <span>Delete Selected</span>
            </button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setSelectedIds([])}>
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Table Card */}
      <div className="card" style={{ overflow: 'hidden' }}>
        {loading && applications.length === 0 ? (
          <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {[1, 2, 3, 4, 5].map((n) => (
              <div key={n} className="skeleton" style={{ height: 48 }} />
            ))}
          </div>
        ) : applications.length === 0 ? (
          <EmptyState
            icon={Briefcase}
            title={hasActiveFilters ? 'No matching applications' : 'No applications yet'}
            description={
              hasActiveFilters
                ? 'Try widening your search query or clearing active filters.'
                : 'Start tracking your career pipeline by adding your first job application.'
            }
            actions={
              hasActiveFilters ? (
                <button type="button" className="btn btn-secondary" onClick={resetFilters}>
                  Reset Filters
                </button>
              ) : (
                <button type="button" className="btn btn-primary" onClick={onAddApplication}>
                  <Plus size={16} />
                  <span>Add Application</span>
                </button>
              )
            }
          />
        ) : (
          <>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th style={{ width: 42 }}>
                      <input
                        type="checkbox"
                        checked={allSelected}
                        onChange={toggleAll}
                        aria-label="Select all applications"
                      />
                    </th>
                    <th className="sortable" onClick={() => handleSort('company')}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                        Company &amp; Role <ArrowUpDown size={12} />
                      </span>
                    </th>
                    <th className="sortable" onClick={() => handleSort('status')}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                        Status <ArrowUpDown size={12} />
                      </span>
                    </th>
                    <th>Priority</th>
                    <th className="sortable" onClick={() => handleSort('salaryMax')}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                        Compensation <ArrowUpDown size={12} />
                      </span>
                    </th>
                    <th className="sortable" onClick={() => handleSort('appliedDate')}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                        Applied <ArrowUpDown size={12} />
                      </span>
                    </th>
                    <th className="sortable" onClick={() => handleSort('followUpDate')}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                        Follow-up <ArrowUpDown size={12} />
                      </span>
                    </th>
                    <th style={{ textAlign: 'right', width: 112 }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {applications.map((app) => {
                    const overdue = isFollowUpOverdue(app);
                    const isSelected = selectedIds.includes(app._id);
                    return (
                      <tr key={app._id} className={isSelected ? 'selected' : ''}>
                        <td>
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => toggleOne(app._id)}
                            aria-label={`Select ${app.company}`}
                          />
                        </td>
                        <td>
                          <div
                            className="company-cell"
                            onClick={() => onSelectApplication(app._id)}
                          >
                            <CompanyAvatar name={app.company} size={36} />
                            <div style={{ minWidth: 0 }}>
                              <div className="company-name">{app.company}</div>
                              <div className="company-role">
                                {app.role}
                                {app.workMode ? ` · ${app.workMode}` : ''}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td>
                          <select
                            className="inline-status-select"
                            style={getStatusSelectStyle(app.status)}
                            value={app.status}
                            onChange={(e) => onInlineStatusChange(app._id, e.target.value)}
                            aria-label={`Change status for ${app.company}`}
                          >
                            {STATUSES.map((s) => (
                              <option key={s} value={s} style={{ color: '#0F172A', background: '#FFFFFF' }}>
                                {s}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td>
                          <PriorityBadge priority={app.priority || 'Medium'} />
                        </td>
                        <td className="mono" style={{ fontSize: 12.5, whiteSpace: 'nowrap' }}>
                          {formatSalaryRange(app.salaryMin, app.salaryMax, app.currency)}
                        </td>
                        <td className="mono" style={{ fontSize: 12.5, color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                          {formatDate(app.appliedDate)}
                        </td>
                        <td style={{ whiteSpace: 'nowrap' }}>
                          {app.followUpDate ? (
                            <span
                              className={`badge ${overdue ? 'badge-overdue' : 'badge-tag'}`}
                              title={formatDate(app.followUpDate)}
                            >
                              {formatRelativeDay(app.followUpDate)}
                            </span>
                          ) : (
                            <span style={{ color: 'var(--text-faint)' }}>—</span>
                          )}
                        </td>
                        <td>
                          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 2 }}>
                            {app.jobUrl && (
                              <a
                                href={app.jobUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="icon-btn icon-btn-sm"
                                title="Open job posting"
                                aria-label="Open job posting"
                              >
                                <ExternalLink size={14} />
                              </a>
                            )}
                            <button
                              type="button"
                              className="icon-btn icon-btn-sm"
                              title="Edit application"
                              aria-label={`Edit ${app.company}`}
                              onClick={() => onEditApplication(app)}
                            >
                              <Edit3 size={14} />
                            </button>
                            <button
                              type="button"
                              className="icon-btn icon-btn-sm"
                              title="Delete application"
                              aria-label={`Delete ${app.company}`}
                              onClick={() => onDeleteRequest(app)}
                              style={{ color: 'var(--danger)' }}
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {pagination && (
              <div className="pagination">
                <span>
                  Showing <strong className="mono">{applications.length}</strong> of{' '}
                  <strong className="mono">{pagination.total}</strong> applications
                </span>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    disabled={pagination.page <= 1}
                    onClick={() => onFiltersChange({ page: pagination.page - 1 })}
                  >
                    <ChevronLeft size={14} />
                    <span>Prev</span>
                  </button>
                  <span className="mono" style={{ fontSize: 12.5 }}>
                    {pagination.page} / {pagination.totalPages}
                  </span>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    disabled={pagination.page >= pagination.totalPages}
                    onClick={() => onFiltersChange({ page: pagination.page + 1 })}
                  >
                    <span>Next</span>
                    <ChevronRight size={14} />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </>
  );
}
