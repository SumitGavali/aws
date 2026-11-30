# Backend Audit & CivicPulse Re-Skin Plan

Audit of `backend/` for disaster-specific terminology prior to re-skinning as **CivicPulse: Serverless Urban Issue Detection & Municipal Dispatch Platform**.

## 1. Categories & Enums (`app/models.py`, `app/schemas.py`)
- `CategoryEnum`: `rescue`, `medical`, `food_water`, `shelter`, `other`
  - CivicPulse targets: `pothole`, `streetlight`, `water_leak`, `garbage`, `drain_blockage`, `road_damage`, `other`
  - Strategy: Add `app/domain.py` with bidirectional mapping + display labels; accept both old and new values on input, normalize to new values on output. Add one Alembic migration to widen any DB enum/check constraint if needed.
- `StatusEnum`: `reported`, `under_review`, `assigned`, `in_progress`, `resolved`, `cancelled`
  - Stored values unchanged; display labels mapped in `app/domain.py`:
    - `reported` -> `"Reported"`
    - `under_review` -> `"Triaged"`
    - `assigned` -> `"Crew Dispatched"`
    - `in_progress` -> `"Repair In Progress"`
    - `resolved` -> `"Fixed"`
    - `cancelled` -> `"Cancelled"`
- `PriorityEnum`: `pending`, `low`, `medium`, `high`, `critical`
  - Stored values unchanged; display labels mapped in `app/domain.py`:
    - `critical` -> `"Hazard"`
    - `high` -> `"Urgent"`
    - `medium` -> `"Standard"`
    - `low` -> `"Minor"`
    - `pending` -> `"Pending"`
- `TeamTypeEnum`: `rescue`, `medical`, `volunteer` (keep stored values; add display labels for repair crews).

## 2. Priority Scoring Keywords (`app/scoring.py`, `app/triage.py`)
- `app/scoring.py`: `CRITICAL_KEYWORDS` (`child`, `trapped`, `drowning`, `fire`, `explosion`, etc.) and `WARNING_KEYWORDS` (`flood`, `injured`, `short circuit`, etc.), plus category weights for `rescue`, `fire`, `medical`, `waterlogging`, `flood`, `shelter`, `food_water`.
- `app/triage.py`: `CATEGORY_WEIGHTS`, `CRITICAL_KEYWORDS`, `VULNERABILITY_KEYWORDS`, `URGENCY_KEYWORDS`.
- Plan: Rewrite keywords for civic issues (`exposed wire`, `near school`, `main road`, `deep`, `flooding`, `accident`, `no light at night`, `open manhole`, `water main`, etc.) while preserving function signatures and return structures.

## 3. Response Teams -> Repair Crews (`app/models.py`, `app/schemas.py`, `app/routers/response_teams.py`, `app/routers/teams.py`, `app/routers/admin.py`)
- Model/table `ResponseTeam` / `response_teams` kept intact.
- Display names, docstrings, and messages updated to "repair crew".
- Add nullable `skills` and `ward` columns in one new Alembic migration and expose as optional response fields.

## 4. Notifications & SNS/Email Text (`app/services/notification_service.py`, `app/aws_services.py`)
- `STATUS_LABELS` and `STATUS_MESSAGES` reference "emergency report", "operations team", "response team", "Response operations".
- `aws_services.py` SNS stub/publish messages reference disaster/emergency wording.
- Plan: Update to civic wording (issue type, location link, severity, SLA due time) without changing topic usage or publish call sites.

## 5. Seed Data (`app/seed.py`)
- Currently seeds disaster-response incidents, response teams, shelters/hospitals/relief_supply places, and `resqcloud` demo accounts.
- Plan: Rewrite `app/seed.py` with 12 civic incidents around Pune (mixed statuses, optional photos), 8 repair crews, and demo accounts `admin@civicpulse.io` / `citizen@civicpulse.io`.

## 6. Docstrings & App Metadata (`app/main.py`, `app/config.py`, routers)
- Title/descriptions reference "ResQCloud" / "Disaster Management". Update user-facing strings to CivicPulse while keeping all route paths, AWS wiring, and existing response fields intact.
