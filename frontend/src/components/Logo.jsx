/** The Triage tag and name. On the yellow header the tag is white, so it stays visible. */
export default function Logo({ onYellow = false }) {
  return (
    <span className="inline-flex items-center gap-2 font-display text-xl font-bold tracking-tight text-ink">
      <svg viewBox="0 0 64 64" className="h-7 w-7 shrink-0" aria-hidden="true">
        <path d="M20 2H44L56 14V62H8V14Z" className={onYellow ? 'fill-white' : 'fill-tag'} />
        <circle cx="32" cy="13" r="4.5" className="fill-ink" />
        <path d="M17 25H47V34H36.5V55H27.5V34H17Z" className="fill-ink" />
      </svg>
      Triage
    </span>
  );
}
