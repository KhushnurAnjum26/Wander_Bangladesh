import { useEffect, useState } from 'react';
import { api } from '../config/api';
import { divisions as localDivisions } from '../data/bangladesh';
import { khulna } from '../data/divisions/khulna';
import { rajshahi } from '../data/divisions/rajshahi';
import { rangpur } from '../data/divisions/rangpur';

// One page design for all 8 divisions (based on the Khulna layout)
import DivisionOverview from './divisions/shared/DivisionOverview';
import DivisionMap from './divisions/shared/DivisionMap';
import DivisionTravel from './divisions/shared/DivisionTravel';
import DivisionExperience from './divisions/shared/DivisionExperience';

// Used only when the backend is offline
const LOCAL = { khulna, rajshahi, rangpur };

export default function DivisionPage({ divisionId, onNavigate }) {
  const [division, setDivision] = useState(null);
  const [status, setStatus] = useState('loading'); // loading | ready | missing

  useEffect(() => {
    let cancelled = false;
    setStatus('loading');
    api(`/divisions/${divisionId}`, { auth: false })
      .then((data) => { if (!cancelled) { setDivision(data); setStatus('ready'); } })
      .catch((err) => {
        if (cancelled) return;
        console.warn(`Division "${divisionId}" from local data:`, err.message);
        const local = LOCAL[divisionId] || localDivisions.find((d) => d.id === divisionId);
        setDivision(local || null);
        setStatus(local ? 'ready' : 'missing');
      });
    return () => { cancelled = true; };
  }, [divisionId]);

  if (status === 'loading') {
    return (
      <div className="min-h-screen bg-[#f5ede0] flex items-center justify-center text-[#6a5a48]">
        Loading division…
      </div>
    );
  }

  if (status === 'missing') {
    return (
      <div className="min-h-screen bg-[#f5ede0] flex flex-col items-center justify-center gap-4 text-[#4a3a28]">
        <p className="font-display text-2xl text-[#1e3d28]">This division page is coming soon</p>
        <button onClick={() => onNavigate('divisions')} className="px-5 py-2.5 rounded-full bg-[#1e3d28] text-[#f5ede0] text-sm font-semibold">
          ← Back to all divisions
        </button>
      </div>
    );
  }

  return (
    <div className="bg-[#f5ede0] pt-16">
      <DivisionOverview division={division} onNavigate={onNavigate} />
      <DivisionMap division={division} />
      <DivisionTravel division={division} />
      <DivisionExperience division={division} />
    </div>
  );
}
