import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Users,
  Truck,
  Home,
  Package,
} from 'lucide-react';
import api from '../../api';
import Skeleton from './Skeleton';
import StatCard from './StatCard';

/**
 * GlobalStatRow — 5-Card Tinted KPI Stat Row matching the reference design:
 * 1. Active Incidents (red tint): count, trend "▲ 12% vs prev. 24h" with color and arrow (no duplicate "from last 24h")
 * 2. People Affected (amber tint): ONE value only with caption "estimated" / "from public reports" (no hardcoded numbers)
 * 3. Response Teams (green tint): total, "on ground" count
 * 4. Shelters (blue tint): total, "nearby" count ONLY if location is granted, else "total available"
 * 5. Relief Supplies (purple tint): count of supply points, plus stock-level word (Low / Adequate / Good)
 *
 * All numbers fetched live from backend GET /citizen/stats/global (zero hardcoded numbers).
 */
export default function GlobalStatRow({ userCoords = null, className = '' }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [_error, setError] = useState(null);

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

    // Auto-refresh metrics every 30s
    const timer = setInterval(fetchStats, 30000);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [userCoords?.latitude, userCoords?.longitude]);

  if (loading && !data) {
    return (
      <div className={`global-stat-row ${className}`} aria-label="Loading disaster metrics">
        {[1, 2, 3, 4, 5].map((i) => (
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

  // Trend formatting:
  // Compute (current - previous) / previous * 100.
  // If previous is 0 or missing, show "New" or "-" instead of a percentage.
  // Round to a whole number and clamp the display to a sensible range [-999, 999].
  // Show it once as "▲ 12% vs prev. 24h" or "▼ 12% vs prev. 24h" with color and arrow.
  const formatTrend = () => {
    if (data?.incidents_current != null && data?.incidents_previous != null) {
      const cur = data.incidents_current;
      const prev = data.incidents_previous;
      if (!prev || prev <= 0) {
        return {
          top: cur > 0 ? 'New' : '-',
          bottom: 'vs prev. 24h',
          color: cur > 0 ? '#F04438' : 'var(--text-muted)',
        };
      }
      const rawPct = ((cur - prev) / prev) * 100;
      const rounded = Math.round(rawPct);
      const clamped = Math.max(-999, Math.min(999, rounded));
      if (clamped > 0) {
        return { top: `▲ ${clamped}%`, bottom: 'vs prev. 24h', color: '#F04438' };
      }
      if (clamped < 0) {
        return { top: `▼ ${Math.abs(clamped)}%`, bottom: 'vs prev. 24h', color: '#22C55E' };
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
      return { top: `▲ ${clamped}%`, bottom: 'vs prev. 24h', color: '#F04438' };
    }
    if (clamped < 0) {
      return { top: `▼ ${Math.abs(clamped)}%`, bottom: 'vs prev. 24h', color: '#22C55E' };
    }
    return { top: '0%', bottom: 'vs prev. 24h', color: 'var(--text-muted)' };
  };

  const trendCaption = formatTrend();

  // Stock status word (Low / Adequate / Good)
  const stockWord = data?.stock_level_status || 'Adequate';
  const stockColor =
    stockWord === 'Good'
      ? '#22C55E'
      : stockWord === 'Low'
      ? '#F04438'
      : '#C084FC';

  // Location granted check for nearby shelters count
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
    <section className={`global-stat-row ${className}`} aria-label="Live Operations KPI Metrics">
      {/* 1. Active Incidents (Red Tint) */}
      <StatCard
        id="stat-card-active-incidents"
        variant="red"
        icon={AlertTriangle}
        value={data?.active_incidents ?? 0}
        label="Active Incidents"
        captionTop={trendCaption.top}
        captionBottom={trendCaption.bottom}
        captionTopColor={trendCaption.color}
      />

      {/* 2. People Affected (Amber Tint) */}
      <StatCard
        id="stat-card-people-affected"
        variant="amber"
        icon={Users}
        value={(data?.people_affected ?? 0).toLocaleString()}
        label="People Affected"
        captionTop="estimated"
        captionBottom="from public reports"
      />

      {/* 3. Response Teams (Green Tint) */}
      <StatCard
        id="stat-card-response-teams"
        variant="green"
        icon={Truck}
        value={(data?.total_response_teams ?? 0).toLocaleString()}
        label="Response Teams"
        captionTop={`${data?.teams_on_ground ?? 0}`}
        captionBottom="on ground"
      />

      {/* 4. Shelters (Blue Tint) */}
      <StatCard
        id="stat-card-shelters"
        variant="blue"
        icon={Home}
        value={(data?.total_shelters ?? 0).toLocaleString()}
        label="Shelters"
        captionTop={sheltersCaptionTop}
        captionBottom={sheltersCaptionBottom}
      />

      {/* 5. Relief Supplies (Purple Tint) */}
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
    </section>
  );
}
