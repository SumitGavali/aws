# CivicPulse API Contract

All existing route paths, AWS wiring (`/internal/triage`, `/health`, S3 presigned URLs, SQS/SNS), and existing response fields are preserved. New fields and endpoints are **additive only**.

## Health & SLA

### `GET /health`
- **Response**: `status`, `database`, `environment`, `aws_enabled` (unchanged).

### `GET /stats/sla` *(NEW)*
- **Response**:
  - `compliance_pct` (`float`): % of SLA-tracked incidents not breached
  - `avg_resolution_hours` (`float`): average hours from `created_at` to `updated_at` for resolved incidents
  - `breaches_by_category` (`dict[str, int]`): breach counts keyed by CivicPulse category
  - `total_with_sla` (`int`)
  - `total_breached` (`int`)

## Incidents (`/incidents`, `/citizen/incidents`, `/admin/incidents`)

### `POST /incidents`
- **Request**: `category` (accepts both CivicPulse: `pothole`, `streetlight`, `water_leak`, `garbage`, `drain_blockage`, `road_damage`, `other` AND legacy: `rescue`, `medical`, `food_water`, `shelter`), `description`, `address` / `location_text`, `latitude`, `longitude`, `people_affected`, `photo_key`.
- **Response (`IncidentOut`)**:
  - **Existing**: `id`, `public_code`, `tracking_code`, `reporter_id`, `category` (normalized to CivicPulse), `description`, `address`, `location_text`, `latitude`, `longitude`, `people_affected`, `priority`, `status`, `photo_key`, `triage_score`, `triage_reason`, `auto_triaged_at`, `created_at`, `updated_at`
  - **New (optional/additive)**: `sla_deadline`, `sla_status` (`on_track | at_risk | breached | null`), `category_label`, `status_label`, `priority_label`

### `POST /internal/triage`
- **Unchanged**: Route path, `X-Internal-Token` SSM header handling, and payload schema.

### `POST /admin/incidents/{incident_id}/assign`
- **Behavior**: Sets `status = "assigned"` and computes `sla_deadline` from `app/domain.py` (`SLA_HOURS_CONFIG`) if not already set.

## Repair Crews (`/response-teams`, `/teams`, `/admin/response-teams`)
- **Existing**: `id`, `name`, `latitude`, `longitude`, `status`, `contact`, `members_count`, `current_incident_id`, `created_at`
- **New (optional/additive)**: `skills` (`list[str] | null`), `ward` (`str | null`)
