// AI dining assistant: picks restaurants from OUR database that match a traveller's preferences.
// 1) Rule-based scoring always runs (works with no API key).
// 2) If an AI provider is set in .env (Groq/Gemini are free), the AI chooses the best matches and explains why — only from our list.
import Division from '../../Models/Division.js';
import { ApiError } from '../../Utils/ApiResponse.js';

const PRICE = { $: 1, $$: 2, $$$: 3 };
const words = (s = '') => String(s).toLowerCase().split(/[^a-zঀ-৿]+/).filter((w) => w.length > 2);
const textOf = (r) => `${r.name} ${r.cuisine} ${r.speciality} ${r.location} ${(r.tags || []).join(' ')}`.toLowerCase();

// ───────── 1) rule-based score ─────────
function score(r, p) {
  let s = (r.rating || 0) * 10;
  const text = textOf(r);
  if (p.budget && PRICE[r.priceRange]) {
    const diff = PRICE[r.priceRange] - PRICE[p.budget];
    s += diff === 0 ? 30 : diff < 0 ? 10 : -25 * diff; // over budget hurts most
  }
  if (p.cuisine && text.includes(p.cuisine.toLowerCase())) s += 25;
  for (const d of p.dietary) s += text.includes(d.toLowerCase()) ? 20 : -10;
  if (p.near && String(r.location || '').toLowerCase().includes(p.near.toLowerCase())) s += 15;
  for (const w of words(p.notes)) if (text.includes(w)) s += 5;
  return Math.round(s);
}

function reasonFor(r, p) {
  const bits = [];
  if (p.budget && r.priceRange === p.budget) bits.push('fits your budget');
  if (p.cuisine && textOf(r).includes(p.cuisine.toLowerCase())) bits.push(`serves ${p.cuisine}`);
  const tagHits = (r.tags || []).filter((t) => p.dietary.some((d) => t.toLowerCase().includes(d.toLowerCase())));
  if (tagHits.length) bits.push(tagHits.join(' & '));
  if (r.rating >= 4.3) bits.push(`highly rated (${r.rating}★)`);
  bits.push(`known for ${r.speciality || r.cuisine || 'local food'}`);
  const text = bits.join(', ');
  return text.charAt(0).toUpperCase() + text.slice(1) + '.';
}

// ───────── 2) AI (optional) — choose the provider in .env ─────────
// AI_PROVIDER = groq (free) | gemini (free) | ollama (free, runs on your PC) | anthropic (paid)
const PROVIDERS = {
  groq: { url: 'https://api.groq.com/openai/v1/chat/completions', key: 'GROQ_API_KEY', model: 'llama-3.3-70b-versatile' },
  gemini: { url: 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions', key: 'GEMINI_API_KEY', model: 'gemini-2.5-flash' },
  ollama: { url: `${process.env.OLLAMA_URL || 'http://localhost:11434'}/v1/chat/completions`, key: null, model: 'llama3.2' },
};

const SYSTEM_PROMPT =
  'You recommend restaurants to travellers in Bangladesh. Choose ONLY from the restaurants provided, referring to them by id. ' +
  'Never invent restaurants, dishes, prices or facts that are not in the data. ' +
  'Reply with JSON only, no other text: {"picks":[{"id":0,"reason":"one friendly sentence"}],"tip":"one short local dining tip"}. ' +
  'Return at most 3 picks, best first. If nothing fits well, return the closest matches and say honestly what does not match.';

const activeProvider = () => {
  const name = (process.env.AI_PROVIDER || (process.env.ANTHROPIC_API_KEY ? 'anthropic' : '')).toLowerCase();
  if (name === 'anthropic') return process.env.ANTHROPIC_API_KEY ? 'anthropic' : null;
  const p = PROVIDERS[name];
  if (!p) return null;
  if (p.key && !process.env[p.key]) return null; // no key -> rules only
  return name;
};

async function callModel(provider, userContent) {
  if (provider === 'anthropic') {
    const { default: Anthropic } = await import('@anthropic-ai/sdk');
    const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
    const msg = await client.messages.create({
      model: process.env.AI_MODEL || 'claude-haiku-5-5',
      max_tokens: 700,
      system: SYSTEM_PROMPT,
      messages: [{ role: 'user', content: userContent }],
    });
    return msg.content.filter((b) => b.type === 'text').map((b) => b.text).join('');
  }

  // Groq, Gemini and Ollama all speak the same "OpenAI-compatible" format
  const cfg = PROVIDERS[provider];
  const res = await fetch(cfg.url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(cfg.key && { Authorization: `Bearer ${process.env[cfg.key]}` }) },
    body: JSON.stringify({
      model: process.env.AI_MODEL || cfg.model,
      temperature: 0.4,
      max_tokens: 700,
      messages: [{ role: 'system', content: SYSTEM_PROMPT }, { role: 'user', content: userContent }],
    }),
    signal: AbortSignal.timeout(20000),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`${provider} ${res.status}: ${json.error?.message || JSON.stringify(json).slice(0, 200)}`);
  return json.choices?.[0]?.message?.content || '';
}

async function askAI(restaurants, p, divisionName) {
  const provider = activeProvider();
  if (!provider) return null;

  const list = restaurants.map((r, id) => ({
    id, name: r.name, cuisine: r.cuisine, priceRange: r.priceRange, rating: r.rating,
    speciality: r.speciality, location: r.location, tags: r.tags || [],
  }));
  const text = await callModel(provider, `Division: ${divisionName}\nTraveller preferences: ${JSON.stringify(p)}\nRestaurants: ${JSON.stringify(list)}`);

  const json = JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1));
  const seen = new Set();
  // keep only picks that point to a real restaurant in our list (no made-up places)
  const picks = (json.picks || [])
    .map((x) => ({ ...x, id: Number(x.id) }))
    .filter((x) => Number.isInteger(x.id) && restaurants[x.id] && !seen.has(x.id) && seen.add(x.id))
    .slice(0, 3);
  return picks.length ? { picks, tip: String(json.tip || '').slice(0, 200) } : null;
}

// ───────── main ─────────
export async function recommendRestaurants(body = {}) {
  const p = {
    budget: ['$', '$$', '$$$'].includes(body.budget) ? body.budget : undefined,
    cuisine: String(body.cuisine || '').trim().slice(0, 40),
    dietary: Array.isArray(body.dietary) ? body.dietary.slice(0, 6).map((d) => String(d).slice(0, 30)) : [],
    near: String(body.near || '').trim().slice(0, 60),
    groupSize: Number(body.groupSize) > 0 ? Math.min(Number(body.groupSize), 50) : undefined,
    notes: String(body.notes || '').trim().slice(0, 300), // e.g. "quiet place for a family dinner"
  };

  const division = await Division.findOne({ id: String(body.divisionId || '').toLowerCase(), isPublished: true });
  if (!division) throw new ApiError(404, 'Division not found');
  const restaurants = (division.restaurants || []).map((r) => (typeof r.toObject === 'function' ? r.toObject() : r));
  if (!restaurants.length) return { source: 'none', picks: [], tip: '' };

  const ranked = restaurants.map((r) => ({ r, s: score(r, p) })).sort((a, b) => b.s - a.s);

  try {
    const ai = await askAI(ranked.map((x) => x.r), p, division.name);
    if (ai) {
      return {
        source: 'ai',
        tip: ai.tip,
        picks: ai.picks.map((x) => ({ ...ranked[x.id].r, reason: String(x.reason || '').slice(0, 300), score: ranked[x.id].s })),
      };
    }
  } catch (err) {
    console.warn('AI recommendation failed, using rules instead:', err.message);
  }

  return {
    source: 'rules',
    tip: '',
    picks: ranked.slice(0, 3).map(({ r, s }) => ({ ...r, reason: reasonFor(r, p), score: s })),
  };
}
