import { useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, Clock, User, Mail, AlertCircle, RefreshCcw, CheckCircle, UserCheck } from 'lucide-react';
import ticketService from '../services/ticketService';
import AssignedAgentPanel from '../components/AssignedAgentPanel';
import ClassificationFeedbackCard from '../components/ClassificationFeedbackCard';
import TicketMetadata from '../components/TicketMetadata';
import DraftResponseBox from '../components/DraftResponseBox';
import Badge from '../components/Badge';
import StatusActions from '../components/StatusActions';
import { useAuth } from '../contexts/AuthContext';
import { useLiveTicket } from '../hooks/useLiveTicket';
import { formatDate } from '../utils/formatDate';
import { showToast } from '../utils/toast';
import { STATUS_VARIANT } from '../utils/ticketOptions';

export default function TicketDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const role = user?.role;
  const { ticket, isLoading, error, mergeTicket } = useLiveTicket(id, { announceAssignment: true });
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(null); // stores the status being updated to, or null
  const [toastMessage, setToastMessage] = useState(null);

  const handleUpdateStatus = async (newStatus) => {
    if (!ticket || ticket.status.toLowerCase() === newStatus) return;
    
    setIsUpdatingStatus(newStatus);
    try {
      const updatedTicket = await ticketService.updateTicketStatus(ticket.id, newStatus);
      mergeTicket(updatedTicket);

      // Show success toast
      setToastMessage(`Ticket marked as ${newStatus.replace('_', ' ')}`);
      setTimeout(() => setToastMessage(null), 3000);
    } catch (err) {
      alert(`Failed to update status: ${err.message}`);
    } finally {
      setIsUpdatingStatus(null);
    }
  };

  // Called by AssignedAgentPanel when assignment succeeds
  const handleAssigned = (updatedTicket) => {
    mergeTicket(updatedTicket);
    showToast('Agent assigned successfully', 'success');
  };

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <RefreshCcw className="w-9 h-9 text-indigo-500 animate-spin mb-4" />
        <p className="text-slate-400 font-medium">Loading ticket details…</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <AlertCircle className="w-12 h-12 text-red-400 mb-4" />
        <h2 className="text-lg font-semibold text-slate-900 mb-2">Failed to load ticket</h2>
        <p className="text-sm text-red-500 mb-6">{error}</p>
        <Link 
          to="/admin/tickets"
          className="inline-flex items-center px-5 py-2.5 text-sm font-semibold rounded-xl text-white bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 shadow-md shadow-indigo-500/20 transition-all"
        >
          <ArrowLeft className="w-4 h-4 mr-2" /> Back to Tickets
        </Link>
      </div>
    );
  }

  if (!ticket) return null;

  return (
    <div className="max-w-5xl mx-auto pb-10 relative">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-4 right-4 bg-white border border-indigo-100 text-slate-900 px-4 py-3 rounded-xl shadow-lg shadow-indigo-500/10 flex items-center space-x-3 transition-opacity duration-300 z-50">
          <CheckCircle className="w-5 h-5 text-indigo-500" />
          <span className="font-medium capitalize text-sm">{toastMessage}</span>
        </div>
      )}

      {/* Header Actions */}
      <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <button 
          onClick={() => navigate('/admin/tickets')}
          className="flex items-center text-sm text-slate-400 hover:text-indigo-600 transition-colors"
        >
          <ArrowLeft className="w-4 h-4 mr-1.5" /> Back to Tickets
        </button>
        <StatusActions 
          currentStatus={ticket.status} 
          isUpdating={isUpdatingStatus} 
          onUpdateStatus={handleUpdateStatus}
          role={role}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Content (Left Col) */}
        <div className="lg:col-span-2 space-y-6">
          {/* Ticket Header & Message */}
          <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden">
            <div className="p-6 border-b border-slate-100">
              <div className="flex justify-between items-start mb-4 gap-4 flex-col sm:flex-row">
                <h1 className="text-2xl font-semibold text-slate-900 tracking-tight">{ticket.subject}</h1>
                <Badge label={ticket.status} variant={STATUS_VARIANT[ticket.status?.toLowerCase()] || 'gray'} />
              </div>
              <div className="flex flex-wrap items-center gap-4 text-sm text-slate-500">
                <div className="flex items-center">
                  <User className="w-4 h-4 mr-1.5" />
                  <span className="font-medium text-slate-900 mr-1">{ticket.customer_name}</span>
                </div>
                <div className="flex items-center">
                  <Mail className="w-4 h-4 mr-1.5" />
                  <a href={`mailto:${ticket.customer_email}`} className="text-indigo-600 hover:underline">
                    {ticket.customer_email}
                  </a>
                </div>
                <div className="flex items-center">
                  <Clock className="w-4 h-4 mr-1.5" />
                  {formatDate(ticket.created_at)}
                </div>
              </div>
            </div>
            <div className="p-6 bg-slate-50">
              <h3 className="text-xs font-semibold text-slate-900 uppercase tracking-wider mb-4">Original Message</h3>
              <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm text-slate-700 whitespace-pre-wrap leading-relaxed min-h-[150px] text-sm">
                {ticket.message}
              </div>
            </div>
          </div>

          {/* AI Draft Response Box — editable for agents assigned to this ticket; read-only for admins */}
          <DraftResponseBox
            ticket={ticket}
            canReply={
              (role === 'agent' && ticket.assigned_agent_id === user?.id) ||
              role === 'admin'
            }
            onReplySent={mergeTicket}
          />
        </div>

        {/* Sidebar (Right Col) */}
        <div className="lg:col-span-1 space-y-6">
          {/* AI Analysis metadata — hide confidence score from agents (passed via prop) */}
          <TicketMetadata ticket={ticket} role={role} />

          {/* Assigned Agent Panel — admin only */}
          {role === 'admin' && (
            <AssignedAgentPanel ticket={ticket} onAssigned={handleAssigned} />
          )}

          {/* Agent self-confirmation: show a simple "Assigned to you" card */}
          {role === 'agent' && ticket.assigned_agent && (
            <div className="bg-white rounded-2xl border border-slate-200/80 p-6">
              <h3 className="text-xs font-semibold text-slate-900 uppercase tracking-wider mb-3">Assigned To</h3>
              <div className="flex items-center gap-3 p-3 bg-emerald-50 border border-emerald-200/80 rounded-xl">
                <div className="w-8 h-8 rounded-full bg-emerald-500 flex items-center justify-center flex-shrink-0">
                  <UserCheck className="w-4 h-4 text-white" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-slate-900 truncate">{ticket.assigned_agent.name}</p>
                  <p className="text-xs text-emerald-600 font-medium mt-0.5">Assigned to you</p>
                </div>
              </div>
            </div>
          )}

          {/* AI Classification Feedback — agent only, only when ticket is assigned to this agent */}
          {role === 'agent' && ticket.assigned_agent_id === user?.id && (
            <ClassificationFeedbackCard ticketId={ticket.id} />
          )}

          {/* Ticket Info */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-6">
            <h3 className="text-xs font-semibold text-slate-900 uppercase tracking-wider mb-4">Ticket Info</h3>
            <div className="space-y-4">
              <div className="flex justify-between text-sm">
                <span className="text-slate-500">Ticket ID</span>
                <span className="font-mono text-sm font-semibold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-lg">#{ticket.id}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-slate-500">Created</span>
                <span className="font-medium text-slate-900">{formatDate(ticket.created_at)}</span>
              </div>
              {ticket.assigned_at && (
                <div className="flex justify-between text-sm">
                  <span className="text-slate-500">Assigned</span>
                  <span className="font-medium text-slate-900">{formatDate(ticket.assigned_at)}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
