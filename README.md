# 🛡️ Cloud-Based Intelligent Disaster Management and Emergency Response Platform

An enterprise-grade, cloud-native simulation platform for emergency reporting, automated serverless triage, rescue team dispatch, and real-time operational status tracking built on AWS.

---

## 🏛️ System Architecture

```mermaid
graph TB
    subgraph Clients["Clients & Role Portals"]
        Citizen["👤 Citizen (Reporter)"]
        Admin["👮 Operations Admin"]
    end

    subgraph AWS_Cloud["AWS Cloud Infrastructure (Region: ap-south-1)"]
        subgraph WebCompute["Compute Tier (EC2 / Docker)"]
            Nginx["Nginx Reverse Proxy (Port 80)"]
            FastAPI["FastAPI Backend Application"]
            SPA["React Vite SPA Frontend"]
        end

        subgraph StorageTier["Persistence & Credentials"]
            RDS[("Amazon RDS PostgreSQL 16<br/>(Private Subnets)")]
            S3Photos[("Amazon S3 Bucket<br/>(Presigned Direct Uploads)")]
            SecretsMgr["AWS Secrets Manager<br/>(RDS Password Auto-Management)"]
            SSM["AWS SSM Parameter Store<br/>(Internal Token SecureString)"]
        end

        subgraph EventPipeline["Serverless Event-Driven Pipeline"]
            SQSMain[("Amazon SQS Main Queue<br/>(Non-blocking Buffer)")]
            SQSDLQ[("Amazon SQS Dead-Letter Queue<br/>(14-day Retention)")]
            Lambda["AWS Lambda Function<br/>(Rule-Based Auto-Triage)"]
            SNS["Amazon SNS Topic<br/>(Emergency Email Fan-Out)"]
        end

        subgraph Governance["Observability & Cost Governance"]
            CloudWatch["Amazon CloudWatch<br/>(Dashboard, Alarms, Logs)"]
            CloudTrail["AWS CloudTrail<br/>(Management Events Audit)"]
            S3Audit[("Amazon S3 Audit Bucket<br/>(90-Day Expiration)")]
            Budgets["AWS Budgets<br/>($5 Monthly Limit)"]
        end
    end

    Citizen -->|HTTP Report + Photo| Nginx
    Admin -->|Dashboard & Triage Review| Nginx
    Nginx --> SPA
    Nginx --> FastAPI

    FastAPI -->|Direct Photo Presigned URL| S3Photos
    FastAPI -->|Fetch DB Password on Boot| SecretsMgr
    FastAPI -->|Fetch Token on Boot| SSM
    FastAPI -->|Async ORM / Migrations| RDS
    FastAPI -->|Enqueue Event (Non-blocking)| SQSMain

    SQSMain -->|Batch Trigger (Size 5)| Lambda
    SQSMain -.->|MaxReceiveCount=3 Failures| SQSDLQ
    Lambda -->|Fetch Token| SSM
    Lambda -->|POST /internal/triage| Nginx
    Lambda -->|Publish Priority Alert| SNS
    FastAPI -->|Publish Status/Assignment Alert| SNS

    SNS -->|Email Notification| Admin

    FastAPI -.->|Structured JSON Logs| CloudWatch
    Lambda -.->|JSON Execution Logs| CloudWatch
    CloudWatch -.->|Metric Alarms| SNS
    CloudTrail -->|Log API Events| S3Audit
```

---

## 🧰 Technology Stack

| Layer | Technologies & Tools | Key Role |
| :--- | :--- | :--- |
| **Backend API** | Python 3.12, FastAPI, SQLAlchemy 2.0 (Async), Alembic, Pydantic v2 | High-throughput async REST API, RBAC guards, auto-migrations |
| **Relational DB** | PostgreSQL 16 (Amazon RDS) / SQLite (Local dev) | ACID incident transactions, assignments, audit logging |
| **Frontend UI** | React 19, Vite, React Router v7, Vanilla CSS Design System | Responsive dark-mode citizen and administrative portals |
| **Compute & Proxy**| Docker, Docker Compose, Nginx, Amazon EC2 (`t3.micro`) | Containerized SPA hosting, reverse proxy, login rate limiting |
| **Serverless Triage**| AWS Lambda (Python 3.12), Amazon SQS, Amazon SNS | Event-driven decoupled auto-triage and emergency alerting |
| **Storage & Secrets**| Amazon S3, AWS Secrets Manager, SSM Parameter Store | Direct presigned photo uploads, zero-secrets credential management |
| **Governance & Ops** | AWS CloudTrail, Amazon CloudWatch, AWS Budgets | Management trails, dashboards, metric alarms, cost control |
| **IaC & Automation** | AWS CloudFormation (9 templates), PowerShell 7 | 100% reproducible one-command deployment and teardown |

---

## 📚 Project Documentation Directory

| Document | Purpose & Contents |
| :--- | :--- |
| **[docs/REPORT_CONTENT.md](docs/REPORT_CONTENT.md)** | **Complete Academic Project Report**: Problem statement, objectives, service justifications, data flow walkthrough, security design, cost analysis, and syllabus unit mapping. |
| **[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)** | **Architecture & Diagrams**: Mermaid system architecture, VPC subnet network topology, and full end-to-end incident sequence diagram. |
| **[docs/SECURITY.md](docs/SECURITY.md)** | **Security & Hardening Review**: IAM least privilege matrix, network isolation, encryption at rest/transit, zero-secrets policy, Nginx hardening, and production roadmap. |
| **[docs/TESTING.md](docs/TESTING.md)** | **Testing & Verification Guide**: Full suite breakdown (36+ tests), unit rules, moto mocks, load testing procedures, and CloudFormation linting. |
| **[docs/DEMO_SCRIPT.md](docs/DEMO_SCRIPT.md)** | **10-Minute Presentation Script**: Step-by-step presentation actions, spoken script, failure injection demo, and backup plan. |
| **[docs/AWS_DEPLOY.md](docs/AWS_DEPLOY.md)** | **Manual AWS Deployment Manual**: Detailed step-by-step instructions for deploying stacks individually. |

---

## 🚀 Quick Start (Local Run - Zero Cloud Cost)

The application features full environment abstraction (`USE_AWS=false`), enabling complete local execution with in-memory AWS logging stubs.

### 1. Environment Setup
```bash
# Clone the repository
git clone https://github.com/atharvaaa10/Cloud-Based-Intelligent-Disaster-Management-and-Emergency-Response-Platform.git
cd Cloud-Based-Intelligent-Disaster-Management-and-Emergency-Response-Platform

# Copy local development configuration
cp .env.example .env
```

### 2. Backend Setup
```bash
cd backend
python -m pip install -e .

# Run database migrations
python -m alembic upgrade head

# Seed initial demo accounts, teams, and incidents
python -m app.seed

# Start FastAPI server on port 8000
python -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```
* **API Documentation**: [http://localhost:8000/docs](http://localhost:8000/docs)
* **Health Check**: [http://localhost:8000/health](http://localhost:8000/health)

### 3. Frontend Setup
```bash
cd ../frontend
npm install
npm run dev
```
Open **[http://localhost:5173](http://localhost:5173)** in your browser.

---

## 🔑 Seeded Demo Credentials

> **Role Model Architecture:** Two application roles (citizen, admin). Response teams and shelters are managed resources, not user accounts.

| Role | Email | Password | Permissions & Capabilities |
| :--- | :--- | :--- | :--- |
| **Admin** | `admin@disaster.io` | `admin123` | Full dashboard, assign teams, update priority & status, manage teams & resources, inspect audit log |
| **Citizen** | `citizen@disaster.io` | `cit123` | Report emergencies with photos, track own requests, view live map, updates & safety guidelines |

### Administrative Account Provisioning (CLI)
Admin accounts cannot be registered publicly via the citizen registration form. To provision or promote an administrator account from the command line:
```bash
python -m app.cli create-admin --email ops-admin@disaster.io --name "Lead Controller"
```

---

## 📱 Citizen Portal Features & Walkthrough

The platform includes a dedicated, privacy-preserving Citizen Portal designed for desktop and mobile devices:

1. **Home / Overview (`/citizen/overview`)**:
   - Quick "Report Emergency" action and one-tap emergency call badges (`112`, `108`, `1077`).
   - Summary statistics of citizen's own requests (Total, Active, Resolved).
   - Recent request tracker with color-coded status badges and relative time.
   - Nearest emergency shelters with distance calculation via browser geolocation.
2. **Report Incident (`/citizen/report`)**:
   - Direct emergency reporting with geolocation, category selection, and S3-presigned photo upload.
   - Non-blocking serverless queue handoff.
3. **My Requests (`/citizen/requests`)**:
   - Paginated list of reported incidents with search, status, and category filtering.
   - Interactive Detail Drawer with full timeline, assigned rescue team, and read-only priority.
   - Citizen request cancellation and note addition strictly enforced while status is `reported`.
   - Auto-polling every 30 seconds with optimistic local updates.
4. **Live Map (`/citizen/map`)**:
   - Leaflet/OpenStreetMap dark theme with Map & Satellite toggle.
   - Privacy-preserving public view: citizen sees own incidents in full detail, while other incidents appear as generalized ~500m public category markers.
   - Public shelters, hospitals, relief points, and affected disaster zones.
5. **Resources (`/citizen/resources`)**:
   - Categorized search and filters for Shelters, Hospitals, and Relief Supply points.
   - Real-time distance sorting, capacity status, click-to-call phone numbers, and directions.
   - India emergency helpline directory (`112`, `108`, `101`, `100`, `1078`, `1091`, `1098`, `14567`).
6. **Updates & Notifications (`/citizen/updates`)**:
   - Automatic incident status notifications and broadcast emergency alerts.
   - Unread badges, mark-as-read, and 30-second live auto-refresh.

### 🎬 Citizen Portal Demo Script
```text
1. Register or Log in:
   - Go to http://localhost:5173/login
   - Log in as citizen@disaster.io / cit123 (or click "Register" to create a new citizen account).
2. Overview:
   - View your personal emergency summary and nearby shelters.
   - Click "Report Emergency" or navigate to "Report".
3. Report an Incident:
   - Fill in category (e.g. Medical or Rescue), description, and upload a scene photo.
   - Submit report; observe instant redirect to your requests with SQS background triage.
4. Track Incident:
   - In "My Requests", view your incident status (initially "Reported" and priority "Pending review").
   - Click on the incident row to open the status timeline drawer. Add a supplemental note.
5. Explore Map & Resources:
   - Visit "Live Map" to view your exact incident marker alongside generalized public disaster markers.
   - Visit "Resources" to inspect nearby shelters and tap emergency helplines.
6. Verify Updates:
   - Switch to "Updates" to see real-time alert notifications when your request status transitions.
```

---

## 🛡️ Admin Portal Features & Walkthrough

The platform includes a dedicated, secure operations command center built exclusively for administrative users (`admin` role):

1. **Executive Overview (`/admin`)**:
   - Five tinted StatCards: **Total Incidents**, **Pending Reports**, **Active Emergencies**, **Resolved Cases**, and **Critical Alerts**.
   - Interactive navigation: Clicking any card opens Incident Management with the matching filter pre-applied.
   - Dark-themed **14-Day Incident Trend Chart** (Recharts) and incident category distribution.
   - **Critical Incidents Needing Attention** triage feed and 30-second live polling indicator.
2. **Incident Management & Dispatch (`/admin/incidents`)**:
   - Comprehensive incident table with search (ID, address, description), multi-facet filtering (status, priority, category, date range), and sortable columns.
   - **Right-Side Detail Drawer**: presigned incident photo preview, citizen reporter contact details, complete status timeline, and status/priority selectors.
   - **Rule-Based Priority Scoring**: deterministic transparent scoring function analyzing casualties, incident category, and high-risk keywords ("child", "trapped", "elderly"), presented as a "Suggested Priority" with breakdown that admins can accept or override.
   - **Status Transitions & Validation**: Enforces strict lifecycle (`reported` -> `under_review` -> `assigned` -> `in_progress` -> `resolved`) with a mandatory audit note on any status change.
   - **Response Team Assignment Dialog**: Assigns available rescue teams in a single atomic transaction.
3. **Live Operations Map (`/admin/map`)**:
   - Full unredacted operational map: Exact GPS coordinates and priority-coded incident markers (Critical in red, High in orange, Medium in yellow, Low in blue).
   - Multi-layer toggles: Incidents, Shelters, Hospitals, Response Teams, Supply Depots, and Affected Hazard Zones.
   - Click-to-center incident list and quick administrative actions ("Mark as responding", "Assign team").
4. **Rescue Teams & Resources Logistics (`/admin/resources`)**:
   - Top summary KPI strip: Available Teams, Vehicles in Use, Low Stock Alerts, and Free Shelter Beds.
   - Four unified tabs:
     - **Teams**: Contact details, personnel count, dispatched incident reference, and status toggles.
     - **Vehicles**: Plates, vehicle types (ambulance, boat, fire engine), operational status (`available`, `in_use`, `maintenance`), and assigned team.
     - **Supplies**: Food, water, and medical inventory, stock thresholds, locations, and quick stock `+/-` adjustments.
     - **Shelters**: Real-time capacity, active occupancy, available beds, and quick occupancy controls.
   - **Assign Resources to Incident Dialog**: Atomically dispatches a team, vehicles, and decrements supplies for an active incident in one transaction, and a release action to return them upon resolution.
5. **Notifications & Immutable Audit Trail (`/admin/activity`)**:
   - **Tab 1 (Notifications)**: Feed of citizen updates dispatched by the system, plus an **Emergency Announcement Composer** to broadcast public safety warnings across the platform.
   - **Tab 2 (Audit Trail)**: Tamper-proof, read-only audit log recording actor, action, target entity, timestamp, and before/after value changes. Search, filter by action/admin, and export to CSV.

---

### 🎬 Admin Portal Demo Script

Follow this step-by-step walkthrough to demonstrate the full disaster response lifecycle from the administrative perspective:

```text
Step 1: Admin Authentication
   - Navigate to http://localhost:5173/login
   - Log in using administrative credentials:
     * Email: admin@disaster.io
     * Password: admin123
   - Confirm redirect to the Admin Overview (/admin) with live operational telemetry.

Step 2: Review Overview & Drill Down
   - Observe the 5 StatCards (Total, Pending, Active, Resolved, Critical).
   - Click on the "Pending" StatCard.
   - Verify that you are redirected to /admin/incidents with the Status filter automatically pre-selected to "reported, under_review".

Step 3: Inspect Incident & Rule-Based Priority Scoring
   - In the Incident Management table, click on any pending incident (e.g., reported flood or rescue emergency).
   - In the right-side detail drawer:
     * View the uploaded scene photo and reporter contact details.
     * Review the "Suggested Priority" rule-based scoring card: observe the base score, keyword matches (e.g., +25 for 'trapped', +30 for 'child'), and recommended priority level.
     * Click "Accept Suggestion" or manually override the priority.

Step 4: Dispatch Response Team & Resources
   - In the detail drawer, click "Assign Team" (or click "Assign Resources" from /admin/resources).
   - Select an available rescue team (e.g., "Pune Rescue Alpha") and optional vehicles/supplies.
   - Enter dispatch instructions and confirm.
   - Observe that the incident transitions to "Assigned", the team status becomes "busy", and an assignment event is appended to the incident timeline.

Step 5: Progress & Resolve Incident
   - Update the status selector to "In Progress" with note "Rescue operations initiated on site". Click "Save Changes".
   - Once rescue is complete, update the status selector to "Resolved" with note "All 3 trapped civilians safely evacuated to community shelter".
   - Confirm that the incident status updates to "Resolved" and assigned resources are released back to available pools.

Step 6: Verify Citizen Notification
   - Navigate to /admin/activity -> Tab 1 ("Citizen Updates").
   - Confirm that automated notifications for the incident's status transitions ("reported -> under_review -> assigned -> in_progress -> resolved") were successfully dispatched to the reporting citizen.
   - (Optional: Log in as citizen@disaster.io in an incognito window and check /citizen/updates to see the notifications).

Step 7: Inspect Immutable Audit Trail
   - In /admin/activity, click Tab 2 ("Audit Trail").
   - Verify that every administrative action taken above is permanently recorded:
     * Actor: admin@disaster.io
     * Action types: incident_updated, incident_team_assigned, resources_assigned, resources_released
     * Target: Incident ID, Team ID, Supply ID
     * Details: Full before-and-after attribute diffs and timestamp.
   - Test the Search box and Action Type filter (e.g. filter by "incident_updated").
   - Click "Export CSV" to download the compliance audit ledger.
```


---

## ☁️ One-Command AWS Deployment (Phase 4)

All infrastructure is provisioned through modular CloudFormation templates within **AWS Free Tier** limits ($0.00 / month).

### Preflight Check
```powershell
powershell -File scripts/preflight.ps1 -Region ap-south-1
```

### Automated Full Deployment
```powershell
powershell -File scripts/deploy.ps1 -AlertEmail "your-email@example.com" -Region ap-south-1
```
The script automatically:
1. Validates or generates the SSM Parameter Store internal secret token.
2. Builds the Lambda deployment package (`scripts/build_lambda.py`).
3. Deploys all 10 CloudFormation stacks in exact dependency order.
4. Uploads `lambda.zip` to the dedicated S3 bucket.
5. Prints your live web application URL and CloudWatch Dashboard link.

### Automated Teardown
```powershell
powershell -File scripts/teardown.ps1 -Region ap-south-1
```

---

## 🧪 Automated Testing & Verification

Run the entire automated test suite (134+ tests):
```bash
# Run pytest unit and integration tests (auth, RBAC, triage, moto SQS/SNS, audit logging)
python -m pytest backend/tests -v

# Run CloudFormation linter on all 9 templates (0 errors, 0 warnings)
cfn-lint infra/*.yaml

# Test frontend production bundle build
npm --prefix frontend run build
```

---

## 👥 Project Team

* **Course**: Cloud Computing  
* **Academic Year**: 2026–2027  
* **Repository**: [GitHub Repository](https://github.com/atharvaaa10/Cloud-Based-Intelligent-Disaster-Management-and-Emergency-Response-Platform.git)  
* **Team Members**:
  * *Atharva* — Project Lead & Cloud Architecture
  * *(Team Member 2)* — Backend & Serverless Pipeline
  * *(Team Member 3)* — Frontend UI & Integration
