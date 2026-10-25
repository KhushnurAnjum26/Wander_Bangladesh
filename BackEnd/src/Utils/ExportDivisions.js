// One-time helper: copies the division content from the frontend data file into
// BackEnd/src/Data/divisions.json so the backend owns it.
//
// The frontend data imports images (.jpg/.png/...) and .jsx files the way Vite does,
// which plain Node cannot load. The hooks below teach Node to:
//   - load images as a URL string, and copy the file to FrontEnd/public/images/divisions/
//   - load .jsx data files (they must contain plain JavaScript, no JSX tags)
//   - resolve extensionless imports such as './divisionImages'
// Requires Node 22.15+ (you have Node 24).
import fs from 'node:fs';
import path from 'node:path';
import { registerHooks } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

const FRONT = fileURLToPath(new URL('../../../FrontEnd/', import.meta.url));
const PUBLIC_DIR = path.join(FRONT, 'public', 'images', 'divisions');
const URL_PREFIX = '/images/divisions/';
const IMAGE = /\.(jpe?g|png|webp|gif|svg|avif)$/i;
const copies = new Map(); // public file name -> source file

registerHooks({
  resolve(specifier, context, nextResolve) {
    try {
      return nextResolve(specifier, context);
    } catch (err) {
      if (specifier.startsWith('.')) {
        for (const ext of ['.js', '.jsx', '/index.js', '/index.jsx']) {
          try { return nextResolve(specifier + ext, context); } catch { /* try next */ }
        }
      }
      throw err;
    }
  },
  load(url, context, nextLoad) {
    if (!url.startsWith('file:')) return nextLoad(url, context);
    const file = fileURLToPath(url);

    if (IMAGE.test(file)) {
      let name = path.basename(file);
      if (copies.has(name) && copies.get(name) !== file) name = `${path.basename(path.dirname(file))}-${name}`;
      copies.set(name, file);
      return { format: 'module', shortCircuit: true, source: `export default ${JSON.stringify(URL_PREFIX + name)};` };
    }
    if (file.endsWith('.jsx')) {
      return { format: 'module', shortCircuit: true, source: fs.readFileSync(file, 'utf8') };
    }
    return nextLoad(url, context);
  },
});

const load = (rel) => import(pathToFileURL(path.join(FRONT, 'src', ...rel.split('/'))).href);
const { divisions } = await load('data/bangladesh.js');

// Khulna, Rajshahi and Rangpur have their own, richer data files (extra spots, "details", "category").
// Those replace the short versions in bangladesh.js.
const SPECIAL = ['khulna', 'rajshahi', 'rangpur'];
const special = {};
for (const id of SPECIAL) {
  const mod = await load(`data/divisions/${id}.jsx`);
  special[id] = mod[id];
}

// Divisions that get a detail page. Change this list as teammates finish theirs.
const published = ['dhaka', 'chattogram', 'sylhet', 'mymensingh', 'barishal', ...SPECIAL];
const out = divisions.map((d, i) => ({
  ...(special[d.id] || d),
  layout: SPECIAL.includes(d.id) ? 'special' : 'standard', // which page design the frontend uses
  isPublished: published.includes(d.id),
  order: i,
}));

fs.mkdirSync(PUBLIC_DIR, { recursive: true });
for (const [name, src] of copies) fs.copyFileSync(src, path.join(PUBLIC_DIR, name));

fs.mkdirSync(new URL('../Data/', import.meta.url), { recursive: true });
fs.writeFileSync(new URL('../Data/divisions.json', import.meta.url), JSON.stringify(out, null, 2));

console.log(`Wrote ${out.length} divisions: ${out.map((d) => d.id).join(', ')}`);
console.log(`Copied ${copies.size} image(s) to FrontEnd/public/images/divisions/`);