import { useState, useEffect } from 'react';
import { analyticsService } from '../services/analyticsService';
import ticketService from '../services/ticketService';
import BarList from '../components/BarList';
import Button from '../components/Button';
import PageHeader from '../components/PageHeader';
import { downloadFile } from '../utils/downloadFile';
import { showToast } from '../utils/toast';

export default function Reports() {
  const [statuses, setStatuses] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    analyticsService.getCharts()
      .then((charts) => setStatuses(charts.status_distribution))
      .catch((err) => setError(err.message));
  }, []);

  const handleExport = async () => {
    try {
      downloadFile(await ticketService.exportTickets(), 'full_report.csv');
    } catch {
      showToast('Export failed', 'error');
    }
  };

  return (
    <>
      <PageHeader title="Reports">
        <Button variant="primary" onClick={handleExport}>Export all tickets as CSV</Button>
      </PageHeader>

      <section className="max-w-xl border-t border-ink pt-4">
        <h2 className="mb-4 text-lg font-semibold">Tickets by status</h2>
        {error && <p role="alert"><span className="font-semibold">This didn’t load.</span> {error}</p>}
        {!error && !statuses && <p role="status" className="text-muted">Loading…</p>}
        {statuses?.length === 0 && <p className="text-muted">No tickets yet.</p>}
        {statuses?.length > 0 && <BarList items={statuses} />}
      </section>
    </>
  );
}
