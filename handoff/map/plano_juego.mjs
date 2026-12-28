// the plan screen inside the running game: node plano_juego.mjs <outDir> <base>     desktop in ch04, phone in ch02 and landscape phone in ch07
import { chromium } from 'playwright'; import fs from 'fs';
const [O, B = 'http://127.0.0.1:8811'] = process.argv.slice(2); fs.mkdirSync(O, { recursive: true });
const b = await chromium.launch({ args: ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu', '--force_high_performance_gpu', '--autoplay-policy=no-user-gesture-required', '--disable-background-timer-throttling', '--disable-renderer-backgrounding'] });
const st = `(() => { const e = __llavise; return { plan: document.querySelectorAll('.plano').length, paused: e.ui.paused, stack: e.ui.stack.length, t: +e.game.time.toFixed(2), keys: [...e.input.keys], hud: e.ui.hudOn }; })()`;
async function run(n, q, w, h, touch, act) {
  const c = await b.newContext({ viewport: { width: w, height: h }, hasTouch: touch, isMobile: touch }), p = await c.newPage(), E = []; p.on('pageerror', e => E.push(String(e).slice(0, 200))); p.on('console', m => { if (m.type() === 'error') E.push(m.text().slice(0, 200)); });
  try { await p.goto(B + '/' + q); await p.waitForFunction('window.__llavise?.game?.state?.beat', null, { timeout: 60000 }); for (let i = 0; i < 160; i++) { if (await p.evaluate('__llavise.ui.hudOn && __llavise.player.control && !__llavise.ui.modal && !__llavise.ui._line')) break; await p.keyboard.press(await p.evaluate('!!__llavise.ui._choice') ? '1' : 'Enter'); await p.waitForTimeout(120); } await p.waitForTimeout(2500); await act(p, async t => { console.log(n, t, JSON.stringify(await p.evaluate(st))); }, async k => p.screenshot({ path: `${O}/${n}_${k}.png` })); } catch (e) { console.log(n, 'FAILED', String(e).slice(0, 300)); await p.screenshot({ path: `${O}/${n}_fail.png` }).catch(() => {}); }
  console.log(n, 'errors:', E.join(' | ') || 'none'); await c.close();
}
const desk = async (p, say, pic) => {
  await say('playing'); await p.keyboard.down('w'); await p.waitForTimeout(400); await p.keyboard.press('m'); await p.waitForSelector('.plano.on'); await p.waitForTimeout(900); await say('M, W held'); await p.keyboard.up('w'); await pic('1_m'); await p.waitForTimeout(700); await say('still paused?');
  await p.keyboard.press('ArrowRight'); await p.click('.plano-layers button:first-child'); await p.waitForTimeout(1200); await pic('2_arriba');
  await p.mouse.move(400, 400); await p.mouse.wheel(0, 900); await p.waitForTimeout(500); await pic('3_lejos'); await p.keyboard.press('Escape'); await p.waitForTimeout(500); await say('Escape');
  await p.keyboard.press('p'); await p.waitForTimeout(500); await pic('4_pausa'); await say('pause menu'); await p.click('.mlist button:has-text("Plano")'); await p.waitForSelector('.plano.on'); await p.waitForTimeout(500); await say('plan from the pause menu'); await p.keyboard.press('Escape'); await p.waitForTimeout(400); await say('Escape: pause menu stays'); await p.keyboard.press('Escape'); await p.waitForTimeout(400); await say('Escape: playing');
  await p.keyboard.press('Tab'); await p.waitForTimeout(500); await pic('5_diario'); await p.click('.p-foot button:has-text("Plano")'); await p.waitForSelector('.plano.on'); await p.waitForTimeout(400); await p.keyboard.press('m'); await p.waitForTimeout(400); await say('journal, plan, M'); await p.keyboard.press('Escape'); await p.waitForTimeout(400); await say('end');
};
const phone = async (p, say, pic) => {
  await say('playing'); await p.tap('.tb-menu'); await p.waitForTimeout(600); await pic('1_pausa'); await p.tap('.mlist button:has-text("Plano")'); await p.waitForSelector('.plano.on'); await p.waitForTimeout(1000); await say('plan'); await pic('2_plano');
  const s = await p.context().newCDPSession(p), W = p.viewportSize().width / 2, H = p.viewportSize().height * 0.4, T = (type, pts) => s.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y], id) => ({ x, y, id })) });
  await T('touchStart', [[W - 30, H], [W + 30, H]]); for (let i = 1; i <= 8; i++) await T('touchMove', [[W - 30 - i * 9, H], [W + 30 + i * 9, H]]); await T('touchEnd', []); await p.waitForTimeout(400); await pic('3_pellizco');
  await T('touchStart', [[W, H]]); for (let i = 1; i <= 8; i++) await T('touchMove', [[W - i * 12, H + i * 14]]); await T('touchEnd', []); await p.waitForTimeout(400); await pic('4_arrastre');
  await p.tap('.plano-list li:nth-child(3) button'); await p.waitForTimeout(1100); await pic('5_lista'); await p.tap('.plano header button:has-text("Cerrar")'); await p.waitForTimeout(400); await say('Cerrar');
};
const which = process.env.ONLY?.split(','); const J = [['desk_ch04', '?ch=ch04&q=med', 1280, 720, false, desk], ['phone_ch02', '?ch=ch02&q=low', 412, 915, true, phone], ['land_ch07', '?ch=ch07&q=low', 1280, 720, true, phone]].filter(j => !which || which.includes(j[0]));
const next = async () => { while (J.length) await run(...J.shift()); }; await Promise.all([next(), next()]); await b.close();
