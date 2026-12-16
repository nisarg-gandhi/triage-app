import { useParams } from 'react-router-dom';
import BackLink from '../components/BackLink';
import LoadingTicket from '../components/LoadingTicket';
import StatusTimeline from '../components/StatusTimeline';
import { useLiveTicket } from '../hooks/useLiveTicket';
import { formatDate } from '../utils/formatDate';

function Detail({ label, value }) {
  return (
    <div className="flex justify-between gap-4 border-b border-rule py-2 text-sm">
      <dt className="text-muted">{label}</dt>
      <dd className="font-semibold">{value || '—'}</dd>
    </div>
  );
}

export default function UserTicketDetail() {
  const { id } = useParams();
  const { ticket, isLoading, error } = useLiveTicket(id);

  if (isLoading) return <LoadingTicket />;

  if (error) {
    return (
      <div role="alert" className="space-y-2">
        <BackLink to="/user/dashboard">Your tickets</BackLink>
        <h1 className="font-display text-3xl font-bold">This ticket didn’t load</h1>
        <p className="text-muted">{error}</p>
      </div>
    );
  }

  if (!ticket) return null;

  return (
    <>
      <BackLink to="/user/dashboard">Your tickets</BackLink>
      <div className="mt-4 grid gap-x-12 gap-y-8 lg:grid-cols-[minmax(0,1fr)_18rem]">
        <article>
          <p className="text-sm text-muted">Ticket {ticket.id}, sent {formatDate(ticket.created_at)}</p>
          <h1 className="mt-1 break-words font-display text-4xl font-bold leading-tight tracking-tight text-balance">
            {ticket.subject}
          </h1>
          <p className="mt-6 max-w-prose whitespace-pre-wrap break-words text-lg leading-relaxed">{ticket.message}</p>

          <section className="mt-10 border-t border-ink pt-4">
            <h2 className="text-lg font-semibold">Our reply</h2>
            {ticket.agent_reply ? (
              <>
                {ticket.agent_reply_at && <p className="text-sm text-muted">{formatDate(ticket.agent_reply_at)}</p>}
                <p className="mt-4 max-w-prose whitespace-pre-wrap break-words leading-relaxed">{ticket.agent_reply}</p>
              </>
            ) : (
              <p className="mt-1 text-muted">No reply yet. It will appear here.</p>
            )}
          </section>
        </article>

        <aside className="space-y-8">
          <StatusTimeline status={ticket.status} />
          <section>
            <h2 className="mb-2 text-lg font-semibold">How the AI sorted it</h2>
            <dl>
              <Detail label="Category" value={ticket.category || 'Classifying…'} />
              <Detail label="Urgency" value={ticket.urgency} />
              <Detail label="Sentiment" value={ticket.sentiment} />
            </dl>
          </section>
        </aside>
      </div>
    </>
  );
}
