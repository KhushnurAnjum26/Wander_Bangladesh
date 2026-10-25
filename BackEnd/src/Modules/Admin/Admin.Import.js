// Bulk import restaurants from a CSV file (Admin → Content → Divisions → Import restaurants).
// Columns: division, name, cuisine, priceRange, rating, speciality, location, tags
// Same name in the same division = update that restaurant (empty cells keep the old value); otherwise it is added.
import multer from 'multer';
import Division from '../../Models/Division.js';
import { ApiError, sendSuccess } from '../../Utils/ApiResponse.js';

const MAX_ROWS = 2000;

// ───────── CSV parsing (handles quotes, commas inside quotes, Excel BOM, ; or , separators) ─────────
export function parseCsv(text) {
  text = String(text || '').replace(/^﻿/, '');
  const firstLine = text.split(/\r?\n/, 1)[0] || '';
  const sep = (firstLine.match(/;/g) || []).length > (firstLine.match(/,/g) || []).length ? ';' : ',';

  const rows = [];
  let row = [], field = '', quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (c === '"') quoted = false;
      else field += c;
    } else if (c === '"') quoted = true;
    else if (c === sep) { row.push(field); field = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(field); rows.push(row); row = []; field = '';
    } else field += c;
  }
  if (field !== '' || row.length) { row.push(field); rows.push(row); }
  return rows.filter((r) => r.some((v) => v.trim() !== ''));
}

const HEADER_ALIASES = {
  division: 'division', divisionid: 'division',
  name: 'name', restaurant: 'name', restaurantname: 'name',
  cuisine: 'cuisine',
  price: 'priceRange', pricerange: 'priceRange', budget: 'priceRange',
  rating: 'rating', stars: 'rating',
  speciality: 'speciality', specialty: 'speciality', special: 'speciality',
  location: 'location', area: 'location', address: 'location',
  tags: 'tags', tag: 'tags',
};
const PRICE = { '$': '$', '$$': '$$', '$$$': '$$$', '1': '$', '2': '$$', '3': '$$$', cheap: '$', budget: '$', low: '$', mid: '$$', medium: '$$', moderate: '$$', high: '$$$', fine: '$$$', expensive: '$$$' };

function toRestaurant(cells, cols, line, validDivisions) {
  const get = (k) => String(cells[cols[k]] ?? '').trim();
  const errors = [];
  const division = get('division').toLowerCase();
  const name = get('name');
  if (!division) errors.push('division is empty');
  else if (!validDivisions.has(division)) errors.push(`unknown division "${division}"`);
  if (!name) errors.push('name is empty');

  const priceRaw = get('priceRange').toLowerCase();
  const priceRange = priceRaw ? PRICE[priceRaw] : '$';
  if (priceRaw && !priceRange) errors.push(`price "${get('priceRange')}" must be $, $$ or $$$`);

  const ratingRaw = get('rating');
  const rating = ratingRaw === '' ? 0 : Number(ratingRaw.replace(',', '.'));
  if (Number.isNaN(rating) || rating < 0 || rating > 5) errors.push(`rating "${ratingRaw}" must be 0–5`);

  const tags = get('tags').split(/[;|,]/).map((t) => t.trim().toLowerCase()).filter(Boolean);
  // which columns actually have a value (empty cells must not wipe existing data on update)
  const provided = ['cuisine', 'priceRange', 'rating', 'speciality', 'location', 'tags'].filter((k) => cols[k] !== undefined && get(k) !== '');
  return {
    line, division, errors, provided,
    data: {
      name: name.slice(0, 120), cuisine: get('cuisine').slice(0, 80), priceRange: priceRange || '$',
      rating: Math.round(rating * 10) / 10, speciality: get('speciality').slice(0, 200),
      location: get('location').slice(0, 160), tags: [...new Set(tags)].slice(0, 12),
    },
  };
}

export async function importRestaurants(csvText, { dryRun = true } = {}) {
  const rows = parseCsv(csvText);
  if (rows.length < 2) throw new ApiError(400, 'The file needs a header row and at least one restaurant');
  if (rows.length - 1 > MAX_ROWS) throw new ApiError(400, `Too many rows (max ${MAX_ROWS} per file)`);

  const cols = {};
  rows[0].forEach((h, i) => {
    const key = HEADER_ALIASES[h.trim().toLowerCase().replace(/[\s_-]/g, '')];
    if (key && cols[key] === undefined) cols[key] = i;
  });
  const missing = ['division', 'name'].filter((k) => cols[k] === undefined);
  if (missing.length) throw new ApiError(400, `Missing column(s): ${missing.join(', ')}. Download the template to see the format.`);

  const divisions = await Division.find({});
  const byId = new Map(divisions.map((d) => [d.id, d]));
  const parsed = rows.slice(1).map((cells, i) => toRestaurant(cells, cols, i + 2, new Set(byId.keys())));

  const report = { added: 0, updated: 0, skipped: 0, errors: [], perDivision: {}, preview: [] };
  const touched = new Set();
  const seenInFile = new Set();

  for (const r of parsed) {
    if (r.errors.length) { report.skipped++; report.errors.push({ line: r.line, message: r.errors.join('; ') }); continue; }
    const key = `${r.division}::${r.data.name.toLowerCase()}`;
    if (seenInFile.has(key)) { report.skipped++; report.errors.push({ line: r.line, message: `"${r.data.name}" appears twice in the file — only the first is used` }); continue; }
    seenInFile.add(key);

    const div = byId.get(r.division);
    const existing = div.restaurants.find((x) => x.name.trim().toLowerCase() === r.data.name.toLowerCase());
    if (existing) {
      // update only the cells that were filled in; keep everything else as it is
      existing.set(Object.fromEntries(r.provided.map((k) => [k, r.data[k]])));
      report.updated++;
    } else { div.restaurants.push(r.data); report.added++; }
    touched.add(r.division);
    const pd = (report.perDivision[r.division] ||= { added: 0, updated: 0 });
    existing ? pd.updated++ : pd.added++;
    if (report.preview.length < 50) report.preview.push({ line: r.line, action: existing ? 'update' : 'add', division: r.division, ...(existing ? existing.toObject() : r.data) });
  }

  // Validate everything first; only save if the whole file is valid for the touched divisions
  for (const id of touched) {
    try { await byId.get(id).validate(); }
    catch (e) { throw new ApiError(400, `Division "${id}": ${Object.values(e.errors || {})[0]?.message || e.message}`); }
  }
  if (!dryRun) for (const id of touched) await byId.get(id).save();

  return { ...report, dryRun, divisionsTouched: [...touched] };
}

// ───────── route handler: POST /api/admin/import/restaurants  (form-data: file, dryRun=true|false) ─────────
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 2 * 1024 * 1024 } }).single('file');

export const importRestaurantsHandler = (req, res, next) =>
  upload(req, res, async (err) => {
    if (err) return next(new ApiError(400, err.code === 'LIMIT_FILE_SIZE' ? 'CSV must be smaller than 2 MB' : err.message));
    try {
      if (!req.file) throw new ApiError(400, 'No CSV file received');
      const dryRun = String(req.body.dryRun ?? 'true') !== 'false';
      sendSuccess(res, await importRestaurants(req.file.buffer.toString('utf8'), { dryRun }), dryRun ? 'Preview ready' : 'Imported');
    } catch (e) { next(e); }
  });
