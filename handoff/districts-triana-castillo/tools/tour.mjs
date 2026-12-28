// node tour.mjs <port> <ch> <beat> <outdir> name:x,z,yaw[,pitch[,y]] | name=fx,fy,fz>tx,ty,tz ...
import { createRequire } from 'module'; const { chromium } = createRequire(import.meta.url)('playwright');
const [port, ch, beat, out, ...list] = process.argv.slice(2);
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl'] });
const p = await b.newPage({ viewport: { width: 800, height: 450 } });
p.on('pageerror', e => console.log('[err]', String(e.stack || e).slice(0, 600))); p.on('console', m => { if (m.type() === 'error' || /no point|no actor|unknown|no merge|could not|triana|castillo/.test(m.text())) console.log(m.text().slice(0, 400)); });
await p.goto(`http://localhost:${port}/index.html?ch=${ch}&beat=${beat}&fast=1&q=${process.env.QL || 'low'}`); await p.waitForFunction('window.__llavise?.game?.g && window.__llavise.world?.done', null, { timeout: 280000 }); await p.waitForTimeout(5000);
await p.evaluate(() => { const e = window.__llavise; e.game.immune = true; e.actors.safe = true; });
console.log(await p.evaluate(() => { const e = window.__llavise, by = {}; let T = 0; e.world.root.traverse(o => { if (o.isMesh && o.name !== 'shadow') { const g = o.geometry, n = Math.min(g.drawRange.count, g.index ? g.index.count : g.attributes.position.count) / 3 * (o.count ?? 1), k = o.material.name || '?'; T += n; by[k] = (by[k] || 0) + n; } }); return JSON.stringify({ total: T | 0, lamps: e.world.lamps.length, boxes: e.world.boxes.length, bodies: e.phys.bodies.length, by: Object.entries(by).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, v]) => k + ' ' + Math.round(v / 1000) + 'k') }); }));
for (const s of list) {
  const free = s.includes('='), [n, v] = s.split(free ? '=' : ':');
  await p.evaluate(([free, v]) => { const e = window.__llavise, g = e.game.g; e.gfx.fade = e.gfx.fadeTo = 0; e.gfx.setBars?.(false); e.ui.hud?.(false);
    if (free) { const [f, t] = v.split('>').map(q => q.split(',').map(Number)); g.shot(f, t, { fov: 60 }); }
    else { const [x, z, yaw, pitch = 0.1, y = 0] = v.split(',').map(Number); g.release(); e.game.inShot = false; e.player.teleport({ x, y, z }, yaw * Math.PI / 180); e.cam.release(); e.cam.snap(yaw * Math.PI / 180); e.cam.pitch = pitch; } }, [free, v]);
  await p.waitForTimeout(+(process.env.W || 3500)); await p.screenshot({ path: `${out}/${n}.png` }); console.log(n, await p.evaluate(() => { const i = window.__llavise.gfx.renderer.info.render; return JSON.stringify({ tris: i.triangles, calls: i.calls }); })); }
await b.close();
