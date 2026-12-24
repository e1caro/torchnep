// Plays through the interface in a real browser, with two copies of Milop connected to each other.
//   node ui.js <program> [folder for pictures]     CHROME=<path> uses that browser
const { chromium } = require('playwright'); const { spawn } = require('child_process'); const fs = require('fs'), os = require('os'), path = require('path');
const [,, exe, shots] = process.argv; let failed = 0;
const ok = (c, what) => { console.log((c ? 'ok    ' : 'FAIL  ') + what); if (!c) failed++; };
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'milop-')), kids = [];
const start = (name, n, ...more) => new Promise((res, rej) => {
  const c = spawn(exe, ['--sin-ventana', '--datos', path.join(dir, name), '--puerto', 48100 + n, '--puerto-red', 48200 + n, '--puerto-alexa', -1, ...more]); kids.push(c);
  c.stdout.once('data', d => res(String(d).trim())); c.once('exit', x => rej(new Error('closed: ' + x))); c.stderr.on('data', d => console.log(name + ': ' + d));
});
(async () => {
  const b = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {}), problems = [];
  const page = async (url, w, h, extra = {}) => {
    const c = await b.newContext({ viewport: { width: w, height: h }, locale: 'es-ES', reducedMotion: 'reduce', ...extra }), p = await c.newPage();
    p.on('pageerror', e => problems.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !m.text().includes('422')) problems.push(m.text() + ' ' + m.location().url); });
    await p.goto(url); await p.waitForSelector('body[data-ready]'); return p;
  };
  const urlA = await start('a', 1, '--demo'), urlB = await start('b', 2);
  const A = await page(urlA, 1500, 950), B = await page(urlB, 390, 844);
  const go = (p, v) => p.evaluate(x => { location.hash = x; }, v), has = (p, sel, text) => p.locator(sel, { hasText: text }).first().waitFor({ timeout: 6000 }).then(() => true, () => false);
  const gone = (p, sel, text) => p.locator(sel, { hasText: text }).first().waitFor({ state: 'detached', timeout: 6000 }).then(() => true, () => false);

  // Tasks
  await go(A, 'tareas'); await A.fill('#q-task', 'Llamar a Berta mañana a las 9'); await A.press('#q-task', 'Enter');
  ok(await has(A, '#main .line', 'Llamar a Berta'), 'a task written in plain words is added'); ok(await has(A, '#main .line', 'Mañana a las 09:00'), '...with its day and hour');
  ok(await A.inputValue('#q-task') === '', '...and the box is empty again');
  await A.locator('.line', { hasText: 'Llamar a Berta' }).locator('.tick').click(); ok(await gone(A, '#main section .line', 'Llamar a Berta'), 'ticking it takes it off the list');
  await A.locator('.line .t', { hasText: 'DNI' }).click(); await A.fill('#sheet [name=text]', 'Renovar el DNI'); await A.click('#sheet .main'); ok(await has(A, '#main .line', 'Renovar el DNI'), 'a task can be changed');
  // What is half written survives a change from elsewhere
  await A.fill('#q-task', 'a medias'); await A.evaluate(() => fetch('/api/quick', { method: 'POST', headers: { 'X-Milop': '1' }, body: JSON.stringify({ kind: 'task', text: 'desde fuera' }) }));
  await has(A, '#main .line', 'Desde fuera'); ok(await A.inputValue('#q-task') === 'a medias', 'what is half written is kept when something else changes');
  // Calendar
  await go(A, 'agenda'); await A.fill('#q-event', 'Taller de cerámica mañana de 18 a 20'); await A.press('#q-event', 'Enter'); ok(await has(A, '.week .ev', 'Taller de cerámica'), 'an appointment appears in the week');
  await A.locator('.week .ev', { hasText: 'Taller' }).click(); ok(await A.inputValue('#sheet [name=end]') === '20:00', '...with the hour it ends'); await A.click('#sheet [data-act=del]'); ok(await gone(A, '.week .ev', 'Taller'), '...and can be deleted');
  // Shopping
  await go(A, 'compra'); await A.fill('#q-buy', 'dos barras de pan y tomates'); await A.press('#q-buy', 'Enter'); ok(await has(A, '#main .line', 'omates'), 'things for the shopping are split');
  await A.click('.top [data-act=cart]'); ok(await has(A, '#sheet .btn', 'Amazon'), 'the shops open with what is on the list'); await A.click('#sheet footer .btn');
  await A.locator('.line', { hasText: 'Café' }).locator('.tick').click(); await A.fill('#sheet [name=price]', '4,10'); await A.click('#sheet .main'); await gone(A, '#main .line', 'Café');
  await go(A, 'gastos'); ok(await has(A, '#main .line', '4,10'), 'what was bought shows up in the spending');
  await A.fill('#q-spend', '12,50 en gasolina'); await A.press('#q-spend', 'Enter'); ok(await has(A, '.total', '147,69'), 'spending adds up');
  // Notes and habits
  await go(A, 'notas'); await A.click('.top .main'); await A.fill('#sheet textarea', '<img src=x onerror=window.bad=1>'); await A.click('#sheet .main'); ok(await has(A, '.note', '<img src=x'), 'markup in a note is shown as text');
  await go(A, 'habitos'); await A.fill('#q-habit', 'Estirar'); await A.press('#q-habit', 'Enter'); await has(A, '.habit', 'Estirar'); await A.locator('.habit', { hasText: 'Estirar' }).locator('.tick').last().click(); ok(await has(A, '.habit', '1 día'), 'a habit can be ticked');
  // Inbox
  await go(A, 'bandeja'); await A.locator('.post', { hasText: 'Nuria Vidal' }).click(); ok(await has(A, '.read .body', 'encimera'), 'a mail opens'); await A.click('[data-act=mail-task]'); ok(await has(A, '.toast', 'Tarea creada'), 'a mail becomes a task');
  await A.locator('.post', { hasText: 'Irene' }).click(); ok(await has(A, '.say', 'postre'), 'a conversation opens');
  // Talking: on the first screen under the drop, elsewhere beside
  await go(A, 'hoy'); await A.locator('.words', { hasText: 'Marina' }).first().waitFor(); await A.fill('#ask0', '¿cuánto es 18 por 23?'); await A.press('#ask0', 'Enter'); ok(await has(A, '#speech .words', '414'), 'Milop answers under the drop');
  await A.fill('#ask0', 'escribe a Irene que llego tarde'); await A.press('#ask0', 'Enter'); await A.locator('#speech .prop [data-act=no]').click(); ok(await has(A, '#speech .prop', 'Cancelado'), 'what it proposes can be turned down');
  await go(A, 'tareas'); await A.keyboard.press('Control+j'); ok(await has(A, '#said .a', '414'), 'the conversation opens beside'); await A.fill('#ask', 'añade miel a la compra'); await A.press('#ask', 'Enter'); ok(await has(A, '#said .a', 'iel'), '...and goes on there'); await A.click('[data-act=talk-hide]');
  // Search
  await A.keyboard.press('Control+k'); await A.fill('#finder', 'garbanzos'); ok(await has(A, '#finds .line', 'Receta de Lola'), 'Ctrl+K finds things'); await A.locator('#finds .line', { hasText: 'Receta de Lola' }).click(); ok(await has(A, '#sheet h2', 'Nota'), '...and opens them'); await A.keyboard.press('Escape');
  // Two devices
  await go(A, 'equipo'); await A.click('[data-act=pair]'); const code = await A.locator('.code').textContent(); ok(/^[A-Z0-9]{4}(-[A-Z0-9]{4}){2}$/.test(code), 'a code to connect: ' + code.length + ' characters'); // (the picture needs a home network address, which a build machine may lack)
  console.log('      picture for the camera: ' + (await A.locator('svg.qr').count() ? 'yes' : 'no home network here'));
  await go(B, 'equipo'); await B.click('[data-act=join]'); await B.fill('#sheet [name=code]', code); await B.fill('#sheet [name=addr]', '127.0.0.1:48201'); await B.click('#sheet .main'); ok(await has(B, '.toast', 'Conectado'), 'the other device connects'); 
  await go(B, 'notas'); ok(await has(B, '.note', 'Receta de Lola'), 'it has everything'); await go(B, 'compra'); await B.fill('#q-buy', 'mantel'); await B.press('#q-buy', 'Enter'); await go(A, 'compra'); ok(await has(A, '#main .line', 'antel'), 'what is added in one appears in the other');
  await go(A, 'equipo'); ok(await has(A, '.ship', 'Conectado'), 'each sees the other'); ok(await A.locator('.ships .ship [data-act=device]').count() === 2, 'both are in the list');
  // Settings
  await go(A, 'ajustes'); const looks = await A.locator('[data-act=look]').evaluateAll(l => l.map(e => e.dataset.id)); ok(looks.length === 6, 'six looks to choose from');
  for (const k of [...looks.slice(1), looks[0]]) {
    await A.click(`[data-act=look][data-id=${k}]`); await A.waitForFunction(x => document.documentElement.dataset.look === x, k);
    for (const [p, n] of [[A, 'pc'], [B, 'movil']]) { if (p === B) await go(p, 'hoy'); await p.waitForFunction(x => document.documentElement.dataset.look === x, k, { timeout: 6000 }); await p.waitForTimeout(250); const o = await p.evaluate(() => document.getElementById('main').scrollWidth - document.getElementById('main').clientWidth); if (o > 1) ok(false, `${k} on ${n} sticks out ${o}px`); }
  }
  ok(true, 'every look on both sizes'); await A.fill('#alexa-id', 'cualquiera'); await A.press('#alexa-id', 'Enter'); ok(await has(A, '.toast.bad', 'amzn1'), 'a wrong skill is refused with the reason'); ok(await A.inputValue('#alexa-id') === 'cualquiera', '...and what was typed stays');
  ok(await A.evaluate(() => window.bad) === undefined, 'nothing written by others ran');
  // Every section on both sizes, without anything sticking out
  for (const [p, n] of [[A, 'pc'], [B, 'movil']]) for (const v of ['hoy', 'bandeja', 'agenda', 'tareas', 'compra', 'notas', 'habitos', 'gastos', 'equipo', 'ajustes']) {
    await go(p, v); await p.waitForTimeout(350); const over = await p.evaluate(() => { const m = document.getElementById('main'); return Math.max(m.scrollWidth - m.clientWidth, document.documentElement.scrollWidth - innerWidth); }); if (over > 1) ok(false, `${v} on ${n} sticks out ${over}px`);
    if (shots) await p.screenshot({ path: path.join(shots, `${n}-${v}.png`) });
  }
  ok(problems.length === 0, 'no errors in the pages ' + problems.join(' | '));
  await b.close(); kids.forEach(k => k.kill()); fs.rmSync(dir, { recursive: true, force: true }); console.log(failed ? failed + ' failed' : 'all right'); process.exit(failed ? 1 : 0);
})().catch(e => { console.log('FAIL', e.message); kids.forEach(k => k.kill()); process.exit(1); });
