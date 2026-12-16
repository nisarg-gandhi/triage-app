import { Link } from 'react-router-dom';
import AssignmentReasonBadge from './AssignmentReasonBadge';
import Badge from './Badge';
import DataTable from './DataTable';
import { formatDate } from '../utils/formatDate';
import { STATUS_VARIANT, URGENCY_VARIANT } from '../utils/ticketOptions';

const COLUMNS = {
  customer: {
    header: 'Customer',
    cell: (ticket) => (
      <>
        <span className="block">{ticket.customer_name}</span>
        <span className="block text-muted">{ticket.customer_email}</span>
      </>
    ),
  },
  status: {
    header: 'Status',
    cell: (ticket) => <Badge label={ticket.status} variant={STATUS_VARIANT[ticket.status]} />,
  },
  category: {
    header: 'Category',
    cell: (ticket) => ticket.category || <span className="text-muted">Classifying…</span>,
  },
  urgency: {
    header: 'Urgency',
    cell: (ticket) => ticket.urgency && <Badge label={ticket.urgency} variant={URGENCY_VARIANT[ticket.urgency.toLowerCase()]} />,
  },
  sentiment: { header: 'Sentiment', cell: (ticket) => ticket.sentiment },
  created: { header: 'Sent', cell: (ticket) => formatDate(ticket.created_at) },
  assignment: { header: 'Assignment', cell: (ticket) => <AssignmentReasonBadge reason={ticket.assignment_reason} /> },
  assignedAt: { header: 'Assigned at', cell: (ticket) => formatDate(ticket.assigned_at) },
};

/**
 * Tickets in a table. The whole row links to the ticket.
 * @param {string[]} columns - Keys of COLUMNS, shown after the subject
 * @param {string} basePath - '/admin/tickets' or '/user/tickets'
 */
export default function TicketTable({ tickets, columns, basePath = '/admin/tickets', ...tableProps }) {
  const subject = {
    header: 'Ticket',
    cell: (ticket) => (
      <>
        <Link
          to={`${basePath}/${ticket.id}`}
          className="block max-w-xs truncate font-semibold underline-offset-4 after:absolute after:inset-0 hover:underline hover:after:bg-ink/5"
        >
          {ticket.subject}
        </Link>
        {/* No category yet means the AI is still working */}
        {ticket.needs_review && ticket.category && <span className="block font-medium text-danger">Needs review</span>}
      </>
    ),
  };

  return <DataTable rows={tickets} columns={[subject, ...columns.map((name) => COLUMNS[name])]} {...tableProps} />;
}
