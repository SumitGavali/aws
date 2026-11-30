# Frontend Audit & CivicPulse Re-Skin Plan

Audit of `frontend/` for disaster-specific strings, icons, colors, route labels, and assets prior to re-skinning as **CivicPulse: Serverless Urban Issue Detection & Municipal Dispatch Platform**.

## 1. Branding, Title, Favicon & Design Tokens
- `index.html`: Title `"ResQCloud — Disaster Management & Emergency Response"`, meta description, favicon `public/favicon.svg`.
- `src/styles/tokens.css`, `src/styles/citizen-dashboard.css`, `src/index.css`: Dark/disaster palette. Re-skin to CivicPulse light default theme with optional dark toggle (`[data-theme="dark"]`), deep teal primary (`#0f766e`), amber accent (`#d97706`), severity colors (green/yellow/orange/red), and modern typeface (`Inter` / `Plus Jakarta Sans`).
- Logo: New SVG pulse/city motif in `public/favicon.svg` and `src/components/AppLayout.jsx` / `LoginPage.jsx`.

## 2. Domain Config (`src/config/domain.js` - NEW)
- Centralize:
  - Categories: `pothole`, `streetlight`, `water_leak`, `garbage`, `drain_blockage`, `road_damage`, `other` (with icons, colors, and legacy category fallback mapping).
  - Status labels: `reported` -> `"Reported"`, `under_review` -> `"Triaged"`, `assigned` -> `"Crew Dispatched"`, `in_progress` -> `"Repair In Progress"`, `resolved` -> `"Fixed"`, `cancelled` -> `"Cancelled"`.
  - Severity/Priority labels: `critical` -> `"Hazard"`, `high` -> `"Urgent"`, `medium` -> `"Standard"`, `low` -> `"Minor"`, `pending` -> `"Pending"`.
  - SLA labels: `on_track` -> `"On Track"`, `at_risk` -> `"At Risk"`, `breached` -> `"Breached"`.
  - Feature flags: `ENABLE_LEGACY_DISASTER_LAYERS = false`, `ENABLE_EMERGENCY_ANNOUNCEMENTS = false`.

## 3. Citizen Portal
- `src/pages/ReportIncident.jsx`: "Report Emergency" -> "Report an Issue" (category chips with icons, photo capture, auto-geolocation + draggable pin).
- `src/pages/MyRequests.jsx`: "My Requests" -> "My Reports" with status timeline.
- `src/pages/LiveMap.jsx` & `src/components/map/*`: Show issue markers by category icon; hide shelter/hospital/supply-depot/hazard-zone layers behind feature flag.
- `src/pages/CitizenResources.jsx`: "City Services" (ward helpline numbers, how reporting works), no shelters or hospitals.
- `src/pages/CitizenOverview.jsx`, `src/components/citizen/*`: Update copy to CivicPulse.

## 4. Admin Portal
- `src/components/AppLayout.jsx`: Rename nav labels Overview -> `Dashboard`, Incidents -> `Issues`, Resources -> `Repair Crews`, Map -> `City Map`, Activity -> `Audit Log`.
- `src/pages/AdminDashboard.jsx`: Add SLA compliance `StatCard` (from `GET /stats/sla`, hide gracefully if 404) and category distribution chart.
- `src/pages/AdminIncidents.jsx` & `src/components/admin/IncidentDetailDrawer.jsx`: Add SLA countdown chip, "Suggested severity" card using scoring breakdown.
- `src/pages/LiveMap.jsx`: Add breached-issue pulsing red ring on map markers.
- `src/pages/AdminResources.jsx`: Rename to Repair Crews, hide Emergency Announcement composer behind feature flag.

## 5. Login & Polish
- `src/pages/LoginPage.jsx`: Update demo credentials text to `admin@civicpulse.io` / `citizen@civicpulse.io`.
- `src/components/ui/EmptyState.jsx` & `src/components/ui/Skeleton.jsx`: Add 3 empty-state SVG illustrations and loading skeletons.
