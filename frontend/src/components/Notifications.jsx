import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Bell } from 'lucide-react';
import ticketService from '../services/ticketService';
import Popover from './Popover';
import { formatDate } from '../utils/formatDate';

const MAX_SHOWN = 5;

/** Open tickets that need a person: unsure AI answers and critical tickets. */
function getAlerts(tickets) {
  const alerts = [];
  for (const ticket of tickets) {
    if (ticket.status !== 'open') continue;
    // No category yet means the AI is still working, so don't alert
    if (ticket.needs_review && ticket.category) alerts.push({ kind: 'Needs review', ticket });
    if (ticket.urgency === 'Critical') alerts.push({ kind: 'Critical', ticket });
  }
  return alerts
    .sort((a, b) => new Date(b.ticket.created_at) - new Date(a.ticket.created_at))
    .slice(0, MAX_SHOWN);
}

export default function Notifications() {
  const [alerts, setAlerts] = useState([]);

  useEffect(() => {
    ticketService.getTickets()
      .then((tickets) => setAlerts(getAlerts(tickets)))
      .catch(() => {}); // already logged, and the page itself shows the error
  }, []);

  return (
    <Popover
      label={`Notifications, ${alerts.length} new`}
      button={
        <span className="relative">
          <Bell className="h-5 w-5" aria-hidden="true" />
          {alerts.length > 0 && (
            <span className="absolute -right-2 -top-2 flex h-4 min-w-4 items-center justify-center bg-ink px-1 text-xs font-semibold leading-none text-white">
              {alerts.length}
            </span>
          )}
        </span>
      }
    >
      {(close) => (
        <>
          <div className="flex items-center justify-between border-b border-rule px-4 py-2">
            <h2 className="text-sm font-semibold">Notifications</h2>
            {alerts.length > 0 && (
              <button type="button" onClick={() => setAlerts([])} className="min-h-11 text-sm underline">
                Clear all
              </button>
            )}
          </div>
          {alerts.length === 0 ? (
            <p className="px-4 py-6 text-sm text-muted">Nothing needs your attention.</p>
          ) : (
            <ul className="divide-y divide-rule">
              {alerts.map(({ kind, ticket }) => (
                <li key={`${kind}-${ticket.id}`}>
                  <Link to={`/admin/tickets/${ticket.id}`} onClick={close} className="block px-4 py-3 hover:bg-paper">
                    <span className="block text-sm font-semibold">{kind}: {ticket.subject}</span>
                    <span className="block text-sm text-muted">{formatDate(ticket.created_at)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </Popover>
  );
}
