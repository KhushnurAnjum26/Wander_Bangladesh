// Division data for teammate's Catalog.js — reads our exported divisions.json
// (same content as MongoDB; regenerate with ExportDivisions.js + SeedDivisions.js)
import fs from 'node:fs';

const list = JSON.parse(fs.readFileSync(new URL('./divisions.json', import.meta.url), 'utf8'));

// Works both as a list (divisionsData.find(...), .map(...)) and by id (divisionsData.dhaka / divisionsData['khulna'])
for (const d of list) Object.defineProperty(list, d.id, { value: d, enumerable: false });

export const divisionsData = list;
export const divisions = list;
export default list;