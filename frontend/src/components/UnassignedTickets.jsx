import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, Inbox, RefreshCcw, ChevronRight } from 'lucide-react';
import ticketService from '../services/ticketService';
import Badge from './Badge';
import { formatDate } from '../utils/formatDate';
import { URGENCY_VARIANT } from '../utils/ticketOptions';

/** Open tickets no agent has yet. */
export default function UnassignedTickets() {
  const navigate = useNavigate();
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

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-16 bg-white rounded-2xl border border-slate-200/80">
        <RefreshCcw className="w-7 h-7 text-indigo-500 animate-spin mb-3" />
        <p className="text-slate-400 text-sm font-medium">Loading unassigned tickets…</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center py-16 bg-white rounded-2xl border border-red-100">
        <AlertCircle className="w-9 h-9 text-red-400 mb-3" />
        <p className="text-red-600 font-medium mb-1 text-sm">Failed to load unassigned tickets</p>
        <p className="text-xs text-red-400 max-w-md text-center">{error}</p>
      </div>
    );
  }

  if (!tickets.length) {
    return (
      <div className="flex flex-col items-center justify-center py-16 bg-white rounded-2xl border border-slate-200/80">
        <div className="w-14 h-14 bg-emerald-50 rounded-2xl flex items-center justify-center mb-3">
          <Inbox className="w-7 h-7 text-emerald-400" />
        </div>
        <p className="text-slate-900 font-semibold text-sm mb-1">All caught up</p>
        <p className="text-xs text-slate-400">No unassigned tickets right now</p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden">
      <div className="px-6 py-3 border-b border-slate-100 flex items-center justify-between">
        <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
          {tickets.length} unassigned ticket{tickets.length !== 1 ? 's' : ''}
        </span>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm whitespace-nowrap">
          <thead className="bg-slate-50 border-b border-slate-100">
            <tr>
              <th className="px-6 py-3 font-semibold text-[11px] uppercase tracking-wider text-slate-400">Customer</th>
              <th className="px-6 py-3 font-semibold text-[11px] uppercase tracking-wider text-slate-400">Subject</th>
              <th className="px-6 py-3 font-semibold text-[11px] uppercase tracking-wider text-slate-400">Category</th>
              <th className="px-6 py-3 font-semibold text-[11px] uppercase tracking-wider text-slate-400">Urgency</th>
              <th className="px-6 py-3 font-semibold text-[11px] uppercase tracking-wider text-slate-400">Created</th>
              <th className="px-6 py-3" aria-hidden="true" />
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {tickets.map((ticket) => (
              <tr
                key={ticket.id}
                id={`unassigned-row-${ticket.id}`}
                onClick={() => navigate(`/admin/tickets/${ticket.id}`)}
                className="hover:bg-indigo-50/30 transition-colors group cursor-pointer"
              >
                <td className="px-6 py-4">
                  <div>
                    <div className="font-medium text-slate-900 group-hover:text-indigo-700 transition-colors text-sm">
                      {ticket.customer_name}
                    </div>
                    <div className="text-slate-500 text-xs mt-0.5">{ticket.customer_email}</div>
                  </div>
                </td>
                <td className="px-6 py-4 text-slate-700 text-sm">
                  <div className="truncate max-w-xs font-medium" title={ticket.subject}>
                    {ticket.subject}
                  </div>
                </td>
                <td className="px-6 py-4">
                  <Badge label={ticket.category || 'Classifying…'} variant={ticket.category ? 'indigo' : 'gray'} />
                </td>
                <td className="px-6 py-4">
                  <Badge
                    label={ticket.urgency}
                    variant={URGENCY_VARIANT[ticket.urgency?.toLowerCase()] || 'gray'}
                  />
                </td>
                <td className="px-6 py-4 text-slate-500 text-sm">
                  {formatDate(ticket.created_at)}
                </td>
                <td className="px-4 py-4 text-slate-300 group-hover:text-indigo-400 transition-colors">
                  <ChevronRight className="w-4 h-4" />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
