import { useState } from 'react';
import { api } from '../../config/api';
import AuthLayout from './AuthLayout';
import { PORTALS } from './portals';

// One component, three portals: portal = 'traveller' | 'agency' | 'admin'
export default function Login({ portal: portalKey = 'traveller', onLogin, onNavigate }) {
  const portal = PORTALS[portalKey];
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setError(''); setLoading(true);
    try {
      // "portal" lets the backend refuse e.g. a traveller account on the admin page
      const data = await api('/auth/login', { method: 'POST', body: { ...form, portal: portalKey }, auth: false });
      localStorage.setItem('token', data.token);
      onLogin(data.user);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const input = `w-full border border-[#d4c8b8] rounded-xl px-4 py-3 bg-white outline-none ${portal.ring}`;

  return (
    <AuthLayout portal={portal} onNavigate={onNavigate}>
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#c4602a]">{portal.eyebrow}</p>
      <h1 className="font-display text-4xl font-light text-[#1e3d28] mt-2">{portal.loginTitle}</h1>
      <p className="text-[#6a5a48] mt-2">{portal.loginText}</p>

      <form onSubmit={submit} className="mt-8 space-y-4">
        {error && <p className="text-sm text-red-700 bg-red-50 border border-red-100 rounded-xl px-4 py-3">{error}</p>}
        <label className="block">
          <span className="text-sm font-medium text-[#4a3a28]">Email</span>
          <input name="email" type="email" autoComplete="email" value={form.email} onChange={change} required className={`${input} mt-1`} />
        </label>
        <label className="block">
          <span className="text-sm font-medium text-[#4a3a28]">Password</span>
          <input name="password" type="password" autoComplete="current-password" value={form.password} onChange={change} required className={`${input} mt-1`} />
        </label>
        <button disabled={loading} className={`w-full py-3 rounded-full text-[#f5ede0] font-semibold disabled:opacity-60 ${portal.accent}`}>
          {loading ? 'Logging in…' : 'Log in'}
        </button>
      </form>

      {portal.registerPage && (
        <p className="text-sm text-center text-[#6a5a48] mt-6">
          No account yet?{' '}
          <button onClick={() => onNavigate(portal.registerPage)} className="font-semibold text-[#1e3d28] underline underline-offset-4">
            {portalKey === 'agency' ? 'Register your agency' : 'Create one'}
          </button>
        </p>
      )}

      {/* Links to the other portals */}
      <div className="mt-10 pt-6 border-t border-[#d4c8b8] flex flex-wrap justify-center gap-x-5 gap-y-2 text-sm">
        {portalKey !== 'traveller' && <button onClick={() => onNavigate('login')} className="text-[#6a5a48] hover:text-[#1e3d28]">Traveller login</button>}
        {portalKey !== 'agency' && <button onClick={() => onNavigate('agency-login')} className="text-[#6a5a48] hover:text-[#1e3d28]">Travel agency? Agency login</button>}
        {/* {portalKey !== 'admin' && <button onClick={() => onNavigate('admin-login')} className="text-[#a89880] hover:text-[#1e3d28]">Admin</button>} */}
        <button onClick={() => onNavigate('home')} className="text-[#a89880] hover:text-[#1e3d28]">← Home</button>
      </div>
    </AuthLayout>
  );
}
