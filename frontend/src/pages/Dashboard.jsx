import { useState, useEffect } from 'react';
import { analyticsService } from '../services/analyticsService';
import feedbackService from '../services/feedbackService';
import AccuracySection from '../components/AccuracySection';
import BarList from '../components/BarList';
import Button from '../components/Button';
import PageHeader from '../components/PageHeader';
import StatList from '../components/StatList';
import VolumeChart from '../components/VolumeChart';
import { useAuth } from '../contexts/AuthContext';

export default function Dashboard() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const [analytics, setAnalytics] = useState(null); // { overview, charts }
  const [accuracy, setAccuracy] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    Promise.all([analyticsService.getOverview(), analyticsService.getCharts()])
      .then(([overview, charts]) => setAnalytics({ overview, charts }))
      .catch((err) => setError(err.message));

    // Separate, so it never delays or breaks the main numbers
    if (isAdmin) feedbackService.getAccuracyMetrics().then(setAccuracy).catch(() => {});
  }, [isAdmin]);

  if (error) {
    return (
      <div role="alert">
        <PageHeader title="Dashboard" />
        <p><span className="font-semibold">This didn’t load.</span> {error}</p>
      </div>
    );
  }

  if (!analytics) {
    return (
      <div role="status" aria-label="Loading dashboard" className="animate-pulse space-y-6">
        <div className="h-10 w-56 bg-paper" />
        <div className="h-24 bg-paper" />
        <div className="h-72 bg-paper" />
      </div>
    );
  }

  const { overview, charts } = analytics;

  return (
    <div className="space-y-12">
      <div>
        <PageHeader title="Dashboard">
          {isAdmin && <Button to="/admin/reports">See reports</Button>}
        </PageHeader>
        <StatList
          stats={[
            { label: 'All tickets', value: overview.total_tickets },
            { label: 'Open', value: overview.open_tickets },
            { label: 'High urgency', value: overview.high_urgency_tickets },
            { label: 'Resolved', value: `${overview.resolution_rate}%` },
          ]}
        />
      </div>

      <div className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_21rem]">
        <section>
          <h2 className="mb-4 text-lg font-semibold">Tickets per day</h2>
          {charts.volume_trend.length > 0
            ? <VolumeChart data={charts.volume_trend} />
            : <p className="text-muted">No tickets yet.</p>}
        </section>
        <section>
          <h2 className="mb-4 text-lg font-semibold">Tickets by category</h2>
          {charts.category_distribution.length > 0
            ? <BarList items={charts.category_distribution} />
            : <p className="text-muted">No tickets yet.</p>}
        </section>
      </div>

      {accuracy?.total_feedback > 0 && <AccuracySection metrics={accuracy} />}
    </div>
  );
}
