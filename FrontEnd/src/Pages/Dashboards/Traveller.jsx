import { useCallback, useEffect, useMemo, useState } from 'react';
import ReviewBox from './ReviewBox';
import { api, downloadFile } from '../../config/api';

/* ------------------------------------------------------------------ *
 *  Traveller dashboard — every screen reads/writes the backend API.   *
 *  Endpoints used:                                                    *
 *   /traveller/overview|preferences|search   /bookings  /saved-places *
 *   /payments/wallet|transactions|methods    /messages  /support      *
 *   /notifications   /divisions                                       *
 * ------------------------------------------------------------------ */

function Icon({ name, className = 'w-5 h-5' }) {
    const paths = {
        home: <><path d="M3 10.5 12 3l9 7.5"/><path d="M5.5 9.5V21h13V9.5M9 21v-7h6v7"/></>,
        calendar: <><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/></>,
        heart: <path d="M20.8 4.7a5.5 5.5 0 0 0-7.8 0L12 5.8l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.4 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z"/>,
        message: <path d="M21 15a4 4 0 0 1-4 4H8l-5 3V7a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4Z"/>,
        settings: <><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1-2.8 2.8-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.6v.2h-4V21a1.7 1.7 0 0 0-1-1.6 1.7 1.7 0 0 0-1.9.3l-.1.1L4.2 17l.1-.1a1.7 1.7 0 0 0 .3-1.9A1.7 1.7 0 0 0 3 14H2.8v-4H3a1.7 1.7 0 0 0 1.6-1 1.7 1.7 0 0 0-.3-1.9L4.2 7 7 4.2l.1.1a1.7 1.7 0 0 0 1.9.3 1.7 1.7 0 0 0 1-1.6v-.2h4V3a1.7 1.7 0 0 0 1 1.6 1.7 1.7 0 0 0 1.9-.3l.1-.1L19.8 7l-.1.1a1.7 1.7 0 0 0-.3 1.9 1.7 1.7 0 0 0 1.6 1h.2v4H21a1.7 1.7 0 0 0-1.6 1Z"/></>,
        map: <><path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3Z"/><path d="M9 3v15M15 6v15"/></>,
        briefcase: <><rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V4h8v3M3 12h18M10 12v2h4v-2"/></>,
        users: <><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8"/></>,
        chart: <><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></>,
        shield: <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"/>,
        bell: <><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9"/><path d="M10 21h4"/></>,
        search: <><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></>,
        arrow: <><path d="M5 12h14M13 6l6 6-6 6"/></>,
        check: <path d="m5 12 4 4L19 6"/>,
        clock: <><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></>,
        plus: <path d="M12 5v14M5 12h14"/>,
        compass: <><circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5Z"/></>,
        logout: <><path d="M10 17l5-5-5-5M15 12H3"/><path d="M14 3h6v18h-6"/></>,
        menu: <path d="M4 7h16M4 12h16M4 17h16"/>,
    };
    return (<svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {paths[name]}
    </svg>);
}

const NAV = [
    { label: 'Overview', icon: 'home' },
    { label: 'My journeys', icon: 'map' },
    { label: 'Saved places', icon: 'heart' },
    { label: 'Payments', icon: 'briefcase' },
    { label: 'Messages', icon: 'message' },
    { label: 'Preferences', icon: 'settings' },
];

const bdt = (n) => `৳${Math.abs(Math.round(Number(n) || 0)).toLocaleString('en-US')}`;
const fmtDate = (s) => (s ? new Date(`${String(s).slice(0, 10)}T00:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '');
const range = (a, b) => (a === b ? fmtDate(a) : `${fmtDate(a)} – ${fmtDate(b)}`);
const timeAgo = (iso) => {
    if (!iso) return '';
    const m = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
    if (m < 1) return 'Just now';
    if (m < 60) return `${m}m ago`;
    if (m < 1440) return `${Math.round(m / 60)}h ago`;
    if (m < 10080) return `${Math.round(m / 1440)}d ago`;
    return fmtDate(iso);
};
const initialsOf = (name = '') => name.split(' ').filter(Boolean).map((p) => p[0]).slice(0, 2).join('').toUpperCase() || 'T';

const inputCls = 'w-full rounded-xl border border-mist/60 bg-cream px-4 py-3 text-sm text-bark outline-none focus:border-forest';
const primaryBtn = 'px-5 py-3 rounded-full bg-earth text-cream text-sm font-semibold disabled:opacity-50';
const ghostBtn = 'px-5 py-3 rounded-full border border-mist text-sm font-semibold text-forest hover:border-forest disabled:opacity-50';

/* ---------- small shared pieces ---------- */
function StatusPill({ status }) {
    const positive = ['Confirmed', 'Completed', 'Paid', 'Active', 'success', 'Available'].includes(status);
    return (<span className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${positive ? 'bg-forest/10 text-forest' : 'bg-earth/10 text-earth-dark'}`}>{status}</span>);
}

function Card({ children, className = '' }) {
    return <section className={`bg-fog border border-mist/60 rounded-2xl overflow-hidden ${className}`}>{children}</section>;
}

function CardHead({ title, sub, action }) {
    return (<div className="p-5 border-b border-mist/50 flex items-center justify-between gap-4">
      <div>
        <h2 className="font-[var(--font-display)] text-xl font-semibold text-forest">{title}</h2>
        {sub && <p className="text-xs text-bark/45 mt-1">{sub}</p>}
      </div>
      {action}
    </div>);
}

function Loading({ text = 'Loading…' }) {
    return <div className="p-10 text-center text-sm text-bark/50">{text}</div>;
}

function ErrorBox({ message, onRetry }) {
    return (<div className="p-6 rounded-2xl border border-earth/30 bg-earth/5 text-sm text-earth-dark flex items-center justify-between gap-4">
      <span>{message}</span>
      {onRetry && <button onClick={onRetry} className="font-semibold underline">Try again</button>}
    </div>);
}

function Empty({ icon = 'compass', title, text, action }) {
    return (<div className="p-10 text-center">
      <span className="w-12 h-12 rounded-full bg-forest/10 text-forest flex items-center justify-center mx-auto mb-4"><Icon name={icon}/></span>
      <p className="font-semibold text-forest">{title}</p>
      {text && <p className="text-sm text-bark/50 mt-1">{text}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>);
}

function BackLink({ onClick, children = 'Back' }) {
    return (<button onClick={onClick} className="flex items-center gap-2 text-sm text-bark/50 hover:text-forest mb-6"><Icon name="arrow" className="w-4 h-4 rotate-180"/> {children}</button>);
}

function Field({ label, error, children }) {
    return (<label className="block">
      <span className="block text-xs font-semibold text-bark/50 mb-2">{label}</span>
      {children}
      {error && <span className="block text-xs text-earth-dark mt-1">{error}</span>}
    </label>);
}

/** Load data from the API. `fn` must be stable (wrap in useCallback). */
function useLoad(fn, enabled = true) {
    const [state, setState] = useState({ data: null, error: '', loading: enabled });
    const run = useCallback(() => {
        setState((s) => ({ ...s, loading: true, error: '' }));
        return fn()
            .then((data) => setState({ data, error: '', loading: false }))
            .catch((e) => setState({ data: null, error: e.message || 'Something went wrong', loading: false }));
    }, [fn]);
    useEffect(() => { if (enabled) run(); }, [run, enabled]);
    return { ...state, reload: run };
}

/* ================================================================== */
/*  OVERVIEW                                                           */
/* ================================================================== */
function Overview({ user, go }) {
    const load = useCallback(() => api('/traveller/overview'), []);
    const { data, error, loading, reload } = useLoad(load);
    if (loading) return <Loading />;
    if (error) return <ErrorBox message={error} onRetry={reload} />;

    const m = data.metrics;
    const metrics = [
        { label: 'Upcoming trips', value: String(m.upcomingTrips), note: m.nextTripInDays == null ? 'No trip planned yet' : m.nextTripInDays === 0 ? 'Starts today' : `Next in ${m.nextTripInDays} days`, icon: 'calendar' },
        { label: 'Saved places', value: String(m.savedPlaces), note: `Across ${m.savedDivisions} division${m.savedDivisions === 1 ? '' : 's'}`, icon: 'heart' },
        { label: 'Travel credits', value: bdt(m.credits), note: 'Available to spend', icon: 'compass' },
    ];

    return (<>
      <div className="grid md:grid-cols-3 gap-4 mb-8">
        {metrics.map((metric) => (<article key={metric.label} className="bg-fog border border-mist/60 rounded-2xl p-5">
            <span className="w-10 h-10 rounded-xl bg-forest/10 text-forest flex items-center justify-center mb-6"><Icon name={metric.icon}/></span>
            <p className="text-bark/50 text-xs font-medium mb-1">{metric.label}</p>
            <p className="font-[var(--font-display)] text-forest text-3xl font-semibold">{metric.value}</p>
            <p className="text-bark/45 text-xs mt-2">{metric.note}</p>
          </article>))}
      </div>

      <div className="grid xl:grid-cols-3 gap-6">
        <Card className="xl:col-span-2">
          <CardHead title="Your journeys" sub="Upcoming plans and confirmed trips" action={<button onClick={() => go('My journeys')} className="text-earth text-xs font-semibold flex items-center gap-1">View all <Icon name="arrow" className="w-4 h-4"/></button>}/>
          {data.bookings.length === 0 ? (<Empty title="No upcoming journeys" text="Plan your first trip across Bangladesh." action={<button onClick={() => go({ name: 'plan' })} className={primaryBtn}>Plan a journey</button>}/>) : (<div className="p-5 space-y-4">
              {data.bookings.map((trip, index) => (<button key={trip.id} onClick={() => go({ name: 'journey', id: trip.id })} className="w-full text-left rounded-xl border border-mist/60 p-4 flex flex-col sm:flex-row sm:items-center gap-4 hover:border-forest/40">
                  <div className={`w-14 h-14 rounded-xl flex items-center justify-center ${index === 0 ? 'bg-forest text-cream' : 'bg-earth/15 text-earth'}`}><Icon name={index === 0 ? 'map' : 'compass'}/></div>
                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between gap-3">
                      <p className="font-semibold text-forest truncate">{trip.title}</p>
                      <p className="text-xs text-bark/45 whitespace-nowrap">{range(trip.startDate, trip.endDate)}</p>
                    </div>
                    <p className="text-xs text-bark/50 mt-1">{(trip.divisionNames || []).join(' + ') || '—'} · {trip.travelers} traveller{trip.travelers === 1 ? '' : 's'}</p>
                    <div className="h-1.5 bg-cream-dark rounded-full mt-3 overflow-hidden"><div className="h-full bg-earth rounded-full" style={{ width: `${trip.progress}%` }}/></div>
                  </div>
                  <StatusPill status={trip.status}/>
                </button>))}
            </div>)}
        </Card>

        <Card>
          <CardHead title="Recent activity" sub="Latest updates for your account"/>
          {data.activity.length === 0 ? <Empty icon="bell" title="Nothing yet" text="Updates will appear here."/> : (<div className="divide-y divide-mist/40">
              {data.activity.map((a, i) => (<button key={i} onClick={() => go({ name: 'link', link: a.link })} className="w-full text-left p-5 flex gap-3 hover:bg-cream-dark/50">
                  <span className="w-9 h-9 flex-shrink-0 rounded-full bg-earth/10 text-earth flex items-center justify-center"><Icon name="bell" className="w-4 h-4"/></span>
                  <span className="min-w-0">
                    <span className="block text-sm font-semibold text-forest leading-snug">{a.title}</span>
                    <span className="block text-xs text-bark/45 mt-1">{a.meta}</span>
                    <span className="block text-xs text-bark/35 mt-1">{timeAgo(a.at)}</span>
                  </span>
                </button>))}
            </div>)}
        </Card>
      </div>

      <section className="mt-6 bg-forest text-cream rounded-2xl px-6 py-6 flex flex-col md:flex-row md:items-center justify-between gap-5 relative overflow-hidden">
        <div className="relative z-10">
          <p className="text-earth-light text-xs font-semibold uppercase tracking-widest mb-2">Travel smarter</p>
          <h2 className="font-[var(--font-display)] text-2xl font-light">Build a personalized Bangladesh itinerary</h2>
          <p className="text-cream/60 text-sm mt-2 max-w-2xl">Tell us your dates and interests, and we will suggest a route across the divisions{user?.name ? `, ${user.name.split(' ')[0]}` : ''}.</p>
        </div>
        <button onClick={() => go({ name: 'plan' })} className="relative z-10 flex-shrink-0 px-5 py-3 rounded-full bg-earth text-cream text-sm font-semibold">Create itinerary</button>
        <span className="absolute -right-10 -bottom-20 w-56 h-56 rounded-full border border-cream/10"/>
      </section>
    </>);
}

/* ================================================================== */
/*  JOURNEYS                                                           */
/* ================================================================== */
function Journeys({ go }) {
    const [filter, setFilter] = useState('All');
    const load = useCallback(() => api('/bookings'), []);
    const { data, error, loading, reload } = useLoad(load);
    if (loading) return <Loading />;
    if (error) return <ErrorBox message={error} onRetry={reload} />;

    const all = data.bookings;
    const rows = filter === 'All' ? all : all.filter((b) => b.status === filter);

    return (<Card>
      <div className="p-5 border-b border-mist/50 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap gap-2">
          {['All', 'Planning', 'Confirmed', 'Completed', 'Cancelled'].map((item) => (<button key={item} onClick={() => setFilter(item)} className={`px-4 py-2 rounded-full text-xs font-semibold ${filter === item ? 'bg-forest text-cream' : 'bg-cream-dark text-bark/50'}`}>{item}</button>))}
        </div>
        <button onClick={() => go({ name: 'plan' })} className="flex items-center gap-2 px-5 py-2.5 bg-earth text-cream rounded-full text-sm font-semibold"><Icon name="plus" className="w-4 h-4"/> Plan a journey</button>
      </div>
      {rows.length === 0 ? (<Empty title={all.length ? `No ${filter.toLowerCase()} journeys` : 'No journeys yet'} text="Plan a trip and it will show up here."/>) : rows.map((b) => (<button key={b.id} onClick={() => go({ name: 'journey', id: b.id })} className="w-full text-left grid grid-cols-12 gap-4 items-center px-6 py-5 border-b border-mist/40 last:border-0 hover:bg-cream-dark/40">
          <span className="col-span-12 md:col-span-5">
            <span className="block font-semibold text-forest">{b.title}</span>
            <span className="block text-xs text-bark/45 mt-1">{range(b.startDate, b.endDate)} · {b.reference}</span>
          </span>
          <span className="col-span-8 md:col-span-4 text-sm text-bark/55">{(b.divisionNames || []).join(' + ') || '—'} · {b.travelers} traveller{b.travelers === 1 ? '' : 's'}</span>
          <span className="col-span-3 md:col-span-2"><StatusPill status={b.status}/></span>
          <span className="col-span-1 text-earth flex justify-end"><Icon name="arrow" className="w-4 h-4"/></span>
        </button>))}
    </Card>);
}

/* ---------- Plan / edit a journey ---------- */
function JourneyForm({ editId, onBack, onSaved }) {
    const divLoad = useCallback(() => api('/divisions', { auth: false }), []);
    const prefLoad = useCallback(() => api('/traveller/preferences'), []);
    const existingLoad = useCallback(() => (editId ? api(`/bookings/${editId}`) : Promise.resolve(null)), [editId]);
    const divs = useLoad(divLoad);
    const prefs = useLoad(prefLoad);
    const existing = useLoad(existingLoad);

    const [form, setForm] = useState(null);
    const [busy, setBusy] = useState(false);
    const [err, setErr] = useState('');

    useEffect(() => {
        if (form || existing.loading || prefs.loading) return;
        const b = existing.data?.booking;
        setForm(b
            ? { title: b.title, startDate: b.startDate, endDate: b.endDate, travelers: b.travelers, startPoint: b.startPoint || '', interests: b.interests || [], divisions: b.divisions || [] }
            : { title: '', startDate: '', endDate: '', travelers: 2, startPoint: '', interests: prefs.data?.preferences?.interests || [], divisions: [] });
    }, [form, existing.loading, existing.data, prefs.loading, prefs.data]);

    if (divs.loading || prefs.loading || existing.loading || !form) return <Loading />;
    if (divs.error || prefs.error || existing.error) return <ErrorBox message={divs.error || prefs.error || existing.error}/>;

    const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
    const toggle = (k, v) => setForm((f) => ({ ...f, [k]: f[k].includes(v) ? f[k].filter((x) => x !== v) : [...f[k], v] }));
    const interests = prefs.data.preferences.options.interests;

    const submit = async (e) => {
        e.preventDefault();
        setBusy(true); setErr('');
        try {
            const body = { ...form, travelers: Number(form.travelers) };
            const res = editId ? await api(`/bookings/${editId}`, { method: 'PATCH', body }) : await api('/bookings', { method: 'POST', body });
            onSaved(res.booking);
        } catch (ex) { setErr(ex.message); }
        setBusy(false);
    };

    return (<div className="max-w-5xl">
      <BackLink onClick={onBack}>Back</BackLink>
      <form onSubmit={submit} className="grid lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <div className="p-6 border-b border-mist/50">
            <p className="text-earth text-xs font-semibold uppercase tracking-widest mb-2">Journey planner</p>
            <h2 className="font-[var(--font-display)] text-2xl font-semibold text-forest">{editId ? 'Edit your journey' : 'Create your Bangladesh itinerary'}</h2>
            <p className="text-sm text-bark/50 mt-2">Share your dates and travel style. We estimate the cost from the divisions you choose.</p>
          </div>
          <div className="p-6 grid sm:grid-cols-2 gap-5">
            <div className="sm:col-span-2"><Field label="Journey name"><input className={inputCls} required minLength={3} value={form.title} onChange={(e) => set('title', e.target.value)} placeholder="e.g. Hills & Coast"/></Field></div>
            <Field label="Start date"><input type="date" required className={inputCls} value={form.startDate} onChange={(e) => set('startDate', e.target.value)}/></Field>
            <Field label="End date"><input type="date" required className={inputCls} value={form.endDate} min={form.startDate} onChange={(e) => set('endDate', e.target.value)}/></Field>
            <Field label="Travellers"><input type="number" min="1" max="30" required className={inputCls} value={form.travelers} onChange={(e) => set('travelers', e.target.value)}/></Field>
            <Field label="Starting point"><input className={inputCls} value={form.startPoint} onChange={(e) => set('startPoint', e.target.value)} placeholder="e.g. Dhaka"/></Field>
            <div className="sm:col-span-2">
              <p className="text-xs font-semibold text-bark/50 mb-2">Divisions to visit</p>
              <div className="flex flex-wrap gap-2">
                {divs.data.map((d) => (<button type="button" key={d.id} onClick={() => toggle('divisions', d.id)} className={`px-4 py-2 rounded-full text-sm font-medium border ${form.divisions.includes(d.id) ? 'bg-forest text-cream border-forest' : 'border-mist text-bark/60 hover:border-forest'}`}>{d.name}</button>))}
              </div>
            </div>
            <div className="sm:col-span-2">
              <p className="text-xs font-semibold text-bark/50 mb-2">Interests</p>
              <div className="flex flex-wrap gap-2">
                {interests.map((i) => (<button type="button" key={i} onClick={() => toggle('interests', i)} className={`px-4 py-2 rounded-full text-sm font-medium border ${form.interests.includes(i) ? 'bg-forest text-cream border-forest' : 'border-mist text-bark/60 hover:border-forest'}`}>{i}</button>))}
              </div>
            </div>
            {err && <p className="sm:col-span-2 text-sm text-earth-dark">{err}</p>}
            <button disabled={busy || form.divisions.length === 0} className={`sm:col-span-2 mt-2 ${primaryBtn} py-3.5`}>{busy ? 'Saving…' : editId ? 'Save changes' : 'Build my itinerary'}</button>
            {form.divisions.length === 0 && <p className="sm:col-span-2 text-xs text-bark/45 -mt-3">Choose at least one division.</p>}
          </div>
        </Card>
        <aside className="bg-forest text-cream rounded-2xl p-6 h-fit">
          <Icon name="compass" className="w-8 h-8 text-earth-light mb-5"/>
          <h2 className="font-[var(--font-display)] text-xl">What happens next</h2>
          <div className="space-y-5 mt-6">
            {['Your journey is saved as a plan', 'Confirm it with credits or a saved payment method', 'Download your itinerary any time'].map((item, i) => (<div key={item} className="flex gap-3"><span className="w-6 h-6 rounded-full bg-cream/10 flex items-center justify-center text-xs flex-shrink-0">{i + 1}</span><span className="text-sm text-cream/65">{item}</span></div>))}
          </div>
        </aside>
      </form>
    </div>);
}

/* ---------- One journey ---------- */
function JourneyDetail({ id, onBack, go }) {
    const load = useCallback(() => api(`/bookings/${id}`), [id]);
    const { data, error, loading, reload } = useLoad(load);
    const [confirming, setConfirming] = useState(false);
    const [busy, setBusy] = useState('');
    const [msg, setMsg] = useState({ type: '', text: '' });

    if (loading) return <Loading />;
    if (error) return (<div><BackLink onClick={onBack}>Back to journeys</BackLink><ErrorBox message={error} onRetry={reload}/></div>);

    const { booking: b, transactions, timeline } = data;
    const isPackage = !!b.packageId;
    const run = async (label, fn, okText) => {
        setBusy(label); setMsg({ type: '', text: '' });
        try { const text = await fn(); setMsg({ type: 'ok', text: text || okText }); await reload(); }
        catch (e) { setMsg({ type: 'err', text: e.message }); }
        setBusy('');
    };
    const cancel = () => window.confirm('Cancel this journey?') && run('cancel', async () => {
        const r = await api(`/bookings/${b.id}/cancel`, { method: 'POST' });
        return r.refundBdt ? `Journey cancelled. ${bdt(r.refundBdt)} was returned to your travel credits.` : '';
    }, 'Journey cancelled.');
    const remove = async () => {
        if (!window.confirm('Delete this journey permanently?')) return;
        setBusy('delete');
        try { await api(`/bookings/${b.id}`, { method: 'DELETE' }); onBack(); }
        catch (e) { setMsg({ type: 'err', text: e.message }); setBusy(''); }
    };
    const payOnline = async () => {
        setBusy('pay');
        try { const r = await api(`/payments/init/${b.id}`, { method: 'POST' }); window.location.href = r.url; }
        catch (e) { setMsg({ type: 'err', text: e.message }); setBusy(''); }
    };

    return (<div>
      <BackLink onClick={onBack}>Back to journeys</BackLink>
      {msg.text && <p className={`mb-4 text-sm rounded-xl px-4 py-3 ${msg.type === 'ok' ? 'bg-forest/10 text-forest' : 'bg-earth/10 text-earth-dark'}`}>{msg.text}</p>}
      <div className="grid xl:grid-cols-3 gap-6">
        <Card className="xl:col-span-2">
          <div className="p-6 border-b border-mist/50 flex flex-wrap justify-between gap-4">
            <div><p className="text-earth text-xs font-semibold uppercase tracking-widest mb-2">{b.reference}</p><h2 className="font-[var(--font-display)] text-2xl font-semibold text-forest">{b.title}</h2></div>
            <StatusPill status={b.status}/>
          </div>
          <div className="p-6">
            <div className="grid sm:grid-cols-2 gap-4">
              {[['Dates', `${range(b.startDate, b.endDate)} (${b.days} day${b.days === 1 ? '' : 's'})`], ['Divisions', (b.divisionNames || []).join(' + ') || '—'], ['Travellers', String(b.travelers)], ['Starting point', b.startPoint || '—'], ['Total', bdt(b.totalBdt)], ['Paid', bdt(b.paidBdt)], ['Partner', b.partner || 'To be assigned'], ['Interests', (b.interests || []).join(', ') || '—']].map(([label, value]) => (<div key={label} className="bg-cream-dark/60 rounded-xl p-4"><p className="text-xs text-bark/45">{label}</p><p className="font-semibold text-forest mt-1 break-words">{value}</p></div>))}
            </div>
            <div className="mt-8">
              <h3 className="font-[var(--font-display)] text-lg font-semibold text-forest mb-4">Timeline</h3>
              {timeline.map((t) => (<div key={t.label} className="flex gap-3 pb-5 last:pb-0"><span className={`w-7 h-7 rounded-full flex items-center justify-center ${t.done ? 'bg-forest text-cream' : 'bg-cream-dark text-mist'}`}><Icon name={t.done ? 'check' : 'clock'} className="w-3 h-3"/></span><div><p className="text-sm font-semibold text-forest">{t.label}</p><p className="text-xs text-bark/40 mt-1">{t.done ? 'Completed' : 'Pending'}</p></div></div>))}
            </div>
            {transactions.length > 0 && (<div className="mt-8">
                <h3 className="font-[var(--font-display)] text-lg font-semibold text-forest mb-3">Payments for this journey</h3>
                {transactions.map((t) => (<div key={t.id} className="flex justify-between gap-4 py-3 border-b border-mist/40 text-sm last:border-0"><span><span className="block font-semibold text-forest">{t.title}</span><span className="block text-xs text-bark/45">{t.reference} · {fmtDate(t.createdAt)}</span></span><span className="font-semibold text-forest">{t.amount < 0 ? '- ' : '+ '}{bdt(t.amount)}</span></div>))}
              </div>)}
          </div>
        </Card>

        <aside className="space-y-4">
          <div className="bg-forest text-cream rounded-2xl p-6">
            <h2 className="font-[var(--font-display)] text-xl">Actions</h2>
            <div className="space-y-2 mt-5">
              {b.status === 'Planning' && !isPackage && <button onClick={() => setConfirming(true)} className="w-full py-3 rounded-xl bg-earth text-cream text-sm font-semibold">Confirm &amp; pay</button>}
              {b.status === 'Planning' && isPackage && b.paymentStatus === 'unpaid' && <button disabled={busy === 'pay'} onClick={payOnline} className="w-full py-3 rounded-xl bg-earth text-cream text-sm font-semibold disabled:opacity-50">{busy === 'pay' ? 'Redirecting…' : 'Pay online (SSLCommerz)'}</button>}
              {b.status === 'Planning' && !isPackage && <button onClick={() => go({ name: 'plan', id: b.id })} className="w-full py-3 rounded-xl bg-cream/10 text-sm font-semibold hover:bg-cream/15">Edit journey</button>}
              <button onClick={() => downloadFile(`/bookings/${b.id}/itinerary`, `itinerary-${b.reference}.txt`).catch((e) => setMsg({ type: 'err', text: e.message }))} className="w-full py-3 rounded-xl bg-cream/10 text-sm font-semibold hover:bg-cream/15">Download itinerary</button>
              <button onClick={() => go({ name: 'compose', ref: b.reference })} className="w-full py-3 rounded-xl bg-cream/10 text-sm font-semibold hover:bg-cream/15">Send message</button>
              {['Planning', 'Confirmed'].includes(b.status) && <button disabled={!!busy} onClick={cancel} className="w-full py-3 rounded-xl bg-cream/10 text-sm font-semibold hover:bg-cream/15 disabled:opacity-50">Cancel journey</button>}
              {['Planning', 'Cancelled'].includes(b.status) && <button disabled={!!busy} onClick={remove} className="w-full py-3 rounded-xl border border-cream/20 text-sm font-semibold hover:bg-cream/10 disabled:opacity-50">Delete journey</button>}
            </div>
          </div>
          {isPackage && b.status !== 'Cancelled' && <ReviewBox packageId={b.packageId} completed={b.status === 'Completed'} />}
          <div className="bg-fog border border-mist/60 rounded-2xl p-6">
            <p className="text-xs text-bark/45">Need assistance?</p><p className="font-semibold text-forest mt-1">Contact platform support</p>
            <button onClick={() => go({ name: 'support', ref: b.reference })} className="text-earth text-sm font-semibold mt-4">Open support</button>
          </div>
        </aside>
      </div>

      {confirming && <ConfirmPanel journey={b} onClose={() => setConfirming(false)} onDone={() => { setConfirming(false); setMsg({ type: 'ok', text: 'Booking confirmed!' }); reload(); }} go={go}/>}
    </div>);
}

function ConfirmPanel({ journey, onClose, onDone, go }) {
    const walletLoad = useCallback(() => api('/payments/wallet'), []);
    const methodsLoad = useCallback(() => api('/payments/methods'), []);
    const wallet = useLoad(walletLoad);
    const methods = useLoad(methodsLoad);
    const [useCredits, setUseCredits] = useState(true);
    const [methodId, setMethodId] = useState('');
    const [busy, setBusy] = useState(false);
    const [err, setErr] = useState('');

    const credits = wallet.data?.credits ?? 0;
    const fromCredits = useCredits ? Math.min(credits, journey.totalBdt) : 0;
    const remainder = journey.totalBdt - fromCredits;
    const list = methods.data?.methods || [];
    const chosen = methodId || list.find((m) => m.isDefault)?.id || list[0]?.id || '';

    const pay = async () => {
        setBusy(true); setErr('');
        try { await api(`/bookings/${journey.id}/confirm`, { method: 'POST', body: { useCredits, methodId: remainder > 0 ? chosen : undefined } }); onDone(); }
        catch (e) { setErr(e.message); setBusy(false); }
    };

    return (<div className="fixed inset-0 z-50 bg-forest/50 flex items-center justify-center p-4">
      <div className="bg-cream rounded-2xl w-full max-w-lg p-6 space-y-5 max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-start">
          <div><p className="text-earth text-xs font-semibold uppercase tracking-widest mb-1">Confirm &amp; pay</p><h2 className="font-[var(--font-display)] text-2xl font-semibold text-forest">{journey.title}</h2></div>
          <button onClick={onClose} className="text-bark/40 hover:text-forest text-2xl leading-none" aria-label="Close">×</button>
        </div>
        {(wallet.loading || methods.loading) ? <Loading/> : (<>
          <div className="bg-cream-dark rounded-xl p-4 text-sm space-y-2">
            <div className="flex justify-between"><span className="text-bark/50">Total</span><span className="font-semibold text-forest">{bdt(journey.totalBdt)}</span></div>
            <div className="flex justify-between"><span className="text-bark/50">Travel credits balance</span><span className="font-semibold text-forest">{bdt(credits)}</span></div>
            <div className="flex justify-between"><span className="text-bark/50">Paid from credits</span><span className="font-semibold text-forest">{bdt(fromCredits)}</span></div>
            <div className="flex justify-between border-t border-mist/50 pt-2"><span className="text-bark/50">To pay by card / bank</span><span className="font-semibold text-forest">{bdt(remainder)}</span></div>
          </div>
          {credits > 0 && <label className="flex items-center gap-3 text-sm text-bark"><input type="checkbox" checked={useCredits} onChange={(e) => setUseCredits(e.target.checked)}/> Use my travel credits</label>}
          {remainder > 0 && (list.length === 0 ? (<div className="text-sm text-earth-dark">You need a payment method for the remaining amount. <button onClick={() => go({ name: 'add-method' })} className="font-semibold underline">Add one</button></div>) : (<Field label="Payment method"><select className={inputCls} value={chosen} onChange={(e) => setMethodId(e.target.value)}>{list.map((m) => <option key={m.id} value={m.id}>{m.label} ···· {m.last4}{m.isDefault ? ' (default)' : ''}</option>)}</select></Field>))}
          {err && <p className="text-sm text-earth-dark">{err}</p>}
          <button disabled={busy || (remainder > 0 && !chosen)} onClick={pay} className={`w-full ${primaryBtn} py-3.5`}>{busy ? 'Processing…' : `Pay ${bdt(journey.totalBdt)}`}</button>
        </>)}
      </div>
    </div>);
}

/* ================================================================== */
/*  SAVED PLACES                                                       */
/* ================================================================== */
function PlaceImage({ src, className }) {
    const [ok, setOk] = useState(true);
    if (!src || !ok) return <div className={`${className} bg-forest/10 text-forest flex items-center justify-center`}><Icon name="map"/></div>;
    return <img src={src} alt="" className={`${className} object-cover`} onError={() => setOk(false)}/>;
}

function SavedPlaces() {
    const [adding, setAdding] = useState(false);
    const [q, setQ] = useState('');
    const [busy, setBusy] = useState('');
    const [err, setErr] = useState('');
    const savedLoad = useCallback(() => api('/saved-places'), []);
    const availLoad = useCallback(() => api('/saved-places/available'), []);
    const saved = useLoad(savedLoad);
    const avail = useLoad(availLoad, adding);

    const refresh = () => { saved.reload(); if (adding) avail.reload(); };
    const remove = async (id) => { setBusy(id); setErr(''); try { await api(`/saved-places/${id}`, { method: 'DELETE' }); refresh(); } catch (e) { setErr(e.message); } setBusy(''); };
    const save = async (p) => { setBusy(p.id); setErr(''); try { await api('/saved-places', { method: 'POST', body: { divisionId: p.divisionId, name: p.name } }); refresh(); } catch (e) { setErr(e.message); } setBusy(''); };

    if (saved.loading) return <Loading />;
    if (saved.error) return <ErrorBox message={saved.error} onRetry={saved.reload} />;

    const list = saved.data.saved;
    const options = (avail.data?.places || []).filter((p) => !p.saved && (!q || `${p.name} ${p.divisionName} ${p.type}`.toLowerCase().includes(q.toLowerCase())));

    return (<div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="text-sm text-bark/60">{list.length} saved place{list.length === 1 ? '' : 's'}</p>
        <button onClick={() => setAdding(!adding)} className="flex items-center gap-2 px-5 py-2.5 bg-earth text-cream rounded-full text-sm font-semibold"><Icon name={adding ? 'check' : 'plus'} className="w-4 h-4"/> {adding ? 'Done' : 'Add places'}</button>
      </div>
      {err && <p className="text-sm text-earth-dark">{err}</p>}

      {adding && (<Card>
          <CardHead title="Discover places" sub="Save the places you want to visit"/>
          <div className="p-5">
            <input className={inputCls} placeholder="Search by name, division or type…" value={q} onChange={(e) => setQ(e.target.value)}/>
            {avail.loading ? <Loading/> : avail.error ? <ErrorBox message={avail.error} onRetry={avail.reload}/> : (<div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4 mt-5 max-h-[28rem] overflow-y-auto">
                {options.length === 0 && <p className="text-sm text-bark/50 col-span-full">No places to add.</p>}
                {options.map((p) => (<div key={p.id} className="rounded-xl border border-mist/60 overflow-hidden bg-cream">
                    <PlaceImage src={p.image} className="w-full h-28"/>
                    <div className="p-4">
                      <p className="font-semibold text-forest text-sm">{p.name}</p>
                      <p className="text-xs text-bark/45 mt-1">{p.divisionName} · {p.type}</p>
                      <button disabled={busy === p.id} onClick={() => save(p)} className="mt-3 text-earth text-xs font-semibold disabled:opacity-50">{busy === p.id ? 'Saving…' : '+ Save place'}</button>
                    </div>
                  </div>))}
              </div>)}
          </div>
        </Card>)}

      {list.length === 0 ? (<Card><Empty icon="heart" title="No saved places yet" text="Tap “Add places” to start your wish list."/></Card>) : (<div className="grid sm:grid-cols-2 gap-5">
          {list.map((p) => (<article key={p.id} className="bg-fog border border-mist/60 rounded-2xl overflow-hidden hover:border-forest/40 hover:shadow-md transition-all">
              <PlaceImage src={p.image} className="w-full h-40"/>
              <div className="p-6">
                <div className="flex justify-between items-start gap-3"><h2 className="font-[var(--font-display)] text-xl font-semibold text-forest">{p.name}</h2><StatusPill status="Saved"/></div>
                <p className="text-sm text-bark/50 mt-2">{p.divisionName} · {p.type}</p>
                {p.description && <p className="text-sm text-bark/60 mt-3 line-clamp-3">{p.description}</p>}
                <button disabled={busy === p.id} onClick={() => remove(p.id)} className="mt-5 text-earth text-sm font-semibold disabled:opacity-50">{busy === p.id ? 'Removing…' : 'Remove'}</button>
              </div>
            </article>))}
        </div>)}
    </div>);
}

/* ================================================================== */
/*  PAYMENTS                                                           */
/* ================================================================== */
function Payments({ go }) {
    const walletLoad = useCallback(() => api('/payments/wallet'), []);
    const txLoad = useCallback(() => api('/payments/transactions?limit=100'), []);
    const methodsLoad = useCallback(() => api('/payments/methods'), []);
    const wallet = useLoad(walletLoad);
    const tx = useLoad(txLoad);
    const methods = useLoad(methodsLoad);
    const [err, setErr] = useState('');

    if (wallet.loading || tx.loading || methods.loading) return <Loading />;
    const failed = wallet.error || tx.error || methods.error;
    if (failed) return <ErrorBox message={failed} onRetry={() => { wallet.reload(); tx.reload(); methods.reload(); }} />;

    const act = async (fn) => { setErr(''); try { await fn(); methods.reload(); } catch (e) { setErr(e.message); } };

    return (<div className="space-y-6">
      <section className="bg-forest text-cream rounded-2xl p-6 md:p-8 relative overflow-hidden">
        <p className="text-earth-light text-xs font-semibold uppercase tracking-widest mb-3">Travel wallet</p>
        <p className="font-[var(--font-display)] text-4xl md:text-5xl font-semibold">{bdt(wallet.data.credits)}</p>
        <p className="text-cream/50 text-sm mt-3">Credits are added from refunds and apply when you confirm a journey</p>
        <span className="absolute -right-12 -bottom-24 w-64 h-64 rounded-full border border-cream/10"/>
      </section>
      {err && <p className="text-sm text-earth-dark">{err}</p>}

      <div className="grid xl:grid-cols-3 gap-6">
        <Card className="xl:col-span-2">
          <CardHead title="Transactions" sub="Payments, refunds and credits"/>
          {tx.data.transactions.length === 0 ? <Empty icon="briefcase" title="No transactions yet" text="They will appear after you confirm a journey."/> : tx.data.transactions.map((t) => (<div key={t.id} className="px-6 py-5 border-b border-mist/40 last:border-0 flex items-center gap-4">
              <span className="w-10 h-10 rounded-full bg-forest/10 text-forest flex items-center justify-center flex-shrink-0"><Icon name="briefcase" className="w-4 h-4"/></span>
              <span className="flex-1 min-w-0">
                <span className="block font-semibold text-forest truncate">{t.title}</span>
                <span className="block text-xs text-bark/45 mt-1">{fmtDate(t.createdAt)} · {t.reference}{t.method ? ` · ${t.method}` : ''}</span>
                <button onClick={() => downloadFile(`/payments/transactions/${t.id}/receipt`, `receipt-${t.reference}.txt`).catch((e) => setErr(e.message))} className="text-earth text-xs font-semibold mt-1">Download receipt</button>
              </span>
              <span className="text-right"><span className="block font-semibold text-forest">{t.amount < 0 ? '- ' : '+ '}{bdt(t.amount)}</span><span className="block text-xs text-bark/40 mt-1">{t.status}</span></span>
            </div>))}
        </Card>

        <Card className="h-fit">
          <CardHead title="Payment methods" action={<button onClick={() => go({ name: 'add-method' })} className="text-earth text-xs font-semibold">+ Add</button>}/>
          {methods.data.methods.length === 0 ? <Empty icon="shield" title="No saved methods" text="Add a card or bank account."/> : (<div className="p-4 space-y-3">
              {methods.data.methods.map((m) => (<div key={m.id} className="p-4 rounded-xl border border-mist/60 bg-cream">
                  <p className="font-semibold text-forest">{m.label} ···· {m.last4}</p>
                  <p className="text-xs text-bark/45 mt-1">{m.holder}{m.expiry ? ` · Expires ${m.expiry}` : ''}{m.isDefault ? ' · Default' : ''}</p>
                  <div className="flex gap-4 mt-3 text-xs font-semibold">
                    {!m.isDefault && <button onClick={() => act(() => api(`/payments/methods/${m.id}/default`, { method: 'POST' }))} className="text-forest">Make default</button>}
                    <button onClick={() => window.confirm('Remove this method?') && act(() => api(`/payments/methods/${m.id}`, { method: 'DELETE' }))} className="text-earth">Remove</button>
                  </div>
                </div>))}
            </div>)}
        </Card>
      </div>
    </div>);
}

function AddMethod({ onBack, onSaved }) {
    const [kind, setKind] = useState('card');
    const [f, setF] = useState({ holder: '', number: '', expiry: '', cvc: '', bankName: '', accountNumber: '' });
    const [busy, setBusy] = useState(false);
    const [err, setErr] = useState('');
    const set = (k, v) => setF((x) => ({ ...x, [k]: v }));

    const submit = async (e) => {
        e.preventDefault();
        setBusy(true); setErr('');
        const body = kind === 'card'
            ? { kind, holder: f.holder, number: f.number, expiry: f.expiry, cvc: f.cvc }
            : { kind, holder: f.holder, bankName: f.bankName, accountNumber: f.accountNumber };
        try { await api('/payments/methods', { method: 'POST', body }); onSaved(); }
        catch (ex) { setErr(ex.message); setBusy(false); }
    };

    return (<div className="max-w-3xl">
      <BackLink onClick={onBack}>Back</BackLink>
      <Card>
        <div className="p-6 border-b border-mist/50">
          <p className="text-earth text-xs font-semibold uppercase tracking-widest mb-2">Secure payments</p>
          <h2 className="font-[var(--font-display)] text-2xl font-semibold text-forest">Add a payment method</h2>
          <p className="text-sm text-bark/50 mt-2">Only the brand and last 4 digits are stored. Your full number and CVC are never saved.</p>
        </div>
        <form onSubmit={submit} className="p-6 grid sm:grid-cols-2 gap-5">
          <div className="sm:col-span-2 flex gap-2">
            {[['card', 'Card'], ['bank', 'Bank account']].map(([k, l]) => <button type="button" key={k} onClick={() => setKind(k)} className={`px-4 py-2 rounded-full text-xs font-semibold ${kind === k ? 'bg-forest text-cream' : 'bg-cream-dark text-bark/50'}`}>{l}</button>)}
          </div>
          <div className="sm:col-span-2"><Field label={kind === 'card' ? 'Cardholder name' : 'Account holder'}><input required className={inputCls} value={f.holder} onChange={(e) => set('holder', e.target.value)}/></Field></div>
          {kind === 'card' ? (<>
            <div className="sm:col-span-2"><Field label="Card number"><input required inputMode="numeric" className={inputCls} placeholder="4242 4242 4242 4242" value={f.number} onChange={(e) => set('number', e.target.value)}/></Field></div>
            <Field label="Expiry (MM/YY)"><input required className={inputCls} placeholder="08/28" value={f.expiry} onChange={(e) => set('expiry', e.target.value)}/></Field>
            <Field label="Security code"><input required inputMode="numeric" className={inputCls} placeholder="CVC" value={f.cvc} onChange={(e) => set('cvc', e.target.value)}/></Field>
          </>) : (<>
            <Field label="Bank name"><input required className={inputCls} value={f.bankName} onChange={(e) => set('bankName', e.target.value)}/></Field>
            <Field label="Account number"><input required inputMode="numeric" className={inputCls} value={f.accountNumber} onChange={(e) => set('accountNumber', e.target.value)}/></Field>
          </>)}
          {err && <p className="sm:col-span-2 text-sm text-earth-dark">{err}</p>}
          <button disabled={busy} className={`sm:col-span-2 ${primaryBtn} py-3.5`}>{busy ? 'Saving…' : 'Save payment method'}</button>
        </form>
      </Card>
    </div>);
}

/* ================================================================== */
/*  MESSAGES                                                           */
/* ================================================================== */
function Messages({ go, openId, onChanged }) {
    const listLoad = useCallback(() => api('/messages/conversations'), []);
    const { data, error, loading, reload } = useLoad(listLoad);
    const [selected, setSelected] = useState(openId || null);
    const [thread, setThread] = useState(null);
    const [threadErr, setThreadErr] = useState('');
    const [text, setText] = useState('');
    const [sending, setSending] = useState(false);

    const openThread = useCallback(async (id) => {
        setSelected(id); setThreadErr('');
        try { setThread(await api(`/messages/conversations/${id}`)); reload(); onChanged?.(); }
        catch (e) { setThread(null); setThreadErr(e.message); }
    }, [reload, onChanged]);

    useEffect(() => {
        if (!selected && data?.conversations?.length) openThread(data.conversations[0].id);
        else if (selected && !thread && !threadErr) openThread(selected);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [data]);

    if (loading && !data) return <Loading />;
    if (error) return <ErrorBox message={error} onRetry={reload} />;

    const send = async (e) => {
        e.preventDefault();
        if (!text.trim() || !selected) return;
        setSending(true);
        try { await api(`/messages/conversations/${selected}/messages`, { method: 'POST', body: { body: text } }); setText(''); await openThread(selected); }
        catch (ex) { setThreadErr(ex.message); }
        setSending(false);
    };
    const remove = async () => {
        if (!window.confirm('Delete this conversation?')) return;
        try { await api(`/messages/conversations/${selected}`, { method: 'DELETE' }); setSelected(null); setThread(null); await reload(); onChanged?.(); }
        catch (ex) { setThreadErr(ex.message); }
    };

    const convs = data.conversations;
    return (<Card className="min-h-[32rem] grid lg:grid-cols-5">
      <div className="lg:col-span-2 border-b lg:border-b-0 lg:border-r border-mist/60">
        <div className="p-5 border-b border-mist/50 flex items-center justify-between">
          <div><h2 className="font-[var(--font-display)] text-xl font-semibold text-forest">Inbox</h2><p className="text-xs text-bark/45 mt-1">{convs.length} conversation{convs.length === 1 ? '' : 's'} · {data.unreadTotal} unread</p></div>
          <button onClick={() => go({ name: 'compose' })} className="w-9 h-9 rounded-full bg-earth text-cream flex items-center justify-center" aria-label="New message"><Icon name="plus" className="w-4 h-4"/></button>
        </div>
        {convs.length === 0 ? <Empty icon="message" title="No messages yet" text="Start a conversation with support or your partner."/> : convs.map((c) => (<button key={c.id} onClick={() => openThread(c.id)} className={`w-full text-left p-5 flex gap-3 border-b border-mist/40 ${selected === c.id ? 'bg-cream-dark/70' : 'hover:bg-cream-dark/40'}`}>
            <span className="w-11 h-11 rounded-full bg-forest text-cream flex items-center justify-center text-xs font-semibold flex-shrink-0">{initialsOf(c.counterparty)}</span>
            <span className="min-w-0 flex-1">
              <span className="flex justify-between gap-2"><span className="font-semibold text-sm text-forest truncate">{c.counterparty}</span><span className="text-xs text-bark/40 whitespace-nowrap">{timeAgo(c.lastMessageAt)}</span></span>
              <span className="block text-xs text-bark/60 truncate mt-1">{c.subject}</span>
              <span className="block text-xs text-bark/40 truncate">{c.lastMessage}</span>
            </span>
            {c.unread > 0 && <span className="w-2 h-2 rounded-full bg-earth mt-2"/>}
          </button>))}
      </div>

      <div className="lg:col-span-3 flex flex-col">
        {!thread ? <div className="flex-1 flex items-center justify-center text-sm text-bark/45 p-10">{threadErr || 'Select a conversation'}</div> : (<>
          <div className="p-5 border-b border-mist/50 flex items-center gap-3">
            <span className="w-10 h-10 rounded-full bg-forest text-cream flex items-center justify-center text-xs font-semibold">{initialsOf(thread.conversation.counterparty)}</span>
            <div className="flex-1 min-w-0"><p className="font-semibold text-forest truncate">{thread.conversation.counterparty}</p><p className="text-xs text-forest-light truncate">{thread.conversation.subject}{thread.conversation.relatedRef ? ` · ${thread.conversation.relatedRef}` : ''}</p></div>
            <button onClick={remove} className="text-xs font-semibold text-earth">Delete</button>
          </div>
          <div className="flex-1 p-6 space-y-4 bg-cream/40 overflow-y-auto max-h-[28rem]">
            {thread.messages.map((m) => (<div key={m.id} className={`max-w-md rounded-2xl p-4 text-sm ${m.sender === 'traveler' ? 'ml-auto bg-forest text-cream rounded-tr-sm' : 'bg-cream-dark text-bark/70 rounded-tl-sm'}`}>
                <p className="whitespace-pre-wrap break-words">{m.body}</p>
                <p className={`text-xs mt-2 ${m.sender === 'traveler' ? 'text-cream/40' : 'text-bark/35'}`}>{timeAgo(m.createdAt)}</p>
              </div>))}
          </div>
          {threadErr && <p className="px-5 text-sm text-earth-dark">{threadErr}</p>}
          <form onSubmit={send} className="p-4 border-t border-mist/50 flex gap-3">
            <input className="flex-1 bg-cream-dark rounded-full px-5 py-3 text-sm outline-none" placeholder="Write a message…" value={text} onChange={(e) => setText(e.target.value)} maxLength={4000}/>
            <button disabled={sending || !text.trim()} className="w-11 h-11 rounded-full bg-earth text-cream flex items-center justify-center disabled:opacity-50" aria-label="Send message"><Icon name="arrow"/></button>
          </form>
        </>)}
      </div>
    </Card>);
}

function Compose({ presetRef = '', onBack, onSent }) {
    const recLoad = useCallback(() => api('/messages/recipients'), []);
    const { data, error, loading } = useLoad(recLoad);
    const [f, setF] = useState({ recipient: '', subject: '', relatedRef: presetRef, body: '' });
    const [busy, setBusy] = useState(false);
    const [err, setErr] = useState('');
    const set = (k, v) => setF((x) => ({ ...x, [k]: v }));
    const recipient = f.recipient || data?.recipients?.[0] || '';

    if (loading) return <Loading />;
    if (error) return <ErrorBox message={error} />;

    const submit = async (e) => {
        e.preventDefault();
        setBusy(true); setErr('');
        try { const r = await api('/messages/conversations', { method: 'POST', body: { ...f, recipient } }); onSent(r.conversationId); }
        catch (ex) { setErr(ex.message); setBusy(false); }
    };

    return (<div className="max-w-3xl">
      <BackLink onClick={onBack}>Back to messages</BackLink>
      <Card>
        <div className="p-6 border-b border-mist/50"><p className="text-earth text-xs font-semibold uppercase tracking-widest mb-2">New conversation</p><h2 className="font-[var(--font-display)] text-2xl font-semibold text-forest">Compose a message</h2></div>
        <form onSubmit={submit} className="p-6 grid sm:grid-cols-2 gap-5">
          <Field label="Recipient"><select className={inputCls} value={recipient} onChange={(e) => set('recipient', e.target.value)}>{data.recipients.map((r) => <option key={r}>{r}</option>)}</select></Field>
          <Field label="Related booking (optional)"><input className={inputCls} value={f.relatedRef} onChange={(e) => set('relatedRef', e.target.value)} placeholder="e.g. BD-AB12345"/></Field>
          <div className="sm:col-span-2"><Field label="Subject"><input required className={inputCls} value={f.subject} onChange={(e) => set('subject', e.target.value)}/></Field></div>
          <div className="sm:col-span-2"><Field label="Message"><textarea required rows={6} className={inputCls} value={f.body} onChange={(e) => set('body', e.target.value)}/></Field></div>
          {err && <p className="sm:col-span-2 text-sm text-earth-dark">{err}</p>}
          <button disabled={busy} className={`sm:col-span-2 ${primaryBtn} py-3.5`}>{busy ? 'Sending…' : 'Send message'}</button>
        </form>
      </Card>
    </div>);
}

/* ================================================================== */
/*  PREFERENCES                                                        */
/* ================================================================== */
function Preferences() {
    const load = useCallback(() => api('/traveller/preferences'), []);
    const { data, error, loading, reload } = useLoad(load);
    const [p, setP] = useState(null);
    const [busy, setBusy] = useState(false);
    const [msg, setMsg] = useState({ type: '', text: '' });

    useEffect(() => { if (data && !p) setP(data.preferences); }, [data, p]);
    if (loading || (!p && !error)) return <Loading />;
    if (error) return <ErrorBox message={error} onRetry={reload} />;

    const o = data.preferences.options;
    const toggleInterest = (i) => setP((x) => ({ ...x, interests: x.interests.includes(i) ? x.interests.filter((v) => v !== i) : [...x.interests, i] }));
    const save = async () => {
        setBusy(true); setMsg({ type: '', text: '' });
        try {
            const { options, ...body } = p; // eslint-disable-line no-unused-vars
            const r = await api('/traveller/preferences', { method: 'PUT', body });
            setP(r.preferences);
            setMsg({ type: 'ok', text: 'Preferences saved.' });
        } catch (e) { setMsg({ type: 'err', text: e.message }); }
        setBusy(false);
    };

    return (<div className="grid xl:grid-cols-3 gap-6">
      <Card className="xl:col-span-2">
        <div className="p-6 border-b border-mist/50"><h2 className="font-[var(--font-display)] text-xl font-semibold text-forest">Travel profile</h2><p className="text-sm text-bark/50 mt-1">Help us tailor recommendations to the way you explore.</p></div>
        <div className="p-6 space-y-7">
          <div>
            <p className="text-xs font-semibold text-bark/50 uppercase tracking-wider mb-3">Travel interests</p>
            <div className="flex flex-wrap gap-2">{o.interests.map((i) => (<button key={i} onClick={() => toggleInterest(i)} className={`px-4 py-2 rounded-full text-sm font-medium border ${p.interests.includes(i) ? 'bg-forest text-cream border-forest' : 'border-mist text-bark/60 hover:border-forest'}`}>{i}</button>))}</div>
          </div>
          <div className="grid sm:grid-cols-2 gap-5">
            {[['Travel pace', 'pace'], ['Preferred stay', 'stay'], ['Group size', 'groupSize'], ['Budget', 'budget']].map(([label, key]) => (<Field key={key} label={label}><select className={inputCls} value={p[key]} onChange={(e) => setP((x) => ({ ...x, [key]: e.target.value }))}>{o[key].map((v) => <option key={v}>{v}</option>)}</select></Field>))}
          </div>
          {msg.text && <p className={`text-sm ${msg.type === 'ok' ? 'text-forest' : 'text-earth-dark'}`}>{msg.text}</p>}
          <button disabled={busy} onClick={save} className={primaryBtn}>{busy ? 'Saving…' : 'Save preferences'}</button>
        </div>
      </Card>
      <section className="bg-forest text-cream rounded-2xl p-6 h-fit">
        <span className="w-11 h-11 rounded-xl bg-cream/10 flex items-center justify-center mb-5"><Icon name="bell"/></span>
        <h2 className="font-[var(--font-display)] text-xl">Travel updates</h2>
        <p className="text-sm text-cream/55 mt-2 mb-6">Receive permit alerts, itinerary reminders, and relevant division updates.</p>
        <button onClick={() => setP((x) => ({ ...x, notifications: !x.notifications }))} className="w-full flex items-center justify-between py-3 border-t border-cream/10">
          <span className="text-sm font-medium">Notifications</span>
          <span className={`w-11 h-6 rounded-full p-1 transition-colors ${p.notifications ? 'bg-earth' : 'bg-cream/20'}`}><span className={`block w-4 h-4 bg-cream rounded-full transition-transform ${p.notifications ? 'translate-x-5' : ''}`}/></span>
        </button>
        <p className="text-xs text-cream/40 mt-3">Remember to press “Save preferences”.</p>
      </section>
    </div>);
}

/* ================================================================== */
/*  NOTIFICATIONS / SEARCH / SUPPORT                                   */
/* ================================================================== */
function Notifications({ onBack, go, onChanged }) {
    const load = useCallback(() => api('/notifications'), []);
    const { data, error, loading, reload } = useLoad(load);
    if (loading) return <Loading />;
    if (error) return <ErrorBox message={error} onRetry={reload} />;

    const markAll = async () => { await api('/notifications/read-all', { method: 'POST' }).catch(() => {}); await reload(); onChanged?.(); };
    const open = async (n) => {
        if (!n.read) { await api(`/notifications/${n.id}/read`, { method: 'POST' }).catch(() => {}); onChanged?.(); }
        if (n.link) go({ name: 'link', link: n.link }); else reload();
    };

    return (<div className="max-w-4xl">
      <BackLink onClick={onBack}>Back to workspace</BackLink>
      <Card>
        <div className="p-6 border-b border-mist/50 flex items-center justify-between">
          <div><p className="text-earth text-xs font-semibold uppercase tracking-widest mb-2">Notification center</p><h2 className="font-[var(--font-display)] text-2xl font-semibold text-forest">{data.unread ? `${data.unread} unread` : 'All caught up'}</h2></div>
          {data.unread > 0 && <button onClick={markAll} className="text-earth text-xs font-semibold">Mark all as read</button>}
        </div>
        {data.notifications.length === 0 ? <Empty icon="bell" title="No notifications yet"/> : data.notifications.map((n) => (<button key={n.id} onClick={() => open(n)} className="w-full p-6 flex gap-4 text-left border-b border-mist/40 last:border-0 hover:bg-cream-dark/40">
            <span className={`w-11 h-11 rounded-full flex items-center justify-center flex-shrink-0 ${n.read ? 'bg-forest/10 text-forest' : 'bg-earth text-cream'}`}><Icon name="bell" className="w-4 h-4"/></span>
            <span className="flex-1"><span className="block font-semibold text-forest">{n.title}</span><span className="block text-sm text-bark/50 mt-1">{n.body}</span></span>
            <span className="text-xs text-bark/35 whitespace-nowrap">{timeAgo(n.createdAt)}</span>
          </button>))}
      </Card>
    </div>);
}

function SearchView({ onBack, go }) {
    const [q, setQ] = useState('');
    const [state, setState] = useState({ results: [], loading: false, error: '' });

    useEffect(() => {
        if (q.trim().length < 2) { setState({ results: [], loading: false, error: '' }); return undefined; }
        setState((s) => ({ ...s, loading: true }));
        const t = setTimeout(() => {
            api(`/traveller/search?q=${encodeURIComponent(q.trim())}`)
                .then((d) => setState({ results: d.results, loading: false, error: '' }))
                .catch((e) => setState({ results: [], loading: false, error: e.message }));
        }, 300);
        return () => clearTimeout(t);
    }, [q]);

    const groups = state.results.reduce((acc, r) => ({ ...acc, [r.group]: [...(acc[r.group] || []), r] }), {});
    const icons = { Journeys: 'calendar', Payments: 'briefcase', Messages: 'message', Places: 'map' };

    return (<div>
      <BackLink onClick={onBack}>Back to workspace</BackLink>
      <Card>
        <div className="p-6 border-b border-mist/50">
          <div className="max-w-2xl bg-cream-dark rounded-full px-5 py-3.5 flex items-center gap-3 text-bark/50">
            <Icon name="search" className="w-5 h-5"/>
            <input autoFocus className="flex-1 bg-transparent outline-none text-sm text-bark" placeholder="Search journeys, payments, messages, places…" value={q} onChange={(e) => setQ(e.target.value)}/>
          </div>
        </div>
        <div className="p-6">
          {q.trim().length < 2 ? <p className="text-sm text-bark/45">Type at least 2 characters.</p> : state.loading ? <p className="text-sm text-bark/45">Searching…</p> : state.error ? <p className="text-sm text-earth-dark">{state.error}</p> : state.results.length === 0 ? <p className="text-sm text-bark/45">No results for “{q}”.</p> : Object.entries(groups).map(([group, items]) => (<div key={group} className="mb-6 last:mb-0">
              <p className="text-xs text-bark/40 uppercase tracking-widest font-semibold mb-2">{group}</p>
              {items.map((r, i) => (<button key={i} onClick={() => go({ name: 'link', link: r.link })} className="w-full p-4 flex items-center gap-4 border-b border-mist/40 last:border-0 hover:bg-cream-dark/40 text-left">
                  <span className="w-10 h-10 rounded-xl bg-forest/10 text-forest flex items-center justify-center"><Icon name={icons[group] || 'search'} className="w-4 h-4"/></span>
                  <span className="flex-1"><span className="block font-semibold text-forest">{r.title}</span><span className="block text-xs text-bark/45 mt-1">{r.meta}</span></span>
                  <Icon name="arrow" className="w-4 h-4 text-earth"/>
                </button>))}
            </div>))}
        </div>
      </Card>
    </div>);
}

function Support({ presetRef = '', onBack }) {
    const [f, setF] = useState({ type: 'Booking assistance', reference: presetRef, priority: 'Standard', description: '' });
    const [busy, setBusy] = useState(false);
    const [err, setErr] = useState('');
    const [done, setDone] = useState(null);
    const set = (k, v) => setF((x) => ({ ...x, [k]: v }));

    const submit = async (e) => {
        e.preventDefault();
        setBusy(true); setErr('');
        try { setDone(await api('/support', { method: 'POST', body: f })); }
        catch (ex) { setErr(ex.message); }
        setBusy(false);
    };

    if (done) return (<Card className="max-w-2xl mx-auto p-8 md:p-12 text-center">
      <span className="w-16 h-16 rounded-full bg-forest text-cream flex items-center justify-center mx-auto mb-6"><Icon name="check" className="w-7 h-7"/></span>
      <p className="text-earth text-xs font-semibold uppercase tracking-widest mb-3">Request received</p>
      <h2 className="font-[var(--font-display)] text-3xl font-semibold text-forest">{done.reference}</h2>
      <p className="text-bark/50 mt-3">Support will respond in your message center shortly.</p>
      <button onClick={onBack} className={`mt-8 ${primaryBtn}`}>Return to workspace</button>
    </Card>);

    return (<div className="max-w-3xl">
      <BackLink onClick={onBack}>Back to workspace</BackLink>
      <Card>
        <div className="p-6 border-b border-mist/50"><p className="text-earth text-xs font-semibold uppercase tracking-widest mb-2">Explore Bangladesh support</p><h2 className="font-[var(--font-display)] text-2xl font-semibold text-forest">How can we help?</h2></div>
        <form onSubmit={submit} className="p-6 grid sm:grid-cols-2 gap-5">
          <Field label="Request type"><select className={inputCls} value={f.type} onChange={(e) => set('type', e.target.value)}>{['Booking assistance', 'Payment issue', 'Refund', 'Account', 'Other'].map((t) => <option key={t}>{t}</option>)}</select></Field>
          <Field label="Priority"><select className={inputCls} value={f.priority} onChange={(e) => set('priority', e.target.value)}><option>Standard</option><option>Urgent</option></select></Field>
          <div className="sm:col-span-2"><Field label="Related reference (optional)"><input className={inputCls} value={f.reference} onChange={(e) => set('reference', e.target.value)}/></Field></div>
          <div className="sm:col-span-2"><Field label="Description"><textarea required minLength={5} rows={6} className={inputCls} value={f.description} onChange={(e) => set('description', e.target.value)}/></Field></div>
          {err && <p className="sm:col-span-2 text-sm text-earth-dark">{err}</p>}
          <button disabled={busy} className={`sm:col-span-2 ${primaryBtn} py-3.5`}>{busy ? 'Sending…' : 'Submit support request'}</button>
        </form>
      </Card>
    </div>);
}

/* ================================================================== */
/*  SHELL                                                              */
/* ================================================================== */
export default function Traveller({ user, onExit = () => { }, onLogout }) {
    const [nav, setNav] = useState('Overview');
    const [view, setView] = useState(null); // { name, id?, ref?, link? }
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [unread, setUnread] = useState(0);
    const [tick, setTick] = useState(0); // bump to remount a page after data changes
    const [threadId, setThreadId] = useState(null);

    const refreshUnread = useCallback(() => {
        api('/notifications').then((d) => setUnread(d.unread)).catch(() => { });
    }, []);
    useEffect(() => { refreshUnread(); }, [refreshUnread, nav, view]);

    /** go('Payments') switches tab, go({name}) opens a sub-screen. */
    const go = useCallback((target) => {
        setSidebarOpen(false);
        if (typeof target === 'string') { setNav(target); setView(null); return; }
        if (target.name === 'link') { // links coming from notifications / search / activity
            const [kind, id] = String(target.link || '').split(':');
            if (kind === 'journey' && id) { setNav('My journeys'); setView({ name: 'journey', id }); }
            else if (kind === 'tx') { setNav('Payments'); setView(null); }
            else if (kind === 'thread' && id) { setThreadId(id); setNav('Messages'); setView(null); setTick((t) => t + 1); }
            else if (kind === 'place') { setNav('Saved places'); setView(null); }
            else if (target.link === 'my-bookings') { setNav('My journeys'); setView(null); }
            else setView(null);
            return;
        }
        setView(target);
    }, []);

    const back = () => setView(null);
    const name = user?.name || 'Traveller';
    const quick = () => go({ name: 'plan' });

    const title = view
        ? ({ plan: view.id ? 'Edit journey' : 'Plan a journey', journey: 'Journey details', 'add-method': 'Add payment method', compose: 'New message', notifications: 'Notifications', search: 'Search', support: 'Support' }[view.name] || '')
        : nav === 'Overview' ? `Welcome back, ${name.split(' ')[0]}` : nav;
    const subtitle = view ? 'Review the complete information and take the next action.'
        : nav === 'Overview' ? 'Your next Bangladesh story is taking shape.' : `Manage ${nav.toLowerCase()} from one focused workspace.`;

    const body = useMemo(() => {
        if (view) {
            switch (view.name) {
                case 'plan': return <JourneyForm key={view.id || 'new'} editId={view.id} onBack={back} onSaved={(b) => { setNav('My journeys'); setView({ name: 'journey', id: b.id }); }}/>;
                case 'journey': return <JourneyDetail key={view.id} id={view.id} onBack={() => { setView(null); setNav('My journeys'); }} go={go}/>;
                case 'add-method': return <AddMethod onBack={back} onSaved={() => { setNav('Payments'); setView(null); setTick((t) => t + 1); }}/>;
                case 'compose': return <Compose presetRef={view.ref || ''} onBack={back} onSent={(id) => { setThreadId(id); setNav('Messages'); setView(null); setTick((t) => t + 1); }}/>;
                case 'notifications': return <Notifications onBack={back} go={go} onChanged={refreshUnread}/>;
                case 'search': return <SearchView onBack={back} go={go}/>;
                case 'support': return <Support presetRef={view.ref || ''} onBack={back}/>;
                default: return null;
            }
        }
        switch (nav) {
            case 'Overview': return <Overview key={tick} user={user} go={go}/>;
            case 'My journeys': return <Journeys key={tick} go={go}/>;
            case 'Saved places': return <SavedPlaces key={tick}/>;
            case 'Payments': return <Payments key={tick} go={go}/>;
            case 'Messages': return <Messages key={`${tick}-${threadId}`} go={go} openId={threadId} onChanged={refreshUnread}/>;
            case 'Preferences': return <Preferences key={tick}/>;
            default: return null;
        }
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [view, nav, tick, threadId, user]);

    return (<div className="min-h-screen bg-cream text-bark flex">
      {sidebarOpen && (<button className="fixed inset-0 z-40 bg-forest/40 lg:hidden" onClick={() => setSidebarOpen(false)} aria-label="Close navigation"/>)}

      <aside className={`fixed lg:sticky top-16 left-0 z-40 h-[calc(100vh-4rem)] w-72 bg-forest-dark text-cream flex flex-col transition-transform duration-300 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}>
        <div className="h-20 px-6 flex items-center border-b border-cream/10">
          <button onClick={onExit} className="flex items-center gap-3 text-left">
            <span className="w-10 h-10 rounded-full bg-earth flex items-center justify-center font-[var(--font-display)] font-semibold">W</span>
            <span><span className="block font-[var(--font-display)] text-lg font-semibold">Wander Bangladesh</span><span className="block text-cream/50 text-xs">Traveller portal</span></span>
          </button>
        </div>

        <nav className="flex-1 px-4 py-3 space-y-1">
          {NAV.map((item) => (<button key={item.label} onClick={() => go(item.label)} className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-colors ${!view && nav === item.label ? 'bg-cream text-forest-dark' : 'text-cream/60 hover:bg-cream/5 hover:text-cream'}`}>
              <Icon name={item.icon}/>{item.label}
            </button>))}
          <button onClick={() => go({ name: 'support' })} className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium text-cream/60 hover:bg-cream/5 hover:text-cream"><Icon name="shield"/>Support</button>
        </nav>

        <div className="p-4 border-t border-cream/10">
          <div className="flex items-center gap-3 p-2">
            <span className="w-10 h-10 rounded-full bg-forest-light flex items-center justify-center text-sm font-semibold">{initialsOf(name)}</span>
            <span className="min-w-0 flex-1"><span className="block text-sm font-semibold truncate">{name}</span><span className="block text-xs text-cream/40 truncate">{user?.email || 'Traveller account'}</span></span>
            <button onClick={onLogout || onExit} className="text-cream/40 hover:text-cream" aria-label="Log out"><Icon name="logout"/></button>
          </div>
        </div>
      </aside>

      <main className="min-w-0 flex-1">
        <header className="h-20 px-5 md:px-8 xl:px-12 flex items-center gap-4 bg-cream/95 backdrop-blur-sm border-b border-mist/60 sticky top-16 z-30">
          <button className="lg:hidden p-2 text-forest" onClick={() => setSidebarOpen(true)} aria-label="Open navigation"><Icon name="menu"/></button>
          <button onClick={() => go({ name: 'search' })} className="hidden sm:flex items-center gap-3 bg-cream-dark/70 rounded-full px-4 py-2.5 w-full max-w-sm text-mist text-left">
            <Icon name="search" className="w-4 h-4"/><span className="text-sm">Search journeys, payments, messages</span>
          </button>
          <div className="ml-auto flex items-center gap-3">
            <button onClick={() => go({ name: 'notifications' })} className="relative w-10 h-10 rounded-full border border-mist/70 flex items-center justify-center text-forest hover:bg-cream-dark transition-colors" aria-label="Notifications">
              <Icon name="bell"/>
              {unread > 0 && <span className="absolute -top-1 -right-1 min-w-5 h-5 px-1 rounded-full bg-earth text-cream text-[10px] font-semibold flex items-center justify-center">{unread > 9 ? '9+' : unread}</span>}
            </button>
            <button onClick={quick} className="hidden md:flex items-center gap-2 px-4 py-2.5 rounded-full bg-earth text-cream text-sm font-semibold hover:bg-earth-light transition-colors"><Icon name="compass" className="w-4 h-4"/>Plan a journey</button>
          </div>
        </header>

        <div className="max-w-7xl mx-auto px-5 md:px-8 xl:px-12 py-8 md:py-12">
          <div className="mb-8">
            <p className="text-earth text-xs font-semibold tracking-widest uppercase mb-2">Traveller dashboard</p>
            <h1 className="font-[var(--font-display)] text-forest text-3xl md:text-5xl font-light">{title}</h1>
            <p className="text-bark/60 mt-2">{subtitle}</p>
          </div>
          {body}
        </div>
      </main>
    </div>);
}