import BackLink from '../components/BackLink';
import PageHeader from '../components/PageHeader';
import TicketForm from '../components/TicketForm';

export default function UserNewTicket() {
  return (
    <>
      <BackLink to="/user/dashboard">Your tickets</BackLink>
      <PageHeader title="New ticket" />
      <TicketForm />
    </>
  );
}
