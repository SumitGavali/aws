"""
Security and Audit Verification for Admin Portal:
1. Every /admin endpoint returns 401 when accessed without token.
2. Every /admin endpoint returns 403 when accessed by a citizen.
3. Every admin mutation writes an immutable row into audit_log.
4. No modification endpoints exist for audit logs (read-only audit ledger).
"""

from datetime import datetime, timezone
import pytest
from httpx import AsyncClient
from sqlalchemy import select

from app.main import app
from app.models import (
    RoleEnum,
    User,
    Incident,
    StatusEnum,
    PriorityEnum,
    CategoryEnum,
    Team,
    ResponseTeam,
    Vehicle,
    Supply,
    Place,
    Announcement,
    AuditLog,
)
from app.auth import create_access_token
from tests.conftest import async_session_test
from tests.test_api import auth_header

pytestmark = pytest.mark.asyncio


async def _create_admin(email: str = "sec.admin@disaster.io") -> str:
    async with async_session_test() as session:
        user = User(
            full_name="Sec Admin",
            name="Sec Admin",
            email=email,
            phone="+91 91111 22222",
            password_hash="testhash",
            role=RoleEnum.admin,
        )
        session.add(user)
        await session.commit()
        await session.refresh(user)
        return create_access_token({"sub": str(user.id), "role": "admin"})


async def _create_citizen(email: str = "sec.cit@disaster.io") -> str:
    async with async_session_test() as session:
        user = User(
            full_name="Sec Citizen",
            name="Sec Citizen",
            email=email,
            phone="+91 93333 44444",
            password_hash="testhash",
            role=RoleEnum.citizen,
        )
        session.add(user)
        await session.commit()
        await session.refresh(user)
        return create_access_token({"sub": str(user.id), "role": "citizen"})


def _get_admin_routes():
    """Discover all registered /admin endpoints."""
    routes = []
    for r in app.routes:
        if hasattr(r, "path") and r.path.startswith("/admin"):
            for method in r.methods:
                if method not in ("HEAD", "OPTIONS"):
                    # Replace route params with dummy values like '1'
                    concrete_path = r.path.replace("{incident_id}", "1").replace("{id}", "1")
                    routes.append((method, concrete_path, r.path))
    return routes


async def test_every_admin_route_denies_unauthenticated(client: AsyncClient):
    """Prove that every registered /admin route returns 401 without authentication."""
    admin_routes = _get_admin_routes()
    assert len(admin_routes) >= 30, f"Expected >30 admin routes, found {len(admin_routes)}"

    for method, path, template in admin_routes:
        res = await client.request(method, path)
        assert res.status_code == 401, (
            f"Expected 401 for unauthenticated {method} {template} ({path}), got {res.status_code}: {res.text}"
        )


async def test_every_admin_route_denies_citizen(client: AsyncClient):
    """Prove that every registered /admin route returns 403 when called by a citizen."""
    citizen_token = await _create_citizen()
    headers = auth_header(citizen_token)
    admin_routes = _get_admin_routes()

    for method, path, template in admin_routes:
        res = await client.request(method, path, headers=headers)
        assert res.status_code == 403, (
            f"Expected 403 for citizen accessing {method} {template} ({path}), got {res.status_code}: {res.text}"
        )


async def test_admin_mutations_create_audit_logs(client: AsyncClient):
    """Confirm audit_logs rows are created for every admin mutation."""
    admin_token = await _create_admin()
    headers = auth_header(admin_token)

    # 1. Setup initial entities in database
    async with async_session_test() as session:
        incident = Incident(
            description="Basement flooded with high water levels, 3 people need help",
            category=CategoryEnum.rescue,
            priority=PriorityEnum.high,
            status=StatusEnum.reported,
            latitude=18.5308,
            longitude=73.8475,
            address="Shivajinagar Station Road, Pune",
            created_at=datetime.now(timezone.utc),
        )
        team = Team(
            name="Pune Rescue Alpha",
            type="rescue",
            contact="+91 99999 11111",
            is_available=True,
        )
        resp_team = ResponseTeam(
            name="Pune Rescue Unit Bravo",
            status="available",
            contact="+91 99999 22222",
            members_count=6,
        )
        vehicle = Vehicle(
            name="Rescue Boat 01",
            type="boat",
            plate="MH-12-RS-0001",
            status="available",
        )
        supply = Supply(
            item="Drinking Water Gallons",
            category="water",
            quantity=100,
            unit="gallons",
            low_stock_threshold=20,
            location="Shivajinagar Depot",
        )
        shelter = Place(
            name="Shivajinagar Community Hall",
            type="shelter",
            address="Shivajinagar Road, Pune",
            latitude=18.5310,
            longitude=73.8480,
            capacity=200,
            current_occupancy=40,
            available=True,
        )
        session.add_all([incident, team, resp_team, vehicle, supply, shelter])
        await session.commit()
        await session.refresh(incident)
        await session.refresh(team)
        await session.refresh(resp_team)
        await session.refresh(vehicle)
        await session.refresh(supply)
        await session.refresh(shelter)
        inc_id = incident.id
        team_id = team.id
        resp_team_id = resp_team.id
        veh_id = vehicle.id
        sup_id = supply.id
        shl_id = shelter.id

    # Count audit logs before mutations
    async with async_session_test() as session:
        initial_audit_count = len((await session.execute(select(AuditLog))).scalars().all())

    # --- Mutation 1: Patch incident status/priority ---
    res = await client.patch(
        f"/admin/incidents/{inc_id}",
        json={"status": "under_review", "priority": "critical", "note": "Reviewed by duty officer"},
        headers=headers,
    )
    assert res.status_code == 200

    # --- Mutation 2: Assign team to incident ---
    res = await client.post(
        f"/admin/incidents/{inc_id}/assign",
        json={"team_id": team_id, "note": "Dispatching team Alpha"},
        headers=headers,
    )
    assert res.status_code == 201

    # --- Mutation 3: Assign resources to incident ---
    res = await client.post(
        f"/admin/incidents/{inc_id}/resources",
        json={
            "vehicle_ids": [veh_id],
            "supplies": [{"supply_id": sup_id, "quantity": 10}],
        },
        headers=headers,
    )
    assert res.status_code == 200

    # --- Mutation 4: Release resources from incident ---
    res = await client.post(
        f"/admin/incidents/{inc_id}/resources/release",
        headers=headers,
    )
    assert res.status_code == 200

    # --- Mutation 5: Create announcement ---
    res = await client.post(
        "/admin/announcements",
        json={"title": "Heavy Rain Alert", "message": "Stay indoors near riverbeds", "severity": "warning"},
        headers=headers,
    )
    assert res.status_code == 201
    ann_id = res.json()["id"]

    # --- Mutation 6: Deactivate announcement ---
    res = await client.patch(
        f"/admin/announcements/{ann_id}/deactivate",
        headers=headers,
    )
    assert res.status_code == 200

    # --- Mutation 7: Quick supply stock delta PATCH ---
    res = await client.patch(
        f"/admin/resources/supplies/{sup_id}",
        json={"delta": 25},
        headers=headers,
    )
    assert res.status_code == 200

    # --- Mutation 8: Quick shelter occupancy delta PATCH ---
    res = await client.patch(
        f"/admin/resources/shelters/{shl_id}",
        json={"occupancy_delta": 15},
        headers=headers,
    )
    assert res.status_code == 200

    # Verify audit_log entries
    async with async_session_test() as session:
        logs = (await session.execute(select(AuditLog).order_by(AuditLog.id.asc()))).scalars().all()
        new_logs = logs[initial_audit_count:]
        actions = [l.action for l in new_logs]
        entity_types = [l.entity_type for l in new_logs]

        # Verify that all 8 mutations were tracked in audit_log
        assert len(new_logs) >= 8, f"Expected at least 8 audit logs, got {len(new_logs)}: {actions}"
        assert "incident_updated" in actions or "status_change" in actions or any("incident" in a for a in actions)
        assert any(l.entity_type == "incident" for l in new_logs)
        assert any(l.entity_type == "announcement" for l in new_logs)
        assert any(l.entity_type == "supply" for l in new_logs)
        assert any(l.entity_type == "shelter" for l in new_logs)

        # Confirm all audit logs have actor_role = 'admin'
        for log in new_logs:
            assert log.actor_role == "admin"
            assert log.actor_id is not None
            assert log.created_at is not None


async def test_audit_log_is_immutable_no_write_routes():
    """Verify there are no POST/PUT/PATCH/DELETE routes for /admin/audit-log."""
    audit_write_routes = [
        (method, r.path)
        for r in app.routes
        if hasattr(r, "path")
        and r.path.startswith("/admin/audit-log")
        for method in r.methods
        if method in ("POST", "PUT", "PATCH", "DELETE")
    ]
    assert len(audit_write_routes) == 0, f"Found mutable audit log routes: {audit_write_routes}"
