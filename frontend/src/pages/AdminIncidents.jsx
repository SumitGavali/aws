import { useEffect, useState, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Search,
  AlertTriangle,
  RotateCcw,
  Eye,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { api } from '../api';
import { useToast } from '../context/ToastContext';
import {
  Table,
  Badge,
  SlaChip,
  AutoTriagedTag,
  Card,
  Input,
  Button,
  EmptyState,
  SkeletonTableRow,
  formatRelativeTime,
  formatFullTime,
} from '../components/ui';
import IncidentDetailDrawer from '../components/admin/IncidentDetailDrawer';
import {
  CATEGORY_LIST,
  STATUS_LABELS,
  SEVERITY_LABELS,
  getCategoryMeta,
  getCategoryLabel,
} from '../config/domain';

const STATUS_CHIPS = [
  { id: '', label: 'All Statuses' },
  { id: 'pending', label: 'Awaiting Triage' },
  { id: 'active', label: 'Active' },
  ...Object.entries(STATUS_LABELS).map(([id, label]) => ({ id, label })),
];

const PRIORITY_CHIPS = [
  { id: '', label: 'All Severities' },
  ...Object.entries(SEVERITY_LABELS)
    .filter(([k]) => k !== 'pending')
    .map(([id, label]) => ({ id, label })),
];

const CATEGORY_CHIPS = [
  { id: '', label: 'All Categories' },
  ...CATEGORY_LIST.map((c) => ({ id: c.key, label: `${c.icon} ${c.label}` })),
];

export default function AdminIncidents() {
  const [searchParams, setSearchParams] = useSearchParams();
  const toast = useToast();

  const [incidents, setIncidents] = useState([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [page, setPage] = useState(Number(searchParams.get('page')) || 1);
  const [limit] = useState(20);
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [debouncedSearch, setDebouncedSearch] = useState(searchParams.get('search') || '');
  const [statusFilter, setStatusFilter] = useState(searchParams.get('status') || '');
  const [priorityFilter, setPriorityFilter] = useState(searchParams.get('priority') || '');
  const [categoryFilter, setCategoryFilter] = useState(searchParams.get('category') || '');

  const [sortBy, setSortBy] = useState(searchParams.get('sort_by') || 'created_at');
  const [sortOrder, setSortOrder] = useState(searchParams.get('sort_order') || 'desc');

  const [selectedIncidentId, setSelectedIncidentId] = useState(
    searchParams.get('selectedId') ? Number(searchParams.get('selectedId')) : null
  );
  const [drawerOpen, setDrawerOpen] = useState(Boolean(searchParams.get('selectedId')));

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 350);
    return () => clearTimeout(handler);
  }, [search]);

  useEffect(() => {
    const sp = new URLSearchParams();
    if (page > 1) sp.set('page', String(page));
    if (debouncedSearch) sp.set('search', debouncedSearch);
    if (statusFilter) sp.set('status', statusFilter);
    if (priorityFilter) sp.set('priority', priorityFilter);
    if (categoryFilter) sp.set('category', categoryFilter);
    if (sortBy !== 'created_at') sp.set('sort_by', sortBy);
    if (sortOrder !== 'desc') sp.set('sort_order', sortOrder);
    if (selectedIncidentId) sp.set('selectedId', String(selectedIncidentId));

    setSearchParams(sp, { replace: true });
  }, [page, debouncedSearch, statusFilter, priorityFilter, categoryFilter, sortBy, sortOrder, selectedIncidentId, setSearchParams]);

  const fetchIncidents = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      params.set('page', String(page));
      params.set('limit', String(limit));
      if (debouncedSearch.trim()) params.set('search', debouncedSearch.trim());
      if (statusFilter) params.set('status', statusFilter);
      if (priorityFilter) params.set('priority', priorityFilter);
      if (categoryFilter) params.set('category', categoryFilter);
      if (sortBy) params.set('sort_by', sortBy);
      if (sortOrder) params.set('sort_order', sortOrder);

      const data = await api.get(`/admin/incidents?${params.toString()}`);
      setIncidents(data.items || []);
      setTotal(data.total || 0);
      setTotalPages(data.total_pages || 1);
    } catch (err) {
      setError(err.message || 'Failed to load municipal issues.');
      toast.error(err.message || 'Error loading issues data.');
    } finally {
      setLoading(false);
    }
  }, [page, limit, debouncedSearch, statusFilter, priorityFilter, categoryFilter, sortBy, sortOrder, toast]);

  useEffect(() => {
    fetchIncidents();
  }, [fetchIncidents]);

  const handleSort = (field) => {
    if (sortBy === field) {
      setSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(field);
      setSortOrder('desc');
    }
    setPage(1);
  };

  const renderSortIcon = (field) => {
    if (sortBy !== field) {
      return <ArrowUpDown size={12} className="sort-icon-idle" />;
    }
    return sortOrder === 'asc' ? (
      <ArrowUp size={12} className="sort-icon-active" />
    ) : (
      <ArrowDown size={12} className="sort-icon-active" />
    );
  };

  const handleResetFilters = () => {
    setSearch('');
    setDebouncedSearch('');
    setStatusFilter('');
    setPriorityFilter('');
    setCategoryFilter('');
    setSortBy('created_at');
    setSortOrder('desc');
    setPage(1);
  };

  const hasActiveFilters = Boolean(
    debouncedSearch.trim() || statusFilter || priorityFilter || categoryFilter
  );

  const handleOpenDetail = (incidentId) => {
    setSelectedIncidentId(incidentId);
    setDrawerOpen(true);
  };

  const handleCloseDetail = () => {
    setDrawerOpen(false);
    setSelectedIncidentId(null);
  };

  const handleIncidentUpdated = () => {
    fetchIncidents();
  };

  return (
    <div className="admin-incidents-page">
      <div className="admin-incidents-header">
        <div>
          <h1 className="ui-page-title">Issues</h1>
          <p className="ui-page-desc">
            Triage citizen reports, assign repair crews, monitor SLA countdowns, and verify fixes.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <Button
            variant="secondary"
            size="sm"
            icon={RotateCcw}
            onClick={fetchIncidents}
            loading={loading}
          >
            Refresh
          </Button>
        </div>
      </div>

      <div className="admin-incidents-controls">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
          <div style={{ flex: 1, minWidth: 260 }}>
            <Input
              id="admin-incidents-search"
              placeholder="Search by ID, location, or description..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              leftIcon={Search}
            />
          </div>

          {hasActiveFilters && (
            <Button
              variant="ghost"
              size="sm"
              icon={RotateCcw}
              onClick={handleResetFilters}
            >
              Reset Filters
            </Button>
          )}
        </div>

        <div className="filter-chips-section">
          <span className="filter-chips-label">Status:</span>
          <div className="filter-chips-row">
            {STATUS_CHIPS.map((chip) => {
              const active = statusFilter === chip.id;
              return (
                <button
                  key={chip.id || 'all-status'}
                  type="button"
                  className={`filter-chip-pill ${active ? 'active' : ''}`}
                  onClick={() => {
                    setStatusFilter(chip.id);
                    setPage(1);
                  }}
                >
                  {chip.label}
                </button>
              );
            })}
          </div>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16 }}>
          <div className="filter-chips-section" style={{ flex: 1, minWidth: 240 }}>
            <span className="filter-chips-label">Severity:</span>
            <div className="filter-chips-row">
              {PRIORITY_CHIPS.map((chip) => {
                const active = priorityFilter === chip.id;
                return (
                  <button
                    key={chip.id || 'all-priority'}
                    type="button"
                    className={`filter-chip-pill ${active ? 'active' : ''}`}
                    onClick={() => {
                      setPriorityFilter(chip.id);
                      setPage(1);
                    }}
                  >
                    {chip.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="filter-chips-section" style={{ flex: 1, minWidth: 280 }}>
            <span className="filter-chips-label">Category:</span>
            <div className="filter-chips-row">
              {CATEGORY_CHIPS.map((chip) => {
                const active = categoryFilter === chip.id;
                return (
                  <button
                    key={chip.id || 'all-cat'}
                    type="button"
                    className={`filter-chip-pill ${active ? 'active' : ''}`}
                    onClick={() => {
                      setCategoryFilter(chip.id);
                      setPage(1);
                    }}
                  >
                    {chip.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {error ? (
        <Card style={{ padding: 32, textAlign: 'center', borderColor: 'var(--danger-border)' }}>
          <AlertTriangle size={36} color="var(--color-critical)" style={{ margin: '0 auto 12px' }} />
          <h3 style={{ fontSize: 16, fontWeight: 600, color: 'var(--color-critical)', marginBottom: 6 }}>
            Failed to Load Issues
          </h3>
          <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 16 }}>
            {error}
          </p>
          <Button variant="secondary" size="sm" icon={RotateCcw} onClick={fetchIncidents}>
            Try Again
          </Button>
        </Card>
      ) : loading ? (
        <Card padding="none">
          <Table compact>
            <thead>
              <tr>
                <th style={{ width: 90 }}>ID</th>
                <th>Category</th>
                <th>Location</th>
                <th>Impacted</th>
                <th>Severity</th>
                <th>Status</th>
                <th>SLA</th>
                <th>Triage</th>
                <th>Reported</th>
                <th style={{ width: 100, textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              <SkeletonTableRow columns={10} />
              <SkeletonTableRow columns={10} />
              <SkeletonTableRow columns={10} />
              <SkeletonTableRow columns={10} />
              <SkeletonTableRow columns={10} />
            </tbody>
          </Table>
        </Card>
      ) : incidents.length === 0 ? (
        <EmptyState
          illustration="issues"
          title={hasActiveFilters ? 'No matching issues found' : 'No civic issues reported'}
          description={
            hasActiveFilters
              ? 'Try widening your search terms or clearing your status, severity, or category filters.'
              : 'Citizen issue reports will appear here in real time.'
          }
          action={
            hasActiveFilters ? (
              <Button variant="secondary" onClick={handleResetFilters}>
                Clear All Filters
              </Button>
            ) : null
          }
        />
      ) : (
        <Card padding="none">
          <div style={{ overflowX: 'auto' }}>
            <Table compact hoverable>
              <thead>
                <tr>
                  <th
                    style={{ width: 90, cursor: 'pointer' }}
                    onClick={() => handleSort('id')}
                    title="Sort by Issue ID"
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      ID {renderSortIcon('id')}
                    </div>
                  </th>

                  <th
                    style={{ cursor: 'pointer' }}
                    onClick={() => handleSort('category')}
                    title="Sort by Category"
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      Category {renderSortIcon('category')}
                    </div>
                  </th>

                  <th>Location</th>

                  <th
                    style={{ cursor: 'pointer' }}
                    onClick={() => handleSort('people_affected')}
                    title="Sort by Residents Impacted"
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      Impacted {renderSortIcon('people_affected')}
                    </div>
                  </th>

                  <th
                    style={{ cursor: 'pointer' }}
                    onClick={() => handleSort('priority')}
                    title="Sort by Severity"
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      Severity {renderSortIcon('priority')}
                    </div>
                  </th>

                  <th
                    style={{ cursor: 'pointer' }}
                    onClick={() => handleSort('status')}
                    title="Sort by Status"
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      Status {renderSortIcon('status')}
                    </div>
                  </th>

                  <th>SLA</th>

                  <th>Triage</th>

                  <th
                    style={{ cursor: 'pointer' }}
                    onClick={() => handleSort('created_at')}
                    title="Sort by Reported Time"
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      Reported {renderSortIcon('created_at')}
                    </div>
                  </th>

                  <th style={{ width: 100, textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {incidents.map((incident) => {
                  const isSelected = selectedIncidentId === incident.id && drawerOpen;
                  const catMeta = getCategoryMeta(incident.category);
                  const hasSla = Boolean(incident?.sla_deadline || incident?.sla_status);

                  return (
                    <tr
                      key={incident.id}
                      onClick={() => handleOpenDetail(incident.id)}
                      style={{
                        cursor: 'pointer',
                        backgroundColor: isSelected ? 'var(--accent-subdued)' : undefined,
                      }}
                    >
                      <td style={{ fontFamily: 'var(--font-mono)', fontWeight: 600, color: 'var(--primary)' }}>
                        {incident.public_code || `#${incident.id}`}
                      </td>

                      <td style={{ fontWeight: 500 }}>
                        <span className="incident-cat-cell" style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                          <span>{catMeta.icon}</span>
                          <span>{getCategoryLabel(incident.category, incident.category_label)}</span>
                        </span>
                      </td>

                      <td
                        style={{
                          maxWidth: 220,
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                        title={incident.address || incident.location_text}
                      >
                        {incident.address || incident.location_text || '—'}
                      </td>

                      <td style={{ fontWeight: 500 }}>
                        {incident.people_affected != null ? (
                          <span style={{ color: incident.people_affected > 10 ? 'var(--color-critical)' : 'var(--text-primary)' }}>
                            {incident.people_affected}
                          </span>
                        ) : (
                          '—'
                        )}
                      </td>

                      <td>
                        <Badge variant="priority" value={incident.priority} label={incident.priority_label} size="sm" />
                      </td>

                      <td>
                        <Badge variant="status" value={incident.status} label={incident.status_label} size="sm" />
                      </td>

                      <td>
                        {hasSla ? (
                          <SlaChip incident={incident} size="sm" />
                        ) : (
                          <span style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>—</span>
                        )}
                      </td>

                      <td>
                        <AutoTriagedTag incident={incident} />
                      </td>

                      <td title={formatFullTime(incident.created_at)} style={{ whiteSpace: 'nowrap', fontSize: 12, color: 'var(--text-secondary)' }}>
                        {formatRelativeTime(incident.created_at)}
                      </td>

                      <td style={{ textAlign: 'right' }} onClick={(e) => e.stopPropagation()}>
                        <Button
                          variant="secondary"
                          size="sm"
                          icon={Eye}
                          onClick={() => handleOpenDetail(incident.id)}
                        >
                          Manage
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </Table>
          </div>

          <div className="admin-incidents-pagination">
            <span style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
              Showing {total > 0 ? (page - 1) * limit + 1 : 0}–{Math.min(page * limit, total)} of {total} issues
            </span>

            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <Button
                variant="ghost"
                size="sm"
                icon={ChevronLeft}
                disabled={page <= 1 || loading}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                Prev
              </Button>

              <span style={{ fontSize: 12, fontWeight: 500, padding: '0 8px', color: 'var(--text-primary)' }}>
                Page {page} of {totalPages}
              </span>

              <Button
                variant="ghost"
                size="sm"
                icon={ChevronRight}
                disabled={page >= totalPages || loading}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              >
                Next
              </Button>
            </div>
          </div>
        </Card>
      )}

      <IncidentDetailDrawer
        incidentId={selectedIncidentId}
        isOpen={drawerOpen}
        onClose={handleCloseDetail}
        onIncidentUpdated={handleIncidentUpdated}
      />
    </div>
  );
}
