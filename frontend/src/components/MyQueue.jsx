import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, RefreshCcw, ChevronRight } from 'lucide-react';
import ticketService from '../services/ticketService';
import AssignmentReasonBadge from './AssignmentReasonBadge';
import Badge from './Badge';
import { formatDate } from '../utils/formatDate';
import { showToast } from '../utils/toast';
import { STATUS_VARIANT, URGENCY_VARIANT } from '../utils/ticketOptions';

// How often the open queue checks for new assignments
const QUEUE_REFRESH_MS = 10000;

/** The logged-in agent's own tickets. */
export default function MyQueue() {
  const navigate = useNavigate();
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

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-16 bg-white rounded-2xl border border-slate-200/80">
        <RefreshCcw className="w-7 h-7 text-indigo-500 animate-spin mb-3" />
        <p className="text-slate-400 text-sm font-medium">Loading your queue…</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center py-16 bg-white rounded-2xl border border-red-100">
        <AlertCircle className="w-9 h-9 text-red-400 mb-3" />
        <p className="text-red-600 font-medium mb-1 text-sm">Failed to load queue</p>
        <p className="text-xs text-red-400 max-w-md text-center">{error}</p>
      </div>
    );
  }

  if (!queue.length) {
    return (
      <div className="flex flex-col items-center justify-center py-20 bg-white rounded-2xl border border-slate-200/80">
        <div className="w-16 h-16 mb-4 text-slate-300">
          {/* Inbox tray illustration */}
          <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
            <rect x="8" y="36" width="48" height="20" rx="4" fill="#EEF2FF" stroke="#C7D2FE" strokeWidth="1.5"/>
            <path d="M8 36 L20 18 H44 L56 36" fill="#EEF2FF" stroke="#C7D2FE" strokeWidth="1.5" strokeLinejoin="round"/>
            <path d="M24 36 C24 40.418 27.582 44 32 44 C36.418 44 40 40.418 40 36" fill="white" stroke="#A5B4FC" strokeWidth="1.5"/>
            <circle cx="32" cy="26" r="6" fill="#C7D2FE"/>
            <path d="M29 26 L31 28 L35 24" stroke="#6366F1" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </div>
        <p className="text-slate-800 font-semibold text-sm mb-1.5">No tickets assigned yet</p>
        <p className="text-xs text-slate-400 text-center max-w-[220px] leading-relaxed">New assignments will appear here automatically</p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden">
      <div className="px-6 py-3 border-b border-slate-100 flex items-center justify-between">
        <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
          {queue.length} ticket{queue.length !== 1 ? 's' : ''} in your queue
        </span>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm whitespace-nowrap">
          <thead className="bg-slate-50 border-b border-slate-100">
            <tr>
              <th className="px-6 py-3 font-semibold text-[11px] uppercase tracking-wider text-slate-400">Customer</th>
              <th className="px-6 py-3 font-semibold text-[11px] uppercase tracking-wider text-slate-400">Subject</th>
              <th className="px-6 py-3 font-semibold text-[11px] uppercase tracking-wider text-slate-400">Status</th>
              <th className="px-6 py-3 font-semibold text-[11px] uppercase tracking-wider text-slate-400">Category</th>
              <th className="px-6 py-3 font-semibold text-[11px] uppercase tracking-wider text-slate-400">Urgency</th>
              <th className="px-6 py-3 font-semibold text-[11px] uppercase tracking-wider text-slate-400">Assignment</th>
              <th className="px-6 py-3 font-semibold text-[11px] uppercase tracking-wider text-slate-400">Assigned At</th>
              <th className="px-6 py-3" aria-hidden="true" />
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {queue.map((ticket) => (
              <tr
                key={ticket.id}
                id={`queue-row-${ticket.id}`}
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
                  <Badge label={ticket.status} variant={STATUS_VARIANT[ticket.status?.toLowerCase()] || 'gray'} />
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
                <td className="px-6 py-4">
                  {ticket.assignment_reason ? (
                    <AssignmentReasonBadge reason={ticket.assignment_reason} />
                  ) : (
                    <span className="text-slate-400 text-xs">—</span>
                  )}
                </td>
                <td className="px-6 py-4 text-slate-500 text-sm">
                  {ticket.assigned_at ? formatDate(ticket.assigned_at) : '—'}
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
