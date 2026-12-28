globalThis.location = { search: '' }; globalThis.window = {};
const { makeLock } = await import('/home/user/torchnep/llavise/js/lock.js');
const env = { sfx() {}, note() {}, buzz() {}, shake() {}, noise() {} };
for (const [id, pins] of [['ch06/secreto', 4], ['ch06/voz_humana', 5]]) for (const slow of [1, 0.25]) {
  const s = makeLock({ id, pins, title: id, notes: true }, env, 0); let T = 0.5, want = 0, down = false, x = 0, maxClean = 0, t = 0, sets = 0, tries = 0;
  const DT = 1 / 60; for (let i = 0; i < 60; i++) s.step(DT, { T, x: 0.5, want: 0, down: false });   // air up
  while (t < 120 && !s.done) { const k = s.P.findIndex(p => !p.set); x = (k + 0.5) / s.n; if (!down) { for (let i = 0; i < 6; i++) { s.step(DT, { T, x, want: 0, down: false }); t += DT; } s.cur = k; down = true; want = s.base(); s.press(); tries++; }
    want = Math.min(1.1, want + 0.17 * DT * (s.clean > 0 ? slow : 1)); const got = s.got; s.step(DT, { T, x, want, down }); t += DT; maxClean = Math.max(maxClean, s.clean); if (s.got > got) { sets++; down = false; s.release(); want = 0; } else if (want >= 1.1) { down = false; s.release(); want = 0; for (let i = 0; i < 200; i++) { s.step(DT, { T, x, want: 0, down: false }); t += DT; } } }
  console.log(id, 'ramp x' + slow + ' while clean:', s.done ? 'OPEN' : 'not open', 'in', t.toFixed(0), 's, pipes set', sets, 'of', s.n, 'holds', tries, 'best clean', maxClean.toFixed(2), '(needs 0.75)');
}
