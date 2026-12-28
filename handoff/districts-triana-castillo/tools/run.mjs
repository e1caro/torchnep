// node run.mjs <url> <outPrefix> [w=960] [h=540] [totalMs=30000] [everyMs=10000] [untilDone=0]
import { createRequire } from 'module'; const { chromium } = createRequire(import.meta.url)('playwright');
const [url, out, w = '960', h = '540', total = '30000', every = '10000', untilDone = '0'] = process.argv.slice(2);
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl', '--autoplay-policy=no-user-gesture-required'] });
const p = await b.newPage({ viewport: { width: +w, height: +h }, deviceScaleFactor: 1 });
const seen = new Map();
p.on('console', m => { const t = m.text(); if (/GPU stall|GL Driver Message|Tone.js|mats: /.test(t)) return; const k = t.slice(0, 120); const n = (seen.get(k) || 0) + 1; seen.set(k, n); if (n <= 2) console.log('[' + m.type() + ']', t.slice(0, 500)); });
p.on('pageerror', e => console.log('[pageerror]', String(e.stack || e).slice(0, 900)));
p.on('requestfailed', r => console.log('[requestfailed]', r.url()));
p.on('response', r => { if (r.status() >= 400) console.log('[' + r.status() + ']', r.url()); });
await p.goto(url, { waitUntil: 'load' });
const STATUS = `(() => { const e = window.__llavise || {}, g = e.game; return JSON.stringify({ err: window.__error || undefined, done: window.__done || undefined, fps: e.fps && +e.fps.toFixed(1), ch: g?.chapter?.id, beat: g?.state?.beat, t: g && Math.round(g.time), pos: e.player?.pos?.toArray?.().map(v => +v.toFixed(1)), light: e.player && +(e.player.light ?? 0).toFixed(2), calls: e.gfx?.renderer?.info?.render?.calls, tris: e.gfx?.renderer?.info?.render?.triangles, warps: g?.botWarps, log: g?.botLog?.slice(-6), report: window.__report }); })()`;
const t0 = Date.now(); let i = 0;
while (Date.now() - t0 < +total) {
  await p.waitForTimeout(+every); i++;
  try { console.log(`[status ${Math.round((Date.now() - t0) / 1000)}s]`, await p.evaluate(STATUS)); } catch (e) { console.log('[status error]', String(e).slice(0, 200)); }
  await p.screenshot({ path: `${out}_${i}.png` });
  if (+untilDone && await p.evaluate('window.__done === true')) break;
}
await b.close();
