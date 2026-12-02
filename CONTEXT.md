# CivicPulse — Master AI & Developer Context (`CONTEXT.md`)

> **Use this file as the single source of truth when prompting an AI coding agent or onboarding a teammate to implement the AWS services, fix remaining integration gaps, and complete the full platform.**

**Project:** CivicPulse — Serverless Urban Issue Detection & Municipal Dispatch Platform *(re-skinned from ResQCloud)*  
**Target Region / City Context:** Pune, Maharashtra, India (`ap-south-1` primary AWS region)  
**Current State:**
* ✅ **Frontend (`frontend/`)**: Complete CivicPulse rebrand, light-first design system + dark toggle, domain mapping, SLA indicators, Citizen & Admin portals, empty-state SVGs, Vite production build & Playwright route verification passing (`0` errors on both old and new API response shapes).
* ✅ **Core Backend (`backend/`)**: FastAPI + async SQLAlchemy running locally (`USE_AWS=false`, SQLite/Postgres), additive CivicPulse endpoints (`GET /stats/sla`), `app/domain.py`, `app/scoring.py`, `app/seed.py` (`@civicpulse.io` demo users, 8 repair crews, 12 Pune issues).
* ⏳ **AWS Services & Deployment Wiring (`aws_services.py`, `lambda/`, `infra/`, `scripts/`, `nginx.conf`, `docker-compose.prod.yml`)**: Scaffolded from the legacy disaster-response phase and **not yet connected or updated to CivicPulse** — this document tells you *exactly* what is implemented, what has drifted, and what to complete.

---

## 1. Repository Architecture Map

```text
aws/
├── frontend/                     # React 19 + Vite + React Router v7 + Leaflet + Recharts (COMPLETE)
│   ├── src/config/domain.js      # Centralized CivicPulse categories, labels, SLA helpers, feature flags
│   ├── src/styles/tokens.css     # Light-first CivicPulse theme tokens + [data-theme="dark"]
│   ├── src/api.js                # Fetch client + Bearer JWT + presigned S3 / local direct upload flow
│   └── nginx.conf                # ⚠️ Needs route updates for CivicPulse API paths before prod Docker deploy
├── backend/                      # FastAPI + Async SQLAlchemy 2.0 + Alembic + Pydantic v2
│   ├── app/
│   │   ├── main.py               # App lifespan, CORS, routers, /health, GET /stats/sla
│   │   ├── config.py             # Pydantic BaseSettings (.env / AWS env vars)
│   │   ├── domain.py             # CivicPulse categories, legacy normalization, SLA calculation
│   │   ├── models.py             # SQLAlchemy models (⚠️ note users.sla_deadline mismatch vs 0008 migration)
│   │   ├── schemas.py            # Additive schemas (sla_deadline, sla_status, skills, ward)
│   │   ├── scoring.py            # CivicPulse rule-based score breakdown (sync admin suggestion)
│   │   ├── triage.py             # CivicPulse triage scoring (⚠️ out of sync with lambda/triage.py)
│   │   ├── aws_services.py       # boto3 S3/SQS/SNS integrations + USE_AWS=false stubs
│   │   ├── services/
│   │   │   └── storage_service.py # LocalStorage vs S3Storage factory (USE_AWS flag)
│   │   └── routers/
│   │       ├── uploads.py        # POST /uploads/presign, POST /uploads/direct, GET /uploads/{key}
│   │       ├── incidents.py      # CRUD + SQS enqueue on POST /incidents + /incidents/photo-upload-url
│   │       └── internal.py       # POST /internal/incidents/{id}/triage (X-Internal-Token)
│   ├── alembic/versions/         # 0001_initial .. 0008_civicpulse
│   └── tests/                    # pytest suite (test_api.py, test_phase3.py, test_civicpulse.py, etc.)
├── lambda/                       # AWS Lambda SQS consumer (needs CivicPulse sync)
│   ├── lambda_function.py        # SQS partial-batch handler -> POST /internal/incidents/{id}/triage -> SNS
│   └── triage.py                 # ⚠️ Still has legacy disaster categories/keywords (must match backend/app/triage.py)
├── infra/                        # 9 CloudFormation templates (Free-Tier scoped)
│   ├── network.yaml              # VPC 10.0.0.0/16, 1 public + 2 private subnets, IGW, SGs
│   ├── storage.yaml              # Private S3 bucket + SSE-S3 AES256 + CORS (PUT/GET/HEAD) + 90d lifecycle
│   ├── database.yaml             # RDS PostgreSQL 16 (db.t3.micro, private subnets) + Secrets Manager
│   ├── messaging.yaml            # SQS main queue + DLQ (14d retention, maxReceiveCount=3) + SNS topic
│   ├── audit.yaml                # CloudTrail + S3 audit bucket
│   ├── budget.yaml               # AWS Budgets $5/mo limit
│   ├── compute.yaml              # EC2 t3.micro + EIP + IAM Role + Docker/Nginx bootstrap
│   ├── lambda.yaml               # Lambda Python 3.12 + SQS EventSourceMapping + IAM
│   └── monitoring.yaml           # CloudWatch Dashboard + Alarms
├── scripts/                      # PowerShell deployment & verification automation
│   ├── preflight.ps1
│   ├── deploy.ps1
│   ├── build_lambda.py
│   └── teardown.ps1
├── docs/                         # API_CONTRACT.md, FRONTEND_CHANGES.md, BACKEND_CHANGES.md, AWS_DEPLOY.md, etc.
├── docker-compose.yml            # Local PostgreSQL 15 container
└── docker-compose.prod.yml       # EC2 production compose (backend + nginx frontend)
```

---

## 2. Hard Contracts (Do NOT Break These)

Any changes made to backend or AWS services **must preserve compatibility** with the finished frontend ([docs/API_CONTRACT.md](file:///c:/Users/Harsh%20Gupta/aws/docs/API_CONTRACT.md)):

1. **Auth & Roles**:
   * Two roles only: `citizen`, `admin`.
   * Seeded login credentials: `citizen@civicpulse.io` / `citizen123` and `admin@civicpulse.io` / `admin123`.
   * Citizens can **never** set `priority` or `status` on `POST /incidents`; backend forces `reported` and `pending`/`medium` until auto-triage or admin update.
2. **Categories & Additive Compatibility**:
   * Canonical CivicPulse categories: `pothole`, `streetlight`, `water_leak`, `garbage`, `drain_blockage`, `road_damage`, `other`.
   * Legacy inputs (`rescue`, `medical`, `food_water`, `shelter`) are accepted and normalized via `backend/app/domain.py`.
   * Additive incident fields: `sla_deadline`, `sla_status` (`on_track` | `at_risk` | `breached` | `met` | `none`), `category_label`, `status_label`, `priority_label`.
   * Additive team fields: `skills`, `ward`.
   * SLA stats endpoint: `GET /stats/sla` returns `{ compliance_pct, avg_resolution_hours, breaches_by_category, total_with_sla, total_breached }`.
3. **Photo Upload Flow (S3 Presigned & Local Dual-Mode)**:
   * Browser calls `POST /uploads/presign` with `{ content_type, incident_id? }`.
   * When `USE_AWS=false`: `StorageService` (`LocalStorage`) returns `{ method: "POST", upload_url: "/uploads/direct", photo_key, fields: { key } }`.
   * When `USE_AWS=true`: `StorageService` (`S3Storage`) returns `{ method: "PUT", upload_url: "<presigned S3 URL>", photo_key, fields: {} }`. Browser executes HTTP `PUT` directly to S3 with `Content-Type` header matching the presign request, then passes `photo_key` to `POST /incidents`.
   * Viewing photos calls `GET /incidents/{id}/photo` (returns presigned S3 GET URL when `USE_AWS=true`, or local `/uploads/{photo_key}` URL when `USE_AWS=false`).
4. **Allowed Upload Types & Limit**: `image/jpeg`, `image/png`, `image/webp`; max `5 MB`.
5. **Internal Triage Webhook Security**:
   * `POST /internal/incidents/{incident_id}/triage` requires header `X-Internal-Token` matching `INTERNAL_TOKEN` (constant-time `hmac.compare_digest`), idempotent on retries, and never overrides a priority already manually set by an admin.

---

## 3. Target AWS Event-Driven Flow (When `USE_AWS=true`)

```text
1. Photo Upload (Direct Browser <-> S3)
   Browser --POST /uploads/presign--> FastAPI --boto3 presign--> S3 URL
   Browser --PUT (binary image)-----> Amazon S3 (private bucket, Block Public Access ON, CORS PUT/GET)

2. Issue Submission & Async Decoupling (API <-> RDS <-> SQS)
   Browser --POST /incidents--------> FastAPI
                                        ├─> Saves Incident + sla_deadline in Amazon RDS (PostgreSQL 16)
                                        ├─> Sends JSON event to Amazon SQS (non-blocking; failures logged, never fail HTTP 201)
                                        └─> Returns HTTP 201 immediately

3. Serverless Auto-Triage & Alerting (SQS -> Lambda -> FastAPI -> SNS)
   SQS Event Source Mapping (BatchSize=5, ReportBatchItemFailures)
     --> AWS Lambda (lambda/lambda_function.py + lambda/triage.py)
           ├─> Scores priority (critical / high / medium / low) deterministically
           ├─> Reads INTERNAL_TOKEN from env or AWS SSM Parameter Store SecureString
           ├─> POST {API_BASE_URL}/internal/incidents/{id}/triage (X-Internal-Token header)
           └─> Publishes email/alert payload to Amazon SNS Topic (CivicPulse alerts)

4. Dispatch Updates & SLA Monitoring
   Admin updates status / assigns repair crew --> FastAPI updates RDS & calls aws_services.notify_status_change() -> SNS
   CloudWatch monitors SQS DLQ depth, queue age (> 5m), Lambda errors, RDS CPU, EC2 status checks -> SNS Alarms
```

---

## 4. Exact Gaps & Bugs to Fix Before AWS Launch

> These exact discrepancies were identified directly in the current repository and **must be resolved** when completing the AWS integration:

### A. Critical Code Mismatches
1. **Sync `lambda/triage.py` with `backend/app/triage.py` (Breaking Test & Triage Drift)**:
   * `backend/tests/test_phase3.py` enforces **`test_triage_modules_are_identical`** (byte-for-byte identity between `backend/app/triage.py` and `lambda/triage.py`).
   * Currently, `backend/app/triage.py` uses CivicPulse categories/keywords (`road_damage`, `water_leak`, `drain_blockage`, `streetlight`, `pothole`, `garbage`, `exposed wire`, `open manhole`, `water main`, etc.), while `lambda/triage.py` still contains the old disaster-only dictionary (`rescue`, `medical`, `food_water`, `shelter` with `drowning`, `trapped`, `fire`, etc.).
   * **Action**: Copy `backend/app/triage.py` -> `lambda/triage.py` so they are byte-for-byte identical, and update any outdated unit tests in `backend/tests/test_phase3.py` if legacy assertions conflict with CivicPulse weights/keywords while keeping legacy category compatibility tests green.

2. **Fix `User.sla_deadline` ORM vs Alembic `0008_civicpulse` Mismatch**:
   * Currently, `backend/app/models.py` includes `sla_deadline` on `User` (causing `alembic upgrade head` + `python -m app.seed` to fail with `no such column: users.sla_deadline` because `0008_civicpulse.py` only adds `sla_deadline` to `incidents`).
   * Local verification only worked by initializing tables via `Base.metadata.create_all` rather than Alembic migrations.
   * **Action**: Inspect `backend/app/models.py` and `backend/alembic/versions/0008_civicpulse.py`: remove `sla_deadline` from `User` (if unintended—it only belongs on `Incident`) OR add a clean Alembic migration/fix so `alembic upgrade head && python -m app.seed` succeeds cleanly on **both** SQLite and PostgreSQL/RDS.

3. **Fix `frontend/nginx.conf` API Routing for Production Docker/EC2**:
   * Currently, line 63 of `frontend/nginx.conf` only proxies `^/(api/)?(auth|incidents|teams|resources|admin|health)`.
   * Missing API proxy prefixes used by the app: **`uploads`**, **`notifications`**, **`announcements`**, **`places`**, **`response-teams`**, **`citizen`**, **`map`**, **`stats`**.
   * Beware of SPA HTML routes (`/admin`, `/admin/incidents`, `/citizen`, `/citizen/map`, etc.) vs JSON API endpoints (`/admin/overview`, `/admin/incidents`, `/citizen/overview`, `/map/public`, `/stats/sla`). Mirror the Vite dev proxy behavior in Nginx (serve `index.html` when `Accept` contains `text/html`, otherwise proxy to `http://backend:8000`) or prefix API routes cleanly. Also add `connect-src` allowance for the S3 bucket URL (`https://*.amazonaws.com`) if CSP blocks direct S3 `PUT` in production!

4. **Pass `INTERNAL_TOKEN` in `docker-compose.prod.yml` and Verify Production Env**:
   * `docker-compose.prod.yml` currently omits `INTERNAL_TOKEN=${INTERNAL_TOKEN}` on the `backend` service. Ensure `ENV=production` validation in `backend/app/config.py` passes with injected secrets from `infra/compute.yaml` UserData (Secrets Manager `DATABASE_URL`, strong `SECRET_KEY`, SSM `INTERNAL_TOKEN`, `S3_BUCKET_NAME`, `SQS_QUEUE_URL`, `SNS_TOPIC_ARN`, `CORS_ORIGINS`).

### B. Rebrand & AWS Polish Tasks
5. **Update Lambda & Backend SNS/Log Strings to CivicPulse**:
   * In `lambda/lambda_function.py`: update `User-Agent` (`CivicPulse-Lambda-Triage/1.0`), SNS subjects (`[CRITICAL CIVIC HAZARD]`, `[CivicPulse Alert]`), and alert email body copy ("municipal dispatch dashboard" / "repair crew").
   * In `backend/app/aws_services.py`: update `notify_status_change()` subject (`[CivicPulse] Issue #...`) and body to reflect CivicPulse terminology and optionally include `sla_deadline` / map link (`docs/BACKEND_CHANGES.md`).

6. **Verify S3 Bucket Usage & Photo Upload Path**:
   * `infra/storage.yaml` sets bucket name `disaster-response-photos-${AWS::AccountId}-${AWS::Region}` with `AllowedMethods: PUT, GET, HEAD` and `AllowedOrigin: !Ref AllowedOrigin`. When deploying, pass the actual frontend origin (e.g., `http://<EC2_EIP>` or domain, or `*` during testing).
   * Test the real end-to-end presign -> browser `PUT` -> S3 object exists -> `GET /incidents/{id}/photo` presigned `GET` renders `<img>` cleanly in `IncidentImage.jsx`.

7. **Verify `infra/*.yaml` & `scripts/` Parameters**:
   * Note `infra/compute.yaml` defaults `GitRepoUrl` to `https://github.com/atharvaaa10/Cloud-Based-Intelligent-Disaster-Management-and-Emergency-Response-Platform.git` — update this parameter/default to your active repository URL and branch before running `compute.yaml` / `deploy.ps1`.
   * Check whether stack/resource names (`disaster-*` vs `civicpulse-*`) should stay as-is (fastest path with existing scripts) or be renamed consistently across all 9 `infra/*.yaml` files + `scripts/*.ps1` + `lambda/lambda_function.py` (`INTERNAL_TOKEN_PARAM_NAME`).

8. **Optional Value-Add Completion (SLA Breach Monitor / CI / HTTPS)**:
   * **Scheduled SLA Escalation**: Add an EventBridge Scheduler (e.g., every 15 mins) invoking a small SLA check Lambda or internal backend endpoint (`POST /internal/sla-check`) to publish SNS alerts when open incidents pass `sla_deadline`.
   * **HTTPS / Custom Domain (Optional)**: Put CloudFront or an ALB/Caddy TLS terminator in front of EC2 `:80` if geolocation API (`navigator.geolocation` in `ReportIncident.jsx`) is tested over a public non-`localhost` origin (modern browsers require HTTPS for `navigator.geolocation` on non-localhost hosts).

---

## 5. Step-by-Step Implementation Checklist for the AI Agent

Follow this exact order to finish the project cleanly:

1. **Fix Backend & Parity Blockers**:
   * [ ] Resolve `User.sla_deadline` between `backend/app/models.py` and `backend/alembic/versions/0008_civicpulse.py`, then verify `alembic upgrade head && python -m app.seed` passes from a fresh database.
   * [ ] Sync `backend/app/triage.py` <-> `lambda/triage.py` (byte-for-byte identical) and update `lambda/lambda_function.py` + `backend/app/aws_services.py` alert copy to CivicPulse.
   * [ ] Run full backend test suite: `python -m pytest backend/tests -v` (ensure all 34+ tests pass, including `moto` S3/SQS/SNS tests and `test_civicpulse.py`).

2. **Fix Production Container & Nginx Config**:
   * [ ] Update `frontend/nginx.conf` so all API routes (`auth`, `incidents`, `uploads`, `notifications`, `announcements`, `places`, `response-teams`, `teams`, `resources`, `admin`, `citizen`, `map`, `stats`, `internal`, `health`) proxy properly while HTML browser refreshes fall back to `/index.html`, and allow S3 URLs in CSP (`connect-src` / `img-src`).
   * [ ] Add `INTERNAL_TOKEN=${INTERNAL_TOKEN}` to `docker-compose.prod.yml` and test `docker compose -f docker-compose.prod.yml up --build` locally.

3. **Configure & Deploy AWS Services**:
   * [ ] Ensure AWS CLI v2 (`aws sts get-caller-identity`) is configured for `ap-south-1` (or chosen region).
   * [ ] Update `GitRepoUrl` (and optionally stack/resource tags) in `infra/compute.yaml` / `scripts/deploy.ps1`.
   * [ ] Validate templates: `cfn-lint infra/*.yaml`.
   * [ ] Run preflight & dry run:
     ```powershell
     powershell -File scripts/preflight.ps1 -Region ap-south-1
     powershell -File scripts/deploy.ps1 -AlertEmail "your-email@example.com" -Region ap-south-1 -WhatIf
     ```
   * [ ] Deploy stacks (via `scripts/deploy.ps1` or step-by-step per `docs/AWS_DEPLOY.md`) and **confirm the SNS email subscription**.
   * [ ] Verify `scripts/build_lambda.py` packages `lambda/lambda_function.py` + updated `lambda/triage.py` and deploys to `disaster-lambda` with SQS trigger enabled and `API_BASE_URL` pointing to the EC2 EIP.

4. **End-to-End Live AWS Verification**:
   * [ ] Run `alembic upgrade head` + `python -m app.seed` against RDS inside the EC2 backend container.
   * [ ] Verify `GET http://<EC2_EIP>/health` returns `aws_enabled: true`, `database: connected`.
   * [ ] Log in as `citizen@civicpulse.io` on the live frontend, submit an issue **with a photo** (`pothole` / `road_damage` with `"exposed wire near school"`), verify:
     1. Direct S3 upload (`PUT` 200 to S3 presigned URL).
     2. `POST /incidents` returns HTTP 201 immediately and pushes to SQS.
     3. Lambda consumes SQS message, calls `POST /internal/incidents/{id}/triage` (CloudWatch Logs show `triage_calculated` + `api_triage_applied`), updates priority/score in RDS, and sends SNS email.
     4. Photo renders via presigned S3 GET URL on `My Reports` and `Admin -> Issues`.
     5. Assigning a Repair Crew as `admin@civicpulse.io` sends an SNS status update email and logs an audit entry.
   * [ ] Run `cd frontend && npm run build && npm run lint`.

---

## 6. Key Local Commands Reference

* **Backend Local Setup & Run (`USE_AWS=false`)**:
  ```powershell
  cd backend
  .\.venv\Scripts\Activate.ps1
  python -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
  ```
* **Frontend Local Run (`http://localhost:5173`)**:
  ```powershell
  cd frontend
  npm run dev
  ```
* **Run Tests & Checks**:
  ```powershell
  python -m pytest backend\tests -v
  npm --prefix frontend run build
  npm --prefix frontend run lint
  cfn-lint infra\*.yaml
  ```
