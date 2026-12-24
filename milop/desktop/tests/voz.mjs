// Talks with Milop on a computer without microphone or speakers: what it says goes to a file, and that file is what
// it hears next, so that it is its own voice that calls it.
//   node voz.mjs <program> <folder for what is downloaded> <buena|ligera> bajar     downloads it there, and speaks
//   node voz.mjs <program> <that folder> <buena|ligera> nombre|boton                 the two halves of the test, which can go at once
import { spawn } from 'node:child_process';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import http from 'node:http';
const [, , exe, voz, kind = 'ligera', half] = process.argv, port = 48300 + 10 * ['bajar', 'nombre', 'boton'].indexOf(half), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'milop-voz-')), mic = path.join(dir, 'oye.s16'), out = path.join(dir, 'dice.s16');
let failed = 0; const ok = (c, what) => { console.log((c ? 'ok    ' : 'FAIL  ') + what); if (!c) failed++; }, wait = ms => new Promise(r => setTimeout(r, ms));
fs.mkdirSync(voz, { recursive: true });
if (half === 'bajar') fs.symlinkSync(path.resolve(voz), path.join(dir, 'voz'), 'junction');
else { fs.mkdirSync(path.join(dir, 'voz')); for (const f of fs.readdirSync(voz, { withFileTypes: true })) { const a = path.resolve(voz, f.name), b = path.join(dir, 'voz', f.name); if (f.isDirectory()) fs.symlinkSync(a, b, 'junction'); else if (f.name !== 'ajustes.json') fs.copyFileSync(a, b); } }
const p = spawn(exe, ['--sin-ventana', '--demo', '--datos', dir, '--puerto', port + 1, '--puerto-red', port + 2, '--puerto-alexa', '-1'], { env: { ...process.env, MILOP_PRUEBA_MICRO: mic, MILOP_PRUEBA_ALTAVOZ: out } });
p.stderr.on('data', d => { const t = String(d); if (/voice|panic|fatal/.test(t)) process.stdout.write(t); });
const url = String(await new Promise((r, no) => { p.stdout.once('data', r); p.once('exit', c => no(new Error('closed: ' + c))); })).trim(), u = new URL(url), cookie = 'milop=' + u.searchParams.get('k');
const call = async (what, body) => { const r = await fetch(u.origin + '/api/' + what, { method: body ? 'POST' : 'GET', headers: { cookie, 'X-Milop': '1' }, body: body && JSON.stringify(body) }), j = await r.json(); if (!r.ok) throw new Error(j.error); return j; };
const seen = []; let info = {};
http.get(u.origin + '/api/events', { headers: { cookie } }, r => { let b = ''; r.setEncoding('utf8'); r.on('data', d => { b += d; const l = b.split('\n\n'); b = l.pop(); for (const m of l) { const k = /^event: (.*)$/m.exec(m), v = /^data: (.*)$/m.exec(m); if (!k || !v) continue; const e = { k: k[1], v: JSON.parse(v[1]), t: Date.now() }; seen.push(e); if (e.k === 'voice') { info = { ...info, ...e.v }; if (process.env.VER && e.v.state) console.log('      ' + JSON.stringify({ state: e.v.state, text: e.v.text, by: e.v.by })); } } }); }).on('error', () => {});
const until = async (fn, ms) => { for (const end = Date.now() + ms; Date.now() < end; await wait(60)) { const x = fn(); if (x) return x; } return false; };
// What it says, as something it can hear: from 22050 to 16000 samples a second.
function heard(raw) { const x = new Int16Array(raw.buffer, raw.byteOffset, raw.length >> 1), n = Math.floor(x.length * 16000 / 22050), y = new Int16Array(n); for (let i = 0; i < n; i++) { const a = i * 22050 / 16000, j = Math.floor(a); y[i] = .6 * (x[j] + (a - j) * ((x[j + 1] ?? x[j]) - x[j])); } return Buffer.from(y.buffer); }
const speech = async text => { const from = fs.existsSync(out) ? fs.statSync(out).size : 0, n = seen.length; await call('voice', { do: 'say', text }); let k = -1; await until(() => (k = seen.findIndex((e, i) => i >= n && e.k === 'voice' && e.v.state === 'speaking')) >= 0, 15e3); await until(() => seen.slice(k).some(e => e.k === 'voice' && e.v.state === 'ready'), 30e3); return heard(fs.readFileSync(out).subarray(from)); };
const talk = async (sound, ms = 25e3) => { await wait(500); const n = seen.length, t = Date.now(); fs.writeFileSync(mic + '.w', sound); fs.renameSync(mic + '.w', mic); const lit = await until(() => seen.slice(n).find(e => e.k === 'voice' && e.v.state === 'listening'), ms), order = await until(() => seen.slice(n).find(e => e.k === 'voice' && e.v.state === 'thinking' && e.v.text), lit ? ms : 1), said = order && await until(() => { const l = seen.slice(n), k = l.indexOf(order); return l.slice(k).find(e => e.k === 'changes' && e.v.some(c => c.col === 'chat' && c.doc && c.doc.role === 'milop')); }, ms), end = order && await until(() => { const l = seen.slice(n); return l.slice(l.indexOf(order) + 1).find(e => e.k === 'voice' && (e.v.state === 'ready' || e.v.state === 'listening')); }, ms); return { lit: lit && lit.t - t, order: order && order.v.text, said: said && said.v.find(c => c.doc && c.doc.role === 'milop').doc.text, state: end && end.v.state, levels: seen.slice(n).filter(e => e.k === 'level').map(e => e.v) }; };
try {
  info = await call('voice'); ok(info.can, 'this computer can be talked to');
  let t = Date.now(); await call('voice', { do: 'install', kind }); const done = await until(() => info.pull === null && info.ready || info.pull && info.pull.error, 600e3); ok(done === true, `turned on in ${Math.round((Date.now() - t) / 1000)} s ` + ((info.pull || {}).error || ''));
  t = Date.now(); ok(await until(() => info.awake, 60e3), `awake in ${((Date.now() - t) / 1000).toFixed(1)} s`);
  if (half === 'bajar') {
  const a = await speech('Milop, ¿qué tengo mañana?'); ok(a.length > 16000 * 2, `it speaks: ${(a.length / 32000).toFixed(1)} s`); const lv = seen.filter(e => e.k === 'level').map(e => e.v); ok(lv.length > 15 && Math.max(...lv) > .4 && Math.min(...lv) < .2, `...and the sphere moves with it: ${lv.length} levels from ${Math.min(...lv)} to ${Math.max(...lv)}`);
  }
  if (half === 'nombre') {
  const names = []; for (const s of ['Milop, ¿qué tengo mañana?', 'Oye Milop, añade leche y pan a la compra.', 'Mílop, ¿tengo mensajes nuevos?']) names.push([s, await speech(s)]);
  await wait(600); let good = 0; for (const [s, x] of names) { const r = await talk(x, 9e3); if (r.order) good++; console.log(`      «${s}» -> ${r.order ? `«${r.order}», lit after ${r.lit} ms: ${r.said}` : 'not for it'}`); await until(() => info.state === 'ready', 20e3); }
  ok(good >= (kind === 'buena' ? 3 : 1), `${good} of 3 orders by its name`);
  const no = await talk(await speech('Mañana comemos en casa de la abuela, así que compra pan.'), 6e3); ok(!no.lit, 'what is not for it is left alone');
  }
  if (half === 'boton') {
  const b = await speech('Recuérdame mañana a las ocho sacar la basura.'); await wait(500); await call('voice', { do: 'listen' }); let r = await talk(b); ok(/basura/i.test(r.order), 'with the button there is no need for the name: ' + r.order); ok(/basura/i.test(r.said), '...and it answers: ' + r.said); ok(r.levels.length > 10, '...moving with who talks'); await until(() => info.state === 'ready', 20e3);
  // A question and its answer. No two readings of the made-up voice are the same, and it swallows some names: it may try again.
  const ask = async (answer, states) => {
    for (let i = 0; i < 4; i++) {
      await until(() => info.state === 'ready', 20e3); const m = await speech('Escribe a Irene que llego tarde.'), a = await speech(answer); await call('voice', { do: 'listen' }); const r = await talk(m);
      if (r.state !== 'listening' || !/Irene/.test(r.said)) { console.log(`      heard «${r.order}»`); await call('voice', { do: 'stop' }); continue; }
      await wait(400); const k = seen.length; fs.writeFileSync(mic + '.w', a); fs.renameSync(mic + '.w', mic);
      if (await until(() => seen.slice(k).find(e => e.k === 'changes' && e.v.some(c => c.col === 'props' && c.doc && states.includes(c.doc.state))), 12e3)) return r.said;
      console.log('      and then: ' + JSON.stringify(seen.slice(k).filter(e => e.k === 'voice' && e.v.text).map(e => e.v.text).pop())); await call('voice', { do: 'stop' });
    }
  };
  let q = await ask('No, déjalo.', ['cancelado']); ok(q, 'what needs a yes is asked, and a no is a no: ' + q);
  q = await ask('Sí, adelante.', ['haciendo', 'hecho', 'error']); ok(q, '...and a yes is a yes'); await until(() => info.state === 'ready', 20e3);
  // Teaching it the name
  const w = await speech('Oye, ¡Milop!'); await wait(400); await call('voice', { do: 'learn' }); for (let i = 0; i < 3; i++) { await wait(700); const was = info.lesson; fs.writeFileSync(mic + '.w', w); fs.renameSync(mic + '.w', mic); await until(() => info.lesson !== was, 8e3); } ok(await until(() => info.taught, 6e3), 'it learns how the name sounds here: ' + JSON.stringify(JSON.parse(fs.readFileSync(path.join(dir, 'voz', 'ajustes.json'))).names));
  await call('voice', { do: 'say', text: 'Esto es una frase muy larga que nadie va a dejar terminar, porque a mitad de camino se pulsa la gota y se calla.' }); await until(() => info.state === 'speaking', 9e3); await wait(900); t = Date.now(); await call('voice', { do: 'stop' }); ok(await until(() => info.state === 'ready', 3e3) && Date.now() - t < 700, 'it stops talking at once');
  }
} catch (e) { ok(false, e.stack); }
p.kill(); await wait(1500); for (const f of half === 'bajar' ? ['voz'] : ['motor', 'habla', kind].map(x => 'voz/' + x)) try { fs.unlinkSync(path.join(dir, f)); } catch { /* a junction on Windows is a folder */ fs.rmdirSync(path.join(dir, f)); } fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5 }); console.log(failed ? failed + ' failed' : 'all right'); process.exit(failed ? 1 : 0);
