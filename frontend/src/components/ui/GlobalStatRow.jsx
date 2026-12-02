import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Users,
  Truck,
  Home,
  Package,
} from 'lucide-react';
import api from '../../api';
import { FEATURE_FLAGS } from '../../config/domain';
import Skeleton from './Skeleton';
import StatCard from './StatCard';

/**
 * GlobalStatRow — Tinted KPI Stat Row fetched from GET /citizen/stats/global.
 */
export default function GlobalStatRow({ userCoords = null, className = '' }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [_error, setError] = useState(null);

  const showLegacy = FEATURE_FLAGS.ENABLE_LEGACY_DISASTER_LAYERS;

  useEffect(() => {
    let cancelled = false;

    async function fetchStats() {
      try {
        let url = '/citizen/stats/global';
        if (userCoords?.latitude && userCoords?.longitude) {
          url += `?lat=${encodeURIComponent(userCoords.latitude)}&lon=${encodeURIComponent(userCoords.longitude)}`;
        }
        const res = await api.get(url);
        if (!cancelled) {
          setData(res);
          setError(null);
        }
      } catch (err) {
        if (!cancelled) {
          console.error('Failed to load global stat cards:', err);
          setError('Unable to load live telemetry metrics');
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    fetchStats();

    const timer = setInterval(fetchStats, 30000);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [userCoords?.latitude, userCoords?.longitude]);

  if (loading && !data) {
    const skelCount = showLegacy ? 5 : 3;
    return (
      <div className={`global-stat-row ${className}`} aria-label="Loading civic metrics">
        {Array.from({ length: skelCount }).map((_, i) => (
          <div
            key={i}
            className="stat-card-tinted"
            style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-default)' }}
          >
            <Skeleton width="48px" height="48px" borderRadius="12px" />
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4, minWidth: 0, flex: 1 }}>
              <Skeleton width="48px" height="24px" />
              <Skeleton width="90px" height="13px" />
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 4 }}>
              <Skeleton width="50px" height="13px" />
              <Skeleton width="65px" height="11px" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  const formatTrend = () => {
    if (data?.incidents_current != null && data?.incidents_previous != null) {
      const cur = data.incidents_current;
      const prev = data.incidents_previous;
      if (!prev || prev <= 0) {
        return {
          top: cur > 0 ? 'New' : '-',
          bottom: 'vs prev. 24h',
          color: cur > 0 ? 'var(--color-critical)' : 'var(--text-muted)',
        };
      }
      const rawPct = ((cur - prev) / prev) * 100;
      const rounded = Math.round(rawPct);
      const clamped = Math.max(-999, Math.min(999, rounded));
      if (clamped > 0) {
        return { top: `▲ ${clamped}%`, bottom: 'vs prev. 24h', color: 'var(--color-critical)' };
      }
      if (clamped < 0) {
        return { top: `▼ ${Math.abs(clamped)}%`, bottom: 'vs prev. 24h', color: 'var(--color-success)' };
      }
      return { top: '0%', bottom: 'vs prev. 24h', color: 'var(--text-muted)' };
    }

    const trend = data?.incident_trend_pct;
    if (trend == null || isNaN(trend)) {
      return { top: '-', bottom: 'vs prev. 24h', color: 'var(--text-muted)' };
    }
    const rounded = Math.round(trend);
    const clamped = Math.max(-999, Math.min(999, rounded));
    if (clamped > 0) {
      return { top: `▲ ${clamped}%`, bottom: 'vs prev. 24h', color: 'var(--color-critical)' };
    }
    if (clamped < 0) {
      return { top: `▼ ${Math.abs(clamped)}%`, bottom: 'vs prev. 24h', color: 'var(--color-success)' };
    }
    return { top: '0%', bottom: 'vs prev. 24h', color: 'var(--text-muted)' };
  };

  const trendCaption = formatTrend();
  const stockWord = data?.stock_level_status || 'Adequate';
  const stockColor =
    stockWord === 'Good'
      ? 'var(--color-success)'
      : stockWord === 'Low'
      ? 'var(--color-critical)'
      : 'var(--color-purple)';

  const hasUserLocation = Boolean(
    userCoords?.latitude != null && userCoords?.longitude != null
  );
  const sheltersCaptionTop =
    hasUserLocation && data?.nearby_shelters_count != null
      ? `${data.nearby_shelters_count}`
      : `${data?.total_shelters ?? 0}`;
  const sheltersCaptionBottom =
    hasUserLocation && data?.nearby_shelters_count != null
      ? 'nearby'
      : 'total available';

  return (
    <section
      className={`global-stat-row ${className}`}
      style={!showLegacy ? { gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))' } : undefined}
      aria-label="Live Municipal Operations Metrics"
    >
      {/* 1. Active Issues */}
      <StatCard
        id="stat-card-active-incidents"
        variant="red"
        icon={AlertTriangle}
        value={data?.active_incidents ?? 0}
        label="Active Issues"
        captionTop={trendCaption.top}
        captionBottom={trendCaption.bottom}
        captionTopColor={trendCaption.color}
      />

      {/* 2. Residents Impacted */}
      <StatCard
        id="stat-card-people-affected"
        variant="amber"
        icon={Users}
        value={(data?.people_affected ?? 0).toLocaleString()}
        label="Residents Impacted"
        captionTop="estimated"
        captionBottom="from public reports"
      />

      {/* 3. Repair Crews */}
      <StatCard
        id="stat-card-response-teams"
        variant="green"
        icon={Truck}
        value={(data?.total_response_teams ?? 0).toLocaleString()}
        label="Repair Crews"
        captionTop={`${data?.teams_on_ground ?? 0}`}
        captionBottom="dispatched"
      />

      {/* Legacy Shelter & Supply cards gated behind feature flag */}
      {showLegacy && (
        <>
          <StatCard
            id="stat-card-shelters"
            variant="blue"
            icon={Home}
            value={(data?.total_shelters ?? 0).toLocaleString()}
            label="Shelters"
            captionTop={sheltersCaptionTop}
            captionBottom={sheltersCaptionBottom}
          />
          <StatCard
            id="stat-card-relief-supplies"
            variant="purple"
            icon={Package}
            value={(data?.total_supply_points ?? 0).toLocaleString()}
            label="Relief Supplies"
            captionTop={stockWord}
            captionBottom="stock level"
            captionTopColor={stockColor}
          />
        </>
      )}
    </section>
  );
}
