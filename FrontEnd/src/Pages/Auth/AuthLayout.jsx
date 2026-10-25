// Two-column layout shared by all login / registration pages
export default function AuthLayout({ portal, children, onNavigate }) {
  return (
    <div className="min-h-screen bg-[#f5ede0] grid lg:grid-cols-2">
      <aside className={`hidden lg:flex flex-col justify-between p-12 text-[#f5ede0] ${portal.side}`}>
        <button onClick={() => onNavigate('home')} className="flex items-center gap-2 self-start">
          <span className="w-9 h-9 rounded-full bg-[#f5ede0] text-[#1e3d28] flex items-center justify-center text-xs font-bold">R</span>
          <span className="font-display text-lg font-semibold">Explore<span className="text-[#f0b88f]">Bangladesh</span></span>
        </button>
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-[#f0b88f]">{portal.eyebrow}</p>
          <h2 className="font-display text-5xl font-light leading-tight mt-4">{portal.sideTitle}</h2>
          <p className="text-[#f5ede0]/70 mt-4 max-w-md">{portal.sideText}</p>
        </div>
        <p className="text-xs text-[#f5ede0]/40">© Wander Bangladesh</p>
      </aside>
      <main className="flex items-center justify-center px-5 py-12">
        <div className="w-full max-w-md">{children}</div>
      </main>
    </div>
  );
}
