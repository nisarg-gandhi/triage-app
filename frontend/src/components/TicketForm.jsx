import { useState } from 'react';
import ticketService from '../services/ticketService';
import Button from './Button';
import Field from './Field';
import FormError from './FormError';

const EMPTY_FORM = { subject: '', message: '' };

/** For people with an account. Visitors use PublicTicketSubmit. */
export default function TicketForm() {
  const [form, setForm] = useState(EMPTY_FORM);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSent, setIsSent] = useState(false);
  const [error, setError] = useState('');

  const set = (field) => (e) => {
    setIsSent(false);
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setIsSubmitting(true);
    try {
      await ticketService.createTicket(form);
      setForm(EMPTY_FORM);
      setIsSent(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="max-w-xl space-y-4">
      {isSent && <p role="status" className="border border-ink bg-tag px-4 py-3 font-semibold">Your ticket is in.</p>}
      <FormError>{error}</FormError>
      <Field id="subject" label="Subject" required minLength={3} maxLength={200} value={form.subject} onChange={set('subject')} />
      <Field id="message" label="Message" as="textarea" rows={6} required minLength={10} maxLength={5000} value={form.message} onChange={set('message')} />
      <Button type="submit" variant="primary" isBusy={isSubmitting}>Submit ticket</Button>
    </form>
  );
}
