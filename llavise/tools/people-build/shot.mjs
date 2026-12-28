// node shot.mjs <url> <out.png> [w=1280] [h=720] [waitMs=1500] [evalJS]
import { createRequire } from 'module'; const { chromium } = createRequire(import.meta.url)('playwright');
const [url, out, w = '1280', h = '720', wait = '1500', js = ''] = process.argv.slice(2);
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl', '--autoplay-policy=no-user-gesture-required'] });
const p = await b.newPage({ viewport: { width: +w, height: +h }, deviceScaleFactor: 1 });
p.on('console', m => { const t = m.text(); if (!/GPU stall|GL Driver Message/.test(t)) console.log('[' + m.type() + ']', t.slice(0, 600)); });
p.on('pageerror', e => console.log('[pageerror]', String(e.stack || e).slice(0, 900)));
await p.goto(url, { waitUntil: 'load' });
try { await p.waitForFunction('window.__done===true||window.__ready===true', null, { timeout: 60000 }); } catch (e) { console.log('[timeout waiting for __done/__ready]'); }
if (js) { try { const r = await p.evaluate(js); if (r !== undefined) console.log('[eval]', JSON.stringify(r)); } catch (e) { console.log('[eval error]', String(e).slice(0, 400)); } }
await p.waitForTimeout(+wait);
await p.screenshot({ path: out });
await b.close();
