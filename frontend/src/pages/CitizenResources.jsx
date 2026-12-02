import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Phone,
  PhoneCall,
  ChevronRight,
  Info,
  Search,
  MapPin,
  Wrench,
  Lightbulb,
  Droplets,
  Trash2,
  ClipboardCheck,
  Camera,
  Send,
  Timer,
} from "lucide-react";
import { Button, Card } from "../components/ui";

const WARD_HELPLINES = [
  {
    ward: "Aundh – Baner Ward Office",
    dept: "Roads, Drainage & Streetlights",
    number: "020-25880141",
    hours: "24/7 Civic Control",
    icon: MapPin,
    color: "#0F766E",
  },
  {
    ward: "Kothrud – Bavdhan Ward Office",
    dept: "Pothole & Stormwater Desk",
    number: "020-25381040",
    hours: "24/7 Civic Control",
    icon: Wrench,
    color: "#D97706",
  },
  {
    ward: "Shivajinagar – Ghole Road Ward",
    dept: "Municipal Infrastructure & Parks",
    number: "020-25535494",
    hours: "24/7 Civic Control",
    icon: MapPin,
    color: "#0284C7",
  },
  {
    ward: "Hadapsar – Mundhwa Ward Office",
    dept: "Sanitation & Waste Management",
    number: "020-26992200",
    hours: "6:00 AM – 10:00 PM",
    icon: Trash2,
    color: "#65A30D",
  },
  {
    ward: "PMC Central Civic Care (Sarathi)",
    dept: "Unified Municipal Helpline",
    number: "1800-103-0222",
    hours: "Toll Free · 24/7",
    icon: PhoneCall,
    color: "#0F766E",
  },
  {
    ward: "Water Supply & Leak Control",
    dept: "Pipeline & Valve Maintenance",
    number: "020-25501383",
    hours: "24/7 Leak Desk",
    icon: Droplets,
    color: "#0284C7",
  },
  {
    ward: "MSEDCL / Streetlight Outage",
    dept: "Electrical Poles & Transformers",
    number: "1912",
    hours: "Toll Free · 24/7",
    icon: Lightbulb,
    color: "#EAB308",
  },
  {
    ward: "National Emergency",
    dept: "Police / Fire / Ambulance (Life-safety)",
    number: "112",
    hours: "24/7 National Emergency",
    icon: Phone,
    color: "#DC2626",
  },
];

const HOW_IT_WORKS_STEPS = [
  {
    step: "1",
    title: "Select Category & Location",
    desc: "Choose pothole, streetlight, water leak, garbage, drain blockage, or road damage. Drop a pin or auto-detect GPS.",
    icon: MapPin,
  },
  {
    step: "2",
    title: "Attach Scene Photo",
    desc: "Upload a photo directly to secure cloud storage so dispatchers can verify severity and required equipment.",
    icon: Camera,
  },
  {
    step: "3",
    title: "Automated Triage & SLA",
    desc: "CivicPulse scores urgency and assigns a target SLA deadline (2h–96h depending on hazard level).",
    icon: Timer,
  },
  {
    step: "4",
    title: "Crew Dispatch & Verification",
    desc: "A ward repair crew is dispatched, status updates appear in real time, and you receive notifications until fixed.",
    icon: ClipboardCheck,
  },
];

export default function CitizenResources() {
  const navigate = useNavigate();
  const [search, setSearch] = useState("");

  const filteredHelplines = WARD_HELPLINES.filter((line) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      line.ward.toLowerCase().includes(q) ||
      line.dept.toLowerCase().includes(q) ||
      line.number.toLowerCase().includes(q)
    );
  });

  return (
    <div className="citizen-resources-page">
      <div className="resources-page-header">
        <div>
          <h1 className="page-heading">City Services</h1>
          <p className="page-subheading">
            Ward helpline numbers, municipal department contacts, and how CivicPulse reporting works
          </p>
        </div>
        <Button
          variant="primary"
          size="sm"
          icon={Send}
          onClick={() => navigate("/citizen/report")}
        >
          Report an Issue
        </Button>
      </div>

      {/* How Reporting Works Section */}
      <Card
        title="How CivicPulse Reporting Works"
        subtitle="From resident submission to verified municipal repair"
        style={{ marginBottom: 24 }}
      >
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
            gap: 14,
          }}
        >
          {HOW_IT_WORKS_STEPS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.step}
                style={{
                  padding: 14,
                  borderRadius: "var(--radius-md)",
                  background: "var(--bg-surface-subdued)",
                  border: "1px solid var(--border-default)",
                  display: "flex",
                  flexDirection: "column",
                  gap: 8,
                }}
              >
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                  <div
                    style={{
                      width: 32,
                      height: 32,
                      borderRadius: 8,
                      background: "var(--accent-subdued)",
                      color: "var(--primary)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <Icon size={16} />
                  </div>
                  <span
                    style={{
                      fontSize: 11,
                      fontWeight: 700,
                      color: "var(--primary)",
                      background: "var(--accent-subdued)",
                      padding: "2px 8px",
                      borderRadius: 999,
                    }}
                  >
                    Step {item.step}
                  </span>
                </div>
                <div style={{ fontSize: 13.5, fontWeight: 600, color: "var(--text-primary)" }}>
                  {item.title}
                </div>
                <p style={{ fontSize: 12, color: "var(--text-secondary)", lineHeight: 1.5, margin: 0 }}>
                  {item.desc}
                </p>
              </div>
            );
          })}
        </div>
      </Card>

      {/* Ward & Municipal Helplines */}
      <section className="helplines-section" aria-labelledby="helplines-heading">
        <div className="helplines-header">
          <div>
            <h2 id="helplines-heading" className="helplines-title">
              <PhoneCall size={18} strokeWidth={1.8} style={{ color: "var(--primary)" }} />
              Ward &amp; Municipal Helplines
            </h2>
            <p className="helplines-subtitle">
              Tap any helpline card to call the ward desk directly.
            </p>
          </div>
          <div className="helplines-note">
            <Info size={13} strokeWidth={2} />
            <span>Official Pune municipal desks</span>
          </div>
        </div>

        <div className="resources-toolbar" style={{ marginBottom: 14 }}>
          <div className="resources-search-wrap" style={{ maxWidth: 380 }}>
            <Search size={14} strokeWidth={2} className="search-icon" />
            <input
              id="services-search"
              type="search"
              placeholder="Filter by ward name, department, or number…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="resources-search"
              aria-label="Search ward helplines"
            />
            {search && (
              <button className="search-clear" onClick={() => setSearch("")} aria-label="Clear search">
                ✕
              </button>
            )}
          </div>
        </div>

        <div className="helplines-grid">
          {filteredHelplines.map((line) => {
            const Icon = line.icon;
            return (
              <a
                key={line.ward}
                href={`tel:${line.number.replace(/[^0-9+]/g, "")}`}
                className="helpline-card"
                title={`Call ${line.ward}: ${line.number}`}
              >
                <div className="helpline-icon" style={{ background: `${line.color}1a`, color: line.color }}>
                  <Icon size={18} strokeWidth={1.8} />
                </div>
                <div className="helpline-info">
                  <span className="helpline-name">{line.ward}</span>
                  <span className="helpline-desc">
                    {line.dept} · {line.hours}
                  </span>
                </div>
                <div className="helpline-number" style={{ color: line.color }}>
                  {line.number}
                  <ChevronRight size={14} style={{ opacity: 0.6 }} />
                </div>
              </a>
            );
          })}
        </div>
      </section>
    </div>
  );
}
