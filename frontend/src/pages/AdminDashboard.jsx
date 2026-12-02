import { useEffect, useState, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import {
  Inbox,
  Clock,
  Zap,
  CheckCircle2,
  AlertTriangle,
  RotateCw,
  Eye,
  TrendingUp,
  Flame,
  ArrowRight,
  FileSearch,
  Users,
  MapPin,
  AlertCircle,
  ShieldCheck,
  BarChart3,
} from 'lucide-react';
import { api } from '../api';
import {
  Table,
  Badge,
  SlaChip,
  Card,
  Button,
  Skeleton,
  SkeletonTableRow,
  StatCard,
  formatRelativeTime,
  formatFullTime,
} from '../components/ui';
import {
  getCategoryMeta,
  getCategoryLabel,
  normalizeCategoryKey,
  getSeverityLabel,
} from '../config/domain';

export default function AdminDashboard() {
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [slaStats, setSlaStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const fetchOverview = useCallback(async (manual = false) => {
    if (manual) setIsRefreshing(true);
    try {
      const [overviewRes, slaRes] = await Promise.allSettled([
        api.get('/admin/overview'),
        api.get('/stats/sla'),
      ]);

      if (overviewRes.status === 'fulfilled') {
        setData(overviewRes.value);
        setError(null);
      } else {
        throw overviewRes.reason;
      }

      if (slaRes.status === 'fulfilled' && slaRes.value && typeof slaRes.value.compliance_pct === 'number') {
        setSlaStats(slaRes.value);
      } else {
        // Gracefully hide SLA StatCard if endpoint returns 404 on older backend
        setSlaStats(null);
      }

      setLastUpdated(new Date());
    } catch (err) {
      setError(err.message || 'Unable to load municipal dashboard metrics.');
    } finally {
      setLoading(false);
      if (manual) setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchOverview();
    const timer = setInterval(() => {
      fetchOverview();
    }, 30000);
    return () => clearInterval(timer);
  }, [fetchOverview]);

  const formatDateLabel = (dStr) => {
    if (!dStr) return '';
    const parts = dStr.split('-');
    if (parts.length < 3) return dStr;
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const month = months[parseInt(parts[1], 10) - 1] || parts[1];
    const day = parseInt(parts[2], 10);
    return `${month} ${day}`;
  };

  const chartData = useMemo(() => {
    if (!data?.incidents_per_day) return [];
    return data.incidents_per_day.map((item) => ({
      ...item,
      label: formatDateLabel(item.date),
    }));
  }, [data]);

  const total14DayCount = useMemo(() => {
    if (!chartData.length) return 0;
    return chartData.reduce((sum, item) => sum + (item.count || 0), 0);
  }, [chartData]);

  // Aggregate by normalized CivicPulse category so both old and new backend shapes render cleanly
  const categoryChartData = useMemo(() => {
    const raw = data?.by_category || {};
    const agg = new Map();
    Object.entries(raw).forEach(([catKey, count]) => {
      const norm = normalizeCategoryKey(catKey);
      agg.set(norm, (agg.get(norm) || 0) + (Number(count) || 0));
    });
    return Array.from(agg.entries())
      .map(([key, count]) => {
        const meta = getCategoryMeta(key);
        return {
          key,
          name: meta.label,
          icon: meta.icon,
          color: meta.color,
          count,
        };
      })
      .sort((a, b) => b.count - a.count);
  }, [data?.by_category]);

  const formattedTime = lastUpdated
    ? lastUpdated.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false })
    : '—';

  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div
          style={{
            backgroundColor: 'var(--panel)',
            border: '1px solid var(--border)',
            padding: '8px 12px',
            borderRadius: 8,
            boxShadow: 'var(--shadow-md)',
          }}
        >
          <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginBottom: 2 }}>
            {label}
          </div>
          <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--primary)' }}>
            {payload[0].value} issue{payload[0].value === 1 ? '' : 's'}
          </div>
        </div>
      );
    }
    return null;
  };

  return (
    <div>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          marginBottom: 16,
          flexWrap: 'wrap',
          gap: 12,
        }}
      >
        <div>
          <h1 className="ui-page-title">Municipal Dispatch Dashboard</h1>
          <p className="ui-page-desc">
            Real-time urban issue telemetry, SLA compliance, and ward crew dispatch overview.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              fontSize: 'var(--text-xs)',
              color: 'var(--text-muted)',
              background: 'var(--bg-surface-hover)',
              padding: '6px 12px',
              borderRadius: 'var(--radius-md)',
              border: '1px solid var(--border-subtle)',
            }}
          >
            <span
              style={{
                width: 7,
                height: 7,
                borderRadius: '50%',
                backgroundColor: error ? 'var(--color-critical)' : 'var(--color-success)',
                display: 'inline-block',
              }}
            />
            Last updated {formattedTime}
          </span>

          <Button
            variant="secondary"
            size="sm"
            icon={RotateCw}
            onClick={() => fetchOverview(true)}
            loading={isRefreshing}
            title="Refresh dashboard metrics"
          >
            Refresh
          </Button>
        </div>
      </div>

      {error && !loading && (
        <Card
          style={{
            borderLeft: '4px solid var(--color-critical)',
            marginBottom: 20,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 12,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <AlertCircle size={20} color="var(--color-critical)" />
            <div>
              <h3 style={{ fontSize: 14, fontWeight: 600, color: 'var(--color-critical)' }}>
                Telemetry Sync Error
              </h3>
              <p style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{error}</p>
            </div>
          </div>
          <Button variant="secondary" size="sm" onClick={() => fetchOverview(true)}>
            Retry Connection
          </Button>
        </Card>
      )}

      {/* KPI StatCards (+ SLA Compliance StatCard when GET /stats/sla succeeds) */}
      {loading ? (
        <div className="global-stat-row" style={{ marginBottom: 16 }}>
          {[1, 2, 3, 4, 5].map((i) => (
            <div
              key={i}
              className="stat-card-tinted"
              style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-default)', minHeight: 84 }}
            >
              <Skeleton width="48px" height="48px" borderRadius="12px" />
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4, minWidth: 0, flex: 1 }}>
                <Skeleton width="48px" height="24px" />
                <Skeleton width="90px" height="13px" />
              </div>
            </div>
          ))}
        </div>
      ) : (
        <section
          className="global-stat-row"
          style={{
            marginBottom: 16,
            gridTemplateColumns: slaStats ? 'repeat(auto-fit, minmax(190px, 1fr))' : undefined,
          }}
          aria-label="Municipal KPI Metrics"
        >
          <StatCard
            id="stat-card-total-incidents"
            variant="blue"
            icon={Inbox}
            value={(data?.total_incidents ?? 0).toLocaleString()}
            label="Total Issues"
            captionTop="All time"
            captionBottom="city records"
            onClick={() => navigate('/admin/incidents')}
            ariaLabel="Total Issues: click to view in Issues"
          />

          <StatCard
            id="stat-card-pending-reports"
            variant="amber"
            icon={Clock}
            value={(data?.pending_reports ?? 0).toLocaleString()}
            label="Awaiting Triage"
            captionTop="Queue"
            captionBottom="needs review"
            onClick={() => navigate('/admin/incidents?status=pending')}
          />

          <StatCard
            id="stat-card-active-emergencies"
            variant="purple"
            icon={Zap}
            value={(data?.active_emergencies ?? 0).toLocaleString()}
            label="Active Repairs"
            captionTop="Dispatched"
            captionBottom="crews on site"
            onClick={() => navigate('/admin/incidents?status=active')}
          />

          <StatCard
            id="stat-card-resolved-cases"
            variant="green"
            icon={CheckCircle2}
            value={(data?.resolved_cases ?? 0).toLocaleString()}
            label="Fixed"
            captionTop="Closed"
            captionBottom="verified"
            onClick={() => navigate('/admin/incidents?status=resolved')}
          />

          <StatCard
            id="stat-card-critical-alerts"
            variant="red"
            icon={AlertTriangle}
            value={(data?.critical_alerts ?? 0).toLocaleString()}
            label={getSeverityLabel('critical')}
            captionTop="Priority"
            captionBottom="high severity"
            captionTopColor="var(--color-critical)"
            onClick={() => navigate('/admin/incidents?priority=critical')}
          />

          {slaStats && (
            <StatCard
              id="stat-card-sla-compliance"
              variant={slaStats.compliance_pct >= 85 ? 'green' : slaStats.compliance_pct >= 65 ? 'amber' : 'red'}
              icon={ShieldCheck}
              value={`${Math.round(slaStats.compliance_pct)}%`}
              label="SLA Compliance"
              captionTop={slaStats.avg_resolution_hours != null ? `${slaStats.avg_resolution_hours}h avg` : 'Tracked'}
              captionBottom={`${slaStats.total_breached ?? 0} breached`}
              captionTopColor={slaStats.total_breached > 0 ? 'var(--color-critical)' : 'var(--color-success)'}
              onClick={() => navigate('/admin/incidents')}
            />
          )}
        </section>
      )}

      {/* 14-Day Issue Volume & Category Distribution Chart */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))',
          gap: 16,
          marginBottom: 20,
        }}
      >
        <Card style={{ padding: 20 }}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: 16,
              flexWrap: 'wrap',
              gap: 8,
            }}
          >
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <TrendingUp size={18} color="var(--primary)" />
                <h2 style={{ fontSize: 15, fontWeight: 600 }}>14-Day Issue Volume</h2>
              </div>
              <p style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 }}>
                Daily citizen reports submitted over the past two weeks ({total14DayCount} total)
              </p>
            </div>
            <span
              style={{
                fontSize: 11,
                color: 'var(--text-muted)',
                background: 'var(--bg-surface-subdued)',
                padding: '4px 8px',
                borderRadius: 4,
                border: '1px solid var(--border)',
              }}
            >
              14 Days Trend
            </span>
          </div>

          {loading ? (
            <Skeleton height="220px" width="100%" />
          ) : chartData.length === 0 ? (
            <div
              style={{
                height: 220,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'var(--text-muted)',
                fontSize: 13,
              }}
            >
              No trend data recorded in the last 14 days
            </div>
          ) : (
            <div style={{ width: '100%', height: 220 }}>
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                  <XAxis
                    dataKey="label"
                    stroke="var(--text-muted)"
                    fontSize={11}
                    tickLine={false}
                    axisLine={{ stroke: 'var(--border)' }}
                  />
                  <YAxis
                    stroke="var(--text-muted)"
                    fontSize={11}
                    allowDecimals={false}
                    tickLine={false}
                    axisLine={{ stroke: 'var(--border)' }}
                  />
                  <Tooltip content={<CustomTooltip />} />
                  <Area
                    type="monotone"
                    dataKey="count"
                    stroke="#0F766E"
                    strokeWidth={2.5}
                    fill="rgba(15, 118, 110, 0.14)"
                    dot={{ r: 3, fill: '#0F766E' }}
                    activeDot={{ r: 5, fill: '#D97706', stroke: '#FFFFFF', strokeWidth: 2 }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>

        {/* Category Distribution Chart (Recharts BarChart) */}
        <Card style={{ padding: 20 }}>
          <div style={{ marginBottom: 14 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <BarChart3 size={18} color="var(--amber-accent)" />
              <h2 style={{ fontSize: 15, fontWeight: 600 }}>Issues by Category</h2>
            </div>
            <p style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 }}>
              Distribution across municipal service categories
            </p>
          </div>

          {loading ? (
            <Skeleton height="220px" width="100%" />
          ) : categoryChartData.length === 0 ? (
            <div style={{ height: 220, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)', fontSize: 13 }}>
              No category metrics available
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{ width: '100%', height: 170 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={categoryChartData} margin={{ top: 6, right: 8, left: -24, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                    <XAxis
                      dataKey="name"
                      stroke="var(--text-muted)"
                      fontSize={10}
                      tickLine={false}
                      axisLine={{ stroke: 'var(--border)' }}
                      interval={0}
                      tickFormatter={(v) => (v.length > 10 ? `${v.slice(0, 9)}…` : v)}
                    />
                    <YAxis
                      stroke="var(--text-muted)"
                      fontSize={11}
                      allowDecimals={false}
                      tickLine={false}
                      axisLine={{ stroke: 'var(--border)' }}
                    />
                    <Tooltip content={<CustomTooltip />} />
                    <Bar dataKey="count" radius={[6, 6, 0, 0]} cursor="pointer" onClick={(entry) => entry?.key && navigate(`/admin/incidents?category=${entry.key}`)}>
                      {categoryChartData.map((entry) => (
                        <Cell key={entry.key} fill={entry.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {categoryChartData.map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => navigate(`/admin/incidents?category=${item.key}`)}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 5,
                      fontSize: 11,
                      padding: '3px 8px',
                      borderRadius: 999,
                      background: 'var(--bg-surface-subdued)',
                      border: '1px solid var(--border)',
                      color: 'var(--text-secondary)',
                      cursor: 'pointer',
                    }}
                  >
                    <span style={{ width: 8, height: 8, borderRadius: '50%', background: item.color }} />
                    <span>{item.name}:</span>
                    <strong style={{ color: 'var(--text-primary)' }}>{item.count}</strong>
                  </button>
                ))}
              </div>
            </div>
          )}
        </Card>
      </div>

      {/* Hazard / Critical Issues Needing Attention */}
      <div style={{ marginBottom: 20 }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 12,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Flame size={18} color="var(--color-critical)" />
            <h2 style={{ fontSize: 16, fontWeight: 600 }}>
              Hazard Issues Needing Immediate Dispatch
            </h2>
            {data?.critical_incidents?.length > 0 && (
              <span
                style={{
                  padding: '2px 8px',
                  borderRadius: 12,
                  fontSize: 11,
                  fontWeight: 600,
                  background: 'var(--tint-red-bg)',
                  color: 'var(--color-critical)',
                  border: '1px solid var(--tint-red-border)',
                }}
              >
                {data.critical_incidents.length} active
              </span>
            )}
          </div>

          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate('/admin/incidents?priority=critical')}
          >
            View all hazard ({data?.critical_alerts ?? 0}) &rarr;
          </Button>
        </div>

        {loading ? (
          <Card padding="none">
            <Table compact>
              <thead>
                <tr>
                  <th style={{ width: 80 }}>ID</th>
                  <th>Category</th>
                  <th>Location</th>
                  <th>Impacted</th>
                  <th>Status &amp; SLA</th>
                  <th>Reported</th>
                  <th style={{ width: 90, textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                <SkeletonTableRow columns={7} />
                <SkeletonTableRow columns={7} />
                <SkeletonTableRow columns={7} />
              </tbody>
            </Table>
          </Card>
        ) : !data?.critical_incidents || data.critical_incidents.length === 0 ? (
          <Card style={{ padding: 32, textAlign: 'center' }}>
            <CheckCircle2
              size={36}
              color="var(--color-success)"
              style={{ margin: '0 auto 10px' }}
            />
            <p style={{ fontWeight: 600, fontSize: 15, color: 'var(--text-primary)', marginBottom: 4 }}>
              No hazard-level issues pending
            </p>
            <p style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
              All high-severity civic hazards have been dispatched or fixed.
            </p>
          </Card>
        ) : (
          <Card padding="none">
            <Table compact hoverable>
              <thead>
                <tr>
                  <th style={{ width: 90 }}>ID</th>
                  <th>Category</th>
                  <th>Location</th>
                  <th>Impacted</th>
                  <th>Status &amp; SLA</th>
                  <th>Reported</th>
                  <th style={{ width: 90, textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {data.critical_incidents.map((incident) => {
                  const catMeta = getCategoryMeta(incident.category);
                  return (
                    <tr
                      key={incident.id}
                      onClick={() => navigate(`/admin/incidents/${incident.id}`)}
                      style={{ cursor: 'pointer' }}
                    >
                      <td style={{ fontFamily: 'var(--font-mono)', fontWeight: 600, color: 'var(--color-critical)' }}>
                        {incident.public_code || `#${incident.id}`}
                      </td>
                      <td>
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 5,
                            padding: '2px 8px',
                            borderRadius: 'var(--radius-sm)',
                            background: catMeta.bg,
                            color: catMeta.color,
                            fontSize: 'var(--text-xs)',
                            fontWeight: 600,
                          }}
                        >
                          <span>{catMeta.icon}</span>
                          <span>{getCategoryLabel(incident.category, incident.category_label)}</span>
                        </span>
                      </td>
                      <td
                        style={{
                          maxWidth: 240,
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                        title={incident.location_text || incident.address}
                      >
                        {incident.location_text || incident.address || '—'}
                      </td>
                      <td style={{ fontWeight: 500 }}>
                        {incident.people_affected != null
                          ? incident.people_affected
                          : (incident.affected_count != null ? incident.affected_count : '—')}
                      </td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                          <Badge variant="status" value={incident.status} label={incident.status_label} size="sm" />
                          <SlaChip incident={incident} size="sm" />
                        </div>
                      </td>
                      <td title={formatFullTime(incident.created_at)}>
                        {formatRelativeTime(incident.created_at)}
                      </td>
                      <td style={{ textAlign: 'right' }} onClick={(e) => e.stopPropagation()}>
                        <Button
                          variant="secondary"
                          size="sm"
                          icon={Eye}
                          onClick={() => navigate(`/admin/incidents/${incident.id}`)}
                        >
                          Manage
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </Table>
          </Card>
        )}
      </div>

      {/* Quick Access Operational Links */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
          gap: 16,
        }}
      >
        <Card
          hoverable
          onClick={() => navigate('/admin/map')}
          style={{ cursor: 'pointer' }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <div
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 'var(--radius-md)',
                  background: 'var(--accent-subdued)',
                  color: 'var(--primary)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <MapPin size={18} />
              </div>
              <div>
                <h3 style={{ fontSize: 14, fontWeight: 600 }}>City Map</h3>
                <p style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                  Issue pins, SLA breaches &amp; crew GPS
                </p>
              </div>
            </div>
            <ArrowRight size={16} color="var(--text-tertiary)" />
          </div>
        </Card>

        <Card
          hoverable
          onClick={() => navigate('/admin/resources')}
          style={{ cursor: 'pointer' }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <div
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 'var(--radius-md)',
                  background: 'var(--accent-subdued)',
                  color: 'var(--primary)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Users size={18} />
              </div>
              <div>
                <h3 style={{ fontSize: 14, fontWeight: 600 }}>Repair Crews</h3>
                <p style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                  Ward crews, skills &amp; fleet units
                </p>
              </div>
            </div>
            <ArrowRight size={16} color="var(--text-tertiary)" />
          </div>
        </Card>

        <Card
          hoverable
          onClick={() => navigate('/admin/activity')}
          style={{ cursor: 'pointer' }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <div
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 'var(--radius-md)',
                  background: 'var(--accent-subdued)',
                  color: 'var(--primary)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <FileSearch size={18} />
              </div>
              <div>
                <h3 style={{ fontSize: 14, fontWeight: 600 }}>Audit Log</h3>
                <p style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                  Immutable dispatch ledger &amp; citizen notices
                </p>
              </div>
            </div>
            <ArrowRight size={16} color="var(--text-tertiary)" />
          </div>
        </Card>
      </div>
    </div>
  );
}
