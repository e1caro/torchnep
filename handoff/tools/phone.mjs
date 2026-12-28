// node phone.mjs <url> <out.png> [portrait]: open the game as a Pixel 7 would (touch, small screen) and take a picture once a level is up
import { createRequire } from 'module'; const { chromium, devices } = createRequire(import.meta.url)('playwright');
const [url, out, portrait] = process.argv.slice(2);
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-webgl', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
const c = await b.newContext({ ...devices[portrait ? 'Pixel 7' : 'Pixel 7 landscape'] }); const p = await c.newPage();
p.on('pageerror', e => console.log('[error]', String(e).slice(0, 300)));
await p.goto(url); await p.waitForFunction('window.__ready || window.__error', null, { timeout: 180000 }).catch(() => console.log('not ready'));
const r = await p.evaluate(`(async () => { const e = window.__llavise, T = Date.now(); while (!(e.world?.done && e.game.chapter && e.game.state.beat) && Date.now() - T < 240000) await new Promise(r => setTimeout(r, 500)); await new Promise(r => setTimeout(r, 5000)); e.gfx.fade = e.gfx.fadeTo = 0; await new Promise(r => setTimeout(r, 800)); return { q: (await import('./js/core.js')).Q.level, touch: 'ontouchstart' in window, w: innerWidth, h: innerHeight, dpr: devicePixelRatio, beat: e.game.state.beat }; })()`).catch(e => String(e).slice(0, 300));
console.log(JSON.stringify(r)); await p.screenshot({ path: out, timeout: 240000 }); await b.close();
