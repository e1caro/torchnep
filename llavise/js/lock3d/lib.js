// The workshop for the lock pictures: a small photographic stage (lens, lamp, reflections, develop pass), procedural metal, wood and cloth,
// and the few ways of making a part (turned, milled, coiled, bent). Every family of lock in this folder is built with it.
// Units: the picture is 640 x 300 "pixels" as in js/lock.js; stage.px(x, y) says where in the world one of those falls.
import * as THREE from 'three';
import { Q, clamp, damp, lerp, rng } from '../core.js';

export { THREE, clamp, damp, lerp, rng };
export const W = 640, H = 300, X0 = 190, XW = 420, colX = (i, n) => X0 + (i + 0.5) * XW / n;
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const low = () => Q.level === 'low';

// ───────────────────────────── textures ─────────────────────────────
/** Tileable value noise, px by py cells, several octaves, stretched to 0..1. */
function noise(N, px, py, oct, seed, gain = 0.5) {
  const out = new Float32Array(N * N), r = rng(seed); let amp = 1;
  for (let o = 0; o < oct && px <= N && py <= N; o++, px *= 2, py *= 2, amp *= gain) {
    const L = new Float32Array(px * py); for (let i = 0; i < L.length; i++) L[i] = r() * amp;
    for (let y = 0, k = 0; y < N; y++) { const v = y * py / N, j = Math.floor(v), f = v - j, t = f * f * (3 - 2 * f), a = j * px, b = (j + 1) % py * px;
      for (let x = 0; x < N; x++, k++) { const u = x * px / N, i = Math.floor(u), g = u - i, s = g * g * (3 - 2 * g), i1 = (i + 1) % px, p = L[a + i] + (L[a + i1] - L[a + i]) * s, q = L[b + i] + (L[b + i1] - L[b + i]) * s; out[k] += p + (q - p) * t; } }
  }
  let lo = 1e9, hi = -1e9; for (const v of out) { if (v < lo) lo = v; if (v > hi) hi = v; } for (let i = 0; i < out.length; i++) out[i] = (out[i] - lo) / (hi - lo); return out;
}
const ss = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
/** Straight scratches of random length and slope, wrapped; dir 0 is along u. */
function scratches(N, f, n, seed, depth, spread = 3.14, len = 0.3) {
  const r = rng(seed); for (let k = 0; k < n; k++) { let x = r() * N, y = r() * N; const a = (r() - 0.5) * spread, L = N * len * (0.2 + r()), cx = Math.cos(a), cy = Math.sin(a), d = depth * (0.3 + r()); for (let q = 0; q < L; q++) { const i = (((y | 0) % N + N) % N) * N + (((x | 0) % N + N) % N); f[i] += d * Math.sin(Math.PI * q / L); x += cx; y += cy; } }
}
// Each painter gives: h height (0..1 units, slopes come from it), r roughness, and for anything not plain metal c colour (sRGB 0..1 triples); s: strength of the normal map
const PAINT = {
  brushed(N) { const a = noise(N, 6, N / 2, 2, 11, 0.8), b = noise(N, 5, 4, 4, 12), c = noise(N, 3, 3, 3, 13), h = new Float32Array(N * N), r = new Float32Array(N * N); for (let i = 0; i < h.length; i++) h[i] = a[i] * 0.3; scratches(N, h, N / 3, 14, -0.35, 0.16, 0.3); scratches(N, h, N / 20, 15, -0.7, 3.1, 0.12); for (let i = 0; i < h.length; i++) r[i] = 0.62 + 0.12 * (a[i] - 0.5) + 0.42 * (b[i] - 0.5) + 0.3 * ss(0.6, 0.8, c[i]); return { h, r, s: 1.1 }; },
  turned(N) { const a = noise(N, 1, N / 4, 2, 21, 0.8), b = noise(N, 4, 6, 4, 22), h = new Float32Array(N * N), r = new Float32Array(N * N); for (let i = 0; i < h.length; i++) h[i] = a[i] * 0.35; scratches(N, h, N / 12, 23, -0.5, 3.1, 0.08); for (let i = 0; i < h.length; i++) r[i] = 0.5 + 0.3 * (a[i] - 0.5) + 0.5 * (b[i] - 0.5); return { h, r, s: 0.8 }; },
  iron(N) { // hammered and filed, black in the hollows, red where the damp sat
    const a = noise(N, 6, 6, 5, 31, 0.55), b = noise(N, 3, 3, 5, 32, 0.6), p = noise(N, N / 8, N / 8, 2, 33), f = noise(N, 4, N / 4, 2, 34, 0.7), h = new Float32Array(N * N), r = new Float32Array(N * N), m = new Float32Array(N * N), c = new Float32Array(N * N * 3);
    for (let i = 0; i < h.length; i++) { const rust = ss(0.55, 0.78, b[i] * 0.75 + p[i] * 0.25), pit = ss(0.66, 0.9, p[i]); h[i] = a[i] * 1.6 - pit * 0.9 + f[i] * 0.35 * (1 - rust) + rust * p[i] * 0.8; r[i] = lerp(0.5 + 0.3 * (a[i] - 0.5) + 0.15 * f[i], 0.95, rust); m[i] = 1 - 0.85 * rust; const k = 0.75 + 0.35 * a[i] - 0.25 * pit, q = 0.6 + 0.7 * p[i]; c[i * 3] = lerp(0.60 * k, 0.40 * q, rust); c[i * 3 + 1] = lerp(0.59 * k, 0.20 * q, rust); c[i * 3 + 2] = lerp(0.60 * k, 0.10 * q, rust); }
    scratches(N, h, N / 8, 35, -0.8, 0.9, 0.2); return { h, r, m, c, s: 1.6 }; },
  wood(N) { const g = noise(N, 2, 24, 4, 41, 0.6), w = noise(N, 1, 6, 3, 42), p = noise(N, 6, N / 2, 1, 43), k = noise(N, 4, 4, 4, 44), h = new Float32Array(N * N), r = new Float32Array(N * N), c = new Float32Array(N * N * 3);
    for (let i = 0; i < h.length; i++) { const ring = 0.5 + 0.5 * Math.sin((w[i] * 5 + g[i] * 1.3) * 6.28), pore = ss(0.72, 0.95, p[i]) * (0.4 + 0.6 * g[i]), t = 0.55 * ring + 0.45 * g[i]; h[i] = -pore * 0.9 + ring * 0.15; r[i] = 0.5 + 0.25 * pore + 0.3 * (k[i] - 0.5) + 0.1 * ring; const d = (0.62 + 0.5 * t) * (1 - 0.45 * pore) * (0.85 + 0.3 * k[i]); c[i * 3] = 0.46 * d; c[i * 3 + 1] = 0.29 * d; c[i * 3 + 2] = 0.17 * d; } return { h, r, c, s: 1.2 }; },
  felt(N) { const a = noise(N, N / 4, N / 4, 2, 51, 0.8), b = noise(N, 4, 4, 5, 52), h = new Float32Array(N * N), r = new Float32Array(N * N), c = new Float32Array(N * N * 3); for (let i = 0; i < h.length; i++) h[i] = a[i] * 0.8; scratches(N, h, N * 2, 53, 0.5, 6.28, 0.05); for (let i = 0; i < h.length; i++) { r[i] = 1; const k = 0.62 + 0.4 * h[i] + 0.3 * (b[i] - 0.5); c[i * 3] = c[i * 3 + 1] = c[i * 3 + 2] = k; } return { h, r, c, s: 1.3 }; },
  leather(N) { const h = new Float32Array(N * N).fill(1), r = new Float32Array(N * N), c = new Float32Array(N * N * 3), q = rng(61), G = 26, P = Array.from({ length: G * G }, () => [q(), q()]), b = noise(N, 4, 4, 5, 62), f = noise(N, N / 8, N / 8, 2, 63);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = x * G / N, v = y * G / N, i0 = u | 0, j0 = v | 0; let d1 = 9, d2 = 9; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const p = P[((j0 + j + G) % G) * G + (i0 + i + G) % G], d = Math.hypot(i0 + i + p[0] - u, j0 + j + p[1] - v); if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d; } const k = y * N + x, e = ss(0, 0.22, d2 - d1); h[k] = e * 0.8 + 0.2 * f[k]; r[k] = 0.62 + 0.25 * (1 - e) + 0.3 * (b[k] - 0.5); const s = (0.55 + 0.45 * e) * (0.7 + 0.6 * b[k]); c[k * 3] = 0.42 * s; c[k * 3 + 1] = 0.2 * s; c[k * 3 + 2] = 0.12 * s; } return { h, r, c, s: 1.5 }; },
  tin(N) { // cast on sand and planed by hand: broad soft facets, a grey bloom
    const a = noise(N, 5, 5, 3, 71), b = noise(N, 3, N / 8, 2, 72), k = noise(N, 6, 6, 5, 73), h = new Float32Array(N * N), r = new Float32Array(N * N); for (let i = 0; i < h.length; i++) { h[i] = a[i] * 2.2 + b[i] * 0.3; r[i] = 0.55 + 0.45 * (k[i] - 0.5); } scratches(N, h, N / 10, 74, -0.6, 3.1, 0.12); return { h, r, s: 0.9 }; },
  bone(N) { const a = noise(N, 3, 40, 3, 81), b = noise(N, 4, 4, 5, 82), h = new Float32Array(N * N), r = new Float32Array(N * N), c = new Float32Array(N * N * 3); for (let i = 0; i < h.length; i++) h[i] = a[i] * 0.3; scratches(N, h, N / 10, 83, -0.8, 1.2, 0.15); for (let i = 0; i < h.length; i++) { r[i] = 0.42 + 0.35 * (b[i] - 0.5); const k = 0.86 + 0.1 * a[i] - 0.22 * ss(0.55, 0.9, b[i]) + 0.12 * Math.min(0, h[i]); c[i * 3] = k; c[i * 3 + 1] = k * 0.91; c[i * 3 + 2] = k * 0.74; } return { h, r, c, s: 0.7 }; },
};
const painted = new Map();
function paintTex(name) {
  const N = low() ? 256 : 512, id = name + N; if (painted.has(id)) return painted.get(id);
  const { h, r, m, c, s } = PAINT[name](N), nor = new Uint8Array(N * N * 4), orm = new Uint8Array(N * N * 4), col = c && new Uint8Array(N * N * 4), at = (x, y) => h[((y + N) % N) * N + (x + N) % N];
  for (let y = 0, i = 0; y < N; y++) for (let x = 0; x < N; x++, i++) { const dx = (at(x - 1, y) - at(x + 1, y)) * s, dy = (at(x, y - 1) - at(x, y + 1)) * s, l = 1 / Math.hypot(dx, dy, 1), k = i * 4; nor[k] = 127.5 + 127.5 * dx * l; nor[k + 1] = 127.5 + 127.5 * dy * l; nor[k + 2] = 127.5 + 127.5 * l; nor[k + 3] = 255; orm[k] = 255; orm[k + 1] = 255 * clamp(r[i], 0.04, 1); orm[k + 2] = m ? 255 * m[i] : 255; orm[k + 3] = 255; if (col) { for (let q = 0; q < 3; q++) col[k + q] = 255 * clamp(c[i * 3 + q]); col[k + 3] = 255; } }
  const o = { N, nor, orm, col }; painted.set(id, o); return o;
}

// ───────────────────────────── geometry ─────────────────────────────
/** Normals smoothed across every edge flatter than `deg`, sharp across the rest. Returns a non-indexed geometry. */
export function crease(g, deg = 35) {
  if (g.index) g = g.toNonIndexed(); const p = g.attributes.position.array, n = p.length / 9, F = new Float32Array(n * 3), map = new Map(), cos = Math.cos(deg * Math.PI / 180), out = new Float32Array(p.length), key = i => Math.round(p[i] * 5e3) + ',' + Math.round(p[i + 1] * 5e3) + ',' + Math.round(p[i + 2] * 5e3);
  for (let t = 0; t < n; t++) { const o = t * 9, ax = p[o + 3] - p[o], ay = p[o + 4] - p[o + 1], az = p[o + 5] - p[o + 2], bx = p[o + 6] - p[o], by = p[o + 7] - p[o + 1], bz = p[o + 8] - p[o + 2]; F[t * 3] = ay * bz - az * by; F[t * 3 + 1] = az * bx - ax * bz; F[t * 3 + 2] = ax * by - ay * bx; for (let v = 0; v < 3; v++) { const k = key(o + v * 3), l = map.get(k); if (l) l.push(t); else map.set(k, [t]); } }
  for (let t = 0; t < n; t++) { const L = Math.hypot(F[t * 3], F[t * 3 + 1], F[t * 3 + 2]) || 1; for (let v = 0; v < 3; v++) { const o = t * 9 + v * 3; let x = 0, y = 0, z = 0; for (const q of map.get(key(o))) { const M = Math.hypot(F[q * 3], F[q * 3 + 1], F[q * 3 + 2]) || 1; if ((F[t * 3] * F[q * 3] + F[t * 3 + 1] * F[q * 3 + 1] + F[t * 3 + 2] * F[q * 3 + 2]) / (L * M) >= cos) { x += F[q * 3]; y += F[q * 3 + 1]; z += F[q * 3 + 2]; } } const l = Math.hypot(x, y, z) || 1; out[o] = x / l; out[o + 1] = y / l; out[o + 2] = z / l; } }
  g.setAttribute('normal', new THREE.BufferAttribute(out, 3)); return g;
}
/** UVs by the face's main direction, in world units: `k` repeats per unit, the grain (u) running along `grain`. */
export function boxUV(g, k = 0.5, grain = 'x') {
  const p = g.attributes.position, n = g.attributes.normal, u = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i)); let a, b; if (az >= ax && az >= ay) [a, b] = grain === 'y' ? [y, x] : [x, y]; else if (ay >= ax) [a, b] = grain === 'z' ? [z, x] : [x, z]; else [a, b] = grain === 'y' ? [y, z] : [z, y]; u[i * 2] = a * k; u[i * 2 + 1] = b * k; }
  g.setAttribute('uv', new THREE.BufferAttribute(u, 2)); return g;
}
/** Darkens (or tints) a part by place: fn(x, y, z, nx, ny, nz) -> 0..1. This is what keeps bores and corners dark and dirty. */
export function shade(g, fn) { const p = g.attributes.position, n = g.attributes.normal, c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const k = fn ? fn(p.getX(i), p.getY(i), p.getZ(i), n.getX(i), n.getY(i), n.getZ(i)) : 1; if (typeof k === 'number') c[i * 3] = c[i * 3 + 1] = c[i * 3 + 2] = k; else c.set(k, i * 3); } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g; }
export const shape = (pts, holes = []) => { const s = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1]))); for (const h of holes) s.holes.push(new THREE.Path(h.map(p => new THREE.Vector2(p[0], p[1])))); return s; };
export const circle = (x, y, r, n = 28, a0 = 0, a1 = Math.PI * 2) => { const full = Math.abs(a1 - a0) > 6.28, o = []; for (let i = 0; i < n + (full ? 0 : 1); i++) { const a = a0 + (a1 - a0) * i / n; o.push([x + r * Math.cos(a), y + r * Math.sin(a)]); } return o; };
export const rrect = (x, y, w, h, r, n = 5) => [...circle(x + w - r, y + h - r, r, n, 0, Math.PI / 2), ...circle(x + r, y + h - r, r, n, Math.PI / 2, Math.PI), ...circle(x + r, y + r, r, n, Math.PI, Math.PI * 1.5), ...circle(x + w - r, y + r, r, n, Math.PI * 1.5, Math.PI * 2)];
/** A plate cut to an outline (x, y), its thickness along z from z0 to z1, with chamfered edges of `b`. */
export function plate(pts, z0, z1, b = 0.02, { holes, seg = 1, deg = 35, uv = 0.5, grain, ao } = {}) { const g0 = new THREE.ExtrudeGeometry(pts.isShape ? pts : shape(pts, holes), { depth: Math.max(1e-3, z1 - z0 - 2 * b), bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: seg, curveSegments: 12, steps: 1 }); g0.translate(0, 0, z0 + b); const g = crease(g0, deg); g0.dispose(); return shade(boxUV(g, uv, grain), ao); }
/** The same, standing: the outline is in (x, z) and the thickness runs along y from y0 to y1. */
export function slab(pts, y0, y1, b = 0.02, o = {}) { const g = plate(pts.map(p => [p[0], -p[1]]), y0, y1, b, { ...o, holes: o.holes?.map(h => h.map(p => [p[0], -p[1]])), ao: null }); g.rotateX(-Math.PI / 2); return shade(boxUV(g, o.uv ?? 0.5, o.grain), o.ao); }
/** The outline is (z, y) and the thickness runs along x. */
export function rib(pts, x0, x1, b = 0.02, o = {}) { const g = plate(pts.map(p => [-p[0], p[1]]), x0, x1, b, { ...o, holes: o.holes?.map(h => h.map(p => [-p[0], p[1]])), ao: null }); g.rotateY(Math.PI / 2); return shade(boxUV(g, o.uv ?? 0.5, o.grain), o.ao); }
export const box = (w, h, d, b = 0.03, o = {}) => plate([[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]], -d / 2, d / 2, b, o);
/** Turned on the lathe: profile [[r, y], ...] from bottom to top. */
export function turned(prof, seg = 32, { ao, uv = 1, deg = 28 } = {}) { const pts = [], d = [0]; prof.forEach(p => pts.push(new THREE.Vector2(p[0], p[1]))); for (let i = 1; i < pts.length; i++) d.push(d[i - 1] + pts[i].distanceTo(pts[i - 1])); const g0 = new THREE.LatheGeometry(pts, low() ? Math.max(12, Math.round(seg * 0.6)) : seg); const u = g0.attributes.uv, m = prof.length; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * 2, d[i % m] * uv); const g = crease(g0, deg); g0.dispose(); return shade(g, ao); }
/** A round bar along a curve of points. */
export function bar(pts, r, { seg = 40, sides = 12, closed = false, ao, uv = 0.5, curve } = {}) { const c = curve ?? new THREE.CatmullRomCurve3(pts, closed), g0 = new THREE.TubeGeometry(c, seg, r, low() ? Math.max(7, sides - 4) : sides, closed), u = g0.attributes.uv, L = c.getLength(); for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * L * uv, u.getY(i)); const g = g0.toNonIndexed(); g0.dispose(); return shade(g, ao); }
export function merge(list) {
  let n = 0; list = list.map(g => g.index ? g.toNonIndexed() : g); for (const g of list) n += g.attributes.position.count; const o = new THREE.BufferGeometry();
  for (const [a, k] of [['position', 3], ['normal', 3], ['uv', 2], ['color', 3]]) { const d = new Float32Array(n * k); let at = 0; for (const g of list) { if (!g.attributes[a]) shade(g); d.set(g.attributes[a].array, at); at += g.attributes[a].array.length; } o.setAttribute(a, new THREE.BufferAttribute(d, k)); } for (const g of list) g.dispose(); return o;
}
export const move = (g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { if (rx || ry || rz) g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz))); g.translate(x, y, z); return g; };

/** A coil spring standing on y. set(y0, y1) gives it its length: the wire keeps its thickness, only the pitch changes. */
export class Coil {
  constructor(mat, r, wire, turns, x = 0, z = 0) {
    const S = low() ? 11 : 16, K = low() ? 5 : 7, N = Math.round(turns * S), pos = [], nor = [], uv = [], idx = [], base = [];
    for (let i = 0; i <= N; i++) { const t = i / N, a = t * turns * Math.PI * 2, e = clamp(t * turns / 1.1) * clamp((1 - t) * turns / 1.1), ct = t; for (let k = 0; k <= K; k++) { const b = k / K * Math.PI * 2, rr = r + wire * Math.cos(b), dy = wire * Math.sin(b); pos.push(rr * Math.cos(a), 0, rr * Math.sin(a)); nor.push(Math.cos(b) * Math.cos(a), Math.sin(b), Math.cos(b) * Math.sin(a)); uv.push(t * turns, k / K); base.push(ct, dy, e); } }
    for (let i = 0; i < N; i++) for (let k = 0; k < K; k++) { const a = i * (K + 1) + k, b = a + K + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
    const g = this.g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(pos.length).fill(1), 3)); g.setIndex(idx); g.attributes.position.setUsage(THREE.DynamicDrawUsage);
    this.base = base; this.wire = wire; const m = this.mesh = new THREE.Mesh(g, mat); m.position.set(x, 0, z); m.castShadow = m.receiveShadow = true; m.frustumCulled = false;
  }
  set(y0, y1) { if (Math.abs(y0 - this.a) + Math.abs(y1 - this.b) < 5e-4) return; this.a = y0; this.b = y1; const p = this.g.attributes.position, b = this.base, L = y1 - y0 - 2 * this.wire; for (let i = 0, k = 0; i < p.count; i++, k += 3) p.array[i * 3 + 1] = y0 + this.wire + b[k] * L + b[k + 1]; p.needsUpdate = true; }
}
/** A thing that bends: bend(fn) moves every vertex, fn(p) changing the Vector3 in place (it starts at rest each time). */
export class Bendy {
  constructor(geo, mat) { this.rest = geo.attributes.position.array.slice(); this.nor = geo.attributes.normal.array.slice(); this.g = geo; const m = this.mesh = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; }
  bend(fn) { const a = this.g.attributes.position, r = this.rest, p = V(); for (let i = 0; i < r.length; i += 3) { p.set(r[i], r[i + 1], r[i + 2]); fn(p); a.array[i] = p.x; a.array[i + 1] = p.y; a.array[i + 2] = p.z; } a.needsUpdate = true; }
}
/** A mass on a spring: f in hertz, z the damping (1 never overshoots). */
export class Mass {
  constructor(x = 0, f = 6, z = 0.6) { this.x = x; this.v = 0; this.f = f; this.z = z; }
  to(t, dt) { const w = this.f * 6.283; for (let q = Math.min(dt, 0.1); q > 1e-5; q -= 1 / 240) { const h = Math.min(q, 1 / 240); this.v += (w * w * (t - this.x) - 2 * this.z * w * this.v) * h; this.x += this.v * h; } return this.x; }
  kick(v) { this.v += v; }
}

// ───────────────────────────── the stage ─────────────────────────────
const VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const FS = `varying vec2 vUv; uniform sampler2D t; uniform highp sampler2D d; uniform vec4 lens; uniform vec2 px; uniform float turn, fade, expo, seed, warm; uniform vec3 glow;
vec3 film(vec3 x){ x *= 0.82; return clamp((x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14), 0.0, 1.0); }
#ifdef DOF
float dist(vec2 uv){ float z = texture2D(d, uv).r * 2.0 - 1.0; return 2.0*lens.x*lens.y/(lens.y+lens.x-z*(lens.y-lens.x)); }
float coc(vec2 uv){ float z = dist(uv); return clamp((abs(z-lens.z)-0.9)/z*lens.w, 0.0, 1.0); }
#endif
void main(){
  vec2 uv = turn > 0.5 ? vec2(1.0-vUv.y, 1.0-vUv.x) : vUv; vec3 c = texture2D(t, uv).rgb;
#ifdef DOF
  float r0 = coc(uv); vec3 s = c; float w = 1.0; for (int i = 0; i < DOF; i++) { float a = float(i)*2.39996, q = sqrt((float(i)+0.5)/float(DOF)); vec2 o = uv + vec2(cos(a), sin(a))*q*px*9.0*max(r0, 0.15); float k = coc(o); k = k > r0 ? min(k, r0*1.4+0.02) : k; float m = smoothstep(q*0.6-0.12, q*0.6+0.12, max(k, r0*0.35)); s += min(textureLod(t, o, r0*2.0).rgb, vec3(6.0))*m; w += m; } c = mix(c, s/w, smoothstep(0.02, 0.2, r0));
#endif
  vec3 b = textureLod(t, uv, 3.0).rgb*0.5 + textureLod(t, uv, 4.0).rgb*0.3 + textureLod(t, uv, 5.0).rgb*0.2; c += max(b-0.55, 0.0)*0.38 + b*0.035;
  c += glow*(0.35+0.65*smoothstep(0.9, 0.1, distance(uv, vec2(0.6, 0.55))));
  vec2 p = (uv-vec2(0.54, 0.52))*vec2(1.05, 1.0); c *= 1.0-0.72*smoothstep(0.22, 0.86, length(p));
  c = film(c*expo*fade); float g = fract(sin(dot(gl_FragCoord.xy+seed, vec2(12.9898, 78.233)))*43758.5453)-0.5;
  c = mix(c*12.92, 1.055*pow(max(c, vec3(0.0031308)), vec3(1.0/2.4))-0.055, step(vec3(0.0031308), c)) + g*0.016; gl_FragColor = vec4(c, 1.0); }`;

let own = null;   // the renderer of tests/lock.html, where there is no engine
function ownRenderer() { if (own) return own; const r = own = new THREE.WebGLRenderer({ antialias: false, depth: false, alpha: false, powerPreference: 'high-performance' }); r.setPixelRatio(1); r.setSize(16, 16, false); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.info.autoReset = false; return r; }

/** What a family's picture stands on. Subclasses build in build() and move things in pose(dt, e). */
export class Stage {
  constructor(sim, { gfx, metal, kind, held } = {}) {
    this.sim = sim; this.kind = kind; this.metal = metal; this.gfx = gfx?.renderer ? gfx : null; this.r = this.gfx?.renderer ?? ownRenderer(); if (this.r.getContext().isContextLost()) throw new Error('no context');
    this.low = low(); this.scene = new THREE.Scene(); this.mats = new Map(); this.junk = []; this.t = 0; this.age = 0; this.last = 0; this.glow = new THREE.Color(0, 0, 0); this.heldBy = held;
    this.cam = new THREE.PerspectiveCamera(20, W / H, 2, 60); this.view(...(this.constructor.lens ?? [-24, 14, 10, 0, 0]));
    this.light(); this.build(); this.finish(); this.pose(1 / 60, 0); this.hold();
  }
  /** Where the lens stands: yaw and pitch in degrees, distance, and what it looks at; `span` is how many units the picture is wide at z = 0. */
  view(yaw, pitch, dist, tx, ty, span = 7.5) { const c = this.cam, a = yaw * Math.PI / 180, b = pitch * Math.PI / 180; c.position.set(tx + dist * Math.sin(a) * Math.cos(b), ty + dist * Math.sin(b), dist * Math.cos(a) * Math.cos(b)); c.lookAt(tx, ty, 0); c.fov = 2 * Math.atan(span * H / W / 2 / dist) * 180 / Math.PI; c.updateProjectionMatrix(); c.updateMatrixWorld(); this.eye = c.position.clone(); this.aim = V(tx, ty, 0); this.focus = dist; }
  /** The world point of plane z that is seen at (x, y) of the 640 x 300 picture. */
  px(x, y, z = 0) { const p = V(x / W * 2 - 1, 1 - y / H * 2, 0.5).unproject(this.cam).sub(this.eye); return this.eye.clone().addScaledVector(p, (z - this.eye.z) / p.z); }
  /** Even columns whose first and last fall where the hand expects them. */
  cols(n, y = 150, z = 0) { const a = this.px(colX(0, n), y, z).x, b = this.px(colX(n - 1, n), y, z).x; return n === 1 ? [a] : Array.from({ length: n }, (_, i) => lerp(a, b, i / (n - 1))); }
  tex(name) { this.T ??= new Map(); if (this.T.has(name)) return this.T.get(name); const p = paintTex(name), mk = (d, srgb) => { if (!d) return null; const t = new THREE.DataTexture(d, p.N, p.N, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = this.low ? 2 : 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; this.junk.push(t); this.bytes = (this.bytes ?? 0) + p.N * p.N * 4 * 1.333; return t; }, o = { normalMap: mk(p.nor), orm: mk(p.orm), map: mk(p.col, true) }; this.T.set(name, o); return o; }
  /** A material: tex names a painter; the rest is MeshPhysical/Standard parameters; `aniso` is for brushed faces, `coat` for lacquer, varnish and water. */
  mat(name, { tex, color = 0xffffff, metal = 1, rough = 1, bump = 1, aniso = 0, turn = 0, coat = 0, env = 1, glow = 0, side, opacity } = {}) {
    if (this.mats.has(name)) return this.mats.get(name); const T = tex ? this.tex(tex) : {}, rich = !this.low && (aniso || coat), o = { color, metalness: metal, roughness: rough, vertexColors: true, envMapIntensity: env, normalMap: T.normalMap ?? null, roughnessMap: T.orm ?? null, metalnessMap: metal && T.map ? T.orm : null, map: T.map ?? null };
    if (side) o.side = side; if (opacity != null) { o.transparent = true; o.opacity = opacity; } if (rich && aniso) { o.anisotropy = aniso; o.anisotropyRotation = turn; } if (rich && coat) { o.clearcoat = coat; o.clearcoatRoughness = 0.18; } const m = rich ? new THREE.MeshPhysicalMaterial(o) : new THREE.MeshStandardMaterial(o); if (T.normalMap) m.normalScale.setScalar(bump); if (glow) m.emissive.set(glow); this.mats.set(name, m); return m;
  }
  /** A copy of a material for one part, so that it can glow or fall into shadow by itself. */
  copy(m) { const c = m.clone(); this.mats.set(m.uuid + this.mats.size, c); c.userData.base = m.color.clone(); return c; }
  add(geo, mat, parent = this.scene) { const m = new THREE.Mesh(Array.isArray(geo) ? merge(geo) : geo, typeof mat === 'string' ? this.mats.get(mat) : mat); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; parent.add(m); return m; }
  group(parent = this.scene, x = 0, y = 0, z = 0) { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; }
  light() {
    const s = this.scene, k = this.key = new THREE.SpotLight(0xffe0bd, 6.2, 0, 0.42, 0.75, 0); k.position.set(-3.6, 7.2, 6.4); k.target.position.set(0.3, -0.2, 0); k.castShadow = true; const n = this.low ? 512 : 1024; k.shadow.mapSize.set(n, n); k.shadow.camera.near = 3; k.shadow.camera.far = 18; k.shadow.bias = -0.0006; k.shadow.normalBias = 0.012; k.shadow.radius = 5; s.add(k, k.target);
    const f = this.fill = new THREE.DirectionalLight(0x8fb0ff, 0.5); f.position.set(6, 2.5, -2); s.add(f, new THREE.HemisphereLight(0x5a6a92, 0x3a2412, 0.55));
    // the room, as the metal sees it: a lamp with a big shade, a cold window, warm dusk behind the lens, a dark bench
    const room = new THREE.Scene(), put = (w, h, x, y, z, r, g, b) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })); m.material.color.setRGB(r, g, b); m.position.set(x, y, z); m.lookAt(0, 0, 0); room.add(m); };
    const sky = new THREE.Mesh(new THREE.SphereGeometry(30, 24, 12), new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'varying vec3 p; void main(){ p = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }', fragmentShader: 'varying vec3 p; void main(){ vec3 d = normalize(p); vec3 c = mix(vec3(0.05,0.034,0.022), vec3(0.20,0.165,0.135), smoothstep(-0.25,0.5,d.y)); c += vec3(0.55,0.43,0.31)*pow(max(0.0, dot(d, normalize(vec3(-0.1,0.35,1.0)))), 5.0); gl_FragColor = vec4(c,1.0); }' })); room.add(sky);
    this.room(put); this.pm = this.gfx?.pmrem ?? new THREE.PMREMGenerator(this.r); this.keep(() => { this.env = this.pm.fromScene(room, 0.012, 0.1, 100, { size: 128 }); }); s.environment = this.env.texture; s.environmentIntensity = 1; room.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); });
  }
  room(put) { put(7, 4.5, -6, 8, 7, 9.5, 7.8, 5.8); put(2.2, 9, 11, 4, 2, 1.5, 2.1, 3.4); put(12, 1.2, 0, 2.6, 12, 1.5, 1.1, 0.75); put(5, 3, 4, 9, -7, 0.9, 1.1, 1.7); put(26, 26, 0, -7, 0, 0.035, 0.026, 0.02); }
  /** The bench and what is behind it, far out of focus. y: the height of the bench top. */
  bench(y, { cloth = 0x3a0f12, back = ['#1a120c', '#070608'], lamps = [[0.16, 0.3, 0.05, '#ffb566'], [0.8, 0.22, 0.035, '#ff9a48'], [0.9, 0.42, 0.02, '#8fb4ff']], tex = 'felt' } = {}) {
    const g = new THREE.PlaneGeometry(26, 14).rotateX(-Math.PI / 2); shade(g); const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * 13, u.getY(i) * 7); this.add(g, this.mat('bench', { tex, color: cloth, metal: 0, rough: 1, env: 0.5 })).position.set(0, y, -1.5); this.mats.get('bench').metalnessMap = null;
    const c = document.createElement('canvas'); c.width = 256; c.height = 128; const x = c.getContext('2d'), q = x.createLinearGradient(0, 0, 0, 128); q.addColorStop(0, back[0]); q.addColorStop(1, back[1]); x.fillStyle = q; x.fillRect(0, 0, 256, 128); const r = rng(9); x.filter = 'blur(3px)'; for (let i = 0; i < 26; i++) { x.fillStyle = `rgba(${r() < 0.5 ? '90,60,36' : '10,8,10'},${0.1 + r() * 0.3})`; x.fillRect(r() * 256, r() * 60, 2 + r() * 9, 16 + r() * 60); } x.filter = 'none'; x.globalCompositeOperation = 'lighter';
    for (const [lx, ly, lr, col] of lamps) { const R = lr * 256, w = x.createRadialGradient(lx * 256, ly * 128, 0, lx * 256, ly * 128, R * 5); w.addColorStop(0, col + '66'); w.addColorStop(1, col + '00'); x.fillStyle = w; x.fillRect(0, 0, 256, 128); x.fillStyle = col + 'aa'; x.beginPath(); x.arc(lx * 256, ly * 128, R, 0, 7); x.fill(); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; this.junk.push(t);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(26, 11), new THREE.MeshBasicMaterial({ map: t, fog: false })); m.material.color.setScalar(1.6); this.mats.set('back', m.material); m.position.set(this.aim.x - this.eye.x * 0.7, 1.4, -8); m.rotation.y = Math.atan2(this.eye.x, this.eye.z); this.scene.add(m); return m;
  }
  build() {} pose() {}
  finish() {
    const n = this.n = this.low ? 0 : Q.level === 'med' ? 12 : 26, defs = n ? { DOF: n } : {}; this.post = new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, defines: defs, depthTest: false, depthWrite: false, uniforms: { t: { value: null }, d: { value: null }, lens: { value: new THREE.Vector4(this.cam.near, this.cam.far, this.focus, 2.4) }, px: { value: new THREE.Vector2() }, turn: { value: 0 }, fade: { value: 0 }, expo: { value: 1 }, seed: { value: 0 }, warm: { value: 0 }, glow: { value: this.glow } } });
    this.quad = new THREE.Scene(); this.quad.add(this.qm = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.post)); this.qm.frustumCulled = false; this.qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  }
  /** Runs fn with the renderer to ourselves, and puts everything back as the game had it. */
  keep(fn) { const r = this.r, rt = r.getRenderTarget(), ac = r.autoClear, tm = r.toneMapping, vp = r.getViewport(new THREE.Vector4()), sm = r.shadowMap.autoUpdate, on = r.shadowMap.enabled; r.toneMapping = THREE.NoToneMapping; r.autoClear = true; r.shadowMap.enabled = true; r.shadowMap.autoUpdate = true; try { return fn(); } finally { r.setRenderTarget(rt); r.autoClear = ac; r.toneMapping = tm; r.setViewport(vp); r.shadowMap.autoUpdate = sm; r.shadowMap.enabled = on; } }
  /** While the game is stopped behind the lock there is no need to draw the city again and again: its last frame is kept and shown. */
  hold() {
    const G = this.gfx; if (!G || !this.heldBy) return; let tex = null, w = 0, h = 0; const orig = G.render, self = this; this.freeHold = () => { if (G.render === mine) delete G.render; tex?.dispose(); tex = null; };
    const show = new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: 'varying vec2 vUv; uniform sampler2D t; void main(){ gl_FragColor = texture2D(t, vUv); }', depthTest: false, depthWrite: false, uniforms: { t: { value: null } } }), sc = new THREE.Scene(), q = new THREE.Mesh(this.qm.geometry, show); q.frustumCulled = false; sc.add(q); this.junk.push(show);
    function mine(dt) { const r = G.renderer, c = r.domElement; if (!self.heldBy() || G.fade !== G.fadeTo) { tex?.dispose(); tex = null; return orig.call(G, dt); } if (tex && (w !== c.width || h !== c.height)) { tex.dispose(); tex = null; }
      if (!tex) { orig.call(G, dt); w = c.width; h = c.height; tex = new THREE.FramebufferTexture(w, h); r.setRenderTarget(null); r.copyFramebufferToTexture(tex); show.uniforms.t.value = tex; return; }
      self.keep(() => { r.setRenderTarget(null); r.setViewport(0, 0, G.w, G.h); r.render(sc, self.qc); }); }
    G.render = mine;
  }
  /** One frame into the 2D canvas of the panel. */
  paint(ctx, pw, ph, e, shake = 0, dt = null) {
    const now = performance.now(), r = this.r, gl = r.domElement; dt ??= this.last ? Math.min(0.1, (now - this.last) / 1000) : 1 / 60; this.last = now; this.t += dt; this.age += dt; if (r.getContext().isContextLost()) throw new Error('context lost');
    this.pose(dt, e); const c = this.cam, b = Math.sin(this.t * 0.31) * 0.03; c.position.copy(this.eye); c.position.x += b + shake * 0.012; c.position.y += Math.sin(this.t * 0.23) * 0.02; c.lookAt(this.aim.x + shake * 0.006, this.aim.y - Math.abs(shake) * 0.003, 0); c.updateMatrixWorld();
    if (!this.gfx && (gl.width < pw || gl.height < ph)) r.setSize(Math.max(gl.width, pw), Math.max(gl.height, ph), false);
    let w = pw, h = ph, turn = 0; const cw = gl.width, ch = gl.height; if (w > cw && ch > cw) turn = 1; const k = Math.min(1, turn ? Math.min(ch / w, cw / h) : Math.min(cw / w, ch / h)); w = Math.floor(w * k); h = Math.floor(h * k);
    if (!this.rt || this.rt.width !== w || this.rt.height !== h) { this.rt?.dispose(); this.rt?.depthTexture?.dispose(); this.rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: 4, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter }); if (this.n) { this.rt.depthTexture = new THREE.DepthTexture(w, h); this.rt.depthTexture.type = THREE.UnsignedIntType; } }
    const u = this.post.uniforms; u.t.value = this.rt.texture; u.d.value = this.rt.depthTexture; u.px.value.set(1 / h * h / w, 1 / h); u.turn.value = turn; u.seed.value = this.t * 60 % 97; u.fade.value = clamp((this.age - 0.05) / 0.35); const s = h / 300; u.px.value.multiplyScalar(s);
    this.keep(() => { r.setRenderTarget(this.rt); r.setClearColor(0x050406, 1); const n0 = r.info.render.triangles; r.render(this.scene, c); this.tris = r.info.render.triangles - n0; r.setRenderTarget(null); const pr = r.getPixelRatio(), qw = (turn ? h : w) / pr, qh = (turn ? w : h) / pr; r.setViewport(0, 0, qw, qh); r.autoClear = false; r.render(this.quad, this.qc); });
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = true; if (turn) { ctx.setTransform(0, 1, 1, 0, 0, 0); ctx.drawImage(gl, 0, ch - w, h, w, 0, 0, ph, pw); } else ctx.drawImage(gl, 0, ch - h, w, h, 0, 0, pw, ph); ctx.restore();
  }
  dispose() { this.freeHold?.(); this.scene.traverse(o => { o.geometry?.dispose(); if (o.isLight) o.shadow?.dispose?.(); }); this.qm.geometry.dispose(); this.post.dispose(); for (const m of this.mats.values()) m.dispose(); for (const t of this.junk) t.dispose(); this.env.dispose(); if (!this.gfx) this.pm.dispose(); this.rt?.depthTexture?.dispose(); this.rt?.dispose(); }
}

// ───────────────────────────── the tools ─────────────────────────────
/** The hook pick: spring steel, a riveted handle. Its tip is at the origin and points up; it lies along -x. len: tip to handle. */
export class Pick {
  constructor(st, { len = 5, tip = 0.42, handle = 'steel', z = 0.05 } = {}) {
    this.st = st; this.len = len; this.tip = tip; const g = this.g = st.group(), N = 34, top = [], bot = []; for (let i = 0; i <= N; i++) { const x = -len + (len - 0.17) * i / N, w = lerp(0.105, 0.052, ss(0, 0.9, i / N)); top.push([x, -tip + w]); bot.push([x, -tip - w]); }
    const pts = [...bot, [-0.09, -tip - 0.045], [0.0, -tip - 0.02], [0.055, -tip + 0.08], [0.062, -0.05], [0.03, 0], [-0.03, 0], [-0.052, -0.04], [-0.06, -tip + 0.13], [-0.11, -tip + 0.065], ...top.reverse()];
    this.steel = new Bendy(plate(pts, -z, z, 0.016, { uv: 0.7 }), st.mat('pick', { tex: 'brushed', color: 0xc9ced6, rough: 0.5, bump: 0.5, aniso: 0.5 })); g.add(this.steel.mesh);
    const hx = -len, prof = []; for (let i = 0; i <= 16; i++) { const t = i / 16; prof.push([hx + 0.3 - 2.5 * t, 0.15 + 0.05 * Math.sin(t * 9) + 0.05 * t]); } const hp = [...prof.map(p => [p[0], -tip - p[1]]), ...prof.slice().reverse().map(p => [p[0], -tip + p[1]])];
    const wood = handle === 'wood', hm = wood ? st.mat('grip', { tex: 'wood', color: 0xffffff, metal: 0, rough: 0.8, coat: 0.5 }) : st.mat('gripS', { tex: 'brushed', color: 0x8b5a2c, metal: 0, rough: 0.55, coat: 0.6, bump: 0.6 }); this.grip = st.add([plate(hp, z, z + 0.075, 0.03, { seg: 2, deg: 50 }), plate(hp, -z - 0.075, -z, 0.03, { seg: 2, deg: 50 })], hm, g);
    this.rivets = st.add([0.1, -0.9, -1.9].map(q => move(turned([[0, 0.21], [0.05, 0.205], [0.062, 0.18], [0.062, -0.18], [0, -0.19]], 14), hx + q, -tip, 0, Math.PI / 2)), st.mat('rivet', { tex: 'turned', color: 0xe2b566, rough: 0.55 }), g);
    this.x = new Mass(0, 5.5, 0.85); this.y = new Mass(0, 9, 0.7); this.f = new Mass(0, 8, 0.35); this.out = new Mass(0, 3, 1); this.first = true;
  }
  /** Tip to (x, y); load -1..1 bends it, out 0..1 draws it from the lock, broke > 0 while the tip is snapped off. */
  set(x, y, z, load, dt, { out = 0, pitch = 0, snap = 0 } = {}) {
    if (this.first) { this.x.x = x; this.y.x = y; this.first = false; } const X = this.x.to(x, dt), Y = this.y.to(y, dt), f = this.f.to(load, dt), o = this.out.to(Math.max(out, snap), dt), L = this.len; this.g.position.set(X - o * (L + 1), Y - o * 0.1, z); this.g.rotation.z = pitch;
    const hx = -L, bow = f * 0.5, drop = this.y.x - this.y0; this.steel.bend(p => { const t = clamp((p.x - hx) / L), s = 1 - t; p.y -= bow * s * s + (Number.isFinite(drop) ? drop : 0) * ss(0.12, 0.62, s); }); const dy = -bow - (Number.isFinite(drop) ? drop : 0); this.grip.position.y = this.rivets.position.y = dy; this.grip.rotation.z = 0;
  }
}
/** The tension wrench: a flat steel L. Its foot goes into the keyway along +x, its arm comes out towards the lens. */
export class Wrench {
  constructor(st, parent, { x, y, foot = 0.55, arm = 2.2, w = 0.075, t = 0.034, dir = V(-0.12, -0.12, 1) } = {}) {
    const pts = [], d = dir.clone().normalize(), R = 0.16; for (let i = 0; i <= 6; i++) pts.push(V(x + foot - (foot + 0.3 - R) * i / 6, y, 0)); for (let i = 1; i <= 8; i++) { const a = i / 8, p0 = V(x - 0.3 + R, y, 0), p1 = V(x - 0.3, y, 0), p2 = p1.clone().addScaledVector(d, R); pts.push(p0.multiplyScalar((1 - a) * (1 - a)).addScaledVector(p1, 2 * a * (1 - a)).addScaledVector(p2, a * a)); } const e = pts.at(-1).clone(); for (let i = 1; i <= 22; i++) pts.push(e.clone().addScaledVector(d, arm * i / 22));
    // a ribbon with a rectangular section: wide across y in the keyway, thin along its bending direction
    const pos = [], s = [], up = V(0, 1, 0); let L = 0; const rings = pts.map((p, i) => { if (i) L += p.distanceTo(pts[i - 1]); const tn = pts[Math.min(i + 1, pts.length - 1)].clone().sub(pts[Math.max(i - 1, 0)]).normalize(), sd = tn.clone().cross(up).normalize(), u2 = sd.clone().cross(tn), tw = clamp((i - 14) / 6), hw = lerp(w, t, tw), ht = lerp(t, w * 1.25, tw); s.push(L); const c = 0.012; return [[-1, -1, c, 0], [-1, -1, 0, c], [1, -1, 0, c], [1, -1, c, 0], [1, 1, c, 0], [1, 1, 0, c], [-1, 1, 0, c], [-1, 1, c, 0]].map(q => p.clone().addScaledVector(u2, q[1] * (hw - q[2] * 1)).addScaledVector(sd, q[0] * (ht - q[3] * 1))); });
    const K = rings[0].length, tri = (a, b, c) => pos.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z); for (let i = 0; i < rings.length - 1; i++) for (let k = 0; k < K; k++) { const a = rings[i][k], b = rings[i][(k + 1) % K], c = rings[i + 1][k], q = rings[i + 1][(k + 1) % K]; tri(a, c, b); tri(b, c, q); } for (const [R2, f] of [[rings[0], 1], [rings.at(-1), 0]]) for (let k = 1; k < K - 1; k++) f ? tri(R2[0], R2[k], R2[k + 1]) : tri(R2[0], R2[k + 1], R2[k]);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); this.b = new Bendy(shade(boxUV(crease(g, 25), 0.7, 'z')), st.mat('wrench', { tex: 'brushed', color: 0xb9bfc9, rough: 0.52, bump: 0.5, aniso: 0.4 })); this.p0 = e; this.arm = arm; this.f = new Mass(0, 7, 0.42); this.o = parent; parent.add(this.b.mesh); this.d = d;
  }
  /** T 0..1: how hard the finger bears down on the end of the arm. */
  set(T, dt, tremble = 0) { const f = this.f.to(T, dt) + tremble, a = this.arm, d = this.d, e = this.p0; this.b.bend(p => { const s = clamp(((p.x - e.x) * d.x + (p.y - e.y) * d.y + (p.z - e.z) * d.z) / a); if (s > 0) { p.y -= f * 0.72 * a * 0.34 * s * s; p.z -= f * f * 0.09 * a * s * s; } }); }
}
