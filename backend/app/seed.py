"""
Database seed script for CivicPulse: Serverless Urban Issue Detection &
Municipal Dispatch Platform (Pune, India).

Data summary:
- Demo users: admin@civicpulse.io and citizen@civicpulse.io
- 8 Repair crews (response_teams & teams)
- 12 Civic incidents around Pune with mixed statuses and SLA deadlines
"""

import asyncio
import logging
from datetime import datetime, timedelta, timezone

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.auth import hash_password
from app.database import async_session
from app.domain import compute_sla_deadline
from app.models import (
    CategoryEnum,
    Incident,
    PriorityEnum,
    ResponseTeam,
    RoleEnum,
    StatusEnum,
    Team,
    TeamStatusEnum,
    TeamTypeEnum,
    User,
)

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


def _now() -> datetime:
    return datetime.now(timezone.utc)


async def seed_data(session: AsyncSession | None = None):
    owns_session = session is None
    if owns_session:
        async with async_session() as db:
            await _run_seed(db)
    else:
        await _run_seed(session)


async def _run_seed(db: AsyncSession):
    existing = await db.execute(select(User).where(User.email == "admin@civicpulse.io"))
    if existing.scalar_one_or_none():
        logger.info("[SEED] CivicPulse demo data already present; skipping.")
        return

    # 1. Demo accounts
    admin = User(
        full_name="Pune Municipal Admin",
        email="admin@civicpulse.io",
        phone="+91-20-25501000",
        password_hash=hash_password("admin123"),
        role=RoleEnum.admin,
    )
    citizen = User(
        full_name="Aarav Kulkarni",
        email="citizen@civicpulse.io",
        phone="+91-9822011223",
        password_hash=hash_password("citizen123"),
        role=RoleEnum.citizen,
    )
    db.add_all([admin, citizen])
    await db.flush()

    # 2. 8 Repair Crews
    crews_spec = [
        ("Kothrud Road & Pothole Crew", 18.5074, 73.8077, TeamStatusEnum.available, ["pothole", "road_damage"], "Kothrud", TeamTypeEnum.rescue),
        ("Baner Electrical & Streetlight Crew", 18.5590, 73.7868, TeamStatusEnum.available, ["streetlight"], "Baner", TeamTypeEnum.medical),
        ("Hinjawadi Waterworks Crew", 18.5913, 73.7389, TeamStatusEnum.busy, ["water_leak", "drain_blockage"], "Hinjawadi", TeamTypeEnum.volunteer),
        ("Aundh Drainage & Sanitation Crew", 18.5580, 73.8075, TeamStatusEnum.available, ["drain_blockage", "garbage"], "Aundh", TeamTypeEnum.volunteer),
        ("Shivajinagar Civil Works Crew", 18.5308, 73.8475, TeamStatusEnum.available, ["pothole", "road_damage"], "Shivajinagar", TeamTypeEnum.rescue),
        ("Wakad Streetlight & Power Crew", 18.5987, 73.7604, TeamStatusEnum.busy, ["streetlight"], "Wakad", TeamTypeEnum.medical),
        ("Sinhagad Road Rapid Patch Crew", 18.4775, 73.8130, TeamStatusEnum.available, ["pothole", "road_damage"], "Sinhagad Road", TeamTypeEnum.rescue),
        ("Hadapsar Solid Waste & Drain Crew", 18.5089, 73.9259, TeamStatusEnum.available, ["garbage", "drain_blockage"], "Hadapsar", TeamTypeEnum.volunteer),
    ]

    for name, lat, lon, st, skills, ward, ttype in crews_spec:
        db.add(
            ResponseTeam(
                name=name,
                latitude=lat,
                longitude=lon,
                status=st,
                contact="+91-20-25501111",
                members_count=5,
                skills=skills,
                ward=ward,
            )
        )
        db.add(
            Team(
                name=name,
                type=ttype,
                contact="+91-20-25501111",
                is_available=(st == TeamStatusEnum.available),
            )
        )

    # 3. 12 Civic Incidents around Pune
    now = _now()
    incidents_spec = [
        (CategoryEnum.pothole, PriorityEnum.critical, StatusEnum.reported, "Deep pothole near school gate on Paud Road causing two-wheeler skids", "Paud Road, Kothrud, Pune", 18.5074, 73.8077, 12, None),
        (CategoryEnum.streetlight, PriorityEnum.high, StatusEnum.under_review, "Exposed wire and no light at night along Baner main road", "Baner Road, Pune", 18.5590, 73.7868, 20, None),
        (CategoryEnum.water_leak, PriorityEnum.critical, StatusEnum.assigned, "Burst water main flooding junction near Hinjawadi Phase 1", "Hinjawadi Phase 1, Pune", 18.5913, 73.7389, 30, now + timedelta(hours=2)),
        (CategoryEnum.drain_blockage, PriorityEnum.high, StatusEnum.in_progress, "Blocked storm drain overflowing onto Aundh ITI Road", "ITI Road, Aundh, Pune", 18.5580, 73.8075, 15, now + timedelta(hours=6)),
        (CategoryEnum.road_damage, PriorityEnum.high, StatusEnum.assigned, "Road edge collapse near JM Road subway", "JM Road, Shivajinagar, Pune", 18.5262, 73.8446, 25, now - timedelta(hours=1)),
        (CategoryEnum.garbage, PriorityEnum.medium, StatusEnum.reported, "Uncollected garbage pile outside Wakad vegetable market", "Wakad Main Road, Pune", 18.5987, 73.7604, 10, None),
        (CategoryEnum.pothole, PriorityEnum.medium, StatusEnum.resolved, "Multiple potholes patched near Sinhagad Road flyover", "Sinhagad Road, Pune", 18.4775, 73.8130, 8, now - timedelta(hours=10)),
        (CategoryEnum.streetlight, PriorityEnum.low, StatusEnum.reported, "Flickering streetlight pole near Hadapsar Gadital", "Hadapsar Gadital, Pune", 18.5089, 73.9259, 4, None),
        (CategoryEnum.water_leak, PriorityEnum.medium, StatusEnum.under_review, "Continuous pipeline seepage near Koregaon Park Lane 5", "Koregaon Park, Pune", 18.5362, 73.8940, 6, None),
        (CategoryEnum.drain_blockage, PriorityEnum.critical, StatusEnum.assigned, "Open manhole and sewage overflow near Swargate bus stand", "Swargate, Pune", 18.5018, 73.8636, 40, compute_sla_deadline("drain_blockage", "critical", now)),
        (CategoryEnum.road_damage, PriorityEnum.medium, StatusEnum.resolved, "Broken speed breaker repaired on Karve Road", "Karve Road, Kothrud, Pune", 18.5030, 73.8150, 5, now - timedelta(hours=5)),
        (CategoryEnum.garbage, PriorityEnum.low, StatusEnum.under_review, "Construction debris dumped on Viman Nagar footpath", "Viman Nagar, Pune", 18.5679, 73.9143, 3, None),
    ]

    for idx, (cat, prio, st, desc, addr, lat, lon, affected, sla_dl) in enumerate(incidents_spec):
        created = now - timedelta(hours=24 - idx)
        updated = created + timedelta(hours=2) if st == StatusEnum.resolved else created
        db.add(
            Incident(
                reporter_id=citizen.id,
                category=cat,
                description=desc,
                address=addr,
                latitude=lat,
                longitude=lon,
                people_affected=affected,
                priority=prio,
                status=st,
                sla_deadline=sla_dl,
                created_at=created,
                updated_at=updated,
            )
        )

    await db.commit()
    logger.info("[SEED] Seeded CivicPulse Pune demo data: 2 users, 8 repair crews, 12 civic incidents.")


if __name__ == "__main__":
    asyncio.run(seed_data())
