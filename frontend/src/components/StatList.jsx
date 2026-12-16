/** Headline numbers in a row. @param {{ label: string, value: string|number }[]} stats */
export default function StatList({ stats }) {
  return (
    <dl className="grid grid-cols-2 gap-x-8 gap-y-6 border-t border-ink pt-4 lg:grid-cols-4">
      {stats.map(({ label, value }) => (
        <div key={label} className="flex flex-col-reverse">
          <dt className="text-sm text-muted">{label}</dt>
          <dd className="font-display text-5xl font-bold leading-none">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
