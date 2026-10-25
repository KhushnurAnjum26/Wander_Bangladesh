// Lists every  import { name } from './file.js'  where file.js doesn't export that name
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SRC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const files = [];
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).forEach((e) => {
  const p = path.join(d, e.name);
  if (e.isDirectory()) walk(p); else if (p.endsWith('.js')) files.push(p);
});
walk(SRC);

const exportsOf = (file) => {
  const code = fs.readFileSync(file, 'utf8');
  const names = new Set();
  for (const m of code.matchAll(/export\s+(?:async\s+)?(?:const|let|var|function\*?|class)\s+([A-Za-z_$][\w$]*)/g)) names.add(m[1]);
  for (const m of code.matchAll(/export\s*\{([^}]*)\}/g))
    m[1].split(',').map((s) => s.trim().split(/\s+as\s+/).pop()).filter(Boolean).forEach((n) => names.add(n));
  if (/export\s+default/.test(code) || /export\s*\{[^}]*\bas\s+default\b/.test(code)) names.add('default');
  if (/export\s*\*\s*from/.test(code)) names.add('*'); // re-exports: can't check, assume OK
  return names;
};

let problems = 0;
for (const file of files) {
  const code = fs.readFileSync(file, 'utf8');
  for (const m of code.matchAll(/import\s+([^'"]+?)\s+from\s*['"](\.[^'"]+\.js)['"]/g)) {
    const target = path.resolve(path.dirname(file), m[2]);
    if (!fs.existsSync(target)) continue;
    const have = exportsOf(target);
    if (have.has('*')) continue;
    const clause = m[1];
    const wanted = [];
    const named = clause.match(/\{([^}]*)\}/);
    if (named) named[1].split(',').map((s) => s.trim().split(/\s+as\s+/)[0]).filter(Boolean).forEach((n) => wanted.push(n));
    const def = clause.replace(/\{[^}]*\}/, '').replace(/\*\s+as\s+\w+/, '').replace(/,/g, '').trim();
    if (def) wanted.push('default');
    for (const n of wanted) if (!have.has(n)) {
      problems++;
      console.log(`${path.relative(SRC, file)}  wants  ${n === 'default' ? 'a default export' : `{ ${n} }`}  from  ${path.relative(SRC, target)}`);
    }
  }
}
console.log(problems ? `\n${problems} problem(s)` : 'All imported names exist');