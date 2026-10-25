import { useState, useEffect } from 'react';
import { api } from './config/api';
import Navbar from './components/Navbar';
import Home from './Pages/Home';
import Divisions from './Pages/Divisions';
import DivisionPage from './Pages/DivisionPage';
import Admin from './Pages/Dashboards/Admin';
import Agency from './Pages/Dashboards/Agency';
import Traveller from './Pages/Dashboards/Traveller';
import Login from './Pages/Auth/Login';
import Register from './Pages/Auth/Register';



function App() {
  // Page lives in the URL hash, e.g.  #/divisions   #/division/khulna   #/dashboard/Content
  const readHash = () => {
    const [first, second] = window.location.hash.replace(/^#\/?/, '').split('/');
    if (first === 'division') return { page: 'detail', division: second || 'dhaka' };
    return { page: first || 'home', division: null };
  };

  // These must come BEFORE the effects below that use them
  const [page, setPage] = useState(() => readHash().page);
  const [selectedDivision, setSelectedDivision] = useState(() => readHash().division || 'dhaka');
  const [currentUser, setCurrentUser] = useState(null);
  const [checkingSession, setCheckingSession] = useState(true);

  // Whenever the page changes, write it into the URL
  useEffect(() => {
    const hash = page === 'home' ? '' : page === 'detail' ? `#/division/${selectedDivision}` : `#/${page}`;
    const current = window.location.hash;
    // keep extra parts like #/dashboard/Content (the admin tab) when the page itself didn't change
    if (hash ? !current.startsWith(hash) : current) {
      window.history.pushState(null, '', hash || window.location.pathname);
    }
  }, [page, selectedDivision]);

  // Browser Back / Forward buttons
  useEffect(() => {
    const onPop = () => {
      const { page: p, division } = readHash();
      if (division) setSelectedDivision(division);
      setPage(p);
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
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
          <button onClick={() => navigate('login')} className="mt-5 rounded-lg bg-[#1e3d28] px-5 py-3 text-white">
            Go to Login
          </button>
        </div>
      );
    }

    switch (currentUser.role) {
      case 'admin':
        return <Admin user={currentUser} onExit={() => navigate('home')} onLogout={handleLogout} />;

      case 'traveller':
        return <Traveller user={currentUser} onExit={() => navigate('home')} onLogout={handleLogout} />;

      case 'agency':
        return (
          <div className="min-h-screen bg-[#f5ede0] p-8 text-center">
            <h2 className="text-2xl font-semibold">Agency Dashboard</h2>
            <p className="mt-3">Welcome, {currentUser.name}.</p>
            {!currentUser.isApproved && (
              <p className="mt-3 text-amber-700">Your agency is waiting for admin approval.</p>
            )}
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

  if (page === 'login') return <Login onLogin={handleLogin} onNavigate={navigate} />;
  if (page === 'register') return <Register onRegister={handleLogin} onNavigate={navigate} />;
  if (page === 'dashboard') return renderDashboard();

  return (
    <div className="min-h-screen bg-[#f5ede0]">
      <Navbar currentPage={page} onNavigate={navigate} user={currentUser} onLogout={handleLogout} />

      {page === 'home' && <Home onNavigate={navigate} />}
      {page === 'divisions' && <Divisions onNavigate={navigate} />}
      {page === 'detail' && <DivisionPage divisionId={selectedDivision} onNavigate={navigate} />}
    </div>
  );
}

export default App;