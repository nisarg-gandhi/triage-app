import DataTable from './DataTable';
import StatList from './StatList';

const COLUMNS = [
  { header: 'Category', cell: (row) => <span className="font-semibold">{row.category}</span> },
  { header: 'Feedback', cell: (row) => row.total, align: 'right' },
  { header: 'Correct', cell: (row) => row.correct, align: 'right' },
  { header: 'Accuracy', cell: (row) => `${row.accuracy.toFixed(1)}%`, align: 'right' },
];

/** How often agents agreed with the AI. */
export default function AccuracySection({ metrics }) {
  return (
    <section className="space-y-6">
      <h2 className="text-lg font-semibold">How often agents agree with the AI</h2>
      <StatList
        stats={[
          { label: 'Agreement', value: `${metrics.accuracy_rate.toFixed(1)}%` },
          { label: 'Correct', value: metrics.correct_count },
          { label: 'Incorrect', value: metrics.incorrect_count },
        ]}
      />
      <DataTable label="Accuracy by category" columns={COLUMNS} rows={metrics.by_category} rowKey={(row) => row.category} />
    </section>
  );
}
