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
    const on = k => { const d = new Date(Date.now() + k * 864e5); return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(x => String(x).padStart(2, '0')).join('-'); }; // a cold day, the same for every machine
    await c.route('**/api/weather*', r => r.fulfill({ json: { temp: -12, code: 61, text: 'Lluvia', place: 'Sevilla', days: [0, 1, 2, 3, 4].map(k => ({ date: on(k), min: -10.4, max: 21.8, code: 3, rain: 40 })) } }));
    p.on('pageerror', e => problems.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !m.text().includes('422')) problems.push(m.text() + ' ' + m.location().url); });
    await p.goto(url); await p.waitForSelector('body[data-ready]'); return p;
  };
  // A map with one pharmacy, instead of the real one
  const map = require('http').createServer((q, r) => r.end(q.url === '/api/config' ? '{"location_name":"Mi piso","version":"2026.12"}' : q.url === '/api/conversation/process' ? '{"response":{"response_type":"action_done","speech":{"plain":{"speech":"Luz encendida"}}}}' : q.url.startsWith('/fuera/search') ? JSON.stringify([{ name: 'Farmacia Sol', lat: '37.3895', lon: '-5.9900', extratags: { opening_hours: '24/7', phone: '+34 954 000 111' }, address: { road: 'Calle Sol', city: 'Sevilla' } }]) : '')).listen(48300, '127.0.0.1');
  // Screens that only write down how they are
  const fake = path.join(dir, 'bin'), screen = path.join(dir, 'pantalla'); fs.mkdirSync(fake); fs.writeFileSync(screen, 'On');
  fs.writeFileSync(path.join(fake, 'xset'), `#!/bin/sh\ncase "$*" in *off) echo Off > "${screen}";; *on) echo On > "${screen}";; q) echo "  Monitor is $(cat "${screen}")";; esac\n`, { mode: 0o755 }); process.env.PATH = fake + ':' + process.env.PATH;
  process.env.MILOP_BUSCADOR = 'http://127.0.0.1:48300/?q=';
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
  // What companies send by machine: only what matters is with the rest, and one can say otherwise.
  const posts = async () => (await A.locator('.inbox .post').allTextContents()).join(' | ');
  await go(A, 'bandeja'); let all = await posts(); ok(all.includes('Tu pedido llega') && !all.includes('Solo hoy'), 'the automatic mail that matters is in the inbox, and the rest is not');
  await A.locator('.post', { hasText: 'Tu pedido llega' }).click(); ok(await has(A, '.read .sift', 'parece un pedido'), '...and it says why'); if (shots) await A.screenshot({ path: path.join(shots, 'correo-importante.png') });
  await A.click('[data-act=inbox-filter][data-id=bulk]'); await A.locator('.post', { hasText: 'Solo hoy' }).click(); ok(await has(A, '.read .sift', 'lo he apartado'), 'the rest is kept apart'); if (shots) await A.screenshot({ path: path.join(shots, 'correo-automatico.png') });
  await A.click('[data-act=mail-sender]'); ok(await has(A, '.read .sift', 'como pediste'), 'one can ask to be shown an address always'); await A.click('[data-act=inbox-filter][data-id=personas]'); ok(await has(A, '.inbox .post', 'Solo hoy') && await has(A, '.inbox .post', 'Irene'), '...and it comes to the inbox');
  await A.locator('.post', { hasText: 'Solo hoy' }).click(); await A.click('[data-act=mail-sender]'); ok(await has(A, '.read .sift', 'lo he apartado') && !(await posts()).includes('Solo hoy'), '...and to take it away again');
  await go(A, 'bandeja'); await A.locator('.post', { hasText: 'Club de lectura' }).click(); await A.click('[data-act=chat-drop]'); if (shots) await A.screenshot({ path: path.join(shots, 'borrar-conversacion.png') }); await A.click('[data-act=chat-dropped]');
  ok(await has(A, '.toast', 'Borrada') && await A.locator('.post', { hasText: 'Club de lectura' }).waitFor({ state: 'detached', timeout: 5000 }).then(() => true, () => false) && await has(A, '.post', 'Irene'), 'a conversation can be taken away, and only that one');
  await A.locator('.post', { hasText: 'Irene' }).click(); ok(await has(A, '.say', 'postre'), 'a conversation opens');
  // Talking: on the first screen under the drop, elsewhere beside
  await go(A, 'hoy'); await A.locator('.words', { hasText: 'Marina' }).first().waitFor(); await A.fill('#ask0', '¿cuánto es 18 por 23?'); await A.press('#ask0', 'Enter'); ok(await has(A, '#speech .words', '414'), 'Milop answers under the drop');
  await A.fill('#ask0', 'escribe a Irene que llego tarde'); await A.press('#ask0', 'Enter'); await A.locator('#speech .prop [data-act=no]').click(); ok(await has(A, '#speech .prop', 'Cancelado'), 'what it proposes can be turned down');
  await A.evaluate(() => fetch('/api/put', { method: 'POST', headers: { 'X-Milop': '1' }, body: JSON.stringify({ col: 'settings', id: 'place', fields: { name: 'Sevilla', lat: 37.3891, lon: -5.9845 } }) }));
  await A.fill('#ask0', '¿dónde hay una farmacia abierta?'); await A.press('#ask0', 'Enter'); ok(await has(A, '#speech .found li', 'Calle Sol, Sevilla, 490 m'), 'places are shown with where they are'); ok(await has(A, '#speech .found .yes', 'Abierto todo el día') && await has(A, '#speech .found .btn', '954 000 111'), '...when they open and their number');
  await A.fill('#ask0', 'despiértame de lunes a viernes a las 7'); await A.press('#ask0', 'Enter'); ok(await has(A, '.timers .chip', '07:00 de lunes a viernes'), 'an alarm is on the first screen'); await A.click('.timers [data-act=del]'); ok(await gone(A, '.timers .chip', '07:00'), '...and can be taken off there');
  await go(A, 'tareas'); await A.keyboard.press('Control+j'); ok(await has(A, '#said .a', '414'), 'the conversation opens beside'); await A.fill('#ask', 'añade miel a la compra'); await A.press('#ask', 'Enter'); ok(await has(A, '#said .a', 'iel'), '...and goes on there'); await A.click('[data-act=talk-hide]');
  // A photo, a PDF with letters and one that is only pictures of pages: read here, and sent small
  await go(A, 'hoy'); const paper = await b.newPage(); await paper.setContent('<h1>Factura 2026-114</h1><p>Total a pagar: 84,70 euros antes del 15 de enero.</p>');
  const pdf = await paper.pdf(), jpg = await paper.screenshot({ type: 'jpeg' }); await paper.setContent(`<style>*{margin:0}</style><img style="width:100%" src="data:image/jpeg;base64,${jpg.toString('base64')}">`); const scan = await paper.pdf({ pageRanges: '1' }); await paper.close();
  let got; await A.route('**/api/ask', async r => { got = r.request().postDataJSON(); await r.continue(); });
  const clip = async (...l) => { const [c] = await Promise.all([A.waitForEvent('filechooser'), A.click('.stage [data-act=clip-on]')]); await c.setFiles(l); };
  await A.fill('#ask0', 'a medias'); await clip({ name: 'factura.pdf', mimeType: 'application/pdf', buffer: pdf }, { name: 'mesa.jpg', mimeType: 'image/jpeg', buffer: jpg });
  ok(await has(A, '.stage .paper', 'factura.pdf') && await A.inputValue('#ask0') === 'a medias', 'what is attached shows in the box, with what was written kept');
  await A.fill('#ask0', '¿cuánto hay que pagar?'); await A.press('#ask0', 'Enter'); ok(await has(A, '#speech .words', 'hace falta la IA'), 'without a model it says what is missing');
  ok(got && got.files.length === 2 && got.files[0].text.includes('84,70') && got.files[1].images.length === 1, 'the text of the PDF and the photo are sent'); ok(await A.locator('#speech .paper img').count() === 2 && await A.locator('.stage .ask .paper').count() === 0, '...and shown small with the question');
  await clip({ name: 'escaneado.pdf', mimeType: 'application/pdf', buffer: scan }); await A.press('#ask0', 'Enter'); await A.waitForFunction(() => !document.querySelector('.think')); await A.waitForTimeout(400); ok(got.files[0].images && got.files[0].images.length === 1 && !got.files[0].text, 'a scanned PDF goes as pictures of its pages');
  await clip({ name: 'raro.exe', mimeType: 'application/octet-stream', buffer: Buffer.from('MZ\0\0') }); await A.press('#ask0', 'Enter'); ok(await has(A, '.toast', 'No sé leer') || await has(A, '.toast', 'no sé leer'), 'what cannot be read is said'); ok(await has(A, '.stage .paper', 'raro.exe'), '...and is not lost'); await A.click('.stage [data-act=unclip]'); ok(await gone(A, '.stage .paper', 'raro.exe'), '...and can be taken off'); await A.unroute('**/api/ask');
  // What it is told to remember
  await A.fill('#ask0', 'recuerda que el coche está en la planta 3'); await A.press('#ask0', 'Enter'); await has(A, '#speech .words', 'lo recordaré'); await go(A, 'ajustes'); ok(await has(A, '#s-memoria .line', 'El coche está en la planta 3'), 'what it is told is in the settings');
  await A.fill('#fact-new', 'Soy vegetariana'); await A.press('#fact-new', 'Enter'); ok(await has(A, '#s-memoria .line', 'Soy vegetariana'), '...where more can be added'); await A.click('#s-memoria .line:has-text("coche") [data-act=del]'); ok(await gone(A, '#s-memoria .line', 'coche'), '...or taken off');
  await A.click('#s-casa summary'); await A.fill('#house-url', 'http://127.0.0.1:48300'); await A.fill('#house-token', 'llave'); await A.click('#s-casa .main'); ok(await has(A, '#s-casa .row', 'Mi piso'), 'the house is connected'); await go(A, 'hoy'); await A.fill('#ask0', 'enciende la luz del salón'); await A.press('#ask0', 'Enter'); ok(await has(A, '#speech .words', 'Luz encendida'), '...and obeys');
  // Search
  await A.keyboard.press('Control+k'); await A.fill('#finder', 'garbanzos'); ok(await has(A, '#finds .line', 'Receta de Lola'), 'Ctrl+K finds things'); await A.locator('#finds .line', { hasText: 'Receta de Lola' }).click(); ok(await has(A, '#sheet h2', 'Nota'), '...and opens them'); await A.keyboard.press('Escape');
  // Two devices
  await go(A, 'equipo'); await A.click('[data-act=pair]'); const code = await A.locator('.code').textContent(); ok(/^[A-Z0-9]{4}(-[A-Z0-9]{4}){2}$/.test(code), 'a code to connect: ' + code.length + ' characters'); // (the picture needs a home network address, which a build machine may lack)
  console.log('      picture for the camera: ' + (await A.locator('svg.qr').count() ? 'yes' : 'no home network here'));
  await go(B, 'equipo'); await B.click('[data-act=join]'); await B.fill('#sheet [name=code]', code); await B.fill('#sheet [name=addr]', '127.0.0.1:48201'); await B.click('#sheet .main'); ok(await has(B, '.toast', 'Conectado'), 'the other device connects'); 
  await go(B, 'notas'); ok(await has(B, '.note', 'Receta de Lola'), 'it has everything'); await go(B, 'compra'); await B.fill('#q-buy', 'mantel'); await B.press('#q-buy', 'Enter'); await go(A, 'compra'); ok(await has(A, '#main .line', 'antel'), 'what is added in one appears in the other');
  // On the phone a question comes to the top of the first screen, whatever was being looked at
  await go(B, 'hoy'); await B.locator('#ask0').waitFor(); const top = () => B.evaluate(() => Math.round(document.getElementById('main').scrollTop));
  await B.evaluate(() => { const m = document.getElementById('main'); document.getElementById('ask0').focus(); m.scrollTop = 1e5; }); const low = await top();
  await A.evaluate(() => fetch('/api/ask', { method: 'POST', headers: { 'X-Milop': '1' }, body: JSON.stringify({ text: 'escribe a Irene que ya salgo' }) })); await B.waitForFunction(() => document.getElementById('main').scrollTop === 0, null, { timeout: 6000 }).catch(() => {});
  ok(low > 100 && await top() === 0 && await B.evaluate(() => document.activeElement.id !== 'ask0'), 'a question goes to the top of the phone: from ' + low);
  await A.evaluate(async () => { const all = await (await fetch('/api/all')).json(); for (const [id, p] of Object.entries(all.cols.props)) if (p.state === 'pendiente') await fetch('/api/confirm', { method: 'POST', headers: { 'X-Milop': '1' }, body: JSON.stringify({ id, yes: false }) }); });
  await go(A, 'equipo'); ok(await has(A, '.ship', 'Conectado'), 'each sees the other'); ok(await A.locator('.ships .ship [data-act=device]').count() === 2, 'both are in the list');
  // The screens and the lights of all the computers
  const how = () => fs.readFileSync(screen, 'utf8').trim(), night = (p, what) => p.locator(`#main .night [data-do=${what}]`);
  if (shots) await A.screenshot({ path: path.join(shots, 'pantallas-pc.png') });
  await night(A, 'dark').click(); ok(await has(A, '.toast', 'antallas apagadas') && how() === 'Off', 'one button turns the screens of all the computers off: ' + await A.locator('.toast').last().textContent());
  await night(A, 'bright').click(); ok(await has(A, '.toast', 'antallas encendidas') && how() === 'On', '...and another one turns them on');
  await go(B, 'hoy'); await night(B, 'dark').scrollIntoViewIfNeeded(); if (shots) await B.screenshot({ path: path.join(shots, 'pantallas-movil.png') }); await night(B, 'dark').click(); ok(await has(B, '.toast', 'antallas apagadas') && how() === 'Off', 'they are on the first screen of the phone too');
  await B.waitForTimeout(2500); fs.writeFileSync(screen, 'On'); const dark = () => B.evaluate(async () => (await (await fetch('/api/status')).json()).some(d => d.dark)); let lit = false; for (let k = 0; k < 40 && !lit; k++) { lit = !await dark(); if (!lit) await B.waitForTimeout(400); } ok(lit, 'when somebody touches the computer, Milop knows that they are on again');
  // Settings
  await go(A, 'ajustes'); const looks = await A.locator('[data-act=look]').evaluateAll(l => l.map(e => e.dataset.id)); ok(looks.length === 6, 'six looks to choose from');
  for (const k of [...looks.slice(1), looks[0]]) {
    await A.click(`[data-act=look][data-id=${k}]`); await A.waitForFunction(x => document.documentElement.dataset.look === x, k);
    for (const [p, n] of [[A, 'pc'], [B, 'movil']]) { if (p === B) await go(p, 'hoy'); await p.waitForFunction(x => document.documentElement.dataset.look === x, k, { timeout: 6000 }); await p.waitForTimeout(250); const o = await p.evaluate(() => document.getElementById('main').scrollWidth - document.getElementById('main').clientWidth); if (o > 1) { ok(false, `${k} on ${n} sticks out ${o}px: ${await p.evaluate(() => { const m = document.getElementById('main'), x = m.getBoundingClientRect().right; return [...m.querySelectorAll('*')].filter(e => e.getBoundingClientRect().right > x + 1).slice(0, 4).map(e => `${e.tagName}.${e.className} ${(e.textContent || '').trim().slice(0, 40)}`).join(' | '); })}`); await p.screenshot({ path: `${shots}/fuera-${k}-${n}.png` }); } }
  }
  ok(true, 'every look on both sizes'); await A.fill('#alexa-id', 'cualquiera'); await A.press('#alexa-id', 'Enter'); ok(await has(A, '.toast.bad', 'amzn1'), 'a wrong skill is refused with the reason'); ok(await A.inputValue('#alexa-id') === 'cualquiera', '...and what was typed stays');
  ok(await A.evaluate(() => window.bad) === undefined, 'nothing written by others ran');
  // Every section on both sizes, without anything sticking out
  for (const [p, n] of [[A, 'pc'], [B, 'movil']]) for (const v of ['hoy', 'bandeja', 'agenda', 'tareas', 'compra', 'notas', 'habitos', 'gastos', 'equipo', 'ajustes']) {
    await go(p, v); await p.waitForTimeout(350); const over = await p.evaluate(() => { const m = document.getElementById('main'); return Math.max(m.scrollWidth - m.clientWidth, document.documentElement.scrollWidth - innerWidth); }); if (over > 1) ok(false, `${v} on ${n} sticks out ${over}px`);
    if (shots) await p.screenshot({ path: path.join(shots, `${n}-${v}.png`) });
  }
  // The drop inside the app of the phone, which has two ways to hear
  const P = await B.context().newPage(); P.on('pageerror', e => problems.push('native: ' + e.message)); const orders = []; let pocket = { can: true, ready: false, android: false, kind: 'ligera', sizes: { ligera: 107890539 }, begun: {}, pull: null, error: '' };
  await P.addInitScript(() => { window.told = []; window.MilopNative = new Proxy({}, { get: (_, k) => k === 'ready' ? () => true : (...a) => { window.told.push([k, ...a]); } }); });
  await P.route('**/api/voice', async r => { if (r.request().method() === 'POST') { orders.push(r.request().postDataJSON().do); return r.fulfill({ json: { ok: true } }); } r.fulfill({ json: pocket }); });
  const told = () => P.evaluate(() => window.told.map(t => t[0])), pic = async n => { await P.waitForTimeout(400); if (shots) await P.screenshot({ path: path.join(shots, n + '.png') }); };
  await P.goto(B.url().split('#')[0]); await P.waitForFunction(() => document.body.dataset.ready); await P.waitForTimeout(400); await P.click('#drop-tap'); ok(await has(P, '#sheet[open]', '108 MB'), 'the first time, the drop asks how to hear'); await pic('movil-oir');
  await P.click('#sheet [data-act=voice-android]'); await P.waitForTimeout(200); ok((await told()).includes('listen') && orders.includes('android'), '...with what Android has, it listens at once');
  await P.evaluate(() => milopDeaf('El reconocimiento de voz de Android no contesta en este móvil.')); ok(await has(P, '#sheet[open]', 'no contesta'), 'when that does not work, it says so and offers its own'); await pic('movil-oir-averiado');
  await P.click('#sheet [data-act=voice-first]'); await P.waitForTimeout(300); ok(orders.includes('install') && (await P.evaluate(() => location.hash)).startsWith('#ajustes'), '...and downloads it'); await P.locator('#s-voz').scrollIntoViewIfNeeded(); await pic('movil-voz');
  pocket = { ...pocket, ready: true, sizes: { ligera: 0 } }; await P.reload(); await P.waitForFunction(() => document.body.dataset.ready); await P.waitForTimeout(300); await P.locator('#s-voz').scrollIntoViewIfNeeded(); await pic('movil-voz-lista');
  await P.click('[data-act=voice-now]'); await P.waitForTimeout(900); ok((await told()).includes('listen') && await P.locator('#sheet[open]').count() === 0, 'once it is there, touching the drop is enough'); await P.evaluate(() => milopHearing('')); ok(await has(P, '#speech', 'Te escucho'), '...and it shows that it listens'); await P.evaluate(() => milopHearing(null)); await P.close();
  ok(problems.length === 0, 'no errors in the pages ' + problems.join(' | '));
  await b.close(); map.close(); kids.forEach(k => k.kill()); fs.rmSync(dir, { recursive: true, force: true }); console.log(failed ? failed + ' failed' : 'all right'); process.exit(failed ? 1 : 0);
})().catch(e => { console.log('FAIL', e.message); kids.forEach(k => k.kill()); process.exit(1); });
