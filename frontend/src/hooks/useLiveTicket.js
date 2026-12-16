import { useState, useEffect } from 'react';
import ticketService from '../services/ticketService';
import { BASE_URL } from '../utils/fetchWithAuth';
import { showToast } from '../utils/toast';

/**
 * Load a ticket and keep it up to date while the page is open.
 * The backend pushes every change through a Server-Sent Events stream.
 *
 * @param {string} id
 * @param {{ announceAssignment?: boolean }} options - Show a toast when an agent is assigned
 */
export function useLiveTicket(id, { announceAssignment = false } = {}) {
  const [ticket, setTicket] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  // Merge, so an update never wipes fields it didn't include
  const mergeTicket = (updated) => setTicket((prev) => ({ ...prev, ...updated }));

  useEffect(() => {
    const fetchTicket = async () => {
      setIsLoading(true);
      setError(null);
      try {
        setTicket(await ticketService.getTicket(id));
      } catch (err) {
        setError(err.message);
      } finally {
        setIsLoading(false);
      }
    };
    fetchTicket();

    // EventSource can't send headers, so the token goes in the address. It reconnects by itself.
    const token = localStorage.getItem('token');
    const stream = new EventSource(`${BASE_URL}/tickets/${id}/stream?token=${token}`);
    stream.onmessage = (event) => {
      if (event.data === 'ping') return; // keeps the connection open
      let updated;
      try {
        updated = JSON.parse(event.data);
      } catch {
        return; // ignore malformed messages
      }
      mergeTicket(updated);
      if (announceAssignment && updated._event === 'ticket_assigned') {
        showToast('Ticket assignment updated', 'info');
      }
    };
    return () => stream.close();
  }, [id, announceAssignment]);

  return { ticket, isLoading, error, mergeTicket };
}
