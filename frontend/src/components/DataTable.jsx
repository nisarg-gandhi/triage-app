/**
 * A table with its loading, error and empty states.
 *
 * @param {{ header: string, cell: (row) => any, align?: 'right' }[]} columns
 * @param {string} emptyText - Shown when there are no rows
 */
export default function DataTable({ label, columns, rows, rowKey = (row) => row.id, isLoading, error, emptyText }) {
  if (error) {
    return (
      <p role="alert" className="border-t border-ink py-6">
        <span className="font-semibold">This didn’t load.</span> {error}
      </p>
    );
  }

  if (isLoading) {
    return (
      <div role="status" aria-label={`Loading ${label}`} className="animate-pulse space-y-2 border-t border-ink pt-4">
        {[1, 2, 3, 4].map((n) => <div key={n} className="h-12 bg-paper" />)}
      </div>
    );
  }

  if (!rows.length) return <p className="border-t border-ink py-6 text-muted">{emptyText}</p>;

  const alignment = (column) => (column.align === 'right' ? 'text-right' : 'text-left');

  return (
    <div className="overflow-x-auto border-t border-ink" tabIndex={0} role="region" aria-label={label}>
      <table className="w-full whitespace-nowrap text-sm">
        <thead>
          <tr className="border-b border-rule">
            {columns.map((column) => (
              <th key={column.header} scope="col" className={`py-3 pr-6 font-medium text-muted last:pr-0 ${alignment(column)}`}>
                {column.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            // "relative" lets a link in the row cover all of it, see TicketTable
            <tr key={rowKey(row)} className="relative border-b border-rule">
              {columns.map((column) => (
                <td key={column.header} className={`py-3 pr-6 last:pr-0 ${alignment(column)}`}>{column.cell(row)}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
