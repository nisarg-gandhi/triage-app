// One place for ticket values and their badge colours.
// CATEGORIES must match the list in backend/app/ai_service.py.

export const CATEGORIES = [
  'Billing',
  'Bug Report',
  'Feature Request',
  'Technical Support',
  'Refund Request',
  'Account Access',
  'General Inquiry',
];

export const URGENCIES = ['Low', 'Medium', 'High', 'Critical'];

export const STATUS_VARIANT = {
  open: 'blue',
  in_progress: 'yellow',
  resolved: 'green',
  closed: 'gray',
};

export const URGENCY_VARIANT = {
  critical: 'red',
  high: 'orange',
  medium: 'yellow',
  low: 'green',
};

export const SENTIMENT_VARIANT = {
  positive: 'green',
  neutral: 'gray',
  negative: 'red',
};
