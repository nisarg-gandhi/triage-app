import { Check } from 'lucide-react';
import Badge from '../Badge';

function Step({ number, title, text, children }) {
  return (
    <li className="flex flex-col border-t-4 border-ink pt-4">
      <h3 className="text-xl font-semibold">{number}. {title}</h3>
      <p className="mt-1 leading-relaxed text-muted">{text}</p>
      <div className="mt-5 flex-1 border border-ink bg-white p-5">{children}</div>
    </li>
  );
}

function Fact({ label, children }) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-rule py-2 last:border-b-0">
      <dt className="text-muted">{label}</dt>
      <dd className="text-right font-semibold">{children}</dd>
    </div>
  );
}

/** One made-up refund request, from the customer's message to the reply. */
export default function TicketStory() {
  return (
    <ol className="grid gap-x-8 gap-y-12 md:grid-cols-2">
      <Step number={1} title="Cara asks for help" text="She writes in her own words and picks no category.">
        <p className="font-semibold">Charged twice for one subscription</p>
        <p className="mt-2 leading-relaxed">
          Hi, I was charged twice this month. Both payments show on my card statement. Please refund the second one.
        </p>
      </Step>

      <Step number={2} title="The AI tags it" text="It sorts the ticket and suggests an agent who handles refunds.">
        <dl>
          <Fact label="Category">Refund Request</Fact>
          <Fact label="Urgency"><Badge label="High" variant="orange" /></Fact>
          <Fact label="Confidence">92% sure</Fact>
          <Fact label="Suggested agent">Asha Rao</Fact>
        </dl>
      </Step>

      <Step number={3} title="Asha checks the draft" text="The AI may not promise a refund. Asha can, so she adds that line.">
        <p className="leading-relaxed">Hi Cara,</p>
        <p className="mt-3 leading-relaxed">
          Thanks for telling us about the two charges this month.{' '}
          <del className="text-muted">Our support team will review it.</del>{' '}
          <ins className="bg-tag px-1 no-underline">I’ve refunded the second payment.</ins>
        </p>
      </Step>

      <Step number={4} title="Cara gets her answer" text="Her page updates by itself while she has it open.">
        <p className="flex items-center gap-2 bg-tag px-4 py-3 font-semibold">
          <Check className="h-5 w-5 shrink-0" aria-hidden="true" />
          Resolved
        </p>
        <p className="mt-4 leading-relaxed">
          Hi Cara, thanks for telling us about the two charges this month. I’ve refunded the second payment.
        </p>
      </Step>
    </ol>
  );
}
