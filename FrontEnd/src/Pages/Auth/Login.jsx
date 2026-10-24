import { useState } from 'react';
import { api } from '../../config/api';

export default function Login({ onLogin, onNavigate }) {
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setError(''); setLoading(true);
    try {
      const data = await api('/auth/login', { method: 'POST', body: form, auth: false });
      localStorage.setItem('token', data.token);
      onLogin(data.user);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f5ede0] flex items-center justify-center px-4">
      <form onSubmit={submit} className="w-full max-w-sm bg-white rounded-2xl shadow-lg p-8 space-y-4">
        <h2 className="text-2xl font-semibold text-[#1e3d28]">Welcome back</h2>
        <p className="text-sm text-gray-500">Log in to Wander Bangladesh</p>
        {error && <p className="text-sm text-red-600 bg-red-50 rounded-lg p-2">{error}</p>}
        <input name="email" type="email" placeholder="Email" value={form.email} onChange={change} required
          className="w-full border rounded-lg p-3 outline-none focus:border-[#1e3d28]" />
        <input name="password" type="password" placeholder="Password" value={form.password} onChange={change} required
          className="w-full border rounded-lg p-3 outline-none focus:border-[#1e3d28]" />
        <button disabled={loading} className="w-full py-3 rounded-full bg-[#1e3d28] text-white font-semibold disabled:opacity-60">
          {loading ? 'Logging in…' : 'Log in'}
        </button>
        <p className="text-sm text-center">
          No account?{' '}
          <button type="button" onClick={() => onNavigate('register')} className="text-[#1e3d28] font-semibold underline">Register</button>
        </p>
        <button type="button" onClick={() => onNavigate('home')} className="w-full text-xs text-gray-400">← Back to home</button>
      </form>
    </div>
  );
}