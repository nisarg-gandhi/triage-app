import { Check } from 'lucide-react';

const STEPS = [
  { status: 'open', label: 'Received', description: 'We have your ticket.' },
  { status: 'in_progress', label: 'In progress', description: 'Our team is working on it.' },
  { status: 'resolved', label: 'Resolved', description: 'Your issue has been resolved.' },
];
const CLOSED_STEP = { status: 'closed', label: 'Closed', description: 'This ticket has been closed.' };

/** Shows customers how far their ticket has got. */
export default function StatusTimeline({ status }) {
  const steps = status === 'closed' ? [...STEPS.slice(0, 2), CLOSED_STEP] : STEPS;
  const currentIndex = Math.max(steps.findIndex((step) => step.status === status), 0);

  return (
    <section>
      <h2 className="mb-4 text-lg font-semibold">Progress</h2>
      <ol>
        {steps.map((step, index) => {
          const isCurrent = index === currentIndex;
          const isReached = index <= currentIndex;
          return (
            <li
              key={step.status}
              aria-current={isCurrent ? 'step' : undefined}
              className={`flex gap-3 border border-b-0 border-ink px-4 py-3 last:border-b ${isCurrent ? 'bg-tag' : ''}`}
            >
              <Check className={`mt-0.5 h-5 w-5 shrink-0 ${isReached ? '' : 'invisible'}`} aria-hidden="true" />
              <div className={isReached ? '' : 'text-muted'}>
                <p className="font-semibold">{step.label}</p>
                {isCurrent && <p className="text-sm">{step.description}</p>}
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
