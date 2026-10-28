import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { divisions as localDivisions } from '../data/bangladesh';
import { api } from '../config/api';

const SearchIcon = ({ className = 'w-4 h-4' }) => (
  <svg className={className} viewBox="0 0 20 20" fill="none">
    <circle cx="9" cy="9" r="6" stroke="currentColor" strokeWidth="1.6" />
    <path d="M14 14l4 4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
  </svg>
);

const cap = (s = '') => s.charAt(0).toUpperCase() + s.slice(1);

/**
 * Search divisions and tour packages.
 * variant: 'nav'  - icon that expands into a field (desktop navbar)
 *          'hero' - large field for the hero section
 *          'full' - full-width field (mobile menu)
 * light: true when it sits on a dark/transparent background (text should be cream)
 */
export default function SearchBox({ onNavigate, variant = 'nav', light = false, onDone }) {
  const [open, setOpen] = useState(variant !== 'nav');
  const [q, setQ] = useState('');
  const [packages, setPackages] = useState(null);
  const [focused, setFocused] = useState(false);
  const wrap = useRef(null);
  const input = useRef(null);
  const drop = useRef(null);
  const [box, setBox] = useState(null);

  // Load packages once, the first time the box is used
  const loadPackages = () => {
    if (packages !== null) return;
    setPackages([]);
    api('/packages', { auth: false }).then((d) => setPackages(Array.isArray(d) ? d : d?.items || [])).catch(() => { });
  };

  useEffect(() => {
    if (variant === 'nav' && open) input.current?.focus();
  }, [open, variant]);

  useEffect(() => {
    const away = (e) => {
      if (
        wrap.current && !wrap.current.contains(e.target) &&
        !drop.current?.contains(e.target)
      ) {
        setFocused(false);
        if (variant === 'nav') { setOpen(false); setQ(''); }
      }
    };
    document.addEventListener('mousedown', away);
    return () => document.removeEventListener('mousedown', away);
  }, [variant]);

  // Keep the portal dropdown positioned under the input
  useEffect(() => {
    if (!(focused && q.trim())) return;
    const update = () => {
      const r = wrap.current?.getBoundingClientRect();
      if (!r) return;
      const width = variant === 'nav' ? 320 : Math.max(r.width, 288);
      setBox({
        top: r.bottom + 8,
        left: variant === 'nav' ? r.right - width : r.left,
        width,
      });
    };
    update();
    window.addEventListener('scroll', update, true);
    window.addEventListener('resize', update);
    return () => {
      window.removeEventListener('scroll', update, true);
      window.removeEventListener('resize', update);
    };
  }, [focused, q, variant]);

  const results = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return { divs: [], pkgs: [] };
    const divs = localDivisions
      .filter((d) => d.name.toLowerCase().includes(s) || (d.tags || []).some((t) => t.toLowerCase().includes(s)))
      .slice(0, 4);
    const pkgs = (packages || [])
      .filter((p) => [p.title, p.division, p.category].some((v) => (v || '').toLowerCase().includes(s)))
      .slice(0, 6);
    return { divs, pkgs };
  }, [q, packages]);

  const none = q.trim() && !results.divs.length && !results.pkgs.length;
  const go = (divisionId) => {
    onNavigate('detail', divisionId);
    setQ(''); setFocused(false); if (variant === 'nav') setOpen(false);
    onDone?.();
  };
  const submit = (e) => {
    e.preventDefault();
    const first = results.divs[0]?.id || results.pkgs[0]?.division;
    if (first) go(first);
  };

  const field =
    variant === 'hero'
      ? 'bg-cream/95 text-bark placeholder:text-[#8a7a68] rounded-full py-3.5 pl-12 pr-5 text-base shadow-lg w-full'
      : variant === 'full'
        ? 'bg-white/70 border border-mist text-bark placeholder:text-[#8a7a68] rounded-full py-2.5 pl-10 pr-4 text-sm w-full'
        : light
          ? 'bg-cream/15 border border-cream/40 text-cream placeholder:text-cream/70 rounded-full py-1.5 pl-9 pr-3 text-sm w-56'
          : 'bg-white/70 border border-mist text-bark placeholder:text-[#8a7a68] rounded-full py-1.5 pl-9 pr-3 text-sm w-56';
  const iconPos = variant === 'hero' ? 'left-4' : variant === 'full' ? 'left-3.5' : 'left-3';
  const iconClr = variant === 'hero' || variant === 'full' || !light ? 'text-[#6a5a48]' : 'text-cream/80';

  if (!open) {
    return (
      <button
        onClick={() => { setOpen(true); loadPackages(); }}
        aria-label="Search"
        className={`p-2 rounded-full transition-colors ${light ? 'text-cream/90 hover:text-cream hover:bg-cream/10' : 'text-bark hover:text-forest hover:bg-forest/10'}`}
      >
        <SearchIcon className="w-[18px] h-[18px]" />
      </button>
    );
  }

  return (
    <div ref={wrap} className={`relative ${variant === 'hero' ? 'w-full max-w-xl' : variant === 'full' ? 'w-full' : ''}`}>
      <form onSubmit={submit} role="search">
        <span className={`absolute ${iconPos} top-1/2 -translate-y-1/2 pointer-events-none ${iconClr}`}>
          <SearchIcon className={variant === 'hero' ? 'w-5 h-5' : 'w-4 h-4'} />
        </span>
        <input
          ref={input}
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onFocus={() => { setFocused(true); loadPackages(); }}
          onKeyDown={(e) => e.key === 'Escape' && (setFocused(false), variant === 'nav' && setOpen(false))}
          placeholder={variant === 'hero' ? 'Search divisions or tours - try "Sundarbans"' : 'Search divisions or tours'}
          className={`outline-none focus:ring-2 focus:ring-earth/60 transition ${field}`}
        />
      </form>

      {focused && q.trim() && box && createPortal(
        <div
          ref={drop}
          style={{
            position: 'fixed',
            top: box.top,
            left: box.left,
            width: box.width,
            maxHeight: `min(20rem, calc(100vh - ${box.top + 16}px))`,
          }}
          className="z-[100] overflow-auto rounded-2xl bg-cream text-bark border border-mist shadow-xl text-left"
        >
          {results.divs.length > 0 && (
            <div className="p-2">
              <p className="px-3 pt-1 pb-1 text-[10px] font-semibold tracking-[0.18em] uppercase text-[#8a7a68]">Divisions</p>
              {results.divs.map((d) => (
                <button key={d.id} onClick={() => go(d.id)} className="w-full text-left px-3 py-2 rounded-xl hover:bg-sand flex items-center gap-3">
                  <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: d.mapColor || '#c4602a' }} />
                  <span className="text-sm font-medium">{d.name}</span>
                </button>
              ))}
            </div>
          )}
          {results.pkgs.length > 0 && (
            <div className="p-2 border-t border-mist/60">
              <p className="px-3 pt-1 pb-1 text-[10px] font-semibold tracking-[0.18em] uppercase text-[#8a7a68]">Tours</p>
              {results.pkgs.map((p) => (
                <button key={p._id} onClick={() => go(p.division)} className="w-full text-left px-3 py-2 rounded-xl hover:bg-sand">
                  <span className="block text-sm font-medium leading-snug">{p.title}</span>
                  <span className="block text-xs text-[#6a5a48]">
                    {cap(p.division)} · {p.durationDays} day{p.durationDays > 1 ? 's' : ''} · ৳{Number(p.price).toLocaleString()}
                  </span>
                </button>
              ))}
            </div>
          )}
          {none && <p className="px-5 py-4 text-sm text-[#6a5a48]">Nothing found for "{q}".</p>}
        </div>,
        document.body
      )}
    </div>
  );
}