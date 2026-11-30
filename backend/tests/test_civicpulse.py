import pytest
from httpx import AsyncClient

from app.domain import normalize_category
from app.scoring import calculate_rule_based_priority


async def _get_citizen_token(client: AsyncClient, email: str = "civic_test@civicpulse.io") -> str:
    await client.post(
        "/auth/register",
        json={
            "full_name": "Civic Tester",
            "email": email,
            "password": "password123",
            "phone": "+919822000001",
        },
    )
    login_resp = await client.post(
        "/auth/login",
        json={"email": email, "password": "password123"},
    )
    assert login_resp.status_code == 200, login_resp.text
    return login_resp.json()["access_token"]


@pytest.mark.asyncio
async def test_legacy_category_accepted_and_normalized(client: AsyncClient):
    """(a) Old-style categories from Lambda/legacy clients are accepted and normalized."""
    token = await _get_citizen_token(client, "legacy_test@civicpulse.io")
    resp = await client.post(
        "/incidents",
        headers={"Authorization": f"Bearer {token}"},
        json={
            "category": "rescue",
            "description": "Deep road collapse near school on main road",
            "address": "Paud Road, Kothrud, Pune",
            "latitude": 18.5074,
            "longitude": 73.8077,
            "people_affected": 5,
        },
    )
    assert resp.status_code == 201, resp.text
    data = resp.json()
    # Normalized to CivicPulse category
    assert data["category"] == "road_damage"
    # Existing response fields unchanged
    for field in ("id", "public_code", "tracking_code", "description", "address", "priority", "status", "created_at", "updated_at"):
        assert field in data
    # New additive display/SLA fields present
    assert data["category_label"] == "Road Damage"
    assert data["status_label"] == "Reported"
    assert "sla_status" in data


@pytest.mark.asyncio
async def test_new_civic_category_and_sla_stats(client: AsyncClient):
    """New CivicPulse categories work and GET /stats/sla returns expected structure."""
    token = await _get_citizen_token(client, "new_cat_test@civicpulse.io")
    resp = await client.post(
        "/incidents",
        headers={"Authorization": f"Bearer {token}"},
        json={
            "category": "pothole",
            "description": "Large pothole causing traffic slowdown near school",
            "address": "Baner Road, Pune",
            "latitude": 18.5590,
            "longitude": 73.7868,
            "people_affected": 3,
        },
    )
    assert resp.status_code == 201, resp.text
    assert resp.json()["category"] == "pothole"

    sla_resp = await client.get("/stats/sla")
    assert sla_resp.status_code == 200, sla_resp.text
    sla_data = sla_resp.json()
    assert "compliance_pct" in sla_data
    assert "avg_resolution_hours" in sla_data
    assert "breaches_by_category" in sla_data


def test_civic_priority_scoring_keywords():
    """Rule-based priority scoring recognizes civic keywords and preserves return shape."""
    res = calculate_rule_based_priority(
        people_affected=10,
        category="streetlight",
        description="Exposed wire and no light at night near school on main road",
        address="Kothrud, Pune",
    )
    assert res["suggested_priority"] in ("critical", "high", "medium", "low")
    assert "score" in res and "max_score" in res and "breakdown" in res
    matched = res["breakdown"]["matched_keywords"]
    assert "exposed wire" in matched
    assert "near school" in matched
    assert "main road" in matched
    assert normalize_category("food_water") == "water_leak"
