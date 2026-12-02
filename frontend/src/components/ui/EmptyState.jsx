import { Inbox } from 'lucide-react';
import Button from './Button';
import emptyIssuesSvg from '../../assets/empty-no-issues.svg';
import emptyCrewsSvg from '../../assets/empty-no-crews.svg';
import emptyDataSvg from '../../assets/empty-no-data.svg';

const ILLUSTRATIONS = {
  issues: emptyIssuesSvg,
  crews: emptyCrewsSvg,
  data: emptyDataSvg,
};

export default function EmptyState({
  icon: Icon = Inbox,
  illustration,
  title = 'No items found',
  description = 'There are no records to display right now.',
  actionLabel,
  onAction,
  action,
  className = '',
}) {
  const svgSrc = illustration ? ILLUSTRATIONS[illustration] : null;

  return (
    <div className={`ui-empty-state ${className}`}>
      {svgSrc ? (
        <img
          src={svgSrc}
          alt=""
          aria-hidden="true"
          style={{ width: 160, height: 120, objectFit: 'contain', marginBottom: 8 }}
        />
      ) : (
        <div className="ui-empty-state-icon">
          <Icon size={24} strokeWidth={1.5} aria-hidden="true" />
        </div>
      )}
      <h3 className="ui-empty-state-title">{title}</h3>
      <p className="ui-empty-state-desc">{description}</p>
      {action ? (
        <div className="ui-empty-state-action">{action}</div>
      ) : (
        actionLabel &&
        onAction && (
          <div className="ui-empty-state-action">
            <Button variant="secondary" size="sm" onClick={onAction}>
              {actionLabel}
            </Button>
          </div>
        )
      )}
    </div>
  );
}
