import { useState, useEffect } from "react";
import { api } from "../../config/api";
import { LiveUsers, LiveApprovals, LiveBookings, LivePayments, LiveContent, LiveReports, LiveSupport, AdminSettings } from "./AdminLive";
import AdminContact from "./AdminContact";
const adminContent = {
  label: "Admin",
  eyebrow: "Operations command center",
  title: "Bangladesh at a glance",
  description:
    "Monitor platform health, partners, and traveler activity.",
  person: "Platform Admin",
  initials: "PA",
  nav: [
    { label: "Overview", icon: "⌂" },
    { label: "Agencies", icon: "▣" },
    { label: "Travelers", icon: "♙" },
    { label: "Admins", icon: "★" },
    { label: "Approvals", icon: "✓" },
    { label: "Bookings", icon: "▦" },
    { label: "Payouts", icon: "৳" },
    { label: "Content", icon: "▤" },
    { label: "Reports", icon: "▥" },
    { label: "Support", icon: "✉" },
    { label: "Contact", icon: "✉" },
    { label: "Settings", icon: "⚙" },
  ],
  // shown for a moment while the real numbers load
  metrics: [
    { label: "Total revenue", value: "—", note: "Loading…", trend: "…" },
    { label: "Travelers", value: "—", note: "Loading…", trend: "…" },
    { label: "Agencies", value: "—", note: "Loading…", trend: "…" },
  ],
};

function AdminIcon({ children }) {
  return (
    <span className="w-10 h-10 rounded-xl bg-forest/10 text-forest flex items-center justify-center text-xl">
      {children}
    </span>
  );
}

function Overview({ onNavigate }) {
  const [stats, setStats] = useState(null);
  useEffect(() => {
    api("/admin/stats").then(setStats).catch((e) => console.warn(e.message));
  }, []);

  const metrics = stats
    ? [
      { label: "Total revenue", value: `৳${stats.totalRevenue.toLocaleString()}`, note: `Commission earned: ৳${(stats.platformCommission || 0).toLocaleString()}`, trend: `${stats.pendingBookings} pending` },
      { label: "Travelers", value: stats.travellers, note: `${stats.users} total users`, trend: "Live" },
      { label: "Agencies", value: stats.agencies, note: `${stats.pendingAgencies} awaiting review`, trend: `${stats.packages} packages` },
    ]
    : adminContent.metrics;

  const months = stats?.monthlyRevenue || [];
  const maxRev = Math.max(...months.map((m) => m.revenue), 1);
  const chartBars = months.length
    ? months.map((m) => ({ height: Math.max(8, (m.revenue / maxRev) * 200), label: `${m.month}: ৳${m.revenue.toLocaleString()}` }))
    : Array.from({ length: 12 }, () => ({ height: 8, label: "No data yet" }));

  const recent = [
    stats && { title: `${stats.pendingAgencies} agencies awaiting review`, meta: "Agency applications", status: "Review", go: "Approvals" },
    stats && { title: `${stats.pendingBookings} bookings pending`, meta: `${stats.bookings} bookings in total`, status: "Bookings", go: "Bookings" },
    stats && { title: `${stats.openReports} open reports`, meta: "User reports", status: "Reports", go: "Reports" },
  ].filter(Boolean);
  const activityList = recent;

  return (
    <>
      <div className="grid md:grid-cols-3 gap-4 mb-8">
        {metrics.map((metric) => (
          <article
            key={metric.label}
            className="bg-fog border border-mist/60 rounded-2xl p-5"
          >
            <div className="flex items-start justify-between mb-6">
              <AdminIcon>▥</AdminIcon>
              <span className="text-forest-light text-xs font-semibold bg-forest/10 px-2.5 py-1 rounded-full">
                {metric.trend}
              </span>
            </div>
            <p className="text-bark/50 text-xs font-medium mb-1">
              {metric.label}
            </p>
            <p className="font-[var(--font-display)] text-forest text-3xl font-semibold">
              {metric.value}
            </p>
            <p className="text-bark/45 text-xs mt-2">{metric.note}</p>
          </article>
        ))}
      </div>

      <div className="grid xl:grid-cols-3 gap-6">
        <section className="xl:col-span-2 bg-fog border border-mist/60 rounded-2xl overflow-hidden">
          <div className="px-6 py-5 flex items-center justify-between border-b border-mist/50">
            <div>
              <h2 className="font-[var(--font-display)] text-xl font-semibold text-forest">
                Platform activity
              </h2>
              <p className="text-xs text-bark/45 mt-1">
                A clear view of what needs your attention
              </p>
            </div>
            <button
              onClick={() => onNavigate("Approvals")}
              className="text-earth text-xs font-semibold"
            >
              View details →
            </button>
          </div>

          <div className="p-6">
            <div className="h-56 flex items-end gap-3 border-b border-mist/60">
              {chartBars.map(
                ({ height, label }, index) => (
                  <div
                    key={index}
                    className="flex-1 flex items-end h-full group"
                  >
                    <div
                      title={label}
                      className="w-full bg-forest/15 group-hover:bg-earth rounded-t-md transition-colors"
                      style={{ height }}
                    />
                  </div>
                )
              )}
            </div>
            <div className="flex justify-between text-xs text-bark/40 mt-3">
              {stats?.monthlyRevenue?.length ? (
                <>
                  <span>{stats.monthlyRevenue[0].month}</span>
                  <span>Monthly revenue</span>
                  <span>{stats.monthlyRevenue[stats.monthlyRevenue.length - 1].month}</span>
                </>
              ) : (
                <span className="w-full text-center">Revenue chart fills in once payments are recorded</span>
              )}
            </div>
          </div>
        </section>

        <section className="bg-fog border border-mist/60 rounded-2xl overflow-hidden">
          <div className="px-5 py-5 border-b border-mist/50">
            <h2 className="font-[var(--font-display)] text-xl font-semibold text-forest">
              Recent activity
            </h2>
            <p className="text-xs text-bark/45 mt-1">
              Latest platform updates
            </p>
          </div>

          <div className="divide-y divide-mist/40">
            {activityList.map((activity) => (
              <button
                key={activity.title}
                onClick={() => onNavigate(activity.go)}
                className="w-full text-left p-5 flex gap-3 hover:bg-cream-dark/50"
              >
                <AdminIcon>✓</AdminIcon>
                <span className="min-w-0">
                  <span className="block text-sm font-semibold text-forest leading-snug">
                    {activity.title}
                  </span>
                  <span className="block text-xs text-bark/45 mt-1">
                    {activity.meta}
                  </span>
                  <span className="inline-block text-earth text-xs font-semibold mt-2">
                    {activity.status}
                  </span>
                </span>
              </button>
            ))}
          </div>
        </section>
      </div>

      <section className="mt-6 bg-forest text-cream rounded-2xl px-6 py-6 flex flex-col md:flex-row md:items-center justify-between gap-5">
        <div>
          <p className="text-earth-light text-xs font-semibold uppercase tracking-widest mb-2">
            Operational insight
          </p>
          <h2 className="font-[var(--font-display)] text-2xl font-light">
            {stats ? `${stats.pendingAgencies} ${stats.pendingAgencies === 1 ? "agency is" : "agencies are"} ready for verification` : "Agencies waiting for verification"}
          </h2>
          <p className="text-cream/60 text-sm mt-2">
            Review partner credentials to keep the marketplace trusted and up
            to date.
          </p>
        </div>
        <button
          onClick={() => onNavigate("Approvals")}
          className="flex-shrink-0 px-5 py-3 rounded-full bg-earth text-cream text-sm font-semibold"
        >
          Open review queue
        </button>
      </section>
    </>
  );
}

export default function AdminDashboard({ user: initialUser, onExit = () => { }, onLogout = onExit }) {
  const [user, setUser] = useState(initialUser);
  const displayName = user?.name || "Platform Admin";
  const initials = displayName.split(" ").map((w) => w[0]).join("").slice(0, 2).toUpperCase();
  // Remember the open tab in the URL: #/dashboard/Content
  const [activeNav, setActiveNav] = useState(() => {
    const tab = decodeURIComponent(window.location.hash.split('/')[2] || '');
    return adminContent.nav.some((n) => n.label === tab) ? tab : "Overview";
  });
  useEffect(() => {
    window.history.replaceState(null, '', `#/dashboard/${encodeURIComponent(activeNav)}`);
  }, [activeNav]);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [alerts, setAlerts] = useState({ pendingAgencies: 0, openReports: 0, openSupport: 0 });
  const loadAlerts = () =>
    api("/admin/stats").then((s) => setAlerts({ pendingAgencies: s.pendingAgencies || 0, openReports: s.openReports || 0, openSupport: s.openSupport || 0 })).catch(() => { });

  const [pendingCount, setPendingCount] = useState(0);
  const loadPending = () =>
    api("/admin/agencies?status=pending&limit=1").then((d) => setPendingCount(d.total)).catch(() => { });
  useEffect(() => { loadPending(); }, []);
  // refresh the bell when switching tabs and every minute
  useEffect(() => { loadAlerts(); const t = setInterval(loadAlerts, 60000); return () => clearInterval(t); }, [activeNav]); // eslint-disable-line react-hooks/exhaustive-deps
  const alertTotal = alerts.pendingAgencies + alerts.openReports + alerts.openSupport;
  const alertTarget = alerts.pendingAgencies ? "Approvals" : alerts.openSupport ? "Support" : alerts.openReports ? "Reports" : "Overview";

  const navigate = (page) => {
    setActiveNav(page);
    setSidebarOpen(false);
  };

  return (
    // 4rem = height of the fixed site Navbar
    <div className="min-h-[calc(100vh-4rem)] bg-cream text-bark flex">
      {sidebarOpen && (
        <button
          className="fixed inset-x-0 top-16 bottom-0 z-[39] bg-forest/40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-label="Close navigation"
        />
      )}

      <aside
        className={`fixed lg:sticky top-16 left-0 z-40 h-[calc(100vh-4rem)] w-72 bg-forest-dark text-cream flex flex-col transition-transform duration-300 ${sidebarOpen
          ? "translate-x-0"
          : "-translate-x-full lg:translate-x-0"
          }`}
      >
        <div className="h-20 px-6 flex items-center border-b border-cream/10">
          <button onClick={onExit} className="flex items-center gap-3 text-left">
            <span className="w-10 h-10 rounded-full bg-earth flex items-center justify-center font-[var(--font-display)] font-semibold">
              R
            </span>
            <span>
              <span className="block font-[var(--font-display)] text-lg font-semibold">
                Explore Bangladesh
              </span>
              <span className="block text-cream/50 text-xs">
                Admin portal
              </span>
            </span>
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-4 py-5 space-y-1">
          {adminContent.nav.map((item) => (
            <button
              key={item.label}
              onClick={() => navigate(item.label)}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-colors ${activeNav === item.label
                ? "bg-cream text-forest-dark"
                : "text-cream/60 hover:bg-cream/5 hover:text-cream"
                }`}
            >
              <span className="w-6 text-center text-lg">{item.icon}</span>
              {item.label}
              {item.label === "Support" && alerts.openSupport > 0 && (
                <span className="ml-auto bg-earth text-cream text-xs rounded-full min-w-5 h-5 px-1.5 flex items-center justify-center">{alerts.openSupport}</span>
              )}
              {item.label === "Reports" && alerts.openReports > 0 && (
                <span className="ml-auto bg-earth text-cream text-xs rounded-full min-w-5 h-5 px-1.5 flex items-center justify-center">{alerts.openReports}</span>
              )}
              {item.label === "Approvals" && pendingCount > 0 && (
                <span className="ml-auto bg-earth text-cream text-xs rounded-full min-w-5 h-5 px-1.5 flex items-center justify-center">
                  {pendingCount}
                </span>
              )}
            </button>
          ))}
        </nav>

        <div className="p-4 border-t border-cream/10">
          <div className="flex items-center gap-3 p-2">
            <span className="w-10 h-10 rounded-full bg-forest-light flex items-center justify-center text-sm font-semibold">
              {initials}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold">
                {displayName}
              </span>
              <span className="block text-xs text-cream/40">Admin account</span>
            </span>
            <button
              onClick={onLogout}
              className="text-cream/50 hover:text-cream text-xs font-semibold"
              aria-label="Log out"
            >
              Log out
            </button>
          </div>
        </div>
      </aside>

      <main className="min-w-0 flex-1">
        <header className="h-20 px-5 md:px-8 xl:px-12 flex items-center gap-4 bg-cream/95 border-b border-mist/60 sticky top-16 z-30">
          <button
            className="lg:hidden p-2 text-forest"
            onClick={() => setSidebarOpen(true)}
            aria-label="Open navigation"
          >
            ☰
          </button>

          <div className="hidden sm:block bg-cream-dark/70 rounded-full px-4 py-2.5 w-full max-w-sm text-bark/50 text-sm">
            Admin workspace · Bangladesh
          </div>

          <div className="ml-auto flex items-center gap-3">
            <button
              onClick={() => navigate(alertTarget)}
              className="relative w-10 h-10 rounded-full border border-mist/70 flex items-center justify-center text-forest"
              aria-label={`${alertTotal} items need attention`}
              title={`${alerts.pendingAgencies} agencies to approve · ${alerts.openSupport} support requests · ${alerts.openReports} reports`}
            >
              🔔
              {alertTotal > 0 && (
                <span className="absolute -top-1 -right-1 min-w-5 h-5 px-1 rounded-full bg-earth text-cream text-[11px] font-semibold flex items-center justify-center border-2 border-cream">
                  {alertTotal > 99 ? "99+" : alertTotal}
                </span>
              )}
            </button>
          </div>
        </header>

        <div className="max-w-7xl mx-auto px-5 md:px-8 xl:px-12 py-8 md:py-12">
          <div className="flex items-end justify-between gap-5 mb-8">
            <div>
              <p className="text-earth text-xs font-semibold tracking-widest uppercase mb-2">
                {adminContent.eyebrow}
              </p>
              <h1 className="font-[var(--font-display)] text-forest text-3xl md:text-5xl font-light">
                {activeNav === "Overview" ? adminContent.title : activeNav}
              </h1>
              <p className="text-bark/60 mt-2">
                {activeNav === "Overview"
                  ? adminContent.description
                  : `Manage ${activeNav.toLowerCase()} from one focused workspace.`}
              </p>
            </div>
            <div className="hidden xl:flex items-center gap-2 text-xs text-bark/50 border border-mist/70 rounded-full px-4 py-2">
              <span className="w-2 h-2 rounded-full bg-forest-light" />
              Admin workspace
            </div>
          </div>

          {activeNav === "Overview" ? (
            <Overview onNavigate={navigate} />
          ) : activeNav === "Agencies" ? (
            <LiveUsers role="agency" />
          ) : activeNav === "Travelers" ? (
            <LiveUsers role="traveller" />
          ) : activeNav === "Admins" ? (
            <LiveUsers role="admin" currentUserId={user?.id} />
          ) : activeNav === "Approvals" ? (
            <LiveApprovals onChange={loadPending} />
          ) : activeNav === "Bookings" ? (
            <LiveBookings />
          ) : activeNav === "Payouts" ? (
            <LivePayments />
          ) : activeNav === "Content" ? (
            <LiveContent />
          ) : activeNav === "Reports" ? (
            <LiveReports />
          ) : activeNav === "Support" ? (
            <LiveSupport onChange={loadAlerts} />
          ) : activeNav === "Contact" ? (
            <AdminContact />
          ) : activeNav === "Settings" ? (
            <AdminSettings user={user} onUserUpdate={setUser} />
          ) : (
            <Overview onNavigate={navigate} />
          )}
        </div>
      </main>
    </div>
  );
}