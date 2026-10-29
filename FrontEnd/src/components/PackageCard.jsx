// One tour package card. Used on the Packages page and on the Home page.
export const money = (n) => `৳${Number(n || 0).toLocaleString('en-US')}`;
export const cap = (s = '') => s.charAt(0).toUpperCase() + s.slice(1);

export default function PackageCard({ pkg, onOpen }) {
  const photo = pkg.images?.[0];
  return (
    <button
      onClick={() => onOpen(pkg._id)}
      className="group text-left bg-white rounded-3xl overflow-hidden border border-mist/60 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 flex flex-col"
    >
      <div className="relative h-52 bg-forest overflow-hidden">
        {photo ? (
          <img src={photo} alt={pkg.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-linear-to-br from-forest to-forest-light text-cream/80 font-display text-2xl">
            {cap(pkg.division)}
          </div>
        )}
        {pkg.category && (
          <span className="absolute top-4 left-4 bg-cream/95 text-forest text-sm font-medium px-3 py-1 rounded-full">
            {cap(pkg.category)}
          </span>
        )}
      </div>

      <div className="p-6 flex flex-col gap-3 flex-1">
        <p className="text-earth text-sm font-semibold tracking-widest uppercase">{cap(pkg.division)}</p>
        <h3 className="font-display text-2xl text-forest leading-snug">{pkg.title}</h3>
        <p className="text-bark/70 text-base">
          {pkg.durationDays} {pkg.durationDays === 1 ? 'day' : 'days'} · up to {pkg.maxPeople} people
        </p>
        {pkg.agency?.name && <p className="text-bark/60 text-sm">by {pkg.agency.name}</p>}

        <div className="mt-auto pt-4 flex items-end justify-between border-t border-mist/50">
          <div>
            <p className="text-bark/60 text-sm">From</p>
            <p className="font-display text-2xl text-forest">{money(pkg.price)}<span className="text-base text-bark/60 font-body"> / person</span></p>
          </div>
          <span className="px-4 py-2 rounded-full bg-earth text-cream text-sm font-medium group-hover:bg-earth-dark transition-colors">View tour</span>
        </div>
      </div>
    </button>
  );
}
