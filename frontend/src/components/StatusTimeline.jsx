import { CheckCircle2, Circle, Clock } from 'lucide-react';

const STEPS = [
  { key: 'open', label: 'Ticket Submitted', description: 'Your ticket has been received.' },
  { key: 'in_progress', label: 'Under Review', description: 'Our team is looking into this.' },
  { key: 'resolved', label: 'Resolved', description: 'Your issue has been resolved.' },
];

const CLOSED_STEP = { key: 'closed', label: 'Closed', description: 'This ticket has been closed.' };

function getStepIndex(status) {
  switch (status) {
    case 'open': return 0;
    case 'in_progress': return 1;
    case 'resolved':
    case 'closed': return 2;
    default: return 0;
  }
}

/** Shows customers how far their ticket has got. */
export default function StatusTimeline({ status }) {
  const activeIndex = getStepIndex(status);
  const isClosed = status === 'closed';
  const isFinished = status === 'resolved' || isClosed;
  const steps = isClosed ? [...STEPS.slice(0, 2), CLOSED_STEP] : STEPS;

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 p-6">
      <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-5">
        Ticket Progress
      </h3>
      <ol className="relative space-y-0">
        {steps.map((step, idx) => {
          const isComplete = isFinished || idx < activeIndex;
          const isActive = idx === activeIndex && !isFinished;
          const isFuture = idx > activeIndex && !isFinished;

          return (
            <li key={step.key} className="flex gap-4">
              {/* Connector + Icon */}
              <div className="flex flex-col items-center">
                <div
                  className={`
                    w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 z-10 transition-colors
                    ${isComplete || isFinished
                      ? 'bg-emerald-500 text-white'
                      : isActive
                      ? 'bg-indigo-600 text-white ring-4 ring-indigo-100'
                      : 'bg-slate-100 text-slate-300'}
                  `}
                >
                  {isComplete || isFinished ? (
                    <CheckCircle2 className="w-4 h-4" />
                  ) : isActive ? (
                    <Clock className="w-4 h-4" />
                  ) : (
                    <Circle className="w-4 h-4" />
                  )}
                </div>
                {/* Vertical connector */}
                {idx < steps.length - 1 && (
                  <div
                    className={`w-0.5 flex-1 my-1 min-h-[24px] rounded-full transition-colors ${
                      isComplete || isFinished ? 'bg-emerald-400' : 'bg-slate-200'
                    }`}
                  />
                )}
              </div>

              {/* Text */}
              <div className="pb-6 pt-1 min-w-0">
                <p
                  className={`text-sm font-semibold leading-tight ${
                    isComplete || isFinished
                      ? 'text-emerald-700'
                      : isActive
                      ? 'text-indigo-700'
                      : 'text-slate-400'
                  }`}
                >
                  {step.label}
                </p>
                <p className={`text-xs mt-0.5 ${isFuture ? 'text-slate-300' : 'text-slate-500'}`}>
                  {step.description}
                </p>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
