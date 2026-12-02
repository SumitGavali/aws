import { Link } from 'react-router-dom';
import { FileText, MapPin, ArrowRight } from 'lucide-react';
import {
  getCategoryMeta,
  getCategoryLabel,
  getStatusLabel,
  getSeverityLabel,
} from '../../config/domain';
import { SlaChip, Skeleton } from '../ui';

function formatTimeAgo(dateInput) {
  if (!dateInput) return 'Just now';
  const date = new Date(dateInput);
  if (isNaN(date.getTime())) return 'Recently';
  const now = new Date();
  const diffSec = Math.floor((now - date) / 1000);

  if (diffSec < 60) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin} min ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr} ${diffHr === 1 ? 'hour' : 'hours'} ago`;
  const diffDays = Math.floor(diffHr / 24);
  return `${diffDays} ${diffDays === 1 ? 'day' : 'days'} ago`;
}

export default function RecentRequestsTable({
  requests = [],
  loading = false,
  isDemo = false,
  onSelectIncident,
}) {
  const getPriorityClass = (priority) => {
    switch (priority?.toLowerCase()) {
      case 'critical':
        return 'priority-critical';
      case 'high':
        return 'priority-high';
      case 'medium':
        return 'priority-medium';
      case 'low':
      default:
        return 'priority-low';
    }
  };

  const getStatusClass = (status) => {
    switch (status?.toLowerCase()) {
      case 'under_review':
        return 'status-under-review';
      case 'assigned':
      case 'in_progress':
        return 'status-in-progress';
      case 'resolved':
        return 'status-resolved';
      case 'reported':
      default:
        return 'status-reported';
    }
  };

  return (
    <section className="citizen-table-card" aria-label="Recent Issue Reports">
      <div className="citizen-section-header">
        <div className="citizen-section-title-wrap">
          <span className="citizen-section-title">
            <FileText size={15} strokeWidth={2.2} style={{ color: 'var(--primary)' }} aria-hidden="true" />
            Recent Issue Reports
            {isDemo && (
              <span
                style={{
                  fontSize: 10,
                  fontWeight: 600,
                  textTransform: 'uppercase',
                  letterSpacing: '0.04em',
                  padding: '2px 6px',
                  borderRadius: 4,
                  background: 'var(--tint-amber-bg)',
                  color: 'var(--amber-accent)',
                  border: '1px solid var(--tint-amber-border)',
                  marginLeft: 6,
                }}
              >
                Sample Data
              </span>
            )}
          </span>
          <span className="citizen-section-sub">Your latest submitted municipal issues</span>
        </div>

        <Link to="/citizen/requests" className="citizen-section-link">
          <span>View all reports</span>
          <ArrowRight size={13} strokeWidth={2} aria-hidden="true" />
        </Link>
      </div>

      <div className="citizen-table-wrapper">
        {loading ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, padding: '12px 0' }}>
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} height="38px" width="100%" />
            ))}
          </div>
        ) : requests.length === 0 ? (
          <div style={{ padding: '32px 0', textAlign: 'center', color: 'var(--text-muted)' }}>
            <p style={{ margin: '0 0 12px 0', fontSize: 13 }}>You have not submitted any civic issue reports yet.</p>
            <Link
              to="/citizen/report"
              className="citizen-hero-btn"
              style={{ display: 'inline-flex', padding: '7px 14px', fontSize: 12 }}
            >
              Report an Issue
            </Link>
          </div>
        ) : (
          <table className="citizen-table">
            <thead>
              <tr>
                <th scope="col" style={{ width: '12%' }}>ID</th>
                <th scope="col" style={{ width: '20%' }}>Category</th>
                <th scope="col" style={{ width: '24%' }}>Location</th>
                <th scope="col" style={{ width: '12%' }}>Severity</th>
                <th scope="col" style={{ width: '14%' }}>Status</th>
                <th scope="col" style={{ width: '12%' }}>Reported</th>
                <th scope="col" style={{ width: '6%' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {requests.map((r) => {
                const catMeta = getCategoryMeta(r.category);
                const CatIcon = catMeta.iconComponent;
                const publicCode = r.public_code ? `#${r.public_code}` : `#CP-${r.id}`;
                const locationText = r.address || r.location_text || 'Pune';

                return (
                  <tr key={r.id}>
                    <td className="citizen-table-id">{publicCode}</td>
                    <td>
                      <div className="citizen-category-cell">
                        <CatIcon size={14} strokeWidth={2.2} style={{ color: catMeta.color }} className="citizen-category-icon" aria-hidden="true" />
                        <span>{getCategoryLabel(r.category, r.category_label)}</span>
                      </div>
                    </td>
                    <td>
                      <div className="citizen-location-cell" title={locationText}>
                        <MapPin size={12} strokeWidth={2} style={{ color: 'var(--text-muted)', flexShrink: 0 }} aria-hidden="true" />
                        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: 170 }}>
                          {locationText}
                        </span>
                      </div>
                    </td>
                    <td>
                      <span className={`citizen-badge-pill ${getPriorityClass(r.priority)}`}>
                        {getSeverityLabel(r.priority, r.priority_label)}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                        <span className={`citizen-badge-pill ${getStatusClass(r.status)}`}>
                          {getStatusLabel(r.status, r.status_label)}
                        </span>
                        <SlaChip incident={r} size="sm" showCountdown={false} />
                      </div>
                    </td>
                    <td style={{ color: 'var(--text-muted)' }}>
                      {r.reported_time || formatTimeAgo(r.created_at)}
                    </td>
                    <td>
                      <button
                        type="button"
                        className="citizen-view-action-btn"
                        onClick={() => onSelectIncident?.(r)}
                        aria-label={`View details for report ${publicCode}`}
                      >
                        <span>View</span>
                        <ArrowRight size={11} strokeWidth={2.2} aria-hidden="true" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </section>
  );
}
