// node arreglos_run.mjs jobs.json   [{url, init: 'js run every page start', ms, until: 'js cond', get: 'js expr', shots:[[ms|cond, path]], w,h}] at the same time (default 2 at once)
import { chromium } from 'playwright'; import fs from 'fs';
const J = JSON.parse(fs.readFileSync(process.argv[2])), AT = +(process.argv[3] ?? 2);
export const ARGS = ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu', '--force_high_performance_gpu', '--autoplay-policy=no-user-gesture-required', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', ...(process.env.NOVSYNC ? ['--disable-gpu-vsync', '--disable-frame-rate-limit'] : [])];
const b = await chromium.launch({ args: ARGS }), Q = [...J];
async function one(j) { const c = await b.newContext({ viewport: { width: j.w ?? 1280, height: j.h ?? 720 } }), p = await c.newPage(), E = new Map(), add = t => E.set(t, (E.get(t) ?? 0) + 1), t0 = Date.now();
  p.on('pageerror', e => add('[pageerror] ' + String(e.stack || e).slice(0, 300))); p.on('console', m => { if (['error', 'warning'].includes(m.type()) && !/GPU stall|GL Driver|X3595|AudioContext/.test(m.text())) add(m.text().slice(0, 260)); });
  if (j.init) await p.addInitScript(j.init);
  try { await p.goto(j.url); for (const [when, path] of j.shots ?? []) { if (typeof when === 'number') await p.waitForTimeout(when); else await p.waitForFunction(when, null, { timeout: 90000 }); await p.screenshot({ path, type: /jpg$/.test(path) ? 'jpeg' : 'png', ...( /jpg$/.test(path) ? { quality: 85 } : {}) }); }
    if (j.until) await p.waitForFunction(j.until, null, { timeout: j.timeout ?? 170000 }); if (j.ms) await p.waitForTimeout(j.ms); } catch (e) { add('[runner] ' + String(e).slice(0, 200)); }
  let r; try { r = await p.evaluate(j.get ?? '({done:!!window.__done,rep:window.__report,beat:__llavise.game?.state?.beat,fps:__llavise.fps})'); } catch (e) { r = String(e); }
  console.log('==', j.name ?? j.url.split('?')[1], Math.round((Date.now() - t0) / 1000) + 's', typeof r === 'string' ? r : JSON.stringify(r), E.size ? 'LOG ' + [...E].slice(0, j.maxlog ?? 6).map(x => x[1] + 'x ' + x[0]).join(' || ') : ''); await c.close(); }
await Promise.all(Array.from({ length: AT }, async () => { while (Q.length) await one(Q.shift()); })); await b.close();
