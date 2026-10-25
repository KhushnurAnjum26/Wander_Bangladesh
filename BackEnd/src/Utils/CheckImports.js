// Lists every import in src/ that points to a file that doesn't exist
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SRC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const files = [];
const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).forEach((e) => {
  const p = path.join(dir, e.name);
  if (e.isDirectory()) walk(p);
  else if (/\.(js|mjs)$/.test(e.name)) files.push(p);
});
walk(SRC);

let missing = 0;
for (const file of files) {
  const code = fs.readFileSync(file, 'utf8');
  for (const m of code.matchAll(/(?:import|export)[^'"]*?from\s*['"](\.[^'"]+)['"]|import\s*['"](\.[^'"]+)['"]/g)) {
    const spec = m[1] || m[2];
    const target = path.resolve(path.dirname(file), spec);
    if (!fs.existsSync(target)) {
      missing++;
      console.log(`MISSING  ${path.relative(SRC, target)}   <- imported by ${path.relative(SRC, file)}`);
    }
  }
}
console.log(missing ? `\n${missing} missing import(s)` : 'All imports OK');