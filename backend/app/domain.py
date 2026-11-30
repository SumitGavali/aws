"""
CivicPulse domain configuration, bidirectional category mapping, display labels,
and SLA computation helpers.
"""

from datetime import datetime, timedelta, timezone
from typing import Dict, Optional

CIVICPULSE_CATEGORIES = (
    "pothole",
    "streetlight",
    "water_leak",
    "garbage",
    "drain_blockage",
    "road_damage",
    "other",
)

LEGACY_TO_CIVIC_CATEGORY: Dict[str, str] = {
    "rescue": "road_damage",
    "medical": "streetlight",
    "food_water": "water_leak",
    "shelter": "drain_blockage",
    "other": "other",
}

CIVIC_TO_LEGACY_CATEGORY: Dict[str, str] = {
    "road_damage": "rescue",
    "pothole": "rescue",
    "streetlight": "medical",
    "water_leak": "food_water",
    "drain_blockage": "shelter",
    "garbage": "other",
    "other": "other",
}

CATEGORY_LABELS: Dict[str, str] = {
    "pothole": "Pothole",
    "streetlight": "Streetlight Outage",
    "water_leak": "Water Leak",
    "garbage": "Garbage / Dumping",
    "drain_blockage": "Drain Blockage",
    "road_damage": "Road Damage",
    "other": "Other Civic Issue",
}

STATUS_LABELS: Dict[str, str] = {
    "reported": "Reported",
    "under_review": "Triaged",
    "assigned": "Crew Dispatched",
    "in_progress": "Repair In Progress",
    "resolved": "Fixed",
    "cancelled": "Cancelled",
}

PRIORITY_LABELS: Dict[str, str] = {
    "pending": "Pending",
    "low": "Minor",
    "medium": "Standard",
    "high": "Urgent",
    "critical": "Hazard",
}

TEAM_TYPE_LABELS: Dict[str, str] = {
    "rescue": "Road & Civil Crew",
    "medical": "Electrical & Lighting Crew",
    "volunteer": "Sanitation & Drainage Crew",
}


def normalize_category(value: Optional[str]) -> str:
    """
    Accept both legacy disaster categories and CivicPulse categories on input,
    normalizing to CivicPulse categories on output.
    """
    if not value:
        return "other"
    raw = str(value).strip().lower()
    if raw in CIVICPULSE_CATEGORIES:
        return raw
    if raw in LEGACY_TO_CIVIC_CATEGORY:
        return LEGACY_TO_CIVIC_CATEGORY[raw]
    return "other"


# SLA hours by (category, priority), with fallback by priority
DEFAULT_SLA_HOURS_BY_PRIORITY: Dict[str, int] = {
    "critical": 4,
    "high": 12,
    "medium": 24,
    "low": 72,
    "pending": 48,
}

SLA_HOURS_CONFIG: Dict[tuple[str, str], int] = {
    ("pothole", "critical"): 4,
    ("pothole", "high"): 12,
    ("pothole", "medium"): 48,
    ("pothole", "low"): 96,
    ("streetlight", "critical"): 4,
    ("streetlight", "high"): 12,
    ("streetlight", "medium"): 24,
    ("streetlight", "low"): 72,
    ("water_leak", "critical"): 2,
    ("water_leak", "high"): 6,
    ("water_leak", "medium"): 24,
    ("water_leak", "low"): 48,
    ("drain_blockage", "critical"): 4,
    ("drain_blockage", "high"): 8,
    ("drain_blockage", "medium"): 24,
    ("drain_blockage", "low"): 72,
    ("road_damage", "critical"): 4,
    ("road_damage", "high"): 12,
    ("road_damage", "medium"): 36,
    ("road_damage", "low"): 72,
    ("garbage", "critical"): 6,
    ("garbage", "high"): 12,
    ("garbage", "medium"): 24,
    ("garbage", "low"): 48,
}


def get_sla_hours(category: Optional[str], priority: Optional[str]) -> int:
    cat = normalize_category(category)
    prio = (priority or "medium").strip().lower()
    return SLA_HOURS_CONFIG.get(
        (cat, prio),
        DEFAULT_SLA_HOURS_BY_PRIORITY.get(prio, 24),
    )


def compute_sla_deadline(
    category: Optional[str],
    priority: Optional[str],
    assigned_at: Optional[datetime] = None,
) -> datetime:
    base = assigned_at or datetime.now(timezone.utc)
    if base.tzinfo is None:
        base = base.replace(tzinfo=timezone.utc)
    hours = get_sla_hours(category, priority)
    return base + timedelta(hours=hours)


def compute_sla_status(
    sla_deadline: Optional[datetime],
    status: Optional[str],
    now: Optional[datetime] = None,
) -> Optional[str]:
    """
    Compute SLA status on read: 'on_track' | 'at_risk' | 'breached'.
    Returns None if no sla_deadline is set.
    """
    if sla_deadline is None:
        return None
    deadline = sla_deadline
    if deadline.tzinfo is None:
        deadline = deadline.replace(tzinfo=timezone.utc)
    current = now or datetime.now(timezone.utc)
    if current.tzinfo is None:
        current = current.replace(tzinfo=timezone.utc)

    if status in ("resolved", "cancelled"):
        return "on_track"

    remaining = (deadline - current).total_seconds()
    if remaining < 0:
        return "breached"
    if remaining <= 2 * 3600:  # within 2 hours of deadline
        return "at_risk"
    return "on_track"
