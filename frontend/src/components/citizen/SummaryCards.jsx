import { useNavigate } from 'react-router-dom';
import { FileText, Clock, Wrench, Check, ChevronRight } from 'lucide-react';

export default function SummaryCards({ counts, loading }) {
  const navigate = useNavigate();

  const cards = [
    {
      id: 'total',
      label: 'Total Reports',
      sub: 'All time',
      value: counts?.total ?? 0,
      icon: FileText,
      tileClass: 'blue',
      route: '/citizen/requests',
      ariaLabel: `Total reports: ${counts?.total ?? 0}. Click to view all reports.`,
    },
    {
      id: 'under_review',
      label: 'Triaged',
      sub: 'Under assessment',
      value: counts?.underReview ?? 0,
      icon: Clock,
      tileClass: 'amber',
      route: '/citizen/requests?status=under_review',
      ariaLabel: `Triaged reports: ${counts?.underReview ?? 0}. Click to filter by triaged.`,
    },
    {
      id: 'in_progress',
      label: 'Repair In Progress',
      sub: 'Crew dispatched',
      value: counts?.inProgress ?? 0,
      icon: Wrench,
      tileClass: 'green',
      route: '/citizen/requests?status=in_progress',
      ariaLabel: `Repair in progress reports: ${counts?.inProgress ?? 0}. Click to filter by in progress.`,
    },
    {
      id: 'resolved',
      label: 'Fixed',
      sub: 'Completed repairs',
      value: counts?.resolved ?? 0,
      icon: Check,
      tileClass: 'purple',
      route: '/citizen/requests?status=resolved',
      ariaLabel: `Fixed reports: ${counts?.resolved ?? 0}. Click to filter by fixed.`,
    },
  ];

  return (
    <section className="citizen-summary-grid" aria-label="Report statistics summary">
      {cards.map((c) => {
        const Icon = c.icon;
        return (
          <div
            key={c.id}
            className="citizen-summary-card"
            role="button"
            tabIndex={0}
            onClick={() => navigate(c.route)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                navigate(c.route);
              }
            }}
            aria-label={c.ariaLabel}
          >
            <div className="citizen-summary-left">
              <div className={`citizen-summary-icon-tile ${c.tileClass}`} aria-hidden="true">
                <Icon size={18} strokeWidth={2.2} />
              </div>
              <div className="citizen-summary-details">
                <span className="citizen-summary-value">
                  {loading ? '—' : c.value}
                </span>
                <span className="citizen-summary-label">{c.label}</span>
                <span className="citizen-summary-sub">{c.sub}</span>
              </div>
            </div>
            <ChevronRight size={15} strokeWidth={2} className="citizen-summary-chevron" aria-hidden="true" />
          </div>
        );
      })}
    </section>
  );
}
