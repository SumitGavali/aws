import { useNavigate } from 'react-router-dom';
import {
  X,
  MapPin,
  Clock,
  Phone,
  Mail,
  Compass,
  ArrowRight,
  ShieldAlert,
  AlertTriangle,
  UserCheck,
  Users,
  Home,
  HeartPulse,
  Package,
  Truck,
} from 'lucide-react';
import { formatRelativeTime } from '../ui/Timeline';
import { Badge, SlaChip } from '../ui';
import IncidentImage from '../ui/IncidentImage';
import NearbyResources from './NearbyResources';
import { getCategoryLabel, getCategoryMeta } from '../../config/domain';

export default function DetailPanel({
  selectedItem,
  selectedType,
  onClose,
  incidentDistanceKm,
  nearbyResources,
  user,
  onMarkResponding,
  onAssignTeam,
  actionLoading,
  adminMode = false,
}) {
  const navigate = useNavigate();

  if (!selectedItem) {
    return (
      <aside className="map-right-panel is-empty" aria-label="No item selected">
        <div className="panel-empty-state">
          <div className="panel-empty-icon-wrap" aria-hidden="true">
            <Compass size={28} strokeWidth={1.8} />
          </div>
          <h3 className="panel-empty-title">Select an Issue or Crew</h3>
          <p className="panel-empty-desc">
            Click any marker on the city map or an item from the directory to inspect live status, SLA progress, coordinates, and dispatch actions.
          </p>
        </div>
      </aside>
    );
  }

  const isAdmin = adminMode || user?.role === 'admin';
  const isIncident = selectedType === 'own' || selectedType === 'public' || (!selectedType && selectedItem.category);
  const isPlace = selectedType === 'place' || Boolean(selectedItem.capacity !== undefined && selectedItem.type);
  const isTeam = selectedType === 'team' || Boolean(selectedItem.status && !selectedItem.category && !selectedItem.capacity);

  const displayCode = selectedItem.public_code || (selectedItem.id ? `#CP-${selectedItem.id}` : 'CREW');
  const displayArea = selectedItem.address || selectedItem.location_text || selectedItem.displayArea || 'Pune Metro Area';
  const displayTime = selectedItem.created_at ? formatRelativeTime(selectedItem.created_at) : null;
  const catMeta = getCategoryMeta(selectedItem.category);
  const CatIcon = catMeta.iconComponent;

  const isOwnIncident = Boolean(
    isAdmin ||
    selectedItem?.isOwn ||
    selectedType === 'own' ||
    (user?.id && selectedItem?.reporter_id && user.id === selectedItem.reporter_id)
  );

  const lat = selectedItem.latitude ?? selectedItem.displayLat ?? selectedItem.approx_latitude;
  const lon = selectedItem.longitude ?? selectedItem.displayLon ?? selectedItem.approx_longitude;

  return (
    <aside
      className="map-right-panel drawer-open"
      aria-label={`Details for ${displayCode}`}
      role="region"
      tabIndex={0}
    >
      {isIncident ? (
        <IncidentImage
          incident={selectedItem}
          isOwn={isOwnIncident}
          height={180}
          roundedCorners="top"
          alt={`Photo for ${displayCode}`}
        >
          <button
            type="button"
            onClick={onClose}
            className="panel-close-circle-btn"
            title="Close details panel"
            aria-label="Close details panel"
          >
            <X size={15} strokeWidth={2.5} />
          </button>
        </IncidentImage>
      ) : (
        <div className="panel-resource-banner">
          <div className="panel-resource-banner-icon">
            {isPlace && selectedItem.type === 'hospital' ? (
              <HeartPulse size={24} style={{ color: '#0284C7' }} />
            ) : isPlace && selectedItem.type === 'shelter' ? (
              <Home size={24} style={{ color: '#16A34A' }} />
            ) : isPlace ? (
              <Package size={24} style={{ color: '#D97706' }} />
            ) : isTeam ? (
              <Truck size={24} style={{ color: 'var(--primary)' }} />
            ) : (
              <ShieldAlert size={24} style={{ color: '#DC2626' }} />
            )}
          </div>
          <span className="panel-resource-banner-title">
            {isTeam ? 'Municipal Repair Crew' : 'Civic Resource'}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="panel-close-circle-btn"
            title="Close details panel"
            aria-label="Close details panel"
          >
            <X size={15} strokeWidth={2.5} />
          </button>
        </div>
      )}

      <div className="panel-scroll-content">
        <div className="panel-meta-row" style={{ flexWrap: 'wrap' }}>
          <div className="panel-id-group">
            {isIncident ? (
              <CatIcon size={15} style={{ color: catMeta.color }} aria-hidden="true" />
            ) : isTeam ? (
              <Truck size={15} style={{ color: 'var(--primary)' }} />
            ) : (
              <AlertTriangle size={15} style={{ color: 'var(--color-critical)' }} />
            )}
            <span className="panel-id-text">{displayCode}</span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
            {selectedItem.priority && (
              <Badge variant="priority" value={selectedItem.priority} label={selectedItem.priority_label} size="sm" />
            )}
            {selectedItem.status && (
              <Badge variant="status" value={selectedItem.status} label={selectedItem.status_label} size="sm" />
            )}
            {isIncident && <SlaChip incident={selectedItem} size="sm" />}
          </div>
        </div>

        <h2 className="panel-item-title">
          {selectedItem.name ||
            selectedItem.title ||
            selectedItem.description ||
            selectedItem.headline ||
            getCategoryLabel(selectedItem.category, selectedItem.category_label)}
        </h2>

        {/* Repair Crew optional ward / skills */}
        {isTeam && (selectedItem.ward || (Array.isArray(selectedItem.skills) && selectedItem.skills.length > 0)) && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {selectedItem.ward && (
              <span className="ui-badge ui-badge-sm" style={{ background: 'var(--accent-subdued)', color: 'var(--primary)' }}>
                Ward: {selectedItem.ward}
              </span>
            )}
            {(selectedItem.skills || []).map((sk) => (
              <span key={sk} className="ui-badge ui-badge-sm" style={{ background: 'var(--bg-surface-subdued)', color: 'var(--text-secondary)', border: '1px solid var(--border)' }}>
                {sk.replace(/_/g, ' ')}
              </span>
            ))}
          </div>
        )}

        <div className="panel-location-row">
          <div className="panel-location-left">
            <MapPin size={14} className="panel-pin-icon" />
            <span title={displayArea}>{displayArea}</span>
          </div>
          {incidentDistanceKm != null && (
            <span className="panel-distance-tag">{incidentDistanceKm.toFixed(1)} km away</span>
          )}
        </div>

        {isAdmin && lat != null && lon != null && (
          <div style={{ fontSize: 11, fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', marginTop: -6, marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
            <span>Exact GPS:</span>
            <span style={{ color: 'var(--text-secondary)' }}>{Number(lat).toFixed(6)}, {Number(lon).toFixed(6)}</span>
          </div>
        )}
        {isAdmin && isIncident && (lat == null || lon == null) && (
          <div style={{ fontSize: 11, color: 'var(--amber-accent)', marginTop: -6, marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
            <AlertTriangle size={12} />
            <span>No coordinates provided</span>
          </div>
        )}

        {displayTime && (
          <div className="panel-time-row">
            <Clock size={13} className="panel-clock-icon" />
            <span>Reported {displayTime}</span>
          </div>
        )}

        {isAdmin && selectedItem.reporter && (
          <div style={{ marginTop: 10, padding: '10px 12px', background: 'var(--bg-surface-subdued)', border: '1px solid var(--border-default)', borderRadius: 8 }}>
            <div style={{ fontSize: 11, fontWeight: 600, textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: 4 }}>
              Reporter Contact
            </div>
            <div style={{ fontSize: 12.5, fontWeight: 600, color: 'var(--text-primary)' }}>
              {selectedItem.reporter.full_name || selectedItem.reporter.name}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4, marginTop: 4, fontSize: 11.5, color: 'var(--text-secondary)' }}>
              {selectedItem.reporter.phone && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Phone size={12} color="var(--primary)" />
                  <a href={`tel:${selectedItem.reporter.phone}`} style={{ color: 'var(--text-primary)', textDecoration: 'none' }}>
                    {selectedItem.reporter.phone}
                  </a>
                </div>
              )}
              {selectedItem.reporter.email && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Mail size={12} color="var(--primary)" />
                  <a href={`mailto:${selectedItem.reporter.email}`} style={{ color: 'var(--text-primary)', textDecoration: 'none' }}>
                    {selectedItem.reporter.email}
                  </a>
                </div>
              )}
            </div>
          </div>
        )}

        {isAdmin && selectedItem.assigned_teams && selectedItem.assigned_teams.length > 0 && (
          <div style={{ marginTop: 10, padding: '10px 12px', background: 'var(--tint-green-bg)', border: '1px solid var(--tint-green-border)', borderRadius: 8 }}>
            <div style={{ fontSize: 11, fontWeight: 600, textTransform: 'uppercase', color: 'var(--color-success)', marginBottom: 4 }}>
              Assigned Repair Crews
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {selectedItem.assigned_teams.map((tm, idx) => (
                <span key={idx} style={{ fontSize: 11.5, fontWeight: 600, color: 'var(--text-primary)', background: 'var(--bg-surface)', padding: '2px 8px', borderRadius: 4, border: '1px solid var(--border)' }}>
                  {tm}
                </span>
              ))}
            </div>
          </div>
        )}

        {isIncident && (isAdmin || selectedItem.isOwn) && (
          <button
            type="button"
            className="panel-view-full-btn"
            style={{ marginTop: 12 }}
            onClick={() => {
              if (isAdmin) {
                navigate(`/admin/incidents?selectedId=${selectedItem.id}`);
              } else {
                navigate(`/citizen/requests?id=${selectedItem.id}`);
              }
            }}
            aria-label={`View full details for issue ${displayCode}`}
          >
            <span>{isAdmin ? 'Manage in Issues' : 'Open in My Reports'}</span>
            <ArrowRight size={16} />
          </button>
        )}

        <div className="panel-horizontal-divider" />

        <div className="panel-section-wrap">
          <h3 className="panel-section-title">Quick actions</h3>
          {isAdmin && isIncident ? (
            <div className="panel-actions-grid">
              <button
                type="button"
                className="panel-admin-action-btn primary"
                onClick={() => onMarkResponding(selectedItem.id)}
                disabled={actionLoading || selectedItem.status === 'in_progress'}
                aria-label="Mark repair in progress"
              >
                <UserCheck size={14} />
                <span>{selectedItem.status === 'in_progress' ? 'Repair In Progress' : 'Mark Repair In Progress'}</span>
              </button>
              <button
                type="button"
                className="panel-admin-action-btn secondary"
                onClick={() => onAssignTeam(selectedItem.id)}
                disabled={actionLoading}
                aria-label="Assign repair crew"
              >
                <Users size={14} />
                <span>Assign Repair Crew</span>
              </button>
            </div>
          ) : (
            <div className="panel-actions-grid">
              {lat != null && lon != null && (
                <a
                  href={`https://www.google.com/maps/dir/?api=1&destination=${lat},${lon}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="panel-action-btn"
                  aria-label="Open maps for directions"
                >
                  <Compass size={15} />
                  <span>Get directions</span>
                </a>
              )}
              <a
                href="tel:18001030222"
                className="panel-action-btn"
                aria-label="Call Municipal Civic Care 1800-103-0222"
              >
                <Phone size={15} />
                <span>Call Civic Helpline</span>
              </a>
            </div>
          )}
        </div>

        <div className="panel-horizontal-divider" />

        <div className="panel-section-wrap">
          <h3 className="panel-section-title">Nearby repair crews (within 5 km)</h3>
          <NearbyResources resources={nearbyResources} />
        </div>
      </div>
    </aside>
  );
}
