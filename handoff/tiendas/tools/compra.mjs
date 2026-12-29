// node compra.mjs keys|pad|touch "ch03:beat:rueda,ch10:entrada:brisa,..."   goes up to each counter and buys one of everything with the real controls
import { chromium } from "playwright"; import fs from 'fs';
const [dev, list, q = 'low'] = process.argv.slice(2), B = process.env.BASE, out = 'out/tiendas/compra'; fs.mkdirSync(out, { recursive: true });
const b = await chromium.launch({ args: ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu', '--force_high_performance_gpu', '--autoplay-policy=no-user-gesture-required'] });
const c = await b.newContext(dev === 'touch' ? { viewport: { width: 915, height: 412 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 } : { viewport: { width: 1280, height: 720 } });
await c.addInitScript(`window.__pad = null; navigator.getGamepads = () => window.__pad ? [window.__pad] : [];`);
for (const it of list.split(',')) {
  const [ch, beat, k] = it.split(':'), p = await c.newPage(), err = [];
  p.on('pageerror', e => err.push(String(e.stack ?? e).slice(0, 300))); p.on('console', m => { if (m.type() === 'error' || /tiendas/.test(m.text())) err.push(m.text().slice(0, 200)); });
  const E = s => p.evaluate(s), W = ms => p.waitForTimeout(ms), LISTA = `document.querySelector('.td .shop-list')`;
  const espera = async (s, ms = 9000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await E(`!!(${s})`)) return true; await W(120); } return false; };
  const pad = async i => { await E(`(() => { const n = window.__pad ??= { connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) }; n.buttons[${i}].pressed = true; })()`); await W(130); await E(`window.__pad.buttons[${i}].pressed = false`); await W(170); };
  const usa = async () => {
    if (dev === 'keys') return p.keyboard.press('KeyE', { delay: 80 }); if (dev === 'pad') return pad(2);
    if (await E(`!!__llavise.ui._line`)) return p.touchscreen.tap(...await E(`(() => { const r = document.querySelector('.dl-text').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; })()`)); const t = p.locator('[data-act=use]:visible, .prompt:visible').first(); if (await t.count()) await t.tap({ timeout: 2000 }).catch(e => err.push('tap ' + e.message.slice(0, 80))); else err.push('no use button on screen');
  };
  try {
    await p.goto(`${B}/?ch=${ch}${beat ? '&beat=' + beat : ''}&q=${q}&unlock`); await p.waitForFunction('window.__llavise?.world?.done && __llavise.game.g', null, { timeout: 90000 });
    await W(6500); for (let i = 0; i < 60 && !await E(`__llavise.player.control && !__llavise.game.inCine && !__llavise.ui.modal`); i++) { await p.keyboard.press('Enter'); await W(500); }
    const r = await E(`(() => { const e = __llavise, T = e.tiendas.aqui.find(q => q.k === '${k}'); if (!T) return 'NOT HERE'; e.game.state.inv.perras = ${process.env.PERRAS ?? 60}; Object.assign(e.game.state.flags, { trini: 3, cascos: 2, papelon: 2 }); e.game.hudCounts(); const c = T.barra, d = T.L.at(0, 1).clone().sub(T.L.at(0, 0)).normalize(); e.player.teleport(c.clone().addScaledVector(d, 0.25), (T.s.yaw + 180) * Math.PI / 180); e.cam.snap(e.player.yaw); window.__T = T; return 'ok'; })()`);
    await W(1200); const pr = await E(`(document.querySelector('.prompt')?.textContent ?? '') + ' / control ' + __llavise.player.control`);
    await usa(); let open = await espera(LISTA, 4000); for (let j = 0; j < 40 && !open; j++) { if (await E(`!!__llavise.ui._choice`)) { if (dev === 'keys') await p.keyboard.press('Enter', { delay: 60 }); else if (dev === 'pad') await pad(0); else await p.locator('.dl-choices > *:visible').first().tap(); await W(400); } else await usa(); open = await espera(LISTA, 1500); }
    await W(500); await p.screenshot({ path: `${out}/${dev}_${k}.jpg`, type: 'jpeg', quality: 85 });
    const vende = JSON.parse(await E(`JSON.stringify([...(__T.s.carta ?? []), ...(__T.s.vende ?? [])])`)), cosas = await E(`(__T.s.vende ?? []).length`), res = [];
    if (open) for (let i = 0; i < vende.length; i++) {
      const id = vende[i], food = i < vende.length - cosas, n0 = await E(`__llavise.game.state.inv.perras`); if (food && i > 0) continue;
      if (!await espera(LISTA, 40000)) { res.push(id + ': LIST NOT BACK'); break; } await W(450);
      if (dev === 'touch') { const t = p.locator('.td .shop-list > *').nth(i); await t.scrollIntoViewIfNeeded(); await t.tap(); }
      else {
        for (let j = 0; j < 14; j++) { const at = await E(`[...document.querySelectorAll('.td .shop-list > *')].indexOf(document.activeElement)`); if (at === i) break; if (dev === 'keys') await p.keyboard.press(at < i ? 'ArrowDown' : 'ArrowUp', { delay: 50 }); else await pad(at < i ? 13 : 12); await W(60); }
        if (dev === 'keys') await p.keyboard.press('Enter', { delay: 60 }); else await pad(0);
      }
      if (food) { await W(2500); await p.screenshot({ path: `${out}/${dev}_${k}_come.jpg`, type: 'jpeg', quality: 85 }); for (let j = 0; j < 60 && !await E(`!!${LISTA}`); j++) { await usa(); await W(500); } } else { await W(700); await p.screenshot({ path: `${out}/${dev}_${k}_compra.jpg`, type: 'jpeg', quality: 88 }); await W(300); }
      const s = JSON.parse(await E(`JSON.stringify([__llavise.game.state.inv.perras, __llavise.game.state.tiendas.bag['${id}'] ?? 0, __llavise.game.state.tiendas.comido['${id}'] ?? 0])`)); res.push(`${id} -${n0 - s[0]} ${food ? 'eaten ' + s[2] : 'bag ' + s[1]}`);
    }
    if (await espera(LISTA, 6000)) { if (dev === 'keys') await p.keyboard.press('Escape'); else if (dev === 'pad') await pad(1); else await p.locator('.td .p-foot button').last().tap(); }
    const back = await espera(`!document.querySelector('.td') && __llavise.player.control && !__llavise.ui.modal`, 9000); await W(300); const y = await E(`+__llavise.player.pos.y.toFixed(2)`);
    console.log(`${dev} ${k}: ${r} prompt "${pr}" list ${open} | ${res.join(', ')} | control back ${back} y ${y} errors ${err.length} ${err.slice(0, 3).join(' ## ')}`);
  } catch (e) { console.log(`${dev} ${k}: FAILED ${String(e).slice(0, 200)} errors ${err.slice(0, 3).join(' ## ')}`); await p.screenshot({ path: `${out}/${dev}_${k}_fail.jpg`, type: 'jpeg' }).catch(() => {}); }
  await p.close();
}
await b.close(); process.exit(0);
