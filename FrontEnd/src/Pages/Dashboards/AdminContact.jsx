import { useEffect, useState } from 'react';
import { api } from '../../config/api';
import { clearContactInfoCache } from '../../config/useContactInfo';

const Box = ({ children, className = '' }) => (
  <section className={`bg-fog border border-mist/60 rounded-2xl overflow-hidden ${className}`}>{children}</section>
);
const when = (d) => new Date(d).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' });
const TONE = { new: 'bg-amber-100 text-amber-700', read: 'bg-cream-dark text-bark/60', replied: 'bg-green-100 text-green-700' };
const field = 'w-full rounded-xl border border-mist bg-white/70 px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-earth/50';

// ── Public contact details (shown in navbar page, footer, contact page)
function InfoEditor() {
  const [form, setForm] = useState(null);
  const [msg, setMsg] = useState('');
  useEffect(() => { api('/contact/info', { auth: false }).then(setForm).catch((e) => setMsg(`❌ ${e.message}`)); }, []);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const save = async (e) => {
    e.preventDefault();
    setMsg('');
    try {
      setForm(await api('/contact/info', { method: 'PUT', body: form }));
      clearContactInfoCache();
      setMsg('✅ Saved. The website now shows these details.');
    } catch (err) { setMsg(`❌ ${err.message}`); }
  };
  if (!form) return <Box><p className="p-8 text-center text-bark/50 text-sm">{msg || 'Loading…'}</p></Box>;

  return (
    <Box>
      <form onSubmit={save} className="p-6 grid sm:grid-cols-2 gap-4">
        <div className="sm:col-span-2">
          <h2 className="font-[var(--font-display)] text-xl font-semibold text-forest">Public contact details</h2>
          <p className="text-sm text-bark/60">Shown on the Contact page and in the footer band across the website.</p>
        </div>
        <label className="text-xs font-semibold text-bark/60">Email
          <input className={`${field} mt-1`} type="email" required value={form.email} onChange={set('email')} />
        </label>
        <label className="text-xs font-semibold text-bark/60">Phone
          <input className={`${field} mt-1`} required value={form.phone} onChange={set('phone')} />
        </label>
        <label className="text-xs font-semibold text-bark/60">WhatsApp (digits with country code, optional)
          <input className={`${field} mt-1`} placeholder="8801700000000" value={form.whatsapp} onChange={set('whatsapp')} />
        </label>
        <label className="text-xs font-semibold text-bark/60">Address
          <input className={`${field} mt-1`} value={form.address} onChange={set('address')} />
        </label>
        <label className="text-xs font-semibold text-bark/60 sm:col-span-2">Opening hours
          <input className={`${field} mt-1`} value={form.hours} onChange={set('hours')} />
        </label>
        <div className="sm:col-span-2 flex items-center gap-4">
          <button className="px-6 py-2.5 rounded-full bg-forest text-cream text-sm font-semibold">Save details</button>
          {msg && <span className="text-sm">{msg}</span>}
        </div>
      </form>
    </Box>
  );
}

// ── Inbox of messages from the Contact page
function Inbox() {
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  const [data, setData] = useState({ items: [], unread: 0 });
  const [open, setOpen] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true); setError('');
    const q = new URLSearchParams({ limit: 50, ...(status && { status }), ...(search && { search }) });
    api(`/contact/messages?${q}`).then(setData).catch((e) => setError(e.message)).finally(() => setLoading(false));
  };
  useEffect(() => { const t = setTimeout(load, 250); return () => clearTimeout(t); }, [status, search]); // eslint-disable-line react-hooks/exhaustive-deps

  const patch = async (id, body) => { await api(`/contact/messages/${id}`, { method: 'PATCH', body }); load(); };
  const remove = async (id) => {
    if (!window.confirm('Delete this message?')) return;
    await api(`/contact/messages/${id}`, { method: 'DELETE' });
    setOpen(null); load();
  };
  const toggle = (m) => {
    setOpen(open === m._id ? null : m._id);
    if (m.status === 'new') patch(m._id, { status: 'read' });
  };

  return (
    <Box>
      <div className="px-6 py-4 border-b border-mist/50 flex flex-wrap gap-3 items-center justify-between">
        <div className="flex flex-wrap gap-2">
          {[['', 'All'], ['new', `New${data.unread ? ` (${data.unread})` : ''}`], ['read', 'Read'], ['replied', 'Replied']].map(([v, l]) => (
            <button key={l} onClick={() => setStatus(v)}
              className={`px-4 py-2 rounded-full text-xs font-semibold ${status === v ? 'bg-forest text-cream' : 'bg-cream-dark text-bark/50'}`}>{l}</button>
          ))}
        </div>
        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search messages"
          className="rounded-full border border-mist bg-white/70 px-4 py-2 text-sm outline-none w-56" />
      </div>

      {loading && !data.items.length ? <p className="p-8 text-center text-bark/50 text-sm">Loading…</p>
        : error ? <p className="p-8 text-center text-bark/50 text-sm">{error}</p>
        : data.items.length === 0 ? <p className="p-8 text-center text-bark/50 text-sm">No messages yet</p>
        : data.items.map((m) => (
          <div key={m._id} className="border-b border-mist/40 last:border-0">
            <button onClick={() => toggle(m)} className="w-full text-left px-6 py-4 flex flex-wrap gap-3 items-start justify-between hover:bg-cream-dark/40">
              <div className="min-w-0">
                <p className={`text-forest ${m.status === 'new' ? 'font-bold' : 'font-semibold'}`}>
                  {m.subject || '(no subject)'}
                  <span className={`ml-2 px-2.5 py-0.5 rounded-full text-xs font-semibold ${TONE[m.status]}`}>{m.status}</span>
                </p>
                <p className="text-sm text-bark/60 truncate max-w-xl">{m.name} · {m.email}</p>
              </div>
              <span className="text-xs text-bark/40">{when(m.createdAt)}</span>
            </button>
            {open === m._id && (
              <div className="px-6 pb-5 space-y-3">
                <p className="text-sm text-bark whitespace-pre-wrap bg-white/60 border border-mist/60 rounded-xl p-4">{m.message}</p>
                {m.user && <p className="text-xs text-bark/40">Sent by a registered user</p>}
                <div className="flex flex-wrap gap-2">
                  <a href={`mailto:${m.email}?subject=${encodeURIComponent('Re: ' + (m.subject || 'Your message'))}`}
                    onClick={() => patch(m._id, { status: 'replied' })}
                    className="px-4 py-2 rounded-full bg-forest text-cream text-xs font-semibold">Reply by email</a>
                  {m.status !== 'replied' && <button onClick={() => patch(m._id, { status: 'replied' })} className="px-4 py-2 rounded-full border border-mist text-xs font-semibold">Mark replied</button>}
                  {m.status !== 'new' && <button onClick={() => patch(m._id, { status: 'new' })} className="px-4 py-2 rounded-full border border-mist text-xs font-semibold">Mark unread</button>}
                  <button onClick={() => remove(m._id)} className="px-4 py-2 rounded-full border border-red-300 text-red-700 text-xs font-semibold">Delete</button>
                </div>
              </div>
            )}
          </div>
        ))}
    </Box>
  );
}

export default function AdminContact() {
  return (
    <div className="space-y-6">
      <Inbox />
      <InfoEditor />
    </div>
  );
}
