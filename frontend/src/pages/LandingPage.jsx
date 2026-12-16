import { Link } from 'react-router-dom';
import Button from '../components/Button';
import Logo from '../components/Logo';
import TriageTag from '../components/TriageTag';

const EXAMPLE = {
  subject: 'Charged twice for one subscription',
  message: 'Hi, I was charged twice this month. Both payments show on my card statement. Please refund the second one.',
  category: 'Refund Request',
  urgency: 'High',
  sentiment: 'Negative',
  confidence: 0.92,
};

const STEPS = [
  { title: 'The AI reads it', text: 'It picks one of seven categories, an urgency and a sentiment, and drafts a reply.' },
  { title: 'It says how sure it is', text: 'Below 70%, the ticket is marked for a person to check.' },
  { title: 'Your team decides', text: 'Triage suggests an agent. Nothing is assigned or sent until someone on your team does it.' },
];

const ROLES = [
  { title: 'Customers', text: 'Send a ticket, follow its progress live and read the reply.' },
  { title: 'Agents', text: 'Work through their own queue, edit the draft and tell the AI when it was wrong.' },
  { title: 'Admins', text: 'Assign tickets, see the numbers and export everything as CSV.' },
];

const CONTAINER = 'mx-auto max-w-7xl px-4 md:px-8';

function TextColumns({ id, title, items }) {
  return (
    <section id={id} className={`${CONTAINER} py-16`}>
      <h2 className="font-display text-4xl font-bold leading-tight tracking-tight">{title}</h2>
      <div className="mt-8 grid gap-8 md:grid-cols-3">
        {items.map((item) => (
          <div key={item.title} className="border-t border-ink pt-4">
            <h3 className="text-lg font-semibold">{item.title}</h3>
            <p className="mt-1 max-w-prose leading-relaxed text-muted">{item.text}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

export default function LandingPage() {
  return (
    <div className="bg-white font-sans text-ink">
      <header className="bg-tag">
        <div className={`${CONTAINER} flex flex-wrap items-center gap-x-6 py-2`}>
          <Logo onYellow />
          <nav aria-label="Main" className="ml-auto flex items-center gap-6 text-sm font-medium">
            <a href="#how-it-works" className="hidden min-h-11 items-center underline-offset-4 hover:underline sm:flex">How it works</a>
            <Link to="/login" className="flex min-h-11 items-center underline-offset-4 hover:underline">Sign in</Link>
            <Button id="nav-get-started" to="/register">Create account</Button>
          </nav>
        </div>
      </header>

      <main>
        <section className="border-b border-ink bg-tag">
          <div className={`${CONTAINER} grid items-center gap-12 py-12 md:py-20 lg:grid-cols-[minmax(0,1fr)_24rem]`}>
            <div>
              <h1 className="font-display text-5xl font-bold leading-none tracking-tight text-balance sm:text-6xl lg:text-7xl">
                Tag it. Sort it. Answer the urgent one first.
              </h1>
              <p className="mt-6 max-w-lg text-lg leading-relaxed">
                Triage reads each support ticket, tags it with a category and urgency, and drafts a reply for your team to check.
              </p>
              <Button id="nav-submit-ticket" variant="dark" to="/submit-ticket" className="mt-8">Submit a ticket</Button>
            </div>
            <figure>
              <blockquote className="mb-6">
                <p className="text-lg font-semibold">{EXAMPLE.subject}</p>
                <p className="mt-1">{EXAMPLE.message}</p>
              </blockquote>
              <TriageTag ticket={EXAMPLE} />
              <figcaption className="mt-2 text-sm">An example ticket and its tag</figcaption>
            </figure>
          </div>
        </section>

        <TextColumns id="how-it-works" title="What happens to a ticket" items={STEPS} />
        <TextColumns title="Who it’s for" items={ROLES} />
      </main>

      <footer className="border-t border-ink">
        <div className={`${CONTAINER} flex flex-wrap items-center justify-between gap-4 py-6 text-sm`}>
          <span>Triage, a portfolio project</span>
          <a
            href="https://github.com/nisarg-gandhi/triage-app"
            target="_blank"
            rel="noopener noreferrer"
            className="flex min-h-11 items-center font-semibold underline underline-offset-4"
          >
            Source code on GitHub
          </a>
        </div>
      </footer>
    </div>
  );
}
