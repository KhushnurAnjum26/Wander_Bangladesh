import { useEffect, useState } from 'react';
import { api } from '../../config/api';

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
function useList(path, deps) {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const load = () => {
    setLoading(true); setError('');
    api(path)
      .then((d) => setRows(Array.isArray(d) ? d : d.items))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  };
  useEffect(load, deps); // eslint-disable-line react-hooks/exhaustive-deps
  return { rows, loading, error, reload: load };
}

// ───────── USERS (travellers / agencies) ─────────
export function LiveUsers({ role }) {
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const { rows, loading, error, reload } = useList(
    `/admin/users?role=${role}&search=${encodeURIComponent(query)}&limit=50`, [role, query]
  );

  const toggleBlock = async (u) => {
    await api(`/admin/users/${u._id}/${u.isBlocked ? 'unblock' : 'block'}`, { method: 'PATCH' });
    reload();
  };
  const remove = async (u) => {
    if (!window.confirm(`Delete ${u.name}? This cannot be undone.`)) return;
    await api(`/admin/users/${u._id}`, { method: 'DELETE' });
    reload();
  };

  return (
    <Box>
      <div className="px-6 py-4 flex gap-3 border-b border-mist/50">
        <input value={search} onChange={(e) => setSearch(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && setQuery(search)}
          placeholder="Search name or email…" className="flex-1 border border-mist rounded-full px-4 py-2 text-sm bg-cream" />
        <button onClick={() => setQuery(search)} className="px-4 py-2 rounded-full bg-forest text-cream text-sm">Search</button>
      </div>
      {loading ? <Msg>Loading…</Msg> : error ? <Msg>{error}</Msg> : rows.length === 0 ? <Msg>No {role}s found</Msg> : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm min-w-[640px]">
            <thead><tr><Th>Name</Th><Th>Email</Th><Th>Status</Th><Th>Joined</Th><Th right>Actions</Th></tr></thead>
            <tbody>
              {rows.map((u) => (
                <tr key={u._id} className="border-t border-mist/40">
                  <td className="pl-6 py-3 font-medium text-forest">{u.name}</td>
                  <td>{u.email}</td>
                  <td>
                    {u.isBlocked ? <Pill tone="bad">Blocked</Pill> : u.isApproved ? <Pill tone="good">Active</Pill> : <Pill tone="warn">Pending</Pill>}
                  </td>
                  <td>{date(u.createdAt)}</td>
                  <td className="text-right pr-6 space-x-3">
                    <button onClick={() => toggleBlock(u)} className="text-xs font-semibold text-earth">{u.isBlocked ? 'Unblock' : 'Block'}</button>
                    <button onClick={() => remove(u)} className="text-xs font-semibold text-red-600">Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Box>
  );
}

// ───────── AGENCY APPROVALS ─────────
export function LiveApprovals({ onChange }) {
  const [status, setStatus] = useState('pending');
  const { rows, loading, error, reload } = useList(`/admin/agencies?status=${status}&limit=50`, [status]);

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
              {a.user?.email} · applied {date(a.createdAt)}
              {a.rejectionReason && <> · reason: {a.rejectionReason}</>}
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
    </Box>
  );
}

// ───────── BOOKINGS ─────────
export function LiveBookings() {
  const [status, setStatus] = useState('');
  const { rows, loading, error, reload } = useList(`/admin/bookings?status=${status}&limit=50`, [status]);

  const setBookingStatus = async (id, newStatus) => {
    await api(`/admin/bookings/${id}/status`, { method: 'PATCH', body: { status: newStatus } });
    reload();
  };

  return (
    <Box>
      <div className="px-6 py-4 border-b border-mist/50">
        <Chips value={status} onChange={setStatus} options={[
          { label: 'All', value: '' }, { label: 'Pending', value: 'pending' }, { label: 'Confirmed', value: 'confirmed' },
          { label: 'Completed', value: 'completed' }, { label: 'Cancelled', value: 'cancelled' },
        ]} />
      </div>
      {loading ? <Msg>Loading…</Msg> : error ? <Msg>{error}</Msg> : rows.length === 0 ? <Msg>No bookings yet</Msg> : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm min-w-[820px]">
            <thead><tr><Th>Package</Th><Th>Traveller</Th><Th>Agency</Th><Th>Travel date</Th><Th>Total</Th><Th>Payment</Th><Th right>Status</Th></tr></thead>
            <tbody>
              {rows.map((b) => (
                <tr key={b._id} className="border-t border-mist/40">
                  <td className="pl-6 py-3 font-medium text-forest">{b.package?.title || '—'}<span className="block text-xs text-bark/40">{b.people} people</span></td>
                  <td>{b.user?.name || '—'}</td>
                  <td>{b.agency?.name || '—'}</td>
                  <td>{date(b.travelDate)}</td>
                  <td>{taka(b.totalPrice)}</td>
                  <td><Pill tone={toneFor(b.paymentStatus)}>{b.paymentStatus}</Pill></td>
                  <td className="text-right pr-6">
                    <select value={b.status} onChange={(e) => setBookingStatus(b._id, e.target.value)}
                      className="border border-mist rounded-full px-3 py-1 text-xs bg-cream">
                      {['pending', 'confirmed', 'completed', 'cancelled'].map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Box>
  );
}

// ───────── PAYOUTS / PAYMENTS ─────────
export function LivePayments() {
  const [status, setStatus] = useState('');
  const { rows, loading, error } = useList(`/admin/payments?status=${status}&limit=50`, [status]);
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
      <Box>
        <div className="px-6 py-4 border-b border-mist/50">
          <Chips value={status} onChange={setStatus} options={[
            { label: 'All', value: '' }, { label: 'Success', value: 'success' },
            { label: 'Initiated', value: 'initiated' }, { label: 'Failed', value: 'failed' },
          ]} />
        </div>
        {loading ? <Msg>Loading…</Msg> : error ? <Msg>{error}</Msg> : rows.length === 0 ? <Msg>No payments yet — they appear once the Payments module is built</Msg> : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm min-w-[640px]">
              <thead><tr><Th>Transaction</Th><Th>User</Th><Th>Method</Th><Th>Amount</Th><Th>Date</Th><Th right>Status</Th></tr></thead>
              <tbody>
                {rows.map((p) => (
                  <tr key={p._id} className="border-t border-mist/40">
                    <td className="pl-6 py-3 font-mono text-xs">{p.transactionId}</td>
                    <td>{p.user?.name || '—'}</td>
                    <td>{p.method || '—'}</td>
                    <td className="font-semibold">{taka(p.amount)}</td>
                    <td>{date(p.createdAt)}</td>
                    <td className="text-right pr-6"><Pill tone={toneFor(p.status)}>{p.status}</Pill></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Box>
    </div>
  );
}

// ───────── CONTENT: packages + divisions ─────────
export function LiveContent() {
  const [tab, setTab] = useState('packages');
  return (
    <div className="space-y-4">
      <Chips value={tab} onChange={setTab} options={[{ label: 'Packages', value: 'packages' }, { label: 'Divisions', value: 'divisions' }]} />
      {tab === 'packages' ? <PackagesPanel /> : <DivisionsPanel />}
    </div>
  );
}

function PackagesPanel() {
  const { rows, loading, error, reload } = useList('/admin/packages?limit=50', []);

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
    </Box>
  );
}

function DivisionsPanel() {
  const { rows, loading, error, reload } = useList('/divisions', []);
  const [editing, setEditing] = useState(null); // division id
  const [form, setForm] = useState({ name: '', description: '' });

  const startEdit = (d) => { setEditing(d.id); setForm({ name: d.name || '', description: d.description || '' }); };
  const save = async () => {
    await api(`/divisions/${editing}`, { method: 'PUT', body: form });
    setEditing(null);
    reload();
  };

  if (loading) return <Box><Msg>Loading…</Msg></Box>;
  if (error) return <Box><Msg>{error}</Msg></Box>;
  if (rows.length === 0) return <Box><Msg>No divisions in the database — run SeedDivisions.js</Msg></Box>;

  return (
    <Box>
      {rows.map((d) => (
        <div key={d.id} className="px-6 py-4 border-b border-mist/40 last:border-0">
          {editing === d.id ? (
            <div className="space-y-3">
              <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full border border-mist rounded-lg px-3 py-2 text-sm bg-cream" />
              <textarea rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="w-full border border-mist rounded-lg px-3 py-2 text-sm bg-cream" />
              <div className="space-x-2">
                <button onClick={save} className="px-4 py-2 rounded-full bg-forest text-cream text-xs font-semibold">Save</button>
                <button onClick={() => setEditing(null)} className="px-4 py-2 rounded-full border border-mist text-xs font-semibold">Cancel</button>
              </div>
            </div>
          ) : (
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                <p className="font-semibold text-forest">{d.name}</p>
                <p className="text-xs text-bark/50 mt-1 line-clamp-2">{d.description || 'No description'}</p>
                <p className="text-xs text-bark/40 mt-1">{d.touristSpots?.length || 0} tourist spots</p>
              </div>
              <button onClick={() => startEdit(d)} className="text-xs font-semibold text-earth flex-shrink-0">Edit</button>
            </div>
          )}
        </div>
      ))}
    </Box>
  );
}

// ───────── REPORTS ─────────
export function LiveReports() {
  const [status, setStatus] = useState('open');
  const { rows, loading, error, reload } = useList(`/admin/reports?status=${status}&limit=50`, [status]);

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
    </Box>
  );
}