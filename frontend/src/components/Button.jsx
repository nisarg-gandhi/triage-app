import { Link } from 'react-router-dom';
import { RefreshCcw } from 'lucide-react';

const VARIANTS = {
  primary: 'bg-tag hover:bg-tag-hover',
  secondary: 'bg-white hover:bg-paper',
  // Main action on the yellow header and landing page
  dark: 'bg-ink text-white hover:bg-black',
};

/**
 * @param {'primary'|'secondary'|'dark'} variant - One main button per area
 * @param {boolean} isBusy - Shows a spinner and blocks clicks
 * @param {string} to - Makes it a link that looks like a button
 */
export default function Button({ variant = 'secondary', isBusy = false, disabled, to, className = '', children, ...props }) {
  const classes = `inline-flex min-h-11 items-center justify-center gap-2 border border-ink px-4 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:border-rule disabled:bg-paper disabled:text-muted ${VARIANTS[variant]} ${className}`;

  if (to) return <Link to={to} className={classes} {...props}>{children}</Link>;

  return (
    <button type="button" disabled={disabled || isBusy} className={classes} {...props}>
      {isBusy && <RefreshCcw className="h-4 w-4 animate-spin" aria-hidden="true" />}
      {children}
    </button>
  );
}
