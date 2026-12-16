import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import ticketService from '../services/ticketService';
import Button from '../components/Button';
import MyQueue from '../components/MyQueue';
import PageHeader from '../components/PageHeader';
import TicketFilters from '../components/TicketFilters';
import TicketTable from '../components/TicketTable';
import UnassignedTickets from '../components/UnassignedTickets';
import { useAuth } from '../contexts/AuthContext';
import { downloadFile } from '../utils/downloadFile';
import { showToast } from '../utils/toast';

const ADMIN_TABS = [
  { id: 'all', label: 'All tickets' },
  { id: 'needs_review', label: 'Needs review' },
];
const AGENT_TABS = [
  { id: 'my_queue', label: 'My queue' },
  { id: 'unassigned', label: 'Unassigned' },
];

function AllTickets({ filters, onlyNeedsReview }) {
  const [tickets, setTickets] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const { search, status, category, urgency } = filters;

  useEffect(() => {
    let isOutdated = false; // the filters changed before the answer came

    const load = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const data = onlyNeedsReview
          ? await ticketService.getNeedsReviewTickets()
          : await ticketService.getTickets({ search, status, category, urgency });
        if (!isOutdated) setTickets(data);
      } catch (err) {
        if (!isOutdated) setError(err.message);
      } finally {
        if (!isOutdated) setIsLoading(false);
      }
    };
    load();

    return () => { isOutdated = true; };
  }, [search, status, category, urgency, onlyNeedsReview]);

  return (
    <TicketTable
      label="Tickets"
      tickets={tickets}
      columns={['customer', 'status', 'category', 'urgency', 'sentiment', 'created']}
      isLoading={isLoading}
      error={error}
      emptyText={onlyNeedsReview ? 'Nothing to review.' : 'No tickets match.'}
    />
  );
}

export default function Tickets() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  // Filters and the tab live in the address, so a view can be bookmarked
  const filters = {
    search: searchParams.get('search') || '',
    status: searchParams.get('status') || '',
    category: searchParams.get('category') || '',
    urgency: searchParams.get('urgency') || '',
  };

  const tabs = user?.role === 'agent' ? AGENT_TABS : ADMIN_TABS;
  const activeTab = tabs.find((tab) => tab.id === searchParams.get('tab'))?.id || tabs[0].id;

  const updateSearchParams = (changes) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      for (const [key, value] of Object.entries(changes)) {
        if (value) next.set(key, value);
        else next.delete(key);
      }
      return next;
    }, { replace: true });
  };

  const handleExport = async () => {
    try {
      downloadFile(await ticketService.exportTickets(filters), 'tickets_export.csv');
    } catch {
      showToast('Failed to export tickets. Please try again.', 'error');
    }
  };

  return (
    <>
      <PageHeader title="Tickets">
        {user?.role === 'admin' && activeTab === 'all' && <Button onClick={handleExport}>Export CSV</Button>}
      </PageHeader>

      <nav aria-label="Ticket views" className="mb-6 flex gap-6">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            aria-current={activeTab === tab.id ? 'page' : undefined}
            onClick={() => updateSearchParams({ tab: tab.id })}
            className="min-h-11 border-b-4 border-transparent font-medium hover:border-rule aria-[current]:border-tag aria-[current]:font-bold"
          >
            {tab.label}
          </button>
        ))}
      </nav>

      {activeTab === 'my_queue' && <MyQueue />}
      {activeTab === 'unassigned' && <UnassignedTickets />}
      {activeTab === 'all' && (
        <TicketFilters
          filters={filters}
          onFilterChange={updateSearchParams}
          onClear={() => updateSearchParams({ search: '', status: '', category: '', urgency: '' })}
        />
      )}
      {(activeTab === 'all' || activeTab === 'needs_review') && (
        <AllTickets filters={filters} onlyNeedsReview={activeTab === 'needs_review'} />
      )}
    </>
  );
}
