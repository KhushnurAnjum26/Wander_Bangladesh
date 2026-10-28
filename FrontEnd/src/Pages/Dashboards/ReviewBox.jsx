import { useEffect, useState } from 'react';
import { api } from '../../config/api';

// Shown inside a completed package booking. Lets the traveller add / edit / delete one review.
export default function ReviewBox({ packageId, completed = true }) {
  const [mine, setMine] = useState(null);      // existing review or null
  const [loading, setLoading] = useState(true);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState({ type: '', text: '' });

  const load = async () => {
    try {
      const list = await api('/reviews/my');
      const found = (list || []).find((r) => String(r.package?._id || r.package) === String(packageId));
      setMine(found || null);
      if (found) { setRating(found.rating); setComment(found.comment || ''); }
    } catch (e) { setMsg({ type: 'err', text: e.message }); }
    setLoading(false);
  };
  useEffect(() => { load(); }, [packageId]); // eslint-disable-line

  const submit = async () => {
    setBusy(true); setMsg({ type: '', text: '' });
    try {
      if (mine) await api(`/reviews/${mine._id}`, { method: 'PUT', body: { rating, comment } });
      else await api('/reviews', { method: 'POST', body: { packageId, rating, comment } });
      setEditing(false);
      setMsg({ type: 'ok', text: mine ? 'Review updated.' : 'Thanks for your review!' });
      await load();
    } catch (e) { setMsg({ type: 'err', text: e.message }); }
    setBusy(false);
  };

  const remove = async () => {
    setBusy(true);
    try {
      await api(`/reviews/${mine._id}`, { method: 'DELETE' });
      setMine(null); setRating(5); setComment(''); setMsg({ type: 'ok', text: 'Review deleted.' });
    } catch (e) { setMsg({ type: 'err', text: e.message }); }
    setBusy(false);
  };

  if (loading) return null;

  // Trip not finished yet: show the box, but locked
  if (!completed && !mine) {
    return (
      <div className="bg-fog border border-mist/60 rounded-2xl p-6">
        <h3 className="font-semibold text-forest">Your review</h3>
        <p className="text-sm text-bark/60 mt-2">You can review this package after your trip is completed.</p>
      </div>
    );
  }

  const stars = (value, onPick) => (
    <div className="flex gap-1">
      {[1, 2, 3, 4, 5].map((n) => (
        <button key={n} type="button" disabled={!onPick} onClick={() => onPick?.(n)}
          className={`text-2xl leading-none ${n <= value ? 'text-earth' : 'text-bark/20'}`}>★</button>
      ))}
    </div>
  );

  return (
    <div className="bg-fog border border-mist/60 rounded-2xl p-6">
      <h3 className="font-semibold text-forest">Your review</h3>

      {mine && !editing ? (
        <div className="mt-3">
          {stars(mine.rating)}
          {mine.comment && <p className="text-sm text-bark/70 mt-2">{mine.comment}</p>}
          <div className="flex gap-4 mt-4 text-sm font-semibold">
            <button onClick={() => setEditing(true)} className="text-earth">Edit</button>
            <button disabled={busy} onClick={remove} className="text-bark/50">Delete</button>
          </div>
        </div>
      ) : (
        <div className="mt-3 space-y-3">
          {stars(rating, setRating)}
          <textarea value={comment} onChange={(e) => setComment(e.target.value)} maxLength={1000} rows={3}
            placeholder="How was your trip?"
            className="w-full rounded-xl border border-mist/60 bg-white/60 p-3 text-sm outline-none" />
          <div className="flex gap-3">
            <button disabled={busy} onClick={submit}
              className="px-5 py-2.5 rounded-xl bg-earth text-cream text-sm font-semibold disabled:opacity-50">
              {mine ? 'Save changes' : 'Submit review'}
            </button>
            {editing && <button onClick={() => { setEditing(false); setRating(mine.rating); setComment(mine.comment || ''); }} className="text-sm text-bark/50">Cancel</button>}
          </div>
        </div>
      )}

      {msg.text && <p className={`text-xs mt-3 ${msg.type === 'err' ? 'text-red-600' : 'text-forest'}`}>{msg.text}</p>}
    </div>
  );
}