// node views_gm.mjs url outPrefix "name:x,y,z>x,y,z:fov;..." [w h] [js expr]
import { createRequire } from 'module'; const { chromium } = createRequire(import.meta.url)('playwright');
const [url, out, list, w='800', h='450', expr] = process.argv.slice(2);
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl', '--autoplay-policy=no-user-gesture-required'] });
const p = await b.newPage({ viewport: { width: +w, height: +h } }); const seen=new Set();
p.on('console', m => { const t=m.text(); if (['error','warning'].includes(m.type()) && !/GPU stall|GL Driver|Tone/.test(t) && !seen.has(t)) { seen.add(t); console.log('['+m.type()+']', t.slice(0,300)); } });
p.on('pageerror', e => console.log('[pageerror]', String(e.stack||e).slice(0,700)));
await p.goto(url); const T=Date.now();
await p.waitForFunction('window.__error || (window.__llavise?.world?.done && window.__llavise.game?.state?.beat)', null, { timeout: 280000 }).catch(()=>console.log('not ready'));
await p.waitForTimeout(3000); console.log('ready', Math.round((Date.now()-T)/1000), await p.evaluate('JSON.stringify(window.__error||null)'));
if (expr) console.log(JSON.stringify(await p.evaluate(expr)));
for (const v of list.split(';').filter(Boolean)) { const [n, ft, fov='60'] = v.split(':'), [f,t] = ft.split('>').map(s=>s.split(',').map(Number));
  const r = await p.evaluate(async ([f,t,fov]) => { const e=window.__llavise, V=e.player.pos.constructor; e.ui.hud?.(false); const go=()=>{ e.cam.shot(new V(...f), new V(...t), { fov:+fov }); e.gfx.fade=e.gfx.fadeTo=0; }; const T=performance.now(); go(); const id=setInterval(go,60); await new Promise(r=>setTimeout(r,3500)); clearInterval(id); return { tris:e.gfx.renderer.info.render.triangles, calls:e.gfx.renderer.info.render.calls }; }, [f,t,fov]);
  await p.screenshot({ path: `${out}_${n}.png`, timeout: 240000 }); console.log(n, JSON.stringify(r)); }
await b.close();
