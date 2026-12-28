// How people walk: motion matching. Recordings of somebody walking, starting, turning and stopping are kept as they were made; ten times a second the frame is looked for whose feet, hips and
// next steps are most like what the body is doing now and what it is asked to do next, and the recording goes on from there. Nothing is mixed, so weight, lag and asymmetry stay as they were captured.
// A port with changes of Daniel Holden's Motion-Matching (https://github.com/orangeduck/Motion-Matching, MIT: vendor/licencias/Motion-Matching-LICENSE.txt): the search with two sizes of boxes (database.h),
// inertialized transitions (spring.h), the figure that follows its capsule at a limit (controller.cpp). The method is Simon Clavet's, "Motion Matching and the Road to Next-Gen Animation", GDC 2016.
//   Base     what is searched of the recordings (assets/people/marcha.bin, written by tools/anim/capturas.py; read by js/motor.js)
//   Marcha   one walker: update(dt, s) then pose()
//   Pies     the soles: a foot that carries weight stays where it came down
// Plain numbers, no three.js: tests/marcha.test.mjs runs it in node. +Y up, +Z ahead, +X the figure's own left; metres and seconds.
import { Grabado, mul, muli, turnAdd, log, expq } from './motor.js';
const { sin, cos, sqrt, abs, min, max, atan2, hypot, PI, exp, floor, round } = Math, TAU = PI * 2, K2 = 1.3862944;   // K2 / half life: the rate of a critical spring
const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, wrap = a => { a %= TAU; return a > PI ? a - TAU : a < -PI ? a + TAU : a; }, smooth = x => { x = clamp(x); return x * x * (3 - 2 * x); }, damp = (x, y, k, dt) => y + (x - y) * exp(-k * dt);
const T8 = new Float64Array(16), TV = new Float64Array(9), NF = 27, NP = 15;   // numbers that describe a frame; the first NP are the body, the rest where it is going
const SM = 16, LR = 64, AHEAD = [0.2, 0.4, 0.6], WEIGHT = [[0, 3, 0.75], [3, 3, 0.75], [6, 3, 1], [9, 3, 1], [12, 3, 1], [15, 6, 1], [21, 6, 1.5]];

// ------------------------------------------------------------------ what is searched
export class Base extends Grabado {
  static async load(url) { const r = await fetch(url); if (!r.ok) throw new Error('marcha: ' + r.status + ' ' + url); return new Base(await r.arrayBuffer()); }
  constructor(buf) { super(buf); this.styles = this.h.styles; this.sets = new Map(); }
  /** Another file of the same kind (more styles) behind this one. */
  add(b) { (this.more ??= []).push(b); return this; }
  owner(style) { return this.styles[style] ? this : this.more?.find(b => b.styles[style]) ?? null; }
  /** One style: its own clips and the common ones, each also in the mirror unless it leans to one side. Made the first time somebody walks like that. */
  set(style) {
    const had = this.sets.get(style); if (had) return had; const st = this.styles[style], R = [], C = this.h.clips; let n = 0;
    for (const c of C) if (c.st === style || st.with?.includes(c.st)) for (const mi of st.lame || c.lame ? [0] : [0, 1]) { R.push({ n: c.n, a: c.a, b: c.b, mi, s: n, e: n + c.b - c.a, cyc: c.cyc ?? 0, v: c.v ?? 0, rest: c.rest ?? 0 }); n += c.b - c.a; }
    const F = new Float32Array(n * NF), V = new Float32Array(n), fps = this.fps, q = new Float64Array(this.J * 4), p = new Float64Array(3), sr = this.sr, W = this.root;
    for (const r of R) {
      const len = r.b - r.a, last = len - 1;
      if (r.mi) { const t = R.find(x => x.a === r.a && !x.mi); for (let i = 0; i < len; i++) { const A = (t.s + i) * NF, B = (r.s + i) * NF; V[r.s + i] = V[t.s + i]; for (let k = 0; k < NF; k++) { const m = k < 6 ? (k + 3) % 6 : k < 12 ? 6 + (k - 3) % 6 : k; F[B + k] = F[A + m] * ((k < 15 ? k % 3 === 0 : (k - 15) % 2 === 0) ? -1 : 1); } } continue; }
      const X = new Float64Array(len * 9); for (let i = 0; i < len; i++) { this.read(r.a + i, r.a + i, 0, 0, q); this.hips(r.a + i, r.a + i, 0, 0, p); this.feet(q, p, TV); X.set(TV, i * 9); }
      // the way of the root from every frame; past the end of the clip it goes on as it was going (a stride that goes round and round, from its beginning)
      const px = new Float64Array(len + 40), pz = new Float64Array(len + 40), py = new Float64Array(len + 40), back = min(6, last); let ex = 0, ez = 0, ey = 0; for (let i = 1; i <= back; i++) { const w = (r.a + last - i) * 3; ex += W[w] * sr / back; ez += W[w + 1] * sr / back; ey += W[w + 2] * sr / back; } if (r.rest) ex = ez = ey = 0;
      for (let i = 0; i < len + 39; i++) { const w = (r.a + (r.cyc ? i % last : i)) * 3, on = i < last || r.cyc, dx = on ? W[w] * sr : ex, dz = on ? W[w + 1] * sr : ez, dy = on ? W[w + 2] * sr : ey, c = cos(py[i]), s = sin(py[i]); px[i + 1] = px[i] + c * dx + s * dz; pz[i + 1] = pz[i] - s * dx + c * dz; py[i + 1] = py[i] + dy; }
      for (let i = 0; i < len; i++) {
        const o = (r.s + i) * NF, c = cos(py[i]), s = sin(py[i]), i0 = r.cyc ? i - 1 : max(0, i - 1), i1 = r.cyc ? i + 1 : min(last, i + 1), h = fps / max(1, i1 - i0); for (let k = 0; k < 6; k++) F[o + k] = X[i * 9 + 3 + k];
        const at = (j, k, d) => { let jx = 0, jz = 0; if (j < 0) { j += last; jx = -px[last]; jz = -pz[last]; } const w = j > last && r.cyc ? j - last : j, a = X[w * 9 + k], b = X[w * 9 + k + 1], e = X[w * 9 + k + 2], C2 = cos(py[j]), S2 = sin(py[j]), wx = px[j] + jx + C2 * a + S2 * e - px[i], wz = pz[j] + jz - S2 * a + C2 * e - pz[i]; TV[d] = c * wx - s * wz; TV[d + 1] = b; TV[d + 2] = s * wx + c * wz; };
        for (let b = 0; b < 3; b++) { const k = b < 2 ? 3 + b * 3 : 0; at(i1, k, 0); at(i0, k, 3); for (let e = 0; e < 3; e++) F[o + 6 + b * 3 + e] = (TV[e] - TV[3 + e]) * h; }
        for (let t = 0; t < 3; t++) { const j = i + round(AHEAD[t] * fps), wx = px[j] - px[i], wz = pz[j] - pz[i], a = py[j] - py[i]; F[o + 15 + t * 2] = c * wx - s * wz; F[o + 16 + t * 2] = s * wx + c * wz; F[o + 21 + t * 2] = sin(a); F[o + 22 + t * 2] = cos(a); }
        const j = i + 3, k = max(0, i - 3); V[r.s + i] = hypot(px[j] - px[k], pz[j] - pz[k]) * fps / (j - k); }
    }
    // each group of numbers is counted in its own spread (normalize_feature of database.h)
    const mid = new Float32Array(NF), sc = new Float32Array(NF); for (const [o, k, w] of WEIGHT) { let sd = 0; for (let j = o; j < o + k; j++) { let m = 0, v = 0; for (let i = 0; i < n; i++) m += F[i * NF + j]; m /= n; for (let i = 0; i < n; i++) v += (F[i * NF + j] - m) ** 2; mid[j] = m; sd += sqrt(v / n) / k; } for (let j = o; j < o + k; j++) sc[j] = max(sd, 1e-3) / w; }
    for (let i = 0; i < n; i++) for (let j = 0; j < NF; j++) F[i * NF + j] = (F[i * NF + j] - mid[j]) / sc[j];
    const box = z => { const m = floor((n + z - 1) / z), lo = new Float32Array(m * NF).fill(1e9), hi = new Float32Array(m * NF).fill(-1e9); for (let i = 0; i < n; i++) { const b = floor(i / z) * NF; for (let j = 0; j < NF; j++) { const v = F[i * NF + j]; if (v < lo[b + j]) lo[b + j] = v; if (v > hi[b + j]) hi[b + j] = v; } } return [lo, hi]; };
    const S = { style, n, F, V, R, mid, sc, sm: box(SM), lr: box(LR), cyc: R.filter(r => r.cyc).sort((a, b) => a.v - b.v) }; this.sets.set(style, S); return S;
  }
}

/** The frame of the set most like the query, or `best` when none is better by more than `extra` (motion_matching_search of database.h). near: frames round the present one that do not count; tail: the last ones of a clip, from which there is nowhere to go. */
export const HIT = { i: -1, c: 0, seen: 0 };
export function search(S, Q, best, extra = 0, near = 8, tail = 6) {
  const { F, R } = S, [l0, l1] = S.lr, [s0, s1] = S.sm, cur = best; let seen = 0, cost = 1e9; if (best >= 0) { cost = 0; const o = best * NF; for (let j = 0; j < NF; j++) { const d = Q[j] - F[o + j]; cost += d * d; } }
  for (let r = 0; r < R.length; r++) { let i = R[r].s; const end = R[r].e - (R[r].cyc || R[r].rest ? 1 : tail);
    while (i < end) { const next = (floor(i / LR) + 1) * LR; let c = extra; for (let j = 0, o = floor(i / LR) * NF; j < NF; j++, o++) { const q = Q[j], d = q < l0[o] ? l0[o] - q : q > l1[o] ? q - l1[o] : 0; c += d * d; if (c >= cost) break; } if (c >= cost) { i = next; continue; }
      while (i < next && i < end) { const nx = (floor(i / SM) + 1) * SM; c = extra; for (let j = 0, o = floor(i / SM) * NF; j < NF; j++, o++) { const q = Q[j], d = q < s0[o] ? s0[o] - q : q > s1[o] ? q - s1[o] : 0; c += d * d; if (c >= cost) break; } if (c >= cost) { i = nx; continue; }
        for (; i < nx && i < end; i++) { if (cur >= 0 && abs(i - cur) < near) continue; seen++; c = extra; for (let j = 0, o = i * NF; j < NF; j++, o++) { const d = Q[j] - F[o]; c += d * d; if (c >= cost) break; } if (c < cost) { best = i; cost = c; } } } } }
  HIT.i = best; HIT.c = cost; HIT.seen = seen; return best;
}

// Never more than two searches in a picture, and the player's own comes first. imagen() is called once a picture (Actors.update); where nobody calls it, a new picture begins when somebody who has already moved in this one moves again.
export const TURNO = { per: 2, now: 1, left: 2, first: null, due: 0, total: 0, most: 0, told: false };
const fresh = () => { TURNO.now++; TURNO.most = max(TURNO.most, TURNO.per - TURNO.left); TURNO.left = TURNO.per; };
export function imagen() { TURNO.told = true; fresh(); }
function mayLook(w) { const f = TURNO.first, keep = f && f !== w && f.seen === TURNO.now - 1 && TURNO.due <= 0.02 ? 1 : 0; if (TURNO.left <= keep) return false; TURNO.left--; TURNO.total++; return true; }

export const AJUSTE = { half: 0.09, every: 0.1, extra: 0.1, pull: 0.12, ratio: 0.5, far: 0.16, turnPull: 0.1, turnFar: 1.9, spin: 6.5 };   // half life of a transition, seconds between searches, how much better a jump has to be, and how the figure is held to its capsule
const A4 = new Float64Array(64 * 4), B4 = new Float64Array(64 * 4), C4 = new Float64Array(64 * 4), P1 = new Float64Array(3), P2 = new Float64Array(3);

// ------------------------------------------------------------------ one walker
export class Marcha {
  /** fit: what base.fit() gave for the skeleton. o: { style, scale (metres of the world to one of the recordings), gown (how much of a stride the clothes let through in a run), first (the player), seed } */
  constructor(base, fit, o = {}) {
    this.all = base; this.fit = fit; this.scale = o.scale ?? 1; this.gown = o.gown ?? 1; this.first = !!o.first; if (this.first) TURNO.first = this; const own = base.owner(o.style) ?? base; this.S = own.set(own.styles[o.style] ? o.style : Object.keys(own.styles)[0]); this.base = this.pb = own; const J = own.J;
    this.q = new Float64Array(J * 4); this.p = new Float64Array(3); this.cq = new Float64Array(J * 4); this.nq = new Float64Array(J * 4); this.np = new Float64Array(3); this.cp = new Float64Array(3); this.oq = new Float64Array(J * 3); this.ow = new Float64Array(J * 3); this.op = new Float64Array(3); this.ov = new Float64Array(3); this.out = new Float64Array(J * 4); this.G = new Float64Array(J * 4); this.Q = new Float32Array(NF); this.raw = new Float64Array(NP);
    Object.assign(this, { x: 0, z: 0, yaw: 0, rvx: 0, rvz: 0, rvy: 0, f: 0, r: null, i: -1, on: false, w: 0, calm: 0, t: 0, ra: 1, rate: 1, str: 1, con: 3, fresh: true, cx: 0, cz: 0, gx: 0, gz: 0, jumps: 0, seen: 0, look: false, loop: false, tread: 0, still: true, moved: true });
  }
  /** Another way of walking from now on. */
  wear(style) { if (this.S.style === style) return true; const own = this.all.owner(style); if (!own) return false; if (this.i >= 0) for (let j = 0; j < NP; j++) this.raw[j] = this.S.F[this.i * NF + j] * this.S.sc[j] + this.S.mid[j]; this.S = own.set(style); this.base = own; this.i = -1; this.look = true; return true; }
  range(i) { const R = this.S.R; let a = 0, b = R.length - 1; while (a < b) { const m = (a + b + 1) >> 1; if (R[m].s <= i) a = m; else b = m - 1; } return R[a]; }

  /** Over to frame i from what is being played, or from the pose the body stands in (this.q, this.p). What differs, and how fast, is kept and dies away (inertialize_pose_transition). */
  jump(i, still) {
    const r = this.range(i), B = this.base, J = B.J, a = r.a + i - r.s, b = a + 1 < r.b ? a + 1 : a, h = B.fps * this.rate, { oq, ow, op, ov, nq, np } = this, c = this.r;
    B.read(a, a, 0, r.mi, nq); B.hips(a, a, 0, r.mi, np); B.read(b, b, 0, r.mi, A4); B.hips(b, b, 0, r.mi, P1);
    if (still || !c) { ow.fill(0); ov.fill(0); B4.set(nq); C4.set(nq); P2.set(np); this.rvx = this.rvz = this.rvy = 0; }
    else { const O = this.pb, fa = c.a + clamp(floor(this.f), 0, c.b - c.a - 1), fb = min(fa + 1, c.b - 1); O.read(fa, fa, 0, c.mi, B4); O.read(fb, fb, 0, c.mi, C4); O.hips(fa, fa, 0, c.mi, P2); for (let e = 0; e < 3; e++) ov[e] -= P2[e] * h; O.hips(fb, fb, 0, c.mi, P2); for (let e = 0; e < 3; e++) ov[e] += P2[e] * h;
      const w = fa * 3, v = a * 3, W = O.root, g = c.mi ? -1 : 1, g2 = r.mi ? -1 : 1; this.rvx += (W[w] * g * O.sr - B.root[v] * g2 * B.sr) * h; this.rvz += (W[w + 1] * O.sr - B.root[v + 1] * B.sr) * h; this.rvy += (W[w + 2] * g * O.sr - B.root[v + 2] * g2 * B.sr) * h; }
    for (let j = 0; j < J; j++) { const k = j * 4, m = j * 3; muli(T8, 0, this.q, k, nq, k); log(oq, m, T8, 0); muli(T8, 0, C4, k, B4, k); log(T8, 4, T8, 0); muli(T8, 0, A4, k, nq, k); log(T8, 8, T8, 0); for (let e = 0; e < 3; e++) ow[m + e] = clamp(ow[m + e] + (T8[4 + e] - T8[8 + e]) * h, -14, 14); }
    for (let e = 0; e < 3; e++) { op[e] = this.p[e] - np[e]; ov[e] -= (P1[e] - np[e]) * h; } this.r = r; this.pb = B; this.i = i; this.f = i - r.s; this.jumps++; this.still = false;
  }

  /**
   * One picture. s: { x, z, yaw, vx, vz: the capsule; gx, gz: the velocity it is asked for; ax, az: how fast its velocity changes; half: how fast it gets there (PASO of core.js); gyaw: where it wants to face when it does not walk; left: metres to the end of the way;
   * every: seconds between searches; loop: far away, a captured stride that goes round will do; home: the figure must stand exactly on its capsule (sitting, kneeling); stand(): writes the pose the body has now in q and p }
   */
  update(dt, s) {
    if (!TURNO.told && this.seen === TURNO.now) fresh(); this.seen = TURNO.now; const A = AJUSTE, sc = this.scale, sp = hypot(s.vx, s.vz), gs = hypot(s.gx, s.gz), gone = hypot(s.x - this.cx, s.z - this.cz); this.moved = this.fresh || gone > 0.7 + 14 * dt; if (this.moved) { this.x = s.x; this.z = s.z; this.yaw = s.yaw; this.fresh = this.on = false; this.w = 0; this.r = null; this.i = -1; }
    // a walk on the spot (the page that shows the cast): the ground goes, not the figure
    this.tread = dt > 0 && sp > 0.3 && gone < sp * dt * 0.15 ? min(1, this.tread + dt * 6) : max(0, this.tread - dt * 6); this.cx = s.x; this.cz = s.z;
    const going = gs > 0.1 || sp > 0.16, turn = s.home ? 0 : abs(wrap((s.gyaw ?? s.yaw) - this.yaw)), start = !this.on && !s.home && (going || turn > 0.5); if (start) { s.stand(); this.on = this.look = true; this.calm = this.t = 0; this.w = 1; this.r = null; this.i = -1; this.rate = this.str = this.ra = 1; }
    if (this.on) { if (s.home) this.on = false; else if (going || turn > 0.3) this.calm = 0; else { this.calm += dt * (this.i < 0 || this.S.V[this.i] < 0.16 ? 1 : 0.2); if (this.calm > 0.14) this.on = false; } } else if (this.w > 0) { this.w = max(0, this.w - dt / 0.36); if (!this.w) { this.r = null; this.i = -1; } }
    if (this.w <= 0) { this.hold(dt, s, 0, 0, false); return; }
    const along = sp > 0.3 ? ((s.x - this.x) * s.vx + (s.z - this.z) * s.vz) / sp : 0, want = (sp + clamp(along * 2.4, -0.25 * sp, 0.25 * sp)) / sc;
    if (this.on) {
      const S = this.S, lp = !!s.loop && going && S.cyc.length > 0; if (lp !== this.loop) { this.loop = lp; this.look = true; } this.t -= dt; if (hypot(s.gx - this.gx, s.gz - this.gz) > 0.5) { this.look = true; this.gx = s.gx; this.gz = s.gz; } if (this.first) TURNO.due = this.t;
      const r = this.r, left = r ? r.cyc ? 99 : r.b - r.a - 1 - this.f : 0, over = !r || this.i < 0 || left < (r.rest ? 1.2 : 5), rest = r?.rest && left < 4 && !going && turn < 0.3;
      if (lp) { if ((this.t <= 0 || this.look || !r?.cyc) && this.pickLoop(sp / sc, start)) { this.t = 0.5; this.look = false; } }
      else if (!rest && (this.t <= 0 || this.look || over) && mayLook(this)) { this.ask(s, start); const was = this.i, hit = search(S, this.Q, over ? -1 : was, over ? 0 : A.extra); if (hit >= 0 && hit !== was) this.jump(hit, start || !r); this.t = s.every ?? A.every; this.look = false; }
    }
    const r = this.r; if (!r) { this.hold(dt, s, 0, 0, going); return; }
    // ---- the recording goes on, a little faster or slower and with longer or shorter strides, so that it keeps up with the capsule
    const B = this.pb, cs = this.i >= 0 ? this.S.V[this.i] : 0; this.ra = damp(this.ra, cs > 0.35 && want > 0.35 && this.on ? clamp(want / cs, 0.55, 1.9) : 1, 9, dt); const gk = this.gown < 1 ? 1 - (1 - this.gown) * smooth((want - 1.8) / 1.4) : 1; this.rate = clamp(sqrt(this.ra) / gk, 0.8, 1.6); this.str = this.ra / this.rate;
    const last = r.b - r.a - 1, adv = dt * B.fps * this.rate; let f = this.f + adv; if (r.cyc) { while (f >= last) f -= last; } else f = min(f, last - 1e-3); const f0 = floor(f), u = f - f0, fa = r.a + f0, fb = fa + 1, held = !r.cyc && f >= last - 2e-3; this.f = f; if (this.i >= 0) this.i = r.s + f0;
    B.read(fa, fb, u, r.mi, this.cq); B.hips(fa, fb, u, r.mi, this.cp); const c = B.con[u > 0.5 ? fb : fa]; this.con = r.mi ? (c & 1) << 1 | c >> 1 & 1 : c;
    // what was left of the pose before, dying away (inertialize_pose_update)
    const y = K2 / A.half, e = exp(-y * dt), { oq, ow, op, ov } = this, J = B.J; if (this.still) { this.q.set(this.cq); this.p.set(this.cp); }
    else { let big = 0; for (let m = 0; m < J * 3; m++) { const a = oq[m], b = ow[m] + a * y; oq[m] = e * (a + b * dt); ow[m] = e * (ow[m] - b * y * dt); big = max(big, abs(oq[m]) + abs(ow[m]) * 0.05); } for (let m = 0; m < 3; m++) { const a = op[m], b = ov[m] + a * y; op[m] = e * (a + b * dt); ov[m] = e * (ov[m] - b * y * dt); this.p[m] = this.cp[m] + op[m]; }
      for (let j = 0; j < J; j++) { expq(T8, 0, oq, j * 3); mul(this.q, j * 4, T8, 0, this.cq, j * 4); } if (big < 5e-4) { this.still = true; oq.fill(0); ow.fill(0); op.fill(0); ov.fill(0); } }
    // ---- the root goes the way it went in the recording, and is drawn to the capsule no faster than half its own speed (adjust_character_position_by_velocity, clamp_character_position)
    this.rvx *= e; this.rvz *= e; this.rvy *= e; if (this.tread > 0.9) { this.x = s.x; this.z = s.z; this.yaw = s.yaw; return; } const W = B.root, w = fa * 3, g = r.mi ? -1 : 1, go = held ? 0 : adv * B.sr, mx = (W[w] * g * go + this.rvx * dt) * this.str, mz = (W[w + 1] * go + this.rvz * dt) * this.str, my = W[w + 2] * g * go + this.rvy * dt, yy = this.yaw + my / 2, cy = cos(yy), sy = sin(yy), k = this.w * sc;
    const vx = (cy * mx + sy * mz) * k, vz = (cy * mz - sy * mx) * k; this.x += vx; this.z += vz; this.yaw += my * this.w; this.hold(dt, s, hypot(vx, vz), abs(my), going);
  }
  hold(dt, s, went, turned, going) {
    const A = AJUSTE, dx = s.x - this.x, dz = s.z - this.z, d = hypot(dx, dz), home = s.home ? 0.6 * dt : 0, ey = wrap(s.yaw - this.yaw); let a = min(d * (1 - exp(-0.693 / A.pull * dt)), max(went * A.ratio + (going ? 0.15 * dt : 0), home)); if (d - a > A.far) a = d - A.far; if (d > 1e-6 && a > 0) { this.x += dx / d * a; this.z += dz / d * a; }
    const lim = max(turned * A.ratio + (going ? A.spin * dt : 0), (this.on ? 0.5 : 0.8) * dt, s.home ? 3 * dt : 0); let t = clamp(ey * (1 - exp(-0.693 / A.turnPull * dt)), -lim, lim); if (abs(ey) - abs(t) > A.turnFar) t = ey - (ey > 0 ? A.turnFar : -A.turnFar); this.yaw = wrap(this.yaw + t);
  }

  /** The query: the body as it is, and the way it is wanted: the spring of the capsule itself, carried on (query_* and simulation_positions_update of controller.cpp). */
  ask(s, start) {
    const Q = this.Q, S = this.S, sc = this.scale; if (start) { this.base.feet(this.q, this.p, TV); for (let k = 0; k < NP; k++) this.raw[k] = k < 6 ? TV[3 + k] : 0; } if (this.i >= 0 && !start) { const o = this.i * NF; for (let j = 0; j < NP; j++) Q[j] = S.F[o + j]; } else for (let j = 0; j < NP; j++) Q[j] = (this.raw[j] - S.mid[j]) / S.sc[j];
    const y = K2 / (s.half ?? 0.13), jx = s.vx - s.gx, jz = s.vz - s.gz, kx = (s.ax ?? 0) + jx * y, kz = (s.az ?? 0) + jz * y, c = cos(this.yaw), n = sin(this.yaw), far = s.left ?? 1e9, goal = hypot(s.gx, s.gz) > 0.1 ? atan2(s.gx, s.gz) : s.gyaw ?? s.yaw, yy = K2 / (s.halfTurn ?? 0.13), dy = wrap(goal - s.yaw);
    for (let t = 0; t < 3; t++) { const h = AHEAD[t], e = exp(-y * h), e2 = exp(-yy * h), a = s.yaw + dy * (1 - e2 * (1 + yy * h)) - this.yaw; let px = e * (-kx / (y * y) + (-jx - kx * h) / y) + kx / (y * y) + jx / y + s.gx * h, pz = e * (-kz / (y * y) + (-jz - kz * h) / y) + kz / (y * y) + jz / y + s.gz * h; const l = hypot(px, pz); if (l > far) { px *= far / l; pz *= far / l; } px += s.x - this.x; pz += s.z - this.z;
      Q[15 + t * 2] = (c * px - n * pz) / sc; Q[16 + t * 2] = (n * px + c * pz) / sc; Q[21 + t * 2] = sin(a); Q[22 + t * 2] = cos(a); }
    for (let j = NP; j < NF; j++) Q[j] = (Q[j] - S.mid[j]) / S.sc[j];
  }
  /** Far away: the captured stride whose pace is nearest, entered at the step that suits the feet. */
  pickLoop(v, start) {
    const C = this.S.cyc, r = this.r, F = this.S.F; let b = C[0]; for (const c of C) if (abs(c.v - v) < abs(b.v - v) - 1e-6) b = c; if (r?.cyc && !start && (b === r || abs(b.v - v) > abs(r.v - v) * 0.7)) return true;
    let best = b.s, cost = 1e9; if (this.i >= 0) for (let i = b.s; i < b.e - 1; i++) { let c = 0; for (let j = 0; j < 12; j++) { const d = F[i * NF + j] - F[this.i * NF + j]; c += d * d; } if (c < cost) { cost = c; best = i; } } this.jump(best, start || !r); return true;
  }
  /** The present pose as turns of the bones of the skeleton it was fitted to, four numbers a joint; the pelvis is at hipX, hipY, hipZ. */
  pose() { return this.base.pose(this.q, this.fit, this.G, this.out); }
  get hipX() { return this.p[0] * this.fit.k; } get hipY() { return this.p[1] * this.fit.k + this.fit.dy; } get hipZ() { return this.p[2] * this.fit.k; }
  /** The pose of the bones, as the one to start from. get(j, o): writes the turn of bone j in o. */
  take(get, x, y, z) { const k = this.fit.k; this.base.take(get, this.fit, this.G, this.q); this.p[0] = x / k; this.p[1] = (y - this.fit.dy) / k; this.p[2] = z / k; }
}

// ------------------------------------------------------------------ the soles
/** Both feet of a figure. Give each where the recording puts it (F.x y z the ankle, F.q the turn of the sole from flat, in the space of the figure), call step, and take from it where it has to be (F.tx ty tz, and F.dy: turned by so much more about the vertical). */
export class Pies {
  /** an: height of the ankle; heel, ball: how far behind and ahead of it the sole bears */
  constructor(an, heel, ball) { this.an = an; this.heel = heel; this.ball = ball; const foot = () => ({ x: 0, y: 0, z: 0, q: new Float64Array(4), tx: 0, ty: 0, tz: 0, dy: 0, ox: 0, oz: 0, oy: 0, vx: 0, vz: 0, vy: 0, wx: 0, wz: 0, wy: 0, fy: 0, on: false, m: 0, st: -1, cool: 0, g: 0, h: undefined, hx: 0, hz: 0, up: 0, sx: 0, sz: 0, sy: 0, S: new Float64Array(6) }); this.L = foot(); this.R = foot(); this.F = [this.L, this.R]; }
  reset() { for (const F of this.F) { F.ox = F.oz = F.oy = F.vx = F.vz = F.vy = F.up = F.dy = F.g = 0; F.on = false; F.st = -1; F.h = undefined; } }
  /** x, y, z, yaw: where the figure stands; ws, hs: how it is scaled; con: which feet carry weight (1 left, 2 right); walk: it walks (else it stands, and gathers its feet with small steps when they are far from where they belong); ground(x, z, y): height of the floor or null */
  step(dt, x, y, z, yaw, ws, hs, con, walk, ground, lim = 0.17) {
    const c = cos(yaw), n = sin(yaw); let stepping = this.L.st >= 0 || this.R.st >= 0;
    for (let k = 0; k < 2; k++) {
      const F = this.F[k], O = this.F[1 - k], q = F.q, S = F.S; S.fill(0); turnAdd(S, 0, q, 0, 0, -this.an, this.heel); turnAdd(S, 3, q, 0, 0, -this.an, this.ball); const hy = F.y + S[1], by = F.y + S[4], low = min(hy, by), was = F.m; if (!F.on) F.m = hy < by - 0.002 ? 0 : 1; else if (F.m ? hy < by - 0.005 : by < hy - 0.005) F.m = 1 - F.m;
      TV[0] = TV[1] = TV[2] = 0; turnAdd(TV, 0, q, 0, 0, 0, 1); if (hypot(TV[0], TV[2]) > 0.3) F.fy = yaw + atan2(TV[0], TV[2]); const fy = F.fy; F.cool = max(0, F.cool - dt);
      const X = m => x + (c * (F.x + S[m * 3]) + n * (F.z + S[m * 3 + 2])) * ws, Z = m => z + (c * (F.z + S[m * 3 + 2]) - n * (F.x + S[m * 3])) * ws, ax = X(F.m), az = Z(F.m);   // the point it bears on, in the world, as the recording has it
      let hold = (walk ? !!(con >> k & 1) && low < 0.09 : low < 0.05) && F.st < 0;
      if (hold && !F.on) { F.on = true; F.wx = ax + F.ox; F.wz = az + F.oz; F.wy = fy + F.dy; }
      else if (hold && was !== F.m) { const a = F.dy, C = cos(a), N = sin(a), dx = ax - X(was), dz = az - Z(was); F.wx += C * dx + N * dz; F.wz += C * dz - N * dx; }   // it rolls over: the other end of the sole takes the weight where it lies
      if (hold) { const px = F.ox, pz = F.oz, py = F.dy, h = 1 / max(dt, 1e-3); F.ox = F.wx - ax; F.oz = F.wz - az; F.dy = wrap(F.wy - fy); const l = hypot(F.ox, F.oz); F.vx = clamp((F.ox - px) * h, -5, 5); F.vz = clamp((F.oz - pz) * h, -5, 5); F.vy = clamp((F.dy - py) * h, -5, 5);
        if (l > 1) { F.ox = F.oz = F.dy = F.vx = F.vz = F.vy = 0; F.wx = ax; F.wz = az; F.wy = fy; } else if ((l > lim || abs(F.dy) > (walk ? 0.6 : 0.42) || !walk && F.cool <= 0 && (l > 0.05 || abs(F.dy) > 0.24)) && (!stepping || l > lim * 1.35)) { F.st = 0; F.sx = F.ox; F.sz = F.oz; F.sy = F.dy; F.on = false; stepping = true; } }
      else if (F.st >= 0) { F.st += dt / (walk ? 0.17 : 0.3); const u = 1 - smooth(F.st); F.ox = F.sx * u; F.oz = F.sz * u; F.dy = F.sy * u; F.up = sin(PI * min(1, F.st)) * (walk ? 0.03 : 0.036); F.vx = F.vz = F.vy = 0; F.on = false; if (F.st >= 1) { F.st = -1; F.up = 0; F.cool = 0.16; O.cool = max(O.cool, 0.1); stepping = O.st >= 0; } }
      else { F.on = false; const Y = K2 / 0.075, e = exp(-Y * dt); let b = F.vx + F.ox * Y; F.ox = e * (F.ox + b * dt); F.vx = e * (F.vx - b * Y * dt); b = F.vz + F.oz * Y; F.oz = e * (F.oz + b * dt); F.vz = e * (F.vz - b * Y * dt); b = F.vy + F.dy * Y; F.dy = e * (F.dy + b * dt); F.vy = e * (F.vy - b * Y * dt); const l = hypot(F.ox, F.oz) / (lim * 1.5); if (l > 1) { F.ox /= l; F.oz /= l; } }
      if (F.st < 0) F.up = 0;
      // height: a sole that bears is on the floor that is there, one that does not never goes through it
      let g = 0; if (ground) { const gx = ax + F.ox, gz = az + F.oz; if (F.h === undefined || abs(gx - F.hx) + abs(gz - F.hz) > 0.02) { F.h = ground(gx, gz, y); F.hx = gx; F.hz = gz; } g = F.h == null ? 0 : F.h - y; if (abs(g) > 0.36) g = 0; } F.g = damp(F.g, g, F.on ? 26 : g > F.g ? 22 : 12, dt); F.oy = damp(F.oy, F.on ? -(F.m ? by : hy) : 0, F.on ? 30 : 14, dt);
      const a = F.dy, C = cos(a), N = sin(a), sx = S[F.m * 3], sz = S[F.m * 3 + 2], dx = F.ox / ws, dz = F.oz / ws; F.tx = F.x + sx + c * dx - n * dz - (C * sx + N * sz); F.tz = F.z + sz + n * dx + c * dz - (C * sz - N * sx); F.ty = F.y + F.oy + max(0, -(low + F.oy)) + (F.g + F.up) / hs;
    }
  }
}
