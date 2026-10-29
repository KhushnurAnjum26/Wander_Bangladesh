import { useState, useEffect } from 'react';
import { api } from './config/api';
import Navbar from './components/Navbar';
import Home from './Pages/Home';
import Divisions from './Pages/Divisions';
import DivisionPage from './Pages/DivisionPage';
import Contact from './Pages/Contact';
import Packages from './Pages/Packages';
import PackageDetails from './Pages/PackageDetails';
import ContactStrip from './components/ContactStrip';
import Admin from './Pages/Dashboards/Admin';
import Agency from './Pages/Dashboards/Agency';
import Traveller from './Pages/Dashboards/Traveller';
import Login from './Pages/Auth/Login';
import Register from './Pages/Auth/Register';

// Login / sign-up pages: page name -> which portal and form
const AUTH_PAGES = {
  login: { portal: 'traveller', form: 'login' },
  register: { portal: 'traveller', form: 'register' },
  'agency-login': { portal: 'agency', form: 'login' },
  'agency-register': { portal: 'agency', form: 'register' },
  // Admin login has a secret address (set in FrontEnd/.env.local) and no links to it anywhere
  [import.meta.env.VITE_ADMIN_LOGIN_PATH || 'admin-login']: { portal: 'admin', form: 'login' },
};

function App() {
  // Page lives in the URL hash, e.g.  #/divisions   #/division/khulna   #/agency-login   #/dashboard/Content
  const readHash = () => {
    const [first, second] = window.location.hash.replace(/^#\/?/, '').split('/');
    if (first === 'division') return { page: 'detail', division: second || 'dhaka' };
    if (first === 'package' && second) return { page: 'package', division: null, packageId: second };
    return { page: first || 'home', division: null };
  };

  // useState lines must come BEFORE the effects that use them
  const [page, setPage] = useState(() => readHash().page);
  const [selectedDivision, setSelectedDivision] = useState(() => readHash().division || 'dhaka');
  const [selectedPackage, setSelectedPackage] = useState(() => readHash().packageId || null);
  const [paymentNotice, setPaymentNotice] = useState(null); // shown after SSLCommerz sends the traveller back
  const [currentUser, setCurrentUser] = useState(null);
  const [checkingSession, setCheckingSession] = useState(true);

  // Whenever the page changes, write it into the URL
  useEffect(() => {
    const hash = page === 'home' ? '' : page === 'detail' ? `#/division/${selectedDivision}` : page === 'package' ? `#/package/${selectedPackage}` : `#/${page}`;
    const current = window.location.hash;
    // keep extra parts like #/dashboard/Content (the admin tab) when the page itself didn't change
    if (hash ? !current.startsWith(hash) : current) {
      window.history.pushState(null, '', hash || window.location.pathname);
    }
  }, [page, selectedDivision, selectedPackage]);

  // Browser Back / Forward buttons
  useEffect(() => {
    const onPop = () => {
      const { page: p, division, packageId } = readHash();
      if (division) setSelectedDivision(division);
      if (packageId) setSelectedPackage(packageId);
      setPage(p);
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  // SSLCommerz sends the traveller back to  /?payment=success|failed|cancelled  -> show a message, then clean the URL
  useEffect(() => {
    const result = new URLSearchParams(window.location.search).get('payment');
    if (!result) return;
    setPaymentNotice(result);
    window.history.replaceState(null, '', window.location.pathname);
  }, []);

  // Stay logged in after page refresh
  useEffect(() => {
    if (!localStorage.getItem('token')) {
      setCheckingSession(false);
      return;
    }
    api('/auth/me')
      .then(setCurrentUser)
      .catch(() => localStorage.removeItem('token'))
      .finally(() => setCheckingSession(false));
  }, []);

  const navigate = (target, divisionId) => {
    if (divisionId) setSelectedDivision(divisionId);
    setPage(target);
  };

  const openPackage = (id) => {
    setSelectedPackage(id);
    setPage('package');
  };

  const handleLogin = (user) => {
    setCurrentUser(user);
    setPage('dashboard');
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    setCurrentUser(null);
    setPage('home');
  };

  const renderDashboard = () => {
    if (!currentUser) {
      return (
        <div className="min-h-screen bg-[#f5ede0] p-8 text-center">
          <h2 className="text-2xl font-semibold">Please log in to access your dashboard.</h2>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <button onClick={() => navigate('login')} className="rounded-full bg-[#1e3d28] px-5 py-3 text-white">Traveller login</button>
            <button onClick={() => navigate('agency-login')} className="rounded-full bg-[#c4602a] px-5 py-3 text-white">Agency login</button>
            {/* <button onClick={() => navigate('admin-login')} className="rounded-full border border-[#1e3d28] px-5 py-3">Admin login</button> */}
          </div>
        </div>
      );
    }

    switch (currentUser.role) {
      case 'admin':
        return <Admin user={currentUser} onExit={() => navigate('home')} onLogout={handleLogout} />;

      case 'traveller':
        return <Traveller user={currentUser} onExit={() => navigate('home')} onLogout={handleLogout} />;

      case 'agency':
        if (currentUser.isApproved) {
          return <Agency user={currentUser} onExit={() => navigate('home')} onLogout={handleLogout} />;
        }
        return (
          <div className="min-h-screen bg-[#f5ede0] p-8 text-center">
            <h2 className="text-2xl font-semibold">Agency Dashboard</h2>
            <p className="mt-3">Welcome, {currentUser.name}.</p>
            <p className="mt-3 text-amber-700">Your agency is waiting for admin approval.</p>
            <div className="mt-5 space-x-3">
              <button onClick={() => navigate('home')} className="rounded-lg bg-[#1e3d28] px-5 py-3 text-white">
                Back to Home
              </button>
              <button onClick={handleLogout} className="rounded-lg border border-[#1e3d28] px-5 py-3">
                Log out
              </button>
            </div>
          </div>
        );

      default:
        return (
          <div className="p-8 text-center">
            You are not authorized to access this dashboard.
            <button onClick={() => navigate('home')} className="ml-3 underline">Go Home</button>
          </div>
        );
    }
  };

  if (checkingSession) {
    return <div className="min-h-screen bg-[#f5ede0] flex items-center justify-center">Loading…</div>;
  }

  const auth = AUTH_PAGES[page];
  if (auth) {
    return (
      <div className="min-h-screen bg-[#f5ede0]">
        <Navbar currentPage={page} onNavigate={navigate} user={currentUser} onLogout={handleLogout} />
        <div className="pt-16">
          {auth.form === 'login'
            ? <Login key={page} portal={auth.portal} onLogin={handleLogin} onNavigate={navigate} />
            : <Register key={page} portal={auth.portal} onRegister={handleLogin} onNavigate={navigate} />}
        </div>
      </div>
    );
  }
  // if (page === 'dashboard') return renderDashboard();
if (page === 'dashboard') {
  return (
    <div className="min-h-screen bg-[#f5ede0]">
      <Navbar currentPage={page} onNavigate={navigate} user={currentUser} onLogout={handleLogout} />
      <div className="pt-16">{renderDashboard()}</div>
    </div>
  );
}

  return (
    <div className="min-h-screen bg-[#f5ede0]">
      <Navbar currentPage={page} onNavigate={navigate} user={currentUser} onLogout={handleLogout} />

      {page === 'home' && <Home onNavigate={navigate} onOpenPackage={openPackage} />}
      {page === 'divisions' && <Divisions onNavigate={navigate} />}
      {page === 'detail' && <DivisionPage divisionId={selectedDivision} onNavigate={navigate} />}
      {page === 'contact' && <Contact onNavigate={navigate} user={currentUser} />}
      {page === 'packages' && <Packages onOpenPackage={openPackage} />}
      {page === 'package' && <PackageDetails packageId={selectedPackage} user={currentUser} onNavigate={navigate} />}

      {paymentNotice && (
        <div className="fixed inset-0 z-[60] bg-black/50 flex items-center justify-center px-6">
          <div className="bg-white rounded-3xl p-8 max-w-md w-full text-center shadow-2xl">
            <p className="text-5xl">{paymentNotice === 'success' ? '✅' : '⚠️'}</p>
            <h2 className="font-display text-3xl text-forest mt-4">
              {paymentNotice === 'success' ? 'Payment received' : paymentNotice === 'cancelled' ? 'Payment cancelled' : 'Payment failed'}
            </h2>
            <p className="text-bark/70 mt-3">
              {paymentNotice === 'success'
                ? 'Your trip is booked. You can see it, chat with the agency and download your itinerary from your dashboard.'
                : 'No money was taken. Your booking is saved, so you can try paying again from your dashboard.'}
            </p>
            <div className="mt-6 flex gap-3 justify-center">
              <button onClick={() => { setPaymentNotice(null); currentUser ? navigate('dashboard') : navigate('login'); }} className="px-6 py-3 rounded-full bg-forest text-cream">Go to dashboard</button>
              <button onClick={() => setPaymentNotice(null)} className="px-6 py-3 rounded-full border border-forest text-forest">Close</button>
            </div>
          </div>
        </div>
      )}

      {(page === 'divisions' || page === 'detail') && <ContactStrip onNavigate={navigate} />}
    </div>
  );
}

export default App;