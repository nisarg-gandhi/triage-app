/**
 * Horizontal bars with their labels and numbers, biggest first.
 * One colour, because the length already shows the amount.
 * @param {{ name: string, value: number }[]} items
 */
export default function BarList({ items }) {
  const max = Math.max(...items.map((item) => item.value), 1);

  return (
    <ul className="space-y-3">
      {[...items].sort((a, b) => b.value - a.value).map(({ name, value }) => (
        <li key={name}>
          <div className="flex justify-between gap-4 text-sm">
            <span>{name.charAt(0).toUpperCase() + name.slice(1).replace('_', ' ')}</span>
            <span className="font-semibold">{value}</span>
          </div>
          <div aria-hidden="true" className="mt-1 h-2 bg-paper">
            <div className="h-full bg-ink" style={{ width: `${(value / max) * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}
