export default function Table({
  children,
  className = '',
  compact = false,
  stickyHeader = true,
  hoverable = false,
  ...props
}) {
  const hoverClass = hoverable ? 'ui-table-hover' : '';
  return (
    <div className="ui-table-container">
      <table
        className={`ui-table ${compact ? 'ui-table-compact' : ''} ${stickyHeader ? 'ui-table-sticky' : ''} ${hoverClass} ${className}`.trim()}
        {...props}
      >
        {children}
      </table>
    </div>
  );
}
