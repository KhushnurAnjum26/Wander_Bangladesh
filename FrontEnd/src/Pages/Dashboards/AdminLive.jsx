import { useEffect, useState } from 'react';
import { api } from '../../config/api';
import Modal from '../../components/DivisionShared/Modal';
import DivisionEditor from './DivisionEditor';

// Download a CSV from the admin API (needs the login token, so a plain link won't work)
async function downloadCsv(path, fallbackName) {
  try {
    const res = await fetch(`/api${path}`, { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } });
    if (!res.ok) throw new Error((await res.json().catch(() => ({}))).message || 'Download failed');
    const name = res.headers.get('Content-Disposition')?.match(/filename="(.+?)"/)?.[1] || fallbackName;
    const url = URL.createObjectURL(await res.blob());
    const a = Object.assign(document.createElement('a'), { href: url, download: name });
    document.body.appendChild(a); a.click(); a.remove();
    URL.revokeObjectURL(url);
  } catch (e) {
    alert(e.message);
  }
}
const CsvButton = ({ onClick }) => (
  <button onClick={onClick} className="px-4 py-2 rounded-full border border-mist text-xs font-semibold text-bark/70 hover:border-forest hover:text-forest">
    ⬇ Download CSV
  </button>
);

// ───────── shared bits ─────────
const Box = ({ children }) => (
  <section className="bg-fog border border-mist/60 rounded-2xl overflow-hidden">{children}</section>
);
const Msg = ({ children }) => <p className="p-8 text-center text-bark/50 text-sm">{children}</p>;
const Th = ({ children, right }) => (
  <th className={`py-3 text-xs uppercase text-bark/50 font-semibold ${right ? 'text-right pr-6' : 'text-left first:pl-6'}`}>{children}</th>
);
const Pill = ({ tone = 'neutral', children }) => {
  const tones = {
    good: 'bg-green-100 text-green-700',
    warn: 'bg-amber-100 text-amber-700',
    bad: 'bg-red-100 text-red-700',
    neutral: 'bg-cream-dark text-bark/60',
  };
  return <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${tones[tone]}`}>{children}</span>;
};
const toneFor = (s) =>
  ({ confirmed: 'good', completed: 'good', paid: 'good', success: 'good', resolved: 'good', approved: 'good',
     pending: 'warn', unpaid: 'warn', initiated: 'warn', open: 'warn',
     cancelled: 'bad', failed: 'bad', rejected: 'bad', refunded: 'bad' }[s] || 'neutral');
const taka = (n) => `৳${Number(n || 0).toLocaleString()}`;
const date = (d) => (d ? new Date(d).toLocaleDateString() : '—');

// Filter chips row
function Chips({ options, value, onChange }) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((o) => (
        <button key={o.label} onClick={() => onChange(o.value)}
          className={`px-4 py-2 rounded-full text-xs font-semibold ${value === o.value ? 'bg-forest text-cream' : 'bg-cream-dark text-bark/50'}`}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

// Generic loader hook
const PAGE_SIZE = 20;

// Loads one page of a list. Goes back to page 1 whenever a filter (deps) changes.
function useList(path, deps) {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [page, setPage] = useState(1);
  const [meta, setMeta] = useState({ total: 0, pages: 1 });

  const depKey = JSON.stringify(deps);
  const [lastKey, setLastKey] = useState(depKey);
  if (depKey !== lastKey) { setLastKey(depKey); setPage(1); } // filter changed -> first page

  const url = `${path}${path.includes('?') ? '&' : '?'}page=${page}&limit=${PAGE_SIZE}`;
  const load = () => {
    setLoading(true); setError('');
    api(url)
      .then((d) => {
        if (Array.isArray(d)) { setRows(d); setMeta({ total: d.length, pages: 1 }); return; }
        setRows(d.items || []);
        setMeta({ total: d.total ?? (d.items || []).length, pages: Math.max(1, d.pages || 1) });
        if (page > (d.pages || 1) && (d.pages || 0) > 0) setPage(d.pages); // e.g. last item on a page was deleted
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  };
  useEffect(load, [url]); // eslint-disable-line react-hooks/exhaustive-deps
  return { rows, loading, error, reload: load, page, pages: meta.pages, total: meta.total, setPage };
}

// "Showing 21–40 of 87   ‹ Prev  1 2 3 … 5  Next ›"
function Pager({ page, pages, total, setPage, loading }) {
  if (!total) return null;
  const from = (page - 1) * PAGE_SIZE + 1;
  const to = Math.min(page * PAGE_SIZE, total);
  const nums = [...new Set([1, page - 1, page, page + 1, pages])].filter((n) => n >= 1 && n <= pages).sort((a, b) => a - b);
  const btn = 'min-w-8 h-8 px-2.5 rounded-full text-xs font-semibold disabled:opacity-40';
  return (
    <div className="px-6 py-3 border-t border-mist/50 flex flex-wrap items-center justify-between gap-3">
      <p className="text-xs text-bark/50">Showing {from}–{to} of {total}</p>
      {pages > 1 && (
        <div className="flex items-center gap-1">
          <button disabled={page <= 1 || loading} onClick={() => setPage(page - 1)} className={`${btn} border border-mist hover:border-forest`}>‹ Prev</button>
          {nums.map((n, i) => (
            <span key={n} className="flex items-center gap-1">
              {i > 0 && n - nums[i - 1] > 1 && <span className="text-xs text-bark/40 px-1">…</span>}
              <button disabled={loading} onClick={() => setPage(n)}
                className={`${btn} ${n === page ? 'bg-forest text-cream' : 'border border-mist hover:border-forest'}`}>{n}</button>
            </span>
          ))}
          <button disabled={page >= pages || loading} onClick={() => setPage(page + 1)} className={`${btn} border border-mist hover:border-forest`}>Next ›</button>
        </div>
      )}
    </div>
  );
}

// ───────── USERS (travellers / agencies / admins) ─────────
const ROLE_LABEL = { traveller: 'Traveller', agency: 'Agency', admin: 'Admin' };

function NewAccountForm({ role, onCreated, onCancel }) {
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setError('');
    try {
      await api('/admin/users', { method: 'POST', body: { ...form, role } });
      onCreated();
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  };
  const input = 'w-full border border-mist rounded-lg px-3 py-2 text-sm bg-cream';
  return (
    <form onSubmit={submit} className="px-6 py-5 bg-cream-dark/60 border-b border-mist/60 grid sm:grid-cols-3 gap-3 items-end">
      <label className="text-xs font-semibold text-bark/60">Name<input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={`${input} mt-1`} /></label>
      <label className="text-xs font-semibold text-bark/60">Email<input required type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className={`${input} mt-1`} /></label>
      <label className="text-xs font-semibold text-bark/60">Temporary password<input required minLength={6} type="text" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className={`${input} mt-1`} /></label>
      {error && <p className="sm:col-span-3 text-sm text-red-700">{error}</p>}
      <div className="sm:col-span-3 flex items-center gap-2">
        <button disabled={busy} className="px-4 py-2 rounded-full bg-forest text-cream text-xs font-semibold disabled:opacity-50">{busy ? 'Creating…' : `Create ${ROLE_LABEL[role].toLowerCase()} account`}</button>
        <button type="button" onClick={onCancel} className="px-4 py-2 rounded-full border border-mist text-xs font-semibold">Cancel</button>
        <span className="text-xs text-bark/50">Share the password with them privately; they can change it in Settings.</span>
      </div>
    </form>
  );
}

export function LiveUsers({ role, currentUserId }) {
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [creating, setCreating] = useState(false);
  const { rows, loading, error, reload, ...pager } = useList(
    `/admin/users?role=${role}&search=${encodeURIComponent(query)}`, [role, query]
  );

  const toggleBlock = async (u) => {
    try {
      await api(`/admin/users/${u._id}/${u.isBlocked ? 'unblock' : 'block'}`, { method: 'PATCH' });
      reload();
    } catch (e) { alert(e.message); }
  };
  const remove = async (u) => {
    if (!window.confirm(`Delete ${u.name}? This cannot be undone.`)) return;
    try {
      await api(`/admin/users/${u._id}`, { method: 'DELETE' });
      reload();
    } catch (e) { alert(e.message); }
  };
  const changeRole = async (u, newRole) => {
    if (newRole === u.role) return;
    const warn = newRole === 'admin'
      ? `Give ${u.name} full ADMIN access? They will be able to manage everything.`
      : `Change ${u.name} from ${ROLE_LABEL[u.role]} to ${ROLE_LABEL[newRole]}?`;
    if (!window.confirm(warn)) return;
    try {
      await api(`/admin/users/${u._id}/role`, { method: 'PATCH', body: { role: newRole } });
      reload(); // the user moves to the other tab
    } catch (e) { alert(e.message); }
  };

  const isMe = (u) => currentUserId && String(u._id) === String(currentUserId);

  return (
    <Box>
      <div className="px-6 py-4 flex flex-wrap gap-3 border-b border-mist/50">
        <input value={search} onChange={(e) => setSearch(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && setQuery(search)}
          placeholder="Search name or email…" className="flex-1 min-w-[200px] border border-mist rounded-full px-4 py-2 text-sm bg-cream" />
        <button onClick={() => setQuery(search)} className="px-4 py-2 rounded-full bg-forest text-cream text-sm">Search</button>
        {role === 'admin' && !creating && (
          <button onClick={() => setCreating(true)} className="px-4 py-2 rounded-full bg-earth text-cream text-sm font-semibold">+ New admin</button>
        )}
      </div>
      {creating && <NewAccountForm role={role} onCancel={() => setCreating(false)} onCreated={() => { setCreating(false); reload(); }} />}
      {loading ? <Msg>Loading…</Msg> : error ? <Msg>{error}</Msg> : rows.length === 0 ? <Msg>No {ROLE_LABEL[role].toLowerCase()}s found</Msg> : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm min-w-[760px]">
            <thead><tr><Th>Name</Th><Th>Email</Th><Th>Status</Th><Th>Role</Th><Th>Joined</Th><Th right>Actions</Th></tr></thead>
            <tbody>
              {rows.map((u) => (
                <tr key={u._id} className="border-t border-mist/40">
                  <td className="pl-6 py-3 font-medium text-forest">{u.name}{isMe(u) && <span className="ml-2 text-xs text-bark/40">(you)</span>}</td>
                  <td>{u.email}</td>
                  <td>
                    {u.isBlocked ? <Pill tone="bad">Blocked</Pill> : u.isApproved ? <Pill tone="good">Active</Pill> : <Pill tone="warn">Pending</Pill>}
                  </td>
                  <td>
                    <select value={u.role} disabled={isMe(u)} onChange={(e) => changeRole(u, e.target.value)}
                      title={isMe(u) ? 'You cannot change your own role' : 'Change role'}
                      className="border border-mist rounded-full px-3 py-1 text-xs bg-cream disabled:opacity-50">
                      {Object.entries(ROLE_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                    </select>
                  </td>
                  <td>{date(u.createdAt)}</td>
                  <td className="text-right pr-6 space-x-3">
                    {!isMe(u) && <>
                      <button onClick={() => toggleBlock(u)} className="text-xs font-semibold text-earth">{u.isBlocked ? 'Unblock' : 'Block'}</button>
                      <button onClick={() => remove(u)} className="text-xs font-semibold text-red-600">Delete</button>
                    </>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Pager {...pager} loading={loading} />
    </Box>
  );
}

// ───────── AGENCY APPROVALS ─────────
export function LiveApprovals({ onChange }) {
  const [status, setStatus] = useState('pending');
  const { rows, loading, error, reload, ...pager } = useList(`/admin/agencies?status=${status}`, [status]);

  const act = async (id, action) => {
    const body = action === 'reject' ? { reason: window.prompt('Reason for rejection?') || '' } : undefined;
    await api(`/admin/agencies/${id}/${action}`, { method: 'PATCH', body });
    reload();
    onChange?.();
  };

  return (
    <Box>
      <div className="px-6 py-4 border-b border-mist/50">
        <Chips value={status} onChange={setStatus}
          options={[{ label: 'Pending', value: 'pending' }, { label: 'Approved', value: 'approved' }, { label: 'Rejected', value: 'rejected' }]} />
      </div>
      {loading ? <Msg>Loading…</Msg> : error ? <Msg>{error}</Msg> : rows.length === 0 ? <Msg>No {status} agencies</Msg> : rows.map((a) => (
        <div key={a._id} className="px-6 py-4 flex flex-wrap gap-3 items-center justify-between border-b border-mist/40 last:border-0">
          <div>
            <p className="font-semibold text-forest">{a.companyName}</p>
            <p className="text-xs text-bark/50">
              {a.user?.name && <>{a.user.name} · </>}{a.user?.email} · applied {date(a.createdAt)}
              {a.rejectionReason && <> · reason: {a.rejectionReason}</>}
            </p>
            <p className="text-xs text-bark/60 mt-1">
              {[a.phone && `📞 ${a.phone}`, a.licenseNumber && `Licence ${a.licenseNumber}`, a.division && `📍 ${a.division}`, a.address].filter(Boolean).join(' · ') || 'No company details submitted'}
            </p>
          </div>
          <div className="space-x-2">
            {a.status !== 'approved' && (
              <button onClick={() => act(a._id, 'approve')} className="px-4 py-2 rounded-full bg-forest text-cream text-xs font-semibold">Approve</button>
            )}
            {a.status !== 'rejected' && (
              <button onClick={() => act(a._id, 'reject')} className="px-4 py-2 rounded-full border border-mist text-xs font-semibold">
                {a.status === 'approved' ? 'Revoke' : 'Reject'}
              </button>
            )}
          </div>
        </div>
      ))}
      <Pager {...pager} loading={loading} />
    </Box>
  );
}

// ───────── BOOKINGS ─────────
export function LiveBookings() {
  const [status, setStatus] = useState('');
  const { rows, loading, error, reload, ...pager } = useList(`/admin/bookings?status=${status}`, [status]);

  const [viewing, setViewing] = useState(null); // booking id shown in the details popup

  const setBookingStatus = async (id, newStatus) => {
    await api(`/admin/bookings/${id}/status`, { method: 'PATCH', body: { status: newStatus } });
    reload();
  };

  return (
    <Box>
      <div className="px-6 py-4 border-b border-mist/50 flex flex-wrap gap-3 items-center justify-between">
        <Chips value={status} onChange={setStatus} options={[
          { label: 'All', value: '' }, { label: 'Pending', value: 'pending' }, { label: 'Confirmed', value: 'confirmed' },
          { label: 'Completed', value: 'completed' }, { label: 'Cancelled', value: 'cancelled' },
        ]} />
        <CsvButton onClick={() => downloadCsv(`/admin/export/bookings?status=${status}`, 'bookings.csv')} />
      </div>
      <BookingDetails id={viewing} onClose={() => setViewing(null)} onChanged={reload} />
      {loading ? <Msg>Loading…</Msg> : error ? <Msg>{error}</Msg> : rows.length === 0 ? <Msg>No bookings yet</Msg> : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm min-w-[820px]">
            <thead><tr><Th>Package</Th><Th>Traveller</Th><Th>Agency</Th><Th>Travel date</Th><Th>Total</Th><Th>Payment</Th><Th>Status</Th><Th right></Th></tr></thead>
            <tbody>
              {rows.map((b) => (
                <tr key={b._id} className="border-t border-mist/40">
                  <td className="pl-6 py-3 font-medium text-forest">{b.package?.title || b.title || '—'}<span className="block text-xs text-bark/40">{b.people} people</span></td>
                  <td>{b.user?.name || '—'}</td>
                  <td>{b.agency?.name || '—'}</td>
                  <td>{date(b.travelDate)}</td>
                  <td>{taka(b.totalPrice)}</td>
                  <td><Pill tone={toneFor(b.paymentStatus)}>{b.paymentStatus}</Pill></td>
                  <td>
                    <select value={b.status} onChange={(e) => setBookingStatus(b._id, e.target.value)}
                      className="border border-mist rounded-full px-3 py-1 text-xs bg-cream">
                      {['pending', 'confirmed', 'completed', 'cancelled'].map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </td>
                  <td className="text-right pr-6">
                    <button onClick={() => setViewing(b._id)} className="text-xs font-semibold text-earth">View</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Pager {...pager} loading={loading} />
    </Box>
  );
}

// ───────── BOOKING DETAILS POPUP ─────────
function BookingDetails({ id, onClose, onChanged }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!id) return;
    setData(null); setError('');
    api(`/admin/bookings/${id}`).then(setData).catch((e) => setError(e.message));
  }, [id]);

  const setStatus = async (status) => {
    await api(`/admin/bookings/${id}/status`, { method: 'PATCH', body: { status } });
    setData((d) => ({ ...d, booking: { ...d.booking, status } }));
    onChanged?.();
  };

  const b = data?.booking;
  const Row = ({ label, children }) => (
    <div className="flex justify-between gap-4 py-2 border-b border-mist/40 last:border-0 text-sm">
      <span className="text-bark/50">{label}</span><span className="text-right font-medium text-forest">{children ?? '—'}</span>
    </div>
  );

  return (
    <Modal isOpen={!!id} onClose={onClose}>
      <div className="p-6 md:p-8">
        {error ? <p className="text-red-700">{error}</p> : !b ? <p className="text-bark/50">Loading…</p> : (
          <>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-earth">Booking {b.reference || ''}</p>
            <h3 className="font-[var(--font-display)] text-2xl font-semibold text-forest mt-1">{b.package?.title || b.title}</h3>
            <div className="flex flex-wrap gap-2 mt-3">
              <Pill tone={toneFor(b.status)}>{b.status}</Pill>
              <Pill tone={toneFor(b.paymentStatus)}>{b.paymentStatus}</Pill>
            </div>

            <div className="grid md:grid-cols-2 gap-6 mt-6">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-bark/40 mb-1">Traveller</p>
                <Row label="Name">{b.user?.name}</Row>
                <Row label="Email">{b.user?.email}</Row>
                <Row label="Phone">{b.user?.phone || '—'}</Row>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-bark/40 mb-1">Trip</p>
                <Row label="Agency">{b.agency?.name || b.partnerName}</Row>
                <Row label="Division"><span className="capitalize">{b.package?.division || b.divisions?.[0]}</span></Row>
                <Row label="Dates">{date(b.travelDate)}{b.endDate && b.endDate !== b.startDate ? ` → ${date(b.endDate)}` : ''}</Row>
                <Row label="Travellers">{b.people}</Row>
                <Row label="Total">{taka(b.totalPrice)}</Row>
                <Row label="Booked on">{date(b.createdAt)}</Row>
              </div>
            </div>

            <p className="text-xs font-semibold uppercase tracking-wider text-bark/40 mt-6 mb-2">Payment history</p>
            {data.payments.length === 0 ? <p className="text-sm text-bark/50">No payment attempts yet.</p> : (
              <div className="rounded-xl border border-mist/60 overflow-hidden">
                {data.payments.map((p) => (
                  <div key={p._id} className="px-4 py-2.5 flex items-center justify-between gap-3 text-sm border-b border-mist/40 last:border-0">
                    <span className="font-mono text-xs text-bark/60 truncate">{p.transactionId}</span>
                    <span className="text-bark/60">{p.method || '—'} · {date(p.createdAt)}</span>
                    <span className="font-semibold">{taka(p.amount)}</span>
                    <Pill tone={toneFor(p.status)}>{p.status}</Pill>
                  </div>
                ))}
              </div>
            )}

            <div className="flex flex-wrap gap-2 mt-6">
              {['confirmed', 'completed', 'cancelled'].filter((s) => s !== b.status).map((s) => (
                <button key={s} onClick={() => setStatus(s)}
                  className={`px-4 py-2 rounded-full text-xs font-semibold capitalize ${s === 'cancelled' ? 'border border-red-200 text-red-700' : 'bg-forest text-cream'}`}>
                  Mark {s}
                </button>
              ))}
            </div>
          </>
        )}
      </div>
    </Modal>
  );
}

// ───────── PAYOUTS / PAYMENTS ─────────
export function LivePayments() {
  const [status, setStatus] = useState('');
  const { rows, loading, error, reload, ...pager } = useList(`/admin/payments?status=${status}`, [status]);

  const refund = async (p) => {
    const note = window.prompt(`Refund ${taka(p.amount)} to ${p.user?.name || 'traveller'}? Enter a reason:`);
    if (note === null) return;
    const manual = !window.confirm('Send the refund through SSLCommerz?\n\nOK = refund via gateway\nCancel = I refunded manually (cash/bank), just record it');
    try {
      await api(`/admin/payments/${p._id}/refund`, { method: 'POST', body: { note, manual } });
      reload();
    } catch (e) {
      alert(e.message);
    }
  };
  const total = rows.filter((p) => p.status === 'success').reduce((s, p) => s + p.amount, 0);

  return (
    <div className="space-y-6">
      <div className="grid sm:grid-cols-3 gap-4">
        {[
          ['Successful payments (shown)', taka(total)],
          ['Transactions (shown)', rows.length],
          ['Failed (shown)', rows.filter((p) => p.status === 'failed').length],
        ].map(([label, value]) => (
          <div key={label} className="bg-fog border border-mist/60 rounded-2xl p-5">
            <p className="text-xs text-bark/45">{label}</p>
            <p className="font-[var(--font-display)] text-2xl font-semibold text-forest mt-2">{value}</p>
          </div>
        ))}
      </div>
      <AgencyEarnings />
      <Box>
        <div className="px-6 py-4 border-b border-mist/50 flex flex-wrap gap-3 items-center justify-between">
          <Chips value={status} onChange={setStatus} options={[
            { label: 'All', value: '' }, { label: 'Success', value: 'success' },
            { label: 'Initiated', value: 'initiated' }, { label: 'Failed', value: 'failed' },
            { label: 'Refunded', value: 'refunded' },
          ]} />
          <CsvButton onClick={() => downloadCsv(`/admin/export/payments?status=${status}`, 'payments.csv')} />
        </div>
        {loading ? <Msg>Loading…</Msg> : error ? <Msg>{error}</Msg> : rows.length === 0 ? <Msg>No payments yet — they appear once the Payments module is built</Msg> : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm min-w-[640px]">
              <thead><tr><Th>Transaction</Th><Th>User</Th><Th>Method</Th><Th>Amount</Th><Th>Date</Th><Th>Status</Th><Th right>Action</Th></tr></thead>
              <tbody>
                {rows.map((p) => (
                  <tr key={p._id} className="border-t border-mist/40">
                    <td className="pl-6 py-3 font-mono text-xs">{p.transactionId}</td>
                    <td>{p.user?.name || '—'}</td>
                    <td>{p.method || '—'}</td>
                    <td className="font-semibold">{taka(p.amount)}</td>
                    <td>{date(p.createdAt)}</td>
                    <td><Pill tone={toneFor(p.status)}>{p.status}</Pill></td>
                    <td className="text-right pr-6">
                      {p.status === 'success'
                        ? <button onClick={() => refund(p)} className="text-xs font-semibold text-red-600">Refund</button>
                        : p.status === 'refunded' ? <span className="text-xs text-bark/40">{p.refundNote || 'Refunded'}</span> : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pager {...pager} loading={loading} />
      </Box>
    </div>
  );
}

function AgencyEarnings() {
  const [data, setData] = useState(null);
  useEffect(() => { api('/admin/earnings').then(setData).catch(() => setData({ items: [] })); }, []);
  if (!data) return <Box><Msg>Loading earnings…</Msg></Box>;

  return (
    <Box>
      <div className="px-6 py-4 border-b border-mist/50 flex justify-between items-center">
        <h3 className="font-[var(--font-display)] text-lg font-semibold text-forest">Agency earnings</h3>
        <span className="text-xs text-bark/50">Platform commission: {Math.round((data.commissionRate || 0) * 100)}%</span>
      </div>
      {data.items.length === 0 ? <Msg>No paid bookings yet</Msg> : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm min-w-[640px]">
            <thead><tr><Th>Agency</Th><Th>Payments</Th><Th>Gross</Th><Th>Commission</Th><Th right>Agency payout</Th></tr></thead>
            <tbody>
              {data.items.map((a) => (
                <tr key={a.agencyId} className="border-t border-mist/40">
                  <td className="pl-6 py-3 font-medium text-forest">{a.name}<span className="block text-xs text-bark/40">{a.email}</span></td>
                  <td>{a.payments}</td>
                  <td>{taka(a.gross)}</td>
                  <td className="text-earth">{taka(a.commission)}</td>
                  <td className="text-right pr-6 font-semibold">{taka(a.payout)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Box>
  );
}

// ───────── CONTENT: packages + divisions + reviews ─────────
export function LiveContent() {
  const [tab, setTab] = useState('packages');
  return (
    <div className="space-y-4">
      <Chips value={tab} onChange={setTab} options={[
        { label: 'Packages', value: 'packages' }, { label: 'Divisions', value: 'divisions' }, { label: 'Reviews', value: 'reviews' },
      ]} />
      {tab === 'packages' ? <PackagesPanel /> : tab === 'divisions' ? <DivisionEditor /> : <ReviewsPanel />}
    </div>
  );
}

function PackagesPanel() {
  const { rows, loading, error, reload, ...pager } = useList('/admin/packages', []);

  const toggle = async (id) => { await api(`/admin/packages/${id}/toggle`, { method: 'PATCH' }); reload(); };
  const remove = async (p) => {
    if (!window.confirm(`Delete "${p.title}"?`)) return;
    await api(`/admin/packages/${p._id}`, { method: 'DELETE' });
    reload();
  };

  return (
    <Box>
      {loading ? <Msg>Loading…</Msg> : error ? <Msg>{error}</Msg> : rows.length === 0 ? <Msg>No packages yet</Msg> : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm min-w-[720px]">
            <thead><tr><Th>Package</Th><Th>Agency</Th><Th>Division</Th><Th>Price</Th><Th>Status</Th><Th right>Actions</Th></tr></thead>
            <tbody>
              {rows.map((p) => (
                <tr key={p._id} className="border-t border-mist/40">
                  <td className="pl-6 py-3 font-medium text-forest">{p.title}<span className="block text-xs text-bark/40">{p.durationDays} days · ★ {p.rating || 0}</span></td>
                  <td>{p.agency?.name || '—'}</td>
                  <td className="capitalize">{p.division}</td>
                  <td>{taka(p.price)}</td>
                  <td>{p.isActive ? <Pill tone="good">Live</Pill> : <Pill tone="bad">Hidden</Pill>}</td>
                  <td className="text-right pr-6 space-x-3">
                    <button onClick={() => toggle(p._id)} className="text-xs font-semibold text-earth">{p.isActive ? 'Hide' : 'Publish'}</button>
                    <button onClick={() => remove(p)} className="text-xs font-semibold text-red-600">Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Pager {...pager} loading={loading} />
    </Box>
  );
}

function ReviewsPanel() {
  const [maxRating, setMaxRating] = useState('');
  const { rows, loading, error, reload, ...pager } = useList(`/admin/reviews${maxRating ? `?maxRating=${maxRating}` : ''}`, [maxRating]);

  const remove = async (r) => {
    if (!window.confirm('Delete this review? The package rating will be recalculated.')) return;
    await api(`/admin/reviews/${r._id}`, { method: 'DELETE' });
    reload();
  };

  return (
    <Box>
      <div className="px-6 py-4 border-b border-mist/50">
        <Chips value={maxRating} onChange={setMaxRating} options={[
          { label: 'All reviews', value: '' }, { label: '★ 2 or lower', value: '2' }, { label: '★ 1 only', value: '1' },
        ]} />
      </div>
      {loading ? <Msg>Loading…</Msg> : error ? <Msg>{error}</Msg> : rows.length === 0 ? <Msg>No reviews yet</Msg> : rows.map((r) => (
        <div key={r._id} className="px-6 py-4 flex gap-4 items-start justify-between border-b border-mist/40 last:border-0">
          <div className="min-w-0">
            <p className="font-semibold text-forest">
              <span className="text-earth">{'★'.repeat(r.rating)}{'☆'.repeat(5 - r.rating)}</span> · {r.package?.title || 'Deleted package'}
            </p>
            <p className="text-sm text-bark/70 mt-1">{r.comment || <em className="text-bark/40">No comment</em>}</p>
            <p className="text-xs text-bark/40 mt-1">by {r.user?.name || 'unknown'} · {date(r.createdAt)}</p>
          </div>
          <button onClick={() => remove(r)} className="text-xs font-semibold text-red-600 flex-shrink-0">Delete</button>
        </div>
      ))}
      <Pager {...pager} loading={loading} />
    </Box>
  );
}

// ───────── SETTINGS: profile + password ─────────
export function AdminSettings({ user, onUserUpdate }) {
  const [name, setName] = useState(user?.name || '');
  const [pw, setPw] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const [msg, setMsg] = useState({ profile: '', password: '' });

  const saveProfile = async (e) => {
    e.preventDefault();
    try {
      const updated = await api('/auth/profile', { method: 'PATCH', body: { name } });
      onUserUpdate?.(updated);
      setMsg((m) => ({ ...m, profile: '✅ Name updated' }));
    } catch (err) { setMsg((m) => ({ ...m, profile: `❌ ${err.message}` })); }
  };

  const savePassword = async (e) => {
    e.preventDefault();
    if (pw.newPassword !== pw.confirm) return setMsg((m) => ({ ...m, password: '❌ New passwords do not match' }));
    try {
      await api('/auth/password', { method: 'PATCH', body: { currentPassword: pw.currentPassword, newPassword: pw.newPassword } });
      setPw({ currentPassword: '', newPassword: '', confirm: '' });
      setMsg((m) => ({ ...m, password: '✅ Password changed' }));
    } catch (err) { setMsg((m) => ({ ...m, password: `❌ ${err.message}` })); }
  };

  const input = 'w-full border border-mist rounded-lg px-3 py-2.5 text-sm bg-cream';
  return (
    <div className="grid lg:grid-cols-2 gap-6">
      <Box>
        <form onSubmit={saveProfile} className="p-6 space-y-4">
          <h3 className="font-[var(--font-display)] text-lg font-semibold text-forest">Profile</h3>
          <div>
            <label className="text-xs text-bark/50">Name</label>
            <input value={name} onChange={(e) => setName(e.target.value)} className={input} />
          </div>
          <div>
            <label className="text-xs text-bark/50">Email</label>
            <input value={user?.email || ''} disabled className={`${input} opacity-60`} />
          </div>
          {msg.profile && <p className="text-sm">{msg.profile}</p>}
          <button className="px-5 py-2.5 rounded-full bg-forest text-cream text-sm font-semibold">Save name</button>
        </form>
      </Box>
      <Box>
        <form onSubmit={savePassword} className="p-6 space-y-4">
          <h3 className="font-[var(--font-display)] text-lg font-semibold text-forest">Change password</h3>
          {[['currentPassword', 'Current password'], ['newPassword', 'New password (min 6)'], ['confirm', 'Confirm new password']].map(([k, label]) => (
            <div key={k}>
              <label className="text-xs text-bark/50">{label}</label>
              <input type="password" required value={pw[k]} onChange={(e) => setPw({ ...pw, [k]: e.target.value })} className={input} />
            </div>
          ))}
          {msg.password && <p className="text-sm">{msg.password}</p>}
          <button className="px-5 py-2.5 rounded-full bg-earth text-cream text-sm font-semibold">Change password</button>
        </form>
      </Box>
    </div>
  );
}

// ───────── REPORTS ─────────
export function LiveReports() {
  const [status, setStatus] = useState('open');
  const { rows, loading, error, reload, ...pager } = useList(`/admin/reports?status=${status}`, [status]);

  const update = async (id, newStatus) => {
    const adminNote = window.prompt('Note (optional)') || '';
    await api(`/admin/reports/${id}`, { method: 'PATCH', body: { status: newStatus, adminNote } });
    reload();
  };

  return (
    <Box>
      <div className="px-6 py-4 border-b border-mist/50">
        <Chips value={status} onChange={setStatus} options={[
          { label: 'Open', value: 'open' }, { label: 'Resolved', value: 'resolved' }, { label: 'Dismissed', value: 'dismissed' },
        ]} />
      </div>
      {loading ? <Msg>Loading…</Msg> : error ? <Msg>{error}</Msg> : rows.length === 0 ? <Msg>No {status} reports</Msg> : rows.map((r) => (
        <div key={r._id} className="px-6 py-4 flex flex-wrap gap-3 items-start justify-between border-b border-mist/40 last:border-0">
          <div className="min-w-0">
            <p className="font-semibold text-forest">
              <span className="capitalize">{r.targetType}</span> reported
              <span className="ml-2"><Pill tone={toneFor(r.status)}>{r.status}</Pill></span>
            </p>
            <p className="text-sm text-bark/70 mt-1">{r.reason}</p>
            <p className="text-xs text-bark/40 mt-1">
              by {r.reporter?.name || 'unknown'} · {date(r.createdAt)} · ID {r.targetId}
              {r.adminNote && <> · note: {r.adminNote}</>}
            </p>
          </div>
          {r.status === 'open' && (
            <div className="space-x-2">
              <button onClick={() => update(r._id, 'resolved')} className="px-4 py-2 rounded-full bg-forest text-cream text-xs font-semibold">Resolve</button>
              <button onClick={() => update(r._id, 'dismissed')} className="px-4 py-2 rounded-full border border-mist text-xs font-semibold">Dismiss</button>
            </div>
          )}
        </div>
      ))}
      <Pager {...pager} loading={loading} />
    </Box>
  );
}
