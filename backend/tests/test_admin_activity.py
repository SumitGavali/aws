"""
Tests for Admin Notifications & Audit Trail (/admin/activity):
- RBAC protection: citizen gets 403 on all admin notification and audit endpoints;
  unauthenticated gets 401; admin gets 200.
- Public GET /announcements accessible by anyone without auth.
- Announcements CRUD & broadcast lifecycle (create, list, update, deactivate, delete).
- System citizen updates listing (GET /admin/notifications/system-updates).
- Audit trail read-only ledger with search, filtering, and pagination.
"""

from datetime import datetime, timezone, timedelta
import pytest
from httpx import AsyncClient
from sqlalchemy import select

from app.models import (
    RoleEnum,
    User,
    Incident,
    StatusEnum,
    PriorityEnum,
    CategoryEnum,
    Notification,
    Announcement,
    AuditLog,
)
from app.auth import create_access_token
from tests.conftest import async_session_test
from tests.test_api import auth_header

pytestmark = pytest.mark.asyncio


async def _create_test_admin(email: str = "admin.act@disaster.io") -> str:
    async with async_session_test() as session:
        admin = User(
            full_name="Activity Ops Admin",
            name="Activity Ops Admin",
            email=email,
            phone="+91 91234 56780",
            password_hash="test_fast_hash",
            role=RoleEnum.admin,
        )
        session.add(admin)
        await session.commit()
        await session.refresh(admin)
        return create_access_token({"sub": str(admin.id), "role": "admin"})


async def _create_test_citizen(email: str = "citizen.act@disaster.io") -> str:
    async with async_session_test() as session:
        cit = User(
            full_name="Pune Citizen Reporter",
            name="Pune Citizen Reporter",
            email=email,
            phone="+91 98765 43210",
            password_hash="test_fast_hash",
            role=RoleEnum.citizen,
        )
        session.add(cit)
        await session.commit()
        await session.refresh(cit)
        return create_access_token({"sub": str(cit.id), "role": "citizen"})


# ── RBAC Tests: Citizens must get 403 on all admin endpoints ──────────

async def test_admin_activity_rbac_citizen_forbidden(client: AsyncClient):
    """
    Every admin announcement, notification, and audit endpoint MUST return:
    - 401 when unauthenticated
    - 403 when authenticated as a citizen
    """
    cit_token = await _create_test_citizen("cit.rbac@test.com")
    cit_headers = auth_header(cit_token)

    # 1. Audit Log (GET)
    resp = await client.get("/admin/audit-log")
    assert resp.status_code == 401
    resp = await client.get("/admin/audit-log", headers=cit_headers)
    assert resp.status_code == 403

    # 2. System Citizen Updates (GET)
    resp = await client.get("/admin/notifications/system-updates")
    assert resp.status_code == 401
    resp = await client.get("/admin/notifications/system-updates", headers=cit_headers)
    assert resp.status_code == 403

    # 3. Announcements List (GET)
    resp = await client.get("/admin/announcements")
    assert resp.status_code == 401
    resp = await client.get("/admin/announcements", headers=cit_headers)
    assert resp.status_code == 403

    # 4. Announcement Create (POST)
    payload = {
        "title": "Unauthorized Test Broadcast",
        "message": "Citizen should not be allowed to post this.",
        "severity": "critical",
    }
    resp = await client.post("/admin/announcements", json=payload)
    assert resp.status_code == 401
    resp = await client.post("/admin/announcements", json=payload, headers=cit_headers)
    assert resp.status_code == 403

    # 5. Announcement Update (PUT)
    resp = await client.put("/admin/announcements/1", json={"title": "Hacked"})
    assert resp.status_code == 401
    resp = await client.put("/admin/announcements/1", json={"title": "Hacked"}, headers=cit_headers)
    assert resp.status_code == 403

    # 6. Announcement Deactivate (PATCH)
    resp = await client.patch("/admin/announcements/1/deactivate")
    assert resp.status_code == 401
    resp = await client.patch("/admin/announcements/1/deactivate", headers=cit_headers)
    assert resp.status_code == 403

    # 7. Announcement Delete (DELETE)
    resp = await client.delete("/admin/announcements/1")
    assert resp.status_code == 401
    resp = await client.delete("/admin/announcements/1", headers=cit_headers)
    assert resp.status_code == 403


async def test_public_announcements_accessible_by_all(client: AsyncClient):
    """
    Public GET /announcements must be accessible without authentication,
    and also accessible by citizens.
    """
    # 1. Unauthenticated
    resp_unauth = await client.get("/announcements")
    assert resp_unauth.status_code == 200
    assert isinstance(resp_unauth.json(), list)

    # 2. Authenticated Citizen
    cit_token = await _create_test_citizen("cit.public@test.com")
    resp_cit = await client.get("/announcements", headers=auth_header(cit_token))
    assert resp_cit.status_code == 200
    assert isinstance(resp_cit.json(), list)


# ── Announcements Lifecycle & Broadcast Tests ────────────────────────

async def test_admin_announcements_crud_and_broadcast(client: AsyncClient):
    """
    Admin can create, list, update, deactivate, and delete announcements.
    Public endpoint immediately reflects active status.
    Audit log rows are recorded for every change.
    """
    admin_token = await _create_test_admin("admin.broadcast@disaster.io")
    headers = auth_header(admin_token)

    # 1. Admin creates an announcement
    payload = {
        "title": "Mutha River Water Level High Alert",
        "message": "Water discharge increased from Khadakwasla Dam. Citizens near Deccan stay alert.",
        "severity": "critical",
        "source": "Pune Flood Control Room",
    }
    create_res = await client.post("/admin/announcements", json=payload, headers=headers)
    assert create_res.status_code == 201
    ann_data = create_res.json()
    ann_id = ann_data["id"]
    assert ann_data["title"] == payload["title"]
    assert ann_data["severity"] == "critical"
    assert ann_data["is_active"] is True

    # 2. Admin lists announcements
    list_res = await client.get("/admin/announcements", headers=headers)
    assert list_res.status_code == 200
    ann_ids = [a["id"] for a in list_res.json()]
    assert ann_id in ann_ids

    # 3. Citizen sees it in public /announcements
    pub_res = await client.get("/announcements?active_only=true")
    assert pub_res.status_code == 200
    pub_titles = [a["title"] for a in pub_res.json()]
    assert payload["title"] in pub_titles

    # 4. Admin edits announcement
    update_res = await client.put(
        f"/admin/announcements/{ann_id}",
        json={"title": "Mutha River Discharge Updated to 20,000 cusecs", "severity": "warning"},
        headers=headers,
    )
    assert update_res.status_code == 200
    assert update_res.json()["title"] == "Mutha River Discharge Updated to 20,000 cusecs"
    assert update_res.json()["severity"] == "warning"

    # 5. Admin deactivates announcement
    deact_res = await client.patch(f"/admin/announcements/{ann_id}/deactivate", headers=headers)
    assert deact_res.status_code == 200
    assert deact_res.json()["is_active"] is False

    # 6. Deactivated announcement no longer in active_only public list
    pub_res_after = await client.get("/announcements?active_only=true")
    pub_titles_after = [a["title"] for a in pub_res_after.json()]
    assert "Mutha River Discharge Updated to 20,000 cusecs" not in pub_titles_after

    # 7. Admin deletes announcement
    del_res = await client.delete(f"/admin/announcements/{ann_id}", headers=headers)
    assert del_res.status_code == 200

    # 8. Verify audit log recorded rows
    audit_res = await client.get("/admin/audit-log?entity_type=announcement", headers=headers)
    assert audit_res.status_code == 200
    actions = [item["action"] for item in audit_res.json()["items"]]
    assert "announcement.created" in actions
    assert "announcement.updated" in actions
    assert "announcement.deactivated" in actions
    assert "announcement.deleted" in actions


# ── System Citizen Updates (Sent Notifications) ──────────────────────

async def test_admin_system_citizen_updates(client: AsyncClient):
    """
    Admin can inspect sent citizen updates (status changes, assignments)
    via GET /admin/notifications/system-updates.
    """
    admin_token = await _create_test_admin("admin.notifs@disaster.io")
    headers = auth_header(admin_token)

    # Seed an incident and a notification
    async with async_session_test() as session:
        cit = User(
            full_name="Kothrud Resident",
            name="Kothrud Resident",
            email="kothrud.cit@test.com",
            phone="+91 99999 88888",
            password_hash="test_fast_hash",
            role=RoleEnum.citizen,
        )
        session.add(cit)
        await session.flush()

        inc = Incident(
            public_code="DR-8801",
            tracking_code="TRK-8801",
            reporter_id=cit.id,
            category=CategoryEnum.rescue,
            description="Waterlogging near DP Road",
            address="DP Road, Kothrud",
            latitude=18.5074,
            longitude=73.8077,
            people_affected=3,
            priority=PriorityEnum.high,
            status=StatusEnum.assigned,
        )
        session.add(inc)
        await session.flush()

        notif = Notification(
            user_id=cit.id,
            incident_id=inc.id,
            type="team_assigned",
            title="Update on DR-8801: Team Assigned",
            message="A rescue team has been dispatched to your location.",
            is_read=False,
        )
        session.add(notif)
        await session.commit()

    # Query system updates
    resp = await client.get("/admin/notifications/system-updates", headers=headers)
    assert resp.status_code == 200
    data = resp.json()
    assert "items" in data
    assert data["total"] >= 1
    found = any(n["incident_code"] == "DR-8801" and n["type"] == "team_assigned" for n in data["items"])
    assert found is True


# ── Audit Trail Read-Only Ledger ─────────────────────────────────────

async def test_admin_audit_trail_search_and_read_only(client: AsyncClient):
    """
    Audit log endpoint supports search and filtering.
    Audit log table has no PUT/PATCH/DELETE endpoints.
    """
    admin_token = await _create_test_admin("admin.audit@disaster.io")
    headers = auth_header(admin_token)

    # 1. GET /admin/audit-log returns paginated list
    resp = await client.get("/admin/audit-log?limit=10", headers=headers)
    assert resp.status_code == 200
    data = resp.json()
    assert "items" in data
    assert "total" in data
    assert "page" in data

    # 2. Search filter
    search_resp = await client.get("/admin/audit-log?search=announcement", headers=headers)
    assert search_resp.status_code == 200

    # 3. Read-only verification: audit log cannot be modified or deleted
    put_resp = await client.put("/admin/audit-log/1", json={"action": "tampered"}, headers=headers)
    assert put_resp.status_code in (404, 405)

    delete_resp = await client.delete("/admin/audit-log/1", headers=headers)
    assert delete_resp.status_code in (404, 405)

