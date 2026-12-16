import { URGENCIES } from '../utils/ticketOptions';

const LEVELS = [...URGENCIES].reverse(); // most urgent first

function UrgencyBand({ level, isSelected }) {
  if (!isSelected) {
    return <li className="border-t-2 border-dashed border-ink px-5 py-2 text-muted">{level}</li>;
  }
  return (
    <li
      aria-current="true"
      className={`flex items-center justify-between border-t-2 border-dashed border-ink px-5 py-3 ${
        level === 'Critical' ? 'bg-danger text-white' : 'bg-tag'
      }`}
    >
      <span className="font-display text-3xl font-bold leading-none">{level}</span>
      <span className="text-sm font-medium">This ticket</span>
    </li>
  );
}

/**
 * The AI's answer, drawn as the paper tag used in medical triage.
 * @param {string} label - Name for screen readers. Must differ when a page shows several tags.
 */
export default function TriageTag({ ticket, role, label = 'AI result' }) {
  const isClassifying = !ticket.category;
  // Older tickets saved raw error text here when the AI failed. Don't show that.
  const reasoning = ticket.routing_reasoning?.startsWith('Error:') ? null : ticket.routing_reasoning;
  // Agents judge the answer themselves, so they don't see the score
  const showConfidence = role !== 'agent' && ticket.confidence != null;

  return (
    <section aria-label={label}>
      {/* Two layers, because clip-path also cuts off a normal border */}
      <div className="tag-shape bg-ink p-0.5">
        <div className="tag-shape bg-white">
          <div className="px-5 pb-4 pt-5">
            <span aria-hidden="true" className="mx-auto mb-4 block h-6 w-6 rounded-full bg-ink" />
            <p className="text-sm text-muted">Sorted by AI</p>
            <h2 className="font-display text-3xl font-bold leading-tight">
              {isClassifying ? 'Classifying…' : ticket.category}
            </h2>
            {!isClassifying && (
              <p className="mt-2 flex flex-wrap justify-between gap-x-4 text-sm">
                {ticket.sentiment && <span>Sentiment: {ticket.sentiment.toLowerCase()}</span>}
                {showConfidence && <span>{Math.round(ticket.confidence * 100)}% sure</span>}
              </p>
            )}
          </div>
          {ticket.needs_review && !isClassifying && (
            <p className="bg-ink px-5 py-2 text-sm font-semibold text-white">Needs review: the AI isn’t sure</p>
          )}
          <ul aria-label="Urgency" className="font-medium">
            {LEVELS.map((level) => (
              <UrgencyBand key={level} level={level} isSelected={level === ticket.urgency} />
            ))}
          </ul>
        </div>
      </div>
      {reasoning && (
        <p className="mt-4 text-sm leading-relaxed">
          <span className="font-semibold">Why: </span>
          {reasoning}
        </p>
      )}
    </section>
  );
}
