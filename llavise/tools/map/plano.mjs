// Opens the plan screen by itself at desktop and phone size, clicks through it, saves pictures (needs playwright). node tools/map/plano.mjs <base url> <outPrefix>
import { createRequire } from 'module'; const { chromium } = createRequire(import.meta.url)('playwright');
const b = await chromium.launch(), [B, O] = process.argv.slice(2);
for (const [n, w, h, mob] of [['desk', 1280, 720, 0], ['phone', 390, 800, 1]]) {
  const p = await b.newPage({ viewport: { width: w, height: h }, hasTouch: !!mob }); p.on('pageerror', e => console.log('ERR', e.message)); p.on('console', m => m.type() === 'error' && console.log(m.text()));
  await p.goto(B + '/tests/preview.html', { waitUntil: 'commit' }).catch(() => {}); await p.goto(B + '/assets/map/santacruz.json');
  await p.evaluate(async () => { document.body.innerHTML = '<button id=x>x</button>'; const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = '/css/ui.css'; document.head.append(l); await new Promise(r => l.onload = r);
    const eng = window.eng = { world: { id: 'santacruz' }, player: { pos: { x: -16, z: -35 } }, game: { state: { done: ['ch01', 'ch02', 'ch03', 'ch04'], chapter: 'ch05' } } }; const m = await import('/js/plano.js'); window.done = 0; m.openPlano(eng).then(() => window.done = 1); });
  await p.waitForSelector('.plano.on', { timeout: 20000 }); await p.waitForTimeout(1500); await p.screenshot({ path: `${O}_${n}_1.png` });
  await p.mouse.move(w / 3, h / 2); await p.mouse.wheel(0, 700); await p.waitForTimeout(800); await p.click('text=Abajo'); await p.waitForTimeout(2500); await p.screenshot({ path: `${O}_${n}_2.png` });
  await p.click('.plano-list li:nth-child(4) button'); await p.waitForTimeout(1800); await p.mouse.move(w / 3, h / 2); await p.mouse.down(); await p.mouse.move(w / 3 + 60, h / 2 + 30, { steps: 4 }); await p.mouse.up(); await p.waitForTimeout(500); await p.screenshot({ path: `${O}_${n}_3.png` });
  await p.keyboard.press('Escape'); await p.waitForTimeout(300); console.log(n, 'closed', await p.evaluate('window.done'), await p.evaluate('document.querySelectorAll(".plano").length'));
}
await b.close();
