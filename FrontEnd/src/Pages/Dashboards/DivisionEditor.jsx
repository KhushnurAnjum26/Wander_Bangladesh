import { useEffect, useState } from 'react';
import { api, uploadImage } from '../../config/api';
import RestaurantImport from './RestaurantImport';

// Admin: edit every part of a division page (general info + all 6 sections) without touching the database.

// ───────── field definitions for each section ─────────
const SPOT_TYPES = ['nature', 'cultural', 'historical', 'adventure', 'wellness'];
const SECTIONS = [
  {
    key: 'touristSpots', label: 'Tourist spots', title: (i) => i.name, sub: (i) => i.type,
    fields: [
      { name: 'name', label: 'Name', required: true },
      { name: 'type', label: 'Type', type: 'select', options: SPOT_TYPES, required: true },
      { name: 'description', label: 'Short description', type: 'textarea', rows: 2 },
      { name: 'image', label: 'Image URL', type: 'image' },
      { name: 'mapX', label: 'Map X (pin position)', type: 'number', required: true, hint: 'Copy from a nearby spot, then adjust' },
      { name: 'mapY', label: 'Map Y (pin position)', type: 'number', required: true },
      { name: 'details', label: '"Read more" text', type: 'textarea', rows: 5, hint: 'Leave a blank line between paragraphs' },
    ],
  },
  {
    key: 'popularAreas', label: 'Popular areas', title: (i) => i.name, sub: (i) => i.category || i.highlight,
    fields: [
      { name: 'name', label: 'Name', required: true },
      { name: 'category', label: 'Category (for the filter)', type: 'select', options: ['', ...SPOT_TYPES] },
      { name: 'highlight', label: 'Highlight (one line on the photo)' },
      { name: 'description', label: 'Short description', type: 'textarea', rows: 2 },
      { name: 'image', label: 'Image URL', type: 'image' },
      { name: 'details', label: '"Read more" text', type: 'textarea', rows: 5 },
    ],
  },
  {
    key: 'routes', label: 'Routes & cost', title: (i) => `${i.from} → ${i.to}`, sub: (i) => `${i.type} · ${i.costUSD || ''}`,
    fields: [
      { name: 'from', label: 'From', required: true },
      { name: 'to', label: 'To', required: true },
      { name: 'type', label: 'Transport', type: 'select', options: ['road', 'air', 'boat'], required: true },
      { name: 'distance', label: 'Distance', placeholder: '270 km' },
      { name: 'duration', label: 'Duration', placeholder: '4–5 hours' },
      { name: 'costUSD', label: 'Estimated cost', placeholder: '৳700–1,600' },
      { name: 'notes', label: 'Notes', type: 'textarea', rows: 2 },
    ],
  },
  {
    key: 'restaurants', label: 'Restaurants', title: (i) => i.name, sub: (i) => `${i.cuisine || ''} · ${i.priceRange || ''}`,
    fields: [
      { name: 'name', label: 'Name', required: true },
      { name: 'cuisine', label: 'Cuisine' },
      { name: 'priceRange', label: 'Price range', type: 'select', options: ['$', '$$', '$$$'] },
      { name: 'rating', label: 'Rating (0–5)', type: 'number', step: 0.1, min: 0, max: 5 },
      { name: 'speciality', label: 'Speciality' },
      { name: 'location', label: 'Location' },
      { name: 'tags', label: 'Tags (comma separated) — used by the AI dining assistant', type: 'tags', placeholder: 'halal, seafood, family-friendly, street-food' },
    ],
  },
  {
    key: 'activities', label: 'Activities', title: (i) => `${i.icon ? i.icon + ' ' : ''}${i.name}`, sub: (i) => `${i.category} · ${i.difficulty || ''}`,
    fields: [
      { name: 'name', label: 'Name', required: true },
      { name: 'category', label: 'Category', type: 'select', options: ['adventure', 'cultural', 'nature', 'water', 'wellness'], required: true },
      { name: 'difficulty', label: 'Difficulty', type: 'select', options: ['Easy', 'Moderate', 'Hard'] },
      { name: 'duration', label: 'Duration', placeholder: '2 hours' },
      { name: 'costUSD', label: 'Cost', placeholder: '৳1,500' },
      { name: 'icon', label: 'Icon (emoji, optional)', placeholder: '🛶' },
      { name: 'description', label: 'Description', type: 'textarea', rows: 3 },
    ],
  },
  {
    key: 'facilities', label: 'Facilities', title: (i) => i.name, sub: (i) => i.type,
    fields: [
      { name: 'name', label: 'Name', required: true },
      { name: 'type', label: 'Type', type: 'select', options: ['washroom', 'religious', 'medical', 'information', 'wellness'], required: true },
      { name: 'location', label: 'Location' },
      { name: 'cost', label: 'Cost', placeholder: 'Free' },
      { name: 'notes', label: 'Notes', type: 'textarea', rows: 2 },
    ],
  },
];

const GENERAL_FIELDS = [
  { name: 'name', label: 'Name', required: true },
  { name: 'tagline', label: 'Tagline' },
  { name: 'description', label: 'Description', type: 'textarea', rows: 5, required: true },
  { name: 'capital', label: 'Capital' },
  { name: 'area', label: 'Area', placeholder: '22,285 km²' },
  { name: 'population', label: 'Population', placeholder: '17.4 million' },
  { name: 'elevation', label: 'Elevation', placeholder: '0–12m' },
  { name: 'tags', label: 'Tags (comma separated)', type: 'tags' },
  { name: 'mapColor', label: 'Accent colour', type: 'color' },
  { name: 'order', label: 'Order on the Divisions page', type: 'number' },
  { name: 'heroImage', label: 'Hero image URL (big photo at the top)', type: 'image' },
  { name: 'cardImage', label: 'Card image URL (Divisions page)', type: 'image' },
  { name: 'isPublished', label: 'Published (visible on the website)', type: 'checkbox' },
];

// ───────── small UI helpers ─────────
const input = 'w-full border border-mist rounded-lg px-3 py-2 text-sm bg-cream focus:outline-none focus:border-forest';
const Btn = ({ tone = 'dark', className = '', ...p }) => {
  const tones = {
    dark: 'bg-forest text-cream hover:bg-forest-light',
    earth: 'bg-earth text-cream hover:bg-earth-light',
    ghost: 'border border-mist text-bark/70 hover:border-forest hover:text-forest',
    danger: 'border border-red-200 text-red-700 hover:bg-red-50',
  };
  return <button {...p} className={`px-4 py-2 rounded-full text-xs font-semibold disabled:opacity-50 ${tones[tone]} ${className}`} />;
};

function Field({ field, value, onChange }) {
  const { name, label, type, options, rows, hint, placeholder, step, min, max, required } = field;
  const set = (v) => onChange(name, v);
  let control;
  if (type === 'textarea') control = <textarea rows={rows || 3} value={value ?? ''} placeholder={placeholder} onChange={(e) => set(e.target.value)} className={input} />;
  else if (type === 'select') control = (
    <select value={value ?? ''} onChange={(e) => set(e.target.value)} className={input} required={required}>
      {!required && !options.includes('') && <option value="">—</option>}
      {options.map((o) => <option key={o} value={o}>{o || '— none —'}</option>)}
    </select>
  );
  else if (type === 'number') control = <input type="number" value={value ?? ''} step={step || 1} min={min} max={max} onChange={(e) => set(e.target.value === '' ? '' : Number(e.target.value))} className={input} required={required} />;
  else if (type === 'checkbox') control = (
    <label className="flex items-center gap-2 text-sm cursor-pointer">
      <input type="checkbox" checked={!!value} onChange={(e) => set(e.target.checked)} className="w-4 h-4 accent-[#1e3d28]" />
      {value ? 'Yes — shown on the website' : 'No — shown as "Coming soon"'}
    </label>
  );
  else if (type === 'color') control = (
    <div className="flex items-center gap-3">
      <input type="color" value={value || '#1e3d28'} onChange={(e) => set(e.target.value)} className="w-12 h-9 rounded border border-mist bg-cream" />
      <input value={value || ''} onChange={(e) => set(e.target.value)} className={input} />
    </div>
  );
  else if (type === 'tags') control = <input value={Array.isArray(value) ? value.join(', ') : value || ''} onChange={(e) => set(e.target.value)} className={input} />;
  else control = <input value={value ?? ''} placeholder={placeholder} onChange={(e) => set(e.target.value)} className={input} required={required} />;

  return (
    <div className={type === 'textarea' || type === 'image' ? 'sm:col-span-2' : ''}>
      <label className="block text-xs font-semibold text-bark/60 mb-1">{label}{required && <span className="text-earth"> *</span>}</label>
      {type === 'image' ? <ImageInput value={value} onChange={set} /> : control}
      {hint && <p className="text-[11px] text-bark/40 mt-1">{hint}</p>}
    </div>
  );
}

// Image field: paste a link OR upload a file from the computer
function ImageInput({ value, onChange }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const pick = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = ''; // allow picking the same file again
    if (!file) return;
    setBusy(true); setError('');
    try { onChange(await uploadImage(file)); }
    catch (err) { setError(err.message); }
    finally { setBusy(false); }
  };
  return (
    <div>
      <div className="flex gap-3 items-start">
        <input value={value ?? ''} placeholder="https://… or upload →" onChange={(e) => onChange(e.target.value)} className={input} />
        <label className={`px-4 py-2 rounded-full text-xs font-semibold whitespace-nowrap cursor-pointer border border-mist hover:border-forest ${busy ? 'opacity-50 pointer-events-none' : ''}`}>
          {busy ? 'Uploading…' : '⬆ Upload'}
          <input type="file" accept="image/jpeg,image/png,image/webp,image/gif,image/avif" onChange={pick} className="hidden" />
        </label>
        {value && <img src={value} alt="" className="w-20 h-14 object-cover rounded-lg border border-mist flex-shrink-0" onError={(e) => { e.currentTarget.style.opacity = 0.2; }} />}
      </div>
      {error && <p className="text-[11px] text-red-700 mt-1">{error}</p>}
    </div>
  );
}

// Strip Mongo fields and empty strings for numbers before sending
const clean = (obj, fields) => {
  const out = {};
  for (const f of fields) {
    let v = obj[f.name];
    if (f.type === 'tags') v = (Array.isArray(v) ? v : String(v || '').split(',')).map((t) => t.trim()).filter(Boolean);
    if (f.type === 'number' && (v === '' || v === undefined)) continue;
    if (v !== undefined) out[f.name] = v;
  }
  return out;
};

// ───────── one section (list + add/edit form) ─────────
function SectionEditor({ division, section, onSaved }) {
  const items = division[section.key] || [];
  const [editing, setEditing] = useState(null); // null | 'new' | item._id
  const [form, setForm] = useState({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const open = (item) => {
    setError('');
    if (item === 'new') {
      const blank = Object.fromEntries(section.fields.map((f) => [f.name, f.type === 'select' && f.required ? f.options[0] : '']));
      setForm(blank);
      setEditing('new');
    } else {
      setForm({ ...item });
      setEditing(item._id);
    }
  };

  const save = async (e) => {
    e.preventDefault();
    setBusy(true); setError('');
    try {
      const body = clean(form, section.fields);
      if (editing === 'new') await api(`/divisions/${division.id}/${section.key}`, { method: 'POST', body });
      else await api(`/divisions/${division.id}/${section.key}/${editing}`, { method: 'PUT', body });
      setEditing(null);
      await onSaved();
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  };

  const remove = async (item) => {
    if (!window.confirm(`Delete "${section.title(item)}"?`)) return;
    try {
      await api(`/divisions/${division.id}/${section.key}/${item._id}`, { method: 'DELETE' });
      await onSaved();
    } catch (err) { alert(err.message); }
  };

  const formUi = (
    <form onSubmit={save} className="p-5 bg-cream-dark/60 border-y border-mist/60 space-y-4">
      <div className="grid sm:grid-cols-2 gap-4">
        {section.fields.map((f) => <Field key={f.name} field={f} value={form[f.name]} onChange={(k, v) => setForm((s) => ({ ...s, [k]: v }))} />)}
      </div>
      {error && <p className="text-sm text-red-700">{error}</p>}
      <div className="flex gap-2">
        <Btn type="submit" disabled={busy}>{busy ? 'Saving…' : editing === 'new' ? 'Add' : 'Save changes'}</Btn>
        <Btn type="button" tone="ghost" onClick={() => setEditing(null)}>Cancel</Btn>
      </div>
    </form>
  );

  return (
    <div>
      <div className="px-5 py-3 flex items-center justify-between border-b border-mist/50">
        <p className="text-sm text-bark/60">{items.length} item{items.length === 1 ? '' : 's'}</p>
        {editing !== 'new' && <Btn tone="earth" onClick={() => open('new')}>+ Add {section.label.toLowerCase().replace(/s$/, '').replace(/ & cost$/, '')}</Btn>}
      </div>
      {editing === 'new' && formUi}
      {items.length === 0 && editing !== 'new' && <p className="p-8 text-center text-sm text-bark/50">Nothing here yet.</p>}
      {items.map((item) => (
        <div key={item._id} className="border-b border-mist/40 last:border-0">
          <div className="px-5 py-3 flex items-center gap-4">
            {item.image && <img src={item.image} alt="" className="w-14 h-10 object-cover rounded-md border border-mist flex-shrink-0" />}
            <div className="min-w-0 flex-1">
              <p className="font-semibold text-forest text-sm truncate">{section.title(item)}</p>
              <p className="text-xs text-bark/50 truncate capitalize">{section.sub(item)}</p>
            </div>
            <Btn tone="ghost" onClick={() => (editing === item._id ? setEditing(null) : open(item))}>{editing === item._id ? 'Close' : 'Edit'}</Btn>
            <Btn tone="danger" onClick={() => remove(item)}>Delete</Btn>
          </div>
          {editing === item._id && formUi}
        </div>
      ))}
    </div>
  );
}

// ───────── general info form ─────────
function GeneralEditor({ division, onSaved }) {
  const [form, setForm] = useState(division);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  useEffect(() => { setForm(division); setMsg(''); }, [division]);

  const save = async (e) => {
    e.preventDefault();
    setBusy(true); setMsg('');
    try {
      await api(`/divisions/${division.id}`, { method: 'PUT', body: clean(form, GENERAL_FIELDS) });
      await onSaved();
      setMsg('✅ Saved — the website shows the change immediately');
    } catch (err) { setMsg(`❌ ${err.message}`); }
    finally { setBusy(false); }
  };

  return (
    <form onSubmit={save} className="p-5 space-y-4">
      <div className="grid sm:grid-cols-2 gap-4">
        {GENERAL_FIELDS.map((f) => <Field key={f.name} field={f} value={form[f.name]} onChange={(k, v) => setForm((s) => ({ ...s, [k]: v }))} />)}
      </div>
      <div className="flex items-center gap-3">
        <Btn type="submit" disabled={busy}>{busy ? 'Saving…' : 'Save general info'}</Btn>
        {msg && <span className="text-sm">{msg}</span>}
      </div>
    </form>
  );
}

// ───────── main editor ─────────
export default function DivisionEditor() {
  const [list, setList] = useState([]);
  const [selectedId, setSelectedId] = useState('');
  const [division, setDivision] = useState(null);
  const [tab, setTab] = useState('general');
  const [error, setError] = useState('');
  const [creating, setCreating] = useState(false);
  const [importing, setImporting] = useState(false);
  const [newDiv, setNewDiv] = useState({ id: '', name: '', description: '' });

  const loadList = () =>
    api('/divisions').then((d) => {
      setList(d);
      if (!selectedId && d.length) setSelectedId(d[0].id);
    }).catch((e) => setError(e.message));

  const loadDivision = (id = selectedId) =>
    id ? api(`/divisions/${id}/full`).then(setDivision).catch((e) => setError(e.message)) : Promise.resolve();

  useEffect(() => { loadList(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { setDivision(null); loadDivision(selectedId); }, [selectedId]); // eslint-disable-line react-hooks/exhaustive-deps

  const refresh = async () => { await loadDivision(); await loadList(); };

  const createDivision = async (e) => {
    e.preventDefault();
    try {
      const id = newDiv.id.trim().toLowerCase();
      await api('/divisions', { method: 'POST', body: { ...newDiv, id, isPublished: false } });
      setCreating(false);
      setNewDiv({ id: '', name: '', description: '' });
      await loadList();
      setSelectedId(id);
    } catch (err) { alert(err.message); }
  };

  const deleteDivision = async () => {
    if (!window.confirm(`Delete the whole "${division.name}" division? This cannot be undone.`)) return;
    try {
      await api(`/divisions/${division.id}`, { method: 'DELETE' });
      setSelectedId('');
      setDivision(null);
      const d = await api('/divisions');
      setList(d);
      if (d.length) setSelectedId(d[0].id);
    } catch (err) { alert(err.message); }
  };

  const section = SECTIONS.find((s) => s.key === tab);

  return (
    <section className="bg-fog border border-mist/60 rounded-2xl overflow-hidden">
      {/* division picker */}
      <div className="px-5 py-4 border-b border-mist/50 flex flex-wrap items-center gap-2">
        {list.map((d) => (
          <button key={d.id} onClick={() => setSelectedId(d.id)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border ${selectedId === d.id ? 'bg-forest text-cream border-forest' : 'bg-cream border-mist text-bark/60 hover:border-forest'}`}>
            {d.name.replace(/\s*Division$/i, '')}{!d.isPublished && ' (hidden)'}
          </button>
        ))}
        <Btn tone="ghost" onClick={() => setCreating(!creating)}>{creating ? 'Cancel' : '+ New division'}</Btn>
        <Btn tone="earth" onClick={() => setImporting(!importing)}>⬆ Import restaurants (CSV)</Btn>
      </div>

      {importing && <RestaurantImport onClose={() => setImporting(false)} onDone={() => { refresh(); setTab('restaurants'); }} />}

      {creating && (
        <form onSubmit={createDivision} className="p-5 bg-cream-dark/60 border-b border-mist/60 grid sm:grid-cols-3 gap-3 items-end">
          <div><label className="block text-xs font-semibold text-bark/60 mb-1">ID (lowercase, e.g. "cumilla")</label><input required pattern="[a-z][a-z0-9-]*" value={newDiv.id} onChange={(e) => setNewDiv({ ...newDiv, id: e.target.value })} className={input} /></div>
          <div><label className="block text-xs font-semibold text-bark/60 mb-1">Name</label><input required value={newDiv.name} onChange={(e) => setNewDiv({ ...newDiv, name: e.target.value })} className={input} /></div>
          <div><label className="block text-xs font-semibold text-bark/60 mb-1">Description</label><input required value={newDiv.description} onChange={(e) => setNewDiv({ ...newDiv, description: e.target.value })} className={input} /></div>
          <div className="sm:col-span-3"><Btn type="submit">Create (hidden until you publish it)</Btn></div>
        </form>
      )}

      {error && <p className="p-5 text-sm text-red-700">{error}</p>}
      {!division ? <p className="p-8 text-center text-sm text-bark/50">Loading…</p> : (
        <>
          {/* section tabs */}
          <div className="px-5 pt-4 flex flex-wrap gap-1 border-b border-mist/50">
            {[{ key: 'general', label: 'General info' }, ...SECTIONS].map((s) => (
              <button key={s.key} onClick={() => setTab(s.key)}
                className={`px-3.5 py-2 text-xs font-semibold rounded-t-lg border-b-2 -mb-px ${tab === s.key ? 'border-earth text-forest' : 'border-transparent text-bark/50 hover:text-forest'}`}>
                {s.label}{s.key !== 'general' && <span className="ml-1 text-bark/40">{(division[s.key] || []).length}</span>}
              </button>
            ))}
          </div>

          {tab === 'general'
            ? <GeneralEditor division={division} onSaved={refresh} />
            : <SectionEditor key={`${division.id}-${tab}`} division={division} section={section} onSaved={refresh} />}

          <div className="px-5 py-4 border-t border-mist/50 flex justify-between items-center">
            <p className="text-xs text-bark/40">Changes are saved to MongoDB and appear on the website straight away.</p>
            <Btn tone="danger" onClick={deleteDivision}>Delete division</Btn>
          </div>
        </>
      )}
    </section>
  );
}
