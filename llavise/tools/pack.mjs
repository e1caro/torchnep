// node tools/pack.mjs <outDir> [chapters]   chapters: only the first so many of js/chapters/index.js, every one open to choose; without it, the whole game
// Writes a copy of the game for hosts that serve only a short list of file types: the game's own files as they are,
// without tests, tools and notes, except that every model and effect file becomes base64 text (<name>.b64.txt),
// and index.html loads js/packed.js (tools/packed.js), which hands those back under their own names. Such a host also takes only so
// many files (512), so the small ones that the game asks for with fetch travel together, in paquetes/<name>.txt (BUNDLE says which).
import { readdirSync, statSync, mkdirSync, readFileSync, writeFileSync, copyFileSync, rmSync } from 'node:fs';
import { join, dirname, extname } from 'node:path'; import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..'), out = process.argv[2];
if (!out) { console.error('usage: node tools/pack.mjs <outDir>'); process.exit(1); }
const SKIP = new Set(['tests', 'tools']), TEXT = new Set(['.glb', '.efkefc', '.efkmodel', '.efkmat']);
/** What travels together: things that are asked for at the same time. Never a picture that a page or a style sheet names: those do not go through fetch. */
const BUNDLE = [[/^assets\/(mat|props)\/s\//, () => 'mat_s'], [/^assets\/mat\/([^/]+?)(_n|_r)?\.webp$/, m => 'mat_' + m[1]], [/^assets\/solid\/.*\.fino\.json$/, () => 'solid_fino'], [/^assets\/solid\//, () => 'solid'], [/^story\/.*\.json$/, () => 'story'],
  [/^assets\/map\/.*\.json$/, () => 'map'], [/^assets\/tiendas\/([a-z]).*\.glb$/, m => 'tiendas_' + (m[1] < 'c' ? 1 : m[1] < 'm' ? 2 : m[1] < 'q' ? 3 : 4)], [/^vendor\/effekseer\/fx\/.*\.(efkefc|efkmodel|efkmat)$/, () => 'fx'], [/^assets\/people\/[hb]_([fm]\d+)\.glb$/, m => 'gente_' + m[1]]];
const packs = {}, index = {}, HI = process.argv.includes('--hi'), N = +process.argv[3] || 0, read = p => readFileSync(join(root, p), 'utf8').replace(/\r\n/g, '\n'), LEFT = new Set(), REWRITE = {}, FINE = ['b_jacket', 'h_espe'];   // FINE: the dense Espe goes in a sample too, for medium quality
if (N) {   // a sample: what only the other chapters use stays out
  const src = read('js/chapters/index.js'), ids = [...src.matchAll(/^  \{ id: '(\w+)'/gm)].map(m => m[1]), keep = ids.slice(0, N), out = ids.slice(N); REWRITE['js/chapters/index.js'] = src.split('\n').filter(l => { const m = /^  \{ id: '(\w+)'.*load:/.exec(l); return !m || keep.includes(m[1]); }).join('\n');
  const need = new Set(), walk = f => { if (need.has(f)) return; need.add(f); for (const m of read(f).matchAll(/(?:from|import)\s*\(?\s*'(\.[^']+)'/g)) { const q = join(dirname(f), m[1]).replace(/\\/g, '/'); if (/^js\/(chapters|districts)\//.test(q) && q !== 'js/chapters/index.js') walk(q); } };
  const all = d => readdirSync(join(root, d), { withFileTypes: true }).flatMap(e => e.isDirectory() ? (/^(chapters|districts)$/.test(e.name) ? [] : all(d + '/' + e.name)) : e.name.endsWith('.js') ? [d + '/' + e.name] : []); all('js').forEach(walk);   // the engine and the shops borrow a thing or two from a district
  const homes = new Set(keep.map(id => /district: '(\w+)'/.exec(read(`js/chapters/${id}.js`))[1])); for (const id of keep) walk(`js/chapters/${id}.js`); for (const d of homes) walk(`js/districts/${d}.js`);
  for (const dir of ['js/chapters', 'js/districts']) for (const f of readdirSync(join(root, dir))) if (f !== 'index.js' && !need.has(`${dir}/${f}`)) LEFT.add(`${dir}/${f}`);
  const gone = [...src.matchAll(/(\w+): \(\) => import\('\.\.\/districts/g)].map(m => m[1]).filter(d => !homes.has(d)); for (const d of gone) for (const v of readdirSync(join(root, 'assets/solid')).filter(f => f.split(/[._]/)[0] === d)) LEFT.add('assets/solid/' + v); for (const d of gone) LEFT.add(`assets/map/${d}.json`);
  if (gone.includes('macarena')) { LEFT.add('js/muralla.js'); for (const f of readdirSync(join(root, 'assets/macarena'), { recursive: true })) LEFT.add('assets/macarena/' + String(f).replace(/\\/g, '/')); }
  for (const id of out) { LEFT.add(`story/${id}.json`); LEFT.add(`assets/placas/${id}.webp`); LEFT.add(`assets/placas/${id}_v.webp`); } for (const f of readdirSync(join(root, 'story'))) if (/^ch.*\.json$/.test(f) && !keep.includes(f.slice(0, -5))) LEFT.add('story/' + f);
  const au = read('js/audio.js'), T = {}; for (const m of au.slice(au.indexOf('const PLACE = {'), au.indexOf('const CUES =')).matchAll(/(\w+): \[([^\]]+)\]/g)) T[m[1]] = m[2].match(/\w+/g);   // which pieces the cues of these chapters ask for
  const said = [...need].filter(f => f !== 'js/audio.js').map(read).join('\n'), heard = new Set(Object.entries(T).filter(([k]) => new RegExp(`music\\('${k}'|music: *'${k}'`).test(said)).flatMap(([, v]) => v)); for (const p of new Set(Object.values(T).flat())) if (!heard.has(p)) LEFT.add(`assets/music/${p}.mp3`);
  console.log('chapters', keep.join(' '), '| districts', [...homes].join(' '), '| left out', LEFT.size, 'files');
}
rmSync(out, { recursive: true, force: true }); let n = 0, size = 0, packed = 0;
(function walk(rel) {
  for (const name of readdirSync(join(root, rel))) {
    if (name.startsWith('.') || (!rel && SKIP.has(name)) || /\.(md|ink)$/i.test(name)) continue;
    const p = join(rel, name), from = join(root, p); if (statSync(from).isDirectory()) { walk(p); continue; }
    const url = p.replace(/\\/g, '/'); if (LEFT.has(url) || (!HI && url.startsWith('assets/people/hi/') && !(N && FINE.includes(name.slice(0, -4))))) continue;   // the dense people are 35 MB in a hundred files, for high and ultra: without them the light ones are used
    const rule = BUNDLE.find(([rx]) => rx.test(url));
    if (rule) { const k = rule[1](url.match(rule[0])); (packs[k] ??= {})[url] = /\.json$/i.test(name) ? 't' + readFileSync(from, 'utf8').replace(/\r\n/g, '\n') : 'b' + readFileSync(from).toString('base64'); index[url] = k; continue; }
    mkdirSync(dirname(join(out, p)), { recursive: true });
    if (TEXT.has(extname(name).toLowerCase())) { const t = readFileSync(from).toString('base64'); writeFileSync(join(out, p + '.b64.txt'), t); size += t.length; packed++; }
    else if (p === 'index.html') { const h = readFileSync(from, 'utf8').replace(/\r\n/g, '\n'), at = h.indexOf('<script'); if (at < 0) throw new Error('index.html has no script'); const t = h.slice(0, at) + '<script src="js/packed.js"></script>\n' + h.slice(at); writeFileSync(join(out, p), t); size += t.length; }
    else if (/\.(m?js|css|json|txt)$/i.test(name)) { const t = REWRITE[url] ?? readFileSync(from, 'utf8').replace(/\r\n/g, '\n'); writeFileSync(join(out, p), t); size += t.length; }   // the same bytes from Windows as from Linux: only what really changed is sent
    else { copyFileSync(from, join(out, p)); size += statSync(from).size; }
    n++;
  }
})('');
if (N && !HI) { writeFileSync(join(out, 'assets/people/hi/lista.json'), JSON.stringify(FINE)); n++; }
mkdirSync(join(out, 'paquetes'), { recursive: true }); for (const [k, v] of Object.entries(packs)) { const t = JSON.stringify(v); writeFileSync(join(out, 'paquetes', k + '.txt'), t); n++; size += t.length; }
writeFileSync(join(out, 'js', 'packed.js'), readFileSync(join(root, 'tools', 'packed.js'), 'utf8').replace(/\r\n/g, '\n').replace('/*INDEX*/{}', JSON.stringify(index)).replace('/*MUESTRA*/0', N)); n++;
console.log(`packed: ${n} files, ${(size / 1048576).toFixed(1)} MiB, ${packed} as base64 text`);
