import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { ChevronDown, LogOut, Menu, Search, X } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import Logo from './Logo';
import Notifications from './Notifications';
import Popover from './Popover';

const LINKS = [
  { label: 'Dashboard', path: '/admin/dashboard' },
  { label: 'Tickets', path: '/admin/tickets' },
  { label: 'Customers', path: '/admin/customers', adminOnly: true },
  { label: 'Reports', path: '/admin/reports', adminOnly: true },
];

/** Top bar for agents and admins. On small screens the links and search fold into a menu. */
export default function Header() {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const isAdmin = user?.role === 'admin';
  const links = LINKS.filter((link) => !link.adminOnly || isAdmin);

  const handleSearch = (e) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    navigate(`/admin/tickets?search=${encodeURIComponent(searchQuery)}`);
    setSearchQuery('');
    setIsMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-ink bg-tag">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-6 px-4 md:px-8">
        <Link to="/admin/dashboard" className="flex min-h-14 items-center">
          <Logo onYellow />
        </Link>

        <div
          id="main-menu"
          className={`${isMenuOpen ? 'flex' : 'hidden'} order-last w-full flex-col gap-2 pb-4 lg:order-none lg:flex lg:w-auto lg:flex-1 lg:flex-row lg:items-center lg:gap-6 lg:pb-0`}
        >
          <nav aria-label="Main" className="flex flex-col lg:flex-row lg:gap-6">
            {links.map(({ label, path }) => (
              <NavLink
                key={path}
                to={path}
                onClick={() => setIsMenuOpen(false)}
                className={({ isActive }) =>
                  `flex min-h-11 items-center text-sm underline-offset-8 hover:underline lg:min-h-14 ${
                    isActive ? 'font-bold underline decoration-2' : 'font-medium'
                  }`
                }
              >
                {label}
              </NavLink>
            ))}
          </nav>
          {/* Admins only, because the agent views can't be searched */}
          {isAdmin && (
            <form onSubmit={handleSearch} role="search" className="relative lg:ml-auto lg:w-64">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden="true" />
              <input
                type="search"
                aria-label="Search tickets"
                placeholder="Search tickets"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="min-h-10 w-full border border-ink bg-white pl-9 pr-3 text-sm placeholder:text-muted"
              />
            </form>
          )}
        </div>

        <div className="ml-auto flex items-center gap-2 lg:ml-0">
          <Notifications />
          <Popover
            label={`Account: ${user?.name}`}
            button={
              <>
                <span className="max-w-32 truncate">{user?.name}</span>
                <ChevronDown className="h-4 w-4" aria-hidden="true" />
              </>
            }
          >
            {() => (
              <>
                <p className="border-b border-rule px-4 py-3 text-sm">
                  <span className="block truncate">{user?.email}</span>
                  <span className="block text-muted">Signed in as {user?.role}</span>
                </p>
                <button
                  type="button"
                  onClick={() => {
                    logout();
                    navigate('/login');
                  }}
                  className="flex min-h-11 w-full items-center gap-2 px-4 text-sm font-medium hover:bg-paper"
                >
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                  Sign out
                </button>
              </>
            )}
          </Popover>
          <button
            type="button"
            aria-label={isMenuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={isMenuOpen}
            aria-controls="main-menu"
            onClick={() => setIsMenuOpen(!isMenuOpen)}
            className="flex min-h-11 min-w-11 items-center justify-center lg:hidden"
          >
            {isMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>
    </header>
  );
}
