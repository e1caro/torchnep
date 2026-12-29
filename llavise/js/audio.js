// Llavisé: all of the game's sound. The effects and the voices are synthesised in code the first time they are needed; the music is recorded
// (assets/music, made by tools/music/make_music.py). Plain Web Audio, no library, no AudioWorklet.
//
//   audio.init()  audio.music(id, {hold, fade, now, level})  audio.silence(sec)  audio.sting(name)  audio.intensity(k)  audio.sneak(k)  audio.sfx(name, {pos, vol, pitch})  audio.loop(name, on, {pos, vol})
//   audio.listener(pos, right)  audio.voice(who)  audio.duck(level: 1 = music at full)  audio.room(k)  audio.setVolumes({master, music, sfx})  audio.update(dt)
import { MARKS } from './marks.js';
// On a phone the music does not go through the mixing desk: the phone's own player plays it, in its own time, and only its volume is moved from here. The desk works in a thread that a busy phone leaves without time, and then the music
// broke up. The noises stay on the desk, with more margin and without the two reverbs, which are most of its work. (An iPhone does not let a page move the volume: there it is as on a computer.)
const TACTIL = (() => { try { return matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window; } catch (e) { return false; } })();   // (js/core.js cannot be read from a worker)
const SUELTA = TACTIL && !/iPhone|iPad|iPod|Macintosh/.test(navigator.userAgent);

const rand = Math.random, rr = (a, b) => a + (b - a) * rand(), TAU = Math.PI * 2;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const pickOf = a => a[(rand() * a.length) | 0];

let ctx = null, SR = 44100;
const S = { on: false, building: false, player: null, pending: null, K: 0, sneak: 0, esperan: new Map(), vol: { master: 0.9, music: 0.8, sfx: 0.9 }, duck: 1,
  L: { x: 0, y: 0, z: 0 }, R: { x: 1, y: 0, z: 0 }, loops: new Map(), wantLoops: new Map(), active: 0, lastVoice: 0, warned: new Set() };
const B = {};        // raw material some recipes share
const cache = {};    // one-shot and loop buffers made the first time they are asked for

// ---------------------------------------------------------------------------------------------------------- notes
const NN = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const mid = n => typeof n === 'number' ? n : NN[n[0]] + (n[1] === '#' ? 1 : n[1] === 'b' ? -1 : 0) + 12 * (+n[n.length - 1] + 1);
const hz = n => 440 * Math.pow(2, (mid(n) - 69) / 12);

const CH = {
  Am: ['A2', 'E3', 'A3', 'C4', 'E4'], G: ['G2', 'D3', 'G3', 'B3', 'D4'], F: ['F2', 'C3', 'F3', 'A3', 'C4'], E: ['E2', 'B2', 'E3', 'G#3', 'B3', 'E4'],
  Dm: ['D3', 'A3', 'D4', 'F4'], C: ['C3', 'E3', 'G3', 'C4', 'E4'], A: ['A2', 'E3', 'A3', 'C#4', 'E4'], D: ['D3', 'A3', 'D4', 'F#4'], EM: ['E2', 'B2', 'E3', 'G#3', 'B3', 'E4'],
};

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
  const i0 = (t0 * SR) | 0, n = Math.min(o.length - i0, (dur * SR) | 0); let p = ph; const r = f1 !== f ? Math.pow(f1 / f, 1 / Math.max(1, n)) : 1; let fc = f; const rl = Math.min(n * 0.25, 0.012 * SR);   // rl: let go in the last few milliseconds, or the end of the note clicks
  for (let i = 0; i < n; i++) { const t = i / SR; o[i0 + i] += Math.sin(p) * amp * Math.min(1, t / att, (n - i) / rl) * Math.exp(-t / dec); p += TAU * fc / SR; fc *= r; }
}
// add a burst of filtered noise
function nz(o, { t0 = 0, dur, amp = 1, dec = 0.05, att = 0.001, type = 'lp', f = 1000, f1 = f, q = 0.8, type2, f2, q2 = 0.8 }) {
  const n = Math.min(o.length - ((t0 * SR) | 0), (dur * SR) | 0); if (n <= 0) return; const x = new Float32Array(n);
  for (let i = 0; i < n; i++) x[i] = rand() * 2 - 1;
  svf(x, type, f, f1, q); if (type2) svf(x, type2, f2, f2, q2);
  const i0 = (t0 * SR) | 0, rl = Math.min(n * 0.25, 0.012 * SR); for (let i = 0; i < n; i++) { const t = i / SR; o[i0 + i] += x[i] * amp * Math.min(1, t / att, (n - i) / rl) * Math.exp(-t / dec); }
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

// --------------------------------------------------------------------------------- one-shots, made on first use
// Each recipe returns a Float32Array; V says how many variants to keep, G is the base gain.
const G = { step_stone: 0.28, step_tile: 0.26, step_wood: 0.3, step_water: 0.32, step_sand: 0.24, jump: 0.2, land: 0.4, pin_set: 0.5, pin_fail: 0.45, pin_tick: 0.25, lock_open: 0.7, lock_shut: 0.6,
  door_creak: 0.4, door_slam: 0.7, gate_slam: 0.62, key_jingle: 0.35, pick_orange: 0.4, throw: 0.35, splat: 0.5, pot_smash: 0.48, barrel: 0.6, crate: 0.5, coin: 0.4, tile_get: 0.5, loseta_cae: 0.42, loseta_pone: 0.3, jadeo: 0.3, ui_move: 0.25, ui_ok: 0.3, ui_back: 0.3,
  bell: 0.6, bell_small: 0.4, chiflo: 0.2, grind: 0.17, alert: 0.55, lost: 0.4, caught: 0.6, hiss: 0.3, roar: 0.6, splash: 0.6, rush: 0.45, wind_gust: 0.4, heartbeat: 0.6, quest: 0.6, chapter: 0.7, stone_move: 0.4, spark: 0.22, lagarto: 0.5 };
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
  loseta_cae() { const o = buf(0.7); nz(o, { dur: 0.03, amp: 0.5, dec: 0.006, type: 'hp', f: 2600 }); tone(o, { f: 1900, f1: 1700, dur: 0.08, amp: 0.35, dec: 0.018 }); for (let i = 0; i < 7; i++) { const t0 = 0.2 + rr(0, 0.24), f = rr(1700, 4300), a = rr(0.35, 1); tone(o, { f, t0, dur: 0.12, amp: a * 0.5, dec: rr(0.012, 0.03) }); nz(o, { t0, dur: 0.03, amp: a * 0.6, dec: 0.006, type: 'bp', f: f * 1.3, q: 1.5 }); } nz(o, { t0: 0.2, dur: 0.14, amp: 0.6, dec: 0.03, type: 'lp', f: 900 }); return o; },
  loseta_pone() { const o = buf(0.26); nz(o, { dur: 0.05, amp: 0.7, dec: 0.012, type: 'lp', f: 1100 }); tone(o, { f: 1450, dur: 0.16, amp: 0.5, dec: 0.03 }); tone(o, { f: 3480, dur: 0.12, amp: 0.16, dec: 0.022 }); tone(o, { f: 210, f1: 150, dur: 0.08, amp: 0.5, dec: 0.02 }); return o; },
  jadeo() { const o = buf(0.8); nz(o, { dur: 0.34, amp: 0.55, dec: 0.14, att: 0.12, type: 'bp', f: 1500, f1: 2300, q: 1.1 }); nz(o, { t0: 0.4, dur: 0.38, amp: 1, dec: 0.13, att: 0.05, type: 'bp', f: 1150, f1: 640, q: 1.3 }); return o; },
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
/** The samples of one noise ('loop:' + kind for a loop): what the worker makes (js/ruidos.js). */
export function fabrica(name, sr) { SR = sr; if (name.startsWith('loop:')) return [norm(LR[name.slice(5)](), 0.9)]; const r = R[name], L = []; for (let i = 0; r && i < (V[name] || 1); i++) L.push(done(r(), 0.9, 0.02)); return L; }
let taller = null; const pedidos = new Set();
/** The worker, with everything there is to make; without one (an old browser, a file opened by hand) the noises are made here, as before. */
function obrero(all) {
  try { taller = new Worker(new URL('./ruidos.js', import.meta.url), { type: 'module' }); } catch (e) { return false; }
  taller.onmessage = ({ data: { n, list } }) => { if (list?.length && !cache[n]) cache[n] = n.startsWith('loop:') ? AB(list[0]) : list.map(AB); pedidos.delete(n); for (const [name, o] of [...S.esperan]) if ('loop:' + name.split('#')[0] === n) { S.esperan.delete(name); audio.loop(name, true, o); } };
  taller.onerror = () => { taller = null; for (const [name, o] of [...S.esperan]) { S.esperan.delete(name); audio.loop(name, true, o); } S.warm?.(); }; taller.postMessage({ sr: SR, all }); return true;
}
const pide = n => { if (!pedidos.has(n)) { pedidos.add(n); taller.postMessage({ first: n }); } };
function shot(name) {
  let list = cache[name]; if (!list && SUELTA && taller && R[name]) { pide(name); return null; }   // a phone does without a noise once rather than stop for it
  if (!list) { const r = R[name]; if (!r) return null; list = cache[name] = []; const k = V[name] || 1; for (let i = 0; i < k; i++) list.push(AB(done(r(), 0.9, 0.02))); }
  return list[(rand() * list.length) | 0];
}

// ------------------------------------------------------------------------------------- loops, made on first use
const LG = { water: 0.16, fountain: 0.2, crowd: 0.2, wind: 0.2, grind: 0.11, cicadas: 0.045, grillos: 0.03, drips: 0.4, river: 0.2 };   // tools/sonido.mjs measures them: a steady sound stays well under the music and never buzzes
const LR = {
  water() { const n = 6 * SR, xf = (0.3 * SR) | 0, a = new Float32Array(n + xf); for (let i = 0; i < a.length; i++) a[i] = rand() * 2 - 1; svf(a, 'lp', 900, 900, 0.7); const b = new Float32Array(n + xf); for (let i = 0; i < b.length; i++) b[i] = rand() * 2 - 1; svf(b, 'bp', 400, 400, 1);
    for (let i = 0; i < a.length; i++) { const t = i / SR, l = 0.5 + 0.5 * Math.sin(TAU * t / 3 + 1.3 * Math.sin(TAU * t / 6)); a[i] = (a[i] * 0.6 + b[i]) * (0.35 + 0.65 * l * l); }
    const o = seam(a, n, xf); for (let k = 0; k < 7; k++) tone(o, { f: rr(220, 420), f1: rr(120, 200), t0: rr(0.2, 5.6), dur: 0.12, amp: 0.25, dec: 0.03, att: 0.01 }); return o; },
  // a thin fall of water: a soft low bed and, on it, many small drops, each a bubble that rises in pitch. It was a band of hiss at 4 kHz, as loud as the music.
  fountain() { const n = 5 * SR, xf = (0.4 * SR) | 0, a = new Float32Array(n + xf); for (let i = 0; i < a.length; i++) a[i] = rand() * 2 - 1; svf(a, 'bp', 620, 620, 0.5); svf(a, 'lp', 1500, 1500, 0.7); const fl = smoothNoise(a.length, 7); for (let i = 0; i < a.length; i++) a[i] *= 0.4 + 0.3 * fl[i];
    const o = seam(a, n, xf); for (let k = 0; k < 260; k++) { const f = 380 * Math.pow(4.2, rand()), d = rr(0.025, 0.07); tone(o, { f, f1: f * rr(1.1, 1.5), t0: rr(0, 4.9), dur: d, amp: 0.05 + 0.3 * rand() ** 3, dec: d * 0.4, att: 0.004 }); }
    for (let k = 0; k < 60; k++) nz(o, { t0: rr(0, 4.9), dur: 0.05, amp: rr(0.04, 0.14), dec: 0.015, att: 0.004, type: 'bp', f: rr(1200, 2200), q: 0.8 }); return o; },
  crowd() { const n = 6 * SR, xf = (0.4 * SR) | 0, a = new Float32Array(n + xf); for (let v = 0; v < 6; v++) { const x = new Float32Array(n + xf); for (let i = 0; i < x.length; i++) x[i] = rand() * 2 - 1; svf(x, 'bp', rr(280, 520), rr(500, 950), 3); const am = smoothNoise(x.length, rr(3.5, 6)); for (let i = 0; i < x.length; i++) a[i] += x[i] * am[i] * am[i]; }
    svf(a, 'lp', 2400, 2400, 0.7); return seam(a, n, xf); },
  wind() { const L = 6, n = L * SR, xf = (0.4 * SR) | 0, a = new Float32Array(n + xf); for (let i = 0; i < a.length; i++) a[i] = rand() * 2 - 1;
    let s1 = 0, s2 = 0; const k = 1 / 1.5; for (let i = 0; i < a.length; i++) { const t = i / SR, fc = 400 * Math.pow(2, 0.8 * Math.sin(TAU * t / L)), g = Math.tan(Math.PI * fc / SR), a1 = 1 / (1 + g * (g + k)), a2 = g * a1, a3 = g * a2, v3 = a[i] - s2, v1 = a1 * s1 + a2 * v3, v2 = s2 + a2 * s1 + a3 * v3; s1 = 2 * v1 - s1; s2 = 2 * v2 - s2; a[i] = v1 * k * (0.6 + 0.4 * Math.sin(TAU * 2 * t / L + 1)); }
    return seam(a, n, xf); },
  // the grindstone: a dry scrape that breathes with the turning wheel (three times a second). It had a whistle at 2600 Hz and shook 31 times a second, which is a buzz.
  grind() { const n = 4 * SR, xf = (0.2 * SR) | 0, a = new Float32Array(n + xf), b = new Float32Array(n + xf); for (let i = 0; i < a.length; i++) { a[i] = rand() * 2 - 1; b[i] = rand() * 2 - 1; } svf(a, 'bp', 1900, 1900, 0.9); svf(b, 'lp', 260, 260, 0.7); const fl = smoothNoise(a.length, 9); for (let i = 0; i < a.length; i++) { const w = 0.5 + 0.5 * Math.sin(TAU * 3 * i / SR); a[i] = a[i] * (0.35 + 0.45 * w * w + 0.2 * fl[i]) + b[i] * 0.5; } return seam(a, n, xf); },
  // Cicadas far off in the trees: nine of them, each a soft rasp four to six times a second, none in step. It was one band beating 78 and 91 times a second: an electric buzz.
  cicadas() { const L = 8, n = L * SR, xf = (0.6 * SR) | 0, o = new Float32Array(n + xf); for (let k = 0; k < 9; k++) { const x = new Float32Array(n + xf), rate = rr(4, 6), ph = rand() * TAU, far = rr(0.35, 1), sw = smoothNoise(x.length, 0.6), jit = smoothNoise(x.length, 3); for (let i = 0; i < x.length; i++) x[i] = rand() * 2 - 1; const f = rr(3600, 4700); svf(x, 'bp', f, f, 2.2); for (let i = 0; i < x.length; i++) { const e = 0.5 + 0.5 * Math.sin(TAU * rate * i / SR + ph + 2.4 * jit[i]); o[i] += x[i] * far * (0.25 + 0.75 * e * e) * (0.2 + 0.8 * sw[i]); } } svf(o, 'lp', 5200, 5200, 0.6); return seam(o, n, xf); },
  // Crickets of a hot night: two near, three far, each with its own chirp of three or four notes and its silences.
  grillos() { const L = 9, o = buf(L); for (const [amp, f, gap] of [[1, 4350, 0.62], [0.7, 4720, 0.81], [0.3, 4100, 0.55], [0.26, 4510, 0.7], [0.2, 4880, 0.93]]) { let t = rand() * gap, on = rr(1.5, 4); while (t < L - 0.25) { const m = rand() < 0.5 ? 3 : 4; for (let j = 0; j < m; j++) tone(o, { f: f * rr(0.997, 1.003), t0: t + j * 0.036, dur: 0.026, amp: amp * (0.6 + 0.13 * j), dec: 0.05, att: 0.009 }); t += gap * rr(0.92, 1.12); if ((on -= gap) < 0) { t += rr(0.8, 2.6); on = rr(1.5, 4); } } } return o; },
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
  last.connect(dest); if (send) last.connect(send);
  S.active++; src.onended = () => { S.active--; try { src.disconnect(); g.disconnect(); if (last !== g) last.disconnect(); } catch (e) { /* already gone */ } };
  src.start(Math.max(t, ctx.currentTime));
}
const jit = () => rr(0, 0.005);

function AB(f32) { const b = ctx.createBuffer(1, f32.length, SR); b.getChannelData(0).set(f32); return b; }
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
function cupBuf() {   // something small and hard against a tin cup
  const o = buf(0.22), f0 = rr(1150, 1300);
  for (const [r, a, d] of [[1, 1, 0.05], [2.32, 0.7, 0.04], [3.86, 0.45, 0.03], [5.9, 0.25, 0.02]]) tone(o, { f: f0 * r, dur: 0.2, amp: a, dec: d, att: 0.0008, ph: rand() * TAU });
  tone(o, { f: 520, f1: 460, dur: 0.06, amp: 0.4, dec: 0.015 }); nz(o, { dur: 0.012, amp: 0.5, dec: 0.003, type: 'hp', f: 3500 }); return o;
}
const loopBuf = kind => cache['loop:' + kind] || (cache['loop:' + kind] = AB(norm(LR[kind](), 0.9)));

// One-shots. A sound listed in RP is made again for each pitch asked for, so that opts.pitch gives the exact note and the same length.
Object.assign(G, { organ_note: 0.45, organ_chord: 0.75, organ_wrong: 0.5, bell_toll: 0.7, staff: 0.7, wish: 0.6, wings: 0.65, edict: 0.5 });
const RP = { organ_note: r => pipe(hz('C4') * r, 0.6) };
function pitched(name, ratio) {
  const c = Math.round(1200 * Math.log2(ratio)); if (c === 0) return shot(name);
  const key = name + '@' + c; if (!cache[key]) { if ((S.npitched = (S.npitched || 0) + 1) > 96) return null; cache[key] = AB(done(RP[name](Math.pow(2, c / 1200)), 0.9, 0.02)); }
  return cache[key];
}
// Small noises of the queue at the gate (ch05b), and the wind that fills a dead pipe (ch06).
Object.assign(G, { canario: 0.16, naipes: 0.42, tos: 0.55, tapadera: 0.26, stab: 0.75, organ_wind: 0.3 }); Object.assign(V, { canario: 3, tos: 4, naipes: 2, tapadera: 2 });
Object.assign(R, {
  canario() { const o = buf(1.9); let t = 0.02; const f0 = rr(3300, 3700); for (let i = 0; i < 3; i++, t += 0.13) tone(o, { f: f0 * 1.25, f1: f0, t0: t, dur: 0.11, amp: 0.8, dec: 0.05, att: 0.012 });   // two or three calls, then the roll, falling
    const n = 14 + ((rand() * 8) | 0); for (let i = 0; i < n; i++, t += 0.052) tone(o, { f: f0 * (1.35 - 0.3 * i / n), f1: f0 * (1.12 - 0.3 * i / n), t0: t, dur: 0.05, amp: 0.5 + 0.5 * Math.sin(Math.PI * (i + 1) / (n + 1)), dec: 0.02, att: 0.008 }); return o; },
  naipes() { const o = buf(1.1), n = 26; for (let i = 0; i < n; i++) nz(o, { t0: 0.02 + 0.62 * (i / n) ** 0.85 + rr(0, 0.006), dur: 0.03, amp: rr(0.35, 0.7), dec: 0.005, type: 'bp', f: rr(2200, 3400), q: 1.4 }); nz(o, { t0: 0.8, dur: 0.12, amp: 1, dec: 0.018, type: 'bp', f: 1300, q: 1 }); tone(o, { f: 190, f1: 130, t0: 0.8, dur: 0.12, amp: 0.7, dec: 0.03 }); return o; },
  tos() { const o = buf(1.1), f = rr(105, 185), k = rand() < 0.5 ? 2 : 3; for (let i = 0; i < k; i++) { const t0 = 0.02 + i * rr(0.24, 0.3), a = 1 - i * 0.22, b = buf(0.3); for (let h = 1; h < 9; h++) tone(b, { f: f * h * 1.25, f1: f * h, dur: 0.2, amp: 0.5 / h, dec: 0.05, att: 0.012 }); nz(b, { dur: 0.28, amp: 1.2, dec: 0.055, att: 0.006, type: 'lp', f: 2600 }); svf(b, 'bp', 760, 560, 0.9); mix(o, b, t0, a); } return o; },
  tapadera() { const o = buf(1), hit = (t0, a) => { for (const [r, g] of [[1, 1], [1.51, 0.7], [2.32, 0.5], [3.18, 0.35], [4.4, 0.2]]) tone(o, { f: 610 * r, t0, dur: 0.45, amp: a * g, dec: 0.11 / Math.sqrt(r) }); nz(o, { t0, dur: 0.02, amp: a * 0.8, dec: 0.004, type: 'hp', f: 2500 }); }; let t = 0.02, g = 0.16; for (let i = 0; i < 6; i++) { hit(t, 0.9 * 0.72 ** i); t += g; g *= 0.68; } return o; },
  stab() { const o = buf(0.5); tone(o, { f: 150, f1: 70, dur: 0.3, amp: 1, dec: 0.06 }); nz(o, { dur: 0.18, amp: 0.9, dec: 0.03, type: 'lp', f: 900 }); nz(o, { dur: 0.02, amp: 0.4, dec: 0.004, type: 'bp', f: 2400 }); nz(o, { t0: 0.16, dur: 0.1, amp: 0.12, dec: 0.03, att: 0.01, type: 'bp', f: 1800, q: 1 }); return o; },   // a rubber stamp on an oak desk, and its peeling off
  organ_wind() { const o = buf(2.4), n = o.length; for (let i = 0; i < n; i++) o[i] = rand() * 2 - 1; svf(o, 'bp', 300, 620, 1.1); for (let i = 0; i < n; i++) { const u = i / n; o[i] *= Math.min(1, u / 0.35) * Math.min(1, (1 - u) / 0.4); } for (const [h, a] of [[1, 0.1], [2, 0.05]]) tone(o, { f: 98 * h, t0: 0.7, dur: 1.6, amp: a, dec: 0.6, att: 0.4 }); return o; },
});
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
Object.assign(G, { whistle: 0.18, matraca: 0.5, radio: 0.28, steel: 0.36 });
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
// Outside the wall (chapter 5b): a canary, somebody's cough, cards on a sheet, the lid of a pot, a turnstile that goes one way.
Object.assign(G, { canario: 0.3, canario_aviso: 0.34, tos: 0.32, naipes: 0.4, tapadera: 0.26, trinquete: 0.5 });
Object.assign(R, {
  canario() { const o = buf(2.6); let t = 0.02; for (const [n, f, d, g, up] of [[3, 3600, 0.09, 0.05, 1.12], [16, 4300, 0.032, 0.012, 0.9], [5, 3150, 0.085, 0.035, 1.25], [20, 4900, 0.026, 0.011, 1.06], [2, 3900, 0.17, 0.06, 0.8]]) for (let i = 0; i < n; i++) { tone(o, { f: f * (1 + 0.006 * i), f1: f * up, t0: t, dur: d, amp: 0.5 * (0.7 + 0.3 * Math.sin(i / n * Math.PI)), dec: 99, att: d * 0.3 }); t += d + g; } return fades(o, 0.004, 0.05); },
  canario_aviso() { const o = buf(0.42); for (const t of [0, 0.15]) tone(o, { f: 5200, f1: 3500, t0: 0.01 + t, dur: 0.1, amp: 0.8, dec: 99, att: 0.012 }); return fades(o, 0.002, 0.03); },
  tos() { const o = buf(0.8); for (const [t, a] of [[0.01, 1], [0.27, 0.72], [0.46, 0.4]]) { nz(o, { t0: t, dur: 0.17, amp: a, dec: 0.05, att: 0.006, type: 'bp', f: rr(620, 820), f1: 420, q: 1.3 }); nz(o, { t0: t, dur: 0.05, amp: 0.5 * a, dec: 0.012, type: 'bp', f: 1900, q: 1 }); tone(o, { f: 175, f1: 105, t0: t + 0.02, dur: 0.14, amp: 0.32 * a, dec: 0.05, att: 0.01 }); } return fades(o, 0.002, 0.06); },
  naipes() { const o = buf(0.5); for (const t of [0.01, 0.19]) { nz(o, { t0: t, dur: 0.05, amp: 0.8, dec: 0.012, type: 'bp', f: 2300, q: 1.1 }); nz(o, { t0: t + 0.004, dur: 0.09, amp: 0.6, dec: 0.03, type: 'lp', f: 420 }); } return o; },
  tapadera() { const o = buf(1.1); for (const [f, a, d] of [[1130, 0.5, 0.16], [2040, 0.34, 0.12], [3320, 0.2, 0.07]]) for (const [t, k] of [[0.01, 1], [0.13, 0.5], [0.2, 0.3], [0.25, 0.2]]) tone(o, { f: f * (1 + 0.004 * k), t0: t, dur: 0.6, amp: a * k, dec: d * k, att: 0.001 }); return fades(o, 0.001, 0.05); },
  trinquete() { const o = buf(0.34); for (const [t, a] of [[0.005, 0.6], [0.09, 1]]) { nz(o, { t0: t, dur: 0.03, amp: a, dec: 0.006, type: 'bp', f: 2600, q: 2 }); tone(o, { f: 820, t0: t, dur: 0.16, amp: 0.5 * a, dec: 0.04 }); tone(o, { f: 2210, t0: t, dur: 0.12, amp: 0.3 * a, dec: 0.025 }); tone(o, { f: 130, f1: 80, t0: t, dur: 0.1, amp: 0.7 * a, dec: 0.03 }); } return o; },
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

function impulse(c, dur, dec, dark, pre) { const n = Math.ceil(dur * SR), ir = c.createBuffer(2, n, SR), np = (pre * SR) | 0; for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); let lp = 0, lp2 = 0, e = 0; for (let i = np; i < n; i++) { const t = (i - np) / SR, k = dark[1] + (dark[0] - dark[1]) * Math.exp(-t / (dec * 0.8)); lp += ((rand() * 2 - 1) - lp) * k; lp2 += (lp - lp2) * 0.012; d[i] = (lp - lp2) * Math.exp(-t / dec) * Math.min(1, t / 0.008) * Math.min(1, (n - i) / (0.1 * SR)); e += d[i] * d[i]; } const g = 0.9 / Math.sqrt(e); for (let i = 0; i < n; i++) d[i] *= g; } return ir; }

// ================================================================================================= the music
// Recordings: original pieces of three to five minutes, played on sampled real instruments and rendered by tools/music (banda.py) into
// assets/music/. They stream through <audio> elements into the music bus, so a phone never holds a whole piece decoded in memory.
// Who plays where, scene by scene, is written in tools/music/CUES.md; how a chapter asks for it, in ENGINE.md.
//
// Three storeys:
//   the bed      a PLACE cue: a playlist (its first piece opens it, then the others, shuffled, some seconds apart). It lasts until another place is asked for.
//   a scene      any other cue: takes over, and when the beat that asked for it ends it hands back to the bed, which goes on from where it was. { hold } keeps it.
//   the layers   bowed strings and a pulse over whatever is playing, driven by who is hunting and how near.
// Calm changes wait for the piece to breathe (MARKS: the ends of its phrases); urgent ones cut in. The music steps back while people talk.
const DIR = new URL('../assets/music/', import.meta.url).href, WAIT = 14;
const PLACE = {
  menu: ['llavise', 'solea', 'nadie'], cuaderno: ['nadie', 'llavise', 'hilo'], arriba_noche: ['solea', 'nadie'], nadie: ['nadie', 'solea'], jueves: ['jueves', 'triana', 'mendigos'],
  abajo: ['abajo', 'hondo', 'mendigos'], muerte: ['hondo', 'abajo', 'acecho'], banos: ['banos', 'hondo'], claustro: ['claustro', 'abajo', 'hilo'], triana: ['triana', 'mendigos', 'hondo'],
  alameda: ['alameda', 'triana', 'abajo'], monipodio: ['monipodio', 'triana', 'abajo'], estacion: ['estacion', 'hondo', 'abajo'], caridad: ['caridad', 'hondo', 'claustro'], extramuros: ['extramuros', 'abajo'], castillo: ['juicio', 'hondo', 'acecho'], giralda: ['giralda', 'abajo'], sierpes: ['hondo', 'cuelebre', 'abajo'], arenal: ['abajo', 'triana', 'hondo'], final: ['final', 'claustro', 'piedra'], agosto: ['adios', 'triana', 'mendigos'],
};
const SCENE = {
  sigilo: ['sigilo', 'acecho'], mendigos: ['mendigos'], piedra: ['piedra'], organo: ['organo'], hilo: ['hilo'], adios: ['adios'], juicio: ['juicio'], cabeza: ['juicio'], cuelebre: ['cuelebre'], titulo: ['llavise'],
  bulla: ['jueves'], inquisicion: ['oficio'], persecucion: ['afiladores'], afiladores: ['afiladores'], sierpe_furia: ['furia'],
};
const CUES = { ...PLACE, ...SCENE }, URGENT = new Set(['inquisicion', 'afiladores', 'persecucion', 'sierpe_furia']);
const NOLAYER = new Set(['oficio', 'afiladores', 'furia', 'organo', 'jueves', 'alameda', 'final']), IN_A = new Set(['banos', 'triana', 'cuelebre']);   // pieces with drums of their own, or that must be heard alone; pieces on A, over which the strings (E and B) stay thin
const ALIAS = { sierpe: 'cuelebre' };   // the serpent under calle Sierpes turned out to be a cuélebre
const HUSH = 'data:audio/wav;base64,UklGRnQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YVAAAACAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgA==';   // a hundredth of a second of nothing
const smooth = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
const LL = () => globalThis.__llavise;

class Deck {   // one <audio> element with its own fader
  constructor(dest, over = false) { this.el = new Audio(); this.el.preload = 'auto'; this.over = over; this.v = 0; if (SUELTA) this.el.volume = 0; else this.src = ctx.createMediaElementSource(this.el); this.g = SUELTA ? null : ctx.createGain(); if (this.g) { this.g.gain.value = 0; this.src.connect(this.g); this.g.connect(dest); } this.p = 0; this.dir = 0; this.fade = 1; this.top = 1; this.id = null; this.sent = 0;
    this.el.addEventListener('error', () => { if (this.id) this.lost(); }); }
  load(id, from = 0, loop = false) { this.id = id; this.tried = false; const el = this.el; el.loop = loop; el.src = DIR + id + '.mp3'; if (from > 1) el.addEventListener('loadedmetadata', () => { try { el.currentTime = from; } catch (e) { /* from the top, then */ } }, { once: true }); this.go(); }
  go() { this.want = true; if (S.paused) return; const p = this.el.play(); if (p) p.catch(() => { /* not allowed before a gesture, or replaced meanwhile: the desk tries again */ }); }
  async lost() {   // some hosts serve few file types: ask for the bytes instead, once
    const id = this.id, w = () => { if (!S.warned.has(id)) { S.warned.add(id); console.warn('audio: no music file ' + id + '.mp3'); } }; if (this.tried) { this.bad = true; w(); return; } this.tried = true;
    try { const r = await fetch(DIR + id + '.mp3'); if (!r.ok) throw 0; const b = new Blob([await r.arrayBuffer()], { type: 'audio/mpeg' }); if (this.id !== id) return; if (this.blob) URL.revokeObjectURL(this.blob); this.el.src = this.blob = URL.createObjectURL(b); this.go(); } catch (e) { if (this.id === id) { this.bad = true; w(); } } }
  free() { this.want = false; this.dir = 0; this.p = 0; this.id = null; this.bad = false; this.el.pause(); this.el.loop = false; }
  get t() { return this.el.currentTime; }
  tick(now, dt) { if (this.dir) this.p = clamp(this.p + this.dir * dt / this.fade, 0, 1); const v = Math.sin(this.p * Math.PI / 2) * this.top;
    if (SUELTA) { const w = v * (this.over ? 1 : S.player?.mv ?? 1) * duckLevel() * S.vol.music * S.vol.master; this.v += (w - this.v) * (1 - Math.exp(-dt / 0.09)); const x = clamp(this.v, 0, 1); if (Math.abs(x - this.sent) > 0.002 || x === 0 && this.sent) { this.sent = x; this.el.volume = x; } }
    else if (Math.abs(v - this.sent) > 0.0005) { this.sent = v; this.g.gain.setTargetAtTime(v, now, 0.03); } if (this.want && !S.paused && this.el.paused && !this.el.ended && !this.bad && now - (this.again || 0) > 1) { this.again = now; this.go(); } }
}
class Player {
  constructor(dest, over) {
    this.decks = [0, 1, 2].map(() => new Deck(dest)); this.ten = ['tension1', 'tension2', 'pulse'].map(id => { const d = new Deck(over, true); d.name = id; return d; }); this.sting = new Deck(over, true); this.sting.p = 1;
    this.bed = null; this.scene = null; this.cue = null; this.cur = null; this.bag = []; this.at = 0; this.next = null; this.mem = {}; this.recent = []; this.K = 0; this.near = 0; this.thin = 0; this.talk = 1; this.quiet = 0; this.level = 1; this.key = ''; this.left = 0; this.stung = -99; this.seenAt = -99; this.last = ctx.currentTime; this.log = [];
  }
  // iOS lets an element play later only if it was asked to play during a gesture
  unlock() { for (const d of [...this.decks, ...this.ten, this.sting]) { d.el.src = HUSH; const p = d.el.play(); if (p) p.catch(() => {}); } }
  note(what) { this.log.push({ t: +ctx.currentTime.toFixed(1), beat: this.beat(), what }); if (this.log.length > 500) this.log.shift(); }
  beat() { const g = LL()?.game; return g?.chapter ? g.chapter.id + '/' + (g.chapter.beats?.[g.beatIx]?.id ?? g.beatIx) : ''; }

  // ---- what a script can ask for
  ask(id, o = {}) {
    if (!id) { this.bed = this.scene = null; this.quiet = 0; this.want(null, o); return true; }
    if (id === 'bed') { this.scene = null; this.quiet = 0; this.want(this.bed, o); return true; }
    if (id === 'silence') { this.hush(o.sec ?? 8, o); return true; }
    if (id.startsWith('st_')) { this.stab(id); return true; }
    const place = PLACE[id] && !(SCENE[id] && o.scene); if (!place && !SCENE[id]) return false; this.quiet = 0;
    if (place) { this.bed = id; this.scene = null; } else this.scene = { id, key: this.beat(), hold: !!o.hold };
    this.level = o.level ?? 1; this.want(id, o); return true;
  }
  hush(sec, o = {}) { this.note('silence ' + sec); this.scene = null; this.level = 1; this.quiet = sec ? ctx.currentTime + sec : Infinity; this.qkey = this.beat(); this.next = null; this.out(o.fade ?? 2); this.cue = null; this.at = 0; }
  stab(id) { const now = ctx.currentTime; if (now - this.stung < 1.2) return; this.stung = now; this.note('sting ' + id); const d = this.sting; d.free(); d.p = 1; d.top = 1; d.load(id); }

  // ---- moving from one cue to another
  want(id, o = {}) {
    const was = this.cue, on = this.cur && this.cur.dir > 0; if (id === was) { if (on || !id) { this.next = null; return; } }
    this.note(id ?? 'none'); this.cue = id; this.bag = []; this.next = null; if (!id) { this.out(o.fade ?? 2.5); this.at = 0; return; }
    if (on && CUES[id].includes(this.cur.id) && (PLACE[id] || CUES[id][0] === this.cur.id)) { this.cur.cue = id; return; }     // the new place would play this too: let it
    const urgent = URGENT.has(id), wild = URGENT.has(was); if (!on || urgent || wild || o.now || o.fade !== undefined) { this.start(this.pick(true), o.fade ?? (urgent ? 0.6 : wild ? 3 : on ? 3 : 1.2)); return; }
    const t = this.cur.t, m = (MARKS[this.cur.id] ?? []).find(x => x > t + 0.4), max = PLACE[id] ? WAIT : 5; this.next = { at: ctx.currentTime + Math.min(max, m ? m - t : max), fade: PLACE[id] ? 4.5 : 3 };
  }
  pick(first) {   // the first piece of the list opens it, or the one that was interrupted; then the rest, shuffled
    const L = CUES[this.cue]; if (first) { this.bag = L.slice(1).sort(() => rand() - 0.5); const m = L.find(x => this.mem[x] && ctx.currentTime - this.mem[x].at < 600); if (m) { this.bag = this.bag.filter(x => x !== m); return m; } return L[0]; }
    if (!this.bag.length) { this.bag = [...L].sort(() => rand() - 0.5); if (this.bag[0] === this.recent.at(-1) && L.length > 1) this.bag.push(this.bag.shift()); } return this.bag.shift();
  }
  out(fade) {   // what stops is remembered at the last breath it took, and goes on from there
    const d = this.cur; if (!d) return; if (!d.el.ended && d.t > 8 && !URGENT.has(d.cue)) { const m = (MARKS[d.id] ?? []).filter(x => x < d.t + 1).at(-1) ?? d.t - 2; if (d.el.duration - m > 25) this.mem[d.id] = { t: Math.max(0, m), at: ctx.currentTime }; }
    d.dir = -1; d.fade = Math.max(0.05, fade); this.cur = null;
  }
  start(id, fade) {
    this.out(fade); const d = this.decks.find(x => x.dir === 0) ?? this.decks.reduce((a, b) => b.p < a.p ? b : a), m = this.mem[id]; delete this.mem[id]; d.free(); d.cue = this.cue; d.top = this.level; d.load(id, m && ctx.currentTime - m.at < 600 ? m.t : 0); d.dir = 1; d.fade = Math.max(0.05, fade); this.cur = d; this.at = 0; this.next = null; this.recent.push(id); if (this.recent.length > 4) this.recent.shift(); this.note('> ' + id + (m ? ' from ' + m.t.toFixed(0) : ''));
  }

  // ---- the state of the game: which beat, who hunts, who talks
  watch(now, dt) {
    const L = LL(), key = this.beat(); if (!L) return;
    if (key !== this.key) { this.key = key; this.left = now; }
    if (this.left && now - this.left > 0.9) { this.left = 0; if (this.scene && !this.scene.hold && this.scene.key !== key && key) { this.scene = null; this.level = 1; this.want(this.bed); } if (this.quiet === Infinity && this.qkey !== key) this.quiet = now; }
    if (this.quiet && now > this.quiet) { this.quiet = 0; if (!this.cue) this.want(this.scene?.id ?? this.bed, { fade: 4 }); }
    let near = 0; const p = L.player?.pos, foes = p ? L.actors?.enemies ?? [] : []; for (const e of foes) if (!e.passive) near = Math.max(near, 1 - e.pos.distanceTo(p) / 16); this.near += (clamp(near, 0, 1) - this.near) * Math.min(1, dt * 1.5);
    const line = L.ui?._line, talk = !!(line && !line.auto) || !!L.ui?._choice; this.talk += ((talk ? 0.6 : 1) - this.talk) * (1 - Math.exp(-dt * (talk ? 3.5 : 1.1)));
    if (S.K > 0.95 && now - this.seenAt > 14) { this.seenAt = now; if (!URGENT.has(this.cue)) this.stab('st_seen'); } else if (S.K > 0.95) this.seenAt = now;
  }
  tick() {
    const now = ctx.currentTime, dt = clamp(now - this.last, 0, 0.3); this.last = now; if (!dt) return; this.watch(now, dt); const c = this.cur;
    for (const d of this.decks) { d.tick(now, dt); if (d.dir < 0 && d.p <= 0) { d.gone = (d.gone || 0) + dt; if (d.gone > 0.25) { d.gone = 0; d.free(); } } }
    if (c && (c.el.ended || c.bad)) { const bad = c.bad; c.free(); this.cur = null; this.at = now + (bad ? 3 : this.next ? 1.5 : URGENT.has(this.cue) ? 0.1 : rr(6, 10)); this.first = !!this.next; this.next = null; }
    else if (c && this.next && now > this.next.at) this.start(this.pick(true), this.next.fade);
    else if (!this.cur && this.cue && this.at && now >= this.at) { this.start(this.pick(this.first), 0.3); this.first = false; }
    this.sting.tick(now, dt); if (this.sting.id && (this.sting.el.ended || this.sting.bad)) this.sting.free();
    // stealth and pursuit. Rises faster than it falls. The strings follow suspicion and nearness, the pulse only a chase
    const kt = Math.max(S.K < 0.02 ? 0 : S.K, 0.34 * this.near); this.K += (kt - this.K) * (1 - Math.exp(-dt * (kt > this.K ? 1.8 : 0.35))); this.thin += (S.sneak - this.thin) * (1 - Math.exp(-dt * 0.8));
    const id = this.cur?.id, k = this.K * (NOLAYER.has(id) ? 0 : 1), a = IN_A.has(id) ? 0.55 : 1; [smooth(k / 0.6) * a, smooth((k - 0.3) / 0.5) * 0.8 * a, smooth((k - 0.6) / 0.35) * (0.7 + 0.3 * this.near)].forEach((v, i) => { const d = this.ten[i];
      if (v > 0.01 && !d.id) d.load(d.name, 0, true); d.p = 1; d.top = v; d.tick(now, dt); if (d.id && v <= 0.004) { d.gone = (d.gone || 0) + dt; if (d.gone > 2) { d.gone = 0; d.free(); d.sent = 0; } } else d.gone = 0; });
    const st = this.sting.id ? 0.7 : 1; this.st = (this.st ?? 1) + (st - (this.st ?? 1)) * Math.min(1, dt * 3);
    const mv = (1 - 0.35 * this.thin) * (this.cue === 'organo' ? 0.4 + 0.6 * this.talk : this.talk) * this.st; if (Math.abs(mv - (this.mv ?? 1)) > 0.002) { this.mv = mv; S.thinG.gain.setTargetAtTime(mv, now, 0.08); }
  }
  pause(on) { for (const d of [...this.decks, ...this.ten, this.sting]) { if (on) d.el.pause(); else if (d.want && !d.el.ended) d.go(); } }
}

// ----------------------------------------------------------------------------------------------- the mixing desk
const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
const to = (n, v, tc) => n.gain.setTargetAtTime(v, ctx.currentTime, tc);
const duckLevel = () => 0.35 + 0.65 * S.duck;
let lastPump = 0;
function pump() { if (!S.on || S.paused) return; const n = performance.now(); if (n - lastPump < 40) return; lastPump = n; S.player.tick(); }
// music -> thinning (stealth) -> ducking -> volume \
// sounds -> volume -------------------------------> master -> limiter -> soft clip -> out.   The sounds have two reverbs, a room and a nave.
function desk(c, dest, vol) {
  const g = v => { const n = c.createGain(); n.gain.value = v; return n; }, chain = (...a) => { for (let i = 0; i + 1 < a.length; i++) a[i].connect(a[i + 1]); };
  const out = g(vol.master), lim = c.createDynamicsCompressor(), clip = c.createWaveShaper(); lim.threshold.value = -7; lim.knee.value = 3; lim.ratio.value = 18; lim.attack.value = 0.003; lim.release.value = 0.16;
  const cv = new Float32Array(2049); for (let i = 0; i < 2049; i++) { const x = i / 1024 - 1, a = Math.abs(x); cv[i] = a < 0.6 ? x : Math.sign(x) * (0.6 + 0.28 * Math.tanh((a - 0.6) / 0.28)); } clip.curve = cv; chain(out, lim, clip, dest);
  const thinG = g(1), duckG = g(1), musicVol = g(vol.music); chain(thinG, duckG, musicVol, out);
  const sfxBus = g(0.85), sfxVol = g(vol.sfx), sfxSend = g(1), sfxVolR = g(vol.sfx), sfxA = g(0.2), sfxB = g(0.08); chain(sfxBus, sfxVol, out); chain(sfxSend, sfxVolR);
  if (SUELTA) return { out, lim, clip, thinG, duckG, musicVol, sfxBus, sfxVol, sfxSend, sfxVolR, sfxA, sfxB };
  const conv = (d, e, dark, pre) => { const n = c.createConvolver(); n.normalize = false; n.buffer = impulse(c, d, e, dark, pre); return n; }, rA = conv(1.5, 0.28, [0.6, 0.12], 0.008), rB = conv(3.6, 0.78, [0.5, 0.05], 0.022); rA.connect(out); rB.connect(out);
  chain(sfxVolR, sfxA, rA); chain(sfxVolR, sfxB, rB);
  return { out, lim, clip, thinG, duckG, musicVol, sfxBus, sfxVol, sfxSend, sfxVolR, sfxA, sfxB };
}

// ----------------------------------------------------------------------------------------------------- public API
export const audio = {
  ready: false,
  available: !!AC,
  _nodes: null,

  /** May this page sound before anybody has touched it? */
  async allowed() { if (!AC) return false; const c = new AC(); try { for (let i = 0; i < 12 && c.state !== 'running'; i++) await new Promise(r => setTimeout(r, 50)); return c.state === 'running'; } finally { c.close(); } },

  async init() {
    if (S.on || S.building) return; if (!AC) { console.warn('audio: this browser has no Web Audio, the game is silent'); return; }
    S.building = true;
    try {
      ctx = new AC({ latencyHint: SUELTA ? 0.1 : 'interactive' }); SR = ctx.sampleRate; const t0 = performance.now(), D = desk(ctx, ctx.destination, S.vol); Object.assign(S, D);
      S.duckG.gain.value = duckLevel(); S.player = new Player(S.thinG, S.duckG); S.player.unlock(); audio._nodes = { out: S.out, fin: S.clip, music: S.musicVol, ctx, player: S.player };   // unlock before the first await: the gesture is still ours
      await Promise.race([ctx.resume(), new Promise(r => setTimeout(r, 1500))]);
      { const o = buf(1.3); tone(o, { f: 78, f1: 44, dur: 1.2, amp: 1, dec: 0.38 }); nz(o, { dur: 0.7, amp: 0.4, dec: 0.22, type: 'lp', f: 240 }); B.bomboRaw = done(o, 0.9, 0.1); }
      S.on = true; audio.ready = true; S.timer = setInterval(pump, 60);
      document.addEventListener('visibilitychange', () => { if (document.hidden) audio.pause(true); });   // the game itself decides when to go on
      const resume = () => { try { if (ctx.state !== 'running' && !S.paused) ctx.resume(); } catch (e) { /* fine */ } };
      addEventListener('pointerdown', resume, true); addEventListener('keydown', resume, true);
      console.log(`audio: built in ${Math.round(performance.now() - t0)} ms at ${SR} Hz`);
      if (S.pending) { const p = S.pending; if (S.wantBed) S.player.bed = S.wantBed; S.pending = null; audio.music(p.id, p.o); }
      for (const [name, o] of S.wantLoops) audio.loop(name, true, o); S.wantLoops.clear();
      // make every one-shot in the background, a little at a time, so that the first use of a sound never costs a frame
      const todo = ['bell', 'bell_toll', 'hiss', ...Object.keys(R)]; const warm = () => { const boot = document.getElementById('boot'); if (boot && !boot.classList.contains('gone')) { setTimeout(warm, 500); return; } const n = todo.shift(); if (!n) return; try { shot(n); } catch (e) { console.warn('audio: ' + n, e); } setTimeout(warm, 40); }; S.warm = () => setTimeout(warm, 600); if (!obrero(todo)) S.warm();
    } catch (e) { console.warn('audio: could not start, the game is silent', e); }
    S.building = false;
  },

  setVolumes({ master, music, sfx } = {}) {
    if (master !== undefined) S.vol.master = clamp(master, 0, 1); if (music !== undefined) S.vol.music = clamp(music, 0, 1); if (sfx !== undefined) S.vol.sfx = clamp(sfx, 0, 1);
    if (!S.on) return; to(S.out, S.vol.master, 0.05); to(S.musicVol, S.vol.music, 0.05); to(S.sfxVol, S.vol.sfx, 0.05); to(S.sfxVolR, S.vol.sfx, 0.05);
  },

  // Ask for a cue. A place (PLACE) becomes the bed; a scene (SCENE) lasts as long as the beat, or { hold: true } until another is asked for. { fade: seconds } or
  // { now: true }: do not wait for the end of the phrase. { level: 0..1.2 }. Also: 'bed' (hand back now), 'silence' ({ sec }, 0 = the whole beat), 'st_...' (a stinger), 'none'.
  music(id, o = {}) {
    id = ALIAS[id] || id; if (!id || id === 'none') id = null;
    if (!S.on) { if (!id || !/^(st_|silence)/.test(id)) { if (PLACE[id]) S.wantBed = id; S.pending = { id, o: { now: true, ...o } }; } return; }
    if (!S.player.ask(id, o ?? {})) console.warn('audio: no cue called ' + id);
  },
  silence(sec = 8, o = {}) { audio.music('silence', { ...o, sec }); },
  sting(name) { if (S.on) S.player.stab(name.startsWith('st_') ? name : 'st_' + name); },
  get cueLog() { return S.player?.log ?? []; },
  get theme() { return S.player?.cue ?? 'none'; },
  get piece() { const d = S.player?.cur; return d ? { id: d.id, t: d.el.currentTime, dur: d.el.duration, level: d.p } : null; },

  // 0 calm, 1 they have seen you: brings the bowed strings in under whatever is playing, and lets them go.
  intensity(k) { S.K = clamp(+k || 0, 0, 1); },
  // 1 on tiptoe: the music steps back a little.
  sneak(k) { S.sneak = clamp(+k || 0, 0, 1); },

  sfx(name, o = {}) {
    if (!S.on) return; let ab, rate;
    if (RP[name]) { const p = clamp(+o.pitch || 1, 0.25, 4); ab = pitched(name, p); rate = 1; if (!ab) { ab = shot(name); rate = p; } }
    else { ab = shot(name); rate = (o.pitch ?? 1) * (V[name] ? rr(0.94, 1.06) : rr(0.985, 1.015)); }
    if (!ab && taller && R[name]) return;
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
        if (SUELTA && taller && !cache['loop:' + kind]) { S.esperan.set(name, o); pide('loop:' + kind); return; }
        const src = ctx.createBufferSource(), g = ctx.createGain(), p = ctx.createStereoPanner(); src.buffer = loopBuf(kind); src.loop = true; g.gain.value = 0; src.connect(g); g.connect(p); p.connect(S.sfxBus); p.connect(S.sfxSend);
        src.start(ctx.currentTime, rand() * src.buffer.duration); lp = { kind, src, g, p, pos: null, vol: 1, cur: 0 }; S.loops.set(name, lp); }
      lp.off = false; if (o.pos !== undefined) lp.pos = o.pos ? { x: o.pos.x, y: o.pos.y, z: o.pos.z } : null; if (o.vol !== undefined) lp.vol = o.vol;
      const sp = spat(lp.pos, lp.vol * (LG[kind] ?? 0.3)); lp.cur = sp.g; lp.g.gain.setTargetAtTime(sp.g, ctx.currentTime, 0.2); lp.p.pan.setTargetAtTime(sp.pan, ctx.currentTime, 0.12);
    } else if (!lp) S.esperan.delete(name);
    else {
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

  // The level of the music while something else has the floor: duck(0.5) lowers it, duck(1) brings it back.
  duck(k) { S.duck = clamp(k === undefined ? 1 : +k || 0, 0, 1); if (!S.on) return; to(S.duckG, duckLevel(), 0.12); },

  // Stop the clock of the sound (a paused game, a hidden tab) and start it again.
  pause(on) { if (!S.on) return; S.paused = !!on; S.player.pause(S.paused); try { if (on) ctx.suspend(); else ctx.resume(); } catch (e) { /* fine */ } },

  // How much the place answers: 0 a dry street, 1 a cistern. Scales the reverb on game sounds: a room first, then a nave.
  room(k) { if (!S.on) return; k = clamp(+k || 0, 0, 1); to(S.sfxA, 0.1 + 0.3 * k, 0.3); to(S.sfxB, 0.55 * k * k, 0.3); },

  update(dt) {
    if (!S.on) return; const t = ctx.currentTime;
    for (const lp of S.loops.values()) { const sp = spat(lp.pos, lp.vol * (LG[lp.kind] ?? 0.3)); if (Math.abs(sp.g - lp.cur) > 0.002 || lp.pos) { lp.cur = sp.g; lp.g.gain.setTargetAtTime(sp.g, t, 0.18); lp.p.pan.setTargetAtTime(sp.pan, t, 0.12); } }
    pump();
  },

  themes: Object.keys(CUES), aliases: ALIAS, sounds: Object.keys(G), loops: Object.keys(LG), voices: Object.keys(WHO),
};
