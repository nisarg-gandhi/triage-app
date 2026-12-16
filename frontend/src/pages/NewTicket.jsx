import BackLink from '../components/BackLink';
import PageHeader from '../components/PageHeader';
import TicketForm from '../components/TicketForm';

export default function NewTicket() {
  return (
    <>
      <BackLink to="/admin/tickets">All tickets</BackLink>
      <PageHeader title="New ticket" />
      <TicketForm />
    </>
  );
}
