import { Link } from 'react-router-dom';
import { Volume2, AlertTriangle, Info, CheckCircle2, ArrowRight } from 'lucide-react';

function formatRelativeTime(dateInput) {
  if (!dateInput) return '2 hours ago';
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

export default function SidebarAnnouncements({ announcements = [] }) {
  const items = announcements.length > 0
    ? announcements.slice(0, 3)
    : [
        {
          id: '1',
          title: 'Pre-monsoon storm drain desilting',
          message: 'Sanitation crews are clearing stormwater grates across Kothrud and Baner wards this week.',
          severity: 'warning',
          timeStr: '2 hours ago',
        },
        {
          id: '2',
          title: 'LED streetlight upgrade — Ward 14',
          message: 'Scheduled pole replacements on Karve Road between 11 PM and 4 AM.',
          severity: 'info',
          timeStr: '5 hours ago',
        },
        {
          id: '3',
          title: 'SLA tracking enabled',
          message: 'All assigned civic reports now include live target repair countdowns.',
          severity: 'low',
          timeStr: '1 day ago',
        },
      ];

  const getSeverityTile = (severity) => {
    switch (severity?.toLowerCase()) {
      case 'critical':
      case 'warning':
        return { icon: AlertTriangle, tileClass: 'amber' };
      case 'info':
        return { icon: Info, tileClass: 'blue' };
      case 'success':
      case 'low':
      default:
        return { icon: CheckCircle2, tileClass: 'green' };
    }
  };

  return (
    <section className="citizen-sidebar-card" aria-label="Municipal Service Notices">
      <div className="citizen-section-header">
        <div className="citizen-section-title-wrap">
          <span className="citizen-section-title">
            <Volume2 size={15} strokeWidth={2.2} style={{ color: 'var(--primary)' }} aria-hidden="true" />
            Municipal Notices
          </span>
        </div>

        <Link to="/citizen/updates" className="citizen-section-link">
          <span>View all</span>
          <ArrowRight size={13} strokeWidth={2} aria-hidden="true" />
        </Link>
      </div>

      <div className="citizen-announcement-list">
        {items.map((item) => {
          const { icon: ItemIcon, tileClass } = getSeverityTile(item.severity);
          const timeText = item.timeStr || formatRelativeTime(item.issued_at || item.created_at);

          return (
            <div key={item.id} className="citizen-announcement-item">
              <div className={`citizen-announcement-icon-tile ${tileClass}`} aria-hidden="true">
                <ItemIcon size={15} strokeWidth={2.2} />
              </div>
              <div className="citizen-announcement-content">
                <div className="citizen-announcement-top">
                  <span className="citizen-announcement-title" title={item.title}>
                    {item.title}
                  </span>
                  <span className="citizen-announcement-time">{timeText}</span>
                </div>
                <p className="citizen-announcement-desc">{item.message}</p>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
