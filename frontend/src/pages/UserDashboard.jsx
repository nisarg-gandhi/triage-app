import { useState, useEffect } from 'react';
import ticketService from '../services/ticketService';
import Button from '../components/Button';
import PageHeader from '../components/PageHeader';
import TicketTable from '../components/TicketTable';

export default function UserDashboard() {
  const [tickets, setTickets] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    ticketService.getTickets()
      .then(setTickets)
      .catch((err) => setError(err.message))
      .finally(() => setIsLoading(false));
  }, []);

  return (
    <>
      <PageHeader title="Your tickets">
        <Button id="submit-new-ticket-btn" variant="primary" to="/user/new-ticket">New ticket</Button>
      </PageHeader>
      <TicketTable
        label="Your tickets"
        basePath="/user/tickets"
        tickets={tickets}
        columns={['status', 'category', 'urgency', 'created']}
        isLoading={isLoading}
        error={error}
        emptyText="No tickets yet. When you send one, you can follow it here."
      />
    </>
  );
}
