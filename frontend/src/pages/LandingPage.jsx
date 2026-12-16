import { Link } from 'react-router-dom';
import Button from '../components/Button';
import Logo from '../components/Logo';
import TriageTag from '../components/TriageTag';
import ConfidenceComparison from '../components/landing/ConfidenceComparison';
import HowItsBuilt from '../components/landing/HowItsBuilt';
import ProductScreenshot from '../components/landing/ProductScreenshot';
import Section, { CONTAINER } from '../components/landing/Section';
import TicketStory from '../components/landing/TicketStory';

const EXAMPLE = {
  subject: 'Charged twice for one subscription',
  message: 'Hi, I was charged twice this month. Both payments show on my card statement. Please refund the second one.',
  category: 'Refund Request',
  urgency: 'High',
  sentiment: 'Negative',
  confidence: 0.92,
};

const ROLES = [
  ['Customers', 'send a ticket, follow it live and read the reply.'],
  ['Agents', 'work through their queue, edit drafts and correct the AI.'],
  ['Admins', 'assign tickets, see the numbers and export to CSV.'],
];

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

        <div className={`${CONTAINER} pt-10 md:pt-16`}>
          <ProductScreenshot />
        </div>

        <Section id="how-it-works" title="Follow one ticket">
          <TicketStory />
          <ul className="mt-16 grid gap-6 md:grid-cols-3">
            {ROLES.map(([role, text]) => (
              <li key={role} className="border-t border-rule pt-4 leading-relaxed">
                <span className="font-semibold">{role}</span> {text}
              </li>
            ))}
          </ul>
        </Section>

        <Section
          title="It tells you when it isn’t sure"
          intro="The AI scores its own confidence. Below 70%, the ticket is marked for review."
          className="bg-paper"
        >
          <ConfidenceComparison />
        </Section>

        <Section title="How it’s built" intro="The AI suggests, code checks, and people decide." className="bg-ink text-white">
          <HowItsBuilt />
        </Section>

        <Section
          title="Submit a ticket and watch it get tagged"
          intro="Create an account to follow your ticket live. To just send one, you don’t need an account."
          className="bg-tag"
        >
          <div className="flex flex-wrap gap-3">
            <Button variant="dark" to="/register">Create account</Button>
            <Button to="/submit-ticket">Submit without an account</Button>
          </div>
        </Section>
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
