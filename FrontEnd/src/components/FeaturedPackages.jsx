import { useState, useEffect } from 'react';
import { api } from '../config/api';
import PackageCard from './PackageCard';

// Small strip on the Home page: the 3 newest packages. Hides itself if there are none.
export default function FeaturedPackages({ onNavigate, onOpenPackage }) {
  const [packages, setPackages] = useState([]);

  useEffect(() => {
    api('/packages', { auth: false })
      .then((data) => setPackages(Array.isArray(data) ? data.slice(0, 3) : []))
      .catch(() => {});
  }, []);

  if (!packages.length) return null;

  return (
    <section className="bg-cream-dark py-20">
      <div className="max-w-7xl mx-auto px-6">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-10">
          <div>
            <p className="text-earth text-sm font-semibold tracking-widest uppercase mb-2">Ready-made trips</p>
            <h2 className="font-display text-4xl text-forest">Featured packages</h2>
          </div>
          <button onClick={() => onNavigate('packages')} className="px-6 py-3 rounded-full border border-forest text-forest font-medium hover:bg-forest hover:text-cream transition-colors">
            See all packages
          </button>
        </div>
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
          {packages.map((p) => <PackageCard key={p._id} pkg={p} onOpen={onOpenPackage} />)}
        </div>
      </div>
    </section>
  );
}
