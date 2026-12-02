import { HeartPulse, Home, Package, Truck, Compass } from 'lucide-react';
import { FEATURE_FLAGS } from '../../config/domain';

export default function NearbyResources({ resources = [], className = '' }) {
  const filtered = FEATURE_FLAGS.ENABLE_LEGACY_DISASTER_LAYERS
    ? resources
    : (resources || []).filter((r) => r.type === 'team' || r.type === 'response_team' || r.kind === 'team');

  if (!filtered || filtered.length === 0) {
    return (
      <div className="nearby-resources-empty">
        <Compass size={18} className="nearby-empty-icon" />
        <p>No active repair crews within 5 km.</p>
      </div>
    );
  }

  return (
    <div className={`nearby-resources-list ${className}`} role="list" aria-label="Nearby repair crews">
      {filtered.map((res) => {
        const isHospital = res.type === 'hospital';
        const isShelter = res.type === 'shelter';
        const isTeam = res.type === 'team' || res.type === 'response_team';

        const ResIcon = isHospital ? HeartPulse : isShelter ? Home : isTeam ? Truck : Package;
        const tileColor = isHospital ? '#0284C7' : isShelter ? '#16A34A' : isTeam ? 'var(--primary)' : '#D97706';

        let availStatus = 'available';
        let availText = 'Available';

        if (res.available === false || res.status === 'busy') {
          availStatus = 'full';
          availText = 'Dispatched';
        } else if (res.capacity && res.capacity < 15) {
          availStatus = 'limited';
          availText = 'Limited';
        }

        const distLabel = res.distance_km != null ? `${res.distance_km.toFixed(1)} km away` : 'Nearby';

        return (
          <div
            key={res.id || `${res.type}-${res.name}`}
            className="panel-resource-row"
            role="listitem"
            tabIndex={0}
            aria-label={`${res.name}, ${distLabel}, Status: ${availText}`}
          >
            <div
              className="panel-resource-tile"
              style={{
                background: `color-mix(in srgb, ${tileColor} 14%, transparent)`,
                borderColor: `color-mix(in srgb, ${tileColor} 32%, transparent)`,
                color: tileColor,
              }}
              aria-hidden="true"
            >
              <ResIcon size={18} strokeWidth={2.2} />
            </div>

            <div className="panel-resource-info">
              <div className="panel-resource-name" title={res.name}>
                {res.name}
              </div>
              <div className="panel-resource-dist">
                {distLabel}
                {res.ward ? ` · ${res.ward}` : ''}
              </div>
            </div>

            <span className={`availability-pill availability-pill-${availStatus}`}>
              <span className="availability-pill-dot" aria-hidden="true" />
              {availText}
            </span>
          </div>
        );
      })}
    </div>
  );
}
