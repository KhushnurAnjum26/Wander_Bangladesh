import { useEffect, useState } from 'react';
import { api } from '../config/api';
import { useContactInfo } from '../config/useContactInfo';

const Card = ({ icon, label, children }) => (
  <div className="bg-cream-dark border border-[#d4c8b8] rounded-2xl p-5 flex gap-4">
    <div className="w-10 h-10 shrink-0 rounded-full bg-forest text-cream flex items-center justify-center">{icon}</div>
    <div>
      <p className="text-xs font-semibold tracking-[0.15em] uppercase text-[#8a7a68] mb-1">{label}</p>
      <div className="text-bark text-sm leading-relaxed">{children}</div>
    </div>
  </div>
);
const I = (d) => (
  <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>
);

export default function Contact({ onNavigate, user }) {
  const CONTACT = useContactInfo();
  const [form, setForm] = useState({ name: user?.name || '', email: user?.email || '', subject: '', message: '' });
  const [status, setStatus] = useState({ state: 'idle', text: '' }); // idle | sending | sent | error
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setStatus({ state: 'sending', text: '' });
    try {
      await api('/contact', { method: 'POST', body: form });
      setStatus({ state: 'sent', text: 'Thank you! Your message has been sent - we will reply by email.' });
      setForm((f) => ({ ...f, subject: '', message: '' }));
    } catch (err) {
      setStatus({ state: 'error', text: err.message || 'Could not send your message. Please try again.' });
    }
  };
  const input = 'w-full rounded-xl border border-mist bg-white/70 px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-earth/50';

  return (
    <div className="min-h-screen bg-cream pt-16">
      <div className="bg-forest text-cream py-16 md:py-20 px-6">
        <div className="max-w-7xl mx-auto">
          <p className="text-earth text-xs font-semibold tracking-[0.2em] uppercase mb-3">Contact</p>
          <h1 className="font-display text-4xl md:text-6xl font-light mb-4">We'd love to hear from you</h1>
          <p className="text-[#c8d4c0] text-lg max-w-xl">Questions about a tour, a booking or becoming a partner agency? Reach out any time.</p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 py-12 grid lg:grid-cols-[380px_1fr] gap-10">
        <div className="space-y-4">
          <Card label="Email" icon={I('M4 6h16v12H4zM4 7l8 6 8-6')}>
            <a className="hover:text-earth" href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a>
          </Card>
          <Card label="Phone" icon={I('M5 4h4l2 5-2.5 1.5a11 11 0 005 5L15 13l5 2v4a2 2 0 01-2 2A16 16 0 013 6a2 2 0 012-2z')}>
            <a className="hover:text-earth" href={`tel:${CONTACT.phone.replace(/[^+\d]/g, '')}`}>{CONTACT.phone}</a>
            {CONTACT.whatsapp && (
              <div><a className="text-earth font-medium hover:underline" target="_blank" rel="noreferrer" href={`https://wa.me/${CONTACT.whatsapp}`}>Chat on WhatsApp</a></div>
            )}
          </Card>
          <Card label="Office" icon={I('M12 21s7-6.2 7-11a7 7 0 10-14 0c0 4.8 7 11 7 11zM12 12a2 2 0 100-4 2 2 0 000 4z')}>
            {CONTACT.address}
          </Card>
          <Card label="Hours" icon={I('M12 7v5l3 2M12 21a9 9 0 100-18 9 9 0 000 18z')}>
            {CONTACT.hours}
          </Card>
        </div>

        <form onSubmit={submit} className="bg-cream-dark border border-[#d4c8b8] rounded-2xl p-6 md:p-8 space-y-4 self-start">
          <h2 className="font-display text-2xl text-forest">Send us a message</h2>
          <div className="grid sm:grid-cols-2 gap-4">
            <input required className={input} placeholder="Your name" value={form.name} onChange={set('name')} />
            <input required type="email" className={input} placeholder="Your email" value={form.email} onChange={set('email')} />
          </div>
          <input className={input} placeholder="Subject" value={form.subject} onChange={set('subject')} />
          <textarea required rows={6} className={input} placeholder="How can we help?" value={form.message} onChange={set('message')} />
          <div className="flex items-center gap-4">
            <button disabled={status.state === 'sending'} className="px-7 py-3 rounded-full bg-earth text-cream text-sm font-semibold hover:bg-earth-light transition-colors disabled:opacity-60">
              {status.state === 'sending' ? 'Sending...' : 'Send message'}
            </button>
            {status.text && (
              <span className={`text-sm ${status.state === 'error' ? 'text-red-700' : 'text-forest'}`}>{status.text}</span>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
