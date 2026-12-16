import { useState } from 'react';
import { Link } from 'react-router-dom';
import ticketService from '../services/ticketService';
import Button from '../components/Button';
import Field from '../components/Field';
import FormError from '../components/FormError';
import FormLayout from '../layouts/FormLayout';

const EMPTY_FORM = { name: '', email: '', subject: '', message: '' };
const MAX_MESSAGE_LENGTH = 5000;

export default function PublicTicketSubmit() {
  const [form, setForm] = useState(EMPTY_FORM);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState(null); // { ticketId, email }

  const set = (field) => (e) => setForm((prev) => ({ ...prev, [field]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setIsSubmitting(true);
    try {
      const payload = Object.fromEntries(Object.entries(form).map(([key, value]) => [key, value.trim()]));
      const result = await ticketService.submitPublicTicket(payload);
      setSent({ ticketId: result.ticket_id, email: payload.email });
    } catch (err) {
      setError(err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (sent) {
    return (
      <FormLayout title={`Ticket ${sent.ticketId} is in`}>
        <p role="status">
          To follow it and read the reply, sign in with the Google account for{' '}
          <span className="break-all font-semibold">{sent.email}</span>.
        </p>
        <div className="flex flex-wrap gap-2">
          <Button to="/login" variant="primary">Sign in</Button>
          <Button onClick={() => { setSent(null); setForm(EMPTY_FORM); }}>Submit another ticket</Button>
        </div>
      </FormLayout>
    );
  }

  return (
    <FormLayout title="Submit a ticket" intro="You don’t need an account.">
      <form onSubmit={handleSubmit} className="space-y-4">
        <Field id="pub-name" label="Name" autoComplete="name" required maxLength={100} value={form.name} onChange={set('name')} />
        <Field id="pub-email" label="Email" type="email" autoComplete="email" required value={form.email} onChange={set('email')} />
        <Field id="pub-subject" label="Subject" required minLength={3} maxLength={200} value={form.subject} onChange={set('subject')} />
        <Field
          id="pub-message"
          label="Message"
          as="textarea"
          rows={6}
          required
          minLength={10}
          maxLength={MAX_MESSAGE_LENGTH}
          hint={`${form.message.length.toLocaleString()} / ${MAX_MESSAGE_LENGTH.toLocaleString()}`}
          value={form.message}
          onChange={set('message')}
        />
        <FormError>{error}</FormError>
        <Button id="pub-submit" type="submit" variant="primary" isBusy={isSubmitting} className="w-full">
          Submit ticket
        </Button>
      </form>
      <p className="text-sm">
        Have an account?{' '}
        <Link to="/login" className="font-semibold underline underline-offset-4">Sign in</Link>
      </p>
    </FormLayout>
  );
}
