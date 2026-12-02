import { useEffect, useState, useCallback, useMemo } from 'react';
import { useAuth } from '../context/AuthContext';
import { api } from '../api';
import CitizenHero from '../components/citizen/CitizenHero';
import SummaryCards from '../components/citizen/SummaryCards';
import QuickActions from '../components/citizen/QuickActions';
import RecentRequestsTable from '../components/citizen/RecentRequestsTable';
import SafetyInfoCards from '../components/citizen/SafetyInfoCards';
import SidebarMapPreview from '../components/citizen/SidebarMapPreview';
import SidebarAnnouncements from '../components/citizen/SidebarAnnouncements';
import SidebarImmediateHelp from '../components/citizen/SidebarImmediateHelp';
import IncidentDetailModal from '../components/citizen/IncidentDetailModal';
import '../styles/citizen-dashboard.css';

// Sample fallback reports shown when a new resident has no live submissions yet
const DEMO_REFERENCE_REQUESTS = [
  {
    id: 1023,
    public_code: 'CP-1023',
    category: 'pothole',
    address: 'Karve Road, Kothrud, Pune',
    location_text: 'Karve Road, Kothrud, Pune',
    priority: 'critical',
    status: 'reported',
    reported_time: '15 min ago',
    description: 'Deep pothole near Karve Statue junction causing sudden braking and two-wheeler skids.',
    people_affected: 12,
    created_at: new Date(Date.now() - 15 * 60 * 1000).toISOString(),
  },
  {
    id: 1022,
    public_code: 'CP-1022',
    category: 'drain_blockage',
    address: 'Phase 1 Flyover, Hinjawadi, Pune',
    location_text: 'Phase 1 Flyover, Hinjawadi, Pune',
    priority: 'high',
    status: 'under_review',
    reported_time: '32 min ago',
    description: 'Blocked stormwater inlet grate causing curb waterlogging along the service lane.',
    people_affected: 8,
    created_at: new Date(Date.now() - 32 * 60 * 1000).toISOString(),
  },
  {
    id: 1021,
    public_code: 'CP-1021',
    category: 'streetlight',
    address: 'Baner Main Road, Pune',
    location_text: 'Baner Main Road, Pune',
    priority: 'medium',
    status: 'in_progress',
    reported_time: '1 hour ago',
    description: 'Three consecutive LED streetlamps out near Balewadi Phata crossing.',
    people_affected: 6,
    created_at: new Date(Date.now() - 60 * 60 * 1000).toISOString(),
  },
  {
    id: 1020,
    public_code: 'CP-1020',
    category: 'water_leak',
    address: 'Datta Mandir Chowk, Wakad, Pune',
    location_text: 'Datta Mandir Chowk, Wakad, Pune',
    priority: 'high',
    status: 'resolved',
    reported_time: '3 hours ago',
    description: 'Leaking municipal distribution valve wasting potable water onto footpath.',
    people_affected: 15,
    created_at: new Date(Date.now() - 180 * 60 * 1000).toISOString(),
  },
  {
    id: 1019,
    public_code: 'CP-1019',
    category: 'garbage',
    address: 'ITI Road, Aundh, Pune',
    location_text: 'ITI Road, Aundh, Pune',
    priority: 'low',
    status: 'resolved',
    reported_time: '5 hours ago',
    description: 'Overflowing roadside waste bin cleared by sanitation crew.',
    people_affected: 4,
    created_at: new Date(Date.now() - 300 * 60 * 1000).toISOString(),
  },
];

export default function CitizenOverview() {
  const { user } = useAuth();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [overviewData, setOverviewData] = useState(null);
  const [userRequests, setUserRequests] = useState([]);
  const [selectedIncident, setSelectedIncident] = useState(null);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setError('');

      const [overviewRes, mineRes] = await Promise.allSettled([
        api.get('/citizen/overview?limit=5'),
        api.get('/incidents/mine?limit=50'),
      ]);

      if (overviewRes.status === 'fulfilled' && overviewRes.value) {
        setOverviewData(overviewRes.value);
      }

      if (mineRes.status === 'fulfilled' && mineRes.value) {
        const list = Array.isArray(mineRes.value)
          ? mineRes.value
          : mineRes.value?.items || [];
        setUserRequests(list);
      }
    } catch (err) {
      console.error('[CITIZEN_DASHBOARD] Load error:', err);
      setError(err.message || 'Unable to load dashboard data. Please try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const hasLiveRequests = userRequests.length > 0;
  const isDemo = !hasLiveRequests;

  const counts = useMemo(() => {
    if (hasLiveRequests) {
      const total = userRequests.length;
      const underReview = userRequests.filter(
        (r) => r.status?.toLowerCase() === 'under_review'
      ).length;
      const inProgress = userRequests.filter((r) =>
        ['in_progress', 'assigned'].includes(r.status?.toLowerCase())
      ).length;
      const resolved = userRequests.filter(
        (r) => r.status?.toLowerCase() === 'resolved'
      ).length;
      return { total, underReview, inProgress, resolved };
    }

    return {
      total: 5,
      underReview: 1,
      inProgress: 1,
      resolved: 2,
    };
  }, [hasLiveRequests, userRequests]);

  const displayRequests = useMemo(() => {
    if (hasLiveRequests) {
      return userRequests.slice(0, 5);
    }
    return DEMO_REFERENCE_REQUESTS;
  }, [hasLiveRequests, userRequests]);

  const announcements = overviewData?.announcements || [];

  return (
    <main className="citizen-dashboard-container" role="main">
      {error && (
        <div
          role="alert"
          style={{
            background: 'var(--danger-bg)',
            border: '1px solid var(--danger-border)',
            color: 'var(--danger-text)',
            padding: '12px 16px',
            borderRadius: 8,
            marginBottom: 14,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <span><strong>Failed to load live data:</strong> {error}</span>
          <button
            type="button"
            onClick={loadData}
            style={{
              background: 'transparent',
              border: '1px solid var(--danger-border)',
              color: 'var(--danger-text)',
              borderRadius: 6,
              padding: '4px 10px',
              fontSize: 12,
              cursor: 'pointer',
            }}
          >
            Retry
          </button>
        </div>
      )}

      <div className="citizen-dashboard-grid">
        <div className="citizen-main-column">
          <CitizenHero user={user} />
          <SummaryCards counts={counts} loading={loading} />
          <QuickActions />
          <RecentRequestsTable
            requests={displayRequests}
            loading={loading}
            isDemo={isDemo}
            onSelectIncident={(inc) => setSelectedIncident(inc)}
          />
          <SafetyInfoCards />
        </div>

        <aside className="citizen-sidebar-column" aria-label="City map and municipal information">
          <SidebarMapPreview />
          <SidebarAnnouncements announcements={announcements} />
          <SidebarImmediateHelp />
        </aside>
      </div>

      {selectedIncident && (
        <IncidentDetailModal
          incident={selectedIncident}
          onClose={() => setSelectedIncident(null)}
        />
      )}
    </main>
  );
}
