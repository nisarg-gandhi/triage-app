import { useState, useEffect, useRef } from 'react';
import ticketService from '../services/ticketService';
import TicketTable from './TicketTable';
import { showToast } from '../utils/toast';

// How often the open queue checks for new assignments
const QUEUE_REFRESH_MS = 10000;

/** The logged-in agent's own tickets. */
export default function MyQueue() {
  const [queue, setQueue] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  // Ids already shown, so we only announce tickets that are new. Null until the first load.
  const knownIds = useRef(null);

  useEffect(() => {
    let cancelled = false;

    const refresh = async () => {
      try {
        const data = await ticketService.getMyQueue();
        if (cancelled) return;

        if (knownIds.current) {
          data.filter((t) => !knownIds.current.has(t.id)).forEach((t) => {
            showToast(`New ticket assigned to you: #${t.id}`, 'info');
          });
        }
        knownIds.current = new Set(data.map((t) => t.id));
        setQueue(data);
        setError(null);
      } catch (err) {
        // A failed refresh keeps the current list. Only a failed first load shows an error.
        if (!cancelled && !knownIds.current) setError(err.message);
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };

    refresh();
    const timer = setInterval(() => {
      if (!document.hidden) refresh();
    }, QUEUE_REFRESH_MS);

    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, []);

  return (
    <TicketTable
      label="My queue"
      tickets={queue}
      columns={['customer', 'status', 'category', 'urgency', 'assignment', 'assignedAt']}
      isLoading={isLoading}
      error={error}
      emptyText="No tickets assigned to you. New ones appear here by themselves."
    />
  );
}
