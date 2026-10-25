import Setting from '../Models/Setting.js';

// Defaults used until an admin saves a value in Settings
const DEFAULTS = {
  commissionRate: Number(process.env.COMMISSION_RATE ?? 0.1), // 0.1 = 10%
};

let cache = null;
let cachedAt = 0;

export async function getSettings() {
  if (cache && Date.now() - cachedAt < 30_000) return cache;
  const docs = await Setting.find({ key: { $in: Object.keys(DEFAULTS) } });
  cache = { ...DEFAULTS, ...Object.fromEntries(docs.map((d) => [d.key, d.value])) };
  cachedAt = Date.now();
  return cache;
}

export async function saveSettings(values) {
  for (const [key, value] of Object.entries(values)) {
    if (!(key in DEFAULTS)) continue;
    await Setting.updateOne({ key }, { $set: { value } }, { upsert: true });
  }
  cache = null; // force reload
  return getSettings();
}

export const getCommissionRate = async () => (await getSettings()).commissionRate;
