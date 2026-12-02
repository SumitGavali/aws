import { useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  Home,
  Map as MapIcon,
  AlertTriangle,
  ClipboardList,
  LogOut,
  Menu,
  X,
  PhoneCall,
  Bell,
  FileSearch,
  Sun,
  Moon,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useBellCount } from '../hooks/useBellCount';
import CivicPulseLogo from './CivicPulseLogo';
import ErrorBoundary from './ui/ErrorBoundary';

export default function AppLayout() {
  const { user, logout } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const { count: bellCount } = useBellCount();

  const isAdmin = user?.role === 'admin';
  const isCitizen = user?.role === 'citizen';

  const initials = user?.name
    ? user.name
        .split(' ')
        .map((w) => w[0])
        .join('')
        .toUpperCase()
        .slice(0, 2)
    : 'U';

  const getPageTitle = () => {
    const p = location.pathname;
    if (p.startsWith('/admin/incidents/')) return 'Issue Details';
    if (p === '/admin/incidents') return 'Issues';
    if (p === '/admin/map') return 'City Map';
    if (p === '/admin/resources' || p === '/admin/teams') return 'Repair Crews';
    if (p === '/admin/activity' || p === '/admin/audit-log') return 'Audit Log';
    if (p === '/admin') return 'Dashboard';
    if (p === '/citizen/report') return 'Report an Issue';
    if (p === '/citizen/map' || p === '/map') return 'City Map';
    if (p === '/citizen/requests' || p === '/citizen/my-requests') return 'My Reports';
    if (p === '/citizen/resources') return 'City Services';
    if (p === '/citizen/updates') return 'Updates';
    if (p === '/citizen') return 'Citizen Home';
    return 'CivicPulse';
  };

  const closeMobile = () => setMobileOpen(false);

  const themeToggleBtn = (
    <button
      type="button"
      className="citizen-theme-btn"
      onClick={toggleTheme}
      aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
      title={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
    >
      {isDark ? <Sun size={16} strokeWidth={2} /> : <Moon size={16} strokeWidth={2} />}
    </button>
  );

  // ── Citizen Layout (Streamlined Top Navigation + Hamburger < 1100px) ────
  if (isCitizen) {
    return (
      <div className="citizen-app-shell">
        <header className="citizen-header" role="banner">
          <div className="citizen-header-inner">
            {/* Left: CivicPulse Logo + Bold Title + Subtitle */}
            <div className="citizen-header-left">
              <button
                type="button"
                className="citizen-hamburger-btn"
                onClick={() => setMobileOpen((prev) => !prev)}
                aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
                aria-expanded={mobileOpen}
                title="Toggle navigation"
              >
                {mobileOpen ? <X size={18} /> : <Menu size={18} />}
              </button>

              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <CivicPulseLogo size={34} />
                <div className="citizen-brand-meta">
                  <span className="citizen-brand-title">CivicPulse</span>
                  <span className="citizen-brand-sub">Citizen service portal</span>
                </div>
              </div>
            </div>

            {/* Center: Pill Navigation */}
            <nav className="citizen-nav citizen-nav-desktop" aria-label="Citizen Portal Navigation">
              <NavLink
                to="/citizen"
                end
                className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
              >
                <Home size={15} strokeWidth={1.9} className="nav-link-icon" />
                <span>Home</span>
              </NavLink>
              <NavLink
                to="/citizen/requests"
                className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
              >
                <ClipboardList size={15} strokeWidth={1.9} className="nav-link-icon" />
                <span>My Reports</span>
              </NavLink>
              <NavLink
                to="/citizen/report"
                className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
              >
                <AlertTriangle size={15} strokeWidth={1.9} className="nav-link-icon" />
                <span>Report an Issue</span>
              </NavLink>
              <NavLink
                to="/citizen/map"
                className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
              >
                <MapIcon size={15} strokeWidth={1.9} className="nav-link-icon" />
                <span>City Map</span>
              </NavLink>
              <NavLink
                to="/citizen/resources"
                className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
              >
                <PhoneCall size={15} strokeWidth={1.9} className="nav-link-icon" />
                <span>City Services</span>
              </NavLink>
              <NavLink
                to="/citizen/updates"
                className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                style={{ position: 'relative' }}
              >
                <Bell size={15} strokeWidth={1.9} className="nav-link-icon" />
                <span>Updates</span>
                {bellCount > 0 && (
                  <span className="bell-badge" aria-label={`${bellCount} unread notifications`}>
                    {bellCount > 9 ? '9+' : bellCount}
                  </span>
                )}
              </NavLink>
            </nav>

            {/* Right: Theme Toggle + User Profile + Sign Out */}
            <div className="citizen-header-right">
              {themeToggleBtn}

              <div className="citizen-user-profile">
                <div className="citizen-avatar-circle" aria-hidden="true">
                  {initials}
                </div>
                <div className="citizen-user-text">
                  <span className="citizen-user-name">{user?.name || 'Citizen'}</span>
                  <span className="citizen-user-role">Resident</span>
                </div>
              </div>

              <button
                type="button"
                className="citizen-signout-btn"
                onClick={logout}
                title="Sign out of citizen portal"
              >
                <LogOut size={13} strokeWidth={1.9} />
                <span>Sign out</span>
              </button>
            </div>
          </div>

          {/* Mobile / Tablet Drawer below 1100px */}
          {mobileOpen && (
            <div className="citizen-mobile-drawer" role="dialog" aria-label="Mobile navigation">
              <nav className="citizen-mobile-nav">
                <NavLink
                  to="/citizen"
                  end
                  className={({ isActive }) => `mobile-nav-link ${isActive ? 'active' : ''}`}
                  onClick={closeMobile}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <Home size={16} strokeWidth={1.9} />
                    <span>Home</span>
                  </div>
                </NavLink>
                <NavLink
                  to="/citizen/requests"
                  className={({ isActive }) => `mobile-nav-link ${isActive ? 'active' : ''}`}
                  onClick={closeMobile}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <ClipboardList size={16} strokeWidth={1.9} />
                    <span>My Reports</span>
                  </div>
                </NavLink>
                <NavLink
                  to="/citizen/report"
                  className={({ isActive }) => `mobile-nav-link ${isActive ? 'active' : ''}`}
                  onClick={closeMobile}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <AlertTriangle size={16} strokeWidth={1.9} />
                    <span>Report an Issue</span>
                  </div>
                </NavLink>
                <NavLink
                  to="/citizen/map"
                  className={({ isActive }) => `mobile-nav-link ${isActive ? 'active' : ''}`}
                  onClick={closeMobile}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <MapIcon size={16} strokeWidth={1.9} />
                    <span>City Map</span>
                  </div>
                </NavLink>
                <NavLink
                  to="/citizen/resources"
                  className={({ isActive }) => `mobile-nav-link ${isActive ? 'active' : ''}`}
                  onClick={closeMobile}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <PhoneCall size={16} strokeWidth={1.9} />
                    <span>City Services</span>
                  </div>
                </NavLink>
                <NavLink
                  to="/citizen/updates"
                  className={({ isActive }) => `mobile-nav-link ${isActive ? 'active' : ''}`}
                  onClick={closeMobile}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <Bell size={16} strokeWidth={1.9} />
                    <span>Updates</span>
                  </div>
                  {bellCount > 0 && (
                    <span className="bell-badge bell-badge-inline">
                      {bellCount > 9 ? '9+' : bellCount}
                    </span>
                  )}
                </NavLink>
              </nav>
            </div>
          )}
        </header>

        {mobileOpen && (
          <div
            className="citizen-drawer-backdrop"
            onClick={closeMobile}
            aria-hidden="true"
          />
        )}

        <main className="main-content">
          <ErrorBoundary>
            <Outlet />
          </ErrorBoundary>
        </main>
      </div>
    );
  }

  // ── Admin Layout (Sidebar + Top Bar) ────────────────────────────────────
  return (
    <div className="app-shell">
      {/* Mobile backdrop */}
      {mobileOpen && (
        <div
          className="ui-modal-backdrop"
          style={{ zIndex: 35 }}
          onClick={closeMobile}
          aria-hidden="true"
        />
      )}

      {/* Sidebar Navigation */}
      <aside className={`sidebar ${mobileOpen ? 'is-open' : ''}`}>
        <div className="sidebar-header">
          <div className="sidebar-brand">
            <CivicPulseLogo size={28} />
            <div className="brand-meta">
              <span>CivicPulse</span>
              <small>Municipal Dispatch</small>
            </div>
          </div>
        </div>

        <nav className="sidebar-nav" aria-label="Municipal dispatch navigation">
          {isAdmin && (
            <>
              <NavLink
                to="/admin"
                end
                className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                onClick={closeMobile}
              >
                <LayoutDashboard size={16} strokeWidth={1.8} className="nav-link-icon" />
                <span>Dashboard</span>
              </NavLink>
              <NavLink
                to="/admin/incidents"
                className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                onClick={closeMobile}
              >
                <AlertTriangle size={16} strokeWidth={1.8} className="nav-link-icon" />
                <span>Issues</span>
              </NavLink>
              <NavLink
                to="/admin/resources"
                className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                onClick={closeMobile}
              >
                <Users size={16} strokeWidth={1.8} className="nav-link-icon" />
                <span>Repair Crews</span>
              </NavLink>
              <NavLink
                to="/admin/map"
                className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                onClick={closeMobile}
              >
                <MapIcon size={16} strokeWidth={1.8} className="nav-link-icon" />
                <span>City Map</span>
              </NavLink>
              <NavLink
                to="/admin/activity"
                className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                onClick={closeMobile}
              >
                <FileSearch size={16} strokeWidth={1.8} className="nav-link-icon" />
                <span>Audit Log</span>
              </NavLink>
            </>
          )}
        </nav>

        <div className="sidebar-footer">
          <div className="sidebar-user-row">
            <div className="user-avatar">{initials}</div>
            <div className="user-details">
              <span className="user-name">{user?.name}</span>
              <span className="user-role-badge">Dispatcher ({user?.role})</span>
            </div>
          </div>
          <button
            type="button"
            className="ui-btn ui-btn-outline ui-btn-sm"
            onClick={logout}
            style={{ width: '100%' }}
          >
            <LogOut size={13} strokeWidth={1.8} />
            <span>Sign out</span>
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="app-main">
        <header className="topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="mobile-menu-btn"
              onClick={() => setMobileOpen(!mobileOpen)}
              aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            >
              {mobileOpen ? <X size={18} strokeWidth={2} /> : <Menu size={18} strokeWidth={2} />}
            </button>
            <span className="topbar-title">{getPageTitle()}</span>
          </div>

          <div className="topbar-right">
            {themeToggleBtn}
          </div>
        </header>

        <main className="main-content">
          <ErrorBoundary>
            <Outlet />
          </ErrorBoundary>
        </main>
      </div>
    </div>
  );
}
