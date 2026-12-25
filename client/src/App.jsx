import { useCallback, useEffect, useState } from 'react';
import { Briefcase, Loader2 } from 'lucide-react';
import {
  addApplicationNote,
  addInterviewRound,
  bulkUpdateApplications,
  createApplication,
  deleteApplication,
  deleteInterviewRound,
  exportApplicationsCsv,
  getApplication,
  getApplications,
  getStats,
  importApplicationsCsv,
  seedSampleApplications,
  updateApplication,
  updateApplicationStatus,
  updateInterviewRound,
} from './api.js';
import { useAuth } from './context/AuthContext.jsx';
import { useToast } from './context/ToastContext.jsx';
import { extractErrorMessage } from './utils/format.js';

import AuthScreen from './components/AuthScreen.jsx';
import Sidebar from './components/Sidebar.jsx';
import Topbar from './components/Topbar.jsx';
import DashboardView from './components/DashboardView.jsx';
import ApplicationsView from './components/ApplicationsView.jsx';
import KanbanView from './components/KanbanView.jsx';
import InterviewsView from './components/InterviewsView.jsx';
import AnalyticsView from './components/AnalyticsView.jsx';
import SettingsView from './components/SettingsView.jsx';
import ApplicationModal from './components/ApplicationModal.jsx';
import ApplicationDrawer from './components/ApplicationDrawer.jsx';
import ConfirmModal from './components/ConfirmModal.jsx';
import CsvImportModal from './components/CsvImportModal.jsx';
import CommandPalette from './components/CommandPalette.jsx';

const DEFAULT_FILTERS = {
  q: '',
  status: '',
  priority: '',
  workMode: '',
  source: '',
  overdue: '',
  sortBy: 'appliedDate',
  sortOrder: 'desc',
  page: 1,
  limit: 12,
};

function Workspace() {
  const { user } = useAuth();
  const toast = useToast();

  const [activeView, setActiveView] = useState('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Server state
  const [stats, setStats] = useState(null);
  const [statsLoading, setStatsLoading] = useState(true);

  const [tableApps, setTableApps] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [tableLoading, setTableLoading] = useState(false);
  const [filters, setFilters] = useState(DEFAULT_FILTERS);

  // Full list (up to 200) for Kanban, Interviews agenda & Ctrl+K search
  const [allApps, setAllApps] = useState([]);
  const [allAppsLoading, setAllAppsLoading] = useState(false);

  // Modals / Drawers
  const [modalOpen, setModalOpen] = useState(false);
  const [editingApp, setEditingApp] = useState(null);
  const [defaultModalStatus, setDefaultModalStatus] = useState('Applied');

  const [drawerApp, setDrawerApp] = useState(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  const [importModalOpen, setImportModalOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [sampleLoading, setSampleLoading] = useState(false);

  const fetchStats = useCallback(async () => {
    setStatsLoading(true);
    try {
      const data = await getStats();
      setStats(data);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to load dashboard stats'));
    } finally {
      setStatsLoading(false);
    }
  }, [toast]);

  const fetchAllApps = useCallback(async () => {
    setAllAppsLoading(true);
    try {
      const res = await getApplications({ limit: 200, sortBy: 'updatedAt', sortOrder: 'desc' });
      setAllApps(res.data || []);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to load applications'));
    } finally {
      setAllAppsLoading(false);
    }
  }, [toast]);

  const fetchTableApps = useCallback(
    async (signal) => {
      setTableLoading(true);
      try {
        const res = await getApplications(filters, signal);
        setTableApps(res.data || []);
        setPagination(res.pagination || null);
      } catch (err) {
        if (err.name === 'CanceledError' || err.code === 'ERR_CANCELED') return;
        toast.error(extractErrorMessage(err, 'Failed to fetch applications'));
      } finally {
        setTableLoading(false);
      }
    },
    [filters, toast]
  );

  const refreshAll = useCallback(async () => {
    await Promise.all([fetchStats(), fetchAllApps(), fetchTableApps()]);
  }, [fetchStats, fetchAllApps, fetchTableApps]);

  // Initial load on mount / user switch
  useEffect(() => {
    fetchStats();
    fetchAllApps();
  }, [user?._id, fetchStats, fetchAllApps]);

  // Refetch paginated table on filter change with cancellation
  useEffect(() => {
    const controller = new AbortController();
    fetchTableApps(controller.signal);
    return () => controller.abort();
  }, [fetchTableApps]);

  // Global keyboard shortcuts (Ctrl+K, N)
  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((open) => !open);
        return;
      }
      const tag = document.activeElement?.tagName?.toLowerCase();
      const typing = tag === 'input' || tag === 'textarea' || tag === 'select' || document.activeElement?.isContentEditable;
      if (!typing && !e.ctrlKey && !e.metaKey && !e.altKey && e.key.toLowerCase() === 'n') {
        if (!modalOpen && !paletteOpen) {
          e.preventDefault();
          openAddModal('Applied');
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [modalOpen, paletteOpen]);

  const openAddModal = (status = 'Applied') => {
    setEditingApp(null);
    setDefaultModalStatus(status);
    setModalOpen(true);
  };

  const openEditModal = (app) => {
    setEditingApp(app);
    setDefaultModalStatus(app.status || 'Applied');
    setModalOpen(true);
  };

  const handleDuplicate = (app) => {
    setDrawerOpen(false);
    setEditingApp({
      ...app,
      _id: undefined,
      company: `${app.company} (Copy)`,
      status: 'Wishlist',
      interviews: [],
      timeline: [],
    });
    setModalOpen(true);
  };

  const openApplicationDetail = async (id) => {
    const localMatch = allApps.find((a) => a._id === id) || tableApps.find((a) => a._id === id);
    if (localMatch) {
      setDrawerApp(localMatch);
      setDrawerOpen(true);
    }
    try {
      const fresh = await getApplication(id);
      setDrawerApp(fresh);
      setDrawerOpen(true);
    } catch (err) {
      if (!localMatch) toast.error(extractErrorMessage(err, 'Could not load application details'));
    }
  };

  const syncUpdatedApp = (updated) => {
    setAllApps((prev) => prev.map((a) => (a._id === updated._id ? updated : a)));
    setTableApps((prev) => prev.map((a) => (a._id === updated._id ? updated : a)));
    setDrawerApp((cur) => (cur?._id === updated._id ? updated : cur));
  };

  const handleSaveApplication = async (payload, id) => {
    if (id) {
      const updated = await updateApplication(id, payload);
      syncUpdatedApp(updated);
      toast.success(`Updated ${updated.company}`);
    } else {
      const created = await createApplication(payload);
      toast.success(`Added ${created.company} to ${created.status}`);
    }
    await refreshAll();
  };

  const handleStatusChange = async (id, nextStatus) => {
    const prevAll = allApps;
    const prevTable = tableApps;
    const target = allApps.find((a) => a._id === id) || tableApps.find((a) => a._id === id);
    if (!target || target.status === nextStatus) return;

    // Optimistic update for snappy Kanban & inline table dropdown
    setAllApps((prev) => prev.map((a) => (a._id === id ? { ...a, status: nextStatus } : a)));
    setTableApps((prev) => prev.map((a) => (a._id === id ? { ...a, status: nextStatus } : a)));
    if (drawerApp?._id === id) setDrawerApp((d) => ({ ...d, status: nextStatus }));

    try {
      const updated = await updateApplicationStatus(id, nextStatus);
      syncUpdatedApp(updated);
      toast.success(`Moved ${updated.company} → ${nextStatus}`);
      fetchStats();
    } catch (err) {
      // Rollback on failure
      setAllApps(prevAll);
      setTableApps(prevTable);
      if (drawerApp?._id === id) setDrawerApp(target);
      toast.error(extractErrorMessage(err, 'Could not update status'));
    }
  };

  const handleUpdateFollowUp = async (id, followUpDate, label) => {
    try {
      const updated = await updateApplication(id, { followUpDate });
      syncUpdatedApp(updated);
      toast.success(`${updated.company}: ${label}`);
      fetchStats();
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to update follow-up'));
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleteBusy(true);
    try {
      await deleteApplication(deleteTarget._id);
      toast.success(`Deleted ${deleteTarget.company}`);
      if (drawerApp?._id === deleteTarget._id) {
        setDrawerOpen(false);
        setDrawerApp(null);
      }
      setDeleteTarget(null);
      await refreshAll();
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Delete failed'));
    } finally {
      setDeleteBusy(false);
    }
  };

  const handleBulkAction = async (payload) => {
    try {
      const res = await bulkUpdateApplications(payload);
      toast.success(res.message);
      await refreshAll();
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Bulk action failed'));
    }
  };

  const handleAddNote = async (id, message) => {
    try {
      const updated = await addApplicationNote(id, message);
      syncUpdatedApp(updated);
      toast.success('Note added to timeline');
      fetchStats();
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Could not add note'));
    }
  };

  const handleAddInterview = async (id, payload) => {
    const updated = await addInterviewRound(id, payload);
    syncUpdatedApp(updated);
    toast.success(`Scheduled ${payload.round}`);
    await refreshAll();
  };

  const handleUpdateInterview = async (id, roundId, payload) => {
    try {
      const updated = await updateInterviewRound(id, roundId, payload);
      syncUpdatedApp(updated);
      toast.success('Interview round updated');
      fetchStats();
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Could not update interview'));
    }
  };

  const handleDeleteInterview = async (id, roundId) => {
    try {
      const updated = await deleteInterviewRound(id, roundId);
      syncUpdatedApp(updated);
      toast.success('Interview round removed');
      fetchStats();
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Could not remove interview'));
    }
  };

  const handleExportCsv = async () => {
    try {
      await exportApplicationsCsv();
      toast.success('Exported CSV file');
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Export failed'));
    }
  };

  const handleImportCsv = async (csv) => {
    const res = await importApplicationsCsv(csv);
    if (res.imported > 0) {
      toast.success(res.message);
      await refreshAll();
    }
    return res;
  };

  const handleLoadSample = async (replace = false) => {
    setSampleLoading(true);
    try {
      const res = await seedSampleApplications({ replace: replace === true, force: true });
      toast.success(res.message);
      await refreshAll();
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Could not load sample data'));
    } finally {
      setSampleLoading(false);
    }
  };

  const handleFiltersChange = (patch) => {
    setFilters((prev) => ({ ...prev, ...patch }));
  };

  return (
    <div className="app-shell">
      <Sidebar
        activeView={activeView}
        onNavigate={setActiveView}
        stats={stats}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="app-main">
        <Topbar
          activeView={activeView}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onOpenPalette={() => setPaletteOpen(true)}
          onAddApplication={() => openAddModal('Applied')}
        />

        <main className="page-content">
          {activeView === 'dashboard' && (
            <DashboardView
              stats={stats}
              loading={statsLoading}
              onOpenApplication={openApplicationDetail}
              onNavigate={setActiveView}
              onAddApplication={() => openAddModal('Applied')}
              onLoadSample={() => handleLoadSample(false)}
              sampleLoading={sampleLoading}
            />
          )}

          {activeView === 'applications' && (
            <ApplicationsView
              applications={tableApps}
              pagination={pagination}
              loading={tableLoading}
              filters={filters}
              onFiltersChange={handleFiltersChange}
              onSelectApplication={openApplicationDetail}
              onEditApplication={openEditModal}
              onDeleteRequest={setDeleteTarget}
              onInlineStatusChange={handleStatusChange}
              onBulkAction={handleBulkAction}
              onExportCsv={handleExportCsv}
              onOpenImportCsv={() => setImportModalOpen(true)}
              onAddApplication={() => openAddModal('Applied')}
            />
          )}

          {activeView === 'board' && (
            <KanbanView
              applications={allApps}
              loading={allAppsLoading}
              onMoveStatus={handleStatusChange}
              onSelectApplication={openApplicationDetail}
              onAddWithStatus={openAddModal}
            />
          )}

          {activeView === 'interviews' && (
            <InterviewsView
              applications={allApps}
              onSelectApplication={openApplicationDetail}
              onUpdateFollowUp={handleUpdateFollowUp}
            />
          )}

          {activeView === 'analytics' && (
            <AnalyticsView stats={stats} onAddApplication={() => openAddModal('Applied')} />
          )}

          {activeView === 'settings' && (
            <SettingsView
              onLoadSample={handleLoadSample}
              onExportCsv={handleExportCsv}
              sampleLoading={sampleLoading}
            />
          )}
        </main>
      </div>

      <ApplicationModal
        open={modalOpen}
        initialData={editingApp}
        defaultStatus={defaultModalStatus}
        onSave={handleSaveApplication}
        onClose={() => setModalOpen(false)}
      />

      <ApplicationDrawer
        app={drawerApp}
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        onEdit={(app) => { setDrawerOpen(false); openEditModal(app); }}
        onDuplicate={handleDuplicate}
        onDelete={(app) => setDeleteTarget(app)}
        onStatusChange={handleStatusChange}
        onAddNote={handleAddNote}
        onAddInterview={handleAddInterview}
        onUpdateInterview={handleUpdateInterview}
        onDeleteInterview={handleDeleteInterview}
      />

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete application?"
        message={
          deleteTarget
            ? `Are you sure you want to permanently remove "${deleteTarget.company} — ${deleteTarget.role}" along with its interview rounds and timeline history?`
            : ''
        }
        confirmLabel="Delete"
        danger
        loading={deleteBusy}
        onConfirm={handleConfirmDelete}
        onClose={() => setDeleteTarget(null)}
      />

      <CsvImportModal
        open={importModalOpen}
        onImport={handleImportCsv}
        onClose={() => setImportModalOpen(false)}
      />

      <CommandPalette
        open={paletteOpen}
        applications={allApps}
        onClose={() => setPaletteOpen(false)}
        onNavigate={setActiveView}
        onAddApplication={() => openAddModal('Applied')}
        onExportCsv={handleExportCsv}
        onSelectApplication={openApplicationDetail}
      />
    </div>
  );
}

export default function App() {
  const { user, booting } = useAuth();

  if (booting) {
    return (
      <div className="boot-screen">
        <span className="brand-mark" style={{ width: 44, height: 44, borderRadius: 12 }}>
          <Briefcase size={22} />
        </span>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Loader2 size={15} className="spin" />
          <span>Loading JobTrail…</span>
        </div>
      </div>
    );
  }

  return user ? <Workspace /> : <AuthScreen />;
}
