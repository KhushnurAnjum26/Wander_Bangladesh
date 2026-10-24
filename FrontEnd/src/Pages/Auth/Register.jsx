import { useState } from 'react';
import { api } from '../../config/api';

export default function Register({ onRegister, onNavigate }) {
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'traveller' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setError(''); setLoading(true);
    try {
      const data = await api('/auth/register', { method: 'POST', body: form, auth: false });
      localStorage.setItem('token', data.token);
      onRegister(data.user);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f5ede0] flex items-center justify-center px-4">
      <form onSubmit={submit} className="w-full max-w-sm bg-white rounded-2xl shadow-lg p-8 space-y-4">
        <h2 className="text-2xl font-semibold text-[#1e3d28]">Create account</h2>
        {error && <p className="text-sm text-red-600 bg-red-50 rounded-lg p-2">{error}</p>}
        <input name="name" placeholder="Full name / Agency name" value={form.name} onChange={change} required
          className="w-full border rounded-lg p-3 outline-none focus:border-[#1e3d28]" />
        <input name="email" type="email" placeholder="Email" value={form.email} onChange={change} required
          className="w-full border rounded-lg p-3 outline-none focus:border-[#1e3d28]" />
        <input name="password" type="password" placeholder="Password (min 6)" minLength={6} value={form.password} onChange={change} required
          className="w-full border rounded-lg p-3 outline-none focus:border-[#1e3d28]" />
        <select name="role" value={form.role} onChange={change} className="w-full border rounded-lg p-3 bg-white">
          <option value="traveller">I'm a Traveller</option>
          <option value="agency">I'm a Travel Agency</option>
        </select>
        {form.role === 'agency' && (
          <p className="text-xs text-amber-700 bg-amber-50 rounded-lg p-2">Agency accounts need admin approval before you can publish packages.</p>
        )}
        <button disabled={loading} className="w-full py-3 rounded-full bg-[#1e3d28] text-white font-semibold disabled:opacity-60">
          {loading ? 'Creating…' : 'Register'}
        </button>
        <p className="text-sm text-center">
          Already registered?{' '}
          <button type="button" onClick={() => onNavigate('login')} className="text-[#1e3d28] font-semibold underline">Log in</button>
        </p>
      </form>
    </div>
  );
}