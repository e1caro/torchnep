// node tiendas_ver.mjs <views.json>   { url, w, h, wait, before: "js", views: [{ out, from: [x,y,z], to: [x,y,z], fov, js, ms, hud }] }   one page, many stills
import { chromium } from 'playwright'; import fs from 'fs';
const J = JSON.parse(fs.readFileSync(process.argv[2])), B = process.env.BASE ?? 'http://127.0.0.1:8815';
const b = await chromium.launch({ args: ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu', '--force_high_performance_gpu', '--autoplay-policy=no-user-gesture-required', '--disable-background-timer-throttling', '--disable-renderer-backgrounding'] });
const p = await b.newPage({ viewport: { width: J.w ?? 1280, height: J.h ?? 720 }, ...(J.touch ? { hasTouch: true, isMobile: true } : {}) }), E = new Map(), add = t => E.set(t, (E.get(t) ?? 0) + 1), t0 = Date.now();
p.on('pageerror', e => add('[pageerror] ' + String(e.stack || e).slice(0, 500))); p.on('console', m => { if (m.text().startsWith('##')) console.log(m.text()); else if (['error', 'warning'].includes(m.type()) && !/GPU stall|GL Driver|X3595|AudioContext/.test(m.text())) add('[' + m.type() + '] ' + m.text().slice(0, 300)); }); p.on('response', r => r.status() >= 400 && add('[' + r.status() + '] ' + r.url()));
try {
  await p.goto(B + '/' + J.url); await p.waitForFunction(J.wait ?? 'window.__llavise?.world?.done && window.__llavise.game?.g && window.__llavise.player?.control !== undefined && window.__llavise.game.state.beat', null, { timeout: 150000 }); console.log('loaded', Math.round((Date.now() - t0) / 1000) + 's');
  await p.waitForTimeout(J.ms ?? 1500); if (J.before) { const r = await p.evaluate(J.before); if (r !== undefined) console.log('before:', JSON.stringify(r)); }
  for (const v of J.views) {
    if (v.js) { const r = await p.evaluate(v.js); if (r !== undefined && r !== null) console.log(v.out ?? 'js', JSON.stringify(r)); }
    if (v.keys) for (const k of v.keys) { if (typeof k === 'number') await p.waitForTimeout(k); else await p.keyboard.press(k); }
    if (v.habla) { await p.waitForFunction('__llavise.story.live', null, { timeout: 6000 }).catch(() => {}); } if (v.habla) for (let i = 0; i < 80; i++) { const q = await p.evaluate(`(() => { const e = __llavise; return !e.story.live ? 'fin' : e.ui._choice ? 'elige' : ''; })()`); if (q) { console.log('habla', i, q); break; } await p.keyboard.press('e'); await p.waitForTimeout(200); }
    if (v.from) await p.evaluate(({ from, to, fov, hud }) => { const e = window.__llavise, V = e.player.pos.constructor; if (!hud) e.ui.hud(false); e.game.inShot = true; e.cam.shot(new V(...from), new V(...to), { fov: fov ?? 55 }); }, v);
    await p.waitForTimeout(v.ms ?? 700); if (v.out) await p.screenshot({ path: v.out, ...(v.out.endsWith('jpg') ? { type: 'jpeg', quality: 86 } : {}) });
  }
  console.log('fps', await p.evaluate('__llavise.fps'), 'tris', await p.evaluate('__llavise.gfx.renderer.info.render.triangles'), 'calls', await p.evaluate('__llavise.gfx.renderer.info.render.calls'), 'tex', await p.evaluate('__llavise.gfx.renderer.info.memory.textures'));
} catch (e) { console.log('FAILED', String(e).slice(0, 400)); }
for (const [k, n] of [...E].slice(0, 12)) console.log(n + 'x', k); await b.close(); process.exit(0);
