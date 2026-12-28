// node phone_title.mjs <out.png> [portrait]: the title screen as a Pixel 7 shows it
import { createRequire } from 'module'; const { chromium, devices } = createRequire(import.meta.url)('playwright');
const [out, portrait] = process.argv.slice(2);
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-webgl', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
const c = await b.newContext({ ...devices[portrait ? 'Pixel 7' : 'Pixel 7 landscape'] }); const p = await c.newPage();
p.on('pageerror', e => console.log('[error]', String(e).slice(0, 300)));
const t0 = Date.now(); await p.goto('http://localhost:8801/'); await p.waitForFunction('window.__ready || window.__error', null, { timeout: 240000 }).catch(() => console.log('not ready'));
console.log('ready after', Math.round((Date.now() - t0) / 1000), 's'); await p.waitForTimeout(7000);
console.log(JSON.stringify(await p.evaluate(`({ text: document.body.innerText.replace(/\\s+/g, ' ').slice(0, 260), w: innerWidth, h: innerHeight })`))); await p.screenshot({ path: out, timeout: 240000 }); await b.close();
