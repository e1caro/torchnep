// The ship of the Indies run that lies behind the mole of chapter 11: a nao of about 1600, 17 m long and 5.4 m wide, bow to -Z, stern to +Z, the water at y -0.65.
// Hull planked strake by strake over a real set of lines, wales, skids, cap rail, stern castle with its windows and its lantern, beakhead, three masts with their tops,
// yards with the sails furled and tied, shrouds with deadeyes and ratlines, stays. Everything is drawn here, nothing is loaded. Three levels: near, phone, far.
import { fine, half, plain, Malla, turn, tube, dice } from './fino.js';

const { PI, sin, cos, abs, min, max, pow, hypot, round } = Math, TAU = PI * 2, PLANK = 0.14;   // one plank of the wood pattern, across the grain
const lerp = (a, b, t) => a + (b - a) * t;

// ───────────── the lines of the hull: t from -1 (stem) to 1 (transom), k from 0 (under water) to 1 (rail) ─────────────
const Y0 = -1.5, WALE = 0.7, HL = 8.5;
const rail = t => 2.35 + (t < 0 ? 1.15 * t * t : 0.95 * t * t);
const beam = t => t < 0 ? 2.7 * pow(max(0, 1 - pow(-t, 2.6)), 0.62) : 2.7 * (1 - 0.3 * pow(t, 2.2));
const high = t => rail(t) + 0.55 + 0.75 * max(0, (t - 0.36) / 0.64);          // the castle over it, from t 0.36 on
function hull(t, k) {
  const y = lerp(Y0, rail(t), k), low = max(0, (WALE - y) / (WALE - Y0)), up = max(0, (y - WALE) / (rail(t) - WALE)), a = t < 0 ? 0.24 + 0.5 * pow(-t, 3) : 0.24 + 0.7 * pow(t, 2.4), e = t < 0 ? 0.12 * (1 + t) : 0.12;
  return [beam(t) * (1 - a * pow(low, 1.7)) * (1 - e * pow(up, 1.4)), y, t * HL - (t < 0 ? 0.95 * k * pow(-t, 5) : -0.35 * k * pow(t, 6))];
}
function castle(t, k) { const [x, y, z] = hull(t, 1); return [x * (1 - 0.05 * k), y + (high(t) - y) * k, z + 0.3 * k * pow(t, 6)]; }
const outward = (f, t, k) => { const a = f(max(-1, t - 0.01), k), c = f(min(1, t + 0.01), k), x = c[0] - a[0], z = c[2] - a[2], l = hypot(x, z) || 1; return [z / l, -x / l]; };   // level, away from the middle
const off = (f, t, k, o, s = 1, dy = 0) => { const p = f(t, k), n = outward(f, t, k); return [(p[0] + n[0] * o) * s, p[1] + dy, p[2] + n[1] * o]; };

/** Rings of points one after the other along the grain, joined by flat boards: each stretch from point j to j + 1 is one face. */
function boards(m, R, { flip = false, skip = null, seed = 0, wide = 0.42, v0 = 0 } = {}) {
  const n = R.length, w = R[0].length, D = [v0]; for (let i = 1; i < n; i++) { const a = R[i - 1], b = R[i], h = w >> 1; D.push(D[i - 1] + hypot(b[h][0] - a[h][0], b[h][1] - a[h][1], b[h][2] - a[h][2])); }
  for (let j = 0; j < w - 1; j++) {
    if (skip?.(j)) continue; const base = m.nv, c = (((j + seed) * 5) % 8 + 0.5) * PLANK, dv = dice(j, seed, 3) * 1.1; m.room(n * 2, (n - 1) * 6);
    for (let i = 0; i < n; i++) {
      const p = R[i][j], q = R[i][j + 1], a = R[max(0, i - 1)], b = R[min(n - 1, i + 1)], ax = (b[j][0] + b[j + 1][0] - a[j][0] - a[j + 1][0]), ay = (b[j][1] + b[j + 1][1] - a[j][1] - a[j + 1][1]), az = (b[j][2] + b[j + 1][2] - a[j][2] - a[j + 1][2]);
      let cx = q[0] - p[0], cy = q[1] - p[1], cz = q[2] - p[2]; const l = hypot(cx, cy, cz), u = min(wide * PLANK, l / 2), s = flip ? -1 : 1; if (l < 1e-6) { cx = 0; cy = 1; cz = 0; }
      const X = (cy * az - cz * ay) * s, Y = (cz * ax - cx * az) * s, Z = (cx * ay - cy * ax) * s; m.v(p[0], p[1], p[2], X, Y, Z, c - u, D[i] + dv); m.v(q[0], q[1], q[2], X, Y, Z, c + u, D[i] + dv);
    }
    for (let i = 0; i < n - 1; i++) { const a = base + i * 2; if (flip) m.q(a, a + 2, a + 3, a + 1); else m.q(a, a + 1, a + 3, a + 2); }
  }
}
/** A board or a beam a x c x e about (x, y, z), turned ry then rx, its grain along its length, its edges eased. */
function beamAt(m, a, c, e, x, y, z, { ry = 0, rx = 0, rz = 0, r = 0.008, seed = 0 } = {}) {
  const S = [a, c, e], L = a >= c && a >= e ? 0 : c >= e ? 1 : 2, A = (L + 1) % 3, B = (L + 2) % 3, q = fine() && !half() && !plain() ? min(r, S[A] / 3, S[B] / 3) : 0, ha = S[A] / 2, hb = S[B] / 2;
  const ring = q ? [[-ha + q, -hb], [ha - q, -hb], [ha, -hb + q], [ha, hb - q], [ha - q, hb], [-ha + q, hb], [-ha, hb - q], [-ha, -hb + q], [-ha + q, -hb]] : [[-ha, -hb], [ha, -hb], [ha, hb], [-ha, hb], [-ha, -hb]];
  const cy = cos(ry), sy = sin(ry), cx = cos(rx), sx = sin(rx), cz = cos(rz), sz = sin(rz), at = p => { let [X, Y, Z] = p; [X, Y] = [X * cz - Y * sz, X * sz + Y * cz]; [Y, Z] = [Y * cx - Z * sx, Y * sx + Z * cx]; [X, Z] = [X * cy + Z * sy, -X * sy + Z * cy]; return [x + X, y + Y, z + Z]; };
  const put = (l, o) => { const p = [0, 0, 0]; p[L] = l; p[A] = o[0]; p[B] = o[1]; return at(p); }; boards(m, [-1, 1].map(s => ring.map(o => put(s * S[L] / 2, o))), { seed });
  for (const s of [-1, 1]) { const b = m.nv, d = put(s, [0, 0]), g = [d[0] - x, d[1] - y, d[2] - z], n = ring.length - 1; m.room(n, n * 3); for (let i = 0; i < n; i++) { const p = put(s * S[L] / 2, ring[i]); m.v(...p, g[0] * s * s, g[1], g[2], ring[i][0], ring[i][1]); } for (let i = 1; i < n - 1; i++) if (s > 0) m.t(b, b + i, b + i + 1); else m.t(b, b + i + 1, b + i); }
}

/** b: the builder of js/props.js; M: the materials; FM: the ready shapes. */
export function nao(b, M, FM) {
  const lod = plain() ? 0 : half() ? 1 : 2, W = new Malla(4096), C = new Malla(2048), T = new Malla(4096), G = new Malla(64), pick = (a, c, e) => [a, c, e][lod], K = pick(4, 5, 9);
  const steps = (a, c, n) => Array.from({ length: n + 1 }, (_, i) => lerp(a, c, i / n)), fore = pick(5, 9, 20), aft = pick(3, 5, 12);
  const all = [...Array.from({ length: fore }, (_, i) => -cos(PI / 2 * i / fore)), ...steps(0, 1, aft)], back = steps(0.36, 1, pick(2, 4, 9));

  // ── planking
  const strakes = (f, U, n, s, k0 = 0, k1 = 1, seed = 0, o = 0) => { const g = lod === 2 ? 0.05 : 0, L = []; for (let j = 0; j < n; j++) { const a = lerp(k0, k1, j / n), c = lerp(k0, k1, (j + 1) / n), e = (c - a) * g; L.push(...(lod === 2 ? [[a, -0.014], [a + e, 0], [c - e, 0], [c, -0.014]] : [[a, 0], [c, 0]])); }
    boards(W, U.map(t => L.map(([k, d]) => off(f, t, k, d + o, s))), { flip: s < 0, skip: lod === 2 ? j => j % 4 === 3 : j => j % 2 === 1, seed, wide: lod === 2 ? 0.42 : 0.5 }); };
  for (const s of [-1, 1]) {
    strakes(hull, all, pick(8, 12, 19), s, 0, 1, s > 0 ? 2 : 5); strakes(castle, back, pick(3, 4, 7), s, 0, 1, s > 0 ? 1 : 6);
    // inside of the rail, from the deck up
    const inn = (f, U, dk) => boards(W, U.map(t => { const h = f(t, 1)[1] - f(t, 0)[1], k = 1 - dk / h; return [off(f, t, k, -0.12, s), off(f, t, (k + 1) / 2, -0.12, s), off(f, t, 1, -0.12, s)]; }), { flip: s > 0, seed: 3 }); inn(hull, all.filter(t => t > -0.97 && t < 0.4), 0.95); inn(castle, back, 0.7);
    // the cap over it, the wales and the bands of the castle: [k, out, height]
    const along = (f, U, k, out, h, inside = 0) => { const e = lod === 2 ? min(0.014, out / 3) : 0; boards(W, U.map(t => (e ? [[-inside, 0], [out - e, 0], [out, e], [out, h - e], [out - e, h], [-inside, h]] : [[-inside, 0], [out, 0], [out, h], [-inside, h]]).map(([o, y]) => off(f, t, k, o, s, y))).map(r => inside ? [...r, r[0]] : r), { flip: s < 0, seed: round(k * 20) }); };
    along(hull, all, 1, 0.06, 0.07, 0.17); along(castle, back, 1, 0.06, 0.07, 0.17); along(hull, back, 1, 0.075, 0.12, 0.02);
    for (const [k, o, h] of [[0.5, 0.085, 0.17], [0.63, 0.07, 0.14], [0.8, 0.05, 0.1]].slice(0, pick(2, 3, 3))) along(hull, all, k, o, h, 0.02); if (lod) along(castle, back, 0.5, 0.035, 0.07, 0.01);
    // skids up the side amidships, chain wales for the shrouds
    if (lod) for (let i = 0; i < 6; i++) { const t = -0.3 + i * 0.115, d = 0.055 / HL; boards(W, steps(0.52, 1, pick(2, 3, 6)).map(k => [[-d, -0.01], [-d, 0.1], [d, 0.1], [d, -0.01]].map(([e, o]) => off(hull, t + e, k, o, s))), { flip: s > 0, seed: i }); }
    // gun ports: a lid shut, its frame and its two straps
    if (lod) for (const t of [-0.4, -0.242, 0.2176, 0.385]) { const p = off(hull, t, 0.72, 0.03, s), n = outward(hull, t, 0.72), ry = Math.atan2(n[0] * s, n[1]); beamAt(W, 0.5, 0.46, 0.05, ...p, { ry, seed: 4 }); beamAt(W, 0.62, 0.06, 0.09, p[0], p[1] + 0.27, p[2], { ry, seed: 5 }); if (lod === 2) for (const q of [-0.15, 0.15]) beamAt(G, 0.045, 0.4, 0.016, p[0] + cos(ry) * q + n[0] * s * 0.03, p[1] + 0.03, p[2] - sin(ry) * q + n[1] * 0.03, { ry }); }
  }
  // stem, keel knee and beak, transom, rudder
  { const z = k => hull(-1, k)[2], y = k => lerp(Y0, rail(-1), k), Kk = steps(0, 1, pick(3, 5, 10)); boards(W, [...Kk.map(k => [z(k), y(k)]), [z(1) - 0.1, y(1) + 0.42]].map(([Z, Y]) => [[-0.12, Y, Z + 0.25], [-0.12, Y, Z - 0.2], [0.12, Y, Z - 0.2], [0.12, Y, Z + 0.25]]), { flip: true });
    const line = steps(0, 1, pick(3, 6, 12)).map(u => { const Z = lerp(z(0.45), -11.1, u); return { z: Z, top: lerp(1.55, 2.95, u ** 1.5), low: lerp(0.2, 2.62, u ** 0.7) }; }); boards(W, line.map(q => [[-0.09, q.low, q.z], [-0.09, q.top, q.z], [0.09, q.top, q.z], [0.09, q.low, q.z], [-0.09, q.low, q.z]]), { seed: 2 });
    if (lod) { turn(W, 0, 2.62, -11.15, [[0.001, 0], [0.12, 0.04], [0.17, 0.17], [0.13, 0.33], [0.05, 0.42], [0.001, 0.43]], { sides: pick(5, 8, 16) }); for (const s of [-1, 1]) for (const d of [0, 0.42]) { const a = off(hull, -0.86, 0.74, 0.02, s, d); tube(W, steps(0, 1, 8).map(u => [lerp(a[0], s * 0.09, u ** 0.8), lerp(a[1], 2.72 + d * 0.25, u) - 0.22 * sin(PI * u), lerp(a[2], -11.0, u)]), 0.05, 0.06, pick(4, 4, 8), { up: [0, 1, 0] }); } } }
  { const rows = (f, n) => steps(0, 1, n).map(k => f(1, k)), P = [...rows(hull, pick(4, 8, 14)), ...rows(castle, pick(2, 3, 5)).slice(1)], g = lod === 2 ? 0.011 : 0; for (let i = 0; i < P.length - 1; i++) { const a = P[i], c = P[i + 1], Q = [[a, g], [c, -g]].map(([p, e]) => [p[0], p[1] + e, p[2]]); boards(W, [-1, 1].map(s => [[s * Q[0][0], Q[0][1], Q[0][2]], [s * Q[1][0], Q[1][1], Q[1][2]]]), { flip: true, seed: i + 2 }); if (g) boards(W, [-1, 1].map(s => [[s * c[0], c[1] - g, c[2]], [s * c[0], c[1], c[2] - 0.012], [s * c[0], c[1] + g, c[2]]]), { flip: true, seed: i }); }
    const A = hull(1, 1), top = castle(1, 1); beamAt(W, A[0] * 2 + 0.16, 0.14, 0.12, 0, A[1] + 0.02, A[2] + 0.05, { seed: 1 }); beamAt(W, top[0] * 2 + 0.2, 0.09, 0.26, 0, top[1] + 0.035, top[2] - 0.03, { seed: 6 }); if (lod) beamAt(W, A[0] * 2 + 0.06, 0.1, 0.08, 0, A[1] - 1.02, hull(1, 0.79)[2] + 0.03, { seed: 3 });
    if (lod) for (const s of [-1, 1]) for (const [f, k0, n] of [[hull, 0.3, pick(1, 4, 9)], [castle, 0, 2]]) boards(W, steps(k0, 1, n).map(k => { const p = f(1, k); return [[-0.09, -0.02], [-0.09, 0.075], [0.03, 0.075], [0.045, 0.06], [0.045, -0.06]].map(([x, z]) => [s * (p[0] + x), p[1], p[2] + z]); }), { flip: s < 0, seed: 5 });   // the corner posts
    // two windows in it with their light, a carved panel between them
    for (const s of [-1, 1]) { const x = s * 0.86, y = A[1] - 0.5, z = hull(1, 0.88)[2]; if (lod) { for (const q of [-1, 1]) { beamAt(W, 0.09, 0.8, 0.1, x + q * 0.36, y, z + 0.05, { seed: 4 }); beamAt(W, 0.86, 0.09, 0.12, x, y + q * 0.38, z + 0.05, { seed: 7 }); } beamAt(W, 0.03, 0.7, 0.04, x, y, z + 0.05); for (const q of [-0.12, 0.12]) beamAt(W, 0.66, 0.022, 0.035, x, y + q, z + 0.05); } b.add(M.vidrio, pane(0.64, 0.68), x, y, z + 0.022); }
    if (lod) { beamAt(W, 0.5, 0.72, 0.05, 0, A[1] - 0.5, hull(1, 0.88)[2] + 0.03, { seed: 3 }); turn(W, 0, A[1] - 0.5, hull(1, 0.88)[2] + 0.02, [[0.001, 0.02], [0.2, 0.02]], { sides: 4 }); }
    boards(W, [[-1.6, 0.55], [0.4, 0.42], [1.35, 0.3], [2.1, 0.2]].map(([y, l]) => { const P = steps(0, 1, pick(1, 3, 3)).map(u => [lerp(0.06, 0.045, u), lerp(8.45, 8.87 + l, u)]); return [...P.map(([x, z]) => [-x, y, z]), ...P.reverse().map(([x, z]) => [x, y, z])]; }), { seed: 6 }); if (lod) for (const y of [-0.2, 0.75]) beamAt(G, 0.15, 0.07, 0.75, 0, y, 8.82); }

  // ── decks: the waist, the castle's roof, its wall towards the waist with a door, the hatch
  { const deck = (f, U, dn) => boards(W, U.map(t => { const p = f(t, 1), x = max(0.02, p[0] - 0.1), n = pick(2, 4, 8); return Array.from({ length: n + 1 }, (_, j) => [lerp(-x, x, j / n), p[1] - dn + 0.05 * (1 - (2 * j / n - 1) ** 2), p[2]]); }), { flip: true, wide: 9, seed: 1 }); deck(hull, all.filter(t => t > -0.97 && t < 0.4), 0.95); deck(castle, back, 0.7);
    const q = castle(0.36, 1), y0 = rail(0.36) - 1; const n = pick(2, 6, 12), x = q[0] - 0.06; for (let i = 0; i < n; i++) beamAt(W, 2 * x / n - 0.012, q[1] - y0, 0.06, -x + (i + 0.5) * 2 * x / n, (q[1] + y0) / 2, q[2] - 0.02, { seed: i }); if (lod) { beamAt(W, 2 * x + 0.1, 0.1, 0.12, 0, q[1] + 0.02, q[2] - 0.05, { seed: 3 }); beamAt(W, 0.8, 1.15, 0.05, 0.9, y0 + 0.65, q[2] - 0.07, { seed: 6 }); }
    beamAt(W, 1.5, 0.3, 1.7, 0, rail(0) - 0.8, 1.35, { seed: 2 }); if (lod) for (const s of [-1, 1]) for (let i = 0, m = pick(0, 4, 9); i < m; i++) { const t = lerp(0.4, 0.99, i / (m - 1)), p = castle(t, 1), h = 0.42; if (lod === 2) turn(W, s * (p[0] - 0.05), p[1] + 0.06, p[2], [[0.036, 0], [0.036, 0.05], [0.02, 0.07], [0.034, 0.16], [0.018, 0.3], [0.03, 0.36], [0.03, h]], { sides: 7, u: 0.1, r: 0 }); else beamAt(W, 0.05, h, 0.05, s * (p[0] - 0.05), p[1] + 0.06 + h / 2, p[2]); }
    for (const s of [-1, 1]) if (lod) boards(W, back.map(t => { const p = castle(t, 1), y = p[1] + 0.48; return [[-0.05, 0], [0.05, 0], [0.05, 0.06], [-0.05, 0.06], [-0.05, 0]].map(([o, d]) => [s * (p[0] - 0.05 + o), y + d, p[2]]); }), { flip: s < 0, seed: 7 }); if (lod) beamAt(W, castle(1, 1)[0] * 2, 0.06, 0.1, 0, castle(1, 1)[1] + 0.51, castle(1, 1)[2] - 0.03, { seed: 2 }); }

  // ── masts and yards
  const pole = (x, y, z, h, r0, r1, rx = 0) => tube(W, steps(0, 1, lod === 2 ? 6 : 1).map(u => [x, y + h * u * cos(rx), z + h * u * sin(rx)]), 1, 1, pick(6, 8, 18), { taper: u => lerp(r0, r1, u ** 1.3), up: [1, 0, 0], uk: r0 });
  const bind = (y, z, r, h) => { if (lod) turn(C, 0, y - h / 2, z, lod === 2 ? [[r - 0.01, 0], ...Array.from({ length: 5 }, (_, i) => [[r + 0.012, h * (i + 0.12) / 5], [r + 0.018, h * (i + 0.5) / 5], [r + 0.004, h * (i + 0.95) / 5]]).flat(), [r - 0.01, h]] : [[r + 0.012, 0], [r + 0.012, h]], { sides: pick(0, 8, 18), r: 0 }); };
  const cofa = (y, z, r) => { turn(W, 0, y, z, lod === 2 ? [[r * 0.3, 0], [r * 0.62, 0.06], [r * 0.98, 0.18], [r, 0.22], [r * 0.95, 0.24], [r * 0.93, 0.62], [r, 0.64], [r, 0.7], [r * 0.88, 0.7], [r * 0.88, 0.26], [0.02, 0.25]] : [[r * 0.3, 0], [r, 0.2], [r, 0.7], [r * 0.88, 0.7], [r * 0.88, 0.25], [0.02, 0.25]], { sides: pick(8, 12, 28), r: 0, u: 5 * r }); if (lod === 2) for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; beamAt(W, 0.05, 0.42, 0.03, sin(a) * r * 0.97, y + 0.43, z + cos(a) * r * 0.97, { ry: a, seed: i, r: 0.004 }); } };
  /** A yard len long across the ship with its sail rolled up on it: the roll is thick in the middle, pinched where each gasket ties it. */
  const yard = (y, z, len, r, roll, { tilt = 0, turnY = 0, seed = 1 } = {}) => {
    const at = (x, dy, dz) => { const X = x * cos(tilt) - dy * sin(tilt), Y = x * sin(tilt) + dy * cos(tilt); return [X * cos(turnY) + dz * sin(turnY), y + Y, z - X * sin(turnY) + dz * cos(turnY)]; };
    tube(W, steps(-len / 2, len / 2, pick(2, 4, 10)).map(x => at(x, 0, 0)), 1, 1, pick(5, 7, 14), { taper: u => r * lerp(1, 0.42, abs(2 * u - 1) ** 1.6), up: [0, 1, 0], uk: r });
    const S = len * 0.88, ties = round(S / 0.62), n = pick(6, ties * 2, ties * 6), m = pick(6, 9, 20), base = T.nv, P = []; const R = x => { const q = (x / S + 0.5) * ties, f = abs(q - round(q)), e = 2 * abs(x) / S; return roll * lerp(1.12, 0.6, e ** 1.5) * (lod ? 0.76 + 0.24 * min(1, f * 3.2) ** 0.7 : 0.95) * (0.96 + 0.08 * dice(Math.floor(q), seed, 1)); };
    for (let i = 0; i <= n; i++) { const x = lerp(-S / 2, S / 2, i / n), row = [], q = (x / S + 0.5) * ties, f = min(1, abs(q - round(q)) * 3), low = 0.05 * f; for (let j = 0; j <= m; j++) { const a = j / m * TAU, fold = lod === 2 ? 0.075 * f * sin(a * 7 + 2.3 * sin(x * 1.7 + seed) + x) + 0.035 * sin(a * 13 - x * 5) : 0, e = R(x) * (1 + fold); row.push(at(x, -r - R(x) * 0.82 - low + cos(a) * e * 0.92, sin(a) * e + 0.03)); } P.push(row); }
    T.room((n + 1) * (m + 1), n * m * 6); for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const a = P[max(0, i - 1)][j], c = P[min(n, i + 1)][j], d = P[i][j ? j - 1 : m - 1], e = P[i][j < m ? j + 1 : 1], A = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], B = [e[0] - d[0], e[1] - d[1], e[2] - d[2]], x = (i / n) * S / 0.17, u = 0.015 + 0.17 * abs(x - 2 * round(x / 2)); T.v(...P[i][j], B[1] * A[2] - B[2] * A[1], B[2] * A[0] - B[0] * A[2], B[0] * A[1] - B[1] * A[0], u, j / m * TAU * roll); }   // the pale stripe of the cloth of the awnings, back and forth
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const k = base + i * (m + 1) + j; T.q(k, k + 1, k + m + 2, k + m + 1); }
    if (lod) for (let i = 0; i <= ties; i++) { const x = (i / ties - 0.5) * S, e = R(x) + 0.012; tube(C, Array.from({ length: pick(0, 7, 15) }, (_, j, l = pick(0, 6, 14)) => { const a = j / l * TAU, up = max(0, cos(a)); return at(x + 0.02 * sin(a), -r - R(x) * 0.82 + cos(a) * e * 0.92 + up * (r * 2 + 0.01), sin(a) * e * (1 - 0.35 * up) + 0.03); }), 0.013, 0.013, pick(3, 3, 5), { caps: false, up: [1, 0, 0] }); }
    return s => at(s * len * 0.47, r, 0);
  };
  const line = (a, c, r = 0.012, sag = 0) => { const n = sag ? pick(3, 6, 12) : 1; tube(C, steps(0, 1, n).map(u => [lerp(a[0], c[0], u), lerp(a[1], c[1], u) - 4 * sag * u * (1 - u), lerp(a[2], c[2], u)]), r, r, pick(3, 4, 6), { caps: false, up: [0.3, 0.2, 1] }); };
  const deckAt = z => rail(z / HL) - 0.95;
  // main mast
  { const z = -0.6; pole(0, deckAt(z), z, 11.2, 0.27, 0.19); cofa(11.55, z, 0.82); pole(0, 11.2, z + 0.16, 5.0, 0.12, 0.05); for (const y of [2.6, 4.2, 5.8, 7.4, 9.0]) bind(y, z, lerp(0.265, 0.2, (y - 1.4) / 11), 0.16); const e = yard(10.6, z - 0.34, 9, 0.13, 0.3), h = yard(14.4, z - 0.02, 4.4, 0.07, 0.15, { seed: 4 }); for (const s of [-1, 1]) { line(e(s), [0, 12.4, z], 0.012); line(h(s), [0, 15.9, z + 0.16], 0.009); if (lod) line(e(s), [s * 1.6, high(0.8), 6.4], 0.011, 0.5); } }
  // foremast, mizzen with its slanting yard, bowsprit
  { const z = -5.5; pole(0, deckAt(z), z, 7.6, 0.19, 0.13); cofa(8.9, z, 0.6); pole(0, 8.6, z + 0.12, 3.0, 0.08, 0.035); for (const y of [3.2, 4.8, 6.4]) bind(y, z, lerp(0.185, 0.14, (y - 1.8) / 7.6), 0.13); const e = yard(7.95, z - 0.26, 6.2, 0.095, 0.21, { seed: 2 }); for (const s of [-1, 1]) { line(e(s), [0, 9.5, z], 0.011); if (lod) line(e(s), [s * 0.3, 7.6, -0.6], 0.01, 0.3); } }
  { const z = 5.4; pole(0, high(0.6) - 0.7, z, 6.2, 0.13, 0.06); bind(5.4, z, 0.12, 0.1); yard(6.7, z - 0.2, 6.4, 0.07, 0.13, { tilt: 0.72, turnY: PI / 2 - 0.12, seed: 3 }); line([0, 9.0, z], [0, 11.4, -0.3], 0.012); }
  { const a = [0, 2.5, -7.4], c = [0, 5.0, -13.2]; tube(W, steps(0, 1, pick(1, 1, 5)).map(u => a.map((v, i) => lerp(v, c[i], u))), 1, 1, pick(6, 8, 16), { taper: u => lerp(0.17, 0.08, u), up: [1, 0, 0], uk: 0.15 }); const q = u => a.map((v, i) => lerp(v, c[i], u)); if (lod) { line(q(0.45), [0, 2.75, -10.9], 0.02); line(q(0.47), [0, 2.75, -10.9], 0.02); } line([0, 8.8, -5.6], q(0.9), 0.02); line([0, 11.5, -5.4], q(0.98), 0.012); line([0, 11.4, -0.8], [0, rail(-0.8) + 0.05, -6.9], 0.026); }

  // ── shrouds with deadeyes and ratlines
  const shrouds = (z, top, n, gap, w) => { for (const s of [-1, 1]) {
    const F = Array.from({ length: n }, (_, i) => { const zz = z + 0.15 + i * gap, t = zz / HL; return off(hull, t, 0.93, 0.34, s); }), H = i => [s * 0.13, top, z + 0.05 + i * 0.03], up = F.map((f, i) => { const h = H(i), u = 0.62 / (h[1] - f[1]); return [lerp(f[0], h[0], u), lerp(f[1], h[1], u), lerp(f[2], h[2], u)]; });
    for (let i = 0; i < n; i++) { line(up[i], H(i), w); if (!lod) { line(F[i], up[i], w); continue; } const p = off(hull, (z + 0.15 + i * gap) / HL, 0.66, 0.08, s); tube(G, [p, F[i]], 0.012, 0.012, 4, { caps: false, up: [0, 0, 1] });
      const eye = q => { const m = new Malla(32); turn(m, 0, -0.035, 0, lod === 2 ? [[0.001, 0], [0.06, 0.004], [0.075, 0.022], [0.064, 0.035], [0.075, 0.048], [0.06, 0.066], [0.001, 0.07]] : [[0.001, 0], [0.072, 0.01], [0.072, 0.06], [0.001, 0.07]], { sides: pick(4, 6, 11), r: 0 }); const g0 = W.nv; W.room(m.nv, m.ni); for (let k = 0; k < m.nv; k++) { const x = m.P[k * 3], y = m.P[k * 3 + 1], zz = m.P[k * 3 + 2]; W.v(q[0] + y * s, q[1] - x * s, q[2] + zz, m.N[k * 3 + 1] * s, -m.N[k * 3] * s, m.N[k * 3 + 2], m.U[k * 2], m.U[k * 2 + 1]); } for (let k = 0; k < m.ni; k++) W.I[W.ni++] = m.I[k] + g0; };
      eye([F[i][0], F[i][1] + 0.13, F[i][2]]); eye(up[i]); for (const d of [-0.035, 0, 0.035]) line([F[i][0], F[i][1] + 0.13, F[i][2] + d], [up[i][0], up[i][1], up[i][2] + d], 0.007); }
    { const a = F[0], c = F[n - 1], y = a[1] - 0.02; beamAt(W, 0.34, 0.07, abs(c[2] - a[2]) + 0.5, (a[0] + c[0]) / 2 - s * 0.13, y, (a[2] + c[2]) / 2, { seed: 4, ry: Math.atan2(c[0] - a[0], c[2] - a[2]) }); }
    if (lod) for (let y = up[0][1] + 0.35; y < top - 0.7; y += pick(1, 0.8, 0.4)) { const pt = i => { const u = (y - F[i][1]) / (top - F[i][1]), h = H(i); return [lerp(F[i][0], h[0], u) + s * 0.012, y - (i % (n - 1) ? 0.012 : 0), lerp(F[i][2], h[2], u)]; }; tube(C, Array.from({ length: n }, (_, i) => pt(i)), 0.008, 0.008, pick(3, 3, 4), { caps: false, up: [0, 1, 0] }); } } };
  shrouds(-0.6, 11.5, 5, 0.5, 0.021); shrouds(-5.5, 8.85, 4, 0.36, 0.017);

  // ── the great lantern of the stern, an anchor at the cathead
  { const [, y, z] = castle(1, 1), Y = y + 1.35; tube(G, [[0, y + 0.1, z], [0, y + 0.7, z + 0.16], [0, Y - 0.35, z + 0.12]], 0.024, 0.024, pick(4, 5, 8), { up: [1, 0, 0] }); if (lod) FM.put(b, 'farolillo', 0, Y, z + 0.12, 0, 0, 0, 1.9); b.add(M.vidrio, bulb(0.15, 0.4, pick(5, 6, 8)), 0, Y, z + 0.12); b.light(0, Y, z + 0.12, 0.8, 8);
    { const q = off(hull, -0.12, 1, 0.3, -1), h = q[1] + 0.95; tube(G, [[q[0] + 0.42, q[1] - 0.2, q[2]], [q[0] + 0.42, h + 0.32, q[2]], [q[0], h + 0.42, q[2]]], 0.016, 0.016, pick(4, 4, 7), { up: [0, 0, 1] }); if (lod) FM.put(b, 'farolillo', q[0], h, q[2]); b.add(M.vidrio, bulb(0.08, 0.2, pick(4, 6, 8)), q[0], h, q[2]); b.light(q[0], h, q[2], 0.8, 7.5); }   // the lantern of the watch, over the jetty
    const a = off(hull, -0.74, 1, 0.55, -1); beamAt(W, 1.5, 0.17, 0.17, a[0] + 0.35, a[1] + 0.12, a[2], { ry: 0.55, seed: 3 }); if (lod) { const s = 0.62; FM.put(b, 'ancla', a[0] - 0.12, a[1] - 0.25 - 3.1 * s, a[2] - 0.05, 0, PI / 2 + 0.35, 0.04, s, { step: 1 }); line([a[0] - 0.12, a[1] + 0.1, a[2] - 0.05], [a[0] - 0.12, a[1] - 0.24, a[2] - 0.05], 0.02); } }
  b.add(M.madera, W.geometry()); b.add(M.cuerda, C.geometry()); b.add(M.toldo, T.geometry()); if (G.ni) b.add(M.hierro, G.geometry());
  return b.group('nao');
}
function pane(w, h) { const m = new Malla(4), k = m.v(-w / 2, -h / 2, 0, 0, 0, 1, 0, 0); m.v(w / 2, -h / 2, 0, 0, 0, 1, w, 0); m.v(w / 2, h / 2, 0, 0, 0, 1, w, h); m.v(-w / 2, h / 2, 0, 0, 0, 1, 0, h); m.room(0, 6).q(k, k + 1, k + 2, k + 3); return m.geometry(); }
function bulb(r, h, n) { const m = new Malla(64); turn(m, 0, -h / 2, 0, [[r * 0.75, 0], [r, h], [0.001, h]], { sides: n, r: 0 }); return m.geometry(); }
