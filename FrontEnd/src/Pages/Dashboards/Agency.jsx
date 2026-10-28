import { useState, useEffect, useCallback } from 'react';
import { api } from '../../config/api';

/* ---------------------------------------------------------------------------
   Agency dashboard (agency-only version of Dashboard.jsx)
   Props: user     – the logged-in agency (from /auth/me)
          onExit   – called when the agency goes back to the home page
          onLogout – called when the agency logs out
   Live data comes from /api/agency/... (overview, bookings, customers,
   payments, search, analytics, notifications, messages).
   Experiences, Cash out, Payment methods and Support also use /api/agency/...
   (experiences, payouts, payout-accounts, support).
--------------------------------------------------------------------------- */

/* ------------------------------ Static data ------------------------------ */

const NAV = [
  { label: 'Overview', icon: 'home' },
  { label: 'Bookings', icon: 'calendar' },
  { label: 'Experiences', icon: 'briefcase' },
  { label: 'Customers', icon: 'users' },
  { label: 'Payments', icon: 'briefcase' },
  { label: 'Messages', icon: 'message' },
  { label: 'Analytics', icon: 'chart' },
];


const DIVISIONS = ['barishal', 'chattogram', 'dhaka', 'khulna', 'mymensingh', 'rajshahi', 'rangpur', 'sylhet'];
const CATEGORIES = ['adventure', 'cultural', 'nature', 'water', 'wellness'];
const SUPPORT_TYPES = ['Booking assistance', 'Payment issue', 'Cash-out issue', 'Experience listing', 'Account', 'Other'];
const EXPERIENCE_FILTERS = { All: '', Published: 'published', Drafts: 'draft', Paused: 'paused' };
const EXPERIENCE_ICONS = ['map', 'compass', 'heart', 'plus'];


const SUCCESS_MESSAGES = {
  cashout: ['Cash-out requested', 'Your request is pending. It is sent to your payment method once it is approved.'],
  'create-experience': ['Experience saved', 'You can publish, pause or edit it from the Experiences page.'],
  'compose-message': ['Message sent', 'The conversation is now available in your inbox.'],
  'add-payment-method': ['Payment method saved', 'You can now choose it when you cash out.'],
  support: ['Request received', 'We saved your request. Updates will appear in your notifications.'],
};


const DETAIL_TITLES = {
  cashout: 'Cash out',
  'payment-methods': 'Payment methods',
  'transaction-history': 'Transactions',
  'create-experience': 'Create experience',
  experience: 'Experience',
  'add-payment-method': 'Add payment method',
  support: 'Support',
  'global-search': 'Search',
  notifications: 'Notifications',
  booking: 'Booking details',
  customer: 'Customer',
  payment: 'Payment details',
  'compose-message': 'New message',
};

const POSITIVE_STATUS = ['Confirmed', 'Paid', 'Active', 'Live', 'Published', 'Returning', 'Completed', 'Success'];

const NOTIFICATION_ICONS = { booking: 'calendar', payment: 'check', message: 'message', review: 'heart', system: 'bell' };
const NOTIFICATION_PAGES = { booking: 'Bookings', payment: 'Payments', message: 'Messages' };
const BOOKING_FILTERS = { All: '', Pending: 'pending', Confirmed: 'confirmed', Completed: 'completed', Cancelled: 'cancelled' };
const PAYMENT_FILTERS = { All: '', Success: 'success', Initiated: 'initiated', Failed: 'failed', Refunded: 'refunded' };

/* ------------------------------ Small helpers ----------------------------- */

const money = (n) => `৳${Number(n || 0).toLocaleString('en-US')}`;
const capital = (text = '') => text.charAt(0).toUpperCase() + text.slice(1);
const bookingCode = (id) => `BD-${String(id).slice(-5).toUpperCase()}`;
const trend = (n) => (typeof n === 'number' ? `${n > 0 ? '+' : ''}${n}%` : null);
const getInitials = (name = '') => name.split(' ').filter(Boolean).map((part) => part[0]).slice(0, 2).join('').toUpperCase() || 'A';

const fmtDate = (value) =>
  value ? new Date(value).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '—';

const fmtTime = (value) => {
  const date = new Date(value);
  return date.toDateString() === new Date().toDateString()
    ? date.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
    : fmtDate(value);
};

const greeting = () => {
  const hour = new Date().getHours();
  return hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
};

const getDetailTitle = (detail) => {
  const [kind] = detail.split(':');
  if (DETAIL_TITLES[kind]) return DETAIL_TITLES[kind];
  return kind === 'success' ? 'Complete' : 'Open details';
};

// loads GET /api<path>. Pass null to skip. reload() fetches again.
function useApi(path) {
  const [tick, setTick] = useState(0);
  const key = `${path}|${tick}`;
  const [result, setResult] = useState({ key: null, data: null, error: '' });

  useEffect(() => {
    if (!path) return undefined;
    let cancelled = false;
    api(path)
      .then((data) => { if (!cancelled) setResult({ key, data, error: '' }); })
      .catch((err) => { if (!cancelled) setResult({ key, data: null, error: err.message }); });
    return () => { cancelled = true; };
  }, [path, key]);

  const reload = useCallback(() => setTick((t) => t + 1), []);
  const settled = result.key === key;
  return {
    data: result.data,
    error: settled ? result.error : '',
    loading: Boolean(path) && !settled,
    reload,
  };
}

const ICON_PATHS = {
  home: <><path d="M3 10.5 12 3l9 7.5" /><path d="M5.5 9.5V21h13V9.5M9 21v-7h6v7" /></>,
  calendar: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M16 3v4M8 3v4M3 10h18" /></>,
  heart: <path d="M20.8 4.7a5.5 5.5 0 0 0-7.8 0L12 5.8l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.4 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z" />,
  message: <path d="M21 15a4 4 0 0 1-4 4H8l-5 3V7a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4Z" />,
  map: <><path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3Z" /><path d="M9 3v15M15 6v15" /></>,
  briefcase: <><rect x="3" y="7" width="18" height="13" rx="2" /><path d="M8 7V4h8v3M3 12h18M10 12v2h4v-2" /></>,
  users: <><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8" /></>,
  chart: <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />,
  shield: <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z" />,
  bell: <><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" /><path d="M10 21h4" /></>,
  search: <><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></>,
  arrow: <path d="M5 12h14M13 6l6 6-6 6" />,
  check: <path d="m5 12 4 4L19 6" />,
  clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
  plus: <path d="M12 5v14M5 12h14" />,
  compass: <><circle cx="12" cy="12" r="9" /><path d="m15.5 8.5-2 5-5 2 2-5Z" /></>,
  logout: <><path d="M10 17l5-5-5-5M15 12H3" /><path d="M14 3h6v18h-6" /></>,
  menu: <path d="M4 7h16M4 12h16M4 17h16" />,
};

function Icon({ name, className = 'w-5 h-5' }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {ICON_PATHS[name]}
    </svg>
  );
}

function StatusPill({ status }) {
  const positive = POSITIVE_STATUS.includes(status);
  return (
    <span className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${positive ? 'bg-forest/10 text-forest' : 'bg-earth/10 text-earth-dark'}`}>
      {status}
    </span>
  );
}

function BackButton({ onClick, label }) {
  return (
    <button onClick={onClick} className="flex items-center gap-2 text-sm text-bark/50 hover:text-forest mb-6">
      <Icon name="arrow" className="w-4 h-4 rotate-180" /> {label}
    </button>
  );
}

function BarChart({ bars, labels = [], heightClass }) {
  const max = Math.max(...bars, 1);
  return (
    <div className={`${heightClass} flex items-end gap-3 border-b border-mist/60`}>
      {bars.map((value, index) => (
        <div key={index} title={`${labels[index] ?? ''} ${value}`.trim()} className="flex-1 h-full flex items-end group">
          <div className="w-full bg-forest/20 group-hover:bg-earth rounded-t-lg transition-colors" style={{ height: `${Math.max((value / max) * 100, 2)}%` }} />
        </div>
      ))}
    </div>
  );
}

function FilterTabs({ items, active, onChange, inactiveClass }) {
  return (
    <div className="flex gap-2">
      {items.map((item) => (
        <button
          key={item}
          onClick={() => onChange(item)}
          className={`px-4 py-2 rounded-full text-xs font-semibold ${active === item ? 'bg-forest text-cream' : inactiveClass}`}
        >
          {item}
        </button>
      ))}
    </div>
  );
}


function Notice({ loading, error, empty, emptyText = 'Nothing here yet.' }) {
  if (loading) return <p className="p-6 text-sm text-bark/45">Loading…</p>;
  if (error) return <p className="p-6 text-sm text-red-700">{error}</p>;
  if (empty) return <p className="p-6 text-sm text-bark/45">{emptyText}</p>;
  return null;
}

function Pager({ page, totalPages, onChange }) {
  if (!totalPages || totalPages <= 1) return null;
  return (
    <div className="p-4 flex items-center justify-between text-xs text-bark/50 border-t border-mist/40">
      <button disabled={page <= 1} onClick={() => onChange(page - 1)} className="px-4 py-2 rounded-full border border-mist/70 disabled:opacity-40">Previous</button>
      <span>Page {page} of {totalPages}</span>
      <button disabled={page >= totalPages} onClick={() => onChange(page + 1)} className="px-4 py-2 rounded-full border border-mist/70 disabled:opacity-40">Next</button>
    </div>
  );
}

/* ----------------------------- Workspace pages ---------------------------- */

function PaymentRow({ payment, onClick }) {
  const title = payment.booking?.package?.title || 'Payment';
  const sign = payment.status === 'refunded' ? '-' : payment.status === 'success' ? '+' : '';
  return (
    <button onClick={onClick} className="w-full text-left px-6 py-5 border-b border-mist/40 last:border-0 flex items-center gap-4 hover:bg-cream-dark/40">
      <span className="w-10 h-10 rounded-full bg-forest/10 text-forest flex items-center justify-center"><Icon name="briefcase" className="w-4 h-4" /></span>
      <span className="flex-1 min-w-0">
        <span className="block font-semibold text-forest">{title}</span>
        <span className="block text-xs text-bark/45 mt-1">{fmtDate(payment.createdAt)} · {payment.transactionId}</span>
      </span>
      <span className="text-right">
        <span className="block font-semibold text-forest">{sign} {money(payment.amount)}</span>
        <span className="block text-xs text-bark/40 mt-1">{capital(payment.status)}</span>
      </span>
    </button>
  );
}

function PaymentsPage({ onOpenDetail }) {
  const summary = useApi('/agency/payments/summary');
  const recent = useApi('/agency/payments?limit=5');
  const s = summary.data;
  const items = recent.data?.items || [];

  return (
    <div className="space-y-6">
      <section className="bg-forest text-cream rounded-2xl p-6 md:p-8 relative overflow-hidden">
        <div className="relative z-10 flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div>
            <p className="text-earth-light text-xs font-semibold uppercase tracking-widest mb-3">Total earnings</p>
            <p className="font-[var(--font-display)] text-4xl md:text-5xl font-semibold">{s ? money(s.totalEarnings) : '…'}</p>
            <p className="text-cream/50 text-sm mt-3">{s ? `${money(s.pendingAmount)} pending clearance` : summary.error}</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <button onClick={() => onOpenDetail('cashout')} className="px-5 py-3 rounded-full bg-earth text-cream text-sm font-semibold">Cash out</button>
            <button onClick={() => onOpenDetail('payment-methods')} className="px-5 py-3 rounded-full border border-cream/20 text-cream text-sm font-semibold">Payment methods</button>
          </div>
        </div>
        <span className="absolute -right-12 -bottom-24 w-64 h-64 rounded-full border border-cream/10" />
      </section>

      <div className="grid xl:grid-cols-3 gap-6">
        <section className="xl:col-span-2 bg-fog border border-mist/60 rounded-2xl overflow-hidden">
          <div className="p-5 border-b border-mist/50 flex items-center justify-between">
            <div>
              <h2 className="font-[var(--font-display)] text-xl font-semibold text-forest">Recent transactions</h2>
              <p className="text-xs text-bark/45 mt-1">Payments for your bookings</p>
            </div>
            <button onClick={() => onOpenDetail('transaction-history')} className="text-earth text-xs font-semibold">View all</button>
          </div>
          <Notice loading={recent.loading && !recent.data} error={recent.error} empty={!recent.loading && !items.length} emptyText="No payments yet." />
          {items.map((payment) => (
            <PaymentRow key={payment._id} payment={payment} onClick={() => onOpenDetail(`payment:${payment._id}`)} />
          ))}
        </section>

        <section className="bg-fog border border-mist/60 rounded-2xl p-6 h-fit">
          <span className="w-11 h-11 rounded-xl bg-earth/10 text-earth flex items-center justify-center mb-5"><Icon name="shield" /></span>
          <h2 className="font-[var(--font-display)] text-xl font-semibold text-forest">Secure payments</h2>
          <p className="text-sm text-bark/50 mt-2 leading-relaxed">Every transaction is encrypted and protected by Explore Bangladesh partner safeguards.</p>
          <button onClick={() => onOpenDetail('payment-methods')} className="text-earth text-sm font-semibold mt-6 flex items-center gap-2">
            Manage security <Icon name="arrow" className="w-4 h-4" />
          </button>
        </section>
      </div>
    </div>
  );
}

function MessagesPage({ onOpenDetail }) {
  const conversations = useApi('/agency/messages');
  const [selectedId, setSelectedId] = useState(null);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState('');

  const list = conversations.data || [];
  const activeId = selectedId || list[0]?._id || null;
  const selected = list.find((c) => c._id === activeId);
  const thread = useApi(activeId ? `/agency/messages/${activeId}` : null);
  const messages = thread.data?.items || [];
  const unread = list.reduce((sum, c) => sum + c.unreadCount, 0);
  const reloadConversations = conversations.reload;
  const hasUnread = Boolean(selected?.unreadCount);

  // opening a chat marks the other person's messages as read
  useEffect(() => {
    if (!activeId || !hasUnread) return;
    api(`/agency/messages/${activeId}/read`, { method: 'PATCH' })
      .then(reloadConversations)
      .catch(() => {});
  }, [activeId, hasUnread, reloadConversations]);

  const send = async (e) => {
    e.preventDefault();
    if (!text.trim() || !activeId) return;
    setSending(true); setSendError('');
    try {
      await api('/agency/messages', { method: 'POST', body: { conversationId: activeId, text } });
      setText('');
      thread.reload();
      conversations.reload();
    } catch (err) {
      setSendError(err.message);
    } finally {
      setSending(false);
    }
  };

  return (
    <section className="bg-fog border border-mist/60 rounded-2xl overflow-hidden min-h-screen grid lg:grid-cols-5">
      <div className="lg:col-span-2 border-b lg:border-b-0 lg:border-r border-mist/60">
        <div className="p-5 border-b border-mist/50 flex items-center justify-between">
          <div>
            <h2 className="font-[var(--font-display)] text-xl font-semibold text-forest">Inbox</h2>
            <p className="text-xs text-bark/45 mt-1">{list.length} conversation{list.length === 1 ? '' : 's'} · {unread} unread</p>
          </div>
          <button onClick={() => onOpenDetail('compose-message')} className="w-9 h-9 rounded-full bg-earth text-cream flex items-center justify-center" aria-label="New message">
            <Icon name="plus" className="w-4 h-4" />
          </button>
        </div>
        <Notice loading={conversations.loading && !conversations.data} error={conversations.error} empty={!conversations.loading && !list.length} emptyText="No conversations yet. Use + to message a guest." />
        {list.map((conversation) => (
          <button key={conversation._id} onClick={() => setSelectedId(conversation._id)} className={`w-full text-left p-5 flex gap-3 border-b border-mist/40 transition-colors ${activeId === conversation._id ? 'bg-cream-dark/70' : 'hover:bg-cream-dark/40'}`}>
            <span className="w-11 h-11 rounded-full bg-forest text-cream flex items-center justify-center text-xs font-semibold flex-shrink-0">{getInitials(conversation.with?.name)}</span>
            <span className="min-w-0 flex-1">
              <span className="flex justify-between gap-2">
                <span className="font-semibold text-sm text-forest truncate">{conversation.with?.name || 'Unknown'}</span>
                <span className="text-xs text-bark/40">{fmtTime(conversation.lastMessageAt)}</span>
              </span>
              <span className="block text-xs text-bark/50 truncate mt-1">{conversation.lastMessage}</span>
            </span>
            {conversation.unreadCount > 0 && <span className="w-2 h-2 rounded-full bg-earth mt-2" />}
          </button>
        ))}
      </div>

      <div className="lg:col-span-3 flex flex-col">
        {selected ? (
          <>
            <div className="p-5 border-b border-mist/50 flex items-center gap-3">
              <span className="w-10 h-10 rounded-full bg-forest text-cream flex items-center justify-center text-xs font-semibold">{getInitials(selected.with?.name)}</span>
              <div>
                <p className="font-semibold text-forest">{selected.with?.name}</p>
                <p className="text-xs text-forest-light">{capital(selected.with?.role)}</p>
              </div>
            </div>
            <div className="flex-1 p-6 space-y-5 bg-cream/40">
              <Notice loading={thread.loading && !thread.data} error={thread.error} />
              {messages.map((message) => {
                const mine = String(message.sender) !== String(selected.with?._id);
                return (
                  <div key={message._id} className={mine ? 'max-w-md ml-auto bg-forest text-cream rounded-2xl rounded-tr-sm p-4 text-sm' : 'max-w-md bg-cream-dark rounded-2xl rounded-tl-sm p-4 text-sm text-bark/70'}>
                    {message.text}
                    <p className={`text-xs mt-2 ${mine ? 'text-cream/40' : 'text-bark/35'}`}>{fmtTime(message.createdAt)}</p>
                  </div>
                );
              })}
            </div>
            <form onSubmit={send} className="p-4 border-t border-mist/50">
              {sendError && <p className="text-xs text-red-700 mb-2">{sendError}</p>}
              <div className="flex gap-3">
                <input value={text} onChange={(e) => setText(e.target.value)} maxLength={1000} placeholder="Write a message…" className="flex-1 bg-cream-dark rounded-full px-5 py-3 text-sm text-bark outline-none" />
                <button type="submit" disabled={sending || !text.trim()} className="w-11 h-11 rounded-full bg-earth text-cream flex items-center justify-center disabled:opacity-50" aria-label="Send message">
                  <Icon name="arrow" />
                </button>
              </div>
            </form>
          </>
        ) : (
          <p className="p-8 text-sm text-bark/45">Select a conversation to read it.</p>
        )}
      </div>
    </section>
  );
}

function AnalyticsPage() {
  const [filter, setFilter] = useState('Revenue');
  const revenue = useApi('/agency/analytics/revenue?months=12');
  const customers = useApi('/agency/analytics/customers');
  const trends = useApi('/agency/analytics/booking-trends?months=6');
  const monthly = revenue.data?.monthly || [];
  const c = customers.data;
  const t = trends.data;

  const stats = [
    ['Avg. booking', revenue.data ? money(revenue.data.averageBooking) : '…', trend(revenue.data?.growthPercent)],
    ['Repeat guests', c ? `${c.repeatRate}%` : '…', c ? `${c.newThisMonth} new` : null],
    ['Cancellation rate', t ? `${t.cancellationRate}%` : '…', t ? `${t.totalBookings} bookings` : null],
    ['Total guests', c ? c.totalCustomers : '…', c ? `${c.repeatCustomers} returning` : null],
  ];

  return (
    <div className="space-y-6">
      <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {stats.map(([label, value, note]) => (
          <div key={label} className="bg-fog border border-mist/60 rounded-2xl p-5">
            <p className="text-xs text-bark/45">{label}</p>
            <p className="font-[var(--font-display)] text-2xl font-semibold text-forest mt-2">{value}</p>
            {note && <p className="text-xs text-forest-light font-semibold mt-2">{note}</p>}
          </div>
        ))}
      </div>
      <section className="bg-fog border border-mist/60 rounded-2xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
          <div>
            <h2 className="font-[var(--font-display)] text-xl font-semibold text-forest">Revenue & bookings</h2>
            <p className="text-xs text-bark/45 mt-1">Paid bookings over the last 12 months</p>
          </div>
          <div className="flex bg-cream-dark rounded-full p-1">
            {['Revenue', 'Bookings'].map((item) => (
              <button key={item} onClick={() => setFilter(item)} className={`px-4 py-2 rounded-full text-xs font-semibold ${filter === item ? 'bg-forest text-cream' : 'text-bark/50'}`}>{item}</button>
            ))}
          </div>
        </div>
        <Notice loading={revenue.loading && !revenue.data} error={revenue.error} />
        {monthly.length > 0 && (
          <>
            <BarChart bars={monthly.map((m) => (filter === 'Revenue' ? m.revenue : m.bookings))} labels={monthly.map((m) => m.label)} heightClass="h-72" />
            <div className="flex justify-between text-xs text-bark/40 mt-3">
              <span>{monthly[0].label}</span><span>{monthly[Math.floor(monthly.length / 2)].label}</span><span>{monthly[monthly.length - 1].label}</span>
            </div>
          </>
        )}
      </section>

      <div className="grid lg:grid-cols-2 gap-6">
        <section className="bg-fog border border-mist/60 rounded-2xl overflow-hidden">
          <div className="p-5 border-b border-mist/50"><h2 className="font-[var(--font-display)] text-xl font-semibold text-forest">Top experiences</h2></div>
          <Notice loading={trends.loading && !t} error={trends.error} empty={t && !t.topPackages.length} emptyText="No bookings in the last 6 months." />
          {(t?.topPackages || []).map((p) => (
            <div key={String(p.packageId)} className="px-6 py-4 border-b border-mist/40 last:border-0 flex justify-between gap-4 text-sm">
              <span className="font-semibold text-forest">{p.title || 'Removed experience'}</span>
              <span className="text-bark/50">{p.bookings} booking{p.bookings === 1 ? '' : 's'} · {money(p.revenue)}</span>
            </div>
          ))}
        </section>
        <section className="bg-fog border border-mist/60 rounded-2xl overflow-hidden">
          <div className="p-5 border-b border-mist/50"><h2 className="font-[var(--font-display)] text-xl font-semibold text-forest">Best guests</h2></div>
          <Notice loading={customers.loading && !c} error={customers.error} empty={c && !c.topCustomers.length} emptyText="No guests yet." />
          {(c?.topCustomers || []).map((g) => (
            <div key={String(g.userId)} className="px-6 py-4 border-b border-mist/40 last:border-0 flex justify-between gap-4 text-sm">
              <span><span className="block font-semibold text-forest">{g.name}</span><span className="block text-xs text-bark/45">{g.email}</span></span>
              <span className="text-bark/50 text-right">{g.bookings} booking{g.bookings === 1 ? '' : 's'}<br />{money(g.spent)}</span>
            </div>
          ))}
        </section>
      </div>
    </div>
  );
}

function ExperiencesPage({ onOpenDetail }) {
  const [filter, setFilter] = useState('All');
  const [page, setPage] = useState(1);
  const status = EXPERIENCE_FILTERS[filter];
  const { data, loading, error } = useApi(`/agency/experiences?page=${page}${status ? `&status=${status}` : ''}`);
  const items = data?.items || [];

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <FilterTabs items={Object.keys(EXPERIENCE_FILTERS)} active={filter} onChange={(f) => { setFilter(f); setPage(1); }} inactiveClass="bg-fog border border-mist/60 text-bark/50" />
        <button onClick={() => onOpenDetail('create-experience')} className="flex items-center gap-2 px-5 py-2.5 bg-earth text-cream rounded-full text-sm font-semibold">
          <Icon name="plus" className="w-4 h-4" /> Add new
        </button>
      </div>
      <Notice loading={loading && !data} error={error} empty={!loading && !items.length} emptyText="No experiences yet. Use Add new to create your first one." />
      <div className="grid sm:grid-cols-2 gap-5">
        {items.map((card, index) => (
          <article key={card._id} className="bg-fog border border-mist/60 rounded-2xl p-6 hover:border-forest/40 hover:shadow-md transition-all">
            <div className="flex justify-between items-start mb-8">
              <span className={`w-12 h-12 rounded-xl flex items-center justify-center ${index % 2 === 0 ? 'bg-forest text-cream' : 'bg-earth/10 text-earth'}`}><Icon name={EXPERIENCE_ICONS[index % EXPERIENCE_ICONS.length]} /></span>
              <StatusPill status={card.hiddenByAdmin ? 'Hidden by admin' : capital(card.status)} />
            </div>
            <h2 className="font-[var(--font-display)] text-xl font-semibold text-forest">{card.title}</h2>
            <p className="text-sm text-bark/50 mt-2">{card.durationDays} day{card.durationDays === 1 ? '' : 's'} · From {money(card.price)} · {capital(card.division)}</p>
            <p className="text-xs text-bark/40 mt-1">{card.activeBookings} active booking{card.activeBookings === 1 ? '' : 's'}</p>
            <button onClick={() => onOpenDetail(`experience:${card._id}`)} className="mt-6 text-earth text-sm font-semibold flex items-center gap-2">
              Open details <Icon name="arrow" className="w-4 h-4" />
            </button>
          </article>
        ))}
      </div>
      <Pager page={page} totalPages={data?.totalPages} onChange={setPage} />
    </div>
  );
}


function ListPage({ rows, loading, error, emptyText, filters, activeFilter, onFilter, page, totalPages, onPage, onOpenRow, onOpenDetail }) {
  return (
    <section className="bg-fog border border-mist/60 rounded-2xl overflow-hidden">
      <div className="p-5 border-b border-mist/50 flex flex-wrap items-center justify-between gap-4">
        {filters ? (
          <FilterTabs items={filters} active={activeFilter} onChange={onFilter} inactiveClass="bg-cream-dark text-bark/50" />
        ) : <span />}
        <button onClick={() => onOpenDetail('global-search')} className="flex items-center gap-2 px-4 py-2 rounded-full border border-mist/70 text-sm text-bark/60">
          <Icon name="search" className="w-4 h-4" /> Search
        </button>
      </div>
      <Notice loading={loading && !rows.length} error={error} empty={!loading && !rows.length} emptyText={emptyText} />
      <div className="overflow-x-auto">
        <div className="min-w-3xl">
          {rows.map((row) => (
            <button key={row.id} onClick={() => onOpenRow(row.id)} className="w-full text-left grid grid-cols-12 gap-4 items-center px-6 py-5 border-b border-mist/40 last:border-0 hover:bg-cream-dark/40 transition-colors">
              <span className="col-span-5">
                <span className="block font-semibold text-forest">{row.primary}</span>
                <span className="block text-xs text-bark/45 mt-1">{row.secondary}</span>
              </span>
              <span className="col-span-4 text-sm text-bark/55">{row.detail}</span>
              <span className="col-span-2"><StatusPill status={row.status} /></span>
              <span className="col-span-1 text-earth flex justify-end"><Icon name="arrow" className="w-4 h-4" /></span>
            </button>
          ))}
        </div>
      </div>
      <Pager page={page} totalPages={totalPages} onChange={onPage} />
    </section>
  );
}

function BookingsPage({ onOpenDetail }) {
  const [filter, setFilter] = useState('All');
  const [page, setPage] = useState(1);
  const status = BOOKING_FILTERS[filter];
  const { data, loading, error } = useApi(`/agency/bookings?page=${page}${status ? `&status=${status}` : ''}`);

  const rows = (data?.items || []).map((b) => ({
    id: b._id,
    primary: `${bookingCode(b._id)} · ${b.user?.name || 'Traveller'}`,
    secondary: b.package?.title || 'Experience',
    detail: `${b.people} guest${b.people === 1 ? '' : 's'} · ${fmtDate(b.travelDate)}`,
    status: capital(b.status),
  }));

  return (
    <ListPage
      rows={rows} loading={loading} error={error} emptyText="No bookings found."
      filters={Object.keys(BOOKING_FILTERS)} activeFilter={filter} onFilter={(f) => { setFilter(f); setPage(1); }}
      page={page} totalPages={data?.totalPages} onPage={setPage}
      onOpenRow={(id) => onOpenDetail(`booking:${id}`)} onOpenDetail={onOpenDetail}
    />
  );
}

function CustomersPage({ onOpenDetail }) {
  const [page, setPage] = useState(1);
  const { data, loading, error } = useApi(`/agency/customers?page=${page}`);

  const rows = (data?.items || []).map((c) => ({
    id: c.id,
    primary: c.name,
    secondary: c.email,
    detail: `${c.bookings} booking${c.bookings === 1 ? '' : 's'} · ${money(c.totalSpent)} spent`,
    status: c.status,
  }));

  return (
    <ListPage
      rows={rows} loading={loading} error={error} emptyText="No guests have booked with you yet."
      page={page} totalPages={data?.totalPages} onPage={setPage}
      onOpenRow={(id) => onOpenDetail(`customer:${id}`)} onOpenDetail={onOpenDetail}
    />
  );
}

function WorkspacePage({ page, onOpenDetail }) {
  switch (page) {
    case 'Payments': return <PaymentsPage onOpenDetail={onOpenDetail} />;
    case 'Messages': return <MessagesPage onOpenDetail={onOpenDetail} />;
    case 'Analytics': return <AnalyticsPage />;
    case 'Experiences': return <ExperiencesPage onOpenDetail={onOpenDetail} />;
    case 'Customers': return <CustomersPage onOpenDetail={onOpenDetail} />;
    default: return <BookingsPage onOpenDetail={onOpenDetail} />;
  }
}

/* ------------------------------ Detail pages ------------------------------ */

function CashoutDetail({ onBack, onNavigate }) {
  const summary = useApi('/agency/payouts/summary');
  const methods = useApi('/agency/payout-accounts');
  const history = useApi('/agency/payouts?limit=5');
  const [amount, setAmount] = useState('');
  const [methodId, setMethodId] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const s = summary.data;
  const list = methods.data || [];
  const chosen = methodId || list.find((m) => m.isDefault)?._id || list[0]?._id || '';
  const value = Number(amount) || 0;
  const receive = s ? Math.max(value - s.fee, 0) : 0;

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setError('');
    try {
      await api('/agency/payouts', { method: 'POST', body: { amount: value, methodId: chosen } });
      onNavigate('success:cashout');
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <div className="max-w-4xl">
      <BackButton onClick={onBack} label="Back to payments" />
      <div className="grid lg:grid-cols-5 gap-6">
        <form onSubmit={submit} className="lg:col-span-3 bg-fog border border-mist/60 rounded-2xl overflow-hidden">
          <div className="p-6 border-b border-mist/50">
            <p className="text-earth text-xs font-semibold uppercase tracking-widest mb-2">Cash out funds</p>
            <h2 className="font-[var(--font-display)] text-2xl font-semibold text-forest">Transfer to your account</h2>
          </div>
          <div className="p-6 space-y-6">
            <div>
              <p className="text-xs font-semibold text-bark/50 mb-2">Amount</p>
              <div className="rounded-xl border border-forest bg-cream px-5 py-4 flex items-center justify-between gap-3">
                <input type="number" min="1" step="1" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0" className="w-full bg-transparent outline-none font-[var(--font-display)] text-2xl font-semibold text-forest" />
                <span className="text-xs text-bark/40">BDT</span>
              </div>
              <p className="text-xs text-bark/40 mt-2">
                {s ? `${money(s.available)} available` : summary.error || 'Loading…'}
                {s && s.available > 0 && <button type="button" onClick={() => setAmount(String(s.available))} className="ml-3 text-earth font-semibold">Use all</button>}
              </p>
            </div>
            <div>
              <p className="text-xs font-semibold text-bark/50 mb-2">Destination</p>
              <Notice loading={methods.loading && !methods.data} error={methods.error} />
              {!methods.loading && !list.length && (
                <button type="button" onClick={() => onNavigate('add-payment-method')} className="w-full rounded-xl border border-dashed border-mist p-4 text-sm font-semibold text-earth">Add a payment method first</button>
              )}
              <div className="space-y-2">
                {list.map((m) => (
                  <button type="button" key={m._id} onClick={() => setMethodId(m._id)} className={`w-full rounded-xl border p-4 flex items-center gap-4 text-left ${chosen === m._id ? 'border-forest' : 'border-mist/60 hover:border-forest'}`}>
                    <span className="w-10 h-10 rounded-full bg-forest text-cream flex items-center justify-center"><Icon name="briefcase" className="w-4 h-4" /></span>
                    <span className="flex-1">
                      <span className="block font-semibold text-forest">{m.label}</span>
                      <span className="block text-xs text-bark/45 mt-1">{capital(m.kind)} ···· {m.last4}</span>
                    </span>
                    {chosen === m._id && <Icon name="check" className="w-4 h-4 text-earth" />}
                  </button>
                ))}
              </div>
            </div>
            <div className="bg-cream-dark rounded-xl p-4 space-y-2 text-sm">
              <div className="flex justify-between"><span className="text-bark/50">Transfer fee</span><span className="font-semibold text-forest">{s ? money(s.fee) : '…'}</span></div>
              <div className="flex justify-between"><span className="text-bark/50">You receive</span><span className="font-semibold text-forest">{money(receive)}</span></div>
            </div>
            {error && <p className="text-sm text-red-700">{error}</p>}
            <button type="submit" disabled={busy || !chosen || value <= 0} className="w-full py-3.5 rounded-full bg-earth text-cream font-semibold disabled:opacity-50">{busy ? 'Sending…' : 'Confirm cash-out'}</button>
            {s && <p className="text-xs text-bark/40">Minimum cash-out {money(s.minAmount)}.</p>}
          </div>
        </form>
        <aside className="lg:col-span-2 space-y-4 h-fit">
          <div className="bg-forest text-cream rounded-2xl p-6">
            <Icon name="shield" className="w-8 h-8 text-earth-light mb-5" />
            <h2 className="font-[var(--font-display)] text-xl">Your balance</h2>
            <div className="space-y-4 mt-6 text-sm">
              <div className="flex justify-between border-b border-cream/10 pb-4"><span className="text-cream/50">Available</span><span>{s ? money(s.available) : '…'}</span></div>
              <div className="flex justify-between border-b border-cream/10 pb-4"><span className="text-cream/50">Waiting for approval</span><span>{s ? money(s.pending) : '…'}</span></div>
              <div className="flex justify-between"><span className="text-cream/50">Paid out</span><span>{s ? money(s.paidOut) : '…'}</span></div>
            </div>
          </div>
          <div className="bg-fog border border-mist/60 rounded-2xl overflow-hidden">
            <div className="p-5 border-b border-mist/50"><h2 className="font-[var(--font-display)] text-lg font-semibold text-forest">Recent cash-outs</h2></div>
            <Notice loading={history.loading && !history.data} error={history.error} empty={!history.loading && !(history.data?.items || []).length} emptyText="No cash-outs yet." />
            {(history.data?.items || []).map((p) => (
              <div key={p._id} className="px-5 py-4 border-b border-mist/40 last:border-0 flex justify-between gap-3 text-sm">
                <span><span className="block font-semibold text-forest">{money(p.amount)}</span><span className="block text-xs text-bark/45">{p.reference} · {fmtDate(p.createdAt)}</span></span>
                <StatusPill status={capital(p.status)} />
              </div>
            ))}
          </div>
        </aside>
      </div>
    </div>
  );
}


function PaymentHistory({ onBack, onNavigate }) {
  const [filter, setFilter] = useState('All');
  const [page, setPage] = useState(1);
  const status = PAYMENT_FILTERS[filter];
  const { data, loading, error } = useApi(`/agency/payments?page=${page}${status ? `&status=${status}` : ''}`);
  const items = data?.items || [];

  return (
    <div className="max-w-5xl">
      <BackButton onClick={onBack} label="Back to payments" />
      <section className="bg-fog border border-mist/60 rounded-2xl overflow-hidden">
        <div className="p-6 border-b border-mist/50 space-y-4">
          <div>
            <p className="text-earth text-xs font-semibold uppercase tracking-widest mb-2">Payments</p>
            <h2 className="font-[var(--font-display)] text-2xl font-semibold text-forest">Transactions</h2>
          </div>
          <FilterTabs items={Object.keys(PAYMENT_FILTERS)} active={filter} onChange={(f) => { setFilter(f); setPage(1); }} inactiveClass="bg-cream-dark text-bark/50" />
        </div>
        <Notice loading={loading && !data} error={error} empty={!loading && !items.length} emptyText="No payments found." />
        {items.map((payment) => <PaymentRow key={payment._id} payment={payment} onClick={() => onNavigate(`payment:${payment._id}`)} />)}
        <Pager page={page} totalPages={data?.totalPages} onChange={setPage} />
      </section>
    </div>
  );
}

function PaymentMethods({ onBack, onNavigate }) {
  const { data, loading, error, reload } = useApi('/agency/payout-accounts');
  const [actionError, setActionError] = useState('');
  const list = data || [];

  const run = async (path, options, confirmText) => {
    if (confirmText && !window.confirm(confirmText)) return;
    setActionError('');
    try { await api(path, options); reload(); } catch (err) { setActionError(err.message); }
  };

  return (
    <div className="max-w-5xl">
      <BackButton onClick={onBack} label="Back to payments" />
      <section className="bg-fog border border-mist/60 rounded-2xl overflow-hidden">
        <div className="p-6 border-b border-mist/50 flex items-center justify-between gap-4">
          <div>
            <p className="text-earth text-xs font-semibold uppercase tracking-widest mb-2">Payments</p>
            <h2 className="font-[var(--font-display)] text-2xl font-semibold text-forest">Payment methods</h2>
          </div>
          <button onClick={() => onNavigate('add-payment-method')} className="px-5 py-2.5 rounded-full bg-earth text-cream text-sm font-semibold">Add method</button>
        </div>
        <Notice loading={loading && !data} error={error} empty={!loading && !list.length} emptyText="No payment methods yet." />
        {actionError && <p className="px-6 pt-4 text-sm text-red-700">{actionError}</p>}
        <div className="p-6 grid md:grid-cols-2 gap-4">
          {list.map((m) => (
            <div key={m._id} className="p-5 rounded-xl border border-mist/60 text-left">
              <span className="w-10 h-10 rounded-lg bg-forest text-cream flex items-center justify-center mb-5"><Icon name="briefcase" className="w-4 h-4" /></span>
              <span className="block font-semibold text-forest">{m.label} ···· {m.last4}</span>
              <span className="block text-xs text-bark/45 mt-1">
                {m.kind === 'card' && m.expMonth ? `Expires ${String(m.expMonth).padStart(2, '0')}/${String(m.expYear).slice(-2)}` : 'Bank account'}{m.isDefault ? ' · Primary' : ''}
              </span>
              <div className="flex gap-4 mt-4 text-xs font-semibold">
                {!m.isDefault && <button onClick={() => run(`/agency/payout-accounts/${m._id}/default`, { method: 'PATCH' })} className="text-earth">Make primary</button>}
                <button onClick={() => run(`/agency/payout-accounts/${m._id}`, { method: 'DELETE' }, 'Remove this payment method?')} className="text-bark/50 hover:text-earth">Remove</button>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

function PaymentDetail({ id, onBack, onNavigate }) {
  const { data: p, loading, error } = useApi(`/agency/payments/${id}`);

  return (
    <div className="max-w-5xl">
      <BackButton onClick={onBack} label="Back to payments" />
      <section className="bg-fog border border-mist/60 rounded-2xl overflow-hidden">
        <div className="p-6 border-b border-mist/50">
          <p className="text-earth text-xs font-semibold uppercase tracking-widest mb-2">Payments</p>
          <h2 className="font-[var(--font-display)] text-2xl font-semibold text-forest">Payment details</h2>
        </div>
        <Notice loading={loading} error={error} />
        {p && (
          <div className="p-6 max-w-xl space-y-4">
            {[
              ['Reference', p.transactionId],
              ['Status', capital(p.status)],
              ['Amount', money(p.amount)],
              ['Guest', p.user?.name || '—'],
              ['Experience', p.booking?.package?.title || '—'],
              ['Payment method', p.method ? capital(p.method) : '—'],
              ['Processed', `${fmtDate(p.createdAt)} · ${fmtTime(p.createdAt)}`],
            ].map(([label, value]) => (
              <div key={label} className="flex justify-between gap-6 py-3 border-b border-mist/40 text-sm">
                <span className="text-bark/45">{label}</span><span className="font-semibold text-forest text-right">{value}</span>
              </div>
            ))}
            {p.booking?._id && (
              <button onClick={() => onNavigate(`booking:${p.booking._id}`)} className="mt-4 px-5 py-3 rounded-full border border-mist text-sm font-semibold text-forest">View booking</button>
            )}
          </div>
        )}
      </section>
    </div>
  );
}

function SearchDetail({ onBack, onNavigate }) {
  const [filter, setFilter] = useState('All results');
  const [text, setText] = useState('');
  const [query, setQuery] = useState('');
  const type = { Bookings: 'bookings', People: 'guests', Experiences: 'trips' }[filter];

  // wait until the agency stops typing
  useEffect(() => {
    const timer = setTimeout(() => setQuery(text.trim()), 350);
    return () => clearTimeout(timer);
  }, [text]);

  const { data, loading, error } = useApi(query ? `/agency/search?q=${encodeURIComponent(query)}${type ? `&type=${type}` : ''}` : null);

  const results = data ? [
    ...data.trips.map((t) => ({ id: `trip-${t._id}`, name: t.title, meta: `Experience · ${capital(t.division)} · ${money(t.price)}`, icon: 'map', go: `experience:${t._id}` })),
    ...data.guests.map((g) => ({ id: `guest-${g._id}`, name: g.name, meta: g.email, icon: 'users', go: `customer:${g._id}` })),
    ...data.bookings.map((b) => ({ id: `booking-${b._id}`, name: `Booking ${bookingCode(b._id)}`, meta: `${b.user?.name || 'Traveller'} · ${b.package?.title || 'Experience'}`, icon: 'calendar', go: `booking:${b._id}` })),
  ] : [];

  return (
    <div>
      <BackButton onClick={onBack} label="Back to workspace" />
      <section className="bg-fog border border-mist/60 rounded-2xl overflow-hidden">
        <div className="p-6 border-b border-mist/50">
          <label className="max-w-2xl bg-cream-dark rounded-full px-5 py-3.5 flex items-center gap-3 text-bark/50">
            <Icon name="search" className="w-5 h-5" />
            <input autoFocus value={text} onChange={(e) => setText(e.target.value)} placeholder="Search bookings, customers, experiences…" className="flex-1 bg-transparent outline-none text-sm text-bark" />
          </label>
          <div className="mt-4">
            <FilterTabs items={['All results', 'Bookings', 'People', 'Experiences']} active={filter} onChange={setFilter} inactiveClass="border border-mist/60 text-bark/50" />
          </div>
        </div>
        <div className="p-6">
          {!query && <p className="text-sm text-bark/45">Type a name, email, booking or experience to search.</p>}
          <Notice loading={loading && !data} error={error} empty={query && !loading && !results.length} emptyText="No results found." />
          {query && results.map((item) => (
            <button key={item.id} disabled={!item.go} onClick={() => item.go && onNavigate(item.go)} className="w-full p-4 flex items-center gap-4 border-b border-mist/40 last:border-0 hover:bg-cream-dark/40 text-left disabled:cursor-default">
              <span className="w-10 h-10 rounded-xl bg-forest/10 text-forest flex items-center justify-center"><Icon name={item.icon} className="w-4 h-4" /></span>
              <span className="flex-1">
                <span className="block font-semibold text-forest">{item.name}</span>
                <span className="block text-xs text-bark/45 mt-1">{item.meta}</span>
              </span>
              {item.go && <Icon name="arrow" className="w-4 h-4 text-earth" />}
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}

function NotificationsDetail({ onBack, onGoTo, onChanged }) {
  const { data, loading, error, reload } = useApi('/agency/notifications?limit=20');
  const items = data?.items || [];

  const run = async (path, options) => {
    try { await api(path, options); } catch { /* the list below shows the real state after reload */ }
    reload();
    onChanged();
  };

  const open = async (item) => {
    if (!item.isRead) await run(`/agency/notifications/${item._id}/read`, { method: 'PATCH' });
    if (NOTIFICATION_PAGES[item.type]) onGoTo(NOTIFICATION_PAGES[item.type]);
  };

  return (
    <div className="max-w-4xl">
      <BackButton onClick={onBack} label="Back to workspace" />
      <section className="bg-fog border border-mist/60 rounded-2xl overflow-hidden">
        <div className="p-6 border-b border-mist/50 flex items-center justify-between">
          <div>
            <p className="text-earth text-xs font-semibold uppercase tracking-widest mb-2">Notification center</p>
            <h2 className="font-[var(--font-display)] text-2xl font-semibold text-forest">Updates requiring attention</h2>
          </div>
          <button disabled={!data?.unreadCount} onClick={() => run('/agency/notifications/read-all', { method: 'PATCH' })} className="text-earth text-xs font-semibold disabled:opacity-50">
            {data?.unreadCount ? 'Mark all as read' : 'All caught up'}
          </button>
        </div>
        <Notice loading={loading && !data} error={error} empty={!loading && !items.length} emptyText="No notifications yet." />
        {items.map((item) => (
          <div key={item._id} className="flex items-center border-b border-mist/40 last:border-0 hover:bg-cream-dark/40">
            <button onClick={() => open(item)} className="flex-1 min-w-0 p-6 flex gap-4 text-left">
              <span className={`w-11 h-11 flex-shrink-0 rounded-full flex items-center justify-center ${item.isRead ? 'bg-forest/10 text-forest' : 'bg-earth text-cream'}`}><Icon name={NOTIFICATION_ICONS[item.type] || 'bell'} className="w-4 h-4" /></span>
              <span className="flex-1 min-w-0">
                <span className="block font-semibold text-forest">{item.title}</span>
                {item.message && <span className="block text-sm text-bark/50 mt-1">{item.message}</span>}
              </span>
              <span className="text-xs text-bark/35">{fmtTime(item.createdAt)}</span>
            </button>
            <button onClick={() => run(`/agency/notifications/${item._id}`, { method: 'DELETE' })} className="px-5 text-xs text-bark/40 hover:text-earth" aria-label="Delete notification">Delete</button>
          </div>
        ))}
      </section>
    </div>
  );
}

function ComposeDetail({ recipientId, onBack, onGoTo }) {
  const guests = useApi('/agency/customers?limit=50');
  const [chosen, setChosen] = useState(recipientId || '');
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const items = guests.data?.items || [];

  const send = async (e) => {
    e.preventDefault();
    setSending(true); setError('');
    try {
      await api('/agency/messages', { method: 'POST', body: { recipientId: chosen, text } });
      onGoTo('Messages');
    } catch (err) {
      setError(err.message);
      setSending(false);
    }
  };

  return (
    <div className="max-w-3xl">
      <BackButton onClick={onBack} label="Back to workspace" />
      <form onSubmit={send} className="bg-fog border border-mist/60 rounded-2xl overflow-hidden">
        <div className="p-6 border-b border-mist/50">
          <p className="text-earth text-xs font-semibold uppercase tracking-widest mb-2">New conversation</p>
          <h2 className="font-[var(--font-display)] text-2xl font-semibold text-forest">Compose a message</h2>
          <p className="text-sm text-bark/50 mt-2">Write to a guest who has booked with you.</p>
        </div>
        <div className="p-6 space-y-5">
          <label className="block">
            <span className="block text-xs font-semibold text-bark/50 mb-2">Recipient</span>
            <select value={chosen} onChange={(e) => setChosen(e.target.value)} required className="w-full rounded-xl border border-mist/60 bg-cream px-4 py-3.5 text-sm text-bark">
              <option value="">{guests.loading ? 'Loading guests…' : 'Select a guest'}</option>
              {items.map((g) => <option key={g.id} value={g.id}>{g.name} · {g.email}</option>)}
            </select>
          </label>
          <label className="block">
            <span className="block text-xs font-semibold text-bark/50 mb-2">Message</span>
            <textarea value={text} onChange={(e) => setText(e.target.value)} required maxLength={1000} rows={6} placeholder="Write your message" className="w-full rounded-xl border border-mist/60 bg-cream px-4 py-3.5 text-sm text-bark" />
          </label>
          {(error || guests.error) && <p className="text-sm text-red-700">{error || guests.error}</p>}
          <button type="submit" disabled={sending || !chosen || !text.trim()} className="w-full py-3.5 rounded-full bg-earth text-cream font-semibold disabled:opacity-50">{sending ? 'Sending…' : 'Send message'}</button>
        </div>
      </form>
    </div>
  );
}

function Field({ label, children }) {
  return (
    <label className="block">
      <span className="block text-xs font-semibold text-bark/50 mb-2">{label}</span>
      {children}
    </label>
  );
}

const INPUT = 'w-full rounded-xl border border-mist/60 bg-cream px-4 py-3.5 text-sm text-bark outline-none focus:border-forest';

function SideSteps({ icon }) {
  return (
    <aside className="bg-forest text-cream rounded-2xl p-6 h-fit">
      <Icon name={icon} className="w-8 h-8 text-earth-light mb-5" />
      <h2 className="font-[var(--font-display)] text-xl">What happens next</h2>
      <div className="space-y-5 mt-6">
        {['Review your information', 'Confirm details', 'Receive an update in your dashboard'].map((item, index) => (
          <div key={item} className="flex gap-3">
            <span className="w-6 h-6 rounded-full bg-cream/10 flex items-center justify-center text-xs">{index + 1}</span>
            <span className="text-sm text-cream/65">{item}</span>
          </div>
        ))}
      </div>
    </aside>
  );
}

function AddPaymentMethod({ onBack, onNavigate }) {
  const [form, setForm] = useState({ kind: 'bank', label: '', holder: '', number: '', expMonth: '', expYear: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));
  const card = form.kind === 'card';

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setError('');
    // only the last 4 digits ever leave this page: the full number is not sent or stored
    const last4 = form.number.replace(/\D/g, '').slice(-4);
    try {
      await api('/agency/payout-accounts', {
        method: 'POST',
        body: { kind: form.kind, label: form.label, holder: form.holder, last4, ...(card && { expMonth: form.expMonth, expYear: form.expYear }) },
      });
      onNavigate('success:add-payment-method');
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <div className="max-w-5xl">
      <BackButton onClick={onBack} label="Back to payment methods" />
      <div className="grid lg:grid-cols-3 gap-6">
        <form onSubmit={submit} className="lg:col-span-2 bg-fog border border-mist/60 rounded-2xl overflow-hidden">
          <div className="p-6 border-b border-mist/50">
            <p className="text-earth text-xs font-semibold uppercase tracking-widest mb-2">Secure payments</p>
            <h2 className="font-[var(--font-display)] text-2xl font-semibold text-forest">Add a payment method</h2>
            <p className="text-sm text-bark/50 mt-2">We keep only the name and the last 4 digits. The full number is never saved.</p>
          </div>
          <div className="p-6 grid sm:grid-cols-2 gap-5">
            <Field label="Type">
              <select value={form.kind} onChange={set('kind')} className={INPUT}>
                <option value="bank">Bank account</option>
                <option value="card">Card</option>
              </select>
            </Field>
            <Field label={card ? 'Card brand' : 'Bank name'}>
              <input required value={form.label} onChange={set('label')} placeholder={card ? 'e.g. Visa' : 'e.g. Bank of Dhaka'} className={INPUT} />
            </Field>
            <Field label={card ? 'Cardholder name' : 'Account holder'}>
              <input value={form.holder} onChange={set('holder')} placeholder="Name on the account" className={INPUT} />
            </Field>
            <Field label={card ? 'Card number' : 'Account number'}>
              <input required inputMode="numeric" value={form.number} onChange={set('number')} placeholder="Only the last 4 digits are saved" className={INPUT} />
            </Field>
            {card && (
              <>
                <Field label="Expiry month"><input required type="number" min="1" max="12" value={form.expMonth} onChange={set('expMonth')} placeholder="MM" className={INPUT} /></Field>
                <Field label="Expiry year"><input required type="number" value={form.expYear} onChange={set('expYear')} placeholder="YYYY" className={INPUT} /></Field>
              </>
            )}
            {error && <p className="sm:col-span-2 text-sm text-red-700">{error}</p>}
            <button type="submit" disabled={busy} className="sm:col-span-2 mt-2 py-3.5 rounded-full bg-earth text-cream font-semibold disabled:opacity-50">{busy ? 'Saving…' : 'Save payment method'}</button>
          </div>
        </form>
        <SideSteps icon="shield" />
      </div>
    </div>
  );
}

function SupportDetail({ onBack, onNavigate }) {
  const [form, setForm] = useState({ type: SUPPORT_TYPES[0], reference: '', priority: 'Standard', description: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const past = useApi('/agency/support?limit=5');
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setError('');
    try {
      await api('/agency/support', { method: 'POST', body: form });
      onNavigate('success:support');
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <div className="max-w-5xl">
      <BackButton onClick={onBack} label="Back to workspace" />
      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <form onSubmit={submit} className="bg-fog border border-mist/60 rounded-2xl overflow-hidden">
            <div className="p-6 border-b border-mist/50">
              <p className="text-earth text-xs font-semibold uppercase tracking-widest mb-2">Explore Bangladesh support</p>
              <h2 className="font-[var(--font-display)] text-2xl font-semibold text-forest">How can we help?</h2>
              <p className="text-sm text-bark/50 mt-2">Send a request to our operations team.</p>
            </div>
            <div className="p-6 grid sm:grid-cols-2 gap-5">
              <Field label="Request type">
                <select value={form.type} onChange={set('type')} className={INPUT}>{SUPPORT_TYPES.map((t) => <option key={t}>{t}</option>)}</select>
              </Field>
              <Field label="Related reference">
                <input value={form.reference} onChange={set('reference')} maxLength={40} placeholder="Optional booking or payment ID" className={INPUT} />
              </Field>
              <Field label="Priority">
                <select value={form.priority} onChange={set('priority')} className={INPUT}><option>Standard</option><option>Urgent</option></select>
              </Field>
              <div className="sm:col-span-2">
                <Field label="Description">
                  <textarea required rows={6} minLength={10} maxLength={2000} value={form.description} onChange={set('description')} placeholder="Tell us what happened" className={INPUT} />
                </Field>
              </div>
              {error && <p className="sm:col-span-2 text-sm text-red-700">{error}</p>}
              <button type="submit" disabled={busy} className="sm:col-span-2 mt-2 py-3.5 rounded-full bg-earth text-cream font-semibold disabled:opacity-50">{busy ? 'Sending…' : 'Submit support request'}</button>
            </div>
          </form>
          {(past.data?.items || []).length > 0 && (
            <section className="bg-fog border border-mist/60 rounded-2xl overflow-hidden">
              <div className="p-5 border-b border-mist/50"><h2 className="font-[var(--font-display)] text-lg font-semibold text-forest">Your recent requests</h2></div>
              {past.data.items.map((t) => (
                <div key={t._id} className="px-6 py-4 border-b border-mist/40 last:border-0 flex justify-between gap-4 text-sm">
                  <span><span className="block font-semibold text-forest">{t.reference} · {t.type}</span><span className="block text-xs text-bark/45 mt-1">{fmtDate(t.createdAt)}</span></span>
                  <StatusPill status={t.status} />
                </div>
              ))}
            </section>
          )}
        </div>
        <SideSteps icon="check" />
      </div>
    </div>
  );
}

// Create (no id) or edit (id) one experience
function ExperienceForm({ id, onBack, onNavigate }) {
  const loaded = useApi(id ? `/agency/experiences/${id}` : null);
  if (id && !loaded.data) {
    return (
      <div className="max-w-5xl">
        <BackButton onClick={onBack} label="Back to experiences" />
        <Notice loading={loaded.loading} error={loaded.error} />
      </div>
    );
  }
  return <ExperienceEditor key={loaded.data?.updatedAt || 'new'} experience={loaded.data} onBack={onBack} onNavigate={onNavigate} reload={loaded.reload} />;
}

const dateList = (dates = []) => dates.map((d) => String(d).slice(0, 10)).join(', ');

function ExperienceEditor({ experience: e, onBack, onNavigate, reload }) {
  const [form, setForm] = useState({
    title: e?.title || '', division: e?.division || DIVISIONS[2], durationDays: e?.durationDays ?? '', price: e?.price ?? '',
    maxPeople: e?.maxPeople ?? 20, category: e?.category || '', description: e?.description || '',
    images: (e?.images || []).join('\n'), availableDates: dateList(e?.availableDates),
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const set = (key) => (ev) => setForm((f) => ({ ...f, [key]: ev.target.value }));

  const payload = () => ({
    title: form.title, division: form.division, durationDays: form.durationDays, price: form.price, maxPeople: form.maxPeople,
    description: form.description, ...(form.category && { category: form.category }),
    images: form.images.split('\n').map((x) => x.trim()).filter(Boolean),
    availableDates: form.availableDates.split(',').map((x) => x.trim()).filter(Boolean),
  });

  const run = async (work, after) => {
    setBusy(true); setError(''); setNotice('');
    try { await work(); after(); } catch (err) { setError(err.message); } finally { setBusy(false); }
  };

  const create = (status) => run(
    () => api('/agency/experiences', { method: 'POST', body: { ...payload(), status } }),
    () => onNavigate('success:create-experience'),
  );
  const save = () => run(
    () => api(`/agency/experiences/${e._id}`, { method: 'PUT', body: payload() }),
    () => { setNotice('Saved.'); reload(); },
  );
  const setStatus = (status) => run(
    () => api(`/agency/experiences/${e._id}/status`, { method: 'PATCH', body: { status } }),
    () => { setNotice(`Experience is now ${status}.`); reload(); },
  );
  const remove = () => {
    if (!window.confirm('Delete this experience? This cannot be undone.')) return;
    run(() => api(`/agency/experiences/${e._id}`, { method: 'DELETE' }), onBack);
  };
  const submit = (ev) => { ev.preventDefault(); if (e) save(); else create('draft'); };

  return (
    <div className="max-w-5xl">
      <BackButton onClick={onBack} label="Back to experiences" />
      <div className="grid lg:grid-cols-3 gap-6">
        <form onSubmit={submit} className="lg:col-span-2 bg-fog border border-mist/60 rounded-2xl overflow-hidden">
          <div className="p-6 border-b border-mist/50 flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-earth text-xs font-semibold uppercase tracking-widest mb-2">Agency tools</p>
              <h2 className="font-[var(--font-display)] text-2xl font-semibold text-forest">{e ? 'Edit experience' : 'Create a new experience'}</h2>
              <p className="text-sm text-bark/50 mt-2">Itinerary, pricing, guest limit and availability.</p>
            </div>
            {e && <StatusPill status={e.hiddenByAdmin ? 'Hidden by admin' : capital(e.status)} />}
          </div>
          <div className="p-6 grid sm:grid-cols-2 gap-5">
            <div className="sm:col-span-2"><Field label="Experience name"><input required minLength={3} maxLength={120} value={form.title} onChange={set('title')} placeholder="e.g. Kaptai Lake Wellness Weekend" className={INPUT} /></Field></div>
            <Field label="Division"><select value={form.division} onChange={set('division')} className={INPUT}>{DIVISIONS.map((d) => <option key={d} value={d}>{capital(d)}</option>)}</select></Field>
            <Field label="Category"><select value={form.category} onChange={set('category')} className={INPUT}><option value="">Select a category</option>{CATEGORIES.map((c) => <option key={c} value={c}>{capital(c)}</option>)}</select></Field>
            <Field label="Duration (days)"><input required type="number" min="1" max="60" value={form.durationDays} onChange={set('durationDays')} placeholder="Number of days" className={INPUT} /></Field>
            <Field label="Base price (BDT per traveler)"><input required type="number" min="0" value={form.price} onChange={set('price')} placeholder="Price per traveler" className={INPUT} /></Field>
            <Field label="Guest limit"><input required type="number" min="1" max="500" value={form.maxPeople} onChange={set('maxPeople')} className={INPUT} /></Field>
            <Field label="Available dates (YYYY-MM-DD, comma separated)"><input value={form.availableDates} onChange={set('availableDates')} placeholder="2026-12-05, 2026-12-19" className={INPUT} /></Field>
            <div className="sm:col-span-2"><Field label="Description"><textarea rows={5} maxLength={5000} value={form.description} onChange={set('description')} placeholder="What guests will do and see" className={INPUT} /></Field></div>
            <div className="sm:col-span-2"><Field label="Image links (one per line, up to 10)"><textarea rows={3} value={form.images} onChange={set('images')} placeholder="https://..." className={INPUT} /></Field></div>
            {error && <p className="sm:col-span-2 text-sm text-red-700">{error}</p>}
            {notice && <p className="sm:col-span-2 text-sm text-forest font-semibold">{notice}</p>}
            {e ? (
              <button type="submit" disabled={busy} className="sm:col-span-2 mt-2 py-3.5 rounded-full bg-earth text-cream font-semibold disabled:opacity-50">{busy ? 'Saving…' : 'Save changes'}</button>
            ) : (
              <>
                <button type="submit" disabled={busy} className="mt-2 py-3.5 rounded-full border border-mist text-forest font-semibold disabled:opacity-50">Save as draft</button>
                <button type="button" disabled={busy} onClick={() => form.title && create('published')} className="mt-2 py-3.5 rounded-full bg-earth text-cream font-semibold disabled:opacity-50">Publish now</button>
              </>
            )}
          </div>
        </form>
        {e ? (
          <aside className="space-y-4 h-fit">
            <div className="bg-forest text-cream rounded-2xl p-6">
              <h2 className="font-[var(--font-display)] text-xl">Quick actions</h2>
              <div className="space-y-2 mt-5">
                {e.status !== 'published' && <button disabled={busy} onClick={() => setStatus('published')} className="w-full py-3 rounded-xl bg-earth text-sm font-semibold disabled:opacity-50">Publish</button>}
                {e.status === 'published' && <button disabled={busy} onClick={() => setStatus('paused')} className="w-full py-3 rounded-xl bg-cream/10 text-sm font-semibold hover:bg-cream/15 disabled:opacity-50">Pause</button>}
                {e.status === 'published' && <button disabled={busy} onClick={() => setStatus('draft')} className="w-full py-3 rounded-xl bg-cream/10 text-sm font-semibold hover:bg-cream/15 disabled:opacity-50">Move back to draft</button>}
                <button disabled={busy} onClick={remove} className="w-full py-3 rounded-xl bg-cream/10 text-sm font-semibold hover:bg-cream/15 disabled:opacity-50">Delete</button>
              </div>
              <p className="text-xs text-cream/50 mt-4">{e.activeBookings} active booking{e.activeBookings === 1 ? '' : 's'}. An experience with active bookings can be paused but not deleted.</p>
              {e.hiddenByAdmin && <p className="text-xs text-earth-light mt-3">An admin hid this experience. It stays hidden until the admin restores it.</p>}
            </div>
            <div className="bg-fog border border-mist/60 rounded-2xl p-6">
              <p className="text-xs text-bark/45">Need assistance?</p>
              <p className="font-semibold text-forest mt-1">Contact platform support</p>
              <button onClick={() => onNavigate('support')} className="text-earth text-sm font-semibold mt-4">Open support</button>
            </div>
          </aside>
        ) : <SideSteps icon="check" />}
      </div>
    </div>
  );
}


function SuccessDetail({ detail, onBack }) {
  const [title, copy] = SUCCESS_MESSAGES[detail.split(':')[1]] ?? ['Action completed', 'Your changes have been saved successfully.'];

  return (
    <section className="max-w-2xl mx-auto bg-fog border border-mist/60 rounded-2xl p-8 md:p-12 text-center">
      <span className="w-16 h-16 rounded-full bg-forest text-cream flex items-center justify-center mx-auto mb-6"><Icon name="check" className="w-7 h-7" /></span>
      <p className="text-earth text-xs font-semibold uppercase tracking-widest mb-3">Complete</p>
      <h2 className="font-[var(--font-display)] text-3xl font-semibold text-forest">{title}</h2>
      <p className="text-bark/50 mt-3 leading-relaxed">{copy}</p>
      <button onClick={onBack} className="mt-8 px-6 py-3 rounded-full bg-earth text-cream text-sm font-semibold">Return to workspace</button>
    </section>
  );
}


const NEXT_ACTION = { pending: ['confirmed', 'Confirm booking'], confirmed: ['completed', 'Mark as completed'] };

function BookingDetail({ id, onBack, onNavigate }) {
  const { data: b, loading, error, reload } = useApi(`/agency/bookings/${id}`);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState('');

  const change = async (path, body) => {
    setBusy(true); setActionError('');
    try {
      await api(`/agency/bookings/${id}/${path}`, { method: 'PATCH', body });
      reload();
    } catch (err) {
      setActionError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const cancel = () => { if (window.confirm('Cancel this booking?')) change('cancel'); };
  const next = b && NEXT_ACTION[b.status];
  const timeline = b ? [
    ['Booking created', true, fmtDate(b.createdAt)],
    ['Payment confirmed', b.paymentStatus === 'paid', capital(b.paymentStatus)],
    ['Booking accepted', ['confirmed', 'completed'].includes(b.status), capital(b.status)],
    ['Trip completed', b.status === 'completed', `Travel date ${fmtDate(b.travelDate)}`],
  ] : [];

  return (
    <div>
      <BackButton onClick={onBack} label="Back to list" />
      <Notice loading={loading && !b} error={error} />
      {b && (
        <div className="grid xl:grid-cols-3 gap-6">
          <section className="xl:col-span-2 bg-fog border border-mist/60 rounded-2xl overflow-hidden">
            <div className="p-6 border-b border-mist/50 flex flex-wrap justify-between gap-4">
              <div>
                <p className="text-earth text-xs font-semibold uppercase tracking-widest mb-2">Booking</p>
                <h2 className="font-[var(--font-display)] text-2xl font-semibold text-forest">{bookingCode(b._id)} · {b.user?.name || 'Traveller'}</h2>
              </div>
              <StatusPill status={capital(b.status)} />
            </div>
            <div className="p-6">
              <div className="grid sm:grid-cols-2 gap-4">
                {[
                  ['Experience', b.package?.title || '—'],
                  ['Travel date', fmtDate(b.travelDate)],
                  ['Guests', `${b.people} traveller${b.people === 1 ? '' : 's'}`],
                  ['Total', money(b.totalPrice)],
                  ['Payment', capital(b.paymentStatus)],
                  ['Guest email', b.user?.email || '—'],
                ].map(([label, value]) => (
                  <div key={label} className="bg-cream-dark/60 rounded-xl p-4">
                    <p className="text-xs text-bark/45">{label}</p>
                    <p className="font-semibold text-forest mt-1 break-words">{value}</p>
                  </div>
                ))}
              </div>
              <div className="mt-6">
                <h3 className="font-[var(--font-display)] text-lg font-semibold text-forest mb-4">Timeline</h3>
                {b.status === 'cancelled' && <p className="text-sm text-earth font-semibold mb-4">This booking was cancelled.</p>}
                {timeline.map(([item, done, note]) => (
                  <div key={item} className="flex gap-3 pb-5 last:pb-0">
                    <span className={`w-7 h-7 rounded-full flex items-center justify-center ${done ? 'bg-forest text-cream' : 'bg-cream-dark text-mist'}`}>
                      <Icon name={done ? 'check' : 'clock'} className="w-3 h-3" />
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-forest">{item}</p>
                      <p className="text-xs text-bark/40 mt-1">{note}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
          <aside className="space-y-4">
            <div className="bg-forest text-cream rounded-2xl p-6">
              <h2 className="font-[var(--font-display)] text-xl">Quick actions</h2>
              <div className="space-y-2 mt-5">
                {next && <button disabled={busy} onClick={() => change('status', { status: next[0] })} className="w-full py-3 rounded-xl bg-earth text-sm font-semibold disabled:opacity-50">{next[1]}</button>}
                {['pending', 'confirmed'].includes(b.status) && <button disabled={busy} onClick={cancel} className="w-full py-3 rounded-xl bg-cream/10 text-sm font-semibold hover:bg-cream/15 disabled:opacity-50">Cancel booking</button>}
                {b.user?._id && <button onClick={() => onNavigate(`compose-message:${b.user._id}`)} className="w-full py-3 rounded-xl bg-cream/10 text-sm font-semibold hover:bg-cream/15">Message guest</button>}
              </div>
              {actionError && <p className="text-xs text-red-200 mt-4">{actionError}</p>}
            </div>
            {b.user?._id && (
              <div className="bg-fog border border-mist/60 rounded-2xl p-6">
                <p className="text-xs text-bark/45">Guest</p>
                <p className="font-semibold text-forest mt-1">{b.user.name}</p>
                <button onClick={() => onNavigate(`customer:${b.user._id}`)} className="text-earth text-sm font-semibold mt-4">View guest profile</button>
              </div>
            )}
          </aside>
        </div>
      )}
    </div>
  );
}

function CustomerDetail({ id, onBack, onNavigate }) {
  const customer = useApi(`/agency/customers/${id}`);
  const trips = useApi(`/agency/customers/${id}/bookings?limit=20`);
  const c = customer.data;

  return (
    <div className="max-w-4xl">
      <BackButton onClick={onBack} label="Back to list" />
      <Notice loading={customer.loading && !c} error={customer.error} />
      {c && (
        <div className="space-y-6">
          <section className="bg-fog border border-mist/60 rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <span className="w-14 h-14 rounded-full bg-forest text-cream flex items-center justify-center font-semibold">{getInitials(c.name)}</span>
              <div>
                <h2 className="font-[var(--font-display)] text-2xl font-semibold text-forest">{c.name}</h2>
                <p className="text-sm text-bark/50">{c.email}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <StatusPill status={c.status} />
              <button onClick={() => onNavigate(`compose-message:${c.id}`)} className="px-5 py-2.5 rounded-full bg-earth text-cream text-sm font-semibold">Send message</button>
            </div>
          </section>
          <div className="grid sm:grid-cols-3 gap-4">
            {[['Bookings', c.bookings], ['Total spent', money(c.totalSpent)], ['Last booking', fmtDate(c.lastBookingAt)]].map(([label, value]) => (
              <div key={label} className="bg-fog border border-mist/60 rounded-2xl p-5">
                <p className="text-xs text-bark/45">{label}</p>
                <p className="font-[var(--font-display)] text-2xl font-semibold text-forest mt-2">{value}</p>
              </div>
            ))}
          </div>
          <section className="bg-fog border border-mist/60 rounded-2xl overflow-hidden">
            <div className="p-5 border-b border-mist/50"><h2 className="font-[var(--font-display)] text-xl font-semibold text-forest">Bookings</h2></div>
            <Notice loading={trips.loading && !trips.data} error={trips.error} />
            {(trips.data?.items || []).map((b) => (
              <button key={b._id} onClick={() => onNavigate(`booking:${b._id}`)} className="w-full text-left px-6 py-4 border-b border-mist/40 last:border-0 flex items-center gap-4 hover:bg-cream-dark/40">
                <span className="flex-1">
                  <span className="block font-semibold text-forest">{bookingCode(b._id)} · {b.package?.title || 'Experience'}</span>
                  <span className="block text-xs text-bark/45 mt-1">{fmtDate(b.travelDate)} · {money(b.totalPrice)}</span>
                </span>
                <StatusPill status={capital(b.status)} />
              </button>
            ))}
          </section>
        </div>
      )}
    </div>
  );
}

function DetailedPage({ detail, onBack, onNavigate, onGoTo, onNotificationsChanged }) {
  const [kind, arg] = detail.split(':');
  if (kind === 'booking') return <BookingDetail id={arg} onBack={onBack} onNavigate={onNavigate} />;
  if (kind === 'customer') return <CustomerDetail id={arg} onBack={onBack} onNavigate={onNavigate} />;
  if (kind === 'payment') return <PaymentDetail id={arg} onBack={onBack} onNavigate={onNavigate} />;
  if (kind === 'compose-message') return <ComposeDetail recipientId={arg} onBack={onBack} onGoTo={onGoTo} />;
  if (detail === 'cashout') return <CashoutDetail onBack={onBack} onNavigate={onNavigate} />;
  if (detail === 'transaction-history') return <PaymentHistory onBack={onBack} onNavigate={onNavigate} />;
  if (detail === 'payment-methods') return <PaymentMethods onBack={onBack} onNavigate={onNavigate} />;
  if (detail === 'global-search') return <SearchDetail onBack={onBack} onNavigate={onNavigate} />;
  if (detail === 'notifications') return <NotificationsDetail onBack={onBack} onGoTo={onGoTo} onChanged={onNotificationsChanged} />;
  if (detail === 'create-experience') return <ExperienceForm onBack={onBack} onNavigate={onNavigate} />;
  if (kind === 'experience') return <ExperienceForm id={arg} onBack={onBack} onNavigate={onNavigate} />;
  if (detail === 'add-payment-method') return <AddPaymentMethod onBack={onBack} onNavigate={onNavigate} />;
  if (detail === 'support') return <SupportDetail onBack={onBack} onNavigate={onNavigate} />;
  if (kind === 'success') return <SuccessDetail detail={detail} onBack={onBack} />;
  return null;
}

/* -------------------------------- Overview -------------------------------- */

const ACTIVITY_ICONS = { booking: 'calendar', review: 'heart' };

function Overview({ onOpenDetail, onGoTo }) {
  const summary = useApi('/agency/overview/summary');
  const revenue = useApi('/agency/overview/revenue-stats');
  const stats = useApi('/agency/overview/booking-stats');
  const activity = useApi('/agency/overview/recent-activity');

  const s = summary.data;
  const r = revenue.data;
  const metrics = s ? [
    { label: 'Monthly revenue', value: money(s.monthlyRevenue), note: r ? `vs. ${money(r.previous)} last month` : '', trend: trend(r?.growth), icon: 'chart' },
    { label: 'Active bookings', value: s.activeBookings, note: `${s.arrivingThisWeek} arriving this week`, trend: trend(s.bookingsGrowth), icon: 'calendar' },
    { label: 'Guest satisfaction', value: s.reviewCount ? s.rating : '—', note: s.reviewCount ? `From ${s.reviewCount} review${s.reviewCount === 1 ? '' : 's'}` : 'No reviews yet', trend: null, icon: 'heart' },
  ] : [];
  const months = stats.data?.months || [];
  const items = activity.data || [];

  return (
    <>
      <Notice loading={summary.loading && !s} error={summary.error} />
      <div className="grid md:grid-cols-3 gap-4 mb-8">
        {metrics.map((metric) => (
          <article key={metric.label} className="bg-fog border border-mist/60 rounded-2xl p-5 hover:shadow-md transition-shadow">
            <div className="flex items-start justify-between mb-6">
              <span className="w-10 h-10 rounded-xl bg-forest/10 text-forest flex items-center justify-center"><Icon name={metric.icon} /></span>
              {metric.trend && <span className="text-forest-light text-xs font-semibold bg-forest/10 px-2.5 py-1 rounded-full">{metric.trend}</span>}
            </div>
            <p className="text-bark/50 text-xs font-medium mb-1">{metric.label}</p>
            <p className="font-[var(--font-display)] text-forest text-3xl font-semibold">{metric.value}</p>
            <p className="text-bark/45 text-xs mt-2">{metric.note}</p>
          </article>
        ))}
      </div>

      <div className="grid xl:grid-cols-3 gap-6">
        <section className="xl:col-span-2 bg-fog border border-mist/60 rounded-2xl overflow-hidden">
          <div className="px-6 py-5 flex items-center justify-between border-b border-mist/50">
            <div>
              <h2 className="font-[var(--font-display)] text-xl font-semibold text-forest">Booking performance</h2>
              <p className="text-xs text-bark/45 mt-1">Bookings per month this year</p>
            </div>
            <button onClick={() => onGoTo('Analytics')} className="text-earth text-xs font-semibold flex items-center gap-1 hover:text-earth-dark">
              View details <Icon name="arrow" className="w-4 h-4" />
            </button>
          </div>
          <div className="p-6">
            <Notice loading={stats.loading && !stats.data} error={stats.error} />
            {months.length > 0 && (
              <>
                <BarChart bars={months.map((m) => m.bookings)} labels={months.map((m) => m.label)} heightClass="h-56" />
                <div className="flex justify-between text-xs text-bark/40 mt-3"><span>Jan</span><span>Apr</span><span>Jul</span><span>Oct</span><span>Dec</span></div>
              </>
            )}
          </div>
        </section>

        <section className="bg-fog border border-mist/60 rounded-2xl overflow-hidden">
          <div className="px-5 py-5 border-b border-mist/50">
            <h2 className="font-[var(--font-display)] text-xl font-semibold text-forest">Recent activity</h2>
            <p className="text-xs text-bark/45 mt-1">Latest updates for your account</p>
          </div>
          <Notice loading={activity.loading && !activity.data} error={activity.error} empty={!activity.loading && !items.length} emptyText="No activity yet." />
          <div className="divide-y divide-mist/40">
            {items.map((item) => {
              const clickable = item.type === 'booking';
              return (
                <button key={`${item.type}-${item.refId}`} disabled={!clickable} onClick={() => clickable && onOpenDetail(`booking:${item.refId}`)} className="w-full text-left p-5 flex gap-3 hover:bg-cream-dark/50 transition-colors disabled:cursor-default">
                  <span className="w-9 h-9 flex-shrink-0 rounded-full bg-earth/10 text-earth flex items-center justify-center"><Icon name={ACTIVITY_ICONS[item.type] || 'bell'} className="w-4 h-4" /></span>
                  <span className="min-w-0">
                    <span className="block text-sm font-semibold text-forest leading-snug">{item.title}</span>
                    <span className="block text-xs text-bark/45 mt-1">{item.meta}</span>
                    <span className="inline-block text-earth text-xs font-semibold mt-2">{capital(item.status)} · {fmtTime(item.createdAt)}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      </div>
    </>
  );
}

/* ---------------------------------- Page ---------------------------------- */

export default function Agency({ user, onExit, onLogout }) {
  const [activeNav, setActiveNav] = useState('Overview');
  const [bell, setBell] = useState(0);
  const unread = useApi(`/agency/notifications/unread-count?v=${bell}`);
  const unreadCount = unread.data?.count || 0;
  const firstName = (user?.name || 'there').split(' ')[0];
  const [detailView, setDetailView] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const goTo = (label) => {
    setActiveNav(label);
    setDetailView(null);
    setSidebarOpen(false);
  };

  const heading = detailView
    ? getDetailTitle(detailView)
    : activeNav === 'Overview' ? `${greeting()}, ${firstName}` : activeNav;

  const subheading = detailView
    ? 'Review the complete information and take the next action.'
    : activeNav === 'Overview' ? 'Here is how your experiences are doing this month.' : `Manage ${activeNav.toLowerCase()} from one focused workspace.`;

  return (
    // 4rem = height of the fixed site Navbar
    <div className="min-h-[calc(100vh-4rem)] bg-cream text-bark flex">
      {sidebarOpen && (
        <button className="fixed inset-x-0 top-16 bottom-0 z-[39] bg-forest/40 lg:hidden" onClick={() => setSidebarOpen(false)} aria-label="Close navigation" />
      )}

      <aside className={`fixed lg:sticky top-16 left-0 z-40 h-[calc(100vh-4rem)] w-72 bg-forest-dark text-cream flex flex-col transition-transform duration-300 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}>
        <div className="h-20 px-6 flex items-center border-b border-cream/10">
          <button onClick={onExit} className="flex items-center gap-3 text-left">
            <span className="w-10 h-10 rounded-full bg-earth flex items-center justify-center font-[var(--font-display)] font-semibold">R</span>
            <span>
              <span className="block font-[var(--font-display)] text-lg font-semibold">Explore Bangladesh</span>
              <span className="block text-cream/50 text-xs">Travel platform</span>
            </span>
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-4 py-6 space-y-1">
          {NAV.map((item) => (
            <button
              key={item.label}
              onClick={() => goTo(item.label)}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-colors ${activeNav === item.label ? 'bg-cream text-forest-dark' : 'text-cream/60 hover:bg-cream/5 hover:text-cream'}`}
            >
              <Icon name={item.icon} />
              {item.label}
            </button>
          ))}
        </nav>

        <div className="p-4 border-t border-cream/10">
          <div className="flex items-center gap-3 p-2">
            <span className="w-10 h-10 rounded-full bg-forest-light flex items-center justify-center text-sm font-semibold">{getInitials(user?.name)}</span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold truncate">{user?.name || 'Agency'}</span>
              <span className="block text-xs text-cream/40">Agency account</span>
            </span>
            <button onClick={onLogout || onExit} className="text-cream/40 hover:text-cream" aria-label="Log out"><Icon name="logout" /></button>
          </div>
        </div>
      </aside>

      <main className="min-w-0 flex-1">
        <header className="h-20 px-5 md:px-8 xl:px-12 flex items-center gap-4 bg-cream/95 backdrop-blur-sm border-b border-mist/60 sticky top-16 z-30">
          <button className="lg:hidden p-2 text-forest" onClick={() => setSidebarOpen(true)} aria-label="Open navigation"><Icon name="menu" /></button>
          <button onClick={() => setDetailView('global-search')} className="hidden sm:flex items-center gap-3 bg-cream-dark/70 rounded-full px-4 py-2.5 w-full max-w-sm text-mist text-left">
            <Icon name="search" className="w-4 h-4" />
            <span className="text-sm">Search trips, guests, or bookings</span>
          </button>
          <div className="ml-auto flex items-center gap-3">
            <button onClick={() => setDetailView('notifications')} className="relative w-10 h-10 rounded-full border border-mist/70 flex items-center justify-center text-forest hover:bg-cream-dark transition-colors" aria-label="Notifications">
              <Icon name="bell" />
              {unreadCount > 0 && <span className="absolute -top-1 -right-1 min-w-5 h-5 px-1 rounded-full bg-earth text-cream text-[10px] font-semibold flex items-center justify-center border-2 border-cream">{unreadCount > 9 ? '9+' : unreadCount}</span>}
            </button>
            <button onClick={() => setDetailView('create-experience')} className="hidden md:flex items-center gap-2 px-4 py-2.5 rounded-full bg-earth text-cream text-sm font-semibold hover:bg-earth-light transition-colors">
              <Icon name="plus" className="w-4 h-4" />
              Create experience
            </button>
          </div>
        </header>

        <div className="max-w-7xl mx-auto px-5 md:px-8 xl:px-12 py-8 md:py-12">
          <div className="flex items-end justify-between gap-5 mb-8">
            <div>
              <p className="text-earth text-xs font-semibold tracking-widest uppercase mb-2">Agency workspace</p>
              <h1 className="font-[var(--font-display)] text-forest text-3xl md:text-5xl font-light">{heading}</h1>
              <p className="text-bark/60 mt-2">{subheading}</p>
            </div>
            <div className="hidden xl:flex items-center gap-2 text-xs text-bark/50 border border-mist/70 rounded-full px-4 py-2">
              <span className="w-2 h-2 rounded-full bg-forest-light" />
              Live data · Updated now
            </div>
          </div>

          {detailView ? (
            <DetailedPage detail={detailView} onBack={() => setDetailView(null)} onNavigate={setDetailView} onGoTo={goTo} onNotificationsChanged={() => setBell((n) => n + 1)} />
          ) : activeNav === 'Overview' ? (
            <Overview onOpenDetail={setDetailView} onGoTo={goTo} />
          ) : (
            <WorkspacePage page={activeNav} onOpenDetail={setDetailView} />
          )}
        </div>
      </main>
    </div>
  );
}