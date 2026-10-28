import { useEffect, useMemo, useState } from "react";
import { api } from "../config/api";
import { divisions as localDivisions } from "../data/bangladesh";

const fmt = (n) => `৳${Number(n || 0).toLocaleString()}`;
const cap = (s = "") => s.charAt(0).toUpperCase() + s.slice(1);

export default function Packages({ user, onNavigate }) {
  const [packages, setPackages] = useState([]);
  const [divisions, setDivisions] = useState(localDivisions);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [division, setDivision] = useState("all");
  const [selected, setSelected] = useState(null); // package being booked

  useEffect(() => {
    window.scrollTo(0, 0);
    api("/packages", { auth: false })
      .then((list) =>
        setPackages((list || []).filter((p) => !p.status || p.status === "published"))
      )
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
    api("/divisions", { auth: false })
      .then((d) => d?.length && setDivisions(d))
      .catch(() => {});
  }, []);

  const imageFor = (p) =>
    p.images?.[0] || divisions.find((d) => d.id === p.division)?.cardImage || "";

  // only divisions that actually have packages
  const chips = useMemo(() => {
    const ids = [...new Set(packages.map((p) => p.division))];
    return ids.map((id) => ({ id, name: divisions.find((d) => d.id === id)?.name || cap(id) }));
  }, [packages, divisions]);

  const shown = packages.filter((p) => division === "all" || p.division === division);

  return (
    <div className="min-h-screen bg-cream pt-32 pb-20">
      <div className="max-w-7xl mx-auto px-6">
        <p className="text-earth text-xs font-semibold tracking-[0.2em] uppercase mb-3">Tour Packages</p>
        <h1 className="font-display text-forest text-4xl md:text-5xl font-light mb-3">
          Book a guided journey
        </h1>
        <p className="text-[#4a3a28] mb-8 max-w-2xl">
          Hand-built tours from trusted local agencies. Pick a package, choose your date and book in a minute.
        </p>

        {/* Division filter */}
        <div className="flex flex-wrap gap-2 mb-10">
          {[{ id: "all", name: "All" }, ...chips].map((c) => (
            <button
              key={c.id}
              onClick={() => setDivision(c.id)}
              className={`px-4 py-2 rounded-full text-sm font-medium border transition-colors ${
                division === c.id
                  ? "bg-forest text-cream border-forest"
                  : "bg-cream-dark text-[#4a3a28] border-[#d4c8b8] hover:border-forest"
              }`}
            >
              {c.name}
            </button>
          ))}
        </div>

        {loading && <p className="text-[#6a5a48]">Loading packages…</p>}
        {error && <p className="text-red-600">{error}</p>}
        {!loading && !error && shown.length === 0 && (
          <p className="text-[#6a5a48]">No packages available for this selection yet.</p>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {shown.map((p) => (
            <div key={p._id} className="bg-cream rounded-2xl overflow-hidden border border-[#d4c8b8] hover:border-forest hover:shadow-lg transition-all flex flex-col">
              <div className="h-48 bg-[#d4c8b8]">
                {imageFor(p) && <img src={imageFor(p)} alt={p.title} className="w-full h-full object-cover" />}
              </div>
              <div className="p-5 flex flex-col flex-1">
                <p className="text-earth text-[10px] font-bold uppercase tracking-wider mb-1">
                  {cap(p.division)} · {p.durationDays} {p.durationDays > 1 ? "days" : "day"}
                  {p.category ? ` · ${cap(p.category)}` : ""}
                </p>
                <h3 className="font-display text-forest text-xl font-semibold mb-2">{p.title}</h3>
                <p className="text-[#4a3a28] text-sm leading-relaxed line-clamp-3 mb-4">{p.description}</p>
                <div className="mt-auto flex items-center justify-between">
                  <div>
                    <p className="text-forest font-semibold">{fmt(p.price)} <span className="text-xs font-normal text-[#6a5a48]">/ person</span></p>
                    <p className="text-xs text-[#8a7a68]">
                      {p.rating ? `★ ${p.rating}` : "New"}{p.agency?.name ? ` · by ${p.agency.name}` : ""}
                    </p>
                  </div>
                  <button
                    onClick={() => setSelected(p)}
                    className="px-5 py-2.5 bg-earth text-cream text-sm font-semibold rounded-full hover:bg-earth-light transition-colors"
                  >
                    Book now
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {selected && (
        <BookModal pkg={selected} user={user} onNavigate={onNavigate} onClose={() => setSelected(null)} />
      )}
    </div>
  );
}

function BookModal({ pkg, user, onNavigate, onClose }) {
  const today = new Date().toISOString().slice(0, 10);
  // Agency-defined dates if present (future only), else free date picker
  const dates = useMemo(
    () => (pkg.availableDates || []).map((d) => String(d).slice(0, 10)).filter((d) => d > today).sort(),
    [pkg, today]
  );
  const [date, setDate] = useState(dates[0] || "");
  const [people, setPeople] = useState(1);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  const max = pkg.maxPeople || 20;
  const total = pkg.price * people;
  const isTraveller = user?.role === "traveller";

  const book = async () => {
    setError("");
    if (!date) return setError("Please choose a travel date.");
    setBusy(true);
    try {
      await api("/package-bookings", { method: "POST", body: { packageId: pkg._id, travelDate: date, people } });
      setDone(true);
    } catch (e) {
      setError(e.message);
    }
    setBusy(false);
  };

  return (
    <div className="fixed inset-0 z-[100] bg-black/50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-cream rounded-2xl w-full max-w-md p-6 shadow-xl" onClick={(e) => e.stopPropagation()}>
        {done ? (
          <div className="text-center py-4">
            <div className="w-12 h-12 rounded-full bg-forest text-cream flex items-center justify-center mx-auto mb-4 text-xl">✓</div>
            <h3 className="font-display text-forest text-2xl mb-2">Booking created</h3>
            <p className="text-sm text-[#4a3a28] mb-6">
              Open My journeys and press <b>Pay online</b> to confirm your seat.
            </p>
            <button onClick={() => onNavigate("dashboard")} className="w-full py-3 rounded-xl bg-earth text-cream font-semibold">
              Go to My journeys
            </button>
          </div>
        ) : (
          <>
            <div className="flex items-start justify-between mb-4">
              <div>
                <p className="text-earth text-[10px] font-bold uppercase tracking-wider">{cap(pkg.division)} · {pkg.durationDays} days</p>
                <h3 className="font-display text-forest text-xl font-semibold">{pkg.title}</h3>
              </div>
              <button onClick={onClose} className="text-[#6a5a48] text-xl leading-none">×</button>
            </div>

            {!user ? (
              <div className="py-2">
                <p className="text-sm text-[#4a3a28] mb-4">Please log in as a traveller to book this package.</p>
                <button onClick={() => onNavigate("login")} className="w-full py-3 rounded-xl bg-forest text-cream font-semibold">
                  Traveller login
                </button>
              </div>
            ) : !isTraveller ? (
              <p className="text-sm text-[#4a3a28] py-2">Only traveller accounts can book packages.</p>
            ) : (
              <div className="space-y-4">
                <label className="block text-sm">
                  <span className="text-[#6a5a48] text-xs font-semibold uppercase tracking-wider">Travel date</span>
                  {dates.length ? (
                    <select value={date} onChange={(e) => setDate(e.target.value)} className="mt-1 w-full rounded-xl border border-[#d4c8b8] bg-white/60 p-3">
                      {dates.map((d) => (
                        <option key={d} value={d}>{new Date(d).toDateString()}</option>
                      ))}
                    </select>
                  ) : (
                    <input type="date" min={today} value={date} onChange={(e) => setDate(e.target.value)} className="mt-1 w-full rounded-xl border border-[#d4c8b8] bg-white/60 p-3" />
                  )}
                </label>

                <div>
                  <span className="text-[#6a5a48] text-xs font-semibold uppercase tracking-wider">Travellers</span>
                  <div className="mt-1 flex items-center gap-4">
                    <button onClick={() => setPeople((n) => Math.max(1, n - 1))} className="w-10 h-10 rounded-full border border-[#d4c8b8] text-lg">−</button>
                    <span className="w-6 text-center font-semibold">{people}</span>
                    <button onClick={() => setPeople((n) => Math.min(max, n + 1))} className="w-10 h-10 rounded-full border border-[#d4c8b8] text-lg">+</button>
                    <span className="text-xs text-[#8a7a68]">max {max}</span>
                  </div>
                </div>

                <div className="flex items-center justify-between border-t border-[#d4c8b8] pt-4">
                  <span className="text-sm text-[#4a3a28]">{fmt(pkg.price)} × {people}</span>
                  <span className="font-display text-forest text-2xl font-semibold">{fmt(total)}</span>
                </div>

                {error && <p className="text-sm text-red-600">{error}</p>}

                <button disabled={busy} onClick={book} className="w-full py-3 rounded-xl bg-earth text-cream font-semibold disabled:opacity-50">
                  {busy ? "Booking…" : "Book now"}
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}