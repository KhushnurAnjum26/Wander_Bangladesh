import { useState } from 'react';

import { useState } from "react";

const agencyContent = {
  label: "Agency",
  eyebrow: "Agency dashboard",
  title: "Welcome back, Bengal Trails",
  description: "Manage your travel experiences, bookings, and partner earnings.",
  person: "Bengal Trails",
  initials: "BT",
  nav: [
    { label: "Overview", icon: "home" },
    { label: "Experiences", icon: "map" },
    { label: "Bookings", icon: "calendar" },
    { label: "Payments", icon: "briefcase" },
    { label: "Messages", icon: "message" },
    { label: "Analytics", icon: "chart" },
    { label: "Preferences", icon: "settings" }
  ],
  metrics: [
    { label: "Total bookings", value: "128", note: "Across all experiences", icon: "calendar" },
    { label: "Active experiences", value: "12", note: "Published and available", icon: "map" },
    { label: "Total earnings", value: "৳6.42M", note: "৳840K pending clearance", icon: "compass" }
  ]
};

const agencyActivities = [
  {
    title: "New booking received",
    meta: "Hills & Coast · 4 travelers",
    status: "Confirmed",
    icon: "check"
  },
  {
    title: "New traveler message",
    meta: "Airport pickup inquiry · 24 min ago",
    status: "Reply",
    icon: "message"
  },
  {
    title: "Payment processing",
    meta: "Booking BD-2841",
    status: "Processing",
    icon: "briefcase"
  }
];

const agencyBookings = [
  {
    name: "Hills & Coast",
    date: "18–24 June",
    location: "Chattogram + Sylhet",
    status: "Confirmed"
  },
  {
    name: "Kaptai Lake Weekend",
    date: "12–14 July",
    location: "Rangamati",
    status: "Pending"
  },
  {
    name: "Sundarbans Safari",
    date: "8–10 August",
    location: "Khulna",
    status: "Confirmed"
  }
];

function Icon({ name, className = "w-5 h-5" }) {
  const paths = {
    home: <><path d="M3 10.5 12 3l9 7.5" /><path d="M5.5 9.5V21h13V9.5M9 21v-7h6v7" /></>,
    calendar: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M16 3v4M8 3v4M3 10h18" /></>,
    message: <path d="M21 15a4 4 0 0 1-4 4H8l-5 3V7a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4Z" />,
    settings: <><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1-2.8 2.8-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.6v.2h-4V21a1.7 1.7 0 0 0-1-1.6 1.7 1.7 0 0 0-1.9.3l-.1.1L4.2 17l.1-.1a1.7 1.7 0 0 0 .3-1.9A1.7 1.7 0 0 0 3 14H2.8v-4H3a1.7 1.7 0 0 0 1.6-1 1.7 1.7 0 0 0-.3-1.9L4.2 7 7 4.2l.1.1a1.7 1.7 0 0 0 1.9.3 1.7 1.7 0 0 0 1-1.6v-.2h4V3a1.7 1.7 0 0 0 1 1.6 1.7 1.7 0 0 0 1.9-.3l.1-.1L19.8 7l-.1.1a1.7 1.7 0 0 0-.3 1.9 1.7 1.7 0 0 0 1.6 1h.2v4H21a1.7 1.7 0 0 0-1.6 1Z" /></>,
    map: <><path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3Z" /><path d="M9 3v15M15 6v15" /></>,
    briefcase: <><rect x="3" y="7" width="18" height="13" rx="2" /><path d="M8 7V4h8v3M3 12h18M10 12v2h4v-2" /></>,
    chart: <><path d="M4 20V10M10 20V4M16 20v-7M22 20H2" /></>,
    compass: <><circle cx="12" cy="12" r="9" /><path d="m15.5 8.5-2 5-5 2 2-5Z" /></>,
    check: <path d="m5 12 4 4L19 6" />,
    arrow: <><path d="M5 12h14M13 6l6 6-6 6" /></>,
    plus: <path d="M12 5v14M5 12h14" />,
    logout: <><path d="M10 17l5-5-5-5M15 12H3" /><path d="M14 3h6v18h-6" /></>,
    menu: <path d="M4 7h16M4 12h16M4 17h16" />
  };

  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths[name]}
    </svg>
  );
}

function AgencyDashboard({ onExit }) {
  const [activeNav, setActiveNav] = useState("Overview");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const content = agencyContent;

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
        className={`fixed lg:sticky top-0 left-0 z-50 h-screen w-72 bg-forest-dark text-cream flex flex-col transition-transform duration-300 ${
          sidebarOpen
            ? "translate-x-0"
            : "-translate-x-full lg:translate-x-0"
        }`}
      >
        <div className="h-20 px-6 flex items-center border-b border-cream/10">
          <button
            onClick={onExit}
            className="flex items-center gap-3 text-left"
          >
            <span className="w-10 h-10 rounded-full bg-earth flex items-center justify-center font-semibold">
              B
            </span>
            <span>
              <span className="block font-[var(--font-display)] text-lg font-semibold">
                Explore Bangladesh
              </span>
              <span className="block text-cream/50 text-xs">
                Agency portal
              </span>
            </span>
          </button>
        </div>

        <nav className="flex-1 px-4 pt-6 pb-3 space-y-1">
          {content.nav.map((item) => (
            <button
              key={item.label}
              onClick={() => {
                setActiveNav(item.label);
                setSidebarOpen(false);
              }}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-colors ${
                activeNav === item.label
                  ? "bg-cream text-forest-dark"
                  : "text-cream/60 hover:bg-cream/5 hover:text-cream"
              }`}
            >
              <Icon name={item.icon} />
              {item.label}
            </button>
          ))}
        </nav>

        <div className="p-4 border-t border-cream/10">
          <div className="flex items-center gap-3 p-2">
            <span className="w-10 h-10 rounded-full bg-forest-light flex items-center justify-center text-sm font-semibold">
              {content.initials}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold truncate">
                {content.person}
              </span>
              <span className="block text-xs text-cream/40">
                Agency account
              </span>
            </span>
            <button
              onClick={onExit}
              className="text-cream/40 hover:text-cream"
              aria-label="Exit portal"
            >
              <Icon name="logout" />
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
            <Icon name="menu" />
          </button>

          <div className="hidden sm:block text-sm text-bark/50">
            Agency workspace / {activeNav}
          </div>

          <div className="ml-auto">
            <button
              onClick={() => setActiveNav("Bookings")}
              className="flex items-center gap-2 px-4 py-2.5 rounded-full bg-earth text-cream text-sm font-semibold"
            >
              <Icon name="calendar" className="w-4 h-4" />
              View bookings
            </button>
          </div>
        </header>

        <div className="max-w-7xl mx-auto px-5 md:px-8 xl:px-12 py-8 md:py-12">
          <div className="mb-8">
            <p className="text-earth text-xs font-semibold tracking-widest uppercase mb-2">
              {content.eyebrow}
            </p>
            <h1 className="font-[var(--font-display)] text-forest text-3xl md:text-5xl font-light">
              {activeNav === "Overview" ? content.title : activeNav}
            </h1>
            <p className="text-bark/60 mt-2">{content.description}</p>
          </div>

          {activeNav === "Overview" && (
            <>
              <div className="grid md:grid-cols-3 gap-4 mb-8">
                {content.metrics.map((metric) => (
                  <article
                    key={metric.label}
                    className="bg-fog border border-mist/60 rounded-2xl p-5"
                  >
                    <div className="flex items-start justify-between mb-6">
                      <span className="w-10 h-10 rounded-xl bg-forest/10 text-forest flex items-center justify-center">
                        <Icon name={metric.icon} />
                      </span>
                    </div>
                    <p className="text-bark/50 text-xs font-medium mb-1">
                      {metric.label}
                    </p>
                    <p className="font-[var(--font-display)] text-forest text-3xl font-semibold">
                      {metric.value}
                    </p>
                    <p className="text-bark/45 text-xs mt-2">
                      {metric.note}
                    </p>
                  </article>
                ))}
              </div>

              <div className="grid xl:grid-cols-3 gap-6">
                <section className="xl:col-span-2 bg-fog border border-mist/60 rounded-2xl overflow-hidden">
                  <div className="px-6 py-5 border-b border-mist/50">
                    <h2 className="font-[var(--font-display)] text-xl font-semibold text-forest">
                      Recent bookings
                    </h2>
                    <p className="text-xs text-bark/45 mt-1">
                      Review upcoming traveler reservations
                    </p>
                  </div>

                  <div className="divide-y divide-mist/40">
                    {agencyBookings.map((booking) => (
                      <div
                        key={booking.name}
                        className="p-5 flex items-center gap-4"
                      >
                        <span className="w-11 h-11 rounded-xl bg-forest/10 text-forest flex items-center justify-center">
                          <Icon name="map" />
                        </span>
                        <div className="flex-1 min-w-0">
                          <p className="font-semibold text-forest">
                            {booking.name}
                          </p>
                          <p className="text-xs text-bark/45 mt-1">
                            {booking.date} · {booking.location}
                          </p>
                        </div>
                        <span className={`text-xs font-semibold rounded-full px-3 py-1 ${
                          booking.status === "Confirmed"
                            ? "bg-forest/10 text-forest"
                            : "bg-earth/10 text-earth"
                        }`}>
                          {booking.status}
                        </span>
                      </div>
                    ))}
                  </div>
                </section>

                <section className="bg-fog border border-mist/60 rounded-2xl overflow-hidden">
                  <div className="px-5 py-5 border-b border-mist/50">
                    <h2 className="font-[var(--font-display)] text-xl font-semibold text-forest">
                      Recent activity
                    </h2>
                  </div>

                  <div className="divide-y divide-mist/40">
                    {agencyActivities.map((activity) => (
                      <div key={activity.title} className="p-5 flex gap-3">
                        <span className="w-9 h-9 flex-shrink-0 rounded-full bg-earth/10 text-earth flex items-center justify-center">
                          <Icon name={activity.icon} className="w-4 h-4" />
                        </span>
                        <div>
                          <p className="text-sm font-semibold text-forest">
                            {activity.title}
                          </p>
                          <p className="text-xs text-bark/45 mt-1">
                            {activity.meta}
                          </p>
                          <p className="text-earth text-xs font-semibold mt-2">
                            {activity.status}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              </div>
            </>
          )}

          {activeNav !== "Overview" && (
            <section className="bg-fog border border-mist/60 rounded-2xl p-6">
              <h2 className="font-[var(--font-display)] text-xl font-semibold text-forest">
                {activeNav}
              </h2>
              <p className="text-sm text-bark/50 mt-2">
                This section is ready to connect to your {activeNav.toLowerCase()} data.
              </p>

              {activeNav === "Experiences" && (
                <button
                  onClick={() => alert("Connect your experience creation form here.")}
                  className="mt-5 flex items-center gap-2 px-5 py-3 rounded-full bg-earth text-cream text-sm font-semibold"
                >
                  <Icon name="plus" className="w-4 h-4" />
                  Add experience
                </button>
              )}
            </section>
          )}
        </div>
      </main>
    </div>
  );
}

export default AgencyDashboard;
