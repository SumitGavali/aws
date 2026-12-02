import { useState, useEffect, useCallback, useMemo } from 'react';
import {
  RotateCw,
  Shield,
  User,
  Radio,
  Plus,
  Edit2,
  Trash2,
  Download,
  AlertTriangle,
  Info,
  Siren,
  Megaphone,
  Search,
  CheckCircle2,
  Bell,
  Eye,
  ChevronLeft,
  ChevronRight,
  Send,
  PowerOff,
} from 'lucide-react';
import { api } from '../api';
import { useToast } from '../context/ToastContext';
import { FEATURE_FLAGS } from '../config/domain';
import {
  Table,
  Button,
  Card,
  Badge,
  Input,
  Select,
  Textarea,
  Modal,
  ConfirmDialog,
  EmptyState,
  SkeletonTableRow,
  StatCard,
  ErrorBoundary,
  formatRelativeTime,
  formatFullTime,
} from '../components/ui';

// ── Helpers & Metadata ──────────────────────────────────────────────

const SEVERITY_CONFIG = {
  critical: {
    label: 'Critical Alert',
    badgeVariant: 'critical',
    icon: Siren,
    color: '#EF4444',
    bg: 'rgba(239, 68, 68, 0.12)',
    border: 'rgba(239, 68, 68, 0.35)',
  },
  warning: {
    label: 'Warning',
    badgeVariant: 'high',
    icon: AlertTriangle,
    color: '#F59E0B',
    bg: 'rgba(245, 158, 11, 0.12)',
    border: 'rgba(245, 158, 11, 0.35)',
  },
  info: {
    label: 'Information',
    badgeVariant: 'default',
    icon: Info,
    color: '#3B82F6',
    bg: 'rgba(59, 130, 246, 0.12)',
    border: 'rgba(59, 130, 246, 0.35)',
  },
};

const ACTION_COLOR_MAP = {
  'announcement.created': 'success',
  'announcement.updated': 'default',
  'announcement.deactivated': 'medium',
  'announcement.deleted': 'critical',
  'incident.status_changed': 'high',
  'team.assigned': 'info',
  'incident.resources_dispatched': 'info',
  'incident.resources_released': 'medium',
  'team.created': 'success',
  'team.updated': 'default',
  'team.deleted': 'critical',
  'vehicle.created': 'success',
  'vehicle.updated': 'default',
  'vehicle.deleted': 'critical',
  'supply.created': 'success',
  'supply.stock_adjusted': 'high',
  'supply.deleted': 'critical',
  'shelter.occupancy_updated': 'high',
};

function formatActionBadge(action) {
  const variant = ACTION_COLOR_MAP[action] || (action.includes('delete') ? 'critical' : action.includes('create') ? 'success' : 'default');
  const cleanLabel = action.replace('.', ' › ').replace(/_/g, ' ');
  return <Badge variant={variant}>{cleanLabel}</Badge>;
}

function formatTargetLabel(entityType, entityId) {
  if (!entityType) return '—';
  const typeMap = {
    incident: 'Issue',
    response_team: 'Repair Crew',
    vehicle: 'Fleet Vehicle',
    supply: 'Supply',
    place: 'Civic Facility',
    announcement: 'Notice',
    user: 'User',
  };
  const label = typeMap[entityType] || entityType;
  return `${label} #${entityId || ''}`;
}

function extractDiffSummary(details) {
  if (!details || typeof details !== 'object') return null;

  // Status transitions
  if (details.old_status && details.new_status) {
    return (
      <span style={{ fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
        <code style={{ color: 'var(--text-muted)' }}>{details.old_status}</code>
        <span style={{ color: 'var(--primary)' }}>→</span>
        <code style={{ color: 'var(--primary)', fontWeight: 600 }}>{details.new_status}</code>
      </span>
    );
  }

  // Stock adjustments
  if (details.old_quantity !== undefined && details.new_quantity !== undefined) {
    return (
      <span style={{ fontSize: 12 }}>
        Qty: <code style={{ color: 'var(--text-muted)' }}>{details.old_quantity}</code> →{' '}
        <code style={{ color: '#10B981', fontWeight: 600 }}>{details.new_quantity}</code>{' '}
        {details.delta ? `(${details.delta > 0 ? '+' : ''}${details.delta})` : ''}
      </span>
    );
  }

  // Occupancy updates
  if (details.old_occupancy !== undefined && details.new_occupancy !== undefined) {
    return (
      <span style={{ fontSize: 12 }}>
        Beds: <code style={{ color: 'var(--text-muted)' }}>{details.old_occupancy}</code> →{' '}
        <code style={{ color: '#3B82F6', fontWeight: 600 }}>{details.new_occupancy}</code>
      </span>
    );
  }

  // Structured old vs new
  if (details.old && details.new) {
    const keys = Object.keys(details.new).filter((k) => details.old[k] !== details.new[k]);
    if (keys.length > 0) {
      return (
        <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
          Updated: {keys.slice(0, 3).join(', ')}
        </span>
      );
    }
  }

  if (details.title) {
    return <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>&ldquo;{details.title}&rdquo;</span>;
  }

  if (details.note) {
    return <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>{details.note}</span>;
  }

  return <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>View details</span>;
}

export default function AdminActivity() {
  const toast = useToast();
  const showAnnouncements = FEATURE_FLAGS.ENABLE_EMERGENCY_ANNOUNCEMENTS;
  const [activeTab, setActiveTab] = useState(showAnnouncements ? 'notifications' : 'audit');

  // ── Tab 1: Announcements State ─────────────────────────────────
  const [announcements, setAnnouncements] = useState([]);
  const [announcementsLoading, setAnnouncementsLoading] = useState(true);
  const [announcementsError, setAnnouncementsError] = useState(null);
  const [annFilter, setAnnFilter] = useState('all'); // all | active | critical | warning | info

  // Compose Modal State
  const [isComposeOpen, setIsComposeOpen] = useState(false);
  const [composeLoading, setComposeLoading] = useState(false);
  const [composeForm, setComposeForm] = useState({
    title: '',
    message: '',
    severity: 'info',
    source: 'Emergency Operations Center',
    expires_at: '',
  });

  // Edit Modal State
  const [editingAnn, setEditingAnn] = useState(null);
  const [editLoading, setEditLoading] = useState(false);

  // Delete Confirm State
  const [deletingAnn, setDeletingAnn] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  // ── Tab 1: System Citizen Updates State ────────────────────────
  const [systemNotifs, setSystemNotifs] = useState([]);
  const [systemNotifsTotal, setSystemNotifsTotal] = useState(0);
  const [systemNotifsPage, setSystemNotifsPage] = useState(1);
  const [systemNotifsLimit] = useState(15);
  const [systemNotifsType, setSystemNotifsType] = useState('');
  const [systemNotifsSearch, setSystemNotifsSearch] = useState('');
  const [systemNotifsLoading, setSystemNotifsLoading] = useState(true);

  // ── Tab 2: Audit Log State ─────────────────────────────────────
  const [auditLogs, setAuditLogs] = useState([]);
  const [auditTotal, setAuditTotal] = useState(0);
  const [auditPage, setAuditPage] = useState(1);
  const [auditLimit, setAuditLimit] = useState(25);
  const [auditSearch, setAuditSearch] = useState('');
  const [auditActionFilter, setAuditActionFilter] = useState('');
  const [auditEntityFilter, setAuditEntityFilter] = useState('');
  const [auditStartDate, setAuditStartDate] = useState('');
  const [auditEndDate, setAuditEndDate] = useState('');
  const [auditLoading, setAuditLoading] = useState(true);
  const [auditError, setAuditError] = useState(null);
  const [selectedAuditDetail, setSelectedAuditDetail] = useState(null);

  // ── Load Announcements ─────────────────────────────────────────
  const fetchAnnouncements = useCallback(async () => {
    setAnnouncementsLoading(true);
    setAnnouncementsError(null);
    try {
      const data = await api.get('/admin/announcements');
      setAnnouncements(Array.isArray(data) ? data : []);
    } catch (err) {
      setAnnouncementsError(err.message || 'Failed to fetch emergency announcements');
    } finally {
      setAnnouncementsLoading(false);
    }
  }, []);

  // ── Load System Notifications ──────────────────────────────────
  const fetchSystemNotifications = useCallback(async () => {
    setSystemNotifsLoading(true);
    try {
      const params = new URLSearchParams({
        page: systemNotifsPage.toString(),
        limit: systemNotifsLimit.toString(),
      });
      if (systemNotifsType) params.append('type', systemNotifsType);
      if (systemNotifsSearch) params.append('search', systemNotifsSearch);

      const res = await api.get(`/admin/notifications/system-updates?${params.toString()}`);
      setSystemNotifs(res.items || []);
      setSystemNotifsTotal(res.total || 0);
    } catch {
      /* ignore */
    } finally {
      setSystemNotifsLoading(false);
    }
  }, [systemNotifsPage, systemNotifsLimit, systemNotifsType, systemNotifsSearch]);

  // ── Load Audit Log ─────────────────────────────────────────────
  const fetchAuditLogs = useCallback(async () => {
    setAuditLoading(true);
    setAuditError(null);
    try {
      const params = new URLSearchParams({
        page: auditPage.toString(),
        limit: auditLimit.toString(),
      });
      if (auditSearch) params.append('search', auditSearch);
      if (auditActionFilter) params.append('action', auditActionFilter);
      if (auditEntityFilter) params.append('entity_type', auditEntityFilter);
      if (auditStartDate) params.append('start_date', new Date(auditStartDate).toISOString());
      if (auditEndDate) params.append('end_date', new Date(auditEndDate).toISOString());

      const res = await api.get(`/admin/audit-log?${params.toString()}`);
      setAuditLogs(res.items || []);
      setAuditTotal(res.total || 0);
    } catch (err) {
      setAuditError(err.message || 'Failed to fetch audit log');
      toast.error(err.message || 'Failed to load audit logs');
    } finally {
      setAuditLoading(false);
    }
  }, [auditPage, auditLimit, auditSearch, auditActionFilter, auditEntityFilter, auditStartDate, auditEndDate, toast]);

  useEffect(() => {
    if (showAnnouncements) {
      fetchAnnouncements();
    } else {
      setAnnouncementsLoading(false);
    }
    fetchSystemNotifications();
  }, [fetchAnnouncements, fetchSystemNotifications, showAnnouncements]);

  useEffect(() => {
    if (activeTab === 'audit') {
      fetchAuditLogs();
    }
  }, [activeTab, fetchAuditLogs]);

  // ── Handlers: Create Announcement ──────────────────────────────
  const handleCreateAnnouncement = async (e) => {
    e.preventDefault();
    if (!composeForm.title.trim()) {
      toast.error('Announcement title is required');
      return;
    }
    if (!composeForm.message.trim()) {
      toast.error('Announcement message is required');
      return;
    }

    setComposeLoading(true);
    try {
      const payload = {
        title: composeForm.title.trim(),
        message: composeForm.message.trim(),
        severity: composeForm.severity,
        source: composeForm.source.trim() || 'Emergency Operations Center',
        expires_at: composeForm.expires_at ? new Date(composeForm.expires_at).toISOString() : null,
      };

      await api.post('/admin/announcements', payload);
      toast.success('Emergency announcement published to citizens');
      setIsComposeOpen(false);
      setComposeForm({
        title: '',
        message: '',
        severity: 'info',
        source: 'Emergency Operations Center',
        expires_at: '',
      });
      fetchAnnouncements();
      if (activeTab === 'audit') fetchAuditLogs();
    } catch (err) {
      toast.error(err.message || 'Failed to publish announcement');
    } finally {
      setComposeLoading(false);
    }
  };

  // ── Handlers: Update Announcement ──────────────────────────────
  const handleUpdateAnnouncement = async (e) => {
    e.preventDefault();
    if (!editingAnn.title.trim()) {
      toast.error('Title is required');
      return;
    }

    setEditLoading(true);
    try {
      const payload = {
        title: editingAnn.title.trim(),
        message: editingAnn.message.trim(),
        severity: editingAnn.severity,
        source: editingAnn.source,
        expires_at: editingAnn.expires_at ? new Date(editingAnn.expires_at).toISOString() : null,
        is_active: editingAnn.is_active,
      };

      await api.put(`/admin/announcements/${editingAnn.id}`, payload);
      toast.success('Announcement updated successfully');
      setEditingAnn(null);
      fetchAnnouncements();
      if (activeTab === 'audit') fetchAuditLogs();
    } catch (err) {
      toast.error(err.message || 'Failed to update announcement');
    } finally {
      setEditLoading(false);
    }
  };

  // ── Handlers: Deactivate Announcement ──────────────────────────
  const handleDeactivateAnnouncement = async (ann) => {
    try {
      await api.patch(`/admin/announcements/${ann.id}/deactivate`);
      toast.info(`Announcement "${ann.title}" deactivated`);
      fetchAnnouncements();
      if (activeTab === 'audit') fetchAuditLogs();
    } catch (err) {
      toast.error(err.message || 'Failed to deactivate announcement');
    }
  };

  // ── Handlers: Delete Announcement ──────────────────────────────
  const handleDeleteAnnouncement = async () => {
    if (!deletingAnn) return;
    setDeleteLoading(true);
    try {
      await api.delete(`/admin/announcements/${deletingAnn.id}`);
      toast.success('Announcement deleted');
      setDeletingAnn(null);
      fetchAnnouncements();
      if (activeTab === 'audit') fetchAuditLogs();
    } catch (err) {
      toast.error(err.message || 'Failed to delete announcement');
    } finally {
      setDeleteLoading(false);
    }
  };

  // ── Export to CSV ──────────────────────────────────────────────
  const handleExportCSV = () => {
    if (!auditLogs.length) {
      toast.error('No audit records to export');
      return;
    }

    const headers = [
      'ID',
      'Timestamp (UTC)',
      'Admin Name',
      'Admin Email',
      'Actor Role',
      'Action',
      'Target Type',
      'Target ID',
      'Details',
      'IP Address',
    ];

    const rows = auditLogs.map((log) => {
      const actorName = log.actor?.name || log.actor?.full_name || '';
      const actorEmail = log.actor?.email || '';
      const detailsStr = log.details ? JSON.stringify(log.details).replace(/"/g, '""') : '';
      return [
        log.id,
        log.created_at,
        `"${actorName}"`,
        `"${actorEmail}"`,
        log.actor_role || '',
        `"${log.action}"`,
        log.entity_type || '',
        log.entity_id || '',
        `"${detailsStr}"`,
        log.ip_address || '',
      ];
    });

    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `audit_trail_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    toast.success('Audit trail exported to CSV');
  };

  // ── Filtered Announcements ─────────────────────────────────────
  const filteredAnnouncements = useMemo(() => {
    if (annFilter === 'all') return announcements;
    if (annFilter === 'active') return announcements.filter((a) => a.is_active);
    return announcements.filter((a) => a.severity === annFilter);
  }, [announcements, annFilter]);

  const activeBroadcastsCount = useMemo(
    () => announcements.filter((a) => a.is_active).length,
    [announcements]
  );
  const criticalCount = useMemo(
    () => announcements.filter((a) => a.severity === 'critical' && a.is_active).length,
    [announcements]
  );

  const totalAuditPages = Math.ceil(auditTotal / auditLimit) || 1;
  const totalSystemNotifsPages = Math.ceil(systemNotifsTotal / systemNotifsLimit) || 1;

  return (
    <ErrorBoundary>
      <div>
        {/* Page Header */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 20,
            flexWrap: 'wrap',
            gap: 16,
          }}
        >
          <div>
            <h1 className="ui-page-title">Audit Log</h1>
            <p className="ui-page-desc">
              Immutable municipal dispatch audit ledger and automated citizen status notification logs.
            </p>
          </div>

          <div style={{ display: 'flex', gap: 10 }}>
            {showAnnouncements && activeTab === 'notifications' && (
              <Button
                variant="primary"
                icon={Plus}
                onClick={() => setIsComposeOpen(true)}
              >
                Compose Announcement
              </Button>
            )}

            {activeTab === 'audit' && (
              <>
                <Button
                  variant="secondary"
                  icon={Download}
                  onClick={handleExportCSV}
                  disabled={auditLoading || auditLogs.length === 0}
                >
                  Export to CSV
                </Button>
                <Button
                  variant="secondary"
                  icon={RotateCw}
                  onClick={fetchAuditLogs}
                  disabled={auditLoading}
                >
                  Refresh
                </Button>
              </>
            )}
          </div>
        </div>

        {/* Top Stat Cards */}
        <div
          className="ui-stat-grid"
          style={{
            marginBottom: 20,
            gridTemplateColumns: !showAnnouncements ? 'repeat(auto-fit, minmax(220px, 1fr))' : undefined,
          }}
        >
          {showAnnouncements && (
            <>
              <StatCard
                label="Active Broadcasts"
                value={activeBroadcastsCount}
                icon={Radio}
                variant={activeBroadcastsCount > 0 ? 'info' : 'default'}
              />
              <StatCard
                label="Critical Advisories"
                value={criticalCount}
                icon={Siren}
                variant={criticalCount > 0 ? 'critical' : 'default'}
              />
            </>
          )}
          <StatCard
            label="Citizen Updates Sent"
            value={systemNotifsTotal}
            icon={Bell}
            variant="blue"
          />
          <StatCard
            label="Audit Events Logged"
            value={auditTotal}
            icon={Shield}
            variant="green"
          />
        </div>

        {/* Unified Tab Switcher */}
        <div
          style={{
            display: 'flex',
            gap: 8,
            borderBottom: '1px solid var(--border)',
            marginBottom: 20,
            paddingBottom: 8,
          }}
        >
          <button
            type="button"
            onClick={() => setActiveTab('audit')}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              padding: '8px 16px',
              fontSize: 'var(--text-sm)',
              fontWeight: activeTab === 'audit' ? 600 : 500,
              color: activeTab === 'audit' ? 'var(--primary)' : 'var(--text-secondary)',
              background: activeTab === 'audit' ? 'var(--accent-subdued)' : 'transparent',
              border: activeTab === 'audit' ? '1px solid color-mix(in srgb, var(--primary) 35%, transparent)' : '1px solid transparent',
              borderRadius: 'var(--radius-md)',
              cursor: 'pointer',
              transition: 'all 0.15s ease',
            }}
          >
            <Shield size={16} />
            <span>Audit Log</span>
            <span
              style={{
                padding: '2px 7px',
                borderRadius: 10,
                fontSize: 11,
                background: activeTab === 'audit' ? 'var(--primary)' : 'var(--bg-surface-subdued)',
                color: activeTab === 'audit' ? '#FFF' : 'var(--text-muted)',
              }}
            >
              {auditTotal}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('notifications')}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              padding: '8px 16px',
              fontSize: 'var(--text-sm)',
              fontWeight: activeTab === 'notifications' ? 600 : 500,
              color: activeTab === 'notifications' ? 'var(--primary)' : 'var(--text-secondary)',
              background: activeTab === 'notifications' ? 'var(--accent-subdued)' : 'transparent',
              border: activeTab === 'notifications' ? '1px solid color-mix(in srgb, var(--primary) 35%, transparent)' : '1px solid transparent',
              borderRadius: 'var(--radius-md)',
              cursor: 'pointer',
              transition: 'all 0.15s ease',
            }}
          >
            <Bell size={16} />
            <span>{showAnnouncements ? 'Notifications & Announcements' : 'Citizen Notification Log'}</span>
            <span
              style={{
                padding: '2px 7px',
                borderRadius: 10,
                fontSize: 11,
                background: activeTab === 'notifications' ? 'var(--primary)' : 'var(--bg-surface-subdued)',
                color: activeTab === 'notifications' ? '#FFF' : 'var(--text-muted)',
              }}
            >
              {showAnnouncements ? announcements.length : systemNotifsTotal}
            </span>
          </button>
        </div>

        {/* ════════════════════════════════════════════════════════════════ */}
        {/* TAB 1: CITIZEN NOTIFICATION LOG (+ Legacy Broadcasts if flagged) */}
        {/* ════════════════════════════════════════════════════════════════ */}
        {activeTab === 'notifications' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
            {showAnnouncements && (
            <Card
              title="Emergency Broadcast Announcements"
              action={
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  {['all', 'active', 'critical', 'warning', 'info'].map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setAnnFilter(f)}
                      style={{
                        padding: '4px 10px',
                        fontSize: 11,
                        fontWeight: 500,
                        textTransform: 'capitalize',
                        borderRadius: 12,
                        cursor: 'pointer',
                        background: annFilter === f ? 'var(--accent-primary)' : 'rgba(255, 255, 255, 0.05)',
                        color: annFilter === f ? '#000' : 'var(--text-secondary)',
                        border: '1px solid rgba(255, 255, 255, 0.1)',
                      }}
                    >
                      {f}
                    </button>
                  ))}
                </div>
              }
            >
              <p style={{ fontSize: 'var(--text-xs)', color: 'var(--text-secondary)', marginBottom: 14 }}>
                Public advisories broadcasted to all citizens across Pune. These announcements appear directly on the citizen Home dashboard and the Updates feed.
              </p>

              {announcementsLoading ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <div style={{ height: 90, background: 'rgba(255,255,255,0.03)', borderRadius: 8 }} />
                  <div style={{ height: 90, background: 'rgba(255,255,255,0.03)', borderRadius: 8 }} />
                </div>
              ) : announcementsError ? (
                <EmptyState
                  title="Unable to load announcements"
                  description={announcementsError}
                  action={
                    <Button variant="secondary" onClick={fetchAnnouncements}>
                      Retry
                    </Button>
                  }
                />
              ) : filteredAnnouncements.length === 0 ? (
                <EmptyState
                  icon={Megaphone}
                  title="No announcements found"
                  description="Publish an emergency broadcast advisory to inform citizens of safety updates or weather alerts."
                  action={
                    <Button variant="primary" icon={Plus} onClick={() => setIsComposeOpen(true)}>
                      Compose Announcement
                    </Button>
                  }
                />
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  {filteredAnnouncements.map((ann) => {
                    const cfg = SEVERITY_CONFIG[ann.severity] || SEVERITY_CONFIG.info;
                    const IconComp = cfg.icon;
                    return (
                      <div
                        key={ann.id}
                        style={{
                          background: 'var(--panel)',
                          border: `1px solid ${ann.is_active ? cfg.border : 'var(--border)'}`,
                          borderLeft: `4px solid ${ann.is_active ? cfg.color : 'var(--text-muted)'}`,
                          borderRadius: 'var(--radius-md)',
                          padding: 16,
                          opacity: ann.is_active ? 1 : 0.65,
                          transition: 'all 0.15s ease',
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, marginBottom: 8 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                            <span
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 4,
                                padding: '2px 8px',
                                borderRadius: 4,
                                fontSize: 11,
                                fontWeight: 600,
                                background: cfg.bg,
                                color: cfg.color,
                                border: `1px solid ${cfg.border}`,
                              }}
                            >
                              <IconComp size={12} />
                              {cfg.label}
                            </span>

                            <Badge variant={ann.is_active ? 'success' : 'default'}>
                              {ann.is_active ? 'Active' : 'Inactive / Expired'}
                            </Badge>

                            <h3 style={{ margin: 0, fontSize: 'var(--text-sm)', fontWeight: 600, color: 'var(--text-primary)' }}>
                              {ann.title}
                            </h3>
                          </div>

                          <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
                            <Button
                              variant="ghost"
                              size="sm"
                              icon={Edit2}
                              onClick={() =>
                                setEditingAnn({
                                  ...ann,
                                  expires_at: ann.expires_at ? ann.expires_at.slice(0, 16) : '',
                                })
                              }
                            >
                              Edit
                            </Button>

                            {ann.is_active && (
                              <Button
                                variant="ghost"
                                size="sm"
                                icon={PowerOff}
                                onClick={() => handleDeactivateAnnouncement(ann)}
                                style={{ color: '#F59E0B' }}
                              >
                                Deactivate
                              </Button>
                            )}

                            <Button
                              variant="ghost"
                              size="sm"
                              icon={Trash2}
                              onClick={() => setDeletingAnn(ann)}
                              style={{ color: 'var(--critical)' }}
                            >
                              Delete
                            </Button>
                          </div>
                        </div>

                        <p style={{ margin: '0 0 10px', fontSize: 'var(--text-xs)', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                          {ann.message}
                        </p>

                        <div style={{ display: 'flex', alignItems: 'center', gap: 16, fontSize: 11, color: 'var(--text-muted)', flexWrap: 'wrap' }}>
                          <span>
                            <strong>Source:</strong> {ann.source}
                          </span>
                          <span>
                            <strong>Issued:</strong> {formatRelativeTime(ann.created_at)} ({formatFullTime(ann.created_at)})
                          </span>
                          {ann.expires_at ? (
                            <span>
                              <strong>Expires:</strong> {formatFullTime(ann.expires_at)}
                            </span>
                          ) : (
                            <span>
                              <strong>Expiry:</strong> Never
                            </span>
                          )}
                          {ann.creator_name && (
                            <span>
                              <strong>Author:</strong> {ann.creator_name}
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </Card>
            )}

            <Card title="Citizen Notification Log">
              <p style={{ fontSize: 'var(--text-xs)', color: 'var(--text-secondary)', marginBottom: 16 }}>
                Automated notification updates delivered to citizens when issue statuses change or repair crews are dispatched.
              </p>

              {/* Filters */}
              <div style={{ display: 'flex', gap: 12, marginBottom: 16, flexWrap: 'wrap' }}>
                <div style={{ flex: '1 1 240px', minWidth: 200 }}>
                  <Input
                    placeholder="Search recipient, incident code, title..."
                    icon={Search}
                    value={systemNotifsSearch}
                    onChange={(e) => {
                      setSystemNotifsSearch(e.target.value);
                      setSystemNotifsPage(1);
                    }}
                  />
                </div>
                <div style={{ width: 180 }}>
                  <Select
                    value={systemNotifsType}
                    onChange={(e) => {
                      setSystemNotifsType(e.target.value);
                      setSystemNotifsPage(1);
                    }}
                    options={[
                      { value: '', label: 'All notification types' },
                      { value: 'status_update', label: 'Status updates' },
                      { value: 'team_assigned', label: 'Team assigned' },
                      { value: 'resolved', label: 'Resolved' },
                      { value: 'cancelled', label: 'Cancelled' },
                      { value: 'incident_logged', label: 'Incident recorded' },
                    ]}
                  />
                </div>
                <Button
                  variant="ghost"
                  onClick={() => {
                    setSystemNotifsSearch('');
                    setSystemNotifsType('');
                    setSystemNotifsPage(1);
                  }}
                >
                  Reset
                </Button>
              </div>

              {systemNotifsLoading ? (
                <Table>
                  <thead>
                    <tr>
                      <th>Time</th>
                      <th>Recipient</th>
                      <th>Incident</th>
                      <th>Type</th>
                      <th>Notification Message</th>
                      <th>Delivery</th>
                    </tr>
                  </thead>
                  <tbody>
                    {Array.from({ length: 5 }).map((_, i) => (
                      <SkeletonTableRow key={i} columns={6} />
                    ))}
                  </tbody>
                </Table>
              ) : systemNotifs.length === 0 ? (
                <EmptyState
                  illustration="data"
                  title="No citizen updates logged"
                  description="When repair crews are dispatched or issue statuses change, citizen notification logs will appear here."
                />
              ) : (
                <>
                  <Table>
                    <thead>
                      <tr>
                        <th style={{ width: 140 }}>Time</th>
                        <th style={{ width: 190 }}>Recipient</th>
                        <th style={{ width: 110 }}>Incident</th>
                        <th style={{ width: 130 }}>Type</th>
                        <th>Notification Content</th>
                        <th style={{ width: 100 }}>Delivery</th>
                      </tr>
                    </thead>
                    <tbody>
                      {systemNotifs.map((n) => (
                        <tr key={n.id}>
                          <td style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                            <span title={formatFullTime(n.created_at)}>
                              {formatRelativeTime(n.created_at)}
                            </span>
                          </td>
                          <td>
                            <div style={{ display: 'flex', flexDirection: 'column' }}>
                              <span style={{ fontSize: 12, fontWeight: 500, color: 'var(--text-primary)' }}>
                                {n.recipient_name || 'Citizen'}
                              </span>
                              <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                                {n.recipient_email}
                              </span>
                            </div>
                          </td>
                          <td>
                            {n.incident_code ? (
                              <Badge variant="default">{n.incident_code}</Badge>
                            ) : (
                              <span style={{ color: 'var(--text-muted)', fontSize: 12 }}>—</span>
                            )}
                          </td>
                          <td>
                            <Badge variant={n.type.includes('assigned') ? 'info' : n.type.includes('resolved') ? 'success' : 'default'}>
                              {n.type.replace(/_/g, ' ')}
                            </Badge>
                          </td>
                          <td>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                              <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-primary)' }}>
                                {n.title}
                              </span>
                              <span style={{ fontSize: 11, color: 'var(--text-secondary)', lineHeight: 1.4 }}>
                                {n.message}
                              </span>
                            </div>
                          </td>
                          <td>
                            <span
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 4,
                                fontSize: 11,
                                color: '#10B981',
                              }}
                            >
                              <CheckCircle2 size={12} /> Delivered
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </Table>

                  {/* Pagination */}
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      marginTop: 14,
                      fontSize: 12,
                      color: 'var(--text-secondary)',
                    }}
                  >
                    <span>
                      Showing {systemNotifs.length} of {systemNotifsTotal} notifications
                    </span>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <Button
                        variant="secondary"
                        size="sm"
                        icon={ChevronLeft}
                        disabled={systemNotifsPage <= 1}
                        onClick={() => setSystemNotifsPage((p) => Math.max(1, p - 1))}
                      >
                        Previous
                      </Button>
                      <span style={{ display: 'inline-flex', alignItems: 'center', padding: '0 8px' }}>
                        Page {systemNotifsPage} of {totalSystemNotifsPages}
                      </span>
                      <Button
                        variant="secondary"
                        size="sm"
                        icon={ChevronRight}
                        disabled={systemNotifsPage >= totalSystemNotifsPages}
                        onClick={() => setSystemNotifsPage((p) => p + 1)}
                      >
                        Next
                      </Button>
                    </div>
                  </div>
                </>
              )}
            </Card>
          </div>
        )}

        {/* ════════════════════════════════════════════════════════════════ */}
        {/* TAB 2: AUDIT TRAIL                                               */}
        {/* ════════════════════════════════════════════════════════════════ */}
        {activeTab === 'audit' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {/* CloudTrail & Compliance Alert Notice */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 12,
                padding: '12px 16px',
                borderRadius: 'var(--radius-md)',
                background: 'rgba(59, 130, 246, 0.08)',
                border: '1px solid rgba(59, 130, 246, 0.25)',
                color: 'var(--text-secondary)',
                fontSize: 'var(--text-xs)',
              }}
            >
              <Info size={16} color="#3B82F6" style={{ flexShrink: 0 }} />
              <div>
                <strong style={{ color: 'var(--text-primary)' }}>Application audit log.</strong>{' '}
                AWS account activity is recorded separately in CloudTrail. All administrative actions, crew dispatches, and status transitions are recorded here in an immutable append-only ledger.
              </div>
            </div>

            {/* Filter and Search Toolbar */}
            <Card>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                  gap: 12,
                  alignItems: 'end',
                }}
              >
                <div>
                  <label style={{ display: 'block', fontSize: 11, color: 'var(--text-muted)', marginBottom: 4 }}>
                    Search Query
                  </label>
                  <Input
                    placeholder="Search action, target ID, admin..."
                    icon={Search}
                    value={auditSearch}
                    onChange={(e) => {
                      setAuditSearch(e.target.value);
                      setAuditPage(1);
                    }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: 11, color: 'var(--text-muted)', marginBottom: 4 }}>
                    Action Type
                  </label>
                  <Select
                    value={auditActionFilter}
                    onChange={(e) => {
                      setAuditActionFilter(e.target.value);
                      setAuditPage(1);
                    }}
                    options={[
                      { value: '', label: 'All action types' },
                      { value: 'status', label: 'Status transitions' },
                      { value: 'assigned', label: 'Crew assignments' },
                      { value: 'resources', label: 'Crew dispatch / release' },
                      { value: 'team', label: 'Crew management' },
                      { value: 'vehicle', label: 'Vehicle management' },
                      ...(showAnnouncements
                        ? [
                            { value: 'announcement', label: 'Broadcast announcements' },
                            { value: 'supply', label: 'Supply adjustments' },
                            { value: 'shelter', label: 'Shelter occupancy' },
                          ]
                        : []),
                    ]}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: 11, color: 'var(--text-muted)', marginBottom: 4 }}>
                    Target Entity
                  </label>
                  <Select
                    value={auditEntityFilter}
                    onChange={(e) => {
                      setAuditEntityFilter(e.target.value);
                      setAuditPage(1);
                    }}
                    options={[
                      { value: '', label: 'All target entities' },
                      { value: 'incident', label: 'Issue' },
                      { value: 'response_team', label: 'Repair Crew' },
                      { value: 'vehicle', label: 'Fleet Vehicle' },
                      ...(showAnnouncements
                        ? [
                            { value: 'supply', label: 'Supply' },
                            { value: 'place', label: 'Place / Shelter' },
                            { value: 'announcement', label: 'Announcement' },
                          ]
                        : []),
                    ]}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: 11, color: 'var(--text-muted)', marginBottom: 4 }}>
                    From Date
                  </label>
                  <Input
                    type="date"
                    value={auditStartDate}
                    onChange={(e) => {
                      setAuditStartDate(e.target.value);
                      setAuditPage(1);
                    }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: 11, color: 'var(--text-muted)', marginBottom: 4 }}>
                    To Date
                  </label>
                  <Input
                    type="date"
                    value={auditEndDate}
                    onChange={(e) => {
                      setAuditEndDate(e.target.value);
                      setAuditPage(1);
                    }}
                  />
                </div>

                <div style={{ display: 'flex', gap: 6 }}>
                  <Button
                    variant="ghost"
                    onClick={() => {
                      setAuditSearch('');
                      setAuditActionFilter('');
                      setAuditEntityFilter('');
                      setAuditStartDate('');
                      setAuditEndDate('');
                      setAuditPage(1);
                    }}
                  >
                    Reset
                  </Button>
                </div>
              </div>
            </Card>

            {/* Audit Log Table */}
            <Card>
              {auditLoading ? (
                <Table>
                  <thead>
                    <tr>
                      <th>Time</th>
                      <th>Admin Actor</th>
                      <th>Action</th>
                      <th>Target Entity</th>
                      <th>Changes / Old → New</th>
                      <th>Inspect</th>
                    </tr>
                  </thead>
                  <tbody>
                    {Array.from({ length: 8 }).map((_, i) => (
                      <SkeletonTableRow key={i} columns={6} />
                    ))}
                  </tbody>
                </Table>
              ) : auditError ? (
                <EmptyState
                  title="Failed to load audit ledger"
                  description={auditError}
                  action={
                    <Button variant="secondary" onClick={fetchAuditLogs}>
                      Retry
                    </Button>
                  }
                />
              ) : auditLogs.length === 0 ? (
                <EmptyState
                  illustration="data"
                  title="No audit log records found"
                  description="Administrative and dispatch actions will be recorded in this append-only ledger."
                />
              ) : (
                <>
                  <Table>
                    <thead>
                      <tr>
                        <th style={{ width: 140 }}>Time</th>
                        <th style={{ width: 180 }}>Admin Actor</th>
                        <th style={{ width: 180 }}>Action</th>
                        <th style={{ width: 140 }}>Target</th>
                        <th>Old &amp; New Values</th>
                        <th style={{ width: 80, textAlign: 'center' }}>Inspect</th>
                      </tr>
                    </thead>
                    <tbody>
                      {auditLogs.map((log) => {
                        const actorName = log.actor?.full_name || log.actor?.name || 'System / Admin';
                        const actorEmail = log.actor?.email;
                        return (
                          <tr key={log.id}>
                            <td style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                              <span title={formatFullTime(log.created_at)}>
                                {formatRelativeTime(log.created_at)}
                              </span>
                            </td>

                            <td>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                                <User size={13} color="var(--accent-primary)" />
                                <div style={{ display: 'flex', flexDirection: 'column' }}>
                                  <span style={{ fontSize: 12, fontWeight: 500, color: 'var(--text-primary)' }}>
                                    {actorName}
                                  </span>
                                  {actorEmail && (
                                    <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                                      {actorEmail}
                                    </span>
                                  )}
                                </div>
                              </div>
                            </td>

                            <td>{formatActionBadge(log.action)}</td>

                            <td>
                              <span style={{ fontSize: 12, color: 'var(--text-primary)', fontWeight: 500 }}>
                                {formatTargetLabel(log.entity_type, log.entity_id)}
                              </span>
                            </td>

                            <td>{extractDiffSummary(log.details)}</td>

                            <td style={{ textAlign: 'center' }}>
                              <Button
                                variant="ghost"
                                size="sm"
                                icon={Eye}
                                onClick={() => setSelectedAuditDetail(log)}
                                title="View raw audit event details"
                                aria-label={`Inspect audit log event ${log.id}`}
                              />
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </Table>

                  {/* Pagination & Export Footer */}
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      marginTop: 16,
                      fontSize: 12,
                      color: 'var(--text-secondary)',
                      flexWrap: 'wrap',
                      gap: 12,
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                      <span>
                        Showing {auditLogs.length} of {auditTotal} audit records
                      </span>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>Page size:</span>
                        <select
                          value={auditLimit}
                          onChange={(e) => {
                            setAuditLimit(Number(e.target.value));
                            setAuditPage(1);
                          }}
                          style={{
                            background: 'var(--panel)',
                            border: '1px solid var(--border)',
                            color: 'var(--text-primary)',
                            borderRadius: 4,
                            padding: '2px 6px',
                            fontSize: 11,
                          }}
                        >
                          <option value={25}>25</option>
                          <option value={50}>50</option>
                          <option value={100}>100</option>
                        </select>
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: 8 }}>
                      <Button
                        variant="secondary"
                        size="sm"
                        icon={ChevronLeft}
                        disabled={auditPage <= 1}
                        onClick={() => setAuditPage((p) => Math.max(1, p - 1))}
                      >
                        Previous
                      </Button>
                      <span style={{ display: 'inline-flex', alignItems: 'center', padding: '0 8px' }}>
                        Page {auditPage} of {totalAuditPages}
                      </span>
                      <Button
                        variant="secondary"
                        size="sm"
                        icon={ChevronRight}
                        disabled={auditPage >= totalAuditPages}
                        onClick={() => setAuditPage((p) => p + 1)}
                      >
                        Next
                      </Button>
                    </div>
                  </div>
                </>
              )}
            </Card>
          </div>
        )}

        {/* ── Modal: Compose Announcement (Gated behind feature flag) ── */}
        {showAnnouncements && (
        <Modal
          isOpen={isComposeOpen}
          onClose={() => setIsComposeOpen(false)}
          title="Compose Emergency Broadcast Announcement"
          description="Send an official emergency advisory to citizens across Pune. Appears on the citizen home card and updates feed."
        >
          <form onSubmit={handleCreateAnnouncement} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 500, marginBottom: 4 }}>
                Advisory Title *
              </label>
              <Input
                placeholder="e.g. IMD Red Alert: Flash Floods Warning in Sinhagad Road"
                value={composeForm.title}
                onChange={(e) => setComposeForm({ ...composeForm, title: e.target.value })}
                required
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 500, marginBottom: 4 }}>
                  Severity Level *
                </label>
                <Select
                  value={composeForm.severity}
                  onChange={(e) => setComposeForm({ ...composeForm, severity: e.target.value })}
                  options={[
                    { value: 'info', label: 'ℹ️ Information (Blue)' },
                    { value: 'warning', label: '⚠️ Warning (Amber)' },
                    { value: 'critical', label: '🚨 Critical Emergency (Red)' },
                  ]}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 500, marginBottom: 4 }}>
                  Issuing Source
                </label>
                <Input
                  placeholder="e.g. Pune Smart City EOC"
                  value={composeForm.source}
                  onChange={(e) => setComposeForm({ ...composeForm, source: e.target.value })}
                />
              </div>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 500, marginBottom: 4 }}>
                Broadcast Message *
              </label>
              <Textarea
                rows={4}
                placeholder="Detailed instructions for citizens: affected areas, precaution measures, emergency helpline numbers, evacuation centers..."
                value={composeForm.message}
                onChange={(e) => setComposeForm({ ...composeForm, message: e.target.value })}
                required
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 500, marginBottom: 4 }}>
                Optional Expiry Date &amp; Time
              </label>
              <Input
                type="datetime-local"
                value={composeForm.expires_at}
                onChange={(e) => setComposeForm({ ...composeForm, expires_at: e.target.value })}
              />
              <div style={{ display: 'flex', gap: 6, marginTop: 6 }}>
                {[
                  { label: '24 Hours', hours: 24 },
                  { label: '48 Hours', hours: 48 },
                  { label: '7 Days', hours: 168 },
                ].map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => {
                      const d = new Date(Date.now() + preset.hours * 3600 * 1000);
                      setComposeForm({ ...composeForm, expires_at: d.toISOString().slice(0, 16) });
                    }}
                    style={{
                      padding: '2px 8px',
                      fontSize: 10,
                      borderRadius: 4,
                      cursor: 'pointer',
                      background: 'rgba(255, 255, 255, 0.05)',
                      border: '1px solid var(--border)',
                      color: 'var(--text-secondary)',
                    }}
                  >
                    +{preset.label}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setComposeForm({ ...composeForm, expires_at: '' })}
                  style={{
                    padding: '2px 8px',
                    fontSize: 10,
                    borderRadius: 4,
                    cursor: 'pointer',
                    background: 'transparent',
                    border: '1px dashed var(--border)',
                    color: 'var(--text-muted)',
                  }}
                >
                  Clear Expiry
                </button>
              </div>
            </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 12 }}>
                <Button variant="secondary" onClick={() => setIsComposeOpen(false)} type="button">
                  Cancel
                </Button>
                <Button variant="primary" icon={Send} type="submit" disabled={composeLoading}>
                  {composeLoading ? 'Broadcasting...' : 'Publish & Broadcast'}
                </Button>
              </div>
            </form>
          </Modal>
        )}

        {/* ── Modal: Edit Announcement ───────────────────────────────── */}
        {editingAnn && (
          <Modal
            isOpen={!!editingAnn}
            onClose={() => setEditingAnn(null)}
            title="Edit Announcement"
            description="Update announcement details, severity, or active broadcast status."
          >
            <form onSubmit={handleUpdateAnnouncement} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 500, marginBottom: 4 }}>
                  Title *
                </label>
                <Input
                  value={editingAnn.title}
                  onChange={(e) => setEditingAnn({ ...editingAnn, title: e.target.value })}
                  required
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 500, marginBottom: 4 }}>
                    Severity
                  </label>
                  <Select
                    value={editingAnn.severity}
                    onChange={(e) => setEditingAnn({ ...editingAnn, severity: e.target.value })}
                    options={[
                      { value: 'info', label: 'ℹ️ Information' },
                      { value: 'warning', label: '⚠️ Warning' },
                      { value: 'critical', label: '🚨 Critical Emergency' },
                    ]}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 500, marginBottom: 4 }}>
                    Status
                  </label>
                  <Select
                    value={editingAnn.is_active ? 'true' : 'false'}
                    onChange={(e) => setEditingAnn({ ...editingAnn, is_active: e.target.value === 'true' })}
                    options={[
                      { value: 'true', label: 'Active Broadcast' },
                      { value: 'false', label: 'Inactive / Deactivated' },
                    ]}
                  />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 500, marginBottom: 4 }}>
                  Message *
                </label>
                <Textarea
                  rows={4}
                  value={editingAnn.message}
                  onChange={(e) => setEditingAnn({ ...editingAnn, message: e.target.value })}
                  required
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 500, marginBottom: 4 }}>
                  Expiry Date &amp; Time
                </label>
                <Input
                  type="datetime-local"
                  value={editingAnn.expires_at || ''}
                  onChange={(e) => setEditingAnn({ ...editingAnn, expires_at: e.target.value })}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 12 }}>
                <Button variant="secondary" onClick={() => setEditingAnn(null)} type="button">
                  Cancel
                </Button>
                <Button variant="primary" type="submit" disabled={editLoading}>
                  {editLoading ? 'Saving...' : 'Save Changes'}
                </Button>
              </div>
            </form>
          </Modal>
        )}

        {/* ── Confirm: Delete Announcement ───────────────────────────── */}
        {deletingAnn && (
          <ConfirmDialog
            isOpen={!!deletingAnn}
            title="Delete Emergency Announcement?"
            message={`Are you sure you want to permanently delete announcement "${deletingAnn.title}"? This action cannot be undone.`}
            confirmText="Delete Announcement"
            confirmVariant="danger"
            isLoading={deleteLoading}
            onConfirm={handleDeleteAnnouncement}
            onCancel={() => setDeletingAnn(null)}
          />
        )}

        {/* ── Modal: Inspect Audit Event Details ─────────────────────── */}
        {selectedAuditDetail && (
          <Modal
            isOpen={!!selectedAuditDetail}
            onClose={() => setSelectedAuditDetail(null)}
            title={`Audit Event #${selectedAuditDetail.id}`}
            description={`${selectedAuditDetail.action} on ${formatTargetLabel(selectedAuditDetail.entity_type, selectedAuditDetail.entity_id)}`}
          >
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  gap: 8,
                  padding: 12,
                  background: 'var(--panel)',
                  borderRadius: 6,
                  border: '1px solid var(--border)',
                  fontSize: 12,
                }}
              >
                <div>
                  <span style={{ color: 'var(--text-muted)' }}>Actor:</span>{' '}
                  <strong style={{ color: 'var(--text-primary)' }}>
                    {selectedAuditDetail.actor?.full_name || selectedAuditDetail.actor?.name || 'Admin'}
                  </strong>
                </div>
                <div>
                  <span style={{ color: 'var(--text-muted)' }}>Role:</span>{' '}
                  <code>{selectedAuditDetail.actor_role || 'admin'}</code>
                </div>
                <div>
                  <span style={{ color: 'var(--text-muted)' }}>Timestamp:</span>{' '}
                  <span>{formatFullTime(selectedAuditDetail.created_at)}</span>
                </div>
                <div>
                  <span style={{ color: 'var(--text-muted)' }}>IP Address:</span>{' '}
                  <code>{selectedAuditDetail.ip_address || '127.0.0.1'}</code>
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4, color: 'var(--text-primary)' }}>
                  Event Details Payload:
                </label>
                <pre
                  style={{
                    background: 'var(--bg-surface-subdued)',
                    padding: 12,
                    borderRadius: 6,
                    border: '1px solid var(--border)',
                    fontSize: 11,
                    color: 'var(--primary)',
                    overflowX: 'auto',
                    maxHeight: 280,
                    margin: 0,
                  }}
                >
                  {JSON.stringify(selectedAuditDetail.details, null, 2)}
                </pre>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 10 }}>
                <Button variant="secondary" onClick={() => setSelectedAuditDetail(null)}>
                  Close
                </Button>
              </div>
            </div>
          </Modal>
        )}
      </div>
    </ErrorBoundary>
  );
}
