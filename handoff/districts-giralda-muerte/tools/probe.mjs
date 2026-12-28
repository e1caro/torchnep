// node probe.mjs <url> <waitMs> <js expression evaluated in the page, returning something JSON-able> [out.png] [w] [h]
import { createRequire } from 'module'; const { chromium } = createRequire(import.meta.url)('playwright');
const [url, wait, expr, out, w = 960, h = 540, dsf = 1] = process.argv.slice(2);
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-webgl', '--autoplay-policy=no-user-gesture-required', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: +w, height: +h }, deviceScaleFactor: +dsf });
p.on('pageerror', e => console.log('[error]', String(e).slice(0, 400)));
p.on('console', m => { if (['error', 'warning'].includes(m.type())) console.log('[' + m.type() + ']', m.text().slice(0, 300)); });
await p.goto(url); await p.waitForFunction('window.__ready || window.__error', null, { timeout: 120000 }).catch(() => console.log('not ready'));
await p.waitForTimeout(+wait);
try { console.log(JSON.stringify(await p.evaluate(expr))); } catch (e) { console.log('eval failed', String(e).slice(0, 500)); }
if (out) await p.screenshot({ path: out, timeout: 240000 });
await b.close();
