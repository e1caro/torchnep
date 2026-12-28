// node tools/pack.mjs <outDir>
// Writes a copy of the game for hosts that serve only a short list of file types: the game's own files as they are,
// without tests, tools and notes, except that every model and effect file becomes base64 text (<name>.b64.txt),
// and index.html loads js/packed.js (tools/packed.js), which hands those back under their own names.
import { readdirSync, statSync, mkdirSync, readFileSync, writeFileSync, copyFileSync, rmSync } from 'node:fs';
import { join, dirname, extname } from 'node:path'; import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..'), out = process.argv[2];
if (!out) { console.error('usage: node tools/pack.mjs <outDir>'); process.exit(1); }
const SKIP = new Set(['tests', 'tools']), TEXT = new Set(['.glb', '.efkefc', '.efkmodel', '.efkmat']);
rmSync(out, { recursive: true, force: true }); let n = 0, size = 0, packed = 0;
(function walk(rel) {
  for (const name of readdirSync(join(root, rel))) {
    if (name.startsWith('.') || (!rel && SKIP.has(name)) || /\.(md|ink)$/i.test(name)) continue;
    const p = join(rel, name), from = join(root, p); if (statSync(from).isDirectory()) { walk(p); continue; }
    mkdirSync(dirname(join(out, p)), { recursive: true });
    if (TEXT.has(extname(name).toLowerCase())) { const t = readFileSync(from).toString('base64'); writeFileSync(join(out, p + '.b64.txt'), t); size += t.length; packed++; }
    else if (p === 'index.html') { const h = readFileSync(from, 'utf8'), at = h.indexOf('<script'); if (at < 0) throw new Error('index.html has no script'); const t = h.slice(0, at) + '<script src="js/packed.js"></script>\n' + h.slice(at); writeFileSync(join(out, p), t); size += t.length; }
    else { copyFileSync(from, join(out, p)); size += statSync(from).size; }
    n++;
  }
})('');
copyFileSync(join(root, 'tools', 'packed.js'), join(out, 'js', 'packed.js')); n++;
console.log(`packed: ${n} files, ${(size / 1048576).toFixed(1)} MiB, ${packed} as base64 text`);
