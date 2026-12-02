import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { X, MapPin, Users, ArrowRight } from 'lucide-react';
import IncidentImage from '../ui/IncidentImage';
import { Badge, SlaChip } from '../ui';
import { getCategoryLabel, getCategoryMeta } from '../../config/domain';

export default function IncidentDetailModal({ incident, onClose }) {
  const navigate = useNavigate();

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  if (!incident) return null;

  const publicCode = incident.public_code ? `#${incident.public_code}` : `#CP-${incident.id}`;
  const locationText = incident.address || incident.location_text || 'Pune area';
  const catMeta = getCategoryMeta(incident.category);

  return (
    <div
      className="citizen-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-incident-title"
      onClick={onClose}
    >
      <div
        className="citizen-modal-card"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="citizen-modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <span id="modal-incident-title" style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-primary)' }}>
              {publicCode}
            </span>
            <Badge variant="status" value={incident.status} label={incident.status_label} size="sm" />
            <Badge variant="priority" value={incident.priority} label={incident.priority_label} size="sm" />
            <SlaChip incident={incident} size="sm" />
          </div>

          <button
            type="button"
            className="citizen-modal-close"
            onClick={onClose}
            aria-label="Close details dialog"
          >
            <X size={18} />
          </button>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div>
            <div style={{ fontSize: 11, fontWeight: 600, textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: 4 }}>
              Issue Description
            </div>
            <p style={{ fontSize: 13.5, color: 'var(--text-secondary)', lineHeight: 1.5, margin: 0 }}>
              {incident.description || 'No detailed description provided.'}
            </p>
          </div>

          <div>
            <div style={{ fontSize: 11, fontWeight: 600, textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: 6 }}>
              Issue Photo
            </div>
            <IncidentImage
              incident={incident}
              isOwn={true}
              height={160}
              roundedCorners="all"
              alt={`Photo for ${publicCode}`}
            />
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(2, 1fr)',
              gap: 12,
              background: 'var(--bg-surface-subdued)',
              padding: 12,
              borderRadius: 8,
              border: '1px solid var(--border)',
            }}
          >
            <div>
              <div style={{ fontSize: 10.5, color: 'var(--text-muted)', marginBottom: 2 }}>Category</div>
              <div style={{ fontSize: 12.5, fontWeight: 600, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: 6 }}>
                <span>{catMeta.icon}</span>
                <span>{getCategoryLabel(incident.category, incident.category_label)}</span>
              </div>
            </div>

            <div>
              <div style={{ fontSize: 10.5, color: 'var(--text-muted)', marginBottom: 2 }}>Residents Impacted</div>
              <div style={{ fontSize: 12.5, fontWeight: 600, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: 4 }}>
                <Users size={13} style={{ color: 'var(--primary)' }} />
                {incident.people_affected || 1}
              </div>
            </div>

            <div style={{ gridColumn: 'span 2' }}>
              <div style={{ fontSize: 10.5, color: 'var(--text-muted)', marginBottom: 2 }}>Location</div>
              <div style={{ fontSize: 12.5, color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: 5 }}>
                <MapPin size={13} style={{ color: 'var(--primary)', flexShrink: 0 }} />
                <span>{locationText}</span>
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 10, marginTop: 8 }}>
            <button
              type="button"
              className="citizen-view-action-btn"
              onClick={onClose}
              style={{ padding: '7px 14px', fontSize: 12 }}
            >
              Close
            </button>
            <button
              type="button"
              className="citizen-hero-btn"
              onClick={() => {
                onClose();
                navigate(`/citizen/requests?id=${incident.id}`);
              }}
              style={{ padding: '7px 14px', fontSize: 12 }}
            >
              <span>Open in My Reports</span>
              <ArrowRight size={13} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
