import { Link } from 'react-router-dom';
import Logo from '../components/Logo';

/** Yellow bar and one narrow column: login, sign-up and the visitor ticket form. */
export default function FormLayout({ title, intro, children }) {
  return (
    <div className="min-h-screen bg-white font-sans text-ink">
      <header className="border-b border-ink bg-tag px-4">
        <Link to="/" className="mx-auto flex min-h-14 max-w-md items-center">
          <Logo onYellow />
        </Link>
      </header>
      <main className="mx-auto max-w-md px-4 py-10">
        <h1 className="font-display text-4xl font-bold leading-tight tracking-tight">{title}</h1>
        {intro && <p className="mt-2 text-muted">{intro}</p>}
        <div className="mt-8 space-y-6">{children}</div>
      </main>
    </div>
  );
}
