// Square label. Most are neutral, because colour is kept for things that need attention.
const NEUTRAL = 'border-rule bg-white text-ink';

const STYLES = {
  red: 'border-danger bg-danger text-white',
  orange: 'border-ink bg-tag text-ink',
  yellow: 'border-ink bg-white text-ink',
  blue: 'border-ink bg-white text-ink',
  green: 'border-rule bg-paper text-ink',
  gray: 'border-rule bg-paper text-muted',
};

export default function Badge({ label, variant = 'gray' }) {
  const text = label ? label.charAt(0).toUpperCase() + label.slice(1).replace(/_/g, ' ') : 'N/A';
  const style = label ? STYLES[variant] || NEUTRAL : STYLES.gray;

  return (
    <span className={`inline-flex items-center whitespace-nowrap border px-2 py-0.5 text-xs font-semibold ${style}`}>
      {text}
    </span>
  );
}
