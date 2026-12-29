// node export.mjs <outDir>     the plaques of the title and of every chapter as raw maps for pared.py. The game must be served (BASE, default :8801); needs playwright (PLAYWRIGHT: folder that has it)
import { createRequire } from 'module'; import fs from 'fs'; const { chromium } = createRequire(process.env.PLAYWRIGHT ?? import.meta.url)('playwright');
// The course above the name is left blank: js/placas.js writes 'Capítulo V' there, so a chapter put in the middle changes no picture. ('·' has no drawing, so its tile stays empty.)
const out = process.argv[2]; fs.mkdirSync(out, { recursive: true }); const BLANK = '·'.repeat(14);
const src = fs.readFileSync(new URL('../../js/chapters/index.js', import.meta.url), 'utf8'), CH = [...src.matchAll(/\{ id: '(ch\w+)',(?: n: '([^']+)',)? title: '([^']+)'/g)].map(m => ({ id: m[1], top: m[2] ?? BLANK, title: m[3] }));
const J = [{ n: 'titulo', kind: 'rotulo', text: 'Llavisé', seed: 8, W: 2100 }];
for (const c of CH) { for (const [s, cols] of [['', 12], ['_v', 8]]) J.push({ n: c.id + s, kind: 'rotulo', text: c.title, top: c.top, cols, W: 1900 }); J.push({ n: c.id + '_t', kind: 'tile', id: c.id, W: 620 }); }
const b = await chromium.launch(), p = await b.newPage(); p.on('pageerror', e => console.log('ERR', String(e).slice(0, 300))); await p.goto((process.env.BASE ?? 'http://127.0.0.1:8801') + '/tools/pared/export.html'); await p.waitForFunction('window.__ready');
for (const j of J) { const m = await p.evaluate(j => make(j), j); for (const k of ['color', 'orm', 'coat', 'height']) fs.writeFileSync(`${out}/${j.n}.${k}.bin`, Buffer.from(m[k], 'base64')); fs.writeFileSync(`${out}/${j.n}.json`, JSON.stringify({ w: m.w, h: m.h, units: m.units })); }
console.log(J.length, 'plaques'); await b.close();
