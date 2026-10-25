import { useState } from 'react';
import { api } from '../../config/api';
import AuthLayout from './AuthLayout';
import { PORTALS, DIVISION_OPTIONS } from './portals';

// Sign-up for travellers and agencies (admins are created from the admin dashboard)
export default function Register({ portal: portalKey = 'traveller', onRegister, onNavigate }) {
  const portal = PORTALS[portalKey];
  const isAgency = portalKey === 'agency';
  const [form, setForm] = useState({
    name: '', email: '', password: '', confirm: '',
    companyName: '', phone: '', licenseNumber: '', address: '', division: '',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (form.password !== form.confirm) return setError('Passwords do not match');
    setLoading(true);
    try {
      const { confirm, ...rest } = form; // eslint-disable-line no-unused-vars
      const body = isAgency ? { ...rest, role: 'agency' } : { name: rest.name, email: rest.email, password: rest.password, phone: rest.phone, role: 'traveller' };
      const data = await api('/auth/register', { method: 'POST', body, auth: false });
      localStorage.setItem('token', data.token);
      onRegister(data.user);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const input = `w-full border border-[#d4c8b8] rounded-xl px-4 py-2.5 bg-white outline-none ${portal.ring}`;
  const Field = ({ label, name, type = 'text', required = true, placeholder, autoComplete }) => (
    <label className="block">
      <span className="text-sm font-medium text-[#4a3a28]">{label}{!required && <span className="text-[#a89880]"> (optional)</span>}</span>
      <input name={name} type={type} value={form[name]} onChange={change} required={required} placeholder={placeholder} autoComplete={autoComplete} className={`${input} mt-1`} />
    </label>
  );

  return (
    <AuthLayout portal={portal} onNavigate={onNavigate}>
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#c4602a]">{portal.eyebrow}</p>
      <h1 className="font-display text-4xl font-light text-[#1e3d28] mt-2">{portal.registerTitle}</h1>
      <p className="text-[#6a5a48] mt-2">{portal.registerText}</p>

      <form onSubmit={submit} className="mt-8 space-y-4">
        {error && <p className="text-sm text-red-700 bg-red-50 border border-red-100 rounded-xl px-4 py-3">{error}</p>}

        {isAgency && (
          <div className="rounded-2xl border border-[#d4c8b8] bg-[#ede3d2] p-4 space-y-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#8a7a68]">Company details (for verification)</p>
            {Field({ label: 'Company name', name: 'companyName', placeholder: 'Bengal Trails Ltd.' })}
            <div className="grid sm:grid-cols-2 gap-4">
              {Field({ label: 'Trade licence number', name: 'licenseNumber', required: false })}
              {Field({ label: 'Phone', name: 'phone', type: 'tel', placeholder: '01XXXXXXXXX', autoComplete: 'tel' })}
            </div>
            {Field({ label: 'Office address', name: 'address', required: false })}
            <label className="block">
              <span className="text-sm font-medium text-[#4a3a28]">Main division</span>
              <select name="division" value={form.division} onChange={change} required className={`${input} mt-1 capitalize`}>
                <option value="">Choose…</option>
                {DIVISION_OPTIONS.map((d) => <option key={d} value={d}>{d.charAt(0).toUpperCase() + d.slice(1)}</option>)}
              </select>
            </label>
          </div>
        )}

        {Field({ label: isAgency ? 'Contact person' : 'Full name', name: 'name', autoComplete: 'name' })}
        {Field({ label: 'Email', name: 'email', type: 'email', autoComplete: 'email' })}
        {!isAgency && Field({ label: 'Phone', name: 'phone', type: 'tel', required: false, autoComplete: 'tel' })}
        <div className="grid sm:grid-cols-2 gap-4">
          {Field({ label: 'Password (min 6)', name: 'password', type: 'password', autoComplete: 'new-password' })}
          {Field({ label: 'Confirm password', name: 'confirm', type: 'password', autoComplete: 'new-password' })}
        </div>

        {isAgency && (
          <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-4 py-3">
            Your agency can publish packages after our team approves it. This usually takes 1–2 working days.
          </p>
        )}

        <button disabled={loading} className={`w-full py-3 rounded-full text-[#f5ede0] font-semibold disabled:opacity-60 ${portal.accent}`}>
          {loading ? 'Creating account…' : isAgency ? 'Submit for verification' : 'Create account'}
        </button>
      </form>

      <p className="text-sm text-center text-[#6a5a48] mt-6">
        Already registered?{' '}
        <button onClick={() => onNavigate(portal.loginPage)} className="font-semibold text-[#1e3d28] underline underline-offset-4">Log in</button>
      </p>
      <div className="mt-8 pt-6 border-t border-[#d4c8b8] flex justify-center gap-5 text-sm">
        {isAgency
          ? <button onClick={() => onNavigate('register')} className="text-[#6a5a48] hover:text-[#1e3d28]">Sign up as a traveller instead</button>
          : <button onClick={() => onNavigate('agency-register')} className="text-[#6a5a48] hover:text-[#1e3d28]">Register a travel agency</button>}
        <button onClick={() => onNavigate('home')} className="text-[#a89880] hover:text-[#1e3d28]">← Home</button>
      </div>
    </AuthLayout>
  );
}
