import { useState, useEffect } from 'react';
import { api } from '../config/api';
import PackageCard, { cap } from '../components/PackageCard';

const DIVISIONS = ['dhaka', 'chattogram', 'sylhet', 'mymensingh', 'barishal', 'khulna', 'rajshahi', 'rangpur'];
const CATEGORIES = ['adventure', 'cultural', 'nature', 'water', 'wellness'];

// Public page: every tour package that agencies have published.
export default function Packages({ onOpenPackage }) {
  const [packages, setPackages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [division, setDivision] = useState('');
  const [category, setCategory] = useState('');
  const [maxPrice, setMaxPrice] = useState('');

  useEffect(() => { window.scrollTo(0, 0); }, []);

  // Ask the backend again whenever a filter changes
  useEffect(() => {
    setLoading(true);
    setError('');
    const q = new URLSearchParams();
    if (division) q.set('division', division);
    if (category) q.set('category', category);
    if (maxPrice) q.set('maxPrice', maxPrice);
    api(`/packages${q.toString() ? `?${q}` : ''}`, { auth: false })
      .then((data) => setPackages(Array.isArray(data) ? data : []))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [division, category, maxPrice]);

  const clear = () => { setDivision(''); setCategory(''); setMaxPrice(''); };
  const select = 'rounded-full border border-mist bg-white px-5 py-3 text-base text-bark focus:outline-none focus:border-forest';

  return (
    <div className="min-h-screen bg-cream pt-16">
      <div className="bg-forest text-cream py-16 md:py-20">
        <div className="max-w-7xl mx-auto px-6">
          <p className="text-earth-light text-sm font-semibold tracking-widest uppercase mb-3">Tour packages</p>
          <h1 className="font-display text-4xl md:text-6xl leading-tight">Pick a trip, book it in minutes</h1>
          <p className="mt-4 max-w-2xl text-lg text-cream/80">
            Every package here is made by a verified travel agency. Choose your dates, pay safely online, and chat with the agency afterwards.
          </p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 py-10">
        <div className="flex flex-wrap items-center gap-3 mb-10">
          <select value={division} onChange={(e) => setDivision(e.target.value)} className={select} aria-label="Division">
            <option value="">All divisions</option>
            {DIVISIONS.map((d) => <option key={d} value={d}>{cap(d)}</option>)}
          </select>
          <select value={category} onChange={(e) => setCategory(e.target.value)} className={select} aria-label="Category">
            <option value="">All types</option>
            {CATEGORIES.map((c) => <option key={c} value={c}>{cap(c)}</option>)}
          </select>
          <select value={maxPrice} onChange={(e) => setMaxPrice(e.target.value)} className={select} aria-label="Budget">
            <option value="">Any budget</option>
            <option value="5000">Up to ৳5,000</option>
            <option value="10000">Up to ৳10,000</option>
            <option value="20000">Up to ৳20,000</option>
            <option value="50000">Up to ৳50,000</option>
          </select>
          {(division || category || maxPrice) && (
            <button onClick={clear} className="px-5 py-3 text-earth font-medium hover:underline">Clear filters</button>
          )}
          {!loading && !error && <span className="ml-auto text-bark/60">{packages.length} {packages.length === 1 ? 'package' : 'packages'}</span>}
        </div>

        {loading && <p className="text-center text-bark/60 py-20">Loading packages…</p>}
        {error && <p className="text-center text-red-700 py-20">Could not load packages: {error}</p>}
        {!loading && !error && packages.length === 0 && (
          <div className="text-center py-20">
            <p className="font-display text-2xl text-forest">No packages found</p>
            <p className="text-bark/60 mt-2">Try another division or a bigger budget.</p>
          </div>
        )}

        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
          {packages.map((p) => <PackageCard key={p._id} pkg={p} onOpen={onOpenPackage} />)}
        </div>
      </div>
    </div>
  );
}
