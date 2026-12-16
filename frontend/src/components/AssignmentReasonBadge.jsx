import Badge from './Badge';

export default function AssignmentReasonBadge({ reason }) {
  if (!reason) return null;
  const map = {
    ai_suggested: { label: 'AI Suggested', variant: 'neutral' },
    manual: { label: 'Manual', variant: 'gray' },
    reassigned: { label: 'Reassigned', variant: 'yellow' },
  };
  const { label, variant } = map[reason] || { label: reason, variant: 'gray' };
  return <Badge label={label} variant={variant} />;
}
