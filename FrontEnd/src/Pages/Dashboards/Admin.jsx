
import { useState, useEffect } from "react";
import { api } from "../../config/api";
import { LiveUsers, LiveApprovals, LiveBookings, LivePayments, LiveContent, LiveReports, AdminSettings } from "./AdminLive";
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
    { label: "Settings", icon: "⚙" },
  ],
  metrics: [
    {
      label: "Gross booking value",
      value: "৳128M",
      note: "Across all divisions",
      trend: "+18.2%",
    },
    {
      label: "Active travelers",
      value: "12,480",
      note: "1,204 new this month",
      trend: "+10.6%",
    },
    {
      label: "Verified agencies",
      value: "86",
      note: "7 awaiting review",
      trend: "+4.9%",
    },
  ],
};

const activities = [
  {
    title: "Delta Adventures requested verification",
    meta: "Agency application · 12m ago",
    status: "Review",
  },
  {
    title: "High demand detected in Cox's Bazar",
    meta: "Bookings up 34% week over week",
    status: "Insight",
  },
  {
    title: "Content update submitted",
    meta: "Khulna Division travel advisory",
    status: "Approve",
  },
];

const workspaceRows = {
  Agencies: [
    {
      primary: "Bengal Trails Bangladesh",
      secondary: "Dhaka Division · ID AG-0086",
      detail: "184 bookings · 4.9 rating",
      status: "Verified",
    },
    {
      primary: "Delta Adventures",
      secondary: "Sylhet Division · ID AG-0094",
      detail: "Credentials submitted 12 min ago",
      status: "Review",
    },
    {
      primary: "Sundarban Wild Escapes",
      secondary: "Chattogram Division · ID AG-0072",
      detail: "96 bookings · 4.8 rating",
      status: "Verified",
    },
    {
      primary: "Bengal Heritage Tours",
      secondary: "Barishal Division · ID AG-0091",
      detail: "Insurance document expires soon",
      status: "Attention",
    },
  ],
  Travelers: [
    {
      primary: "Ayesha Rahman",
      secondary: "Dhaka, Bangladesh · TR-12480",
      detail: "4 journeys · Joined March 2024",
      status: "Active",
    },
    {
      primary: "Camille Niyonzima",
      secondary: "Paris, France · TR-12479",
      detail: "3 journeys · Joined April 2024",
      status: "Active",
    },
    {
      primary: "Liam Anderson",
      secondary: "London, UK · TR-12478",
      detail: "1 upcoming journey",
      status: "New",
    },
  ],
  Approvals: [
    {
      primary: "Delta Adventures verification",
      secondary: "Agency credentials",
      detail: "Business license, insurance and owner ID",
      status: "High priority",
    },
    {
      primary: "Khulna Division advisory",
      secondary: "Content update",
      detail: "Submitted by Bangladesh Tourism Board",
      status: "Review",
    },
    {
      primary: "Kaptai Lake Kayak Weekend",
      secondary: "New experience",
      detail: "Submitted by Sundarban Wild Escapes",
      status: "Review",
    },
  ],
  Payouts: [
    {
      primary: "Sundarban Wild Escapes",
      secondary: "Transfer request · PAY-1042",
      detail: "Scheduled transfer",
      status: "Pending",
    },
    {
      primary: "Bengal Trails Bangladesh",
      secondary: "Transfer request · PAY-1041",
      detail: "Bank verification complete",
      status: "Verified",
    },
  ],
  Content: [
    {
      primary: "Division guides",
      secondary: "5 published · Updated today",
      detail: "Travel guide management",
      status: "Current",
    },
    {
      primary: "Travel advisories",
      secondary: "8 active · 1 awaiting review",
      detail: "Advisory management",
      status: "Review",
    },
    {
      primary: "Featured stories",
      secondary: "24 published · 3 drafts",
      detail: "Editorial content",
      status: "Healthy",
    },
    {
      primary: "Facility directory",
      secondary: "1,248 locations · 92% verified",
      detail: "Facility information",
      status: "Update",
    },
  ],
};

function StatusPill({ status }) {
  const positive = [
    "Verified",
    "Active",
    "Current",
    "Healthy",
  ].includes(status);

  return (
    <span
      className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${positive
          ? "bg-forest/10 text-forest"
          : "bg-earth/10 text-earth-dark"
        }`}
    >
      {status}
    </span>
  );
}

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
  const activityList = recent.length ? recent : activities.map((a) => ({ ...a, go: "Approvals" }));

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

function WorkspacePage({ page, onOpenDetail }) {
  const rows = workspaceRows[page] || [];
  const [filter, setFilter] = useState("All");

  if (page === "Reports") {
    return (
      <div className="space-y-6">
        <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {[
            ["Conversion rate", "6.8%", "+0.9%"],
            ["Avg. booking", "৳684K", "+12.4%"],
            ["Cancellation rate", "3.1%", "-0.6%"],
            ["Partner response", "42 min", "-8 min"],
          ].map(([label, value, trend]) => (
            <div
              key={label}
              className="bg-fog border border-mist/60 rounded-2xl p-5"
            >
              <p className="text-xs text-bark/45">{label}</p>
              <p className="font-[var(--font-display)] text-2xl font-semibold text-forest mt-2">
                {value}
              </p>
              <p className="text-xs text-forest-light font-semibold mt-2">
                {trend} this month
              </p>
            </div>
          ))}
        </div>

        <section className="bg-fog border border-mist/60 rounded-2xl p-6">
          <h2 className="font-[var(--font-display)] text-xl font-semibold text-forest mb-6">
            Marketplace performance
          </h2>
          <div className="h-64 flex items-end gap-3 border-b border-mist/60">
            {[42, 58, 51, 76, 68, 96, 82, 118, 102, 142, 126, 158].map(
              (height, index) => (
                <div key={index} className="flex-1 h-full flex items-end">
                  <div
                    className="w-full bg-forest/20 hover:bg-earth rounded-t-lg"
                    style={{ height }}
                  />
                </div>
              )
            )}
          </div>
          <div className="flex justify-between text-xs text-bark/40 mt-3">
            <span>Jan</span>
            <span>Mar</span>
            <span>Jun</span>
            <span>Sep</span>
            <span>Dec</span>
          </div>
        </section>
      </div>
    );
  }

  return (
    <section className="bg-fog border border-mist/60 rounded-2xl overflow-hidden">
      <div className="p-5 border-b border-mist/50 flex flex-wrap items-center justify-between gap-4">
        <div className="flex gap-2">
          {["All", "Active", "Needs attention"].map((item) => (
            <button
              key={item}
              onClick={() => setFilter(item)}
              className={`px-4 py-2 rounded-full text-xs font-semibold ${filter === item
                  ? "bg-forest text-cream"
                  : "bg-cream-dark text-bark/50"
                }`}
            >
              {item}
            </button>
          ))}
        </div>
        <button
          onClick={() => onOpenDetail("global-search")}
          className="flex items-center gap-2 px-4 py-2 rounded-full border border-mist/70 text-sm text-bark/60"
        >
          Search
        </button>
      </div>

      <div className="overflow-x-auto">
        <div className="min-w-[720px]">
          {rows.map((row) => (
            <button
              key={row.primary}
              onClick={() => onOpenDetail(row.primary)}
              className="w-full text-left grid grid-cols-12 gap-4 items-center px-6 py-5 border-b border-mist/40 last:border-0 hover:bg-cream-dark/40"
            >
              <span className="col-span-5">
                <span className="block font-semibold text-forest">
                  {row.primary}
                </span>
                <span className="block text-xs text-bark/45 mt-1">
                  {row.secondary}
                </span>
              </span>
              <span className="col-span-4 text-sm text-bark/55">
                {row.detail}
              </span>
              <span className="col-span-2">
                <StatusPill status={row.status} />
              </span>
              <span className="col-span-1 text-earth flex justify-end">→</span>
            </button>
          ))}
        </div>
      </div>
    </section>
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
  const [selectedDetail, setSelectedDetail] = useState("");

  const [pendingCount, setPendingCount] = useState(0);
  const loadPending = () =>
    api("/admin/agencies?status=pending&limit=1").then((d) => setPendingCount(d.total)).catch(() => { });
  useEffect(() => { loadPending(); }, []);

  const navigate = (page) => {
    setActiveNav(page);
    setSelectedDetail("");
    setSidebarOpen(false);
  };

  return (
    <div className="min-h-screen bg-cream text-bark flex">
      {sidebarOpen && (
        <button
          className="fixed inset-0 z-40 bg-forest/40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-label="Close navigation"
        />
      )}

      <aside
        className={`fixed lg:sticky top-0 left-0 z-50 h-screen w-72 bg-forest-dark text-cream flex flex-col transition-transform duration-300 ${sidebarOpen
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

        <nav className="flex-1 px-4 py-5 space-y-1">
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
        <header className="h-20 px-5 md:px-8 xl:px-12 flex items-center gap-4 bg-cream/95 border-b border-mist/60 sticky top-0 z-30">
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
              onClick={() => navigate("Approvals")}
              className="relative w-10 h-10 rounded-full border border-mist/70 flex items-center justify-center text-forest"
              aria-label="Notifications"
            >
              ♧
              <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-earth border-2 border-cream" />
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
                {selectedDetail || (activeNav === "Overview" ? adminContent.title : activeNav)}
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

          {selectedDetail ? (
            <section className="bg-fog border border-mist/60 rounded-2xl p-6">
              <button
                onClick={() => setSelectedDetail("")}
                className="text-earth text-sm font-semibold mb-5"
              >
                ← Back to {activeNav}
              </button>
              <h2 className="font-[var(--font-display)] text-2xl font-semibold text-forest">
                {selectedDetail}
              </h2>
              <p className="text-bark/50 mt-2">
                Review the selected item and manage it through the admin workspace.
              </p>
              {activeNav === "Approvals" && (
                <div className="flex gap-3 mt-6">
                  <button
                    onClick={() => setSelectedDetail("Approval completed")}
                    className="px-5 py-3 rounded-full bg-forest text-cream text-sm font-semibold"
                  >
                    Approve
                  </button>
                  <button
                    onClick={() => setSelectedDetail("Changes requested")}
                    className="px-5 py-3 rounded-full bg-earth text-cream text-sm font-semibold"
                  >
                    Request changes
                  </button>
                </div>
              )}
            </section>
          ) : activeNav === "Overview" ? (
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
          ) : activeNav === "Settings" ? (
            <AdminSettings user={user} onUserUpdate={setUser} />
          ) : (
            <WorkspacePage
              page={activeNav}
              onOpenDetail={setSelectedDetail}
            />
          )}
        </div>
      </main>
    </div>
  );
}
