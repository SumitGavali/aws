import { Link } from 'react-router-dom';
import { ShieldCheck, Construction, Lightbulb, Droplets, Timer, ArrowRight } from 'lucide-react';

export default function SafetyInfoCards() {
  const cards = [
    {
      id: 'road',
      title: 'Road & Pothole Hazards',
      desc: 'Snap a clear daytime photo and pin the nearest junction or landmark.',
      icon: Construction,
      tileClass: 'cyan',
    },
    {
      id: 'lighting',
      title: 'Streetlight Outages',
      desc: 'Include the pole number or cross-street to speed up electrical crew dispatch.',
      icon: Lightbulb,
      tileClass: 'blue',
    },
    {
      id: 'water',
      title: 'Water & Drain Issues',
      desc: 'Flag burst pipes or clogged stormwater grates early to prevent waterlogging.',
      icon: Droplets,
      tileClass: 'teal',
    },
    {
      id: 'sla',
      title: 'SLA Repair Timelines',
      desc: 'Track repair crew assignment and target fix deadlines directly in My Reports.',
      icon: Timer,
      tileClass: 'green',
    },
  ];

  return (
    <section className="citizen-safety-card" aria-label="Civic Reporting Guidelines">
      <div className="citizen-section-header">
        <div className="citizen-section-title-wrap">
          <span className="citizen-section-title">
            <ShieldCheck size={15} strokeWidth={2.2} style={{ color: 'var(--primary)' }} aria-hidden="true" />
            Civic Reporting Guidelines
          </span>
          <span className="citizen-section-sub">Help municipal crews resolve ward issues faster</span>
        </div>

        <Link to="/citizen/resources" className="citizen-section-link">
          <span>City services &amp; helplines</span>
          <ArrowRight size={13} strokeWidth={2} aria-hidden="true" />
        </Link>
      </div>

      <div className="citizen-safety-grid">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.id} className="citizen-safety-item">
              <div className={`citizen-safety-icon-tile ${card.tileClass}`} aria-hidden="true">
                <Icon size={16} strokeWidth={2.2} />
              </div>
              <div className="citizen-safety-content">
                <span className="citizen-safety-title">{card.title}</span>
                <span className="citizen-safety-desc">{card.desc}</span>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
