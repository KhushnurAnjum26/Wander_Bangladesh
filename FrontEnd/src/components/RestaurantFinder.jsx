import { useState } from 'react';
import { api } from '../config/api';

const DIETS = ['halal', 'vegetarian', 'seafood', 'street food', 'family-friendly'];

// "AI dining assistant" box under the restaurants on every division page
export default function RestaurantFinder({ division }) {
  const [form, setForm] = useState({ budget: '$$', cuisine: '', dietary: [], notes: '' });
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const toggle = (d) => setForm((f) => ({ ...f, dietary: f.dietary.includes(d) ? f.dietary.filter((x) => x !== d) : [...f.dietary, d] }));

  const find = async (e) => {
    e.preventDefault();
    setBusy(true); setError('');
    try {
      setResult(await api('/recommendations/restaurants', { method: 'POST', auth: false, body: { ...form, divisionId: division.id } }));
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const field = 'mt-1 block w-full rounded-xl px-3 py-2.5 bg-[#f5ede0] text-[#2a1a0e] outline-none focus:ring-2 focus:ring-[#c4602a]';

  return (
    <div className="mt-10 rounded-3xl bg-[#1e3d28] text-[#f5ede0] p-6 md:p-8">
      <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#f0b88f]">✨ AI dining assistant</p>
      <h3 className="font-display text-2xl md:text-3xl font-semibold mt-1">Not sure where to eat? Tell us what you like.</h3>

      <form onSubmit={find} className="mt-6 grid md:grid-cols-[160px_1fr_1fr_auto] gap-3 items-end">
        <label className="text-sm">Budget
          <select value={form.budget} onChange={(e) => setForm({ ...form, budget: e.target.value })} className={field}>
            <option value="$">$ · Cheap</option>
            <option value="$$">$$ · Mid-range</option>
            <option value="$$$">$$$ · Fine dining</option>
          </select>
        </label>
        <label className="text-sm">Cuisine
          <input value={form.cuisine} onChange={(e) => setForm({ ...form, cuisine: e.target.value })} placeholder="e.g. seafood, Bengali" className={field} />
        </label>
        <label className="text-sm">Anything else?
          <input value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="family dinner, near the river…" className={field} />
        </label>
        <button disabled={busy} className="px-7 py-2.5 rounded-full bg-[#c4602a] font-semibold hover:bg-[#d4783e] disabled:opacity-60">
          {busy ? 'Thinking…' : 'Find'}
        </button>
        <div className="md:col-span-4 flex flex-wrap gap-2" role="group" aria-label="Dietary preferences">
          {DIETS.map((d) => (
            <button type="button" key={d} onClick={() => toggle(d)} aria-pressed={form.dietary.includes(d)}
              className={`px-3 py-1 rounded-full text-sm border transition ${form.dietary.includes(d) ? 'bg-[#f5ede0] text-[#1e3d28] border-[#f5ede0]' : 'border-[#f5ede0]/40 hover:border-[#f5ede0]'}`}>
              {d}
            </button>
          ))}
        </div>
      </form>

      {error && <p className="mt-4 text-sm text-red-200">{error}</p>}

      {result && (
        <div className="mt-6 space-y-3" aria-live="polite">
          {result.picks.length === 0 && <p className="text-[#e3ecd9]">No restaurants are listed for this division yet.</p>}
          {result.picks.map((r, i) => (
            <div key={r.name} className="rounded-2xl bg-[#f5ede0] text-[#2a1a0e] p-4 md:p-5">
              <p className="font-display text-lg font-semibold text-[#1e3d28]">
                {i + 1}. {r.name}
                <span className="ml-2 text-sm font-normal text-[#8a7a68]">{[r.cuisine, r.priceRange, r.rating && `${r.rating}★`].filter(Boolean).join(' · ')}</span>
              </p>
              <p className="text-sm mt-1.5 leading-relaxed">{r.reason}</p>
              {r.location && <p className="text-xs text-[#8a7a68] mt-1.5">📍 {r.location}</p>}
            </div>
          ))}
          {result.tip && <p className="text-sm text-[#e3ecd9] italic">💡 {result.tip}</p>}
          {result.picks.length > 0 && (
            <p className="text-[11px] text-[#c8d8c0]">{result.source === 'ai' ? 'Chosen by AI from our restaurant list' : 'Matched to your preferences'}</p>
          )}
        </div>
      )}
    </div>
  );
}
