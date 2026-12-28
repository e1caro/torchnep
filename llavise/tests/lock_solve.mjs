// node tests/lock_solve.mjs : plays every lock of BOOK with a clumsy hand (0.2 s late, imprecise) and reports how long each takes,
// how many picks it costs and how loud it gets. A lock that a slow hand cannot open in the time its call site allows is a bug.
globalThis.location = { search: '' }; globalThis.window = {};
const { BOOK, makeLock } = await import('../js/lock.js');
const { PINS, TIME } = await import('./lock_pins.js');
const DT = 1 / 60, mv = (a, b, v) => a + Math.max(-v * DT, Math.min(v * DT, b - a)), gx = (k, n) => (k + 0.5) / n;
/** What the hands want, looking at the lock as it was 0.2 s ago. H: { T, x, want, down } and press()/release(). */
const PLAY = {
  pines(s, H, m) { const v = m.v; const over = v.P.findIndex(p => p.over), st = v.P.findIndex(p => p.stuck); H.vT = 1.2;
    if (over >= 0) { H.T = 0.22; H.up(); return; } const k = st >= 0 ? st : v.bind; H.T = st >= 0 ? 0.28 : 0.5; H.x = gx(k, s.n); const p = v.P[k]; if (s.cur !== k) { H.up(); m.rest = 0.15; return; } if (!p || p.set || m.rest > 0) { H.up(); m.rest -= DT; if (p && !p.set) return; m.rest = 0.3; return; }
    if (Math.abs(H.now.T - H.T) > 0.03 || s.cur !== k) { if (!H.d) return; } if (!H.d) { if (s.cur === k) H.down(); } H.want = Math.min(1, H.now.want + 0.5 * DT * 12); H.vw = 0.55; },
  guardas(s, H, m) { const i = s.pass, G = s.G[i]; if (!G) return; H.T = 0.3; if (s.pocket) { H.T = 0; m.to = G.blind + (m.dir ??= 1) * 0.14; if (m.to < 0.02 || m.to > 0.98) { m.dir *= -1; m.to = G.blind + m.dir * 0.14; } m.hop = 0.24; return; } if (m.hop > 0) { m.hop -= DT; H.T = 0.05; if (m.hop < 0.25) H.x = m.to; return; }
    if (s.hit >= 0) { m.dir ??= 1; if (m.i !== i) { m.i = i; m.dir = Math.random() < 0.5 ? 1 : -1; m.stuck = 0; } m.old ??= s.dep; if (Math.abs(s.dep - m.old) < 1e-5) m.stuck += DT; else m.stuck = 0; m.old = s.dep; if (s.dep > 0.97) m.dir = -1; if (s.dep < 0.03) m.dir = 1; H.x = s.dep + m.dir * 0.05; m.to = s.dep + m.dir * 0.12; if (m.stuck > 0.25 && s.dep > 0.04 && s.dep < 0.96) { m.hop = 0.7; m.stuck = 0; } } },
  palancas(s, H, m) { const v = m.v; if (v.jam) { H.T = 0; H.up(); return; } const todo = v.P.map((p, i) => [p, i]).filter(([p]) => !p.inn).sort((a, b) => a[0].rank - b[0].rank)[0]; if (!todo) { H.up(); H.T = 1; return; } if (s.T > 0.8) { H.T = 0.4; return; } const [p, k] = todo; H.T = v.got ? 0.42 : 0.35; H.x = gx(k, s.n); if (s.cur !== k) { H.up(); return; } if (!H.d) H.down(); H.want = p.g + (m.err ??= 0.02); H.vw = 0.6; },
  candao(s, H, m) { const v = m.v; if (s.gap > 0) return; m.w = Math.max(0, (m.w ?? 0) - DT); const fly = s.P.some(p => p.fly); if (!s.pull) { H.T = 0; if (H.d) { if (m.v.pow >= 0.68) { H.up(); m.shot = s.t; } return; } if (fly) { const c = s.P.filter(p => !p.set).map(p => p.need - p.y - p.v * 0.02); if (c.some(d => Math.abs(d) < s.w * 0.8)) H.T = 1; return; } if (s.t - (m.shot ?? -9) > 0.6) H.down(); return; }
    if (!s.got) { H.T = 0; return; } H.T = 1; if (H.d) { if (s.pow >= m.aim && s.ch < 1) H.up(); return; } if (!fly && m.w <= 0) { const p = s.P.find(p => !p.set); if (p) { m.aim = Math.max(0.1, p.need / p.k / 0.86 + (Math.random() - 0.5) * 0.09); H.down(); m.w = 0.4; } } },
  oido(s, H, m) { const v = m.v; const k = s.P.findIndex(p => !p.set); H.T = 0.5 / (1 - 0.05 * s.got); if (k < 0 || s.air < 0.4) { H.up(); return; } H.x = gx(k, s.n); if (s.cur !== k) { H.up(); return; } if (!H.d) H.down(); const c = v.tone(k) - s.P[k].s; H.vw = Math.abs(c) > 2 ? 0.5 : 0.06; H.want = H.now.want - Math.sign(c) * (Math.abs(c) < s.tol * 0.6 ? 0 : 0.2); },
  cadena(s, H, m) { const v = m.v; if (v.swell > 0.12) { H.up(); H.T = 1; return; } H.T = 0.3; const k = v.bind; H.x = gx(k, s.n); if (s.T < 0.5 && s.cur === k) { if (!H.d) H.down(); H.want = 0.8; H.vw = 2; } else H.up(); },
  trece(s, H, m) { if (s.mode !== 'toca') { H.T = 0.5; H.up(); return; } const q = s.N.find(q => !q.st), h = s.N.find(q => q.st === 2); H.T = (h ?? q)?.loud ? 0.85 : 0.5; H.vT = 1.2; if (h) return; if (H.d) { H.up(); return; } if (q) { m.q !== q && (m.q = q, m.e = (Math.random() - 0.5) * 0.3); if ((s.b - q.at) * s.bt > m.e) { H.now.x = H.x = gx(q.k, s.n); s.x = H.x; H.down(); } } },
};
export function solve(id, skill = 0, fails = 0) {
  let noise = 0, loud = 0; const env = { sfx() {}, note() {}, buzz() {}, shake() {}, noise(m) { noise++; loud = Math.max(loud, m); } };
  const s = makeLock({ id, pins: PINS[id] ?? 3, skill, reverse: /cerrar|12b/.test(id), time: TIME[id] ?? 0, title: id }, env, fails), hist = [], m = { rest: 0 }, picks = s.picks;
  const H = { T: 0, x: 0.5, want: 0, d: false, vT: 1.2, vw: 1, now: { T: 0, x: 0.5, want: 0 }, down() { this.d = true; this.want = this.now.want = s.base(); s.press(); }, up() { if (this.d) { this.d = false; s.release(); } this.want = this.now.want = 0; } };
  const snap = () => ({ P: (s.P ?? []).map(p => ({ ...p })), bind: s.bind, got: s.got, jam: s.jam, pow: s.pow, swell: s.swell, tone: k => s.toneAt?.[k] ?? s.tone?.(s.P[k]) });
  while (!s.done && !s.lost && s.t < 240) { hist.push(snap()); if (hist.length > 12) hist.shift(); m.v = hist[0]; PLAY[s.family](s, H, m); H.now.T = mv(H.now.T, H.T, s.constructor.spring ? 9 : H.vT); H.now.x = mv(H.now.x, H.x, 1.5); H.now.want = mv(H.now.want, H.want, H.vw); s.step(DT, { T: H.now.T, x: H.now.x, want: H.d ? H.now.want : 0, down: H.d }); }
  return { id, fam: s.family, n: s.n, d: s.d, done: s.done, t: s.t, limit: s.time, broke: picks - s.picks, noise, loud };
}
let bad = 0; for (const id in BOOK) { const R = Array.from({ length: 12 }, () => solve(id)), ok = R.filter(r => r.done && (!r.limit || r.t < r.limit)).length, av = k => (R.reduce((a, r) => a + r[k], 0) / R.length); const want = !BOOK[id].refuse; if (want && ok < 9) bad++;
  console.log(`${want && ok < 9 ? '!!' : '  '} ${id.padEnd(27)} ${R[0].fam.padEnd(9)} n${R[0].n} d${R[0].d}  open ${ok}/12  ${av('t').toFixed(0).padStart(4)} s${R[0].limit ? ' of ' + R[0].limit.toFixed(0) : ''}  broke ${av('broke').toFixed(1)}  noises ${av('noise').toFixed(0)} up to ${Math.max(...R.map(r => r.loud)).toFixed(0)} m`); }
console.log(bad ? bad + ' locks need a look' : 'all locks open');
