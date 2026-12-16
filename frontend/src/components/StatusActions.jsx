import Button from './Button';

// Which statuses each button can't be used from
const ACTIONS = [
  { status: 'in_progress', label: 'Mark in progress', doneLabel: 'In progress', blockedFrom: ['in_progress', 'resolved', 'closed'] },
  { status: 'resolved', label: 'Mark resolved', doneLabel: 'Resolved', blockedFrom: ['resolved', 'closed'] },
  { status: 'closed', label: 'Mark closed', doneLabel: 'Closed', blockedFrom: ['closed'], adminOnly: true },
];

export default function StatusActions({ currentStatus, isUpdating, onUpdateStatus, role }) {
  const current = currentStatus?.toLowerCase();

  return (
    <div className="flex flex-wrap gap-2">
      {ACTIONS.filter((action) => !action.adminOnly || role === 'admin').map(({ status, label, doneLabel, blockedFrom }) => (
        <Button
          key={status}
          onClick={() => onUpdateStatus(status)}
          disabled={blockedFrom.includes(current) || Boolean(isUpdating)}
          isBusy={isUpdating === status}
        >
          {current === status ? doneLabel : label}
        </Button>
      ))}
    </div>
  );
}
