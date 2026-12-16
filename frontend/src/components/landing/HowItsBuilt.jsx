import { ArrowDown, ArrowRight } from 'lucide-react';

const FLOW = [
  { title: 'The ticket is saved', text: 'Before the AI starts, so a slow or failed AI can’t lose it.' },
  { title: 'The AI classifies it', text: 'A Groq model returns a category, urgency and confidence as JSON.' },
  { title: 'Code checks the answer', text: 'Invented categories and impossible scores are sent to a person.' },
  { title: 'A person decides', text: 'Assigning and replying are always done by someone on the team.' },
];

const STACK = [
  ['Frontend', 'React, Tailwind CSS'],
  ['Backend', 'FastAPI, SQLAlchemy'],
  ['Database', 'PostgreSQL'],
  ['AI', 'gpt-oss models on Groq'],
  ['Live updates', 'Server-Sent Events'],
];

/** The path of a ticket through the system, and what it's built with. Sits on black. */
export default function HowItsBuilt() {
  return (
    <>
      <ol className="grid gap-10 lg:grid-cols-4">
        {FLOW.map(({ title, text }, index) => (
          <li key={title} className="relative border border-white p-5">
            <h3 className="text-lg font-semibold text-tag">{title}</h3>
            <p className="mt-2 leading-relaxed">{text}</p>
            {index < FLOW.length - 1 && (
              <>
                <ArrowRight className="absolute -right-8 top-1/2 hidden h-6 w-6 -translate-y-1/2 lg:block" aria-hidden="true" />
                <ArrowDown className="absolute -bottom-8 left-1/2 h-6 w-6 -translate-x-1/2 lg:hidden" aria-hidden="true" />
              </>
            )}
          </li>
        ))}
      </ol>

      <dl className="mt-12 grid gap-6 border-t border-white pt-6 sm:grid-cols-2 lg:grid-cols-5">
        {STACK.map(([layer, tools]) => (
          <div key={layer}>
            <dt className="text-sm text-rule">{layer}</dt>
            <dd className="font-semibold">{tools}</dd>
          </div>
        ))}
      </dl>

      <a
        href="https://github.com/nisarg-gandhi/triage-app"
        target="_blank"
        rel="noopener noreferrer"
        className="mt-10 inline-flex min-h-11 items-center border border-white px-4 text-sm font-semibold outline-offset-4 hover:bg-white hover:text-ink focus-visible:outline-white"
      >
        Read the code on GitHub
      </a>
    </>
  );
}
