// Llavisé: all of the game's sound. Everything is synthesised when the game starts or the first time it is needed:
// a nylon guitar (Karplus-Strong), palmas, cajón, drums, bells, steps, water. Tone.js (global `Tone`) gives the
// audio graph, the sampler, the pads, the organ pipes and the reverb. No AudioWorklet node is used anywhere.
//
//   audio.init()  audio.music(id)  audio.intensity(k)  audio.sfx(name, {pos, vol, pitch})  audio.loop(name, on, {pos, vol})
//   audio.listener(pos, right)  audio.voice(who)  audio.duck(k)  audio.room(k)  audio.setVolumes({master, music, sfx})  audio.update(dt)

const T = globalThis.Tone;
const rand = Math.random, rr = (a, b) => a + (b - a) * rand(), TAU = Math.PI * 2;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const pickOf = a => a[(rand() * a.length) | 0];

let ctx = null, SR = 44100;
const S = { on: false, building: false, themes: [], cur: null, pending: null, K: 0, Kt: 0, vol: { master: 0.9, music: 0.8, sfx: 0.9 }, duck: 0,
  L: { x: 0, y: 0, z: 0 }, R: { x: 1, y: 0, z: 0 }, loops: new Map(), wantLoops: new Map(), active: 0, lastVoice: 0, warned: new Set() };
const B = {};        // buffers made at start-up (AudioBuffer or arrays of them)
const cache = {};    // one-shot and loop buffers made the first time they are asked for

// ---------------------------------------------------------------------------------------------------------- notes
const NN = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const mid = n => typeof n === 'number' ? n : NN[n[0]] + (n[1] === '#' ? 1 : n[1] === 'b' ? -1 : 0) + 12 * (+n[n.length - 1] + 1);
const hz = n => 440 * Math.pow(2, (mid(n) - 69) / 12);

const CH = {
  Am: ['A2', 'E3', 'A3', 'C4', 'E4'], G: ['G2', 'D3', 'G3', 'B3', 'D4'], F: ['F2', 'C3', 'F3', 'A3', 'C4'], E: ['E2', 'B2', 'E3', 'G#3', 'B3', 'E4'],
  Dm: ['D3', 'A3', 'D4', 'F4'], C: ['C3', 'E3', 'G3', 'C4', 'E4'], A: ['A2', 'E3', 'A3', 'C#4', 'E4'], D: ['D3', 'A3', 'D4', 'F#4'], EM: ['E2', 'B2', 'E3', 'G#3', 'B3', 'E4'],
};
// The "Llavisé" phrase: from the fourth down the Phrygian dominant scale to E. [note, beats]
const LEIT = [['A4', 1], ['C5', 0.5], ['B4', 0.5], ['A4', 1], ['G#4', 0.5], ['F4', 0.5], ['E4', 2]];
const LEIT_MINOR = [['A4', 1], ['C5', 0.5], ['B4', 0.5], ['A4', 1], ['G4', 0.5], ['F4', 0.5], ['E4', 2]];
const ANSWER = [['F4', 1], ['A4', 0.5], ['G4', 0.5], ['F4', 1], ['E4', 0.5], ['D4', 0.5], ['E4', 2]];

// ------------------------------------------------------------------------------------------- small DSP toolkit
const buf = d => new Float32Array(Math.ceil(d * SR));
// Zavalishin state-variable filter, in place. fc may sweep from f to f1 (exponentially) over the buffer.
function svf(x, type, f, f1, q) {
  let a = 0, b = 0; const n = x.length, k = 1 / q, sweep = f1 !== f && f1 > 0;
  let g = Math.tan(Math.PI * Math.min(f, SR * 0.45) / SR), a1 = 1 / (1 + g * (g + k)), a2 = g * a1, a3 = g * a2;
  const ratio = sweep ? Math.pow(f1 / f, 1 / n) : 1; let fc = f;
  for (let i = 0; i < n; i++) {
    if (sweep && (i & 15) === 0) { fc = f * Math.pow(ratio, i); g = Math.tan(Math.PI * Math.min(fc, SR * 0.45) / SR); a1 = 1 / (1 + g * (g + k)); a2 = g * a1; a3 = g * a2; }
    const v3 = x[i] - b, v1 = a1 * a + a2 * v3, v2 = b + a2 * a + a3 * v3; a = 2 * v1 - a; b = 2 * v2 - b;
    x[i] = type === 'lp' ? v2 : type === 'bp' ? v1 * k : x[i] - k * v1 - v2;
  }
  return x;
}
// add a sine (optionally sweeping f -> f1) with a linear attack and an exponential decay
function tone(o, { f, f1 = f, t0 = 0, dur, amp = 1, dec = 0.1, att = 0.002, ph = 0 }) {
  const i0 = (t0 * SR) | 0, n = Math.min(o.length - i0, (dur * SR) | 0); let p = ph; const r = f1 !== f ? Math.pow(f1 / f, 1 / Math.max(1, n)) : 1; let fc = f;
  for (let i = 0; i < n; i++) { const t = i / SR; o[i0 + i] += Math.sin(p) * amp * Math.min(1, t / att) * Math.exp(-t / dec); p += TAU * fc / SR; fc *= r; }
}
// add a burst of filtered noise
function nz(o, { t0 = 0, dur, amp = 1, dec = 0.05, att = 0.001, type = 'lp', f = 1000, f1 = f, q = 0.8, type2, f2, q2 = 0.8 }) {
  const n = Math.min(o.length - ((t0 * SR) | 0), (dur * SR) | 0); if (n <= 0) return; const x = new Float32Array(n);
  for (let i = 0; i < n; i++) x[i] = rand() * 2 - 1;
  svf(x, type, f, f1, q); if (type2) svf(x, type2, f2, f2, q2);
  const i0 = (t0 * SR) | 0; for (let i = 0; i < n; i++) { const t = i / SR; o[i0 + i] += x[i] * amp * Math.min(1, t / att) * Math.exp(-t / dec); }
}
function mix(o, src, t0 = 0, g = 1) { const i0 = (t0 * SR) | 0, n = Math.min(src.length, o.length - i0); for (let i = 0; i < n; i++) o[i0 + i] += src[i] * g; }
function norm(o, pk = 0.9) { let m = 1e-9; for (let i = 0; i < o.length; i++) { const a = Math.abs(o[i]); if (a > m) m = a; } const g = pk / m; for (let i = 0; i < o.length; i++) o[i] *= g; return o; }
function fades(o, a = 0.002, r = 0.012) { const na = Math.min(o.length, (a * SR) | 0), nr = Math.min(o.length, (r * SR) | 0); for (let i = 0; i < na; i++) o[i] *= i / na; for (let i = 0; i < nr; i++) o[o.length - 1 - i] *= i / nr; return o; }
const done = (o, pk = 0.9, r = 0.012) => fades(norm(o, pk), 0.001, r);
// make a loop seamless: `a` holds n + xf samples, the first xf are blended with the overhang
function seam(a, n, xf) { const o = new Float32Array(n); for (let i = 0; i < n; i++) o[i] = i < xf ? a[i] * (i / xf) + a[n + i] * (1 - i / xf) : a[i]; return o; }
function smoothNoise(n, rate) { // slow random curve 0..1 at about `rate` Hz
  const o = new Float32Array(n), step = Math.max(1, (SR / rate) | 0); let a = rand(), b = rand();
  for (let i = 0; i < n; i++) { const k = i % step; if (k === 0) { a = b; b = rand(); } const u = k / step, s = u * u * (3 - 2 * u); o[i] = a + (b - a) * s; }
  return o;
}

// Nylon string: Karplus-Strong with a tuning all-pass, a pick-position comb on the excitation and a mellowing low-pass.
function pluck(f, dur, bright = 0.4, t60 = 0) {
  const n = Math.ceil(dur * SR), o = new Float32Array(n), Ld = SR / f - 0.5, N = Math.max(2, Math.floor(Ld)), fr = Ld - N, C = (1 - fr) / (1 + fr);
  if (!t60) t60 = clamp(3.4 - 1.1 * Math.log2(f / 82.4), 1.3, 3.4);
  const g = Math.pow(10, -3 / (f * t60)), d = new Float32Array(N); let lp = 0, mean = 0;
  for (let i = 0; i < N; i++) { lp += ((rand() * 2 - 1) - lp) * (0.22 + bright * 0.6); d[i] = lp; }
  const pk = Math.max(1, Math.round(N * 0.19)), e = new Float32Array(N); for (let i = 0; i < N; i++) { e[i] = d[i] - 0.8 * d[(i + pk) % N]; mean += e[i]; }
  mean /= N; for (let i = 0; i < N; i++) d[i] = e[i] - mean;
  let idx = 0, apX = 0, apY = 0, out = 0; const cut = 1 - Math.exp(-TAU * 3800 / SR);
  for (let i = 0; i < n; i++) {
    const cur = d[idx], nxt = d[idx + 1 === N ? 0 : idx + 1], v = g * 0.5 * (cur + nxt), y = C * (v - apY) + apX; apX = v; apY = y; d[idx] = y;
    out += (cur - out) * cut; o[i] = out; if (++idx === N) idx = 0;
  }
  tone(o, { f: 105, dur: 0.12, amp: 0.05, dec: 0.04 });   // a little of the body
  return done(o, 0.9, 0.06);
}
function bellBuf(f, dur) {
  const o = buf(dur), P = [[0.5, 0.55, 1], [1, 1, 0.8], [1.003, 0.4, 0.8], [1.19, 0.5, 0.62], [1.5, 0.32, 0.5], [2, 0.5, 0.42], [2.51, 0.26, 0.33], [3.01, 0.2, 0.26], [4.1, 0.12, 0.2], [5.43, 0.07, 0.14]];
  for (const [r, a, d] of P) tone(o, { f: f * r, dur, amp: a, dec: dur * 0.3 * d, att: 0.003, ph: rand() * TAU });
  nz(o, { dur: 0.08, amp: 0.5, dec: 0.02, type: 'bp', f: f * 2.2, q: 1.5 });
  return done(o, 0.9, 0.2);
}
function dripBuf() { const o = buf(0.12); tone(o, { f: rr(800, 1000), f1: rr(2200, 2800), dur: 0.07, amp: 1, dec: 0.03, att: 0.004 }); nz(o, { dur: 0.01, amp: 0.2, dec: 0.003, type: 'hp', f: 3000 }); return done(o); }
function fluteNote(f, dur) {   // pan flute: nearly pure, with breath and a chiff at the start
  const o = buf(dur), n = o.length, br = new Float32Array(n); for (let i = 0; i < n; i++) br[i] = rand() * 2 - 1; svf(br, 'bp', f, f, 7);
  let p = 0; for (let i = 0; i < n; i++) { const t = i / SR, sc = 1 - 0.03 * Math.exp(-t / 0.012), e = Math.min(1, t / 0.012) * Math.min(1, (dur - t) / 0.04);
    p += TAU * f * sc / SR; o[i] = (Math.sin(p) + 0.22 * Math.sin(2 * p) + 0.07 * Math.sin(3 * p) + br[i] * (0.5 + 1.6 * Math.exp(-t / 0.02))) * e; }
  return o;
}

// ------------------------------------------------------------------------------------- buffers made at start-up
function AB(f32) { const b = ctx.createBuffer(1, f32.length, SR); b.getChannelData(0).set(f32); return b; }
function buildStartBuffers() {
  B.gtr = {}; for (const n of ['E2', 'A2', 'D3', 'G3', 'B3', 'E4', 'A4']) B.gtr[n] = AB(pluck(hz(n), 2.7, mid(n) > 55 ? 0.5 : 0.36));
  B.clara = [0, 1, 2].map(() => { const o = buf(0.16); for (const t0 of [0, rr(0.006, 0.012), rr(0.016, 0.024)]) nz(o, { t0, dur: 0.1, amp: rr(0.7, 1), dec: 0.024, type: 'bp', f: rr(1500, 2300), q: 1.3, type2: 'hp', f2: 500 }); return AB(done(o)); });
  B.sorda = [0, 1].map(() => { const o = buf(0.2); nz(o, { dur: 0.16, amp: 1, dec: 0.04, type: 'bp', f: rr(620, 860), q: 1.1 }); nz(o, { t0: 0.008, dur: 0.1, amp: 0.5, dec: 0.03, type: 'lp', f: 420 }); return AB(done(o)); });
  { const o = buf(0.5); tone(o, { f: 105, f1: 60, dur: 0.45, amp: 1, dec: 0.13 }); nz(o, { dur: 0.2, amp: 0.35, dec: 0.05, type: 'lp', f: 300 }); nz(o, { dur: 0.03, amp: 0.2, dec: 0.006, type: 'bp', f: 1200, q: 1 }); B.cajB = AB(done(o)); }
  { const o = buf(0.3); nz(o, { dur: 0.25, amp: 0.8, dec: 0.06, type: 'bp', f: 2600, q: 0.9 }); nz(o, { dur: 0.28, amp: 0.3, dec: 0.1, type: 'hp', f: 4000 }); tone(o, { f: 230, f1: 180, dur: 0.15, amp: 0.5, dec: 0.045 }); B.cajS = AB(done(o)); }
  { const o = buf(1.3); tone(o, { f: 78, f1: 44, dur: 1.2, amp: 1, dec: 0.38 }); nz(o, { dur: 0.7, amp: 0.4, dec: 0.22, type: 'lp', f: 240 }); nz(o, { dur: 0.03, amp: 0.25, dec: 0.006, type: 'bp', f: 900, q: 1 }); B.bombo = AB(done(o, 0.9, 0.1)); }
  { const o = buf(0.4); tone(o, { f: 190, dur: 0.2, amp: 0.5, dec: 0.055 }); nz(o, { dur: 0.35, amp: 0.85, dec: 0.1, type: 'bp', f: 2200, q: 0.7 }); B.tambor = AB(done(o)); }
  { const o = buf(0.08); tone(o, { f: 2100, f1: 1900, dur: 0.06, amp: 0.7, dec: 0.013 }); nz(o, { dur: 0.04, amp: 0.6, dec: 0.008, type: 'bp', f: 3200, q: 3 }); tone(o, { f: 950, dur: 0.06, amp: 0.4, dec: 0.016 }); B.cast = AB(done(o)); }
  { const o = buf(0.22); nz(o, { dur: 0.18, amp: 1, dec: 0.035, type: 'bp', f: 220, q: 3 }); tone(o, { f: 190, f1: 150, dur: 0.12, amp: 0.6, dec: 0.03 }); nz(o, { dur: 0.01, amp: 0.3, dec: 0.003, type: 'hp', f: 2000 }); B.golpe = AB(done(o)); }
  B.flute = AB(done(fluteNote(1046.5, 0.3), 0.9, 0.03));
  B.bellS = AB(bellBuf(784, 2.2));
  B.drip = [0, 1, 2].map(() => AB(dripBuf()));
  { const o = buf(1.9); nz(o, { dur: 1.85, amp: 1, dec: 0.75, att: 0.7, type: 'bp', f: 480, q: 1.2 }); nz(o, { dur: 1.85, amp: 0.3, dec: 0.7, att: 0.8, type: 'bp', f: 1200, q: 1.5 }); B.breath = AB(done(o, 0.9, 0.3)); }
  // impulse response for the reverb: stereo noise that decays and darkens
  { const dur = 2.9, n = Math.ceil(dur * SR), ir = ctx.createBuffer(2, n, SR);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let lp = 0;
      for (let i = 0; i < n; i++) { const t = i / SR, cut = 0.5 * Math.exp(-t / 1.1) + 0.06; lp += ((rand() * 2 - 1) - lp) * cut; d[i] = lp * Math.exp(-t / 0.62) * Math.min(1, t / 0.012); } }
    B.ir = ir; }
}

// --------------------------------------------------------------------------------- one-shots, made on first use
// Each recipe returns a Float32Array; V says how many variants to keep, G is the base gain.
const G = { step_stone: 0.28, step_tile: 0.26, step_wood: 0.3, step_water: 0.32, step_sand: 0.24, jump: 0.2, land: 0.4, pin_set: 0.5, pin_fail: 0.45, pin_tick: 0.25, lock_open: 0.7, lock_shut: 0.6,
  door_creak: 0.4, door_slam: 0.7, gate_slam: 0.9, key_jingle: 0.35, pick_orange: 0.4, throw: 0.35, splat: 0.5, pot_smash: 0.7, barrel: 0.6, crate: 0.5, coin: 0.4, tile_get: 0.5, ui_move: 0.25, ui_ok: 0.3, ui_back: 0.3,
  bell: 0.6, bell_small: 0.4, chiflo: 0.45, grind: 0.4, alert: 0.55, lost: 0.4, caught: 0.6, hiss: 0.5, roar: 0.8, splash: 0.6, rush: 0.6, wind_gust: 0.4, heartbeat: 0.6, quest: 0.6, chapter: 0.7, stone_move: 0.4, spark: 0.22, lagarto: 0.5 };
const V = { step_stone: 3, step_tile: 3, step_wood: 3, step_water: 3, step_sand: 3, pot_smash: 2, key_jingle: 2, spark: 3, splat: 2, crate: 2 };
const plk = (o, n, t0, amp, dur = 1.6) => mix(o, pluck(hz(n), dur, 0.5), t0, amp);
const strumInto = (o, ch, t0, amp, dur, spread = 0.012) => ch.forEach((n, i) => plk(o, n, t0 + i * spread, amp * (1 - i * 0.04), dur));
const R = {
  step_stone() { const o = buf(0.16); nz(o, { dur: 0.12, amp: 1, dec: 0.03, type: 'lp', f: rr(600, 800) }); nz(o, { dur: 0.03, amp: 0.35, dec: 0.005, type: 'hp', f: 2500 }); tone(o, { f: 120, f1: 80, dur: 0.1, amp: 0.4, dec: 0.028 }); return o; },
  step_tile() { const o = buf(0.14); nz(o, { dur: 0.06, amp: 1, dec: 0.011, type: 'bp', f: rr(2000, 2500), q: 2 }); tone(o, { f: rr(1500, 1900), dur: 0.1, amp: 0.22, dec: 0.022 }); nz(o, { dur: 0.1, amp: 0.5, dec: 0.022, type: 'lp', f: 500 }); return o; },
  step_wood() { const o = buf(0.22); nz(o, { dur: 0.2, amp: 1, dec: 0.05, type: 'bp', f: rr(250, 310), q: 4 }); tone(o, { f: rr(170, 190), f1: 140, dur: 0.18, amp: 0.5, dec: 0.045 }); nz(o, { dur: 0.01, amp: 0.25, dec: 0.003, type: 'hp', f: 1800 }); return o; },
  step_water() { const o = buf(0.42); nz(o, { dur: 0.3, amp: 1, dec: 0.1, att: 0.01, type: 'bp', f: 500, f1: 2500, q: 1.2 }); nz(o, { t0: rr(0.05, 0.08), dur: 0.3, amp: 0.6, dec: 0.09, att: 0.01, type: 'bp', f: 900, f1: 3200, q: 1.5 }); tone(o, { f: 300, f1: 120, dur: 0.12, amp: 0.5, dec: 0.035 }); return o; },
  step_sand() { const o = buf(0.24); nz(o, { dur: 0.22, amp: 1, dec: 0.065, att: 0.015, type: 'lp', f: rr(2400, 3000), type2: 'hp', f2: 400 }); return o; },
  jump() { const o = buf(0.26); nz(o, { dur: 0.25, amp: 1, dec: 0.08, att: 0.03, type: 'bp', f: 400, f1: 1400, q: 1.5 }); return o; },
  land() { const o = buf(0.32); tone(o, { f: 110, f1: 55, dur: 0.25, amp: 1, dec: 0.065 }); nz(o, { dur: 0.2, amp: 0.7, dec: 0.045, type: 'lp', f: 500 }); nz(o, { t0: 0.02, dur: 0.15, amp: 0.2, dec: 0.05, type: 'hp', f: 2200 }); return o; },
  pin_tick() { const o = buf(0.05); tone(o, { f: 3200, dur: 0.04, amp: 1, dec: 0.007 }); nz(o, { dur: 0.02, amp: 0.5, dec: 0.003, type: 'hp', f: 5000 }); return o; },
  pin_set() { const o = buf(0.2); tone(o, { f: 2400, dur: 0.08, amp: 0.8, dec: 0.014 }); tone(o, { f: 900, f1: 760, t0: 0.012, dur: 0.12, amp: 1, dec: 0.024 }); tone(o, { f: 5200, t0: 0.012, dur: 0.18, amp: 0.12, dec: 0.06 }); nz(o, { dur: 0.02, amp: 0.4, dec: 0.004, type: 'hp', f: 3000 }); return o; },
  pin_fail() { const o = buf(0.28); [700, 560, 450].forEach((f, i) => tone(o, { f, t0: i * 0.036, dur: 0.08, amp: 1 - i * 0.2, dec: 0.017 })); nz(o, { dur: 0.2, amp: 0.4, dec: 0.06, type: 'bp', f: 300, q: 2 }); return o; },
  lock_open() { const o = buf(0.75); tone(o, { f: 180, f1: 90, dur: 0.3, amp: 1, dec: 0.075 }); nz(o, { dur: 0.2, amp: 0.7, dec: 0.055, type: 'lp', f: 800 }); tone(o, { f: 320, f1: 200, t0: 0.11, dur: 0.2, amp: 0.7, dec: 0.04 }); nz(o, { t0: 0.11, dur: 0.05, amp: 0.5, dec: 0.01, type: 'hp', f: 2000 }); tone(o, { f: 1400, t0: 0.11, dur: 0.6, amp: 0.12, dec: 0.22 }); tone(o, { f: 2130, t0: 0.11, dur: 0.5, amp: 0.06, dec: 0.16 }); return o; },
  lock_shut() { const o = buf(0.65); tone(o, { f: 340, f1: 220, dur: 0.15, amp: 0.7, dec: 0.035 }); nz(o, { dur: 0.04, amp: 0.5, dec: 0.008, type: 'hp', f: 2000 }); tone(o, { f: 150, f1: 75, t0: 0.09, dur: 0.35, amp: 1, dec: 0.09 }); nz(o, { t0: 0.09, dur: 0.25, amp: 0.7, dec: 0.06, type: 'lp', f: 700 }); tone(o, { f: 1150, t0: 0.09, dur: 0.5, amp: 0.1, dec: 0.16 }); return o; },
  door_creak() { const dur = 1.1, o = buf(dur), n = o.length; let p = 0; for (let i = 0; i < n; i++) { const t = i / SR, u = t / dur, f = 28 + 70 * u * u + 9 * Math.sin(t * 23); p += f / SR; const saw = (p % 1) < 0.12 ? 1 : -0.1; o[i] = saw * Math.sin(Math.PI * u) * (0.6 + 0.4 * Math.sin(t * 31)); }
    svf(o, 'bp', 900, 1500, 5); return o; },
  door_slam() { const o = buf(0.75); tone(o, { f: 90, f1: 50, dur: 0.5, amp: 1, dec: 0.11 }); nz(o, { dur: 0.4, amp: 0.8, dec: 0.085, type: 'lp', f: 1200 }); nz(o, { t0: 0.02, dur: 0.5, amp: 0.2, dec: 0.14, type: 'bp', f: 2000, q: 1.5 }); return o; },
  gate_slam() { const o = buf(1.9); tone(o, { f: 55, f1: 32, dur: 1.6, amp: 1, dec: 0.45 }); nz(o, { dur: 1.2, amp: 0.8, dec: 0.3, type: 'lp', f: 400 }); for (const r of [1, 2.76, 5.4]) tone(o, { f: 220 * r, dur: 1.8, amp: 0.1 / r, dec: 0.7 / Math.sqrt(r), ph: rand() * 6 }); nz(o, { dur: 0.08, amp: 0.5, dec: 0.02, type: 'bp', f: 1800, q: 1 }); return o; },
  key_jingle() { const o = buf(0.62); const n = 5 + ((rand() * 3) | 0); for (let i = 0; i < n; i++) { const f = rr(2500, 6000), t0 = rr(0, 0.3); tone(o, { f, t0, dur: 0.3, amp: rr(0.4, 1), dec: rr(0.04, 0.1) }); tone(o, { f: f * 1.48, t0, dur: 0.2, amp: 0.2, dec: 0.04 }); } return o; },
  pick_orange() { const o = buf(0.22); tone(o, { f: 500, f1: 820, dur: 0.06, amp: 1, dec: 0.03, att: 0.004 }); nz(o, { t0: 0.01, dur: 0.18, amp: 0.4, dec: 0.05, type: 'hp', f: 3000 }); return o; },
  throw() { const o = buf(0.32); nz(o, { dur: 0.3, amp: 1, dec: 0.1, att: 0.04, type: 'bp', f: 600, f1: 2400, q: 1.6 }); return o; },
  splat() { const o = buf(0.36); nz(o, { dur: 0.2, amp: 1, dec: 0.05, type: 'lp', f: 900 }); nz(o, { t0: 0.01, dur: 0.3, amp: 0.7, dec: 0.08, type: 'bp', f: 1500, f1: 500, q: 1.5 }); tone(o, { f: 200, f1: 90, dur: 0.15, amp: 0.6, dec: 0.04 }); return o; },
  pot_smash() { const o = buf(0.85); nz(o, { dur: 0.1, amp: 1, dec: 0.022, type: 'hp', f: 1500 }); tone(o, { f: 160, f1: 90, dur: 0.2, amp: 0.5, dec: 0.05 }); for (let i = 0; i < 10; i++) { const f = rr(1800, 5000), t0 = i < 3 ? rr(0, 0.03) : rr(0.03, 0.38); tone(o, { f, t0, dur: 0.4, amp: rr(0.2, 0.6), dec: rr(0.03, 0.13) }); tone(o, { f: f * 2.4, t0, dur: 0.2, amp: 0.1, dec: 0.03 }); } return o; },
  barrel() { const o = buf(0.55); tone(o, { f: 140, f1: 95, dur: 0.5, amp: 1, dec: 0.15 }); nz(o, { dur: 0.4, amp: 0.8, dec: 0.11, type: 'bp', f: 420, q: 5 }); nz(o, { dur: 0.02, amp: 0.3, dec: 0.004, type: 'hp', f: 1500 }); return o; },
  crate() { const o = buf(0.38); for (const [t0, a] of [[0, 1], [rr(0.06, 0.09), 0.5]]) { tone(o, { f: rr(240, 280), f1: 200, t0, dur: 0.15, amp: a, dec: 0.045 }); nz(o, { t0, dur: 0.2, amp: a * 0.8, dec: 0.055, type: 'bp', f: 900, q: 3 }); } return o; },
  tile_get() { const o = buf(1.1); ['E5', 'G#5', 'B5', 'E6'].forEach((n, i) => { const f = hz(n), t0 = i * 0.07; tone(o, { f, t0, dur: 0.8, amp: 1, dec: 0.26 }); tone(o, { f: f * 2.4, t0, dur: 0.3, amp: 0.25, dec: 0.06 }); nz(o, { t0, dur: 0.015, amp: 0.3, dec: 0.003, type: 'hp', f: 4000 }); }); return o; },
  ui_move() { const o = buf(0.07); tone(o, { f: 1200, dur: 0.06, amp: 1, dec: 0.018 }); return o; },
  ui_ok() { const o = buf(0.32); tone(o, { f: hz('A5'), dur: 0.25, amp: 1, dec: 0.08 }); tone(o, { f: hz('E6'), t0: 0.045, dur: 0.25, amp: 1, dec: 0.09 }); return o; },
  ui_back() { const o = buf(0.32); tone(o, { f: hz('E5'), dur: 0.25, amp: 1, dec: 0.08 }); tone(o, { f: hz('A4'), t0: 0.045, dur: 0.25, amp: 1, dec: 0.09 }); return o; },
  bell() { return bellBuf(196, 5); },
  bell_small() { return bellBuf(784, 2.2); },
  chiflo() { const o = buf(1.15), up = ['E6', 'F6', 'G6', 'A6', 'B6', 'C7', 'D7', 'E7'], run = up.concat(up.slice().reverse()); run.forEach((n, i) => mix(o, fades(fluteNote(hz(n), i === run.length - 1 ? 0.16 : 0.075), 0.004, 0.012), 0.02 + i * 0.058, 1)); return o; },
  grind() { const dur = 1.6, o = buf(dur), n = o.length; for (let i = 0; i < n; i++) o[i] = rand() * 2 - 1; svf(o, 'bp', 3000, 4600, 2.5); let p = 0; for (let i = 0; i < n; i++) { const t = i / SR, u = t / dur, env = Math.min(1, t / 0.08) * Math.min(1, (dur - t) / 0.3); p += TAU * (1800 + 1800 * u + 40 * Math.sin(t * 195)) / SR; o[i] = (o[i] * (0.7 + 0.3 * Math.sin(TAU * 33 * t)) + 0.1 * Math.sin(p)) * env; }
    for (let k = 0; k < 14; k++) nz(o, { t0: rr(0.1, 1.4), dur: 0.01, amp: 0.25, dec: 0.002, type: 'hp', f: 6000 }); return o; },
  alert() { const o = buf(0.7); for (const n of ['E4', 'F4', 'E5']) for (let h = 1; h <= 6; h++) tone(o, { f: hz(n) * h, dur: 0.6, amp: 0.5 / h, dec: 0.16, ph: rand() * 6 }); tone(o, { f: 80, f1: 45, dur: 0.4, amp: 1.2, dec: 0.12 }); nz(o, { dur: 0.04, amp: 0.6, dec: 0.01, type: 'hp', f: 2000 }); return o; },
  lost() { const o = buf(0.8); tone(o, { f: hz('E5'), dur: 0.5, amp: 1, dec: 0.2, att: 0.01 }); tone(o, { f: hz('B4'), t0: 0.18, dur: 0.6, amp: 1, dec: 0.25, att: 0.01 }); return o; },
  caught() { const o = buf(1.3); tone(o, { f: 70, f1: 38, dur: 1, amp: 1.2, dec: 0.3 }); ['A3', 'F3', 'E3'].forEach((n, i) => { for (let h = 1; h <= 5; h++) tone(o, { f: hz(n) * h, t0: 0.05 + i * 0.13, dur: i === 2 ? 0.9 : 0.2, amp: 0.5 / h, dec: i === 2 ? 0.35 : 0.08 }); }); return o; },
  hiss() { const dur = 0.95, o = buf(dur); nz(o, { dur, amp: 1, dec: 0.4, att: 0.15, type: 'bp', f: 5000, f1: 6500, q: 1.2, type2: 'hp', f2: 3200 }); for (let i = 0; i < o.length; i++) o[i] *= 0.75 + 0.25 * Math.sin(TAU * 26 * i / SR); return o; },
  roar() { const dur = 1.9, o = buf(dur), n = o.length, am = smoothNoise(n, 38); let p = 0; for (let i = 0; i < n; i++) { const t = i / SR, u = t / dur, f = 72 - 24 * u; p += f / SR; const ph = p % 1; o[i] = ((ph * 2 - 1) * 0.7 + Math.sin(TAU * p * 2.03) * 0.3) * (0.4 + 0.6 * am[i]) * Math.sin(Math.PI * Math.min(1, u * 1.15)) ** 0.7; }
    svf(o, 'lp', 900, 500, 1.2); nz(o, { dur, amp: 0.5, dec: 0.7, att: 0.3, type: 'bp', f: 500, f1: 1400, q: 0.8 }); return o; },
  splash() { const o = buf(1.05); nz(o, { dur: 0.9, amp: 1, dec: 0.3, att: 0.02, type: 'bp', f: 300, f1: 3000, q: 0.9 }); tone(o, { f: 150, f1: 60, dur: 0.4, amp: 0.7, dec: 0.12 }); for (let k = 0; k < 6; k++) mix(o, dripBuf(), rr(0.3, 0.9), rr(0.1, 0.3)); return o; },
  rush() { const dur = 2.4, o = buf(dur), n = o.length, h = n >> 1, a = new Float32Array(h), b = new Float32Array(n - h); for (let i = 0; i < h; i++) a[i] = rand() * 2 - 1; for (let i = 0; i < n - h; i++) b[i] = rand() * 2 - 1; svf(a, 'lp', 300, 1900, 0.9); svf(b, 'lp', 1900, 500, 0.9); o.set(a, 0); o.set(b, h); for (let i = 0; i < n; i++) o[i] *= Math.sin(Math.PI * i / n) ** 1.2; return o; },
  wind_gust() { const dur = 2, o = buf(dur), n = o.length, h = n >> 1, a = new Float32Array(h), b = new Float32Array(n - h); for (let i = 0; i < h; i++) a[i] = rand() * 2 - 1; for (let i = 0; i < n - h; i++) b[i] = rand() * 2 - 1; svf(a, 'bp', 250, 720, 1.3); svf(b, 'bp', 720, 300, 1.3); o.set(a, 0); o.set(b, h); for (let i = 0; i < n; i++) o[i] *= Math.sin(Math.PI * i / n) ** 1.5; return o; },
  heartbeat() { const o = buf(0.62); tone(o, { f: 58, f1: 42, dur: 0.25, amp: 1, dec: 0.08, att: 0.005 }); tone(o, { f: 52, f1: 38, t0: 0.19, dur: 0.3, amp: 0.75, dec: 0.09, att: 0.005 }); return o; },
  quest() { const o = buf(2.5); [0, 0.07, 0.13, 0.18].forEach((t0, k) => strumInto(o, CH.Am, t0, 0.3 + k * 0.08, 0.35, 0.006)); strumInto(o, CH.EM, 0.3, 0.75, 2.1, 0.016); plk(o, 'E5', 0.42, 0.5, 1.8); return o; },
  chapter() { const o = buf(3.2); mix(o, B.bomboRaw, 0, 0.9); plk(o, 'A2', 0, 0.8, 3); plk(o, 'A4', 0.02, 0.9, 1.6); plk(o, 'C5', 0.62, 0.9, 1.4); plk(o, 'B4', 0.95, 1, 2.2); plk(o, 'E3', 0.95, 0.5, 2.2); return o; },
  stone_move() { const dur = 1.4, o = buf(dur), n = o.length, am = smoothNoise(n, 14); for (let i = 0; i < n; i++) o[i] = rand() * 2 - 1; svf(o, 'lp', 320, 320, 0.8); const b = new Float32Array(n); for (let i = 0; i < n; i++) b[i] = rand() * 2 - 1; svf(b, 'bp', 180, 180, 3); for (let i = 0; i < n; i++) o[i] = (o[i] + b[i] * 0.8) * (0.3 + 0.7 * am[i]) * Math.min(1, i / (0.08 * SR)) * Math.min(1, (n - i) / (0.25 * SR)); return o; },
  spark() { const o = buf(0.16); const k = 3 + ((rand() * 3) | 0); for (let i = 0; i < k; i++) nz(o, { t0: rr(0, 0.1), dur: 0.02, amp: rr(0.5, 1), dec: rr(0.002, 0.006), type: 'hp', f: 5000 }); tone(o, { f: rr(5500, 6500), t0: rr(0, 0.05), dur: 0.05, amp: 0.2, dec: 0.012 }); return o; },
  lagarto() { const o = buf(0.3); for (const t0 of [0, 0.11]) { tone(o, { f: 1500, f1: 900, t0, dur: 0.05, amp: 1, dec: 0.011 }); nz(o, { t0, dur: 0.03, amp: 0.7, dec: 0.007, type: 'bp', f: 2500, q: 4 }); } return o; },
};
function shot(name) {
  let list = cache[name];
  if (!list) { const r = R[name]; if (!r) return null; list = cache[name] = []; const k = V[name] || 1; for (let i = 0; i < k; i++) list.push(AB(done(r(), 0.9, 0.02))); }
  return list[(rand() * list.length) | 0];
}

// ------------------------------------------------------------------------------------- loops, made on first use
const LG = { water: 0.18, fountain: 0.3, crowd: 0.3, wind: 0.25, grind: 0.28, cicadas: 0.12, drips: 0.5, river: 0.35 };
const LR = {
  water() { const n = 6 * SR, xf = (0.3 * SR) | 0, a = new Float32Array(n + xf); for (let i = 0; i < a.length; i++) a[i] = rand() * 2 - 1; svf(a, 'lp', 900, 900, 0.7); const b = new Float32Array(n + xf); for (let i = 0; i < b.length; i++) b[i] = rand() * 2 - 1; svf(b, 'bp', 400, 400, 1);
    for (let i = 0; i < a.length; i++) { const t = i / SR, l = 0.5 + 0.5 * Math.sin(TAU * t / 3 + 1.3 * Math.sin(TAU * t / 6)); a[i] = (a[i] * 0.6 + b[i]) * (0.35 + 0.65 * l * l); }
    const o = seam(a, n, xf); for (let k = 0; k < 7; k++) tone(o, { f: rr(220, 420), f1: rr(120, 200), t0: rr(0.2, 5.6), dur: 0.12, amp: 0.25, dec: 0.03, att: 0.01 }); return o; },
  fountain() { const n = 4 * SR, xf = (0.25 * SR) | 0, a = new Float32Array(n + xf); for (let i = 0; i < a.length; i++) a[i] = rand() * 2 - 1; svf(a, 'bp', 3200, 3200, 0.7); svf(a, 'hp', 1500, 1500, 0.7); const fl = smoothNoise(a.length, 18), b = new Float32Array(n + xf); for (let i = 0; i < b.length; i++) b[i] = rand() * 2 - 1; svf(b, 'lp', 500, 500, 0.7);
    for (let i = 0; i < a.length; i++) a[i] = a[i] * (0.5 + 0.5 * fl[i]) + b[i] * 0.25; return seam(a, n, xf); },
  crowd() { const n = 6 * SR, xf = (0.4 * SR) | 0, a = new Float32Array(n + xf); for (let v = 0; v < 6; v++) { const x = new Float32Array(n + xf); for (let i = 0; i < x.length; i++) x[i] = rand() * 2 - 1; svf(x, 'bp', rr(280, 520), rr(500, 950), 3); const am = smoothNoise(x.length, rr(3.5, 6)); for (let i = 0; i < x.length; i++) a[i] += x[i] * am[i] * am[i]; }
    svf(a, 'lp', 2400, 2400, 0.7); return seam(a, n, xf); },
  wind() { const L = 6, n = L * SR, xf = (0.4 * SR) | 0, a = new Float32Array(n + xf); for (let i = 0; i < a.length; i++) a[i] = rand() * 2 - 1;
    let s1 = 0, s2 = 0; const k = 1 / 1.5; for (let i = 0; i < a.length; i++) { const t = i / SR, fc = 400 * Math.pow(2, 0.8 * Math.sin(TAU * t / L)), g = Math.tan(Math.PI * fc / SR), a1 = 1 / (1 + g * (g + k)), a2 = g * a1, a3 = g * a2, v3 = a[i] - s2, v1 = a1 * s1 + a2 * v3, v2 = s2 + a2 * s1 + a3 * v3; s1 = 2 * v1 - s1; s2 = 2 * v2 - s2; a[i] = v1 * k * (0.6 + 0.4 * Math.sin(TAU * 2 * t / L + 1)); }
    return seam(a, n, xf); },
  grind() { const n = 2 * SR, xf = (0.1 * SR) | 0, a = new Float32Array(n + xf); for (let i = 0; i < a.length; i++) a[i] = rand() * 2 - 1; svf(a, 'bp', 3400, 3400, 2.5); for (let i = 0; i < a.length; i++) { const t = i / SR; a[i] = a[i] * (0.75 + 0.25 * Math.sin(TAU * 31 * t)) + 0.1 * Math.sin(TAU * 2600 * t + 1.3 * Math.sin(TAU * 31 * t)); } return seam(a, n, xf); },
  cicadas() { const L = 5, n = L * SR, xf = (0.3 * SR) | 0, o = new Float32Array(n + xf); for (const [f, pr, ph] of [[4800, 78, 0], [5600, 91, 2.1]]) { const x = new Float32Array(n + xf); for (let i = 0; i < x.length; i++) x[i] = rand() * 2 - 1; svf(x, 'bp', f, f, 9); for (let i = 0; i < x.length; i++) { const t = i / SR, pulse = 0.5 + 0.5 * Math.sin(TAU * pr * t), sw = 0.55 + 0.45 * Math.sin(TAU * t / L + ph); o[i] += x[i] * pulse * pulse * sw; } } return seam(o, n, xf); },
  drips() { const n = 6 * SR, o = new Float32Array(n); const x = new Float32Array(n); for (let i = 0; i < n; i++) x[i] = rand() * 2 - 1; svf(x, 'lp', 300, 300, 0.7); const xf = (0.3 * SR) | 0; for (let i = 0; i < n; i++) o[i] = x[i] * 0.04 * Math.min(1, i / xf, (n - i) / xf); for (const t0 of [0.4, 1.9, 2.65, 4.3]) mix(o, dripBuf(), t0, rr(0.5, 1)); return o; },
  river() { const L = 6, n = L * SR, xf = (0.4 * SR) | 0, a = new Float32Array(n + xf), b = new Float32Array(n + xf); for (let i = 0; i < a.length; i++) { a[i] = rand() * 2 - 1; b[i] = rand() * 2 - 1; } svf(a, 'lp', 500, 500, 0.7); svf(b, 'bp', 1300, 1300, 0.6); for (let i = 0; i < a.length; i++) { const t = i / SR; a[i] = (a[i] + b[i] * 0.5) * (0.75 + 0.25 * Math.sin(TAU * 3 * t / L)); } return seam(a, n, xf); },
};

// ------------------------------------------------------------------------------------------------- playing things
function spat(pos, vol) {
  if (!pos) return { g: vol, pan: 0 };
  const dx = pos.x - S.L.x, dy = (pos.y ?? S.L.y) - S.L.y, dz = pos.z - S.L.z, d = Math.hypot(dx, dy, dz), ref = 4, max = 50;
  const g = (d <= ref ? 1 : ref / (ref + (d - ref))) * clamp((max - d) / 12, 0, 1);
  const pan = d < 0.3 ? 0 : clamp((dx * S.R.x + dz * S.R.z) / d, -1, 1) * 0.85 * Math.min(1, d / 3);
  return { g: vol * g, pan };
}
// one buffer, once: source -> gain -> (pan) -> dest (and, for game sounds, the reverb send)
function hit(ab, t, vol, dest, rate = 1, pan = 0, send = null) {
  if (!ab || vol <= 0.004 || S.active > 40) return;
  const src = ctx.createBufferSource(), g = ctx.createGain(); src.buffer = ab; src.playbackRate.value = rate; g.gain.value = vol; src.connect(g);
  let last = g; if (pan) { last = ctx.createStereoPanner(); last.pan.value = pan; g.connect(last); }
  T.connect(last, dest); if (send) T.connect(last, send);
  S.active++; src.onended = () => { S.active--; try { src.disconnect(); g.disconnect(); if (last !== g) last.disconnect(); } catch (e) { /* already gone */ } };
  src.start(Math.max(t, ctx.currentTime));
}
const jit = () => rr(0, 0.005);
const pal = (th, t, v, sorda) => hit(pickOf(sorda ? B.sorda : B.clara), t + jit(), v, th.gain, rr(0.96, 1.04), rr(-0.35, 0.35));
const caj = (th, t, v, slap) => hit(slap ? B.cajS : B.cajB, t, v, th.gain, rr(0.97, 1.03), slap ? 0.1 : -0.05);
const bom = (th, t, v, rate = 1) => hit(B.bombo, t, v, th.gain, rate);
const cas = (th, t, v) => hit(B.cast, t + jit(), v, th.gain, rr(0.95, 1.05), rr(-0.4, 0.4));
const tam = (th, t, v) => hit(B.tambor, t, v, th.gain, rr(0.98, 1.02), 0.15);

function Guitar(th, vol = -5) {
  const s = new T.Sampler({ urls: B.gtr, release: 0.35 }); s.volume.value = vol; s.connect(th.gain); th.nodes.push(s);
  const g = {
    note(n, t, d = 1.2, v = 0.6) { s.triggerAttackRelease(hz(n), d, t + jit(), clamp(v * rr(0.9, 1.1), 0.02, 1)); },
    strum(ch, t, { v = 0.5, d = 1.2, up = false, spread = 0.016 } = {}) { const ns = up ? ch.slice(-4).reverse() : ch; ns.forEach((n, i) => g.note(n, t + i * spread, d, v * (up ? 0.72 : 1) * (1 - i * 0.04))); },
    rasgueo(ch, t, v = 0.6, d = 1) { for (let k = 0; k < 4; k++) g.strum(ch, t + k * 0.043, { v: v * (0.5 + 0.17 * k), d: k === 3 ? d : 0.1, spread: 0.006 }); },
    golpe(t, v = 0.4) { hit(B.golpe, t, v, th.gain); },
    phrase(ph, t, beat, v = 0.6, semis = 0, dur = 0) { let u = t; for (const [n, b] of ph) { g.note(mid(n) + semis, u, dur || Math.max(0.5, b * beat * 1.6), v); u += b * beat; } },
  };
  return g;
}
function Pad(th, { type = 'triangle', att = 2, rel = 3, lp = 700, vol = -15 } = {}) {
  const f = new T.Filter(lp, 'lowpass'), p = new T.PolySynth(T.Synth, { oscillator: { type }, envelope: { attack: att, decay: 0.5, sustain: 0.9, release: rel } });
  p.volume.value = vol; p.connect(f); f.connect(th.gain); th.nodes.push(p, f);
  return { play(notes, dur, t, v = 0.3) { p.triggerAttackRelease(notes.map(hz), dur, t, v); } };
}
function melMap(table) { const m = new Map(); for (const [s, n, d] of table) { if (!m.has(s)) m.set(s, []); m.get(s).push([n, d]); } return m; }

// ------------------------------------------------------------------------------------------------------- themes
// step: seconds per step. tick(th, i, t): schedule whatever starts on step i, at time t. th.g is the theme's guitar.
const ACC = { 3: 1, 6: 1, 8: 1, 10: 1, 12: 1 };   // the accents of the 12-beat compás
const THEMES = {
  menu: { step: 60 / 66 / 2, rev: 0.55, vol: 1.5,
    tick(th, i, t) { const s = i % 48, st = this.step, b = st * 2, g = th.g;
      if (s === 0) { g.phrase(LEIT, t, b, 0.7); g.note('A2', t, 3.2, 0.5); }
      if (s === 8) g.note('E2', t, 3.2, 0.5); if (s === 10) g.strum(CH.E, t, { v: 0.22, d: 2, spread: 0.03 });
      if (s === 12) CH.Am.forEach((n, k) => g.note(n, t + k * st, 2.6, 0.4)); if (s === 20) g.note('E4', t, 3, 0.26);
      if (s === 24) { g.phrase(ANSWER, t, b, 0.62); g.note('F2', t, 3.2, 0.48); }
      if (s === 32) g.note('E2', t, 3.2, 0.5);
      if (s === 36) g.strum(CH.E, t, { v: 0.42, d: 4, spread: 0.05 }); if (s === 41) g.note('B4', t, 3, 0.25); if (s === 44) g.note('E5', t, 3, 0.2); } },

  arriba_noche: { step: 0.36, rev: 0.38, vol: 1.6,
    tick(th, i, t) { const s = i % 24, cyc = (i / 24) | 0, g = th.g, K = S.K; if (s & 1) return; const bt = s / 2 + 1, lead = cyc % 4 === 2;
      const bass = { 1: 'E2', 2: 'B2', 4: 'E2', 5: 'B2', 7: 'A2', 11: 'E2' }[bt]; if (bass) g.note(bass, t, 0.9, bt === 1 ? 0.42 : 0.3);
      if (bt === 3) g.strum(CH.F, t, { v: 0.48, d: 1.4, spread: 0.024 }); if (bt === 6) g.strum(CH.E, t, { v: 0.52, d: 1.6, spread: 0.024 });
      if (lead) { if (bt === 7) g.phrase(LEIT, t, 0.72, 0.6); }
      else { if (bt === 8) g.strum(CH.G, t, { v: 0.4, d: 0.6 }); if (bt === 9) g.strum(CH.F, t, { v: 0.4, d: 0.6 }); if (bt === 10) g.strum(CH.E, t, { v: 0.58, d: 2.2, spread: 0.022 }); }
      if (bt === 12) g.golpe(t, 0.35); if (ACC[bt] && K > 0.05) pal(th, t, 0.4 * K, true); } },

  nadie: { step: 0.6, rev: 0.65, vol: 1.6, init(th) { th.pad = Pad(th, { att: 3, rel: 4, lp: 600, vol: -9 }); },
    tick(th, i, t) { const s = i % 32, cyc = (i / 32) | 0, g = th.g;
      if (s === 0) th.pad.play(['A2', 'E3'], 15 * 1.2, t, 0.3);
      if (cyc % 2 === 0) { if (s === 2) g.phrase(LEIT_MINOR, t, 1.8, 0.45, 0, 3.5); } else { if (s === 4) g.note('E4', t, 4, 0.4); if (s === 12) g.note('A3', t, 4, 0.36); if (s === 22) g.note('C4', t, 4, 0.3); } } },

  jueves: { step: 0.25, rev: 0.18, vol: 1.05,
    prog: ['Am', 'G', 'F', 'E', 'Am', 'G', 'F', 'E', 'C', 'G', 'F', 'E', 'Am', 'G', 'F', 'E'],
    mel: melMap([[64, 'E5', 2], [66, 'G5', 1], [67, 'E5', 1], [68, 'C5', 2], [70, 'E5', 2], [72, 'D5', 2], [74, 'G5', 1], [75, 'D5', 1], [76, 'B4', 2], [78, 'D5', 2], [80, 'C5', 1], [81, 'A4', 1], [82, 'C5', 2], [84, 'A4', 1], [85, 'F4', 1], [86, 'A4', 2],
      [88, 'G#4', 1], [89, 'B4', 1], [90, 'A4', 1], [91, 'G#4', 1], [92, 'F4', 1], [93, 'E4', 3], [96, 'A4', 2], [98, 'C5', 1], [99, 'B4', 1], [100, 'A4', 3], [104, 'G4', 2], [106, 'B4', 1], [107, 'A4', 1], [108, 'G4', 3], [112, 'F4', 2], [114, 'A4', 1], [115, 'G4', 1], [116, 'F4', 3], [124, 'E4', 4]]),
    tick(th, i, t) { const s = i % 128, s8 = s % 8, bar = (s / 8) | 0, ch = CH[this.prog[bar]], g = th.g, K = S.K;
      if (s8 === 0) g.note(ch[0], t, 0.5, 0.55);
      if (bar === 15 && s8 === 0) g.rasgueo(CH.E, t, 0.6, 1.4);
      else { if (s8 === 2) g.strum(ch, t, { v: 0.48, d: 0.35 }); if (s8 === 3) g.strum(ch, t, { v: 0.3, d: 0.2, up: true }); if (s8 === 4) g.strum(ch, t, { v: 0.44, d: 0.35 }); if (s8 === 6) g.strum(ch, t, { v: 0.52, d: 0.4 }); if (s8 === 7) g.strum(ch, t, { v: 0.3, d: 0.2, up: true }); }
      const pv = { 2: 0.5, 3: 0.26, 4: 0.5, 6: 0.55, 7: 0.18 }[s8]; if (pv) pal(th, t, pv * (0.8 + 0.3 * K));
      if (s8 === 0) caj(th, t, 0.6); if (s8 === 5) caj(th, t, 0.4); if (s8 === 2) caj(th, t, 0.38, true); if (s8 === 6) caj(th, t, 0.48, true);
      if (K > 0.3 && (s8 === 1 || s8 === 5)) cas(th, t, 0.28 * K);
      const m = this.mel.get(s); if (m) for (const [n, d] of m) g.note(n, t, Math.max(0.3, d * 0.25 * 1.5), 0.72); } },

  abajo: { step: 60 / 54 / 2, rev: 0.52, vol: 1.9, init(th) { th.pad = Pad(th, { type: 'sawtooth', att: 3, rel: 4, lp: 380, vol: -11 }); },
    arps: [['E2', 'B2', 'E3', 'F3', 'B3', 'E4'], ['F2', 'C3', 'F3', 'A3', 'C4', 'E4'], ['G2', 'D3', 'G3', 'B3', 'D4', 'F4'], ['E2', 'B2', 'E3', 'G#3', 'B3', 'E4']],
    tick(th, i, t) { const s = i % 24, cyc = (i / 24) | 0, g = th.g, K = S.K, b = this.step * 2;
      if (s === 0) th.pad.play(['E2', 'B2'], 11 * b, t, 0.3);
      if (!(s & 1) && s < 12) g.note(this.arps[cyc % 4][s / 2], t, 3, 0.4);
      if (s === 14 && cyc % 4 === 3) g.phrase(LEIT, t, b * 0.75, 0.3, 12, 2.5);
      if (s === 12 && rand() < 0.3) hit(B.bellS, t, 0.1, th.gain, pickOf([0.5, 0.667, 0.75]), rr(-0.5, 0.5));
      if (K > 0.05) { if (s === 0 || s === 12) bom(th, t, 0.45 * K); if (!(s & 1) && ACC[s / 2 + 1]) pal(th, t, 0.3 * K, true); } } },

  sigilo: { step: 0.3125, rev: 0.3, vol: 1.2,
    tick(th, i, t) { const s = i % 24, s8 = s % 8, cyc = (i / 24) | 0, g = th.g, K = S.K;
      if (s8 === 0 || s8 === 2 || s8 === 6 || (K > 0.7 && (s8 & 1))) g.note('E2', t, 0.09, 0.36); if (s8 === 3) g.note(((s / 8) | 0) % 2 ? 'F2' : 'E2', t, 0.09, 0.3);
      if (!(s & 1)) { const bt = s / 2 + 1; if (ACC[bt]) pal(th, t, 0.16 + 0.3 * K, true); if (bt === 1 || bt === 7) bom(th, t, 0.3 + 0.2 * K, 0.9); if (bt === 11 && cyc % 2 === 1) g.note('E5', t, 3, 0.15); }
      else if (K > 0.4 && (s8 === 5 || s8 === 7)) caj(th, t, 0.22 * K, true); } },

  afiladores: { step: 0.15, rev: 0.15, vol: 0.8,
    tick(th, i, t) { const s = i % 24, cyc = (i / 24) | 0, g = th.g, K = S.K;
      if (s & 1) { pal(th, t, 0.13 + 0.06 * K); if (s === 15) caj(th, t, 0.2, true); return; }
      const pos = s / 2, bt = pos === 0 ? 12 : pos, acc = ACC[bt];
      pal(th, t, (acc ? 0.58 : 0.24) * (1 + 0.3 * K));
      if (bt === 12) { bom(th, t, 0.5); caj(th, t, 0.55); g.strum(CH.E, t, { v: 0.62, d: 0.25, spread: 0.008 }); }
      if (bt === 3) { caj(th, t, 0.5); g.rasgueo(CH.F, t, 0.6, 0.3); } if (bt === 6) { caj(th, t, 0.4); g.strum(CH.E, t, { v: 0.6, d: 0.3, spread: 0.008 }); }
      if (bt === 8) { caj(th, t, 0.5, true); g.strum(CH.F, t, { v: 0.55, d: 0.2, spread: 0.008 }); } if (bt === 10) { caj(th, t, 0.52, true); g.rasgueo(CH.E, t, 0.64, 0.5); }
      const bass = { 1: 'E2', 2: 'E2', 4: 'F2', 5: 'E2', 7: 'G2', 9: 'F2' }[bt]; if (bass) g.note(bass, t, 0.1, 0.38);
      if (bt === 1 && cyc % 2 === 1) { const up = ['E6', 'F6', 'G6', 'A6', 'B6', 'C7', 'D7', 'E7'], run = up.concat(up.slice().reverse()); run.forEach((n, k) => hit(B.flute, t + k * 0.075, 0.22, th.gain, hz(n) / 1046.5, 0.3)); } } },

  banos: { step: 0.625, rev: 0.8, vol: 1.6, init(th) { th.pad = Pad(th, { type: 'triangle', att: 3.5, rel: 5, lp: 900, vol: -10 }); },
    pads: [['A2', 'E3', 'B3', 'C4', 'E4'], ['F2', 'C3', 'E3', 'A3', 'C4'], ['D3', 'A3', 'E4', 'F4'], ['E2', 'B2', 'E3', 'G#3', 'D4']],
    tick(th, i, t) { const s = i % 64, cyc = (i / 64) | 0, g = th.g;
      if (s % 16 === 0) th.pad.play(this.pads[s / 16], 7.5 * 1.25, t, 0.24);
      const d = s % 32; if (d === 4 || d === 11 || d === 18 || d === 22 || d === 29) hit(pickOf(B.drip), t, 0.2, th.gain, rr(0.8, 1.5), rr(-0.7, 0.7));
      if (s === 40 && cyc % 2 === 0) { g.note('A4', t, 4, 0.28); g.note('C5', t + 2.5, 3, 0.26); g.note('B4', t + 3.75, 5, 0.28); } } },

  piedra: { step: 0.75, rev: 0.7, vol: 0.9,
    tick(th, i, t) { const s = i % 16, cyc = (i / 16) | 0, g = th.g, K = S.K;
      if (s === 0) bom(th, t, 0.5, 0.8); if (s === 2 && K > 0.05) bom(th, t, 0.4 * K, 0.8); if (s === 8) hit(B.breath, t, 0.3, th.gain);
      if (s === 12 && cyc % 3 === 1) g.note('E5', t, 4, 0.18); if (s === 4 && cyc % 4 === 3) g.note('B2', t, 4, 0.3); } },

  triana: { step: 60 / 168 / 2, rev: 0.2, vol: 1.0,
    prog: ['Am', 'Am', 'E', 'E', 'E', 'E', 'Am', 'Am', 'C', 'C', 'G', 'G', 'F', 'E', 'Am', 'E'],
    mel: melMap([[0, 'E5', 2], [2, 'D5', 1], [3, 'C5', 1], [4, 'B4', 2], [6, 'C5', 2], [8, 'B4', 1], [9, 'A4', 1], [10, 'A4', 2], [12, 'G#4', 2], [14, 'A4', 1], [15, 'B4', 1], [16, 'C5', 2], [18, 'B4', 4], [22, 'E4', 2],
      [24, 'B4', 2], [26, 'C5', 1], [27, 'B4', 1], [28, 'A4', 2], [30, 'G#4', 2], [32, 'F4', 1], [33, 'E4', 1], [34, 'E4', 2], [36, 'A4', 2], [38, 'C5', 1], [39, 'B4', 1], [40, 'A4', 2], [42, 'A4', 6],
      [48, 'G4', 2], [50, 'C5', 2], [52, 'E5', 2], [60, 'D5', 2], [62, 'B4', 2], [64, 'G4', 2], [78, 'G#4', 2], [80, 'F4', 2], [82, 'E4', 2], [84, 'A4', 6]]),
    tick(th, i, t) { const s = i % 96, s6 = s % 6, bar = (s / 6) | 0, ch = CH[this.prog[bar]], g = th.g, K = S.K;
      if (s6 === 0) { g.note(ch[0], t, 0.5, 0.5); pal(th, t, 0.2 + 0.2 * K, true); } if (s6 === 2) g.strum(ch, t, { v: 0.42, d: 0.3 }); if (s6 === 3) g.strum(ch, t, { v: 0.25, d: 0.2, up: true }); if (s6 === 4) g.strum(ch, t, { v: 0.44, d: 0.3 });
      const cv = [0.3, 0.14, 0.14, 0.3, 0.14, 0][s6]; if (cv) cas(th, t, cv);
      const m = this.mel.get(s); if (m) for (const [n, d] of m) g.note(n, t, Math.max(0.3, d * this.step * 1.6), 0.7); } },

  giralda: { step: 0.3, rev: 0.42, vol: 0.9,
    roots: ['E2', 'F2', 'G2', 'A2', 'B2', 'C3', 'D3', 'E3', 'E3', 'E3', 'D3', 'C3', 'B2', 'A2', 'G2', 'F2'], pat: [0, 7, 12, 7, 12, 19, 12, 7],
    tick(th, i, t) { const s8 = i % 8, bar = ((i / 8) | 0) % 16, g = th.g, K = S.K, r = mid(this.roots[bar]) + 12;
      g.note(r + this.pat[s8], t, 0.5, s8 === 0 ? 0.55 : 0.36); if (s8 === 0) g.note(r - 12, t, 1.8, 0.45);
      if (s8 === 0 && bar % 8 === 0) hit(shot('bell'), t, 0.2, th.gain, 1, -0.2);
      if (bar % 2 === 1 && (s8 === 0 || s8 === 3 || s8 === 6)) hit(B.bellS, t, 0.11, th.gain, pickOf([1, 1.189, 1.335, 1.498]), rr(-0.5, 0.5));
      if (s8 === 0) bom(th, t, 0.25 + 0.4 * K); if (s8 === 4 && K > 0.05) bom(th, t, 0.3 * K); if (K > 0.5 && (s8 === 2 || s8 === 6)) pal(th, t, 0.3 * K); } },

  // the serpent angry (this was 'sierpe'; that name now plays 'cuelebre')
  sierpe_furia: { step: 0.2, rev: 0.3, vol: 1.0, init(th) { th.pad = Pad(th, { type: 'fatsawtooth', att: 2, rel: 2, lp: 700, vol: -15 }); },
    riff: { 0: 'E2', 2: 'E2', 3: 'F2', 5: 'E2', 6: 'E2', 8: 'G2', 9: 'F2', 11: 'E2' }, drum: { 0: 0.8, 3: 0.4, 5: 0.4, 6: 0.7, 9: 0.45 },
    tick(th, i, t) { const s = i % 12, bar = ((i / 12) | 0) % 8, g = th.g, K = S.K;
      const dv = this.drum[s]; if (dv) bom(th, t, dv * 0.75, s === 0 || s === 6 ? 1 : 1.25); else if (K > 0.1) bom(th, t, 0.15 * K, 1.5);
      if (K > 0.2 && s % 3 === 0) pal(th, t, 0.4 * K);
      const n = this.riff[s]; if (n) g.note(n, t, 0.12, 0.45);
      if (s === 0 && bar % 4 === 0) th.pad.play(['E2', 'F3', 'B3'], 3.5 * 2.4, t, 0.24); if (s === 0 && bar % 4 === 2) th.pad.play(['F2', 'E3', 'A#3'], 1.8 * 2.4, t, 0.22);
      if (s === 6 && bar % 4 === 3) { g.note('E4', t, 0.6, 0.62); g.note('F4', t, 0.6, 0.62); }
      if (s === 6 && bar === 7) hit(shot('hiss'), t, 0.14, th.gain, 0.8); } },

  cabeza: { step: 0.25, rev: 0.5, vol: 1.0,
    init(th) { const f = new T.Filter(2400, 'lowpass'); const c = new T.FMSynth({ harmonicity: 1, modulationIndex: 2.2, envelope: { attack: 0.06, decay: 0.15, sustain: 0.8, release: 0.3 }, modulationEnvelope: { attack: 0.05, decay: 0.2, sustain: 0.7, release: 0.25 } });
      c.volume.value = -17; c.connect(f); f.connect(th.gain); th.nodes.push(c, f); th.cornet = c; th.pad = Pad(th, { att: 1.5, rel: 2.5, lp: 500, vol: -12 }); },
    tune: [['E4', 2], ['A4', 2], ['C5', 1], ['B4', 1], ['A4', 2], ['G#4', 1.5], ['A4', 0.5], ['B4', 2], ['E4', 3.6]],
    chords: ['Am', 'Am', 'E', 'E', 'Am', 'F', 'E', 'E'], snare: { 0: 0.5, 4: 0.3, 6: 0.24, 7: 0.24, 8: 0.5, 12: 0.3, 13: 0.2, 14: 0.3, 15: 0.36 },
    tick(th, i, t) { const s = i % 16, bar = ((i / 16) | 0) % 8, K = S.K;
      if (s === 0) bom(th, t, 0.6); if (s === 8) bom(th, t, 0.45, 0.9); const sv = this.snare[s]; if (sv) tam(th, t, sv * (0.8 + 0.4 * K));
      if (s === 0) th.pad.play(CH[this.chords[bar]].slice(0, 2), 3.8, t, 0.25);
      if (s === 0 && bar === 0) { let u = t; for (const [n, b] of this.tune) { th.cornet.triggerAttackRelease(hz(n), b * 0.92, u, 0.7); u += b; } }
      if (s === 0 && bar === 4) { let u = t; for (const [n, b] of LEIT) { th.cornet.triggerAttackRelease(hz(n), b * 2 * 0.92, u, 0.7); u += b * 2; } } } },

  final: { step: 60 / 104 / 2, rev: 0.22, vol: 1.0,
    prog: ['A', 'A', 'D', 'D', 'EM', 'EM', 'A', 'A', 'A', 'D', 'EM', 'A', 'D', 'EM', 'A', 'A'],
    mel: melMap([[0, 'A4', 2], [2, 'C#5', 1], [3, 'B4', 1], [4, 'A4', 2], [6, 'G#4', 1], [7, 'F#4', 1], [8, 'E4', 4], [16, 'D5', 2], [18, 'C#5', 1], [19, 'B4', 1], [20, 'A4', 2], [22, 'F#4', 2], [24, 'A4', 6],
      [32, 'B4', 2], [34, 'C#5', 1], [35, 'D5', 1], [36, 'E5', 2], [38, 'D5', 1], [39, 'C#5', 1], [40, 'B4', 4], [44, 'G#4', 2], [46, 'B4', 2], [48, 'A4', 2], [50, 'C#5', 2], [52, 'E5', 2], [54, 'C#5', 2], [56, 'A4', 8],
      [96, 'F#5', 2], [98, 'E5', 2], [100, 'D5', 4], [104, 'E5', 2], [106, 'D5', 2], [108, 'B4', 4], [112, 'C#5', 2], [114, 'B4', 2], [116, 'A4', 12]]),
    tick(th, i, t) { const s = i % 128, s8 = s % 8, bar = (s / 8) | 0, ch = CH[this.prog[bar]], g = th.g;
      if (s8 === 0) g.note(ch[0], t, 0.6, 0.52); const sv = { 2: 0.45, 4: 0.35, 6: 0.5 }[s8]; if (sv) g.strum(ch, t, { v: sv, d: 0.4 }); if (s8 === 3 || s8 === 5 || s8 === 7) g.strum(ch, t, { v: 0.24, d: 0.2, up: true });
      if (s8 === 2 || s8 === 6) pal(th, t, 0.26); if (s8 === 1 || s8 === 5) cas(th, t, 0.12);
      const m = this.mel.get(s); if (m) for (const [n, d] of m) g.note(n, t, Math.max(0.35, d * this.step * 1.6), 0.74); } },
};

function startTheme(id, fade) {
  const def = THEMES[id]; if (!def) return null;
  const th = { id, def, gain: new T.Gain(0), send: new T.Gain(def.rev ?? 0.25), nodes: [], step: 0, next: ctx.currentTime + 0.15, dead: false };
  th.gain.connect(S.musicBus); th.gain.connect(th.send); th.send.connect(S.musicRev);
  th.g = Guitar(th); try { def.init?.(th); } catch (e) { console.warn('audio theme ' + id, e); }
  th.gain.gain.linearRampTo(def.vol ?? 1, Math.max(0.05, fade));
  S.themes.push(th); return th;
}
function stopTheme(th, fade) {
  if (!th || th.dead) return; th.dead = true; const f = Math.max(0.05, fade);
  try { th.gain.gain.cancelScheduledValues(ctx.currentTime); th.gain.gain.linearRampTo(0, f); } catch (e) { /* fine */ }
  setTimeout(() => { for (const n of [...th.nodes, th.send, th.gain]) { try { n.dispose(); } catch (e) { /* fine */ } } S.themes = S.themes.filter(x => x !== th); }, (f + 3.5) * 1000);
}
function pump() {
  if (!S.on) return; const now = ctx.currentTime, horizon = now + 0.35, pn = performance.now(), dtp = Math.min(0.25, (pn - (S.lastPump || pn)) / 1000); S.lastPump = pn;
  S.K += (S.Kt - S.K) * (1 - Math.exp(-dtp * 1.8));
  for (const th of S.themes) { if (th.dead) continue; const st = th.def.step;
    if (th.next < now - 0.02) { const skip = Math.ceil((now + 0.05 - th.next) / st); th.step += skip; th.next += skip * st; }
    while (th.next < horizon) { try { th.def.tick(th, th.step, th.next); } catch (e) { if (!S.warned.has(th.id)) { S.warned.add(th.id); console.warn('audio theme ' + th.id, e); } } th.step++; th.next += st; } }
}

// -------------------------------------------------------------------------------------------------------- voices
const WHO = { espe: ['soft', 1], madeja: ['soft', 1.32], lagarto: ['reed', 1], giganta: ['bronze', 0.9], amolao: ['reed', 0.72], chiflo: ['flute', 0.5], vieja: ['thin', 1], mateo: ['stone', 1.1], cabeza: ['stone', 0.85], susona: ['whisper', 1], folk: ['soft', 0], paqui: ['phone', 1.15] };
const VR = {
  soft() { const o = buf(0.09); for (const [h, a] of [[1, 1], [2, 0.5], [3, 0.35], [4, 0.15]]) tone(o, { f: 220 * h, dur: 0.085, amp: a, dec: 0.04, att: 0.008 }); svf(o, 'bp', 800, 800, 1.2); return o; },
  reed() { const o = buf(0.1); for (const h of [1, 3, 5, 7, 9]) tone(o, { f: 140 * h, dur: 0.09, amp: 1 / h, dec: 0.045, att: 0.004 }); svf(o, 'bp', 1100, 1100, 2); nz(o, { dur: 0.008, amp: 0.3, dec: 0.002, type: 'hp', f: 2500 }); return o; },
  bronze() { const o = buf(0.16); for (const [r, a] of [[1, 1], [2.76, 0.5], [5.4, 0.25]]) tone(o, { f: 110 * r, dur: 0.15, amp: a, dec: 0.07 / Math.sqrt(r), att: 0.003 }); return o; },
  stone() { const o = buf(0.14); for (let h = 1; h <= 8; h++) tone(o, { f: 70 * h, dur: 0.13, amp: 1 / h, dec: 0.06, att: 0.01 }); svf(o, 'lp', 500, 500, 0.8); nz(o, { dur: 0.12, amp: 0.4, dec: 0.05, att: 0.01, type: 'lp', f: 400 }); return o; },
  whisper() { const o = buf(0.11); nz(o, { dur: 0.1, amp: 1, dec: 0.04, att: 0.02, type: 'bp', f: 1800, q: 3 }); tone(o, { f: 420, dur: 0.1, amp: 0.15, dec: 0.04, att: 0.02 }); return o; },
  thin() { const o = buf(0.1), n = o.length; let p = 0; for (let i = 0; i < n; i++) { const t = i / SR; p += TAU * 260 * (1 + 0.04 * Math.sin(TAU * 11 * t)) / SR; o[i] = (Math.sin(p) + 0.6 * Math.sin(2 * p) + 0.45 * Math.sin(3 * p) + 0.3 * Math.sin(5 * p)) * Math.min(1, t / 0.006) * Math.exp(-t / 0.04); } svf(o, 'bp', 1500, 1500, 1.5); return o; },
  phone() { const o = VR.soft(); svf(o, 'bp', 1600, 1600, 4); return o; },
  flute() { return fluteNote(1046.5, 0.09); },
};

// ------------------------------------------------- the organist, the Holy Office, the cuélebre and the beggars
const ALIAS = { sierpe: 'cuelebre' };   // the serpent under calle Sierpes turned out to be a cuélebre

// Organ stops and other steady voices, as the strength of each partial.
const STOPS = {
  prin: [1, 0.42, 0.3, 0.15, 0.1, 0.06, 0.035, 0.02],                                             // flautado, the warm principal
  flu: [1, 0.05, 0.28, 0.02, 0.09, 0, 0.03],                                                     // a stopped flute
  reed: [1, 0.85, 0.78, 0.62, 0.55, 0.42, 0.36, 0.27, 0.22, 0.16, 0.12, 0.09, 0.06, 0.04],       // trompeta
  ped: [1, 0.45, 0.2, 0.1, 0.05],                                                                // the pedal
  hum: [1, 0.7, 0.3, 0.14, 0.08, 0.04],                                                          // people humming with their mouths shut
  gaita: [1, 0.75, 0.9, 0.6, 0.7, 0.45, 0.5, 0.3, 0.3, 0.18, 0.15, 0.08],                        // the bagpipe from the north
};
const WT = {};
function wtab(stop) {
  let w = WT[stop]; if (w) return w; w = WT[stop] = new Float32Array(2049); let m = 0;
  STOPS[stop].forEach((a, h) => { for (let i = 0; i < 2049; i++) w[i] += a * Math.sin(TAU * (h + 1) * i / 2048 + h * 2.1); });
  for (let i = 0; i < 2049; i++) m = Math.max(m, Math.abs(w[i])); for (let i = 0; i < 2049; i++) w[i] /= m; return w;
}
// One organ pipe as samples: fixed partials read from a table, a slow start, the breath of the wind and the chiff as it speaks.
// sag lets the pitch drop as if the wind were failing.
function pipe(f, dur, { stop = 'prin', rel = 0.12, att = stop === 'reed' ? 0.02 : 0.055, sag = 0, breath = 1 } = {}) {
  const n = Math.ceil((dur + rel) * SR), o = new Float32Array(n), w = wtab(stop), inc = 2048 * f / SR; let p = rand() * 2048, br = null;
  if (breath) { br = new Float32Array(n); for (let i = 0; i < n; i++) br[i] = rand() * 2 - 1; const fb = Math.min(f * 2, 6000); svf(br, 'bp', fb, fb, 2.5); }
  for (let i = 0; i < n; i++) {
    const t = i / SR, e = Math.min(1, t / att) * (t > dur ? Math.exp(-(t - dur) / (rel * 0.28)) : 1), k = p | 0;
    o[i] = ((w[k] + (w[k + 1] - w[k]) * (p - k)) * (1 + 0.01 * Math.sin(TAU * 4.7 * t)) + (br ? br[i] * breath * (0.22 + 0.9 * Math.exp(-t / 0.03)) : 0)) * e;
    p += inc * (1 - 0.01 * Math.exp(-t / 0.025)) * (sag ? 1 - sag * Math.pow(clamp((t - dur * 0.3) / (dur * 0.7 + rel), 0, 1), 2) : 1); if (p >= 2048) p -= 2048;
  }
  if (breath) tone(o, { f: f * (stop === 'flu' ? 3 : 2), dur: Math.min(0.09, dur), amp: 0.1 * breath, dec: 0.022, att: 0.004 });
  return o;
}
function chiffBuf() {   // the noise of a pipe starting to speak, made for a pipe at 440 Hz and played faster or slower for the others
  if (!cache.chiff) { const o = buf(0.1); nz(o, { dur: 0.09, amp: 1, dec: 0.022, att: 0.004, type: 'bp', f: 880, q: 2.5 }); tone(o, { f: 1320, dur: 0.07, amp: 0.25, dec: 0.02, att: 0.004 }); cache.chiff = AB(done(o, 0.9, 0.01)); }
  return cache.chiff;
}
function cupBuf() {   // something small and hard against a tin cup
  const o = buf(0.22), f0 = rr(1150, 1300);
  for (const [r, a, d] of [[1, 1, 0.05], [2.32, 0.7, 0.04], [3.86, 0.45, 0.03], [5.9, 0.25, 0.02]]) tone(o, { f: f0 * r, dur: 0.2, amp: a, dec: d, att: 0.0008, ph: rand() * TAU });
  tone(o, { f: 520, f1: 460, dur: 0.06, amp: 0.4, dec: 0.015 }); nz(o, { dur: 0.012, amp: 0.5, dec: 0.003, type: 'hp', f: 3500 }); return o;
}
const cups = () => cache.cup || (cache.cup = [0, 1, 2].map(() => AB(done(cupBuf(), 0.9, 0.01))));
const loopBuf = kind => cache['loop:' + kind] || (cache['loop:' + kind] = AB(norm(LR[kind](), 0.9)));

// A rank of pipes, or any steady voice, for the music: Tone oscillators with a fixed set of partials. n is a note, det a small detune.
function Rank(th, { stop = 'prin', att = 0.07, rel = 0.3, lp = 0, vol = -14, chiff = 0 } = {}) {
  const p = new T.PolySynth(T.Synth, { oscillator: { type: 'custom', partials: STOPS[stop] }, envelope: { attack: att, decay: 0.2, sustain: 0.9, release: rel } });
  p.volume.value = vol; th.nodes.push(p);
  if (lp) { const f = new T.Filter(lp, 'lowpass'); p.connect(f); f.connect(th.gain); th.nodes.push(f); } else p.connect(th.gain);
  return { play(n, dur, t, v = 0.5, det = 1) { const f = hz(n) * det; p.triggerAttackRelease(f, Math.max(0.03, dur), t, clamp(v, 0.01, 1)); if (chiff) hit(chiffBuf(), t, chiff * v, th.gain, f / 440, rr(-0.3, 0.3)); } };
}
// a loop of noise under a theme (the wind of the organ), stopped with the theme
function bed(th, kind, g) {
  const src = ctx.createBufferSource(), gn = ctx.createGain(); src.buffer = loopBuf(kind); src.loop = true; gn.gain.value = g; src.connect(gn); T.connect(gn, th.gain); src.start();
  th.nodes.push({ dispose() { try { src.stop(); } catch (e) { /* fine */ } src.disconnect(); gn.disconnect(); } });
}

Object.assign(THEMES, {
  // Maese Pérez at the organ: a tiento in the first tone. The subject (D A Bb A G F E D) comes in on the tenor, then the alto answers,
  // then the treble, then the bass, and it closes on a suspended fourth and a major third. Danger adds the pedal and the trompeta.
  organo: { step: 0.5, rev: 0.6, vol: 1.0,
    init(th) { th.org = Rank(th, { vol: -8, chiff: 0.2 }); th.reed = Rank(th, { stop: 'reed', att: 0.03, lp: 2600, vol: -20 }); th.ped = Rank(th, { stop: 'ped', att: 0.1, rel: 0.5, lp: 600, vol: -10 }); bed(th, 'organ_wind', 0.035); },
    T: melMap([[0, 'D3', 2], [2, 'A3', 2], [4, 'A#3', 1], [5, 'A3', 1], [6, 'G3', 1], [7, 'F3', 1], [8, 'E3', 2], [10, 'D3', 2], [12, 'F3', 2], [14, 'A3', 2], [16, 'A3', 1], [17, 'G3', 1], [18, 'F3', 1], [19, 'E3', 1], [20, 'D3', 4],
      [24, 'D3', 2], [26, 'F3', 2], [28, 'G3', 1], [29, 'A3', 1], [30, 'E3', 1], [31, 'D3', 1], [32, 'A2', 2], [34, 'D3', 2], [36, 'E3', 2], [38, 'G3', 2], [40, 'A3', 1], [41, 'G3', 1], [42, 'F3', 1], [43, 'E3', 1], [44, 'G3', 2], [46, 'E3', 2],
      [48, 'F3', 2], [50, 'G3', 2], [52, 'E3', 4], [56, 'A3', 8]]),
    A: melMap([[12, 'A3', 2], [14, 'E4', 2], [16, 'F4', 1], [17, 'E4', 1], [18, 'D4', 1], [19, 'C4', 1], [20, 'B3', 2], [22, 'A3', 2], [24, 'A3', 2], [26, 'D4', 3], [29, 'C4', 2], [31, 'A3', 1], [32, 'C#4', 2], [34, 'D4', 2],
      [36, 'C4', 6], [42, 'A3', 1], [43, 'C4', 1], [44, 'D4', 2], [46, 'C#4', 2], [48, 'D4', 6], [54, 'C#4', 2], [56, 'D4', 8]]),
    Sp: melMap([[24, 'D4', 2], [26, 'A4', 2], [28, 'A#4', 1], [29, 'A4', 1], [30, 'G4', 1], [31, 'F4', 1], [32, 'E4', 2], [34, 'D4', 2], [40, 'F4', 1], [41, 'G4', 1], [42, 'A4', 1], [43, 'G4', 3], [46, 'A4', 2],
      [48, 'A4', 2], [50, 'A#4', 2], [52, 'A4', 4], [56, 'F#4', 8]]),
    Bs: melMap([[36, 'A2', 2], [38, 'E3', 2], [40, 'F3', 1], [41, 'E3', 1], [42, 'D3', 1], [43, 'C3', 1], [44, 'B2', 2], [46, 'A2', 2], [48, 'D3', 2], [50, 'G2', 2], [52, 'A2', 4], [56, 'D3', 8]]),
    P: melMap([[0, 'D2', 4], [4, 'D2', 4], [8, 'D2', 4], [12, 'D2', 2], [14, 'A2', 2], [16, 'F2', 2], [18, 'D2', 2], [20, 'G2', 2], [22, 'D2', 2], [24, 'D2', 2], [26, 'F2', 2], [28, 'G2', 1], [29, 'A2', 1], [30, 'C3', 1], [31, 'D3', 1], [32, 'A2', 2], [34, 'D2', 2],
      [36, 'A2', 2], [38, 'E3', 2], [40, 'F3', 1], [41, 'E3', 1], [42, 'D3', 1], [43, 'C3', 1], [44, 'B2', 2], [46, 'A2', 2], [48, 'D2', 2], [50, 'G2', 2], [52, 'A2', 4], [56, 'D2', 4], [60, 'D2', 4]]),
    tick(th, i, t) { const s = i % 64, st = this.step, K = S.K, lead = s < 12 ? 'T' : s < 24 ? 'A' : 'Sp';
      for (const [key, v] of [['T', 0.5], ['A', 0.46], ['Sp', 0.5], ['Bs', 0.55]]) for (const [n, d] of this[key].get(s) || []) {
        th.org.play(n, d * st - 0.04, t, v); if (K > 0.3 && key === lead) th.reed.play(n, d * st - 0.04, t, 0.7 * (K - 0.2)); }
      if (K > 0.08) for (const [n, d] of this.P.get(s) || []) th.ped.play(n, d * st - 0.05, t, 0.3 + 0.5 * K); } },

  // The Holy Office: men humming bare fifths, the Dies irae sung low (the second time in parallel fifths), one bell, a muffled drum.
  // Danger turns the drum into a march that does not stop.
  inquisicion: { step: 0.5, rev: 0.6, vol: 1.0,
    init(th) { th.hum = Rank(th, { stop: 'hum', att: 0.9, rel: 1.6, lp: 520, vol: -13 }); th.chant = Rank(th, { stop: 'hum', att: 0.3, rel: 0.7, lp: 700, vol: -13 }); },
    drone: melMap([[0, 'D2', 8], [8, 'D2', 8], [16, 'C2', 4], [20, 'D2', 4], [24, 'D2', 8], [32, 'F2', 8], [40, 'D2', 8], [48, 'C2', 4], [52, 'D2', 4], [56, 'D2', 8]]),
    chant: ['F3', 'E3', 'F3', 'D3', 'E3', 'C3', 'D3'],
    tick(th, i, t) { const s = i % 64, s8 = s % 8, st = this.step, K = S.K;
      for (const [n, d] of this.drone.get(s) || []) for (const up of [0, 7]) { th.hum.play(mid(n) + up, d * st, t, up ? 0.4 : 0.5, 1.003); th.hum.play(mid(n) + up, d * st, t, up ? 0.32 : 0.4, 0.996); }
      const c = s >= 8 && s < 24 ? s - 8 : s >= 40 && s < 56 ? s - 40 : -1;
      if (c >= 0 && c % 2 === 0 && c < 14) { const n = mid(this.chant[c / 2]), d = (c === 12 ? 4 : 2) * st - 0.08;
        for (const det of [1.004, 0.997]) { th.chant.play(n, d, t, 0.5, det); if (s >= 40) th.chant.play(n + 7, d, t, 0.36, det); } }
      if (s % 32 === 0 || (K > 0.5 && s % 16 === 0)) hit(shot('bell_toll'), t, s === 0 ? 0.34 : 0.24, th.gain, 1, -0.15);
      if (s8 === 0) bom(th, t, 0.5, 0.85); else if (s8 === 4) bom(th, t, 0.28, 0.85); else if (K > 0.12) bom(th, t, 0.34 * K, 1);
      if (K > 0.45) { bom(th, t + st / 2, 0.24 * K, 1.12); if (s8 === 2 || s8 === 6) tam(th, t, 0.3 * K); if (s8 === 7) tam(th, t + st / 2, 0.2 * K); }
      if (K > 0.7 && s % 16 === 0) hit(shot('staff'), t, 0.3 * K, th.gain, 1, 0.2); } },

  // The cuélebre: a deep drone on E, a gaita from Asturias in a slow 6/8 (its F sharp and C sharp are the north), and the guitar
  // answering with the Andalusian fall A G# F E over the same drone. Danger brings the drums closer.
  cuelebre: { step: 60 / 52 / 3, rev: 0.5, vol: 1.0,
    init(th) { th.pad = Pad(th, { type: 'triangle', att: 3, rel: 4, lp: 400, vol: -10 }); th.ron = Rank(th, { stop: 'gaita', att: 1.5, rel: 2.5, lp: 800, vol: -25 }); th.gai = Rank(th, { stop: 'gaita', att: 0.03, rel: 0.1, lp: 2800, vol: -22 }); },
    tune: melMap([[0, 'B4', 2], [2, 'C#5', 1], [3, 'E5', 3], [6, 'C#5', 2], [8, 'B4', 1], [9, 'G#4', 3], [12, 'A4', 2], [14, 'B4', 1], [15, 'C#5', 2], [17, 'B4', 1], [18, 'G#4', 3], [21, 'E4', 3],
      [36, 'E5', 2], [38, 'F#5', 1], [39, 'E5', 2], [41, 'C#5', 1], [42, 'B4', 3], [45, 'B4', 2], [47, 'C#5', 1], [48, 'E5', 3], [51, 'C#5', 2], [53, 'B4', 1], [54, 'A4', 2], [56, 'G#4', 1], [57, 'A4', 2], [59, 'B4', 1], [60, 'G#4', 3], [63, 'E4', 3]]),
    low: melMap([[24, 'A3', 2], [26, 'G#3', 1], [27, 'F3', 3], [30, 'E3', 6], [72, 'A3', 2], [74, 'C4', 1], [75, 'B3', 2], [77, 'A3', 1], [78, 'G#3', 2], [80, 'F3', 1], [81, 'E3', 3], [84, 'E2', 6], [90, 'F2', 3], [93, 'E2', 3]]),
    lilt: { 0: 0.2, 3: 0.11, 5: 0.07 },
    tick(th, i, t) { const s = i % 96, s6 = s % 6, bar = (s / 6) | 0, st = this.step, K = S.K, g = th.g;
      if (s % 24 === 0) { th.pad.play(['E2', 'B2'], 24 * st, t, 0.4); th.pad.play(['E1'], 24 * st, t, 0.2); th.ron.play('E2', 24 * st, t, 0.5); th.ron.play('E3', 24 * st, t, 0.25, 1.003); }
      for (const [n, d] of this.tune.get(s) || []) { const v = 0.45 + 0.3 * K;
        if (d >= 2) { th.gai.play(mid(n) >= 76 ? 'F#5' : 'E5', 0.045, t, v * 0.8); th.gai.play(n, d * st - 0.06, t + 0.05, v); } else th.gai.play(n, d * st - 0.01, t, v); }
      for (const [n, d] of this.low.get(s) || []) g.note(n, t, d * st * 1.5, 0.55);
      if (s === 33) g.strum(CH.E, t, { v: 0.24, d: 3, spread: 0.035 });
      const lv = this.lilt[s6]; if (lv) tam(th, t, lv * (1 + K)); if (s6 === 0 && bar % 2 === 0) bom(th, t, 0.32, 0.8);
      if (K > 0.2) { if (s6 === 0 || s6 === 3) bom(th, t, 0.4 * K, 0.95); if (K > 0.55 && !lv) tam(th, t, 0.12 * K); }
      if (s === 66 || s === 84) hit(B.breath, t, 0.3, th.gain, 0.55, s === 66 ? -0.3 : 0.3);
      if (K > 0.4 && (s === 69 || s === 90)) hit(shot('hiss'), t, 0.14 * K, th.gain, 0.75); } },

  // The beggars at the gates: a tin cup keeps the time, a guitar with one string left, and somebody humming; the second time round
  // another voice hums a third below.
  mendigos: { step: 0.3, rev: 0.28, vol: 1.2,
    init(th) { th.hum = Rank(th, { stop: 'hum', att: 0.12, rel: 0.4, lp: 1300, vol: -9 }); },
    line: [['C3', 'G3', 'E3'], ['B2', 'G3', 'D3'], ['A2', 'E3', 'C3'], ['A2', 'F3', 'C3'], ['C3', 'G3', 'E3'], ['B2', 'G3', 'D3'], ['A2', 'F3', 'C3'], ['B2', 'E3', 'G#3']],
    tune: melMap([[0, 'E4', 3], [3, 'G4', 3], [6, 'E4', 2], [8, 'D4', 6], [16, 'C4', 3], [19, 'E4', 3], [22, 'C4', 2], [24, 'A3', 6], [32, 'E4', 3], [35, 'G4', 3], [38, 'A4', 2], [40, 'G4', 4], [44, 'D4', 4], [48, 'F4', 3], [51, 'E4', 3], [54, 'D4', 2], [56, 'E4', 6]]),
    second: melMap([[0, 'C4', 3], [3, 'E4', 3], [6, 'C4', 2], [8, 'B3', 6], [16, 'A3', 3], [19, 'C4', 3], [22, 'A3', 2], [24, 'F3', 6], [32, 'C4', 3], [35, 'E4', 3], [38, 'F4', 2], [40, 'D4', 4], [44, 'B3', 4], [48, 'D4', 3], [51, 'C4', 3], [54, 'B3', 2], [56, 'G#3', 6]]),
    cup: { 0: 0.36, 3: 0.24, 4: 0.09, 6: 0.3 },
    tick(th, i, t) { const s = i % 64, s8 = s % 8, bar = (s / 8) | 0, again = ((i / 64) | 0) % 2, st = this.step, K = S.K, g = th.g;
      const cv = this.cup[s8]; if (cv) hit(pickOf(cups()), t + jit(), cv, th.gain, rr(0.97, 1.03), 0.25); else if (K > 0.3) hit(pickOf(cups()), t, 0.1 * K, th.gain, 1.1, 0.25);
      const k = [0, 3, 6].indexOf(s8); if (k >= 0) g.note(this.line[bar][k], t, 1.3, k ? 0.42 : 0.55);
      for (const [n, d] of this.tune.get(s) || []) th.hum.play(n, d * st - 0.05, t, 0.5, 1.002);
      if (again) for (const [n, d] of this.second.get(s) || []) th.hum.play(n, d * st - 0.05, t, 0.34, 0.998); } },
});

// One-shots. A sound listed in RP is made again for each pitch asked for, so that opts.pitch gives the exact note and the same length.
Object.assign(G, { organ_note: 0.45, organ_chord: 0.75, organ_wrong: 0.5, bell_toll: 0.7, staff: 0.7, wish: 0.6, wings: 0.65, edict: 0.5 });
const RP = { organ_note: r => pipe(hz('C4') * r, 0.6) };
function pitched(name, ratio) {
  const c = Math.round(1200 * Math.log2(ratio)); if (c === 0) return shot(name);
  const key = name + '@' + c; if (!cache[key]) { if ((S.npitched = (S.npitched || 0) + 1) > 96) return null; cache[key] = AB(done(RP[name](Math.pow(2, c / 1200)), 0.9, 0.02)); }
  return cache[key];
}
Object.assign(R, {
  organ_note() { return RP.organ_note(1); },
  organ_chord() { const o = buf(2.8), q = { rel: 0.3, breath: 0 };   // every stop drawn, on D
    for (const n of ['D3', 'A3', 'D4', 'F#4', 'A4', 'D5']) { mix(o, pipe(hz(n), 2, q), rr(0, 0.02), 0.5); mix(o, pipe(hz(n) * 2, 2, q), rr(0, 0.02), 0.2); }
    for (const n of ['D3', 'A3', 'D4', 'F#4']) mix(o, pipe(hz(n), 2, { ...q, stop: 'reed' }), rr(0, 0.02), 0.22);
    mix(o, pipe(hz('D2'), 2, { ...q, stop: 'ped' }), 0, 0.8); nz(o, { dur: 0.1, amp: 0.25, dec: 0.03, att: 0.005, type: 'bp', f: 700, q: 0.8 }); nz(o, { dur: 2.3, amp: 0.04, dec: 99, att: 0.05, type: 'bp', f: 1200, q: 0.7 }); return o; },
  organ_wrong() { const o = buf(0.7);   // a sour handful of keys, and the wind going out of them
    for (const n of ['C4', 'C#4', 'D4', 'F#4', 'G4']) mix(o, pipe(hz(n), 0.32, { stop: 'reed', sag: 0.06, rel: 0.2 }), rr(0, 0.015), 0.5);
    mix(o, pipe(hz('C3'), 0.32, { sag: 0.08, rel: 0.2 }), 0, 0.6); return o; },
  bell_toll() { const o = bellBuf(hz('D3'), 6); tone(o, { f: 74, f1: 70, dur: 0.5, amp: 0.25, dec: 0.15 }); nz(o, { dur: 0.06, amp: 0.3, dec: 0.015, type: 'lp', f: 500 }); return o; },
  coin() { const o = buf(0.6); tone(o, { f: 4300, dur: 0.12, amp: 0.5, dec: 0.03 }); tone(o, { f: 6900, dur: 0.08, amp: 0.25, dec: 0.02 });   // into the tin cup, and it settles
    let a = 1; for (const t0 of [0, 0.085, 0.14, 0.18, 0.205]) { mix(o, cupBuf(), t0, a); tone(o, { f: rr(3900, 4600), t0, dur: 0.1, amp: 0.25 * a, dec: 0.02 }); a *= 0.55; } return o; },
  staff() { const o = buf(0.9); tone(o, { f: 95, f1: 58, dur: 0.5, amp: 1, dec: 0.12 }); nz(o, { dur: 0.3, amp: 0.7, dec: 0.07, type: 'lp', f: 260 });   // the stone floor
    nz(o, { dur: 0.12, amp: 0.9, dec: 0.022, type: 'bp', f: 780, q: 4 }); tone(o, { f: 330, f1: 300, dur: 0.1, amp: 0.5, dec: 0.025 }); nz(o, { dur: 0.012, amp: 0.8, dec: 0.003, type: 'hp', f: 2500 });   // the wood
    tone(o, { f: 2350, dur: 0.25, amp: 0.12, dec: 0.06 }); tone(o, { f: 3710, dur: 0.15, amp: 0.06, dec: 0.035 }); nz(o, { t0: 0.02, dur: 0.8, amp: 0.12, dec: 0.25, type: 'bp', f: 420, q: 1.5 }); return o; },   // the iron foot, the hall
  wish() { const o = buf(3.9); nz(o, { dur: 3.2, amp: 0.55, dec: 1.3, att: 1.1, type: 'bp', f: 220, f1: 620, q: 1.4 }); nz(o, { dur: 3.2, amp: 0.2, dec: 1.2, att: 1.3, type: 'bp', f: 900, f1: 1800, q: 2 });   // the breath
    tone(o, { f: hz('E2'), dur: 3.2, amp: 0.45, dec: 1.2, att: 1 }); tone(o, { f: hz('B2'), dur: 3.2, amp: 0.2, dec: 1.2, att: 1.2 });
    const sc = ['E5', 'G#5', 'B5', 'C#6', 'E6', 'G#6', 'B6', 'C#7', 'E7']; let t0 = 0.25;   // the shimmer, climbing and gathering speed
    for (let i = 0; i < 16; i++) { const f = hz(sc[Math.min(sc.length - 1, (i * 0.6) | 0)]) * (i % 2 ? 1 : 1.003), a = 0.1 + 0.5 * (i / 15); tone(o, { f, t0, dur: 0.9, amp: a, dec: 0.22, att: 0.004 }); tone(o, { f: f * 2.005, t0, dur: 0.4, amp: a * 0.25, dec: 0.08 }); t0 += 0.2 * Math.pow(0.9, i) + 0.04; }
    for (const n of ['E6', 'G#6', 'B6', 'E7']) tone(o, { f: hz(n), t0, dur: 1.3, amp: 0.4, dec: 0.4, att: 0.01 }); return o; },
  wings() { const o = buf(1.6); nz(o, { dur: 0.5, amp: 0.5, dec: 0.3, att: 0.25, type: 'bp', f: 180, f1: 520, q: 1.2 });   // unfolding
    for (let i = 0; i < 9; i++) nz(o, { t0: 0.05 + i * 0.045 + rr(0, 0.015), dur: 0.03, amp: rr(0.2, 0.45), dec: 0.008, type: 'bp', f: rr(500, 1100), q: 3 });   // the leather
    nz(o, { t0: 0.45, dur: 1, amp: 1, dec: 0.2, att: 0.05, type: 'lp', f: 420, f1: 110 }); tone(o, { f: 60, f1: 38, t0: 0.45, dur: 0.6, amp: 0.7, dec: 0.16, att: 0.03 });   // the air they push
    nz(o, { t0: 0.5, dur: 1, amp: 0.3, dec: 0.3, att: 0.1, type: 'bp', f: 900, f1: 300, q: 0.9 }); return o; },
  edict() { const o = buf(0.6), t0 = 0.17; nz(o, { dur: 0.14, amp: 0.25, dec: 0.06, att: 0.03, type: 'hp', f: 2800 }); nz(o, { t0: 0.04, dur: 0.08, amp: 0.15, dec: 0.02, type: 'bp', f: 4500, q: 2 });   // the paper
    tone(o, { f: 150, f1: 85, t0, dur: 0.25, amp: 1, dec: 0.055 }); nz(o, { t0, dur: 0.12, amp: 0.8, dec: 0.025, type: 'bp', f: 520, q: 2.5 }); nz(o, { t0, dur: 0.02, amp: 0.5, dec: 0.004, type: 'hp', f: 1800 });   // the seal comes down
    nz(o, { t0: t0 + 0.02, dur: 0.12, amp: 0.3, dec: 0.04, type: 'lp', f: 900 }); nz(o, { t0: 0.36, dur: 0.05, amp: 0.12, dec: 0.012, type: 'bp', f: 1700, q: 3 }); return o; },   // the wax gives, the seal lifts
});

// The Holy Office on the street: the whistle, the wooden rattle of Holy Week that is their siren, a rapier leaving its scabbard.
Object.assign(G, { whistle: 0.42, matraca: 0.5, radio: 0.28, steel: 0.5 });
Object.assign(R, {
  whistle() { const o = buf(1); let ph = 0;   // a pea whistle: two blasts, the pea rolling at 27 a second
    for (let i = 0; i < o.length; i++) { const t = i / SR, on = t < 0.26 ? Math.min(1, t / 0.012) * Math.min(1, (0.26 - t) / 0.03) : t > 0.36 && t < 0.92 ? Math.min(1, (t - 0.36) / 0.012) * Math.min(1, (0.92 - t) / 0.06) : 0;
      const pea = Math.sin(2 * Math.PI * 27 * t); ph += 2 * Math.PI * (2860 + 70 * pea) / SR; o[i] = on * (0.62 + 0.38 * pea) * (Math.sin(ph) + 0.22 * Math.sin(2 * ph) + 0.08 * Math.sin(3 * ph)) * 0.7; }
    nz(o, { dur: 0.26, amp: 0.1, dec: 99, att: 0.01, type: 'bp', f: 3200, q: 1.2 }); nz(o, { t0: 0.36, dur: 0.56, amp: 0.1, dec: 99, att: 0.01, type: 'bp', f: 3200, q: 1.2 }); return fades(o, 0.002, 0.03); },
  matraca() { const o = buf(1.7); let t0 = 0.01, gap = 0.12;   // wooden hammers on a board, gathering speed
    while (t0 < 1.5) { const a = rr(0.6, 1); nz(o, { t0, dur: 0.035, amp: a, dec: 0.009, type: 'bp', f: rr(950, 1350), q: 3.5 }); tone(o, { f: rr(400, 450), f1: 360, t0, dur: 0.05, amp: 0.5 * a, dec: 0.012 });
      nz(o, { t0, dur: 0.008, amp: 0.6 * a, dec: 0.002, type: 'hp', f: 3000 }); t0 += gap + rr(0, 0.008); gap = Math.max(0.055, gap * 0.9); }
    nz(o, { t0: 0.02, dur: 1.6, amp: 0.05, dec: 0.6, type: 'bp', f: 500, q: 1 }); return o; },
  steel() { const o = buf(1.1); let ph = 0;   // a rapier drawn: the scrape up the throat of the scabbard, then the blade ringing free
    nz(o, { dur: 0.34, amp: 0.55, dec: 99, att: 0.03, type: 'bp', f: 2600, f1: 6200, q: 2.2 }); nz(o, { dur: 0.34, amp: 0.25, dec: 99, att: 0.05, type: 'hp', f: 5000 });
    for (const [f, a, d] of [[2140, 0.5, 0.28], [3370, 0.32, 0.2], [5120, 0.22, 0.14], [7450, 0.12, 0.09]]) tone(o, { f, f1: f * 1.004, t0: 0.33, dur: 0.75, amp: a, dec: d, att: 0.002 });
    nz(o, { t0: 0.33, dur: 0.02, amp: 0.6, dec: 0.005, type: 'hp', f: 4000 }); return fades(o, 0.004, 0.05); },
  radio() { const o = buf(0.62);   // the key goes down, static, the key comes up
    nz(o, { dur: 0.025, amp: 0.7, dec: 0.006, type: 'hp', f: 2600 }); nz(o, { t0: 0.03, dur: 0.42, amp: 0.4, dec: 99, att: 0.01, type: 'bp', f: 1900, q: 1.1 });
    for (let i = 0; i < 5; i++) tone(o, { f: rr(500, 1400), t0: 0.06 + i * 0.07, dur: 0.05, amp: 0.12, dec: 0.02 });
    nz(o, { t0: 0.46, dur: 0.03, amp: 0.8, dec: 0.007, type: 'hp', f: 2200 }); tone(o, { f: 1250, t0: 0.5, dur: 0.07, amp: 0.25, dec: 0.03 }); return o; },
});

// The bellows and the air in the pipes.
LG.organ_wind = 0.16;
LR.organ_wind = () => { const L = 6, n = L * SR, xf = (0.4 * SR) | 0, a = new Float32Array(n + xf), b = new Float32Array(n + xf);
  for (let i = 0; i < a.length; i++) { a[i] = rand() * 2 - 1; b[i] = rand() * 2 - 1; } svf(a, 'bp', 900, 900, 0.6); svf(b, 'lp', 140, 140, 0.7);
  for (let i = 0; i < a.length; i++) { const t = i / SR, sw = 0.5 + 0.5 * Math.sin(TAU * 2 * t / L - 1.2); a[i] = a[i] * (0.55 + 0.25 * sw) + b[i] * 3 * (0.5 + 0.5 * sw * sw) + 0.02 * Math.sin(TAU * 98 * t); }
  const o = seam(a, n, xf); for (const t0 of [1.35, 4.35]) nz(o, { t0, dur: 0.25, amp: 0.12, dec: 0.08, att: 0.05, type: 'bp', f: 330, f1: 260, q: 6 }); return o; };

// Voices: the organist speaks like a soft pipe, the Holy Office in one cold low voice, the cuélebre from far down.
Object.assign(WHO, { maese: ['pipe', 1], inquisidor: ['cold', 0.8], familiar: ['cold', 1.12], mendigo: ['hum', 1.05], tieso: ['husk', 0.9], cuelebre: ['wyrm', 1] });
Object.assign(VR, {
  pipe() { return pipe(196, 0.06, { stop: 'flu', rel: 0.05, att: 0.02 }); },
  cold() { const o = buf(0.12); for (let h = 1; h <= 10; h++) tone(o, { f: 98 * h, dur: 0.11, amp: 1 / h, dec: 0.07, att: 0.006 }); svf(o, 'bp', 650, 650, 3); return o; },
  hum() { const o = buf(0.11); for (const [h, a] of [[1, 1], [2, 0.45], [3, 0.18]]) tone(o, { f: 175 * h, dur: 0.1, amp: a, dec: 0.05, att: 0.014 }); svf(o, 'lp', 700, 700, 0.8); return o; },
  husk() { const o = buf(0.11); for (let h = 1; h <= 6; h++) tone(o, { f: 150 * h, dur: 0.1, amp: 0.8 / h, dec: 0.04, att: 0.006 }); nz(o, { dur: 0.1, amp: 0.7, dec: 0.04, att: 0.006, type: 'bp', f: 1000, q: 1.2 }); svf(o, 'bp', 900, 900, 1); return o; },
  wyrm() { const o = buf(0.24); for (let h = 1; h <= 7; h++) tone(o, { f: 52 * h, f1: 46 * h, dur: 0.22, amp: 1 / h, dec: 0.1, att: 0.02 }); nz(o, { dur: 0.22, amp: 0.35, dec: 0.09, att: 0.03, type: 'hp', f: 2800 }); nz(o, { dur: 0.2, amp: 0.5, dec: 0.08, att: 0.02, type: 'lp', f: 300 }); return o; },
});

// ----------------------------------------------------------------------------------------------------- public API
export const audio = {
  ready: false,
  available: !!T,
  _nodes: null,

  async init() {
    if (S.on || S.building) return; if (!T) { console.warn('audio: Tone.js is not loaded, the game is silent'); return; }
    S.building = true;
    try {
      await Promise.race([T.start(), new Promise(r => setTimeout(r, 1500))]);
      ctx = T.getContext(); SR = ctx.sampleRate; const t0 = performance.now();
      S.out = new T.Gain(S.vol.master); S.lim = new T.Limiter(-5);
      S.clip = new T.WaveShaper(x => { const a = Math.abs(x); return a < 0.5 ? x : Math.sign(x) * (0.5 + 0.42 * Math.tanh((a - 0.5) / 0.42)); }, 4096);
      S.out.chain(S.lim, S.clip, T.getDestination());
      S.musicBus = new T.Gain(0.75); S.duckG = new T.Gain(1); S.musicVol = new T.Gain(S.vol.music); S.musicBus.chain(S.duckG, S.musicVol, S.out);
      S.sfxBus = new T.Gain(0.85); S.sfxVol = new T.Gain(S.vol.sfx); S.sfxBus.chain(S.sfxVol, S.out);
      buildStartBuffers();
      S.rev = new T.Convolver(B.ir); S.revIn = new T.Gain(1); S.revOut = new T.Gain(0.55); S.revIn.chain(S.rev, S.revOut, S.out);
      S.musicRev = new T.Gain(0.75); S.duckR = new T.Gain(1); S.musicVolR = new T.Gain(S.vol.music); S.musicRev.chain(S.duckR, S.musicVolR, S.revIn);
      S.sfxSend = new T.Gain(0.16); S.sfxVolR = new T.Gain(S.vol.sfx); S.sfxSend.chain(S.sfxVolR, S.revIn);
      { const o = buf(1.3); tone(o, { f: 78, f1: 44, dur: 1.2, amp: 1, dec: 0.38 }); nz(o, { dur: 0.7, amp: 0.4, dec: 0.22, type: 'lp', f: 240 }); B.bomboRaw = done(o, 0.9, 0.1); }
      audio._nodes = { out: S.out, fin: S.clip };
      S.on = true; audio.ready = true; S.timer = setInterval(pump, 50);
      const resume = () => { try { if (ctx.state !== 'running') ctx.resume(); } catch (e) { /* fine */ } };
      addEventListener('pointerdown', resume, true); addEventListener('keydown', resume, true);
      console.log(`audio: built in ${Math.round(performance.now() - t0)} ms at ${SR} Hz`);
      if (S.pending) { const p = S.pending; S.pending = null; audio.music(p.id, p.o); }
      for (const [name, o] of S.wantLoops) audio.loop(name, true, o); S.wantLoops.clear();
      // make every one-shot in the background, a little at a time, so that the first use of a sound never costs a frame
      shot('bell'); shot('hiss'); const todo = ['bell_toll', ...Object.keys(R)]; const warm = () => { const n = todo.shift(); if (!n) return; try { shot(n); } catch (e) { console.warn('audio: ' + n, e); } setTimeout(warm, 40); }; setTimeout(warm, 600);
    } catch (e) { console.warn('audio: could not start, the game is silent', e); }
    S.building = false;
  },

  setVolumes({ master, music, sfx } = {}) {
    if (master !== undefined) S.vol.master = clamp(master, 0, 1); if (music !== undefined) S.vol.music = clamp(music, 0, 1); if (sfx !== undefined) S.vol.sfx = clamp(sfx, 0, 1);
    if (!S.on) return; S.out.gain.rampTo(S.vol.master, 0.1); S.musicVol.gain.rampTo(S.vol.music, 0.1); S.musicVolR.gain.rampTo(S.vol.music, 0.1); S.sfxVol.gain.rampTo(S.vol.sfx, 0.1); S.sfxVolR.gain.rampTo(S.vol.sfx, 0.1);
  },

  music(id, o = {}) {
    const fade = o.fade ?? 2; id = ALIAS[id] || id;
    if (!S.on) { S.pending = { id, o }; return; }
    if (S.cur && S.cur.id === id && !S.cur.dead) return;
    stopTheme(S.cur, fade); S.cur = (id && id !== 'none') ? startTheme(id, fade) : null;
    if (id && id !== 'none' && !S.cur) console.warn('audio: no theme called ' + id);
  },
  get theme() { return S.cur ? S.cur.id : 'none'; },

  intensity(k) { S.Kt = clamp(+k || 0, 0, 1); },

  sfx(name, o = {}) {
    if (!S.on) return; let ab, rate;
    if (RP[name]) { const p = clamp(+o.pitch || 1, 0.25, 4); ab = pitched(name, p); rate = 1; if (!ab) { ab = shot(name); rate = p; } }
    else { ab = shot(name); rate = (o.pitch ?? 1) * (V[name] ? rr(0.94, 1.06) : rr(0.985, 1.015)); }
    if (!ab) { if (!S.warned.has(name)) { S.warned.add(name); console.warn('audio: no sound called ' + name); } return; }
    const sp = spat(o.pos, (o.vol ?? 1) * (G[name] ?? 0.5)); if (sp.g < 0.004) return;
    hit(ab, ctx.currentTime, sp.g, S.sfxBus, rate, sp.pan, S.sfxSend);
  },

  // A loop's name may carry a suffix to tell several of one kind apart: 'fountain#patio', 'fountain#2'.
  loop(name, on, o = {}) {
    if (!S.on) { if (on) S.wantLoops.set(name, o); else S.wantLoops.delete(name); return; }
    const kind = name.split('#')[0]; let lp = S.loops.get(name);
    if (on) {
      if (!lp) { const make = LR[kind]; if (!make) { console.warn('audio: no loop called ' + kind); return; }
        const src = ctx.createBufferSource(), g = ctx.createGain(), p = ctx.createStereoPanner(); src.buffer = loopBuf(kind); src.loop = true; g.gain.value = 0; src.connect(g); g.connect(p); T.connect(p, S.sfxBus); T.connect(p, S.sfxSend);
        src.start(ctx.currentTime, rand() * src.buffer.duration); lp = { kind, src, g, p, pos: null, vol: 1, cur: 0 }; S.loops.set(name, lp); }
      lp.off = false; if (o.pos !== undefined) lp.pos = o.pos ? { x: o.pos.x, y: o.pos.y, z: o.pos.z } : null; if (o.vol !== undefined) lp.vol = o.vol;
      const sp = spat(lp.pos, lp.vol * (LG[kind] ?? 0.3)); lp.cur = sp.g; lp.g.gain.setTargetAtTime(sp.g, ctx.currentTime, 0.2); lp.p.pan.setTargetAtTime(sp.pan, ctx.currentTime, 0.12);
    } else if (lp) {
      lp.off = true; S.loops.delete(name); const t = ctx.currentTime; lp.g.gain.cancelScheduledValues(t); lp.g.gain.setTargetAtTime(0, t, 0.2);
      setTimeout(() => { try { lp.src.stop(); lp.src.disconnect(); lp.g.disconnect(); lp.p.disconnect(); } catch (e) { /* fine */ } }, 1200);
    }
  },

  listener(pos, right) { if (pos) { S.L.x = pos.x; S.L.y = pos.y; S.L.z = pos.z; } if (right) { S.R.x = right.x; S.R.y = right.y; S.R.z = right.z; } },

  voice(who) {
    if (!S.on) return; const now = ctx.currentTime; if (now - S.lastVoice < 0.045) return; S.lastVoice = now;
    const [tim, rate] = WHO[who] || WHO.folk; const key = 'voice:' + tim; if (!cache[key]) cache[key] = AB(done(VR[tim](), 0.9, 0.01));
    const base = rate || rr(0.75, 1.25), semi = Math.round(rr(-2.4, 2.4));
    hit(cache[key], now, tim === 'flute' ? 0.11 : 0.2, S.sfxBus, base * Math.pow(2, semi / 12), 0, S.sfxSend);
  },

  duck(k) { S.duck = clamp(+k || 0, 0, 1); if (!S.on) return; const g = 1 - 0.55 * S.duck; S.duckG.gain.rampTo(g, 0.25); S.duckR.gain.rampTo(g, 0.25); },

  // Stop the clock of the sound (a paused game, a hidden tab) and start it again.
  pause(on) { if (!S.on) return; try { const raw = ctx.rawContext; if (on) raw.suspend(); else raw.resume(); } catch (e) { /* fine */ } },

  // How much the place answers: 0 a dry street, 1 a cistern. Scales the reverb on game sounds.
  room(k) { if (S.on) S.sfxSend.gain.rampTo(0.06 + 0.6 * clamp(+k || 0, 0, 1), 0.5); },

  update(dt) {
    if (!S.on) return; const t = ctx.currentTime;
    for (const lp of S.loops.values()) { const sp = spat(lp.pos, lp.vol * (LG[lp.kind] ?? 0.3)); if (Math.abs(sp.g - lp.cur) > 0.002 || lp.pos) { lp.cur = sp.g; lp.g.gain.setTargetAtTime(sp.g, t, 0.18); lp.p.pan.setTargetAtTime(sp.pan, t, 0.12); } }
    pump();
  },

  themes: Object.keys(THEMES), aliases: ALIAS, sounds: Object.keys(G), loops: Object.keys(LG), voices: Object.keys(WHO),
};
