import { useContactInfo } from '../config/useContactInfo';

/** Small "need help?" band. Drop it at the bottom of any page. */
export default function ContactStrip({ onNavigate, title = 'Need help planning your trip?' }) {
  const CONTACT = useContactInfo();
  return (
    <section className="bg-forest text-cream">
      <div className="max-w-7xl mx-auto px-6 py-10 flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="text-center md:text-left">
          <h3 className="font-display text-2xl font-light">{title}</h3>
          <p className="text-sm text-[#c8d4c0] mt-1">
            Talk to our team - we reply within a day.
          </p>
        </div>
        <div className="flex flex-wrap justify-center gap-3 text-sm">
          <a href={`mailto:${CONTACT.email}`} className="px-5 py-2.5 rounded-full border border-cream/40 hover:bg-cream/10 transition-colors">
            {CONTACT.email}
          </a>
          <a href={`tel:${CONTACT.phone.replace(/[^+\d]/g, '')}`} className="px-5 py-2.5 rounded-full border border-cream/40 hover:bg-cream/10 transition-colors">
            {CONTACT.phone}
          </a>
          <button onClick={() => onNavigate('contact')} className="px-5 py-2.5 rounded-full bg-earth font-semibold hover:bg-earth-light transition-colors">
            Contact us
          </button>
        </div>
      </div>
    </section>
  );
}
