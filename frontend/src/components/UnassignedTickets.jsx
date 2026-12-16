import { useState, useEffect } from 'react';
import ticketService from '../services/ticketService';
import TicketTable from './TicketTable';

/** Open tickets no agent has yet. */
export default function UnassignedTickets() {
  const [tickets, setTickets] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const load = async () => {
      try {
        setIsLoading(true);
        setError(null);
        // Backend already filters to own+unassigned for agents;
        // additionally filter status=open to show only actionable unassigned tickets.
        const data = await ticketService.getTickets({ status: 'open' });
        setTickets(data.filter((t) => !t.assigned_agent_id));
      } catch (err) {
        setError(err.message);
      } finally {
        setIsLoading(false);
      }
    };
    load();
  }, []);

  return (
    <TicketTable
      label="Unassigned tickets"
      tickets={tickets}
      columns={['customer', 'category', 'urgency', 'created']}
      isLoading={isLoading}
      error={error}
      emptyText="Every open ticket has an agent."
    />
  );
}
