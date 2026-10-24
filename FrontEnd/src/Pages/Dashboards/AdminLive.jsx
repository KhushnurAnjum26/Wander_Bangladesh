import { useEffect, useState } from 'react';
import { api } from '../../config/api';

const Box = ({ children }) => (
  <section className="bg-fog border border-mist/60 rounded-2xl overflow-hidden">{children}</section>
);
const Msg = ({ children }) => <p className="p-8 text-center text-bark/50 text-sm">{children}</p>;

// ───── Users table (travellers or agencies) ─────
export function LiveUsers({ role }) {
  const [rows, setRows] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = () => {
    setLoading(true);
    api(`/admin/users?role=${role}&search=${encodeURIComponent(search)}&limit=50`)
      .then((d) => setRows(d.items))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  };
  useEffect(load, [role]); // eslint-disable-line react-hooks/exhaustive-deps

  const toggleBlock = async (u) => {
    await api(`/admin/users/${u._id}/${u.isBlocked ? 'unblock' : 'block'}`, { method: 'PATCH' });
    load();
  };
  const remove = async (u) => {
    if (!window.confirm(`Delete ${u.name}?`)) return;
    await api(`/admin/users/${u._id}`, { method: 'DELETE' });
    load();
  };

  return (
    <Box>
      <div className="px-6 py-4 flex gap-3 border-b border-mist/50">
        <input value={search} onChange={(e) => setSearch(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && load()}
          placeholder="Search name or email…" className="flex-1 border border-mist rounded-full px-4 py-2 text-sm bg-cream" />
        <button onClick={load} className="px-4 py-2 rounded-full bg-forest text-cream text-sm">Search</button>
      </div>
      {loading ? <Msg>Loading…</Msg> : error ? <Msg>{error}</Msg> : rows.length === 0 ? <Msg>No {role}s yet</Msg> : (
        <table className="w-full text-sm">
          <thead className="text-left text-bark/50 text-xs uppercase">
            <tr><th className="px-6 py-3">Name</th><th>Email</th><th>Status</th><th>Joined</th><th className="text-right pr-6">Actions</th></tr>
          </thead>
          <tbody>
            {rows.map((u) => (
              <tr key={u._id} className="border-t border-mist/40">
                <td className="px-6 py-3 font-medium text-forest">{u.name}</td>
                <td>{u.email}</td>
                <td>
                  <span className={`px-2 py-1 rounded-full text-xs ${u.isBlocked ? 'bg-red-100 text-red-700' : u.isApproved ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'}`}>
                    {u.isBlocked ? 'Blocked' : u.isApproved ? 'Active' : 'Pending'}
                  </span>
                </td>
                <td>{new Date(u.createdAt).toLocaleDateString()}</td>
                <td className="text-right pr-6 space-x-2">
                  <button onClick={() => toggleBlock(u)} className="text-xs font-semibold text-earth">{u.isBlocked ? 'Unblock' : 'Block'}</button>
                  <button onClick={() => remove(u)} className="text-xs font-semibold text-red-600">Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </Box>
  );
}

// ───── Pending agency approvals ─────
export function LiveApprovals() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    api('/admin/agencies?status=pending&limit=50')
      .then((d) => setRows(d.items))
      .finally(() => setLoading(false));
  };
  useEffect(load, []);

  const act = async (id, action) => {
    const body = action === 'reject' ? { reason: window.prompt('Reason for rejection?') || '' } : undefined;
    await api(`/admin/agencies/${id}/${action}`, { method: 'PATCH', body });
    load();
  };

  if (loading) return <Box><Msg>Loading…</Msg></Box>;
  if (rows.length === 0) return <Box><Msg>No agencies waiting for approval 🎉</Msg></Box>;

  return (
    <Box>
      {rows.map((a) => (
        <div key={a._id} className="px-6 py-4 flex items-center justify-between border-b border-mist/40 last:border-0">
          <div>
            <p className="font-semibold text-forest">{a.companyName}</p>
            <p className="text-xs text-bark/50">{a.user?.email} · applied {new Date(a.createdAt).toLocaleDateString()}</p>
          </div>
          <div className="space-x-2">
            <button onClick={() => act(a._id, 'approve')} className="px-4 py-2 rounded-full bg-forest text-cream text-xs font-semibold">Approve</button>
            <button onClick={() => act(a._id, 'reject')} className="px-4 py-2 rounded-full border border-mist text-xs font-semibold">Reject</button>
          </div>
        </div>
      ))}
    </Box>
  );
}