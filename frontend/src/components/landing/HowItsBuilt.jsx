import { ArrowDown, ArrowRight } from 'lucide-react';

const FLOW = [
  { title: 'The ticket is saved', text: 'Before the AI starts, so a slow or failed AI can’t lose it.' },
  { title: 'The AI classifies it', text: 'A Groq model returns a category, urgency and confidence as JSON.' },
  { title: 'Code checks the answer', text: 'Invented categories and impossible scores are sent to a person.' },
  { title: 'A person decides', text: 'Assigning and replying are always done by someone on the team.' },
];

/** The path of a ticket through the system. Sits on black. */
export default function HowItsBuilt() {
  return (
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
  );
}
