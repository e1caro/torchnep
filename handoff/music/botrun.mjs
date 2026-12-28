// node botrun.mjs ch01,ch04 [seconds per chapter] [speed]: the test player walks the chapters with sound on; prints every cue with its beat.
// Needs playwright (NODE_PATH) and the game served at GAME (default http://localhost:8801/). Missing mp3 files are replaced by the title theme.
import { createRequire } from 'module'; import fs from 'fs'; const { chromium } = createRequire(import.meta.url)('playwright');
const b = await chromium.launch({ args: ['--use-angle=swiftshader','--enable-webgl','--autoplay-policy=no-user-gesture-required','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });
import { fileURLToPath } from 'url'; const M = fileURLToPath(new URL('../../llavise/assets/music/', import.meta.url)), GAME = process.env.GAME ?? 'http://localhost:8801/';
for (const ch of process.argv[2].split(',')) {
  const p = await b.newPage({ viewport: { width: 320, height: 180 } }), errs = new Set(); p.on('pageerror', e => errs.add('PAGE ' + String(e).slice(0, 200))); p.on('console', m => { const t = m.text(); if (['error','warning'].includes(m.type()) && !/GPU stall|GL Driver|Tone/.test(t)) errs.add(t.slice(0, 160)); });
  await p.route('**/assets/music/*.mp3', r => { const n = r.request().url().split('/').pop(); if (fs.existsSync(M + n)) return r.continue(); return r.fulfill({ path: M + 'llavise.mp3', contentType: 'audio/mpeg' }); });
  await p.goto(`${GAME}?bot=${ch}&q=low&speed=${process.argv[4] ?? 2}`); await p.waitForFunction('window.__llavise?.audio', null, { timeout: 90000 }); await p.evaluate('window.__llavise.audio.init()');
  const t0 = Date.now(); let last; while (Date.now() - t0 < +(process.argv[3] ?? 240) * 1000) { await p.waitForTimeout(3000); const s = await p.evaluate(() => ({ done: window.__done, x: window.__llavise.audio.piece, th: window.__llavise.audio.theme })); last = s; if (s.done) break; }
  const L = await p.evaluate(() => ({ log: window.__llavise.audio.cueLog, rep: window.__report, now: window.__llavise.audio._nodes?.ctx.currentTime })); console.log(`== ${ch} done=${last.done} wall ${((Date.now() - t0) / 1000) | 0}s report ${JSON.stringify(L.rep)?.slice(0, 500)}`);
  let bt = null, o = ''; for (const e of L.log) { if (e.beat !== bt) { bt = e.beat; o += `\n${bt}: `; } o += `[${e.t}] ${e.what}  `; } console.log(o); console.log('errors:', [...errs].join('\n  ') || 'none'); await p.close();
}
await b.close();
