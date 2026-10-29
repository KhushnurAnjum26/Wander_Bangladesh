import { useState, useEffect } from 'react';
import SearchBox from './SearchBox';

export default function Navbar({ currentPage, onNavigate, user, onLogout }) {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const isHome = currentPage === 'home';

  const dashboardLabel = {
    admin: 'Admin Dashboard',
    agency: 'Agency Dashboard',
    traveller: 'Traveller Dashboard',
  }[user?.role];

  const openDashboard = () => {
    onNavigate('dashboard');
    setMenuOpen(false);
  };

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        scrolled || !isHome
          ? 'bg-[#f5ede0]/95 backdrop-blur-sm border-b border-[#c8bfb0] shadow-sm'
          : 'bg-transparent'
      }`}
    >
      <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
        {/* Logo */}
        <button
          onClick={() => onNavigate('home')}
          className="flex items-center gap-2 group"
        >
          <div className="w-10 h-10 rounded-full bg-[#1e3d28] flex items-center justify-center text-[#f5ede0] text-sm font-bold tracking-wider font-[var(--font-display)]">
            R
          </div>

          <span
            className={`font-[var(--font-display)] font-semibold text-2xl tracking-tight transition-colors ${
              scrolled || !isHome
                ? 'text-[#1e3d28]'
                : 'text-[#f5ede0]'
            }`}
          >
            Explore<span className="text-[#c4602a]">Bangladesh</span>
          </span>
        </button>

        {/* Desktop navigation */}
        <nav className="hidden md:flex items-center gap-10">
          {[
            { label: 'Home', page: 'home' },
            { label: 'Divisions', page: 'divisions' },
            { label: 'Contact', page: 'contact' },
            { label: 'Packages', page: 'packages' },
          ].map(({ label, page }) => (
            <button
              key={page}
              onClick={() => onNavigate(page)}
              className={`text-lg font-medium tracking-wide transition-colors relative group ${
                scrolled || !isHome
                  ? currentPage === page
                    ? 'text-[#c4602a]'
                    : 'text-[#2a1a0e] hover:text-[#1e3d28]'
                  : currentPage === page
                    ? 'text-[#c4602a]'
                    : 'text-[#f5ede0]/90 hover:text-[#f5ede0]'
              }`}
            >
              {label}
              <span
                className={`absolute -bottom-1 left-0 h-[1.5px] bg-[#c4602a] transition-all duration-300 ${
                  currentPage === page
                    ? 'w-full'
                    : 'w-0 group-hover:w-full'
                }`}
              />
            </button>
          ))}

          {/* <SearchBox onNavigate={onNavigate} variant="nav" light={isHome && !scrolled} /> */}

          {(!isHome || scrolled) && (
            <SearchBox onNavigate={onNavigate} variant="nav" />
          )}

          {/* Role-specific portal button */}
          {dashboardLabel && (
            <button
              onClick={openDashboard}
              className="ml-2 px-6 py-2.5 bg-[#1e3d28] text-[#f5ede0] text-base font-medium rounded-full hover:bg-[#2d5a3c] transition-colors"
            >
              {dashboardLabel}
            </button>
          )}

          {user ? (
            <button
              onClick={onLogout}
              className="px-6 py-2.5 border border-[#1e3d28] text-[#1e3d28] bg-[#f5ede0] text-base font-medium rounded-full hover:bg-[#1e3d28] hover:text-[#f5ede0] transition-colors"
            >
              Log out
            </button>
          ) : (
            <button
              onClick={() => onNavigate('login')}
              className="ml-2 px-6 py-2.5 bg-[#c4602a] text-[#f5ede0] text-base font-medium rounded-full hover:bg-[#a84f21] transition-colors"
            >
              Log in
            </button>
          )}
        </nav>

        {/* Mobile menu toggle */}
        <button
          className="md:hidden p-2"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label="Toggle menu"
        >
          <div
            className={`w-5 h-0.5 mb-1.5 ${
              scrolled || !isHome ? 'bg-[#2a1a0e]' : 'bg-[#f5ede0]'
            }`}
          />
          <div
            className={`w-5 h-0.5 mb-1.5 ${
              scrolled || !isHome ? 'bg-[#2a1a0e]' : 'bg-[#f5ede0]'
            }`}
          />
          <div
            className={`w-3 h-0.5 ${
              scrolled || !isHome ? 'bg-[#2a1a0e]' : 'bg-[#f5ede0]'
            }`}
          />
        </button>
      </div>

      {/* Mobile dropdown */}
      {menuOpen && (
        <div className="md:hidden bg-[#f5ede0] border-t border-[#c8bfb0] px-6 py-4 flex flex-col gap-4">
          <button
            onClick={() => {
              onNavigate('home');
              setMenuOpen(false);
            }}
            className="text-left text-base font-medium text-[#2a1a0e] hover:text-[#1e3d28]"
          >
            Home
          </button>

          <button
            onClick={() => {
              onNavigate('divisions');
              setMenuOpen(false);
            }}
            className="text-left text-base font-medium text-[#2a1a0e] hover:text-[#1e3d28]"
          >
            Divisions
          </button>

          <button
            onClick={() => {
              onNavigate('contact');
              setMenuOpen(false);
            }}
            className="text-left text-sm font-medium text-[#2a1a0e] hover:text-[#1e3d28]"
          >
            Contact
          </button>

                    <SearchBox onNavigate={onNavigate} variant="full" onDone={() => setMenuOpen(false)} />

          <button
            onClick={() => {
              onNavigate('packages');
              setMenuOpen(false);
            }}
            className="text-left text-base font-medium text-[#2a1a0e] hover:text-[#1e3d28]"
          >
            Packages
          </button>

               {dashboardLabel && (
            <button
              onClick={openDashboard}
              className="px-6 py-2.5 bg-[#1e3d28] text-[#f5ede0] text-sm font-medium rounded-full text-center"
            >
              {dashboardLabel}
            </button>
          )}

          {user ? (
            <button
              onClick={() => { onLogout(); setMenuOpen(false); }}
              className="px-6 py-2.5 border border-[#1e3d28] text-[#1e3d28] text-sm font-medium rounded-full"
            >
              Log out
            </button>
          ) : (
            <button
              onClick={() => { onNavigate('login'); setMenuOpen(false); }}
              className="px-6 py-2.5 bg-[#c4602a] text-[#f5ede0] text-sm font-medium rounded-full"
            >
              Log in
            </button>
          )}
        </div>
      )}
    </header>
  );
}