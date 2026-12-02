import {
  Zap,
  AlertTriangle,
  AlertCircle,
  Info,
  Clock,
  CheckCircle2,
  UserCheck,
  Flame,
  XCircle,
  Timer,
} from 'lucide-react';
import {
  getSeverityLabel,
  getStatusLabel,
  getSlaMeta,
  deriveSlaStatus,
  formatSlaCountdown,
} from '../../config/domain';

export default function Badge({
  children,
  variant = 'default',
  value,
  label,
  size = 'md',
  className = '',
  title,
  icon: CustomIcon,
}) {
  let badgeClass = `ui-badge ui-badge-${size}`;
  let text = children;
  let Icon = CustomIcon;

  if (variant === 'priority') {
    const p = (value || children || 'pending').toLowerCase();
    badgeClass += ` ui-badge-prio-${p}`;
    text = label || getSeverityLabel(p);
    if (!Icon) {
      if (p === 'critical') Icon = Flame;
      else if (p === 'high') Icon = AlertCircle;
      else if (p === 'medium') Icon = AlertTriangle;
      else if (p === 'pending') Icon = Clock;
      else Icon = Info;
    }
  } else if (variant === 'status') {
    const s = (value || children || 'reported').toLowerCase();
    badgeClass += ` ui-badge-status-${s}`;
    text = label || getStatusLabel(s);
    if (!Icon) {
      if (s === 'resolved') Icon = CheckCircle2;
      else if (s === 'in_progress' || s === 'under_review') Icon = Clock;
      else if (s === 'assigned') Icon = UserCheck;
      else if (s === 'cancelled') Icon = XCircle;
      else Icon = Info;
    }
  } else if (variant === 'auto-triage') {
    badgeClass += ' ui-badge-autotriage';
    text = text || 'Auto-triaged';
    if (!Icon) Icon = Zap;
  } else {
    badgeClass += ` ui-badge-${variant}`;
  }

  return (
    <span className={`${badgeClass} ${className}`} title={title}>
      {Icon && <Icon size={12} strokeWidth={2} className="ui-badge-icon" aria-hidden="true" />}
      <span>{text}</span>
    </span>
  );
}

export function SlaChip({ incident, size = 'sm', showCountdown = true }) {
  if (!incident) return null;
  const slaStatus = deriveSlaStatus(incident);
  const countdown = showCountdown ? formatSlaCountdown(incident?.sla_deadline, incident?.status) : null;
  if (!slaStatus && !countdown) return null;

  const meta = getSlaMeta(slaStatus) || {
    label: 'SLA Active',
    color: 'var(--primary)',
    bg: 'var(--accent-subdued)',
    border: 'var(--border)',
  };

  return (
    <span
      className={`ui-badge ui-badge-${size}`}
      style={{
        backgroundColor: meta.bg,
        color: meta.color,
        border: `1px solid ${meta.border || meta.color}`,
        fontWeight: 600,
        display: 'inline-flex',
        alignItems: 'center',
        gap: 4,
        whiteSpace: 'nowrap',
      }}
      title={incident?.sla_deadline ? `SLA deadline: ${new Date(incident.sla_deadline).toLocaleString()}` : meta.label}
    >
      <Timer size={11} strokeWidth={2.2} aria-hidden="true" />
      <span>{countdown ? `${meta.label} · ${countdown}` : meta.label}</span>
    </span>
  );
}

export function AutoTriagedTag({ incident, score: scoreProp, reason: reasonProp, size = 'sm' }) {
  const score = scoreProp ?? incident?.triage_score;
  const reason = reasonProp ?? incident?.triage_reason;
  return (
    <Badge
      variant="auto-triage"
      size={size}
      title={reason ? `Auto-triaged (score ${score ?? 'n/a'}/100): ${reason}` : `Auto-triaged (score ${score ?? 'n/a'}/100)`}
    >
      Auto-triaged{score != null ? ` (${score})` : ''}
    </Badge>
  );
}
