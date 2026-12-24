// The interface as the window of a computer shows it: without a bar, with its three buttons, in every look and size, up to the largest screens.
//   node window.js <program> [folder for pictures]     CHROME=<path> uses that browser
const { chromium } = require('playwright'); const { spawn } = require('child_process'); const fs = require('fs'), os = require('os'), path = require('path');
const [,, exe, shots] = process.argv; let failed = 0;
const ok = (c, what) => { console.log((c ? 'ok    ' : 'FAIL  ') + what); if (!c) failed++; };
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'milop-v-'));
const kid = spawn(exe, ['--sin-ventana', '--demo', '--datos', dir, '--puerto', 48111, '--puerto-red', 48211, '--puerto-alexa', -1]);
const LOOKS = ['aurora', 'mercurio', 'nube', 'brasa', 'tinta', 'laguna'];
(async () => {
  const url = await new Promise((res, rej) => { kid.stdout.once('data', d => res(String(d).trim())); kid.once('exit', x => rej(new Error('closed: ' + x))); });
  if (shots) fs.mkdirSync(shots, { recursive: true });
  const b = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {}), problems = [];
  const open = async (width, height) => {
    const c = await b.newContext({ viewport: { width, height }, locale: 'es-ES', reducedMotion: 'reduce' }), p = await c.newPage(); p.on('pageerror', e => problems.push(e.message));
    await p.route('**/api/weather*', r => r.fulfill({ json: { temp: -12, code: 61, text: 'Lluvia', place: 'Sevilla', days: [{ date: '2026-01-01', min: -10.4, max: 21.8, code: 3, rain: 40 }] } }));
    // What the library that opens the window puts in the page
    await p.addInitScript(() => { window.told = []; Object.defineProperty(window.chrome || (window.chrome = {}), 'webview', { value: { postMessage: s => window.told.push(s) } }); for (const [k, n] of [['outerWidth', 'availWidth'], ['outerHeight', 'availHeight']]) Object.defineProperty(window, k, { get: () => window.large ? screen[n] : k === 'outerWidth' ? innerWidth : 300 }); Object.defineProperty(window, 'screenX', { get: () => (screen.availLeft || 0) + (window.apart || 0) }); Object.defineProperty(window, 'screenY', { get: () => screen.availTop || 0 }); });
    await p.goto(url); await p.waitForSelector('body[data-ready]'); return p;
  };
  const W = await open(1100, 760), M = W.mouse, said = () => W.evaluate(() => window.told.splice(0).join(' '));
  ok(await W.locator('#win button').count() === 3, 'the window has its three buttons');
  for (const n of ['Minimizar', 'Maximizar', 'Cerrar']) await W.click(`#win [title=${n}]`); ok(await said() === 'Wm Wt Q', '...and each does its own');
  await M.move(500, 14); await M.down(); await M.move(501, 15); const still = await said(); await M.move(530, 40, { steps: 4 }); await M.up(); ok(!still && await said() === 'drag', 'it is moved by the top');
  await M.dblclick(500, 14); ok(await said() === 'Wt', 'two clicks there make it large');
  await M.move(500, 400); await M.down(); await M.move(540, 460, { steps: 4 }); await M.up(); await M.dblclick(500, 300); ok(!await said(), '...and nowhere else');
  let wrong = '';
  for (const [x, y, e] of [[2, 400, 'w'], [1098, 400, 'e'], [500, 758, 's'], [3, 757, 'sw'], [1097, 757, 'se'], [2, 2, 'nw'], [500, 1, 'n']]) {
    await M.move(x, y); const on = await W.evaluate(() => document.documentElement.dataset.edge); await M.down(); await M.up(); const got = await said(); if (on !== e || got !== `resize:${e}-resize`) wrong += ` ${e}: ${on} ${got}`;
  }
  ok(!wrong, 'its edges stretch it' + wrong);
  const large = v => W.evaluate(x => { window.large = x; dispatchEvent(new Event('resize')); }, v);
  await large(true); ok(await W.locator('#win [title=Restaurar]').count() === 1, 'large, the button gives it its size back'); await M.click(2, 400); ok(!await said(), '...and it has no edges'); await W.evaluate(() => { window.apart = 40; }); await M.move(3, 400); ok(await W.evaluate(() => document.documentElement.dataset.edge) === 'w', '...unless it is somewhere else, only as big'); await W.evaluate(() => { window.apart = 0; }); await large(false);
  await W.keyboard.press('Control+k'); await W.waitForSelector('#finder'); const q = await W.locator('#win [title=Minimizar]').boundingBox(); await M.click(q.x + 20, q.y + 12);
  ok(await said() === 'Wm' && await W.locator('#finder').isVisible(), 'the buttons answer behind a dialog too'); await W.context().close();
  // Nothing of the page may be under the buttons. Each size on its own page, at the same time.
  const pages = await Promise.all([[2560, 1392], [3440, 1400], [1500, 900], [900, 700], [420, 700]].map(async ([w, tall]) => [w, await open(w, tall)])), under = [];
  for (const k of LOOKS) {
    const [, first] = pages[0]; await first.evaluate(() => { location.hash = 'ajustes'; }); await first.click(`[data-act=look][data-id=${k}]`);
    await Promise.all(pages.map(async ([w, p]) => {
      await p.waitForFunction(x => document.documentElement.dataset.look === x, k);
      for (const v of ['hoy', 'agenda', 'ajustes']) {
        await p.evaluate(x => { location.hash = x; }, v); await p.waitForSelector(`.p-${v}`); await p.waitForTimeout(250);
        const l = await p.evaluate(() => {
          const win = document.getElementById('win'), b = win.getBoundingClientRect(), found = []; win.style.pointerEvents = 'none';
          for (let y = 2; y < b.bottom; y += 6) for (let x = b.left + 2; x < b.right; x += 6) { const e = document.elementFromPoint(x, y); if (e && e.closest('#main,#dock,#talk,#orb') && !e.matches('#main,.page')) found.push(e.outerHTML.slice(0, 90)); }
          win.style.pointerEvents = '';
          // ...nor what one presses under the drop
          const d = document.getElementById('drop').getBoundingClientRect(), r = d.width * .2, X = d.left + d.width / 2, Y = d.top + d.height / 2;
          if (document.getElementById('orb').dataset.at === 'corner') for (const e of document.querySelectorAll('#main .head button,#main header button,#main h1')) { const q = e.getBoundingClientRect(); if (q.width && q.right > X - r && q.left < X + r && q.bottom > Y - r && q.top < Y + r) found.push('drop: ' + e.outerHTML.slice(0, 90)); }
          // The drop fills the place kept for it, and on a large screen the first page fills the window
          const well = document.querySelector('#main [data-well]'), a = well && well.getBoundingClientRect(), t = document.getElementById('drop-tap').getBoundingClientRect();
          if (a && a.width && (Math.abs(a.left + a.width / 2 - t.left - t.width / 2) > 2 || Math.abs(a.top + a.height / 2 - t.top - t.height / 2) > 2 || Math.abs(a.width - t.width) > 3)) found.push(`the drop is not in its place: ${[a.left, a.top, a.width, t.left, t.top, t.width].map(Math.round)}`);
          const home = document.querySelector('.home'); if (home && innerWidth > 1100) { const q = home.getBoundingClientRect(); if (q.height < innerHeight * .93 || (innerWidth / innerHeight < 2 && q.width < innerWidth * .88)) found.push(`empty around: ${Math.round(q.width)}x${Math.round(q.height)}`); }
          const m = document.getElementById('main'); if (m.scrollWidth - m.clientWidth > 1 || document.documentElement.scrollWidth - innerWidth > 1 || document.documentElement.scrollHeight - innerHeight > 1) found.push('something sticks out');
          return found;
        });
        if (l.length) under.push(`${k} ${w} ${v}: ${l[0]}`); if (shots) await p.screenshot({ path: path.join(shots, `ventana-${k}-${w}-${v}.png`) });
      }
    }));
  }
  ok(!under.length, 'nothing is under the buttons, in any look or size ' + under.join(' | '));
  // With the conversation open and a dialog, on the large one
  const [, big] = pages[0]; await big.evaluate(() => { location.hash = 'tareas'; }); await big.keyboard.press('Control+j'); await big.waitForSelector('#app.talking'); await big.waitForTimeout(300);
  const side = await big.evaluate(() => { const q = document.getElementById('talk').getBoundingClientRect(), b = document.getElementById('win').getBoundingClientRect(), a = document.querySelector('#talk [data-well]').getBoundingClientRect(), t = document.getElementById('drop-tap').getBoundingClientRect(); return [q.top - b.bottom, innerHeight - q.bottom, innerWidth - q.right, a.left - t.left, a.top - t.top].map(Math.round); });
  ok(side[0] >= 0 && side[1] >= 0 && side[2] >= 0 && Math.abs(side[3]) < 3 && Math.abs(side[4]) < 3, 'the conversation fits beside, with the drop in its place ' + side); if (shots) await big.screenshot({ path: path.join(shots, 'grande-hablar.png') });
  await big.keyboard.press('Control+k'); await big.waitForSelector('#finder'); const box = await big.locator('#sheet').boundingBox(); ok(Math.abs(box.x + box.width / 2 - 1280) < 4 && box.y > 0 && box.y + box.height < 1392, 'a dialog is in the middle'); if (shots) await big.screenshot({ path: path.join(shots, 'grande-cuadro.png') });
  ok(!problems.length, 'no errors in the page ' + problems.join(' | '));
  await b.close(); console.log(failed ? failed + ' failed' : 'all right');
})().catch(e => { failed++; console.log('FAIL', e.message); }).finally(() => { kid.once('exit', () => { fs.rmSync(dir, { recursive: true, force: true }); process.exit(failed ? 1 : 0); }); kid.kill(); });
