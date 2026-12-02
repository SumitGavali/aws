import { AlertTriangle, Home, HeartPulse, Package, Truck, X, ChevronUp, Flame, ShieldAlert } from 'lucide-react';
import {
  CATEGORY_LIST,
  FEATURE_FLAGS,
  SEVERITY_COLORS,
  SEVERITY_LABELS,
} from '../../config/domain';

export default function MapLegend({ isOpen, onToggle, adminMode = false }) {
  const showLegacy = FEATURE_FLAGS.ENABLE_LEGACY_DISASTER_LAYERS;

  if (!isOpen) {
    return (
      <button
        type="button"
        className="map-floating-legend-toggle"
        onClick={() => onToggle(true)}
        title="Open map legend"
        aria-label="Open map legend"
      >
        <span className="legend-toggle-icon" aria-hidden="true">🗺️</span>
        <span>Map Legend</span>
        <ChevronUp size={13} style={{ marginLeft: 4 }} />
      </button>
    );
  }

  return (
    <div
      className="map-floating-legend"
      role="region"
      aria-label="Map legend"
      tabIndex={0}
    >
      <div className="legend-header">
        <span className="legend-title">{adminMode ? 'Severity & Dispatch Legend' : 'Issue Map Legend'}</span>
        <button
          type="button"
          onClick={() => onToggle(false)}
          className="legend-close-btn"
          title="Collapse map legend"
          aria-label="Collapse map legend"
        >
          <X size={14} />
        </button>
      </div>

      <div className="legend-items-list">
        {adminMode ? (
          <>
            <div style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: 2 }}>
              Issues (By Severity)
            </div>
            {[
              { key: 'critical', Icon: Flame },
              { key: 'high', Icon: AlertTriangle },
              { key: 'medium', Icon: AlertTriangle },
              { key: 'low', Icon: AlertTriangle },
              { key: 'pending', Icon: AlertTriangle },
            ].map(({ key, Icon }) => {
              const color = SEVERITY_COLORS[key];
              return (
                <div key={key} className="legend-item-row">
                  <div
                    className="legend-icon-badge"
                    style={{ '--legend-bg': `${color}1f`, '--legend-border-color': color }}
                  >
                    <Icon size={13} strokeWidth={2.2} color={color} />
                  </div>
                  <span className="legend-item-text" style={{ color, fontWeight: key === 'critical' ? 600 : 500 }}>
                    {SEVERITY_LABELS[key]}
                  </span>
                </div>
              );
            })}

            <div className="legend-item-row" style={{ marginTop: 2 }}>
              <div
                className="legend-icon-badge"
                style={{
                  '--legend-bg': 'rgba(220, 38, 38, 0.14)',
                  '--legend-border-color': '#DC2626',
                  boxShadow: '0 0 0 2px rgba(220, 38, 38, 0.45)',
                }}
              >
                <ShieldAlert size={13} strokeWidth={2.2} color="#DC2626" />
              </div>
              <span className="legend-item-text" style={{ color: '#DC2626', fontWeight: 600 }}>
                SLA Breached (Pulsing Ring)
              </span>
            </div>
          </>
        ) : (
          <>
            <div style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: 2 }}>
              Issue Categories
            </div>
            {CATEGORY_LIST.map((cat) => {
              const Icon = cat.iconComponent;
              return (
                <div key={cat.key} className="legend-item-row">
                  <div
                    className="legend-icon-badge"
                    style={{ '--legend-bg': cat.bg, '--legend-border-color': cat.color }}
                  >
                    <Icon size={13} strokeWidth={2.2} color={cat.color} />
                  </div>
                  <span className="legend-item-text">{cat.label}</span>
                </div>
              );
            })}
          </>
        )}

        <div style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)', marginTop: 6, marginBottom: 2 }}>
          Municipal Fleet
        </div>
        <div className="legend-item-row">
          <div className="legend-icon-badge" style={{ '--legend-bg': 'var(--accent-subdued)', '--legend-border-color': 'var(--primary)' }}>
            <Truck size={13} strokeWidth={2.2} color="var(--primary)" />
          </div>
          <span className="legend-item-text">Repair Crew (Field GPS)</span>
        </div>

        {showLegacy && (
          <>
            <div className="legend-item-row">
              <div className="legend-icon-badge" style={{ '--legend-bg': 'rgba(34, 197, 94, 0.15)', '--legend-border-color': 'rgba(34, 197, 94, 0.4)' }}>
                <Home size={13} strokeWidth={2.2} color="#22C55E" />
              </div>
              <span className="legend-item-text">Shelter / Relief Camp</span>
            </div>
            <div className="legend-item-row">
              <div className="legend-icon-badge" style={{ '--legend-bg': 'rgba(0, 191, 255, 0.15)', '--legend-border-color': 'rgba(0, 191, 255, 0.4)' }}>
                <HeartPulse size={13} strokeWidth={2.2} color="#00BFFF" />
              </div>
              <span className="legend-item-text">Medical Facility</span>
            </div>
            <div className="legend-item-row">
              <div className="legend-icon-badge" style={{ '--legend-bg': 'rgba(168, 85, 247, 0.15)', '--legend-border-color': 'rgba(168, 85, 247, 0.4)' }}>
                <Package size={13} strokeWidth={2.2} color="#A855F7" />
              </div>
              <span className="legend-item-text">Relief Supplies Depot</span>
            </div>
            <div className="legend-item-row">
              <div className="legend-region-icon" aria-hidden="true" />
              <span className="legend-item-text">Affected Zone Perimeter</span>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
