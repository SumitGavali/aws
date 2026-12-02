# Frontend Audit & CivicPulse Re-Skin Plan

Audit of `frontend/` listing every disaster-specific string, icon, color, route label, and asset prior to completing the re-skin to **CivicPulse: Serverless Urban Issue Detection & Municipal Dispatch Platform**.

---

## 1. Branding, Meta, Assets & Design System

| File | Current Disaster-Specific Strings / Icons / Colors / Assets | CivicPulse Target |
|---|---|---|
| `frontend/index.html` | Already partially updated to CivicPulse title/meta/favicon; verify Google Fonts & `<title>` | `"CivicPulse — Urban Issue Detection & Municipal Dispatch"` |
| `frontend/public/favicon.svg` | City + pulse SVG already present | Keep / ensure consistency with `CivicPulseLogo` component |
| `frontend/src/main.jsx` | `"ResQCloud Application Error"` | `"CivicPulse Application Error"` |
| `frontend/src/assets/hero_rescue.png` (referenced in `CitizenHero.jsx`) | Missing file / disaster-era reference | Replace with inline CivicPulse SVG pulse/city hero graphic |
| `frontend/src/assets/empty-*.svg` | `empty-no-issues.svg`, `empty-no-crews.svg`, `empty-no-data.svg` exist but are not wired into `EmptyState.jsx` | Wire all 3 illustrations into `EmptyState.jsx` |
| `frontend/src/styles/tokens.css` | Light theme `:root` has dark-ops tint/pill/shadow overrides (`#222A30`, `#F04438`, `#01AEFD`, `rgba(0,0,0,0.6)`), duplicate `--color-critical` | Clean civic light default (`#F8FAFC`, primary `#0F766E`, amber `#D97706`, severity `#16A34A` / `#EAB308` / `#EA580C` / `#DC2626`) + `[data-theme="dark"]` full token overrides |
| `frontend/src/index.css` | Comment `"DisasterResponse Platform"`, `"DisasterResponse Reference Design"`, `"Report Emergency Screen"`, `"Shelters"`, hardcoded `#01AEFD`, `#22C7FF`, `#0C1117`, `#0D151D`, `#111C26`, `#F04438` in sidebar active state, citizen nav active state, map markers, drawer | Replace hardcoded hexes with CSS variables (`var(--primary)`, `var(--bg)`, `var(--card)`, `var(--panel)`, `var(--color-critical)`), add `.sla-breached-ring` pulsing red ring animation |
| `frontend/src/styles/citizen-dashboard.css` | Hardcoded `#0C1117`, `#111C26`, `#0D151D`, `#1C2A35`, `#F4F7FA`, `#8997A5`, `#01AEFD`, `#22C7FF`, `#F04438` | Convert all surface, border, text, and accent styles to CSS variables so light default and dark toggle both render cleanly |
| `frontend/src/pages/AdminResources.css` | Comment `"Rescue Teams & Resources Command Page"`, hardcoded `#22C7FF`, `#01AEFD`, `#161B22`, `#1F2937`, `#F8FAFC`, `color-scheme: dark` | Convert to CSS variables and civic copy |

---

## 2. Centralized Domain Configuration (`src/config/domain.js`)

- Categories: `pothole`, `streetlight`, `water_leak`, `garbage`, `drain_blockage`, `road_damage`, `other` with Lucide icon components, glyphs, colors, descriptions, and legacy normalization (`rescue -> road_damage`, `medical -> streetlight`, `food_water -> water_leak`, `shelter -> drain_blockage`, `flooding/waterlogging -> drain_blockage`).
- Status labels: `reported` → `"Reported"`, `under_review` → `"Triaged"`, `assigned` → `"Crew Dispatched"`, `in_progress` → `"Repair In Progress"`, `resolved` → `"Fixed"`, `cancelled` → `"Cancelled"`.
- Severity / Priority labels: `critical` → `"Hazard"`, `high` → `"Urgent"`, `medium` → `"Standard"`, `low` → `"Minor"`, `pending` → `"Pending"`.
- SLA labels: `on_track` → `"On Track"`, `at_risk` → `"At Risk"`, `breached` → `"Breached"`, plus `formatSlaCountdown(slaDeadline)` and `isSlaBreached(incident)`.
- Feature flags: `ENABLE_LEGACY_DISASTER_LAYERS: false`, `ENABLE_EMERGENCY_ANNOUNCEMENTS: false`.

---

## 3. Navigation, Auth & Shared UI Components

| File | Disaster-Specific Strings / Icons / Hardcoded Maps | CivicPulse Target |
|---|---|---|
| `src/components/AppLayout.jsx` | `"DisasterResponse"`, `"Civilian emergency portal"`, `ShieldAlert` icon, `"Live map"`, `"Incident Management"`, `"Live Map"`, `"Notifications & Audit Trail"`, `"Operations control"` | CivicPulse SVG logo, `"CivicPulse"`, `"Citizen Service Portal"` / `"Municipal Dispatch Control"`, nav labels: Citizen (`Home`, `My Reports`, `Report an Issue`, `City Map`, `City Services`, `Updates`), Admin (`Dashboard`, `Issues`, `Repair Crews`, `City Map`, `Audit Log`), theme toggle button |
| `src/App.jsx` | ErrorBoundary titles `"Failed to load My Requests"`, `"Failed to load Report Emergency"`, `"Failed to load Resources"`, `"Failed to load Incident Management"`, `"Failed to load Live Map"`, `"Failed to load Rescue Teams & Resources"`, `"Failed to load Notifications & Audit Trail"` | Keep ALL existing route paths unchanged; update ErrorBoundary titles to civic wording (`My Reports`, `Report an Issue`, `City Services`, `Issues`, `City Map`, `Repair Crews`, `Audit Log`) |
| `src/pages/LoginPage.jsx` | `ShieldAlert` icon, `"Register to report emergencies and track rescue responses."`, missing demo credentials card | CivicPulse SVG logo, `"Register to report urban issues and track municipal repairs."`, visible demo credentials (`admin@civicpulse.io`, `citizen@civicpulse.io`), theme toggle |
| `src/components/ui/Badge.jsx` | Hardcoded `PRIORITY_LABELS` (`Critical/High/Medium/Low`) and `STATUS_LABELS` (`Under review/Assigned/In progress/Resolved`) | Read labels from `src/config/domain.js` + support `sla` badge variant |
| `src/components/ui/EmptyState.jsx` | Icon-only box, ignores `src/assets/empty-*.svg` | Support `illustration="issues" | "crews" | "data"` using the 3 SVG assets |
| `src/components/ui/GlobalStatRow.jsx` | `"Shelters"`, `"Relief Supplies"`, `"Response Teams"`, `"Active Incidents"`, `"People Affected"`, `"Loading disaster metrics"`, hardcoded `#01AEFD`/`#F04438` | Civic KPI labels (`Active Issues`, `Residents Impacted`, `Repair Crews`), hide Shelters & Relief Supplies when `ENABLE_LEGACY_DISASTER_LAYERS` is `false` |

---

## 4. Citizen Portal Pages & Components

| File | Disaster-Specific Strings / Icons / Colors / Behavior | CivicPulse Target |
|---|---|---|
| `src/pages/CitizenOverview.jsx` | `DEMO_REFERENCE_REQUESTS` (`DR-1023`, `rescue`, `flooding`, `medical`, `food_water`, `shelter`, `"flooded ground-floor"`, `"oxygen cylinder"`, `"relief ration"`, `"night shelter"`) | Civic demo fallback data (`CP-1023`, `pothole`, `water_leak`, `streetlight`, `garbage`, `drain_blockage`) |
| `src/components/citizen/CitizenHero.jsx` | `"report emergencies"`, `"Report Emergency"`, `hero_rescue.png` | `"report civic issues"`, `"Report an Issue"`, CivicPulse pulse/city SVG illustration |
| `src/components/citizen/QuickActions.jsx` | `"Report Emergency"`, `"My Requests"`, `"Live Map"`, `#22C7FF` | `"Report an Issue"`, `"My Reports"`, `"City Map"`, `"Updates"` |
| `src/components/citizen/SummaryCards.jsx` | `"Total Requests"`, `"Under Review"`, `"Response in Progress"`, `"Resolved"` | `"Total Reports"`, `"Triaged"`, `"In Progress"`, `"Fixed"` |
| `src/components/citizen/RecentRequestsTable.jsx` | Hardcoded `CATEGORY_MAP` (`rescue/flooding/medical/food_water/shelter`), `"Recent Emergency Requests"`, `#DR-`, hardcoded status labels & hex colors | Use `domain.js` categories/icons/colors/status/severity labels, `"Recent Issue Reports"`, `"View all reports"` |
| `src/components/citizen/SafetyInfoCards.jsx` | `"Emergency Safety Information"`, `"During Heavy Rain"`, `"Medical Emergency"`, `"Need Shelter?"` | `"Civic Reporting Guidelines"` (Road Hazards, Streetlight & Power, Water & Drainage, Track SLA Progress) |
| `src/components/citizen/SidebarAnnouncements.jsx` | Fallback `"Heavy rainfall expected"`, `"Shelter capacity updated"` | Municipal service notices (`"Monsoon Pre-Drain Cleaning"`, `"Ward 14 Road Resurfacing"`, `"Scheduled Portal Maintenance"`) |
| `src/components/citizen/SidebarImmediateHelp.jsx` | `"Need Immediate Help?"`, `"Emergency Services (India)"` | `"Municipal Helpline & Emergency"` (1916 / PMC Civic Care + 112 life-safety note) |
| `src/components/citizen/SidebarMapPreview.jsx` | `PREVIEW_LOCATIONS` (`rescue`, `shelter`, `supplies`, `flooding`, `medical`), dark `#0B1016` icon boxes | CivicPulse categories (`pothole`, `water_leak`, `streetlight`, `drain_blockage`, `road_damage`) with `domain.js` colors |
| `src/components/citizen/IncidentDetailModal.jsx` | `#DR-`, hardcoded dark hexes `#0D151D`, `#1C2A35`, `#F4F7FA`, `"Open in My Requests"` | Theme tokens, `domain.js` labels, optional SLA status/deadline (`?.`), `"Open in My Reports"` |
| `src/pages/ReportIncident.jsx` | `"Report Emergency"`, `CATEGORIES` (`rescue`, `medical`, `food_water`, `shelter`, `other`), `LifeBuoy/HeartPulse/Utensils/Home`, `"People affected or in danger"`, `"Submit Emergency Report"`, no draggable map pin | `"Report an Issue"`, CivicPulse category chips (`pothole`, `streetlight`, `water_leak`, `garbage`, `drain_blockage`, `road_damage`, `other`) with icons, auto-geolocation + interactive Leaflet draggable pin preview, keep `POST /uploads/presign` -> PUT/POST -> `POST /incidents` flow untouched |
| `src/pages/MyRequests.jsx` | `"My emergency requests"`, `"Report emergency"`, disaster `CATEGORIES` & `STATUSES`, `#DR-1024`, `"Emergency Category"`, `"People affected"` | `"My Reports"`, `"Report an Issue"`, `domain.js` categories/status/severity labels, status timeline, optional SLA badge & countdown (`?.`), `EmptyState` SVG illustrations |
| `src/pages/CitizenResources.jsx` | `"Emergency Resources"`, `"Shelters, hospitals and relief supply centres near you"`, `TABS` (`shelter`, `hospital`, `relief_supply`), `INDIA_HELPLINES` (`NDRF`) | `"City Services"` (ward helpline numbers, municipal department contacts, "How Reporting Works" 4-step guide) with NO shelters or hospitals when `ENABLE_LEGACY_DISASTER_LAYERS` is `false` |
| `src/pages/CitizenUpdates.jsx` | `"emergency announcements"`, `"When you report an emergency"`, `"Emergency Announcements"`, `"View incident"` | `"Updates"` — unchanged in function, civic copy (`"municipal advisories"`, `"When you report an issue"`, `"Municipal Advisories"`, `"View report"`) |

---

## 5. Admin Portal Pages & Components

| File | Disaster-Specific Strings / Icons / Colors / Missing Features | CivicPulse Target |
|---|---|---|
| `src/pages/AdminDashboard.jsx` | `"Operations Dashboard"`, `"emergency trends"`, `"emergency response sectors"`, hardcoded `colors` for `rescue/medical/food_water/shelter`, `"Live Disaster Map"`, `"Rescue Teams & Stock"`, `"Security & Audit Trail"`, no `GET /stats/sla` StatCard, no Recharts category chart | Civic wording (`Dashboard`, `Municipal Issue Trends`, `City Map`, `Repair Crews`, `Audit Log`), fetch `GET /stats/sla` (hide gracefully on 404/error) and render SLA Compliance `StatCard`, Recharts category distribution BarChart using `domain.js` categories & colors |
| `src/pages/AdminIncidents.jsx` | `"Incident Management"`, `"emergency reports"`, disaster `CATEGORY_CHIPS`, hardcoded status/priority labels, no SLA countdown column/chip | `"Issues"` management, `domain.js` category/status/severity chips & labels, SLA countdown chip (`sla_deadline`, `sla_status` optional `?.`), `EmptyState` illustration |
| `src/components/admin/IncidentDetailDrawer.jsx` | Hardcoded `STATUS_LABELS`/`PRIORITY_LABELS`, `"Suggested Priority"` (`"not AI"`), `"Assign Response Team"`, `"Emergency"` copy, no SLA countdown chip | Use `domain.js` labels, `"Suggested severity"` card using `suggested_priority` breakdown, SLA countdown chip & deadline (`?.`), `"Assign Repair Crew"` |
| `src/pages/IncidentDetail.jsx` | `"Rescue Team"`, hardcoded status/priority selects, `"persons reported"`, no SLA display | Use `domain.js` labels, `"Suggested severity"`, `"Repair Crew"`, optional SLA chip (`?.`) |
| `src/components/admin/AssignTeamModal.jsx` | `"Assign Response Team"`, `"active emergencies"`, hardcoded `#01AEFD` / `#0C1117` | `"Assign Repair Crew"`, display optional `skills` & `ward` badges (`?.`), theme variables |
| `src/pages/AdminResources.jsx` | `"Rescue Teams & Resources"`, `"Free Shelter Beds"`, `"Relief Supplies"`, `"Shelters"` tabs visible, `"emergency shelters"` | `"Repair Crews"` & Fleet Vehicles; gate Shelters, Relief Supplies, and `Free Shelter Beds` StatCard behind `FEATURE_FLAGS.ENABLE_LEGACY_DISASTER_LAYERS`; show optional `skills` & `ward` on crews (`?.`); `EmptyState` crew illustration |
| `src/pages/AdminActivity.jsx` | `"Notifications & Audit Trail"`, `"Emergency Broadcast Announcements"`, `"Compose Emergency Broadcast Announcement"`, `"IMD Red Alert"`, `"Shelter / Facility"`, `"Rescue Team"` | `"Audit Log"` & Citizen Notification Log; hide Emergency Announcement composer & broadcast section behind `FEATURE_FLAGS.ENABLE_EMERGENCY_ANNOUNCEMENTS` (`false`); civic entity labels |
| `src/pages/LiveMap.jsx` & `src/components/map/*` | Hardcoded `rescue/waterlogging/flood/medical/food_water/shelter` icons/colors, `DEMO_PUNE_TEAMS` (`Rescue Team Alpha`), `DEMO_PUNE_DEPOTS`, shelter/hospital/supply/zone layers always shown, `MapLegend` shows shelters/hospitals/supplies/affected zones, no breached-issue pulsing red ring | Use `domain.js` categories/icons/colors/labels, add breached-issue pulsing red ring (`sla_status === 'breached'`), gate shelter/hospital/supply-depot/hazard-zone layers behind `FEATURE_FLAGS.ENABLE_LEGACY_DISASTER_LAYERS`, update `MapLegend` & `DetailPanel` & `IncidentCard` |
| `frontend/vite.config.js` | Missing `/stats` proxy entry | Add `'/stats': 'http://localhost:8000'` so `GET /stats/sla` works in Vite dev server |
