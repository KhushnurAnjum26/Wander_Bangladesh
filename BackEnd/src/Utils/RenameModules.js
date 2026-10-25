// Renames teammate's files to our convention and repairs every broken import.
// Safe to run more than once.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SRC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const toRel = (p) => path.relative(SRC, p).split(path.sep).join('/');

// "Same file?" key: ignores case, plurals, Save/Saved, Routers/Routes and the Noutification typo
const norm = (rel) => rel.replace(/\.js$/i, '').toLowerCase()
  .replace(/noutif/g, 'notif').replace(/saved/g, 'save').replace(/routers/g, 'routes')
  .split('/').map((seg) => seg.split('.').map((w) => w.replace(/s$/, '')).join('.')).join('/');

const listFiles = () => {
  const out = [];
  const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).forEach((e) => {
    const p = path.join(d, e.name);
    if (e.isDirectory()) walk(p); else if (p.endsWith('.js')) out.push(p);
  });
  walk(SRC);
  return out;
};

// 1) Create AsyncHandler.js if missing
const ah = path.join(SRC, 'Utils', 'AsyncHandler.js');
if (!fs.existsSync(ah)) {
  fs.writeFileSync(ah, `export const asyncHandler = (fn) => (req, res, next) =>\n  Promise.resolve(fn(req, res, next)).catch(next);\n\nexport default asyncHandler;\n`);
  console.log('created Utils/AsyncHandler.js');
}

// 2) Rename files to our names (only if a matching file exists)
const CANONICAL = [
  'Modules/Messages/Message.Routes.js', 'Modules/Messages/Message.Service.js', 'Modules/Messages/Message.Controller.js',
  'Modules/Notifications/Notification.Routes.js', 'Modules/Notifications/Notification.Service.js', 'Modules/Notifications/Notification.Controller.js',
  'Modules/SavedPlaces/SavedPlace.Routes.js', 'Modules/SavedPlaces/SavedPlace.Service.js', 'Modules/SavedPlaces/SavedPlace.Controller.js',
  'Modules/Support/Support.Routes.js', 'Modules/Support/Support.Service.js', 'Modules/Support/Support.Controller.js',
  'Models/SavedPlace.js', 'Validators/Message.Validator.js',
];
const moves = new Map(); // old absolute path -> new absolute path
for (const file of listFiles()) {
  const rel = toRel(file);
  const target = CANONICAL.find((c) => norm(c) === norm(rel));
  if (target && target !== rel) moves.set(file, path.join(SRC, ...target.split('/')));
}

// 3) Rewrite imports (pointing to moved files or to names that don't exist), then move files
const existingAfterMove = () => listFiles().map((f) => moves.get(f) || f);
const findMatch = (wantedAbs) => {
  const k = norm(toRel(wantedAbs));
  const hits = existingAfterMove().filter((f) => norm(toRel(f)) === k);
  return hits.length === 1 ? hits[0] : null;
};

const IMPORT = /((?:import|export)[^'"]*?from\s*|import\s*)(['"])(\.[^'"]+)\2/g;
let fixed = 0;
const unresolved = [];
for (const file of listFiles()) {
  const newFile = moves.get(file) || file;
  const code = fs.readFileSync(file, 'utf8');
  const updated = code.replace(IMPORT, (all, head, q, spec) => {
    if (!spec.endsWith('.js')) return all; // leave non-js imports alone
    const wanted = path.resolve(path.dirname(file), spec);
    let target = moves.get(wanted) || [...moves].find(([o]) => o.toLowerCase() === wanted.toLowerCase())?.[1];
    if (!target) target = fs.existsSync(wanted) ? wanted : findMatch(wanted);
    if (!target) { unresolved.push(`${toRel(newFile)} -> ${spec}`); return all; }
    let rel = path.relative(path.dirname(newFile), target).split(path.sep).join('/');
    if (!rel.startsWith('.')) rel = './' + rel;
    if (rel !== spec) { fixed++; console.log(`import  ${toRel(newFile)}: ${spec} -> ${rel}`); }
    return `${head}${q}${rel}${q}`;
  });
  if (newFile !== file) {
    fs.mkdirSync(path.dirname(newFile), { recursive: true });
    fs.writeFileSync(newFile, updated, 'utf8');
    if (file.toLowerCase() !== newFile.toLowerCase()) fs.unlinkSync(file);
    console.log(`rename  ${toRel(file)} -> ${toRel(newFile)}`);
  } else if (updated !== code) fs.writeFileSync(file, updated, 'utf8');
}

// Remove old folder if now empty
for (const d of ['Modules/SavePlaces']) {
  const p = path.join(SRC, ...d.split('/'));
  if (fs.existsSync(p) && fs.readdirSync(p).length === 0) fs.rmdirSync(p);
}

console.log(`\n${moves.size} file(s) renamed, ${fixed} import(s) fixed.`);
if (unresolved.length) console.log('Still unresolved:\n  ' + unresolved.join('\n  '));