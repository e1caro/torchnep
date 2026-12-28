// node tour.mjs <url> <shots.json> <outPrefix> [w h]
import { createRequire } from 'module'; import fs from 'fs'; const { chromium } = createRequire(import.meta.url)('playwright');
const [url, file, out, w = 800, h = 450] = process.argv.slice(2), J = JSON.parse(fs.readFileSync(file));
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-webgl', '--autoplay-policy=no-user-gesture-required', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: +w, height: +h } }); p.on('pageerror', e => console.log('[error]', String(e.stack).slice(0, 600)));
p.on('console', m => { const t = m.text(); if (['error', 'warning'].includes(m.type()) && !/GPU stall|GL Driver/.test(t)) console.log('[' + m.type() + ']', t.slice(0, 300)); });
const t0 = Date.now(); await p.goto(url); await p.waitForFunction('window.__error || (window.__llavise?.world?.done && window.__llavise.game.chapter && window.__llavise.game.state.beat)', null, { timeout: 560000 }).catch(() => console.log('not ready')); await p.waitForTimeout(1500);
console.log('ready', Math.round((Date.now() - t0) / 1000), await p.evaluate('window.__error||""'));
if (J.eval) for (const x of J.eval) try { console.log(JSON.stringify(await p.evaluate(x))); } catch (e) { console.log('eval failed', String(e).slice(0, 400)); }
for (const [name, from, to, fov = 55, pre] of J.shots) {
  try { const r = await p.evaluate(async ([from, to, fov, pre]) => { const e = window.__llavise; e.gfx.fade = e.gfx.fadeTo = 0; e.ui.hud?.(false); if (pre) await eval(pre); e.game.g.shot(from, to, { fov }); await new Promise(r => setTimeout(r, 1800)); e.gfx.fade = e.gfx.fadeTo = 0; return { tris: e.gfx.renderer.info.render.triangles, calls: e.gfx.renderer.info.render.calls }; }, [from, to, fov, pre]); console.log(name, JSON.stringify(r)); await p.screenshot({ path: `${out}_${name}.png`, timeout: 120000 }); } catch (e) { console.log(name, 'failed', String(e).slice(0, 300)); }
}
await b.close();
