// Centralized CivicPulse domain configuration, labels, icons, colors, and feature flags.
import {
  Construction,
  Lightbulb,
  Droplets,
  Trash2,
  Waves,
  AlertTriangle,
  MapPin,
} from 'lucide-react';

export const FEATURE_FLAGS = {
  ENABLE_LEGACY_DISASTER_LAYERS: false,
  ENABLE_EMERGENCY_ANNOUNCEMENTS: false,
};

export const LEGACY_TO_CIVIC_CATEGORY = {
  rescue: 'road_damage',
  medical: 'streetlight',
  food_water: 'water_leak',
  shelter: 'drain_blockage',
  flooding: 'drain_blockage',
  waterlogging: 'drain_blockage',
  flood: 'drain_blockage',
  other: 'other',
};

export const CATEGORIES = {
  pothole: {
    key: 'pothole',
    label: 'Pothole',
    icon: '🕳️',
    iconComponent: AlertTriangle,
    color: '#D97706',
    bg: 'rgba(217, 119, 6, 0.12)',
    desc: 'Road craters, sunken asphalt, hazardous lane gaps',
  },
  streetlight: {
    key: 'streetlight',
    label: 'Streetlight Outage',
    icon: '💡',
    iconComponent: Lightbulb,
    color: '#EAB308',
    bg: 'rgba(234, 179, 8, 0.14)',
    desc: 'Dark stretches, flickering poles, exposed wiring',
  },
  water_leak: {
    key: 'water_leak',
    label: 'Water Leak',
    icon: '💧',
    iconComponent: Droplets,
    color: '#0284C7',
    bg: 'rgba(2, 132, 199, 0.12)',
    desc: 'Burst mains, leaking valves, overflowing supply lines',
  },
  garbage: {
    key: 'garbage',
    label: 'Garbage / Dumping',
    icon: '🗑️',
    iconComponent: Trash2,
    color: '#65A30D',
    bg: 'rgba(101, 163, 13, 0.12)',
    desc: 'Overflowing bins, illegal dumping, missed collection',
  },
  drain_blockage: {
    key: 'drain_blockage',
    label: 'Drain Blockage',
    icon: '🌊',
    iconComponent: Waves,
    color: '#0F766E',
    bg: 'rgba(15, 118, 110, 0.12)',
    desc: 'Clogged stormwater grates, waterlogged junctions',
  },
  road_damage: {
    key: 'road_damage',
    label: 'Road Damage',
    icon: '🚧',
    iconComponent: Construction,
    color: '#EA580C',
    bg: 'rgba(234, 88, 12, 0.12)',
    desc: 'Cave-ins, broken dividers, damaged footpaths',
  },
  other: {
    key: 'other',
    label: 'Other Civic Issue',
    icon: '📍',
    iconComponent: MapPin,
    color: '#64748B',
    bg: 'rgba(100, 116, 139, 0.12)',
    desc: 'Fallen branches, signage damage, public amenities',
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

export function getCategoryLabel(raw, explicitLabel = null) {
  if (explicitLabel) return explicitLabel;
  return getCategoryMeta(raw).label;
}

export const STATUS_LABELS = {
  reported: 'Reported',
  under_review: 'Triaged',
  assigned: 'Crew Dispatched',
  in_progress: 'Repair In Progress',
  resolved: 'Fixed',
  cancelled: 'Cancelled',
};

export const STATUS_TIMELINE_ORDER = [
  'reported',
  'under_review',
  'assigned',
  'in_progress',
  'resolved',
];

export function getStatusLabel(status, explicitLabel = null) {
  if (explicitLabel) return explicitLabel;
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
  critical: '#DC2626',
  high: '#EA580C',
  medium: '#EAB308',
  low: '#16A34A',
  pending: '#64748B',
};

export function getSeverityLabel(priority, explicitLabel = null) {
  if (explicitLabel) return explicitLabel;
  if (!priority) return 'Pending';
  return SEVERITY_LABELS[String(priority).toLowerCase()] || String(priority);
}

export function getSeverityColor(priority) {
  if (!priority) return SEVERITY_COLORS.pending;
  return SEVERITY_COLORS[String(priority).toLowerCase()] || SEVERITY_COLORS.pending;
}

export const TEAM_TYPE_LABELS = {
  rescue: 'Road & Civil Crew',
  medical: 'Electrical & Lighting Crew',
  volunteer: 'Sanitation & Drainage Crew',
};

export function getCrewTypeLabel(type) {
  if (!type) return 'Municipal Repair Crew';
  return TEAM_TYPE_LABELS[String(type).toLowerCase()] || String(type).replace(/_/g, ' ');
}

export const SLA_LABELS = {
  on_track: { label: 'On Track', color: '#16A34A', bg: 'rgba(22, 163, 74, 0.12)', border: 'rgba(22, 163, 74, 0.30)' },
  at_risk: { label: 'At Risk', color: '#D97706', bg: 'rgba(217, 119, 6, 0.14)', border: 'rgba(217, 119, 6, 0.35)' },
  breached: { label: 'Breached', color: '#DC2626', bg: 'rgba(220, 38, 38, 0.14)', border: 'rgba(220, 38, 38, 0.35)' },
};

export function deriveSlaStatus(incident) {
  if (!incident) return null;
  if (incident.sla_status) return String(incident.sla_status).toLowerCase();
  if (!incident.sla_deadline) return null;
  const st = String(incident.status || '').toLowerCase();
  if (st === 'resolved' || st === 'cancelled') return 'on_track';
  const diffMs = new Date(incident.sla_deadline).getTime() - Date.now();
  if (Number.isNaN(diffMs)) return null;
  if (diffMs < 0) return 'breached';
  if (diffMs <= 2 * 3600 * 1000) return 'at_risk';
  return 'on_track';
}

export function getSlaMeta(slaStatus) {
  if (!slaStatus) return null;
  return SLA_LABELS[String(slaStatus).toLowerCase()] || null;
}

export function isSlaBreached(incident) {
  return deriveSlaStatus(incident) === 'breached';
}

export function formatSlaCountdown(slaDeadline, status) {
  if (!slaDeadline) return null;
  const st = String(status || '').toLowerCase();
  if (st === 'resolved') return 'SLA met';
  if (st === 'cancelled') return 'Cancelled';
  const diffMs = new Date(slaDeadline).getTime() - Date.now();
  if (Number.isNaN(diffMs)) return null;
  const absMins = Math.abs(Math.round(diffMs / 60000));
  const hrs = Math.floor(absMins / 60);
  const mins = absMins % 60;
  const span = hrs > 0 ? `${hrs}h ${mins}m` : `${mins}m`;
  return diffMs < 0 ? `Overdue ${span}` : `${span} left`;
}
