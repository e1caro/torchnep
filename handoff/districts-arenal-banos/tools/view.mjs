// node view.mjs <port> <chapter> <beat> <outdir> <tag> <q> name:x,y,z:tx,ty,tz[:fov] ...   free-camera frames of a level, "top" draws the solids from above
import { createRequire } from 'module'; const { chromium } = createRequire(import.meta.url)('playwright');
const [port, ch, beat, dir, tag, q, ...views] = process.argv.slice(2);
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-webgl', '--autoplay-policy=no-user-gesture-required', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 960, height: 540 } });
p.on('pageerror', e => console.log('[error]', String(e.stack || e).slice(0, 700))); p.on('console', m => { if (m.type() === 'error') console.log('[console]', m.text().slice(0, 400)); });
await p.goto(`http://localhost:${port}/?ch=${ch}&beat=${beat}&fast=1&q=${q}`);
await p.waitForFunction('window.__error || (window.__llavise?.world?.done && window.__llavise.game?.state?.beat)', null, { timeout: 300000 }).catch(() => console.log('not ready'));
await p.waitForTimeout(9000); console.log('err', await p.evaluate('String(window.__error||"")'));
for (const v of views) {
  if (v === 'top') { const boxes = await p.evaluate(() => { const w = window.__llavise.world; return { b: w.boxes.map(b => [b.size, b.pos, [b.quat.x, b.quat.y, b.quat.z, b.quat.w], w.navBoxes.includes(b) ? 1 : 0]), p: Object.entries(w.points).map(([k, v]) => [k, v.x, v.y, v.z]), l: w.lamps.map(l => [l.pos.x, l.pos.z, l.range]) }; }); (await import('fs')).writeFileSync(`${dir}/solids_${tag}.json`, JSON.stringify(boxes)); continue; }
  const [n, a, t, fov] = v.split(':'), A = a.split(',').map(Number), T = t.split(',').map(Number);
  await p.evaluate(([A, T, fov]) => { const e = window.__llavise, g = e.game; e.gfx.fade = e.gfx.fadeTo = 0; e.ui.hud?.(false); const s = document.getElementById('ui'); if (s) s.style.visibility = 'hidden'; const c = e.gfx.camera; if (!window.__fr) { window.__fr = 1; const r = c.updateMatrixWorld.bind(c); c.updateMatrixWorld = f => { if (window.__cam) { const [A, T, v] = window.__cam; c.position.set(...A); c.lookAt(...T); if (c.fov !== v) { c.fov = v; c.updateProjectionMatrix(); } } r(f); }; } window.__cam = [A, T, fov]; }, [A, T, +(fov || 60)]);
  await p.waitForTimeout(6000); await p.evaluate(() => { window.__llavise.gfx.fade = window.__llavise.gfx.fadeTo = 0; });
  await p.waitForTimeout(1500); await p.screenshot({ path: `${dir}/${tag}_${n}.png`, timeout: 240000 });
  console.log(n, await p.evaluate('JSON.stringify({tris:window.__llavise.gfx.renderer.info.render.triangles,calls:window.__llavise.gfx.renderer.info.render.calls})'));
}
await b.close();
