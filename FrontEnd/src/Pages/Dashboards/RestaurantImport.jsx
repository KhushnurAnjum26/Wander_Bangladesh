import { useState } from 'react';

// Admin: bulk-add restaurants from a CSV (Excel / Google Sheets → Download as CSV)
const TEMPLATE = [
  'division,name,cuisine,priceRange,rating,speciality,location,tags',
  'khulna,Rupsha Halal Kitchen,Bengali,$,4.5,"Hilsa curry and bhorta",Rupsha riverside,"halal, family-friendly"',
  'sylhet,Panshi Restaurant,Bengali,$,4.4,Bhuna khichuri,Zindabazar,"halal, budget"',
  "chattogram,Coxs Seafood Grill,Seafood,$$,4.2,Grilled lobster and crab,Kolatoli beach road,\"seafood, family-friendly\"",
].join('\r\n');

async function send(file, dryRun) {
  const form = new FormData();
  form.append('file', file);
  form.append('dryRun', String(dryRun));
  const res = await fetch('/api/admin/import/restaurants', {
    method: 'POST',
    headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
    body: form,
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.message || 'Import failed');
  return json.data;
}

export default function RestaurantImport({ onDone, onClose }) {
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [done, setDone] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const downloadTemplate = () => {
    const url = URL.createObjectURL(new Blob(['﻿' + TEMPLATE], { type: 'text/csv;charset=utf-8' }));
    const a = Object.assign(document.createElement('a'), { href: url, download: 'restaurants-template.csv' });
    document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url);
  };

  const run = async (dryRun) => {
    if (!file) return;
    setBusy(true); setError('');
    try {
      const data = await send(file, dryRun);
      if (dryRun) setPreview(data);
      else { setDone(data); setPreview(null); onDone?.(); }
    } catch (e) { setError(e.message); }
    finally { setBusy(false); }
  };

  const total = preview ? preview.added + preview.updated : 0;
  const btn = 'px-4 py-2 rounded-full text-xs font-semibold disabled:opacity-50';

  return (
    <div className="px-5 py-5 bg-cream-dark/60 border-b border-mist/60 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-semibold text-forest">Import restaurants from a CSV file</p>
          <p className="text-xs text-bark/60 mt-1 max-w-2xl">
            Fill the template in Excel or Google Sheets, save it as <b>CSV</b>, then upload. Columns: division, name, cuisine,
            priceRange ($ / $$ / $$$), rating (0–5), speciality, location, tags. A restaurant with the same name in the same
            division is <b>updated</b>; new names are <b>added</b>. Nothing is deleted.
          </p>
        </div>
        <button onClick={onClose} className="text-xs text-bark/50 hover:text-forest">✕ Close</button>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <button onClick={downloadTemplate} className={`${btn} border border-mist hover:border-forest`}>⬇ Download template</button>
        <label className={`${btn} border border-mist hover:border-forest cursor-pointer`}>
          {file ? `📄 ${file.name}` : '📂 Choose CSV file'}
          <input type="file" accept=".csv,text/csv" className="hidden"
            onChange={(e) => { setFile(e.target.files?.[0] || null); setPreview(null); setDone(null); setError(''); e.target.value = ''; }} />
        </label>
        <button disabled={!file || busy} onClick={() => run(true)} className={`${btn} bg-forest text-cream`}>{busy && !preview ? 'Checking…' : 'Preview'}</button>
      </div>

      {error && <p className="text-sm text-red-700">❌ {error}</p>}
      {done && (
        <p className="text-sm text-green-800 bg-green-50 border border-green-200 rounded-xl px-4 py-3">
          ✅ Imported: {done.added} added, {done.updated} updated{done.skipped ? `, ${done.skipped} skipped` : ''} — in {done.divisionsTouched.join(', ') || 'no divisions'}.
        </p>
      )}

      {preview && (
        <div className="space-y-3">
          <div className="flex flex-wrap gap-2 text-xs">
            <span className="px-3 py-1 rounded-full bg-green-100 text-green-800 font-semibold">{preview.added} to add</span>
            <span className="px-3 py-1 rounded-full bg-sky-100 text-sky-800 font-semibold">{preview.updated} to update</span>
            {preview.skipped > 0 && <span className="px-3 py-1 rounded-full bg-amber-100 text-amber-800 font-semibold">{preview.skipped} skipped</span>}
            {Object.entries(preview.perDivision).map(([d, c]) => (
              <span key={d} className="px-3 py-1 rounded-full bg-cream border border-mist capitalize">{d}: +{c.added} / ✎{c.updated}</span>
            ))}
          </div>

          {preview.errors.length > 0 && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900 max-h-40 overflow-y-auto">
              <p className="font-semibold mb-1">These rows will be skipped:</p>
              {preview.errors.map((e) => <p key={e.line}>Line {e.line}: {e.message}</p>)}
            </div>
          )}

          {preview.preview.length > 0 && (
            <div className="rounded-xl border border-mist/60 overflow-x-auto bg-cream">
              <table className="w-full text-xs min-w-[640px]">
                <thead className="text-left text-bark/50 uppercase">
                  <tr><th className="px-3 py-2">Line</th><th>Action</th><th>Division</th><th>Name</th><th>Cuisine</th><th>Price</th><th>Rating</th><th>Tags</th></tr>
                </thead>
                <tbody>
                  {preview.preview.map((r) => (
                    <tr key={r.line} className="border-t border-mist/40">
                      <td className="px-3 py-1.5 text-bark/40">{r.line}</td>
                      <td className={r.action === 'add' ? 'text-green-700 font-semibold' : 'text-sky-700 font-semibold'}>{r.action}</td>
                      <td className="capitalize">{r.division}</td>
                      <td className="font-medium text-forest">{r.name}</td>
                      <td>{r.cuisine}</td><td>{r.priceRange}</td><td>{r.rating || '—'}</td>
                      <td className="text-bark/60">{r.tags.join(', ')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {total > preview.preview.length && <p className="px-3 py-2 text-xs text-bark/40">…and {total - preview.preview.length} more</p>}
            </div>
          )}

          <button disabled={busy || total === 0} onClick={() => run(false)} className={`${btn} bg-earth text-cream`}>
            {busy ? 'Importing…' : `Import ${total} restaurant${total === 1 ? '' : 's'}`}
          </button>
        </div>
      )}
    </div>
  );
}
