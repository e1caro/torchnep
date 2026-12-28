// a person at the padlock: does not know the force each pin wants, finds it by trial (too short / too far), and lets go 50 ms off
globalThis.location = { search: '' }; globalThis.window = {};
const { makeLock } = await import('/home/user/torchnep/llavise/js/lock.js'); const { PINS, TIME } = await import('/home/user/torchnep/llavise/tests/lock_pins.js');
const env = { sfx() {}, note() {}, buzz() {}, shake() {}, noise() {} }, DT = 1 / 60, gauss = () => { let u = 0; for (let i = 0; i < 6; i++) u += Math.random(); return (u - 3) / 0.707; };
function person(id, fails = 0, sd = 0.05) {
  const s = makeLock({ id, pins: PINS[id] ?? 3, title: id, time: TIME[id] ?? 0 }, env, fails); let T = 0, down = false, strikes = 0; const rate = 0.62 + 0.04 * s.d, step = (n = 1) => { for (let i = 0; i < n && !s.done; i++) s.step(DT, { T, x: 0.5, want: 0, down }); }, wait = sec => step(Math.round(sec / DT));
  const hit = f => { down = true; s.press(); const until = Math.min(0.97, Math.max(0.08, f + gauss() * sd * rate)); while (s.pow < until && s.ch < 1) step(); down = false; s.release(); strikes++; };
  // first: a good hard blow, and the shackle when the most pins are near their line, give or take the same 50 ms
  for (let tries = 0; tries < 6 && !s.got && s.t < 240; tries++) { T = 0; wait(0.5); hit(0.72); let best = 0, at = 0; const probe = makeLock({ id, pins: PINS[id] ?? 3, title: id }, env, fails); const cross = s.P.map(p => { const v0 = p.v, d = v0 * v0 - 2 * 3.2 * p.need; return d > 0 ? [(v0 - Math.sqrt(d)) / 3.2, (v0 + Math.sqrt(d)) / 3.2] : []; }); for (let t = 0; t < 1.6; t += 0.01) { const k = s.P.filter((p, i) => { const y = p.v * t - 1.6 * t * t; return Math.abs(y - p.need) < s.w; }).length; if (k > best) { best = k; at = t; } } wait(Math.max(0.02, at + 0.03 + gauss() * sd)); T = 1; wait(0.9); if (!s.got) { T = 0; wait(0.6); } }
  if (!s.got) return { done: false, t: s.t, strikes };
  let guess = 0.55, stp = 0.14, focus = null;
  while (!s.done && s.t < 240 && strikes < 80) { const p = s.P.find(q => !q.set); if (!p) break; if (p !== focus) { focus = p; stp = 0.12; } hit(guess); const top = p.top; wait(1.0); if (s.got === 0) { T = 0; wait(0.5); return { done: false, t: s.t, strikes, lostAll: true }; } if (p.set) continue; const short = top < p.need; guess = Math.min(0.8, Math.max(0.1, guess + (short ? stp : -stp))); stp = Math.max(0.025, stp * 0.62); wait(0.35); }
  return { done: s.done, t: s.t, strikes, limit: s.time };
}
for (const id of ['jueves/trastero', 'ch05/cadena', 'ch07/obras', 'ch08/mateo', 'ch11/2']) for (const f of [0, 3]) { const R = Array.from({ length: 300 }, () => person(id, f)), ok = R.filter(r => r.done), ts = ok.map(r => r.t).sort((a, b) => a - b), lim = R[0].limit || 0, q = p => ts.length ? ts[Math.min(ts.length - 1, Math.floor(ts.length * p))].toFixed(0) : '-';
  console.log(id.padEnd(16), 'fails ' + f, ' opened', (ok.length / 3).toFixed(0) + '%', ' median', q(0.5), 's  9 in 10 under', q(0.9), 's', lim ? ' limit ' + lim.toFixed(0) + ' s: inside it ' + (R.filter(r => r.done && r.t < lim).length / 3).toFixed(0) + '%' : ' (no limit)', ' strikes', (R.reduce((a, r) => a + r.strikes, 0) / R.length).toFixed(0)); }
