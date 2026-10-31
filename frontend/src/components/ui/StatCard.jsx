export default function StatCard({
  id,
  label,
  value,
  icon: Icon,
  variant = 'default',
  captionTop,
  captionBottom,
  captionTopColor,
  meta,
  className = '',
  onClick,
  tabIndex,
  role,
  ariaLabel,
  title,
}) {
  const isClickable = !!onClick;
  const hasCaption = Boolean(captionTop || captionBottom || meta);

  return (
    <div
      id={id}
      className={`stat-card-tinted stat-tint-${variant} ${isClickable ? 'is-clickable' : ''} ${className}`}
      onClick={onClick}
      role={role || (isClickable ? 'button' : undefined)}
      tabIndex={tabIndex ?? (isClickable ? 0 : undefined)}
      aria-label={ariaLabel || (typeof label === 'string' ? `${label}: ${value}` : undefined)}
      onKeyDown={
        isClickable
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onClick(e);
              }
            }
          : undefined
      }
    >
      {/* Column 1: 48px rounded icon tile */}
      <div className="stat-tint-icon-wrap" aria-hidden="true">
        {Icon && <Icon size={22} strokeWidth={2.2} />}
      </div>

      {/* Column 2: Value (28px weight 600 line 1), Label (13px muted line 2) */}
      <div className="stat-tint-center">
        <span className="stat-tint-number">{value}</span>
        <span
          className="stat-tint-label"
          title={title || (typeof label === 'string' ? label : undefined)}
        >
          {label}
        </span>
      </div>

      {/* Column 3: Right-aligned caption (drops below in container query < 240px) */}
      {hasCaption && (
        <div className="stat-tint-right">
          <span
            className="stat-right-top"
            style={captionTopColor ? { color: captionTopColor } : undefined}
          >
            {captionTop || meta}
          </span>
          {captionBottom && <span className="stat-right-bottom">{captionBottom}</span>}
        </div>
      )}
    </div>
  );
}
