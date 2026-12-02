import { Phone, ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function SidebarImmediateHelp() {
  return (
    <section className="citizen-help-card" aria-label="Municipal Helpline Contact">
      <div className="citizen-section-header" style={{ marginBottom: 4 }}>
        <span className="citizen-section-title">
          <Phone size={15} strokeWidth={2.2} style={{ color: 'var(--primary)' }} aria-hidden="true" />
          24/7 Municipal Helpline
        </span>
      </div>
      <p style={{ fontSize: 11.5, color: 'var(--text-secondary)', margin: '0 0 10px 0', lineHeight: 1.4 }}>
        Need urgent road, water main, or electrical hazard assistance? Call municipal civic control:
      </p>

      <a
        href="tel:18001030222"
        className="citizen-help-box"
        aria-label="Call PMC Municipal Civic Helpline 1800-103-0222"
        title="Call Municipal Civic Helpline"
      >
        <div className="citizen-help-left">
          <div className="citizen-help-icon-wrap" aria-hidden="true">
            <Phone size={22} strokeWidth={2.4} />
          </div>
          <div>
            <div className="citizen-help-number">1800-103-0222</div>
            <div className="citizen-help-sub">Civic Care Desk · Toll Free</div>
          </div>
        </div>
        <ChevronRight size={18} strokeWidth={2.2} className="citizen-help-chevron" aria-hidden="true" />
      </a>

      <p className="citizen-help-disclaimer">
        View all ward office helplines on <Link to="/citizen/resources">City Services</Link>. For immediate life-safety threats, dial 112.
      </p>
    </section>
  );
}
