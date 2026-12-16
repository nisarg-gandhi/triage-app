import TriageTag from '../TriageTag';

const EXAMPLES = [
  {
    message: 'The app crashes every time I upload a file above 10 MB.',
    outcome: 'Clear message, confident answer. An admin can assign it straight away.',
    ticket: { category: 'Bug Report', urgency: 'Critical', sentiment: 'Negative', confidence: 0.96 },
  },
  {
    message: 'The thing I use every day stopped working. Please help.',
    outcome: 'Vague message, unsure answer. It’s marked so a person checks it first.',
    ticket: { category: 'General Inquiry', urgency: 'Medium', sentiment: 'Neutral', confidence: 0.55, needs_review: true },
  },
];

/** A confident and an unsure answer, side by side. */
export default function ConfidenceComparison() {
  return (
    <div className="grid gap-x-16 gap-y-12 md:grid-cols-2">
      {EXAMPLES.map(({ message, outcome, ticket }) => (
        <div key={message} className="max-w-md">
          <blockquote className="mb-5 text-lg leading-relaxed md:min-h-14">“{message}”</blockquote>
          <TriageTag ticket={ticket} label={`Example result: ${ticket.category}`} />
          <p className="mt-4 font-medium leading-relaxed">{outcome}</p>
        </div>
      ))}
    </div>
  );
}
