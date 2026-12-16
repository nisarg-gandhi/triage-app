import { useState } from 'react';
import { useParams } from 'react-router-dom';
import ticketService from '../services/ticketService';
import AssignedAgentPanel from '../components/AssignedAgentPanel';
import BackLink from '../components/BackLink';
import ClassificationFeedbackCard from '../components/ClassificationFeedbackCard';
import DraftResponseBox from '../components/DraftResponseBox';
import LoadingTicket from '../components/LoadingTicket';
import StatusActions from '../components/StatusActions';
import TriageTag from '../components/TriageTag';
import { useAuth } from '../contexts/AuthContext';
import { useLiveTicket } from '../hooks/useLiveTicket';
import { formatDate } from '../utils/formatDate';
import { showToast } from '../utils/toast';

export default function TicketDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const { ticket, isLoading, error, mergeTicket } = useLiveTicket(id, { announceAssignment: true });
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(null); // the status being saved, or null

  const handleUpdateStatus = async (newStatus) => {
    setIsUpdatingStatus(newStatus);
    try {
      mergeTicket(await ticketService.updateTicketStatus(ticket.id, newStatus));
      showToast(`Ticket marked as ${newStatus.replace('_', ' ')}`, 'success');
    } catch (err) {
      showToast(`Failed to update status: ${err.message}`, 'error');
    } finally {
      setIsUpdatingStatus(null);
    }
  };

  const handleAssigned = (updatedTicket) => {
    mergeTicket(updatedTicket);
    showToast('Agent assigned successfully', 'success');
  };

  if (isLoading) return <LoadingTicket />;

  if (error) {
    return (
      <div role="alert" className="space-y-2">
        <BackLink to="/admin/tickets">All tickets</BackLink>
        <h1 className="font-display text-3xl font-bold">This ticket didn’t load</h1>
        <p className="text-muted">{error}</p>
      </div>
    );
  }

  if (!ticket) return null;

  const isAdmin = user?.role === 'admin';
  const isAssignedToMe = user?.role === 'agent' && ticket.assigned_agent_id === user.id;

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <BackLink to="/admin/tickets">All tickets</BackLink>
        <StatusActions
          currentStatus={ticket.status}
          isUpdating={isUpdatingStatus}
          onUpdateStatus={handleUpdateStatus}
          role={user?.role}
        />
      </div>

      {/* On a phone: message, AI result, reply. On a wide screen the AI result moves to the side. */}
      <div className="grid gap-x-12 gap-y-8 lg:grid-cols-[minmax(0,1fr)_21rem] lg:grid-rows-[auto_1fr]">
        <article>
          <p className="text-sm text-muted">
            Ticket {ticket.id}, {ticket.status.replace('_', ' ')}, sent {formatDate(ticket.created_at)}
          </p>
          <h1 className="mt-1 break-words font-display text-4xl font-bold leading-tight tracking-tight text-balance">
            {ticket.subject}
          </h1>
          <p className="mt-2 text-sm">
            From <span className="font-semibold">{ticket.customer_name}</span>{' '}
            <a href={`mailto:${ticket.customer_email}`} className="break-all underline underline-offset-2">
              {ticket.customer_email}
            </a>
          </p>
          <p className="mt-6 max-w-prose whitespace-pre-wrap break-words text-lg leading-relaxed">{ticket.message}</p>
        </article>

        <aside className="max-w-md space-y-6 lg:col-start-2 lg:row-span-2 lg:row-start-1">
          <TriageTag ticket={ticket} role={user?.role} />
          {isAdmin && <AssignedAgentPanel ticket={ticket} onAssigned={handleAssigned} />}
          {isAssignedToMe && (
            <>
              <p className="border-t border-ink pt-4 text-sm font-semibold">
                Assigned to you{ticket.assigned_at && `, ${formatDate(ticket.assigned_at)}`}
              </p>
              <ClassificationFeedbackCard ticketId={ticket.id} />
            </>
          )}
        </aside>

        {/* The key starts the text box again when the AI's draft arrives */}
        <DraftResponseBox
          key={ticket.ai_draft_response}
          ticket={ticket}
          canReply={isAdmin || isAssignedToMe}
          onReplySent={mergeTicket}
        />
      </div>
    </>
  );
}
