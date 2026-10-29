import { useState, useEffect } from 'react';
import { api } from '../config/api';
import { money, cap } from '../components/PackageCard';

const tomorrow = () => new Date(Date.now() + 86400000).toISOString().slice(0, 10);
const addDays = (date, n) => new Date(new Date(date).getTime() + n * 86400000).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

// One package: photos, details and the "Book now" box.
export default function PackageDetails({ packageId, user, onNavigate }) {
  const [pkg, setPkg] = useState(null);
  const [error, setError] = useState('');
  const [photo, setPhoto] = useState(0);
  const [date, setDate] = useState('');
  const [people, setPeople] = useState(1);
  const [busy, setBusy] = useState(false);
  const [bookError, setBookError] = useState('');

  useEffect(() => { window.scrollTo(0, 0); }, [packageId]);

  useEffect(() => {
    setPkg(null);
    setError('');
    api(`/packages/${packageId}`, { auth: false })
      .then(setPkg)
      .catch((e) => setError(e.message));
  }, [packageId]);

  if (error) {
    return (
      <div className="min-h-screen bg-cream pt-16 flex flex-col items-center justify-center gap-4 text-center px-6">
        <p className="font-display text-3xl text-forest">This package is not available</p>
        <p className="text-bark/60">{error}</p>
        <button onClick={() => onNavigate('packages')} className="px-6 py-3 rounded-full bg-forest text-cream">Back to packages</button>
      </div>
    );
  }
  if (!pkg) return <div className="min-h-screen bg-cream pt-16 flex items-center justify-center text-bark/60">Loading…</div>;

  const hidden = !pkg.isActive || ['draft', 'paused'].includes(pkg.status);
  const futureDates = (pkg.availableDates || []).filter((d) => new Date(d) > new Date()).map((d) => d.slice(0, 10));
  const total = pkg.price * people;
  const isTraveller = user?.role === 'traveller';

  // Step 1: create the booking. Step 2: ask for the SSLCommerz page. Step 3: send the traveller there.
  const book = async () => {
    setBookError('');
    if (!date) return setBookError('Please choose your travel date.');
    setBusy(true);
    try {
      const booking = await api('/package-bookings', { method: 'POST', body: { packageId: pkg._id, travelDate: date, people } });
      const pay = await api(`/payments/init/${booking._id}`, { method: 'POST' });
      window.location.href = pay.url;
    } catch (e) {
      setBookError(e.message);
      setBusy(false);
    }
  };

  const images = pkg.images?.length ? pkg.images : [];

  return (
    <div className="min-h-screen bg-cream pt-16">
      <div className="max-w-7xl mx-auto px-6 py-8">
        <button onClick={() => onNavigate('packages')} className="text-forest font-medium hover:underline mb-6">← All packages</button>

        <div className="grid gap-10 lg:grid-cols-[1fr_400px]">
          {/* Left: photos and details */}
          <div>
            <div className="h-72 md:h-105 rounded-3xl overflow-hidden bg-forest">
              {images.length ? (
                <img src={images[photo]} alt={pkg.title} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-linear-to-br from-forest to-forest-light text-cream/80 font-display text-4xl">{cap(pkg.division)}</div>
              )}
            </div>
            {images.length > 1 && (
              <div className="flex gap-3 mt-3 overflow-x-auto">
                {images.map((src, i) => (
                  <button key={src + i} onClick={() => setPhoto(i)} className={`shrink-0 w-24 h-16 rounded-xl overflow-hidden border-2 ${i === photo ? 'border-earth' : 'border-transparent'}`}>
                    <img src={src} alt="" className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}

            <p className="mt-8 text-earth text-sm font-semibold tracking-widest uppercase">{cap(pkg.division)}{pkg.category ? ` · ${cap(pkg.category)}` : ''}</p>
            <h1 className="font-display text-4xl md:text-5xl text-forest mt-2 leading-tight">{pkg.title}</h1>

            <div className="grid grid-cols-3 gap-4 mt-8">
              {[
                ['Duration', `${pkg.durationDays} ${pkg.durationDays === 1 ? 'day' : 'days'}`],
                ['Group size', `Up to ${pkg.maxPeople}`],
                ['Rating', pkg.rating ? `${Number(pkg.rating).toFixed(1)} ★` : 'New'],
              ].map(([k, v]) => (
                <div key={k} className="bg-white rounded-2xl p-5 border border-mist/60">
                  <p className="text-bark/60 text-sm">{k}</p>
                  <p className="font-display text-xl text-forest mt-1">{v}</p>
                </div>
              ))}
            </div>

            <h2 className="font-display text-2xl text-forest mt-10">About this trip</h2>
            <p className="mt-3 text-lg text-bark/80 leading-relaxed whitespace-pre-line">{pkg.description || 'The agency has not added a description yet.'}</p>

            {pkg.agency?.name && (
              <div className="mt-10 bg-forest text-cream rounded-3xl p-6 flex items-center gap-4">
                <div className="w-14 h-14 rounded-full bg-earth flex items-center justify-center font-display text-2xl">{pkg.agency.name.charAt(0)}</div>
                <div>
                  <p className="text-cream/70 text-sm">Organised by</p>
                  <p className="font-display text-xl">{pkg.agency.name}</p>
                </div>
              </div>
            )}
          </div>

          {/* Right: booking box */}
          <aside className="lg:sticky lg:top-24 self-start bg-white rounded-3xl p-7 border border-mist/60 shadow-lg">
            <p className="text-bark/60">Price</p>
            <p className="font-display text-4xl text-forest">{money(pkg.price)}<span className="text-lg text-bark/60 font-body"> / person</span></p>

            {hidden ? (
              <p className="mt-6 text-amber-700">This package is not open for booking right now.</p>
            ) : (
              <div className="mt-6 flex flex-col gap-5">
                <label className="flex flex-col gap-2">
                  <span className="font-medium text-bark">Travel date</span>
                  {futureDates.length ? (
                    <select value={date} onChange={(e) => setDate(e.target.value)} className="rounded-xl border border-mist px-4 py-3">
                      <option value="">Choose a date</option>
                      {futureDates.map((d) => <option key={d} value={d}>{addDays(d, 0)}</option>)}
                    </select>
                  ) : (
                    <input type="date" min={tomorrow()} value={date} onChange={(e) => setDate(e.target.value)} className="rounded-xl border border-mist px-4 py-3" />
                  )}
                </label>

                <div className="flex flex-col gap-2">
                  <span className="font-medium text-bark">People</span>
                  <div className="flex items-center gap-4">
                    <button onClick={() => setPeople((p) => Math.max(1, p - 1))} className="w-11 h-11 rounded-full border border-mist text-xl hover:bg-cream">−</button>
                    <span className="font-display text-2xl w-8 text-center">{people}</span>
                    <button onClick={() => setPeople((p) => Math.min(pkg.maxPeople, p + 1))} className="w-11 h-11 rounded-full border border-mist text-xl hover:bg-cream">+</button>
                  </div>
                </div>

                <div className="rounded-2xl bg-cream p-5">
                  <div className="flex justify-between text-bark/70"><span>{money(pkg.price)} × {people}</span><span>{money(total)}</span></div>
                  {date && <p className="text-sm text-bark/60 mt-2">{addDays(date, 0)} → {addDays(date, pkg.durationDays - 1)}</p>}
                  <div className="flex justify-between font-display text-2xl text-forest mt-3 pt-3 border-t border-mist/60"><span>Total</span><span>{money(total)}</span></div>
                </div>

                {bookError && <p className="text-red-700 text-sm">{bookError}</p>}

                {!user && (
                  <button onClick={() => onNavigate('login')} className="w-full py-4 rounded-full bg-earth text-cream text-lg font-medium hover:bg-earth-dark transition-colors">
                    Log in to book
                  </button>
                )}
                {user && !isTraveller && <p className="text-amber-700 text-sm">Only traveller accounts can book. You are logged in as {user.role}.</p>}
                {isTraveller && (
                  <button onClick={book} disabled={busy} className="w-full py-4 rounded-full bg-earth text-cream text-lg font-medium hover:bg-earth-dark transition-colors disabled:opacity-60">
                    {busy ? 'Taking you to payment…' : 'Book and pay now'}
                  </button>
                )}
                <p className="text-sm text-bark/60 text-center">Secure payment with SSLCommerz: bKash, Nagad, cards and more.</p>
              </div>
            )}
          </aside>
        </div>
      </div>
    </div>
  );
}
