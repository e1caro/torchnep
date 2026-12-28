// node tools/horno_export.mjs <outDir> [name,name]   the glazed pieces of the interface as raw maps for tools/horno_blender.py
// The game must be served (BASE, default http://127.0.0.1:8801); needs playwright (PLAYWRIGHT: a file in the folder that has it).
import { createRequire } from 'module'; import fs from 'fs'; const { chromium } = createRequire(process.env.PLAYWRIGHT ?? import.meta.url)('playwright');
const out = process.argv[2]; fs.mkdirSync(out, { recursive: true });
const b = await chromium.launch(), p = await b.newPage(); p.on('pageerror', e => console.log('ERR', String(e).slice(0, 400))); await p.goto((process.env.BASE ?? 'http://127.0.0.1:8801') + '/tools/horno_export.html'); await p.waitForFunction('window.__ready');
const N = process.argv[3]?.split(',') ?? await p.evaluate('names');
for (const n of N) { const m = await p.evaluate(n => make(n), n); for (const k of ['color', 'orm', 'coat', 'height']) fs.writeFileSync(`${out}/${n}.${k}.bin`, Buffer.from(m[k], 'base64')); fs.writeFileSync(`${out}/${n}.json`, JSON.stringify({ w: m.w, h: m.h, units: m.units })); }
console.log(N.length, 'pieces'); await b.close();
