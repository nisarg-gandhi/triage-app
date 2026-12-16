import { useParams, useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, AlertCircle, RefreshCcw, Clock, MessageSquare } from 'lucide-react';
import Badge from '../components/Badge';
import StatusTimeline from '../components/StatusTimeline';
import { useLiveTicket } from '../hooks/useLiveTicket';
import { formatDate } from '../utils/formatDate';
import { SENTIMENT_VARIANT, STATUS_VARIANT, URGENCY_VARIANT } from '../utils/ticketOptions';

export default function UserTicketDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { ticket, isLoading, error } = useLiveTicket(id);

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-24">
        <RefreshCcw className="w-9 h-9 text-indigo-500 animate-spin mb-4" />
        <p className="text-slate-400 font-medium text-sm">Loading ticket details…</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-center px-6">
        <AlertCircle className="w-12 h-12 text-red-400 mb-4" />
        <h2 className="text-lg font-semibold text-slate-900 mb-2">Failed to load ticket</h2>
        <p className="text-sm text-red-500 mb-6">{error}</p>
        <Link
          to="/user/dashboard"
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-indigo-600 to-violet-600 text-white rounded-xl text-sm font-semibold hover:from-indigo-500 hover:to-violet-500 shadow-md shadow-indigo-500/20 transition-all"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Dashboard
        </Link>
      </div>
    );
  }

  if (!ticket) return null;

  return (
    <div className="space-y-6 pb-10">
      {/* ── Back button ── */}
      <button
        id="back-to-dashboard-btn"
        onClick={() => navigate('/user/dashboard')}
        className="inline-flex items-center gap-1.5 text-sm text-slate-400 hover:text-indigo-600 transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Dashboard
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* ── Main content column ── */}
        <div className="lg:col-span-2 space-y-6">
          {/* Ticket header card */}
          <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden">
            <div className="p-6 border-b border-slate-100">
              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 mb-3">
                <h1 className="text-2xl font-semibold text-slate-900 tracking-tight leading-snug">
                  {ticket.subject}
                </h1>
                <Badge
                  label={ticket.status}
                  variant={STATUS_VARIANT[ticket.status?.toLowerCase()] || 'gray'}
                />
              </div>
              <p className="text-sm text-slate-400">
                Submitted on {formatDate(ticket.created_at)}
              </p>
            </div>

            {/* Message */}
            <div className="p-6 bg-slate-50/60">
              <h3 className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-3">
                Your Message
              </h3>
              <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 text-slate-700 whitespace-pre-wrap leading-relaxed text-sm min-h-[140px]">
                {ticket.message}
              </div>
            </div>

            {/* Agent reply — only rendered when agent_reply is not null */}
            {ticket.agent_reply && (
              <div className="px-6 pb-6">
                <h3 className="text-[11px] font-semibold text-violet-500 uppercase tracking-wider mb-3 flex items-center gap-1.5">
                  <MessageSquare className="w-3.5 h-3.5" />
                  Response From Our Team
                </h3>
                <div className="rounded-xl border border-violet-200/70 shadow-sm p-5 text-slate-700 whitespace-pre-wrap leading-relaxed text-sm" style={{ backgroundColor: '#F5F3FF' }}>
                  {ticket.agent_reply}
                </div>
                {ticket.agent_reply_at && (
                  <p className="mt-2 flex items-center gap-1.5 text-xs text-slate-400">
                    <Clock className="w-3.5 h-3.5" />
                    Replied on {formatDate(ticket.agent_reply_at)}
                  </p>
                )}
              </div>
            )}
          </div>
        </div>

        {/* ── Sidebar column ── */}
        <div className="lg:col-span-1 space-y-4">
          {/* Status timeline */}
          <StatusTimeline status={ticket.status} />

          {/* AI Analysis card — simplified for customers */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-6">
            <h3 className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-4">
              AI Analysis
            </h3>
            <div className="space-y-3">
              {/* Category */}
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm text-slate-500">Category</span>
                <Badge label={ticket.category || 'Classifying…'} variant={ticket.category ? 'indigo' : 'gray'} />
              </div>

              {/* Urgency */}
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm text-slate-500">Urgency</span>
                <Badge
                  label={ticket.urgency}
                  variant={URGENCY_VARIANT[ticket.urgency?.toLowerCase()] || 'gray'}
                />
              </div>

              {/* Sentiment */}
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm text-slate-500">Sentiment</span>
                <Badge
                  label={ticket.sentiment}
                  variant={SENTIMENT_VARIANT[ticket.sentiment?.toLowerCase()] || 'gray'}
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
