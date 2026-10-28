import { useEffect, useState } from 'react';
import { api } from './api';
import { CONTACT } from './contact';

// Contact details come from the database (admins edit them in the Admin dashboard).
// contact.js is only the fallback while loading or if the server is offline.
let cache = null;
export const clearContactInfoCache = () => { cache = null; };

export function useContactInfo() {
  const [info, setInfo] = useState(cache || CONTACT);
  useEffect(() => {
    if (cache) return;
    api('/contact/info', { auth: false })
      .then((d) => { cache = { ...CONTACT, ...d }; setInfo(cache); })
      .catch(() => {});
  }, []);
  return info;
}
