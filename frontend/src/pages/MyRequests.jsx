import { useEffect, useState, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Search,
  Filter,
  MapPin,
  Clock,
  Plus,
  AlertTriangle,
  RotateCcw,
  X,
  Send,
  Ban,
  ExternalLink,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
  Image as ImageIcon,
  Users,
  CheckCircle2,
} from 'lucide-react';
import { api } from '../api';
import { useToast } from '../context/ToastContext';
import {
  Table,
  Badge,
  SlaChip,
  Card,
  Button,
  Input,
  Select,
  Textarea,
  Modal,
  EmptyState,
  SkeletonTableRow,
  Timeline,
  IncidentImage,
  formatRelativeTime,
  formatFullTime,
} from '../components/ui';
import {
  CATEGORY_LIST,
  STATUS_LABELS,
  STATUS_TIMELINE_ORDER,
  getCategoryMeta,
  getCategoryLabel,
  getStatusLabel,
} from '../config/domain';

export const POLL_INTERVAL_MS = 30000;

const CATEGORIES = [
  { value: '', label: 'All Categories' },
  ...CATEGORY_LIST.map((c) => ({ value: c.key, label: c.label })),
];

const STATUSES = [
  { value: '', label: 'All Statuses' },
  ...Object.entries(STATUS_LABELS).map(([value, label]) => ({ value, label })),
];

function StatusProgressBar({ status }) {
  const s = (status || 'reported').toLowerCase();
  if (s === 'cancelled') {
    return (
      <div style={{ fontSize: 12, color: 'var(--text-muted)', padding: '8px 12px', background: 'var(--bg-surface-subdued)', borderRadius: 8 }}>
        This report was cancelled.
      </div>
    );
  }
  const activeIdx = Math.max(0, STATUS_TIMELINE_ORDER.indexOf(s));
  return (
    <div style={{ display: 'grid', gridTemplateColumns: `repeat(${STATUS_TIMELINE_ORDER.length}, 1fr)`, gap: 8 }}>
      {STATUS_TIMELINE_ORDER.map((step, idx) => {
        const done = idx <= activeIdx;
        const current = idx === activeIdx;
        return (
          <div key={step} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <div
              style={{
                height: 6,
                borderRadius: 999,
                background: done ? 'var(--primary)' : 'var(--border)',
                opacity: done ? (current ? 1 : 0.7) : 0.5,
              }}
            />
            <span
              style={{
                fontSize: 11,
                fontWeight: current ? 700 : 500,
                color: current ? 'var(--primary)' : done ? 'var(--text-primary)' : 'var(--text-muted)',
                display: 'flex',
                alignItems: 'center',
                gap: 4,
              }}
            >
              {done && <CheckCircle2 size={11} aria-hidden="true" />}
              <span>{getStatusLabel(step)}</span>
            </span>
          </div>
        );
      })}
    </div>
  );
}

export default function MyRequests() {
  const navigate = useNavigate();
  const toast = useToast();
  const [searchParams] = useSearchParams();

  const [page, setPage] = useState(1);
  const [limit] = useState(10);
  const [statusFilter, setStatusFilter] = useState(() => searchParams.get('status') || '');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  const [incidents, setIncidents] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [isRefreshing, setIsRefreshing] = useState(false);

  const [selectedId, setSelectedId] = useState(() => {
    const pId = searchParams.get('id');
    return pId ? Number(pId) : null;
  });

  useEffect(() => {
    const s = searchParams.get('status');
    if (s !== null) {
      setStatusFilter(s);
      setPage(1);
    }
    const pId = searchParams.get('id');
    if (pId) {
      setSelectedId(Number(pId));
    }
  }, [searchParams]);

  const [detail, setDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const [noteText, setNoteText] = useState('');
  const [noteSubmitting, setNoteSubmitting] = useState(false);
  const [cancelModalOpen, setCancelModalOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [cancelSubmitting, setCancelSubmitting] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearchQuery(searchInput.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const fetchIncidents = useCallback(
    async (silent = false) => {
      if (!silent) setLoading(true);
      else setIsRefreshing(true);
      setError('');

      try {
        const params = new URLSearchParams();
        params.set('page', page);
        params.set('limit', limit);
        if (statusFilter) params.set('status', statusFilter);
        if (categoryFilter) params.set('category', categoryFilter);
        if (searchQuery) params.set('search', searchQuery);

        const res = await api.get(`/incidents/mine?${params.toString()}`);

        if (Array.isArray(res)) {
          setIncidents(res);
          setTotalCount(res.length);
          setTotalPages(Math.ceil(res.length / limit) || 1);
        } else if (res && typeof res === 'object') {
          setIncidents(res.items || []);
          setTotalCount(res.total || 0);
          setTotalPages(res.pages || Math.ceil((res.total || 0) / limit) || 1);
        }
      } catch (err) {
        if (!silent) {
          setError(err.message || 'Unable to load your submitted issue reports.');
        }
      } finally {
        setLoading(false);
        setIsRefreshing(false);
      }
    },
    [page, limit, statusFilter, categoryFilter, searchQuery]
  );

  const fetchDetail = useCallback(
    async (id, silent = false) => {
      if (!id) return;
      if (!silent) setDetailLoading(true);

      try {
        const data = await api.get(`/incidents/${id}`);
        setDetail(data);
      } catch (err) {
        if (!silent) {
          toast.error(err.message || 'Failed to load issue details.');
          setSelectedId(null);
        }
      } finally {
        if (!silent) setDetailLoading(false);
      }
    },
    [toast]
  );

  useEffect(() => {
    fetchIncidents(false);
  }, [fetchIncidents]);

  useEffect(() => {
    if (selectedId) {
      fetchDetail(selectedId, false);
    } else {
      setDetail(null);
      setNoteText('');
    }
  }, [selectedId, fetchDetail]);

  useEffect(() => {
    const interval = setInterval(() => {
      fetchIncidents(true);
      if (selectedId) {
        fetchDetail(selectedId, true);
      }
    }, POLL_INTERVAL_MS);

    return () => clearInterval(interval);
  }, [fetchIncidents, selectedId, fetchDetail]);

  const handleAddNote = async (e) => {
    e.preventDefault();
    if (!noteText.trim() || !selectedId) return;

    setNoteSubmitting(true);
    try {
      await api.post(`/incidents/${selectedId}/note`, { note: noteText.trim() });
      toast.success('Update note added to your report');
      setNoteText('');
      await fetchDetail(selectedId, true);
      fetchIncidents(true);
    } catch (err) {
      toast.error(err.message || 'Failed to submit note.');
    } finally {
      setNoteSubmitting(false);
    }
  };

  const handleCancelIncident = async () => {
    if (!selectedId) return;

    setCancelSubmitting(true);
    try {
      await api.post(`/incidents/${selectedId}/cancel`, {
        reason: cancelReason.trim() || undefined,
      });
      toast.success('Issue report has been cancelled.');
      setCancelModalOpen(false);
      setCancelReason('');
      await fetchDetail(selectedId, true);
      fetchIncidents(true);
    } catch (err) {
      toast.error(err.message || 'Failed to cancel report.');
    } finally {
      setCancelSubmitting(false);
    }
  };

  const hasActiveFilters = Boolean(statusFilter || categoryFilter || searchQuery);

  const resetFilters = () => {
    setStatusFilter('');
    setCategoryFilter('');
    setSearchInput('');
    setSearchQuery('');
    setPage(1);
  };

  return (
    <div style={{ maxWidth: 1200, margin: '0 auto', paddingBottom: 48 }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          marginBottom: 24,
          flexWrap: 'wrap',
          gap: 16,
        }}
      >
        <div>
          <h1 className="ui-page-title" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            My Reports
            {isRefreshing && (
              <span
                className="ui-spinner"
                style={{ width: 14, height: 14, opacity: 0.7 }}
                title="Checking for updates..."
              />
            )}
          </h1>
          <p className="ui-page-desc">
            Follow status timelines, repair crew assignments, and SLA targets for your reported civic issues.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <Button
            variant="secondary"
            size="md"
            icon={RotateCcw}
            onClick={() => fetchIncidents(false)}
            title="Refresh reports"
          >
            Refresh
          </Button>
          <Button
            variant="primary"
            size="md"
            icon={Plus}
            onClick={() => navigate('/citizen/report')}
          >
            Report an Issue
          </Button>
        </div>
      </div>

      <Card style={{ marginBottom: 20 }}>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
            gap: 12,
            alignItems: 'center',
          }}
        >
          <div style={{ position: 'relative' }}>
            <Input
              id="search-incident-id"
              placeholder="Search by ID (e.g. 42 or CP-1024)..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              style={{ paddingLeft: 34 }}
            />
            <Search
              size={15}
              style={{
                position: 'absolute',
                left: 10,
                top: '50%',
                transform: 'translateY(-50%)',
                color: 'var(--text-tertiary)',
                pointerEvents: 'none',
              }}
            />
            {searchInput && (
              <button
                type="button"
                onClick={() => setSearchInput('')}
                style={{
                  position: 'absolute',
                  right: 10,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  color: 'var(--text-tertiary)',
                  padding: 2,
                }}
                aria-label="Clear search"
              >
                <X size={14} />
              </button>
            )}
          </div>

          <Select
            id="filter-status"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            options={STATUSES}
          />

          <Select
            id="filter-category"
            value={categoryFilter}
            onChange={(e) => {
              setCategoryFilter(e.target.value);
              setPage(1);
            }}
            options={CATEGORIES}
          />

          {hasActiveFilters && (
            <Button
              variant="ghost"
              size="sm"
              icon={X}
              onClick={resetFilters}
              style={{ justifySelf: 'start', color: 'var(--text-secondary)' }}
            >
              Reset filters
            </Button>
          )}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 14, paddingTop: 12, borderTop: '1px solid var(--border-default)', flexWrap: 'wrap' }}>
          <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-tertiary)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
            Quick Status:
          </span>
          {STATUSES.map(({ value, label }) => {
            const isSel = statusFilter === value;
            return (
              <button
                key={value || 'all'}
                type="button"
                onClick={() => {
                  setStatusFilter(value);
                  setPage(1);
                }}
                style={{
                  padding: '3px 10px',
                  borderRadius: 'var(--radius-full)',
                  fontSize: 11,
                  fontWeight: 500,
                  cursor: 'pointer',
                  border: isSel ? '1px solid var(--accent)' : '1px solid var(--border-default)',
                  background: isSel ? 'var(--accent-subdued)' : 'transparent',
                  color: isSel ? 'var(--accent)' : 'var(--text-secondary)',
                  transition: 'all var(--transition-fast)',
                }}
              >
                {label}
              </button>
            );
          })}
        </div>
      </Card>

      {error && (
        <Card style={{ marginBottom: 20, borderColor: 'var(--danger-border)', background: 'var(--danger-bg)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <AlertTriangle size={20} style={{ color: 'var(--danger-text)', flexShrink: 0 }} />
              <div>
                <div style={{ fontWeight: 600, color: 'var(--danger-text)', fontSize: 14 }}>
                  Unable to fetch reports
                </div>
                <div style={{ fontSize: 13, color: 'var(--danger-text)', opacity: 0.9 }}>{error}</div>
              </div>
            </div>
            <Button variant="secondary" size="sm" onClick={() => fetchIncidents(false)}>
              Retry
            </Button>
          </div>
        </Card>
      )}

      {loading ? (
        <Card padding="none">
          <Table>
            <thead>
              <tr>
                <th style={{ width: 110 }}>Report ID</th>
                <th style={{ width: 160 }}>Category</th>
                <th>Location</th>
                <th style={{ width: 130 }}>Severity</th>
                <th style={{ width: 160 }}>Status</th>
                <th style={{ width: 130 }}>Reported</th>
                <th style={{ width: 40 }}></th>
              </tr>
            </thead>
            <tbody>
              <SkeletonTableRow columns={7} />
              <SkeletonTableRow columns={7} />
              <SkeletonTableRow columns={7} />
              <SkeletonTableRow columns={7} />
              <SkeletonTableRow columns={7} />
            </tbody>
          </Table>
        </Card>
      ) : incidents.length === 0 ? (
        hasActiveFilters ? (
          <EmptyState
            illustration="data"
            icon={Filter}
            title="No matching issue reports"
            description="No reports match your selected status, category, or search filters. Try adjusting your search criteria."
            actionLabel="Clear all filters"
            onAction={resetFilters}
          />
        ) : (
          <EmptyState
            illustration="issues"
            title="You haven't reported an issue yet"
            description="When you report a pothole, streetlight outage, or water leak, you can track its repair timeline here."
            actionLabel="Report an Issue"
            onAction={() => navigate('/citizen/report')}
          />
        )
      ) : (
        <Card padding="none">
          <Table stickyHeader>
            <thead>
              <tr>
                <th style={{ width: 110 }}>Report ID</th>
                <th style={{ width: 170 }}>Category</th>
                <th>Location</th>
                <th style={{ width: 130 }}>Severity</th>
                <th style={{ width: 180 }}>Status &amp; SLA</th>
                <th style={{ width: 130 }}>Reported</th>
                <th style={{ width: 40 }} aria-label="Action"></th>
              </tr>
            </thead>
            <tbody>
              {incidents.map((inc) => {
                const isSelected = selectedId === inc.id;
                const catMeta = getCategoryMeta(inc.category);
                const CatIcon = catMeta.iconComponent;

                return (
                  <tr
                    key={inc.id}
                    className="clickable-row"
                    onClick={() => setSelectedId(isSelected ? null : inc.id)}
                    style={{
                      backgroundColor: isSelected ? 'var(--bg-surface-subdued)' : undefined,
                      cursor: 'pointer',
                    }}
                  >
                    <td>
                      <div style={{ display: 'flex', flexDirection: 'column' }}>
                        <span style={{ fontWeight: 600, color: 'var(--accent)', fontFamily: 'var(--font-mono)' }}>
                          {inc.public_code || `#${inc.id}`}
                        </span>
                        {inc.public_code && (
                          <span style={{ fontSize: 11, color: 'var(--text-tertiary)' }}>
                            ID #{inc.id}
                          </span>
                        )}
                      </div>
                    </td>

                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <CatIcon size={14} style={{ color: catMeta.color }} />
                        <span style={{ fontSize: 13, fontWeight: 500 }}>
                          {getCategoryLabel(inc.category, inc.category_label)}
                        </span>
                      </div>
                    </td>

                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                        <MapPin size={13} style={{ color: 'var(--text-tertiary)', flexShrink: 0 }} />
                        <span
                          style={{
                            maxWidth: 260,
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                            fontSize: 13,
                          }}
                          title={inc.location_text || inc.address}
                        >
                          {inc.location_text || inc.address || 'Location provided'}
                        </span>
                      </div>
                    </td>

                    <td>
                      <Badge variant="priority" value={inc.priority} label={inc.priority_label} size="sm" />
                    </td>

                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                        <Badge variant="status" value={inc.status} label={inc.status_label} size="sm" />
                        <SlaChip incident={inc} size="sm" />
                      </div>
                    </td>

                    <td>
                      <span
                        title={formatFullTime(inc.created_at)}
                        style={{ color: 'var(--text-secondary)', fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 4 }}
                      >
                        <Clock size={12} style={{ color: 'var(--text-tertiary)' }} />
                        {formatRelativeTime(inc.created_at)}
                      </span>
                    </td>

                    <td style={{ textAlign: 'right' }}>
                      <ChevronRight
                        size={15}
                        style={{
                          transform: isSelected ? 'rotate(90deg)' : 'none',
                          transition: 'transform var(--transition-fast)',
                          color: 'var(--text-tertiary)',
                        }}
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </Table>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '12px 16px',
              borderTop: '1px solid var(--border-default)',
              fontSize: 13,
              color: 'var(--text-secondary)',
              flexWrap: 'wrap',
              gap: 12,
            }}
          >
            <div>
              Showing {totalCount > 0 ? (page - 1) * limit + 1 : 0}–
              {Math.min(page * limit, totalCount)} of {totalCount} reports
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Button
                variant="secondary"
                size="sm"
                icon={ChevronLeft}
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                Previous
              </Button>
              <span style={{ fontWeight: 500, padding: '0 6px' }}>
                Page {page} of {totalPages}
              </span>
              <Button
                variant="secondary"
                size="sm"
                icon={ChevronRight}
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              >
                Next
              </Button>
            </div>
          </div>
        </Card>
      )}

      {selectedId && (
        <div style={{ marginTop: 24 }}>
          <Card
            title={
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                <span style={{ fontSize: 16, fontWeight: 700 }}>
                  Report {detail?.public_code || `#${selectedId}`}
                </span>
                {detail && <Badge variant="status" value={detail.status} label={detail.status_label} />}
                {detail && <SlaChip incident={detail} size="sm" />}
                {detail && (
                  <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                    Tracking: <code>{detail.tracking_code}</code>
                  </span>
                )}
              </div>
            }
            action={
              <Button variant="ghost" size="sm" icon={X} onClick={() => setSelectedId(null)}>
                Close
              </Button>
            }
          >
            {detailLoading || !detail ? (
              <div style={{ padding: '24px 0', display: 'flex', alignItems: 'center', gap: 10, color: 'var(--text-secondary)' }}>
                <span className="ui-spinner" style={{ width: 16, height: 16 }} />
                Loading report details...
              </div>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: 24 }}>
                <div>
                  <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-secondary)', textTransform: 'uppercase', marginBottom: 8 }}>
                    Repair Progress Timeline
                  </div>
                  <StatusProgressBar status={detail.status} />
                </div>

                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                    gap: 16,
                    padding: 16,
                    backgroundColor: 'var(--bg-surface-subdued)',
                    borderRadius: 'var(--radius-md)',
                    border: '1px solid var(--border-default)',
                  }}
                >
                  <div>
                    <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-secondary)', textTransform: 'uppercase', marginBottom: 4 }}>
                      Triage Severity
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                      <Badge variant="priority" value={detail.priority} label={detail.priority_label} size="md" />
                      {detail.triage_score != null && (
                        <span style={{ fontSize: 11, color: 'var(--text-secondary)' }}>
                          Score: {detail.triage_score}
                        </span>
                      )}
                    </div>
                  </div>

                  <div>
                    <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-secondary)', textTransform: 'uppercase', marginBottom: 4 }}>
                      Issue Category
                    </div>
                    <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-primary)' }}>
                      {getCategoryMeta(detail.category).icon} {getCategoryLabel(detail.category, detail.category_label)}
                    </div>
                    <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                      {detail.people_affected} resident(s) impacted
                    </span>
                  </div>

                  <div>
                    <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-secondary)', textTransform: 'uppercase', marginBottom: 4 }}>
                      Location &amp; Coordinates
                    </div>
                    <div style={{ fontSize: 13, color: 'var(--text-primary)', fontWeight: 500 }}>
                      {detail.location_text || detail.address}
                    </div>
                    {detail.latitude != null && detail.longitude != null && (
                      <a
                        href={`https://www.google.com/maps?q=${detail.latitude},${detail.longitude}`}
                        target="_blank"
                        rel="noreferrer"
                        style={{ fontSize: 11, color: 'var(--accent)', display: 'inline-flex', alignItems: 'center', gap: 3, marginTop: 2 }}
                      >
                        {detail.latitude.toFixed(4)}, {detail.longitude.toFixed(4)} <ExternalLink size={10} />
                      </a>
                    )}
                  </div>

                  <div>
                    <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-secondary)', textTransform: 'uppercase', marginBottom: 4 }}>
                      Reported At
                    </div>
                    <div style={{ fontSize: 13, color: 'var(--text-primary)' }}>
                      {formatFullTime(detail.created_at)}
                    </div>
                    <span style={{ fontSize: 11, color: 'var(--text-secondary)' }}>
                      ({formatRelativeTime(detail.created_at)})
                    </span>
                  </div>
                </div>

                <div>
                  <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)', textTransform: 'uppercase', marginBottom: 6 }}>
                    Issue Description
                  </div>
                  <div
                    style={{
                      padding: 14,
                      backgroundColor: 'var(--bg-surface)',
                      borderRadius: 'var(--radius-md)',
                      border: '1px solid var(--border-default)',
                      fontSize: 14,
                      lineHeight: 1.6,
                      color: 'var(--text-primary)',
                      whiteSpace: 'pre-wrap',
                    }}
                  >
                    {detail.description}
                  </div>
                </div>

                <div>
                  <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)', textTransform: 'uppercase', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
                    <ImageIcon size={14} /> Attached Photo
                  </div>
                  <IncidentImage
                    incident={detail}
                    isOwn={true}
                    height={180}
                    roundedCorners="all"
                    alt={`Attached photo for ${detail.public_code || detail.id}`}
                  />
                </div>

                <div>
                  <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)', textTransform: 'uppercase', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Users size={14} /> Assigned Repair Crew
                  </div>
                  {detail.assignments && detail.assignments.length > 0 ? (
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 10 }}>
                      {detail.assignments.map((a) => (
                        <div
                          key={a.id}
                          style={{
                            padding: '10px 14px',
                            borderRadius: 'var(--radius-md)',
                            backgroundColor: 'var(--bg-surface-subdued)',
                            border: '1px solid var(--border-default)',
                            display: 'flex',
                            alignItems: 'center',
                            gap: 10,
                          }}
                        >
                          <ShieldCheck size={18} style={{ color: 'var(--accent)' }} />
                          <div>
                            <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>
                              {a.team_name || detail.assigned_team_name || `Crew #${a.team_id}`}
                            </div>
                            <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>
                              Dispatched {formatRelativeTime(a.assigned_at)}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div
                      style={{
                        padding: '12px 16px',
                        borderRadius: 'var(--radius-md)',
                        backgroundColor: 'var(--bg-surface-subdued)',
                        border: '1px dashed var(--border-default)',
                        fontSize: 13,
                        color: 'var(--text-secondary)',
                      }}
                    >
                      No repair crew assigned yet. Your report is in the municipal triage queue.
                    </div>
                  )}
                </div>

                <div>
                  <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)', textTransform: 'uppercase', marginBottom: 12 }}>
                    Status Transition Timeline
                  </div>
                  <Timeline items={detail.status_history || []} />
                </div>

                <div
                  style={{
                    padding: 18,
                    borderRadius: 'var(--radius-md)',
                    border: '1px solid var(--border-default)',
                    backgroundColor: 'var(--bg-surface-subdued)',
                  }}
                >
                  <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 8, color: 'var(--text-primary)' }}>
                    Report Actions
                  </div>

                  {detail.status === 'reported' ? (
                    <div>
                      <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 14 }}>
                        Your report is currently in <strong>{getStatusLabel(detail.status)}</strong> status. You can add
                        clarifying details or withdraw the report if the issue has already been resolved.
                      </p>

                      <form onSubmit={handleAddNote} style={{ marginBottom: 16 }}>
                        <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                          <Textarea
                            id="citizen-note-input"
                            placeholder="Add an update (e.g. pole number, landmark detail, gate access)..."
                            rows={2}
                            value={noteText}
                            onChange={(e) => setNoteText(e.target.value)}
                            style={{ flex: 1 }}
                            disabled={noteSubmitting}
                          />
                          <Button
                            type="submit"
                            variant="primary"
                            size="md"
                            icon={Send}
                            disabled={!noteText.trim() || noteSubmitting}
                          >
                            {noteSubmitting ? 'Posting…' : 'Add note'}
                          </Button>
                        </div>
                      </form>

                      <div style={{ borderTop: '1px solid var(--border-default)', paddingTop: 14, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                        <div>
                          <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>
                            Withdraw report
                          </div>
                          <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                            Cancel this report if submitted by mistake or already cleared.
                          </div>
                        </div>
                        <Button
                          type="button"
                          variant="danger"
                          size="sm"
                          icon={Ban}
                          onClick={() => setCancelModalOpen(true)}
                        >
                          Cancel report
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div style={{ fontSize: 13, color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: 8 }}>
                      <ShieldCheck size={16} style={{ color: 'var(--accent)', flexShrink: 0 }} />
                      <span>
                        This report has progressed to <strong>{getStatusLabel(detail.status, detail.status_label)}</strong>.
                        Self-cancellation is locked once municipal dispatch begins.
                      </span>
                    </div>
                  )}
                </div>
              </div>
            )}
          </Card>
        </div>
      )}

      <Modal
        isOpen={cancelModalOpen}
        onClose={() => {
          if (!cancelSubmitting) setCancelModalOpen(false);
        }}
        title="Cancel Issue Report"
        description="Are you sure you want to cancel this report? Municipal dispatch will remove it from the active queue."
        footer={
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <Button
              variant="secondary"
              size="md"
              disabled={cancelSubmitting}
              onClick={() => setCancelModalOpen(false)}
            >
              Keep report active
            </Button>
            <Button
              variant="danger"
              size="md"
              disabled={cancelSubmitting}
              onClick={handleCancelIncident}
            >
              {cancelSubmitting ? 'Cancelling…' : 'Confirm cancellation'}
            </Button>
          </div>
        }
      >
        <div style={{ marginTop: 8 }}>
          <label htmlFor="cancel-reason" className="ui-label">
            Reason for cancellation <span style={{ color: 'var(--text-tertiary)', fontWeight: 400 }}>(optional)</span>
          </label>
          <Textarea
            id="cancel-reason"
            placeholder="e.g. Streetlight turned back on, duplicate submission..."
            value={cancelReason}
            onChange={(e) => setCancelReason(e.target.value)}
            rows={3}
            disabled={cancelSubmitting}
          />
        </div>
      </Modal>
    </div>
  );
}
