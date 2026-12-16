import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import Logo from '../components/Logo';

export default function UserLayout({ children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-white font-sans text-ink">
      <header className="border-b border-ink bg-tag">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 md:px-8">
          <Link to="/user/dashboard" className="flex min-h-14 items-center">
            <Logo onYellow />
          </Link>
          <div className="flex min-w-0 items-center gap-4 text-sm">
            <span className="truncate">{user?.name}</span>
            <button
              type="button"
              onClick={() => {
                logout();
                navigate('/login');
              }}
              className="min-h-11 shrink-0 font-semibold underline-offset-4 hover:underline"
            >
              Sign out
            </button>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-8 md:px-8">{children}</main>
    </div>
  );
}
