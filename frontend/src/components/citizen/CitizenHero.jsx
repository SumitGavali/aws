import { useNavigate } from 'react-router-dom';
import { Plus } from 'lucide-react';

export default function CitizenHero({ user }) {
  const navigate = useNavigate();
  const firstName = user?.name ? user.name.split(' ')[0] : 'Resident';

  return (
    <section className="citizen-hero-card" aria-label="Welcome and civic issue reporting">
      <div className="citizen-hero-left">
        <h1 className="citizen-hero-title">
          Welcome back, <span className="citizen-hero-name">{firstName}!</span>
        </h1>
        <p className="citizen-hero-desc">
          Report potholes, streetlight outages, water leaks, or blocked drains and track municipal repair crews from triage to resolution.
        </p>
        <button
          type="button"
          className="citizen-hero-btn"
          onClick={() => navigate('/citizen/report')}
          aria-label="Report a new civic issue"
          id="btn-report-emergency-hero"
        >
          <Plus size={16} strokeWidth={2.5} />
          <span>Report an Issue</span>
        </button>
      </div>

      <div className="citizen-hero-right" aria-hidden="true">
        <svg viewBox="0 0 240 108" width="240" height="108" fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect width="240" height="108" fill="url(#civicHeroGrad)" opacity="0.14" />
          <path
            d="M16 92V56h18v36M40 92V38h22v54M68 92V48h16v44M90 92V28h24v64M120 92V44h18v48M144 92V34h22v58M172 92V52h18v40M196 92V42h28v50"
            stroke="#0F766E"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity="0.35"
          />
          <path
            d="M8 62h38l12-22 14 38 14-26 10 12h36l10-18 12 28 10-16h68"
            stroke="#D97706"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="86" cy="52" r="4" fill="#0F766E" />
          <circle cx="154" cy="74" r="4" fill="#16A34A" />
          <defs>
            <linearGradient id="civicHeroGrad" x1="0" y1="0" x2="240" y2="108" gradientUnits="userSpaceOnUse">
              <stop stopColor="#0F766E" />
              <stop offset="1" stopColor="#D97706" />
            </linearGradient>
          </defs>
        </svg>
      </div>
    </section>
  );
}
