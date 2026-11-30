// Centralized CivicPulse domain configuration, labels, icons, colors, and feature flags.

export const FEATURE_FLAGS = {
  ENABLE_LEGACY_DISASTER_LAYERS: false,
  ENABLE_EMERGENCY_ANNOUNCEMENTS: false,
};

export const LEGACY_TO_CIVIC_CATEGORY = {
  rescue: 'road_damage',
  medical: 'streetlight',
  food_water: 'water_leak',
  shelter: 'drain_blockage',
  other: 'other',
};

export const CATEGORIES = {
  pothole: {
    key: 'pothole',
    label: 'Pothole',
    icon: '🕳️',
    color: '#d97706',
    bg: 'rgba(217, 119, 6, 0.12)',
  },
  streetlight: {
    key: 'streetlight',
    label: 'Streetlight Outage',
    icon: '💡',
    color: '#eab308',
    bg: 'rgba(234, 179, 8, 0.12)',
  },
  water_leak: {
    key: 'water_leak',
    label: 'Water Leak',
    icon: '💧',
    color: '#0284c7',
    bg: 'rgba(2, 132, 199, 0.12)',
  },
  garbage: {
    key: 'garbage',
    label: 'Garbage / Dumping',
    icon: '🗑️',
    color: '#65a30d',
    bg: 'rgba(101, 163, 13, 0.12)',
  },
  drain_blockage: {
    key: 'drain_blockage',
    label: 'Drain Blockage',
    icon: '🌊',
    color: '#0f766e',
    bg: 'rgba(15, 118, 110, 0.12)',
  },
  road_damage: {
    key: 'road_damage',
    label: 'Road Damage',
    icon: '🚧',
    color: '#ea580c',
    bg: 'rgba(234, 88, 12, 0.12)',
  },
  other: {
    key: 'other',
    label: 'Other Civic Issue',
    icon: '📍',
    color: '#64748b',
    bg: 'rgba(100, 116, 139, 0.12)',
  },
};

export const CATEGORY_LIST = Object.values(CATEGORIES);

export function normalizeCategoryKey(raw) {
  if (!raw) return 'other';
  const key = String(raw).trim().toLowerCase();
  if (CATEGORIES[key]) return key;
  if (LEGACY_TO_CIVIC_CATEGORY[key]) return LEGACY_TO_CIVIC_CATEGORY[key];
  return 'other';
}

export function getCategoryMeta(raw) {
  return CATEGORIES[normalizeCategoryKey(raw)] || CATEGORIES.other;
}

export const STATUS_LABELS = {
  reported: 'Reported',
  under_review: 'Triaged',
  assigned: 'Crew Dispatched',
  in_progress: 'Repair In Progress',
  resolved: 'Fixed',
  cancelled: 'Cancelled',
};

export function getStatusLabel(status) {
  if (!status) return 'Reported';
  return STATUS_LABELS[String(status).toLowerCase()] || String(status).replace(/_/g, ' ');
}

export const SEVERITY_LABELS = {
  critical: 'Hazard',
  high: 'Urgent',
  medium: 'Standard',
  low: 'Minor',
  pending: 'Pending',
};

export const SEVERITY_COLORS = {
  critical: '#dc2626',
  high: '#ea580c',
  medium: '#eab308',
  low: '#16a34a',
  pending: '#64748b',
};

export function getSeverityLabel(priority) {
  if (!priority) return 'Pending';
  return SEVERITY_LABELS[String(priority).toLowerCase()] || String(priority);
}

export const SLA_LABELS = {
  on_track: { label: 'On Track', color: '#16a34a', bg: 'rgba(22, 163, 74, 0.12)' },
  at_risk: { label: 'At Risk', color: '#d97706', bg: 'rgba(217, 119, 6, 0.14)' },
  breached: { label: 'Breached', color: '#dc2626', bg: 'rgba(220, 38, 38, 0.14)' },
};

export function getSlaMeta(slaStatus) {
  if (!slaStatus) return null;
  return SLA_LABELS[String(slaStatus).toLowerCase()] || null;
}

export function formatSlaCountdown(slaDeadline) {
  if (!slaDeadline) return null;
  const diffMs = new Date(slaDeadline).getTime() - Date.now();
  if (Number.isNaN(diffMs)) return null;
  const absMins = Math.abs(Math.round(diffMs / 60000));
  const hrs = Math.floor(absMins / 60);
  const mins = absMins % 60;
  const span = hrs > 0 ? `${hrs}h ${mins}m` : `${mins}m`;
  return diffMs < 0 ? `Overdue by ${span}` : `Due in ${span}`;
}
