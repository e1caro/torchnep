// Runs the program's self-check (selftest.js) in Chromium against frontend/, with a stand-in for the program.
//   python3 build.py --frontend && NODE_PATH=$(npm root -g) node tests/browser.mjs [full|restart]
// Exits with the number of failures. The stand-in keeps "saved.json" in memory for the length of the run.
import { createRequire } from 'module'; import http from 'http'; import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const { chromium } = createRequire(import.meta.url)('playwright');
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.join(here, '..', 'frontend'), mode = process.argv[2] || 'full';
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css', '.json': 'application/json', '.wasm': 'application/wasm', '.woff2': 'font/woff2', '.png': 'image/png', '.svg': 'image/svg+xml', '.ink': 'text/plain; charset=utf-8' };
let saved = null;
const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://x'); let p = decodeURIComponent(url.pathname); if (p === '/') p = '/index.html';
  if (p === '/store.js') { res.writeHead(200, { 'Content-Type': TYPES['.js'] }); return res.end(`window.__deskRun="run1";\nwindow.__deskStore=${saved ?? 'null'};\n`); }
  const file = path.join(root, p); if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); return res.end('not found'); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] ?? 'application/octet-stream' }); fs.createReadStream(file).pipe(res);
});
await new Promise(r => server.listen(0, '127.0.0.1', r)); const port = server.address().port;
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl', '--autoplay-policy=no-user-gesture-required'] });
const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
let done = null; const finished = new Promise(r => { done = r; });
await page.exposeFunction('__report', line => { console.log(line); });
await page.exposeFunction('__done', n => done(n));
await page.exposeFunction('__saveStore', text => { saved = text; });
await page.addInitScript(() => { window.go = { main: { SelfTest: { Report: l => window.__report(l), Done: n => window.__done(n) }, Desk: { SaveStore: t => window.__saveStore(t), Quit() {} } } }; });
const selftest = fs.readFileSync(path.join(here, 'selftest.js'), 'utf8');
page.on('pageerror', e => console.log('[page error]', String(e).slice(0, 300)));
page.on('domcontentloaded', () => { page.evaluate(`window.__selftestMode=${JSON.stringify(mode)};${selftest}`).catch(() => {}); });
await page.goto(`http://127.0.0.1:${port}/`);
const failed = await Promise.race([finished, new Promise(r => setTimeout(() => r(99), 14 * 60000))]);
console.log(failed === 99 ? 'the self-check did not finish' : `${failed} failed`);
await browser.close(); server.close(); process.exit(failed);
