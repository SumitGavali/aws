import { MapPin } from 'lucide-react';
import { formatRelativeTime } from '../ui/Timeline';
import { SlaChip } from '../ui';
import {
  getCategoryMeta,
  getCategoryLabel,
  getSeverityLabel,
} from '../../config/domain';

const PRIORITY_BADGE_CLASSES = {
  critical: 'priority-badge-critical',
  high: 'priority-badge-high',
  medium: 'priority-badge-medium',
  low: 'priority-badge-low',
  pending: 'priority-badge-pending',
};

export default function IncidentCard({ incident, isSelected, onClick }) {
  const catMeta = getCategoryMeta(incident.category);
  const CatIcon = catMeta.iconComponent;
  const catColor = catMeta.color;
  const prioKey = (incident.priority || 'medium').toLowerCase();
  const priorityClass = PRIORITY_BADGE_CLASSES[prioKey] || 'priority-badge-medium';

  const displayCode = incident.public_code || `#CP-${incident.id}`;
  const catLabel = getCategoryLabel(incident.category, incident.category_label);
  const displayTitle = incident.isOwn
    ? (incident.title || incident.description || `${catLabel} issue`)
    : (incident.headline || `${catLabel} in ${incident.displayArea}`);
  const displayTime = formatRelativeTime(incident.created_at);

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onClick(incident);
    }
  };

  return (
    <div
      role="button"
      tabIndex={0}
      aria-pressed={isSelected}
      aria-label={`Issue ${displayCode}: ${displayTitle}, Severity ${getSeverityLabel(incident.priority)}, Location ${incident.displayArea}`}
      className={`map-incident-card-item ${isSelected ? 'is-selected' : ''}`}
      onClick={() => onClick(incident)}
      onKeyDown={handleKeyDown}
      id={`incident-card-${incident.id}`}
    >
      <div
        className="map-card-cat-tile"
        style={{
          background: `color-mix(in srgb, ${catColor} 15%, transparent)`,
          borderColor: `color-mix(in srgb, ${catColor} 30%, transparent)`,
          color: catColor,
        }}
        aria-hidden="true"
      >
        <CatIcon size={22} strokeWidth={2.2} />
      </div>

      <div className="map-card-content">
        <div className="map-card-top-row">
          <div className="map-card-code-group" style={{ flexWrap: 'wrap' }}>
            <span className="map-card-code">{displayCode}</span>
            <span className={`priority-badge-pill ${priorityClass}`}>
              {getSeverityLabel(incident.priority, incident.priority_label)}
            </span>
            <SlaChip incident={incident} size="sm" showCountdown={false} />
            {incident.isOwn && <span className="map-tag-mine">Mine</span>}
          </div>
          <span className="map-card-time">{displayTime}</span>
        </div>

        <div className="map-card-title" title={displayTitle}>
          {displayTitle}
        </div>

        <div className="map-card-loc">
          <MapPin size={13} strokeWidth={2} className="map-loc-pin" />
          <span>{incident.displayArea}</span>
        </div>
      </div>
    </div>
  );
}
