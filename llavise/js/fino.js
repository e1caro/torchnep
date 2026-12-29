// Llavisé — the fine shapes. On med, high and ultra (Q.detail 3 and 5) the kit, the props and the monuments are drawn with these instead of
// their own few-sided ones: boxes with worn edges, turned profiles, round forged iron, thick roof tiles, curved leaves.
// On a phone (Q.detail 2) only what stands at hand height, and with fewer sides; above the head every part keeps the shapes it always had.
// Nothing here changes what a part means: same outer sizes, same materials, uvs in metres, userData untouched.
import * as THREE from 'three';
import { Q } from './core.js';
import { colours } from './juntos.js';

/** Are we drawing fine? Ask at the moment of building, the level may change between chapters. */
export const fine = () => (Q.detail ?? 1) > 1;
/** The phone's half way: single bevels, 8 to 24 sides, and nothing of it over 3 m. */
export const half = () => Q.detail === 2;
let flat = 0, asked = 1;
/** The level the part is being made for, also while its plain version is made. */
export const level = () => flat ? asked : Q.detail ?? 1;
/** Are we making the plain version of a part that also has a fine one? */
export const plain = () => flat > 0;
/** On the fine levels: part -> { made: what it was built of, make: builds it again in plain shapes }. js/world.js draws the plain one far away. */
export const plainOf = new WeakMap();
/** Do f(part, plain) to a part whose corners are moved after it was built: now, and to its plain version when that is made (then plain is true). */
export function both(part, f) { f(part, false); const t = plainOf.get(part); if (t) (t.after ??= []).push(f); }
/** Every part of a builder can be made twice, fine and plain. What a district changed in the fine one after it was built (lamps put out, a piece taken away or made loose) is changed in the plain one too. */
export function twofold(K) {
  const again = (f, a, g, was) => { const d = Q.detail; let q; asked = d; Q.detail = 1; flat++; try { q = f(...a); } finally { Q.detail = d; flat--; } if (!q?.isObject3D) return null;
    const now = new Set(), other = new Map(), gone = new Set(); g.traverse(n => now.add(n));
    for (const [n, m, dyn] of was) { if (!now.has(n)) { if (n.name) gone.add(n.name); continue; } if (n.userData.dynamic && !dyn) n.traverse(c => { if (c.isMesh) other.set(c.material, null); }); if (n.isMesh && (n.material !== m || !n.visible)) other.set(m, n.visible ? n.material : null); }
    const out = []; q.traverse(n => { if (n !== q && gone.has(n.name)) out.push(n); else if (n.isMesh && other.has(n.material)) { const m = other.get(n.material); if (m) n.material = m; else n.visible = false; } }); for (const n of out) n.removeFromParent(); for (const h of plainOf.get(g)?.after ?? []) h(q, true); return q; };
  for (const k in K) if (typeof K[k] === 'function') { const f = K[k]; K[k] = (...a) => { const g = f(...a); if (g?.isObject3D && fine()) { const was = []; g.traverse(n => was.push([n, n.material, !!n.userData.dynamic])); plainOf.set(g, { made: new Set(was.map(w => w[0])), make: () => again(f, a, g, was) }); } return g; }; }
  return K;
}
/** 1 on high, 1.4 on ultra, 0.6 on a phone: what a count of segments is multiplied by. */
const K = () => Q.detail >= 5 ? 1.4 : half() ? 0.6 : 1;
const clamp = (x, a, b) => x < a ? a : x > b ? b : x, TAU = Math.PI * 2;
/** A number 0..1 that depends on the place alone, so that no builder's own dice are touched. */
export function dice(x, y, z) { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); }

/** Moving a shape corner by corner is a good part of building a street. For the plain arrays that nearly all shapes have it goes straight through the numbers; the rest go the library's own way. */
const plainArray = (a, n) => a?.isBufferAttribute && !a.isInstancedBufferAttribute && a.itemSize === n && !a.normalized && a.array instanceof Float32Array, _nm3 = new THREE.Matrix3();
function shift(P, N, p, n, m) {
  const e = m.elements, a = e[0], b = e[1], c = e[2], d = e[4], f = e[5], g = e[6], h = e[8], i = e[9], j = e[10], x0 = e[12], y0 = e[13], z0 = e[14]; for (let k = 0; k < P.length; k += 3) { const x = P[k], y = P[k + 1], z = P[k + 2]; p[k] = a * x + d * y + h * z + x0; p[k + 1] = b * x + f * y + i * z + y0; p[k + 2] = c * x + g * y + j * z + z0; }
  if (!N) return; const q = _nm3.getNormalMatrix(m).elements; for (let k = 0; k < N.length; k += 3) { const x = N[k], y = N[k + 1], z = N[k + 2], u = q[0] * x + q[3] * y + q[6] * z, v = q[1] * x + q[4] * y + q[7] * z, w = q[2] * x + q[5] * y + q[8] * z, l = 1 / (Math.sqrt(u * u + v * v + w * w) || 1); n[k] = u * l; n[k + 1] = v * l; n[k + 2] = w * l; }
}
const straight = (g, m) => { const A = g.attributes, e = m.elements; return plainArray(A.position, 3) && (!A.normal || plainArray(A.normal, 3)) && !A.tangent && !e[3] && !e[7] && !e[11] && e[15] === 1; };
const libraryWay = THREE.BufferGeometry.prototype.applyMatrix4;
THREE.BufferGeometry.prototype.applyMatrix4 = function (m) {
  if (!straight(this, m)) return libraryWay.call(this, m); const { position: p, normal: n } = this.attributes; shift(p.array, n?.array, p.array, n?.array, m); p.needsUpdate = true; if (n) n.needsUpdate = true;
  if (this.boundingBox !== null) this.computeBoundingBox(); if (this.boundingSphere !== null) this.computeBoundingSphere(); return this;
};
/** A copy of a shape moved by m, to be read and thrown away: whatever does not move is shared with the original. null: not a plain shape. */
export function moved(g, m) {
  if (!straight(g, m)) return null; const o = new THREE.BufferGeometry(), { position: p, normal: n } = g.attributes; for (const k in g.attributes) o.attributes[k] = g.attributes[k]; o.index = g.index;
  const P = new Float32Array(p.array.length), N = n && new Float32Array(n.array.length); shift(p.array, n?.array, P, N, m); o.attributes.position = new THREE.BufferAttribute(P, 3); if (n) o.attributes.normal = new THREE.BufferAttribute(N, 3); return o;
}

/** Metres of wear on the edges, and how readily they chip. */
const WEAR = { piedra: 0.013, piedraHumeda: 0.013, marmol: 0.006, ladrillo: 0.008, cal: 0.013, albero: 0.012, almagra: 0.012, yeso: 0.007, madera: 0.005, maderaClara: 0.005, hierro: 0.0025, bronce: 0.002, azulejoA: 0.003, azulejoB: 0.003, azulejoC: 0.003, barro: 0.006, teja: 0.006, losa: 0.012, adoquin: 0.014, tela: 0.004, toldo: 0.003 };
const CHIP = { piedra: 1, piedraHumeda: 1, ladrillo: 0.9, cal: 0.45, albero: 0.45, almagra: 0.45, yeso: 0.4, losa: 0.8, adoquin: 1 };
export const wear = m => WEAR[m] ?? 0.004;

/** Growing arrays for one material. Everything goes in through v() (a corner, moved by the matrix in e) and t() (a triangle). */
export class Malla {
  constructor(n = 512) { this.P = new Float32Array(n * 3); this.N = new Float32Array(n * 3); this.U = new Float32Array(n * 2); this.I = new Uint32Array(n * 6); this.nv = this.ni = 0; this.e = new THREE.Matrix4().elements; }
  room(v, i) {
    if ((this.nv + v) * 3 > this.P.length) { const n = Math.max(this.P.length / 3 * 2, this.nv + v), g = (a, k) => { const b = new Float32Array(n * k); b.set(a); return b; }; this.P = g(this.P, 3); this.N = g(this.N, 3); this.U = g(this.U, 2); }
    if (this.ni + i > this.I.length) { const b = new Uint32Array(Math.max(this.I.length * 2, this.ni + i)); b.set(this.I); this.I = b; }
    return this;
  }
  v(x, y, z, a, b, c, u, w) {
    const e = this.e, i = this.nv++, k = i * 3, P = this.P, N = this.N; P[k] = e[0] * x + e[4] * y + e[8] * z + e[12]; P[k + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; P[k + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
    const l = 1 / (Math.sqrt(a * a + b * b + c * c) || 1); a *= l; b *= l; c *= l; N[k] = e[0] * a + e[4] * b + e[8] * c; N[k + 1] = e[1] * a + e[5] * b + e[9] * c; N[k + 2] = e[2] * a + e[6] * b + e[10] * c; this.U[i * 2] = u; this.U[i * 2 + 1] = w; return i;
  }
  t(a, b, c) { const I = this.I; I[this.ni++] = a; I[this.ni++] = b; I[this.ni++] = c; }
  q(a, b, c, d) { const I = this.I; let k = this.ni; I[k++] = a; I[k++] = b; I[k++] = c; I[k++] = a; I[k++] = c; I[k++] = d; this.ni = k; }
  /** rows x cols corners already pushed from i0, row after row. */
  grid(i0, rows, cols, flip = false) { this.room(0, (rows - 1) * (cols - 1) * 6); for (let r = 0; r < rows - 1; r++) for (let c = 0; c < cols - 1; c++) { const a = i0 + r * cols + c; if (flip) this.q(a, a + cols, a + cols + 1, a + 1); else this.q(a, a + 1, a + cols + 1, a + cols); } }
  /** Another one, or a stamp made with stamp(), as it is or moved: scaled by (sx, sy, sz), turned ry, set at (x, y, z). */
  put(o, x = 0, y = 0, z = 0, sx = 1, sy = sx, sz = sx, ry = 0) {
    this.room(o.nv, o.ni); const c = Math.cos(ry), s = Math.sin(ry), b = this.nv, P = o.P, N = o.N, U = o.U;
    for (let i = 0, k = 0; i < o.nv; i++, k += 3) { const a = P[k] * sx, d = P[k + 2] * sz, na = N[k] / sx, nd = N[k + 2] / sz; this.v(x + a * c + d * s, y + P[k + 1] * sy, z - a * s + d * c, na * c + nd * s, N[k + 1] / sy, -na * s + nd * c, U[i * 2], U[i * 2 + 1]); }
    for (let i = 0; i < o.ni; i++) this.I[this.ni++] = o.I[i] + b;
  }
  absorb(o) { this.room(o.nv, o.ni); this.P.set(o.P.subarray(0, o.nv * 3), this.nv * 3); this.N.set(o.N.subarray(0, o.nv * 3), this.nv * 3); this.U.set(o.U.subarray(0, o.nv * 2), this.nv * 2); for (let i = 0, b = this.nv; i < o.ni; i++) this.I[this.ni++] = o.I[i] + b; this.nv += o.nv; }
  geometry() {
    const g = new THREE.BufferGeometry(), n = this.nv; g.setAttribute('position', new THREE.BufferAttribute(this.P.slice(0, n * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(this.N.slice(0, n * 3), 3)); g.setAttribute('uv', new THREE.BufferAttribute(this.U.slice(0, n * 2), 2));
    g.setIndex(new THREE.BufferAttribute(n > 65535 ? this.I.slice(0, this.ni) : new Uint16Array(this.I.subarray(0, this.ni)), 1)); return g;
  }
}
const CACHE = new Map();
/** A shape made once with make(malla) and stamped many times with Malla.put. */
export function stamp(key, make) { let m = CACHE.get(key); if (!m) { m = new Malla(64); make(m); CACHE.set(key, m); } return m; }

// ───────────────────────────── profiles ─────────────────────────────
// A profile is a line of points [a, b]; to the right of its travel is the air. It comes back as corners { a, b, na, nb, s }: s runs along it.
// Every corner of the line is taken off by a small bevel whose two sides keep the normals of their faces: light rolls over it as over a round edge.
const RAD40 = Math.cos(40 * Math.PI / 180);
/** Mouldings: steps stay straight; slanting stretches become the curves they stand for (an ogee when long, a quarter round when short). */
export function moulded(prof, r, sub) {
  const P = []; let n = prof.length;
  for (let i = 0; i < n; i++) {
    const p = prof[i], q = prof[i + 1]; P.push([p[0], p[1], 0]); if (!q) break; const da = q[0] - p[0], db = q[1] - p[1], l = Math.hypot(da, db);
    if (sub < 2 || Math.abs(da) < 0.02 || Math.abs(db) < 0.02 || l > 0.6 || da < 0) continue;       // sloping tops (they come back to the wall) stay flat
    const ogee = l > 0.075; for (let k = 1; k < sub; k++) { const t = k / sub; let u, v; if (ogee) { u = t - Math.sin(TAU * t) / TAU * 0.85; v = t; } else { u = Math.sin(t * Math.PI / 2); v = 1 - Math.cos(t * Math.PI / 2); } P.push([p[0] + da * u, p[1] + db * v, 1]); }
  }
  return rounded(P, r);
}
/** Turned things: the points are joined by a smooth line, except where it breaks sharply. */
export function turned(prof, r, sub, hard = null, step = 0) {   // hard: corners that are meant sharp however little they bend; step: no stretch is cut shorter than this
  const n = prof.length, dir = i => { const a = prof[i], b = prof[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; }, P = [];
  const soft = i => { if (i <= 0 || i >= n - 1 || hard?.has(i)) return false; const a = dir(i - 1), b = dir(i); return a[0] * b[0] + a[1] * b[1] > 0.64; };
  for (let i = 0; i < n; i++) {
    P.push([prof[i][0], prof[i][1], soft(i) ? 1 : 0]); if (i === n - 1) break; if (!soft(i) && !soft(i + 1)) continue;
    const p1 = prof[i], p2 = prof[i + 1], p0 = soft(i) ? prof[i - 1] : [2 * p1[0] - p2[0], 2 * p1[1] - p2[1]], p3 = soft(i + 1) ? prof[i + 2] : [2 * p2[0] - p1[0], 2 * p2[1] - p1[1]];
    const m = step ? Math.min(sub, Math.max(1, Math.round(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / step))) : sub; for (let k = 1; k < m; k++) { const t = k / m, t2 = t * t, t3 = t2 * t, f = c => 0.5 * (2 * p1[c] + (p2[c] - p0[c]) * t + (2 * p0[c] - 5 * p1[c] + 4 * p2[c] - p3[c]) * t2 + (3 * p1[c] - p0[c] - 3 * p2[c] + p3[c]) * t3); P.push([Math.max(0, f(0)), f(1), 1]); }
  }
  return rounded(P, r);
}
function rounded(P, r) { // P: [a, b, soft]. Normal of a stretch (da, db): (db, -da)
  const Q_ = P.filter((p, i) => !i || Math.hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1]) > 1e-5), n = Q_.length, D = [], L = [], out = []; let s = 0;
  for (let i = 0; i < n - 1; i++) { const da = Q_[i + 1][0] - Q_[i][0], db = Q_[i + 1][1] - Q_[i][1], l = Math.hypot(da, db); D.push([da / l, db / l]); L.push(l); }
  for (let i = 0; i < n; i++) {
    const p = Q_[i], a = D[i - 1], b = D[i]; if (i) s += L[i - 1];
    if (!a || !b) { const d = a ?? b; out.push({ a: p[0], b: p[1], na: d[1], nb: -d[0], s, k: 0 }); continue; }
    const c = a[0] * b[0] + a[1] * b[1];
    if (p[2] && c > 0.5 || c > 0.985) { out.push({ a: p[0], b: p[1], na: a[1] + b[1], nb: -a[0] - b[0], s, k: 0 }); continue; }
    const q = Math.min(r, L[i - 1] * 0.4, L[i] * 0.4); if (q < 3e-4) { out.push({ a: p[0], b: p[1], na: a[1] + b[1], nb: -a[0] - b[0], s, k: 0 }); continue; } const out_ = a[0] * b[1] - a[1] * b[0] > 0 ? 1 : -1;   // 1: the edge sticks out, and may chip
    out.push({ a: p[0] - a[0] * q, b: p[1] - a[1] * q, na: a[1], nb: -a[0], s: s - q, k: out_, c: i, da: -a[0], db: -a[1], m: L[i - 1] * 0.42 - q }, { a: p[0] + b[0] * q, b: p[1] + b[1] * q, na: b[1], nb: -b[0], s: s + q, k: out_, c: i, da: b[0], db: b[1], m: L[i] * 0.42 - q });
  }
  return out;
}

// ───────────────────────────── the builder ─────────────────────────────
/** The kit's Builder with every hand of it made finer. Given the class, gives back a class (kit.js imports this file, not the other way). */
export function finer(Builder) {
  return class Fine extends Builder {
    constructor() { super(); this.fino = true; this.far = 0; }          // far: 1 for what is only seen from across a street
    _b(mat) { let b = this.buf.get(mat); if (!b) this.buf.set(mat, b = new Malla()); b.e = this.m.elements; return b; }
    /** 2 at hand, 1 above the head or across the street, 0 high up. */
    near(y) { const h = this.m.elements[13] + y + this.far * 0.5, u = Q.detail >= 5 ? 1.3 : 1; if (half()) return h < 3.05 ? 1 : 0; return h < 3.05 * u ? 2 : h < 6.6 * u ? 1 : 0; }
    absorb(o) { for (const [k, s] of o.buf) this._b(k).absorb(s); this.tris += o.tris; this.colliders.push(...o.colliders); this.lights.push(...o.lights); }
    mesh(mat, g, x, y, z, s = 1, ry = 0) { const a = g.attributes, i = g.index.array; this._b(mat).put({ P: a.position.array, N: a.normal.array, U: a.uv.array, I: i, nv: a.position.count, ni: i.length }, x, y, z, s, s, s, ry); }
    poly(mat, P, N, U) {
      const b = this._b(mat).room(P.length, P.length * 3); let ax = P[1][0] - P[0][0], ay = P[1][1] - P[0][1], az = P[1][2] - P[0][2], bx = P[2][0] - P[0][0], by = P[2][1] - P[0][1], bz = P[2][2] - P[0][2], nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx;
      if (nx * nx + ny * ny + nz * nz < 1e-14 && P[3]) { ax = bx; ay = by; az = bz; bx = P[3][0] - P[0][0]; by = P[3][1] - P[0][1]; bz = P[3][2] - P[0][2]; nx = ay * bz - az * by; ny = az * bx - ax * bz; nz = ax * by - ay * bx; }
      const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l; let tx = 1, tz = 0; if (Math.abs(ny) <= 0.999) { const k = Math.hypot(nz, nx); tx = nz / k; tz = -nx / k; } const vx = ny * tz, vy = nz * tx - nx * tz, vz = -ny * tx, base = b.nv;
      for (let i = 0; i < P.length; i++) { const p = P[i], n = N?.[i]; b.v(p[0], p[1], p[2], n ? n[0] : nx, n ? n[1] : ny, n ? n[2] : nz, U ? U[i][0] : p[0] * tx + p[2] * tz, U ? U[i][1] : p[0] * vx + p[1] * vy + p[2] * vz); }
      for (let i = 2; i < P.length; i++) b.t(base, base + i - 1, base + i); this.tris += P.length - 2;
    }
    // A box whose edges are worn round, and chipped where hands, carts and rain reach. An edge is worn only where both its faces are drawn.
    box(mat, x0, y0, z0, x1, y1, z1, skip = '') { const t = block(this, mat, x0, y0, z0, x1, y1, z1, skip); if (t < 0) super.box(mat, x0, y0, z0, x1, y1, z1, skip); else this.tris += t; }
    // A moulding with its real profile: fillets, quarter rounds and ogees, edges knocked here and there when they are low enough.
    mould(mat, x0, x1, prof, caps = true) {
      const y = prof[0][1], n = this.near(y); if (!n && (this.far || half())) return super.mould(mat, x0, x1, prof, caps);
      const F = moulded(prof, wear(mat) * 0.6, n === 2 ? Math.round(5 * K()) : 3), b = this._b(mat), L = x1 - x0, chip = n === 2 && L > 0.3 ? CHIP[mat] ?? 0 : 0, nx = chip ? clamp(Math.round(L / ((Q.detail >= 5 ? 0.12 : 0.2) * (1 + this.far))), 1, 60) : 1, np = F.length, base = b.nv, e = this.m.elements, i0 = b.ni; b.room((nx + 1) * np, nx * np * 6);
      for (let i = 0; i <= nx; i++) { const end = i === 0 || i === nx, X = x0 + L * (end ? i : i + (dice(i, L, y) - 0.5) * 0.6) / nx, sway = end ? 0 : (dice(X, y, e[12] + e[14]) - 0.5) * 0.0024 * chip;
        for (let j = 0; j < np; j++) { const p = F[j]; let a = p.a + p.na * sway, c = p.b + p.nb * sway; if (chip && !end && p.k > 0) { const h = dice(X + e[12], p.c + y, e[14]); if (h > 1 - 0.14 * chip) { const w = Math.min(p.m, 0.012 * (0.3 + h * 37 % 1)); a += p.da * w; c += p.db * w; } } b.v(X, c, a, 0, p.nb, p.na, X, prof[0][1] + p.s); } }
      for (let i = 0; i < nx; i++) for (let j = 0; j < np - 1; j++) { const a = base + i * np + j; b.q(a, a + np, a + np + 1, a + 1); }
      if (caps) { const zw = Math.min(...prof.map(p => p[0]));
        for (const s of [-1, 1]) { const X = s < 0 ? x0 : x1; for (let j = 1; j < np; j++) { const p = F[j - 1], q = F[j]; if (Math.abs(p.b - q.b) < 1e-5 || Math.max(p.a, q.a) < zw + 1e-5) continue; b.room(4, 6); const k = b.nv; for (const [a, c] of [[p.a, p.b], [q.a, q.b], [zw, q.b], [zw, p.b]]) b.v(X, c, a, s, 0, 0, a * -s, c); if (s < 0) b.q(k, k + 1, k + 2, k + 3); else b.q(k, k + 3, k + 2, k + 1); } } }
      this.tris += (b.ni - i0) / 3;
    }
    lathe(mat, x, y, z, prof, seg = 6, smooth = true, ph = 0) {
      const n = this.near(y); if (seg === 4 && !smooth || !n && half()) return super.lathe(mat, x, y, z, prof, seg, smooth, ph);        // four sides are meant: a lamp, a square foot
      const R = Math.max(...prof.map(p => p[0])), clay = mat === 'barro'; this.tris += turn(this._b(mat), x, y, z, prof, { sides: sides(R, n - this.far), sub: n === 2 ? Math.round(3 * K()) : 1, r: n - this.far > 1 ? Math.min(0.006, R * 0.12, wear(mat)) : 0, ph, u: TAU * prof[1][0] * (clay ? 0.12 : 1), u0: clay ? 0.1 : 0, vk: clay ? 0.12 : 1, clay });
    }
    bar(mat, x, y0, y1, z, s = 0.018, out) { if (half() && !this.near(y0)) return super.bar(mat, x, y0, y1, z, s, out); const n = this.near(y0) - this.far, k = n === 2 ? Q.detail >= 5 ? 10 : 8 : n === 1 ? 6 : 5, b = this._b(mat).room(k * 2 + 2, k * 6), r = s * 0.5, i = b.nv; for (let j = 0; j <= k; j++) { const a = j / k * TAU, c = Math.sin(a), d = Math.cos(a); b.v(x + c * r, y0, z + d * r, c, 0, d, a * r, y0); b.v(x + c * r, y1, z + d * r, c, 0, d, a * r, y1); } for (let j = 0; j < k; j++) { const a = i + j * 2; b.q(a, a + 2, a + 3, a + 1); } this.tris += k * 2; }
    // a cast knot: collar, bead, collar
    knot(mat, x, y, z, r = 0.024, h = 0.05) {
      if (half() && !this.near(y)) return super.knot(mat, x, y, z, r, h); const n = this.near(y) - this.far * 2, s = stamp('knot' + n + Q.detail, m => turn(m, 0, 0, 0, n === 2 ? [[0.42, -0.92], [0.66, -0.82], [0.44, -0.62], [0.8, -0.36], [1, 0], [0.8, 0.36], [0.44, 0.62], [0.66, 0.82], [0.42, 0.92]] : n === 1 ? [[0.4, -0.8], [0.75, -0.42], [1, 0], [0.75, 0.42], [0.4, 0.8]] : [[0.4, -0.8], [1, 0], [0.4, 0.8]], { sides: n === 2 ? Math.round(8 * Math.sqrt(K())) : n === 1 ? 6 : 5, sub: 1, r: 0, u: 1, vk: 1 })); this._b(mat).put(s, x, y, z, r, h * 0.62, r); this.tris += s.ni / 3;
    }
    // Forged strap following points in the XY plane: a round-shouldered bar, with an eye where it curls up on itself.
    ribbon(mat, pts, z, w = 0.02, two) {
      if (half() && !this.near(pts[0][1])) return super.ribbon(mat, pts, z, w, two); const Z = pts[pts.length - 1], n = this.near(pts[0][1]) - this.far, p = flow(pts, n >= 1 ? n === 2 ? Math.round(2.2 * K()) : Math.hypot(Z[0] - pts[0][0], Z[1] - pts[0][1]) < w ? 1 : 2 : 1), b = this._b(mat), i0 = b.ni; tube(b, p.map(q => [q[0], q[1], z]), w * 0.4, Math.max(0.0045, w * 0.3), n === 2 ? Q.detail >= 5 ? 8 : 6 : n === 1 ? 4 : 3);
      let t = 0; for (let i = 2; i < pts.length; i++) { const a = Math.atan2(pts[i - 1][1] - pts[i - 2][1], pts[i - 1][0] - pts[i - 2][0]), c = Math.atan2(pts[i][1] - pts[i - 1][1], pts[i][0] - pts[i - 1][0]); let d = c - a; d -= TAU * Math.round(d / TAU); t += d; }
      const E = pts[pts.length - 1], closed = Math.hypot(E[0] - pts[0][0], E[1] - pts[0][1]) < w; if (Math.abs(t) > 3.6 && !closed && n > 0) b.put(stamp('eye', m => ball(m, 0, 0, 0, 1, 1, 0.8, 8, 5)), E[0], E[1], z, w * 0.72);
      this.tris += (b.ni - i0) / 3;
    }
    build(M, name) {
      const g = new THREE.Group(); g.name = name;
      for (const [mat, b] of this.buf) { if (!b.ni) continue; const geo = b.geometry(); if (colours(M[mat])) geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(b.nv * 3).fill(1), 3)); const m = new THREE.Mesh(geo, M[mat]); m.name = `${name}_${mat}`; m.castShadow = m.receiveShadow = true; g.add(m); }
      g.userData.colliders = this.colliders; g.userData.lights = this.lights; g.userData.anchors = {}; return g;
    }
  };
}

// Where the joints of the painted ashlar lie, in metres from the foot of its picture (assets/mat/piedra.webp: six courses in 2.4 m).
const COURSE = { piedra: [2.4, 0.3975, 0.8286, 1.2174, 1.5925, 1.986, 2.4] }; COURSE.piedraHumeda = COURSE.piedra;
/** The upright edge of ashlar is not one edge: each stone has its own, more or less worn, and gives way at the joint. T, W: places along it and how much is worn there. */
function courses(T, W, [per, ...J], lim, r, end, x, z) {
  const t0 = T[0], mod = y => ((y % per) + per) % per, stone = y => { const m = mod(y); let i = 0; while (m > J[i]) i++; return Math.floor(y / per) * 7 + i; }, near = y => { const m = mod(y); return Math.min(m, ...J.map(j => Math.abs(m - j))); };
  const P = []; T.forEach((t, i) => { if (!i) P.push([t, W[0]]); else if (near(t) > 0.035) P.push([t, W[i] * (0.75 + 0.9 * dice(stone(t), x, z))]); });
  for (let k = Math.floor(t0 / per); k * per < end; k++) for (const j of J) { const y = k * per + j; if (y < t0 + 0.05 || y > end - 0.05) continue; const a = r * (0.8 + 0.5 * dice(y, x, z)), b = dice(z, y, x) > 0.72 ? 1.6 * r : 0; P.push([y - 0.026, a + b], [y - 0.007, r * 1.9 + b * 0.5], [y, r * 2.5], [y + 0.007, r * 1.9], [y + 0.026, a]); }
  P.sort((p, q) => p[0] - q[0]); T.length = W.length = 0; for (const [t, w] of P) { T.push(t); W.push(Math.min(lim, w)); }
}

/** A box with its edges worn, for any builder that has near(y), _b(mat) and m. Gives back its triangles, or -1 when it is not worth it (too thin, too far). */
export function block(self, mat, x0, y0, z0, x1, y1, z1, skip = '') {
  const lo = [x0, y0, z0], hi = [x1, y1, z1], F = [[!skip.includes('l'), !skip.includes('r')], [!skip.includes('u'), !skip.includes('t')], [!skip.includes('b'), !skip.includes('f')]], n = self.near((y0 + y1) / 2 - (y1 - y0) * 0.3, (x0 + x1) / 2, (z0 + z1) / 2); let r = n ? wear(mat) : 0, lim = 1;
  for (let d = 0; d < 3; d++) { const s = hi[d] - lo[d]; if (s < 1e-6) return -1; lim = Math.min(lim, s * (F[d][0] && F[d][1] ? 0.3 : 0.45)); } r = Math.min(r, lim);
  if (r < 0.0009) return -1;
  const b = self._b(mat), E = [], e = self.m.elements, chip = n === 2 ? CHIP[mat] ?? 0 : 0, step = (Q.detail >= 5 ? 0.09 : 0.14) * (1 + 0.8 * self.far), i0 = b.ni;
  // cover(x, y, z): is that point inside something else? Where the edge runs on into another box in the same plane, or under the floor, there is no edge to wear.
  const cover = self.cover, bare = (at, p, s, q, t, o = 0.014) => { const B = at[p], C = at[q]; at[p] = B + (s ? o : -o); at[q] = C - (t ? o : -o); let h = cover(at[0], at[1], at[2]); if (!h) { at[p] = B - (s ? o : -o); at[q] = C + (t ? o : -o); h = cover(at[0], at[1], at[2]); } at[p] = B; at[q] = C; return h; };
  const CR = [r, r, r, r, r, r, r, r]; if (cover) for (let c = 0; c < 8; c++) { const s = [c >> 2, c >> 1 & 1, c & 1], P = s.map((v, i) => (v ? hi[i] : lo[i]) - (v ? 0.012 : -0.012)); for (let i = 0; i < 3; i++) { const k = P[i]; P[i] = (s[i] ? hi[i] + 0.012 : lo[i] - 0.012); if (cover(P[0], P[1], P[2])) CR[c] = 0.0006; P[i] = k; } }
  const cr = (d, v, p, s, q, t) => CR[(d === 0 ? v : p === 0 ? s : t) * 4 + (d === 1 ? v : p === 1 ? s : t) * 2 + (d === 2 ? v : p === 2 ? s : t)];
  // the 12 edges: along axis d, between the faces (d+1, s) and (d+2, t). T: places along it, W: how much is worn there
  for (let d = 0; d < 3; d++) for (let s = 0; s < 2; s++) for (let t = 0; t < 2; t++) {
    const p = (d + 1) % 3, q = (d + 2) % 3; if (!F[p][s] || !F[q][t]) { E.push(null); continue; }
    const r0 = cr(d, 0, p, s, q, t), r1 = cr(d, 1, p, s, q, t), a = lo[d] + (F[d][0] ? r0 : 0), c = hi[d] - (F[d][1] ? r1 : 0), T = [a], W = [r0], L = c - a, at = [0, 0, 0]; at[p] = s ? hi[p] : lo[p]; at[q] = t ? hi[q] : lo[q];
    if (chip && L > 0.16) { const k = Math.min(70, Math.round(L / step)); for (let i = 1; i < k; i++) { at[d] = a + L * (i + (dice(i, s * 7 + t * 3 + d, L) - 0.5) * 0.7) / k; const X = e[0] * at[0] + e[4] * at[1] + e[8] * at[2] + e[12], Y = e[1] * at[0] + e[5] * at[1] + e[9] * at[2] + e[13], Z = e[2] * at[0] + e[6] * at[1] + e[10] * at[2] + e[14], g = clamp((3.4 - Y) / 2.2, 0.15, 1), h = dice(X, Y, Z); T.push(at[d]); W.push(Math.min(lim, r * (0.65 + 0.7 * dice(Z, X, Y) + (h > 1 - 0.16 * chip * g ? 1 + 2.6 * chip * dice(Y, Z, X) : 0)))); } }
    if (d === 1 && chip === 1 && L > 0.3 && COURSE[mat]) courses(T, W, COURSE[mat], lim, r, c, at[p] + e[12], at[q] + e[14]);
    if (cover) { if (T.length < 2 && L > 0.1) for (const f of L > 1 ? [0.03, 0.25, 0.5, 0.75, 0.97] : [0.08, 0.5, 0.92]) { T.push(a + L * f); W.push(r); } for (let i = 1; i < T.length; i++) { at[d] = T[i]; if (bare(at, p, s, q, t)) W[i] = 0.0006; } }
    T.push(c); W.push(r1); E.push([T, W]);
  }
  let us = 1, vs = 1; const sx = hi[0] - lo[0], sy = hi[1] - lo[1], sz = hi[2] - lo[2], wood = self.grain !== false && (mat === 'madera' || mat === 'maderaClara'), lie = [wood && sz > sy * 2, wood && sx > sz * 1.4, wood && sx > sy * 2]; // the grain of the wood follows the length of the piece
  const V = (d, s, x, y, z, m) => { const k = s ? 1 : -1, u = m === 1 ? x : m === 0 ? -z * us : x * us, v = m === 1 ? z * vs : y; return b.v(x, y, z, d === 0 ? k : 0, d === 1 ? k : 0, d === 2 ? k : 0, lie[m] ? v : u, lie[m] ? -u : v); };
  const uv = (d, s) => { us = self.asBox ? d === 0 ? -1 : 1 : s ? 1 : -1; vs = self.asBox ? 1 : s ? -1 : 1; return d; }, pt = [0, 0, 0];
  for (let d = 0; d < 3; d++) for (let s = 0; s < 2; s++) if (F[d][s]) { // the faces
    const p = (d + 1) % 3, q = (d + 2) % 3, m = uv(d, s), O = [], ip = [F[p][0] ? r : 0, F[p][1] ? r : 0], iq = [F[q][0] ? r : 0, F[q][1] ? r : 0], C = (a, c) => O.push(a, c);
    // round the face: along q = lo, p = hi, q = hi, p = lo
    const eq = t => E[p * 4 + (t ? 1 : 0) * 2 + s], ep = t => E[q * 4 + s * 2 + (t ? 1 : 0)]; // edge along p between (q, t) and (d, s); edge along q between (d, s) and (p, t)
    let g = eq(0); if (g) for (let i = 0; i < g[0].length - 1; i++) C(g[0][i], lo[q] + g[1][i]); else C(lo[p] + ip[0], lo[q]);
    g = ep(1); if (g) for (let i = 0; i < g[0].length - 1; i++) C(hi[p] - g[1][i], g[0][i]); else C(hi[p], lo[q] + iq[0]);
    g = eq(1); if (g) for (let i = g[0].length - 1; i > 0; i--) C(g[0][i], hi[q] - g[1][i]); else C(hi[p] - ip[1], hi[q]);
    g = ep(0); if (g) for (let i = g[0].length - 1; i > 0; i--) C(lo[p] + g[1][i], g[0][i]); else C(lo[p], hi[q] - iq[1]);
    const k = O.length / 2, base = b.nv, many = k > 4; b.room(k + 1, k * 3); pt[d] = s ? hi[d] : lo[d];
    for (let i = 0; i < k; i++) { pt[p] = O[i * 2]; pt[q] = O[i * 2 + 1]; V(d, s, pt[0], pt[1], pt[2], m); }
    if (!many) { if (s) b.q(base, base + 1, base + 2, base + 3); else b.q(base, base + 3, base + 2, base + 1); }
    else { pt[p] = (lo[p] + hi[p]) / 2; pt[q] = (lo[q] + hi[q]) / 2; const c = V(d, s, pt[0], pt[1], pt[2], m); for (let i = 0; i < k; i++) { const j = (i + 1) % k; if (s) b.t(c, base + i, base + j); else b.t(c, base + j, base + i); } }
  }
  const P3 = (d, s, p, a, q, c) => { pt[d] = s ? hi[d] : lo[d]; pt[p] = a; pt[q] = c; return pt; };
  for (let d = 0; d < 3; d++) for (let s = 0; s < 2; s++) for (let t = 0; t < 2; t++) { // the worn strips; their drawing follows the upright face
    const g = E[d * 4 + s * 2 + t]; if (!g) continue; const p = (d + 1) % 3, q = (d + 2) % 3, [T, W] = g, k = T.length, base = b.nv, m = p === 1 ? uv(q, t) : uv(p, s); b.room(k * 2, k * 6);
    for (let i = 0; i < k; i++) { let z = P3(p, s, d, T[i], q, t ? hi[q] - W[i] : lo[q] + W[i]); V(p, s, z[0], z[1], z[2], m); z = P3(q, t, d, T[i], p, s ? hi[p] - W[i] : lo[p] + W[i]); V(q, t, z[0], z[1], z[2], m); }
    const f = s === t; for (let i = 0; i < k - 1; i++) { const a = base + i * 2; if (f) b.q(a, a + 1, a + 3, a + 2); else b.q(a, a + 2, a + 3, a + 1); }
  }
  for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) for (let k = 0; k < 2; k++) if (F[0][i] && F[1][j] && F[2][k]) { // and the corners
    b.room(3, 3); const r = CR[i * 4 + j * 2 + k], X = i ? hi[0] : lo[0], Y = j ? hi[1] : lo[1], Z = k ? hi[2] : lo[2], sx = i ? -r : r, sy = j ? -r : r, sz = k ? -r : r, m = uv(2, k), a = V(0, i, X, Y + sy, Z + sz, m), c = V(1, j, X + sx, Y, Z + sz, m), d = V(2, k, X + sx, Y + sy, Z, m); if ((i ^ j ^ k) === 1) b.t(a, c, d); else b.t(a, d, c);
  }
  return (b.ni - i0) / 3;
}

// ───────────────────────────── round things ─────────────────────────────
/** How many sides a round thing of radius r has: none that can be seen from where it is seen. n: 2 near, 1, 0 far. */
export function sides(r, n = 2) { const c = TAU * r, k = Q.detail >= 5 ? 1.35 : 1; if (half() && n > 0) return Math.round(clamp(6 + c / 0.075, 7, 24)); return Math.round(n >= 2 ? clamp(5 + c / 0.055, 8, 36) * k : n === 1 ? clamp(5 + c / 0.1, 6, 22) * k : clamp(c / 0.09, 5, 14)); }
/** A profile [[r, y], ...] turned round Y at (x, y, z), into a Malla. Gives back its triangles. */
export function turn(b, x, y, z, prof, { sides: k = 12, sub = 3, r = 0.003, ph = 0, u = 1, u0 = 0, vk = 1, v0 = 0, clay = false, hard = null } = {}) {
  const F = turned(prof, r, sub, hard, Q.detail >= 5 ? 0.014 : 0.022), np = F.length, base = b.nv, t0 = b.ni; b.room((k + 1) * np, k * np * 6);
  for (let i = 0; i <= k; i++) { const a = ph + i / k * TAU, c = Math.sin(a), s = Math.cos(a); for (let j = 0; j < np; j++) { const p = F[j]; let v = p.s; if (clay) { v %= 1.6; if (v > 0.8) v = 1.6 - v; } b.v(x + c * p.a, y + p.b, z + s * p.a, c * p.na, p.nb, s * p.na, u0 + i / k * u, u0 + v0 + v * vk); } }
  for (let i = 0; i < k; i++) for (let j = 0; j < np - 1; j++) { const a = base + i * np + j; if (F[j].a > 1e-5) b.t(a, a + np, a + np + 1); if (F[j + 1].a > 1e-5) b.t(a, a + np + 1, a + 1); }
  return (b.ni - t0) / 3;
}
export function ball(b, x, y, z, rx, ry, rz, k = 10, m = 7) {
  const base = b.nv; b.room((k + 1) * (m + 1), k * m * 6); for (let i = 0; i <= m; i++) { const e = -Math.PI / 2 + Math.PI * i / m, c = Math.cos(e), s = Math.sin(e); for (let j = 0; j <= k; j++) { const a = j / k * TAU, X = Math.sin(a) * c, Z = Math.cos(a) * c; b.v(x + X * rx, y + s * ry, z + Z * rz, X / rx, s / ry, Z / rz, j / k * TAU * rx, i / m * Math.PI * ry); } }
  for (let i = 0; i < m; i++) for (let j = 0; j < k; j++) { const a = base + i * (k + 1) + j; if (i) b.t(a, a + 1, a + k + 2); if (i < m - 1) b.t(a, a + k + 2, a + k + 1); }
}
/** More points on a line of points in the plane, joined smoothly; k to a stretch. Straight lines stay as they are. */
export function flow(p, k = 3) {
  if (p.length < 3 || k < 2) return p; const o = [p[0]], n = p.length, d = p[0].length;
  for (let i = 0; i < n - 1; i++) { const p1 = p[i], p2 = p[i + 1], p0 = p[i - 1] ?? p1.map((v, c) => 2 * v - p2[c]), p3 = p[i + 2] ?? p2.map((v, c) => 2 * v - p1[c]); for (let j = 1; j <= k; j++) { const t = j / k, q = []; for (let c = 0; c < d; c++) q.push(0.5 * (2 * p1[c] + (p2[c] - p0[c]) * t + (2 * p0[c] - 5 * p1[c] + 4 * p2[c] - p3[c]) * t * t + (3 * p1[c] - p0[c] - 3 * p2[c] + p3[c]) * t * t * t)); o.push(q); } }
  return o;
}
const _T = new THREE.Vector3(), _N = new THREE.Vector3(), _B = new THREE.Vector3(), _L = new THREE.Vector3();
/** A tube along points in space, a x c in section (a: across the line in its own plane, c: along `up`), with rounded ends. */
export function tube(b, P, a, c = a, k = 8, { up = [0, 0, 1], closed = false, caps = true, taper = null, uk = 1 } = {}) {
  const n = P.length, base = b.nv; b.room(n * (k + 1) + 2, n * k * 6 + k * 6); let v = 0; _L.set(up[0], up[1], up[2]);
  for (let i = 0; i < n; i++) {
    const p = P[i], q = P[Math.min(n - 1, i + 1)] === p ? closed ? P[1] : p : P[i + 1] ?? p, o = i ? P[i - 1] : closed ? P[n - 2] : p; _T.set(q[0] - o[0], q[1] - o[1], q[2] - o[2]).normalize(); _N.crossVectors(_L, _T); if (_N.lengthSq() < 1e-6) _N.set(1, 0, 0).cross(_T); _N.normalize(); _B.crossVectors(_T, _N);
    if (i) v += Math.hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1], p[2] - P[i - 1][2]); const s = taper ? taper(i / (n - 1)) : 1;
    for (let j = 0; j <= k; j++) { const g = j / k * TAU, C = Math.cos(g), S = Math.sin(g); b.v(p[0] + (_N.x * C * a + _B.x * S * c) * s, p[1] + (_N.y * C * a + _B.y * S * c) * s, p[2] + (_N.z * C * a + _B.z * S * c) * s, _N.x * C / a + _B.x * S / c, _N.y * C / a + _B.y * S / c, _N.z * C / a + _B.z * S / c, g * a * uk, v); }
  }
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < k; j++) { const q = base + i * (k + 1) + j; b.q(q, q + 1, q + k + 2, q + k + 1); }
  if (caps && !closed) for (const [i, o, s] of [[0, 1, -1], [n - 1, n - 2, 1]]) { const p = P[i], q = P[o], l = Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) || 1, d = [(p[0] - q[0]) / l, (p[1] - q[1]) / l, (p[2] - q[2]) / l], h = Math.min(a, c) * 0.6, t = b.v(p[0] + d[0] * h, p[1] + d[1] * h, p[2] + d[2] * h, d[0], d[1], d[2], 0, 0), r = base + i * (k + 1); for (let j = 0; j < k; j++) if (s < 0) b.t(t, r + j + 1, r + j); else b.t(t, r + j, r + j + 1); }
}

// ───────────────────────────── openings ─────────────────────────────
const dirs = (p, closed) => { const n = p.length, D = []; for (let i = 0; i < n - (closed ? 0 : 1); i++) { const a = p[i], c = p[(i + 1) % n], l = Math.hypot(c[0] - a[0], c[1] - a[1]); D.push(l < 1e-5 ? null : [(c[0] - a[0]) / l, (c[1] - a[1]) / l, l]); } return D; };
/** The section of a frame round an opening: { o: outwards from the edge, d: out from the wall, no, nd }, from the inner edge round to the wall. */
function frameSection(width, proud, r, rich) {
  const L = rich && width > 0.1 && proud > 0.035 ? [[0, 0], [0, proud - 0.004], [width * 0.3, proud - 0.004], [width * 0.3 + 0.004, proud - 0.014], [width * 0.58, proud - 0.014], [width * 0.6, proud - 0.004], [width * 0.66, proud], [width * 0.78, proud * 0.94], [width * 0.92, proud * 0.66], [width, proud * 0.3], [width, 0]] : [[0, 0], [0, proud], [width, proud], [width, 0]];
  // the line runs from the inner edge outwards: its air is to the left, so turn it round and back
  return rounded(L.map(([o, d], i) => [d, o, rich && i > 5 && i < 9 ? 1 : 0]), r).map(p => ({ o: p.b, d: p.a, no: p.nb, nd: p.na, k: p.k, dq: p.db, dd: p.da, m: p.m, s: p.s }));
}
export function band(b, mat, path, width, z, proud, { bev = 0, closed = false, back = z, thin = false } = {}) {
  if (thin) proud = 0.014; let y = 1e9; for (const p of path) y = Math.min(y, p[1]); const n = b.near(y), D = dirs(path, closed), m = path.length, r = Math.min(wear(mat) * 0.75, proud * 0.4), S = frameSection(width, proud, r, n > 0 && !thin), ns = S.length, g = b._b(mat), t0 = g.ni, chip = n === 2 ? CHIP[mat] ?? 0 : 0, step = (Q.detail >= 5 ? 0.12 : 0.2) * (1 + b.far), e = b.m.elements; let v = 0; S[0].s -= z - back; S[0].d = back - z; S[ns - 1].s += z - back; S[ns - 1].d = back - z;
  for (let i = 0; i < D.length; i++) { const d = D[i]; if (!d) continue; const N = [-d[1], d[0]], A = path[i], C = path[(i + 1) % m];
    const join = q => { if (!q) return { m: N, n: N }; const M = [-q[1], q[0]], c = M[0] * N[0] + M[1] * N[1], k = Math.max(0.4, 1 + c), w = [(M[0] + N[0]) / k, (M[1] + N[1]) / k]; return { m: w, n: c > 0.8 ? w : N }; }, prev = p => { for (let j = 1; j <= D.length; j++) { const q = i - j; if (q < 0 && !closed) return null; const h = D[(q + D.length) % D.length]; if (h) return h; } return null; }, next = () => { for (let j = 1; j <= D.length; j++) { const q = i + j; if (q >= D.length && !closed) return null; const h = D[q % D.length]; if (h) return h; } return null; };
    const a = join(prev()), c = join(next()), k = chip && d[2] > 0.3 ? Math.round(d[2] / step) : 1, base = g.nv; g.room((k + 1) * ns, k * ns * 6);
    for (let q = 0; q <= k; q++) { const f = q / k, X = A[0] + (C[0] - A[0]) * f, Y = A[1] + (C[1] - A[1]) * f, end = q === 0 || q === k, w = q === 0 ? a : q === k ? c : { m: N, n: N };
      for (let j = 0; j < ns; j++) { const p = S[j]; let o = p.o, h = p.d; if (!end && p.k > 0) { const u = dice(X + e[12] + e[0], Y + (p.o > width / 2 ? 9 : 0), e[14] + e[2]); if (u > 1 - 0.13 * chip) { const l = Math.min(p.m, 0.011 * (0.4 + u * 41 % 1)); o += p.dq * l; h += p.dd * l; } } g.v(X + w.m[0] * o, Y + w.m[1] * o, z + h, w.n[0] * p.no, w.n[1] * p.no, p.nd, p.s, v + d[2] * f); } }
    for (let q = 0; q < k; q++) for (let j = 0; j < ns - 1; j++) { const s = base + q * ns + j; g.q(s, s + ns, s + ns + 1, s + 1); } v += d[2]; }
  b.tris += (g.ni - t0) / 3;
}
/** The inside faces of an opening, round where the opening is round. */
export function reveal(b, mat, path, z0, z1, closed = false) {
  const g = b._b(mat), D = dirs(path, closed), n = path.length; let u = 0;
  D.forEach((d, i) => { if (!d) return; const near = s => { const q = closed ? D[(i + s + D.length) % D.length] : D[i + s], N = [d[1], -d[0]]; if (!q) return N; const c = q[0] * d[0] + q[1] * d[1]; return c > 0.8 ? [N[0] + q[1], N[1] - q[0]] : N; }, a = path[i], c = path[(i + 1) % n], A = near(-1), C = near(1), k = g.nv; g.room(4, 6);
    g.v(a[0], a[1], z1, A[0], A[1], 0, z1, u); g.v(a[0], a[1], z0, A[0], A[1], 0, z0, u); u += d[2]; g.v(c[0], c[1], z0, C[0], C[1], 0, z0, u); g.v(c[0], c[1], z1, C[0], C[1], 0, z1, u); g.q(k, k + 1, k + 2, k + 3); b.tris += 2; });
}
/** An edge with no frame: the plaster turns into the opening round a worn lip. The wall's hole must be `path` moved out by r. */
export function lip(b, mat, path, z, r, closed = false, s = 1) {
  const g = b._b(mat), D = dirs(path, closed), n = path.length, k = Q.detail >= 5 ? 4 : 3; let u = 0; const e = b.m.elements, st = Q.detail >= 5 ? 0.08 : 0.13;
  D.forEach((d, i) => { if (!d) return; const N = [-d[1], d[0]], at = q => { if (!q) return N; const M = [-q[1], q[0]], c = M[0] * N[0] + M[1] * N[1], h = Math.max(0.4, 1 + c); return [(M[0] + N[0]) / h, (M[1] + N[1]) / h]; }, A = at(closed ? D[(i - 1 + D.length) % D.length] : D[i - 1]), C = at(closed ? D[(i + 1) % D.length] : D[i + 1]), a = path[i], c = path[(i + 1) % n], m = d[2] > 0.3 && a[1] + c[1] < 7 ? Math.round(d[2] / st) : 1, base = g.nv; g.room((m + 1) * (k + 1), m * k * 6);
    for (let q = 0; q <= m; q++) { const f = q / m, w = q === 0 ? A : q === m ? C : N, X = a[0] + (c[0] - a[0]) * f, Y = a[1] + (c[1] - a[1]) * f, h = q && q < m ? dice(X + e[12], Y, e[14] + z) : 0, dent = h > 0.86 ? 0.45 : 0; for (let j = 0; j <= k; j++) { const t = j / k * Math.PI / 2, o = r * (1 - Math.cos(t)), y = r * (1 - Math.sin(t)), G = dent * Math.sin(t * 2) * r * 0.6; g.v(X + w[0] * (o + G), Y + w[1] * (o + G), z - s * (y + G), -N[0] * Math.cos(t), -N[1] * Math.cos(t), s * Math.sin(t), z - y + o, u + d[2] * f); } }
    for (let q = 0; q < m; q++) for (let j = 0; j < k; j++) { const o = base + q * (k + 1) + j; if (s > 0) g.q(o, o + k + 1, o + k + 2, o + 1); else g.q(o, o + 1, o + k + 2, o + k + 1); } b.tris += m * k * 2; u += d[2]; });
}
/** The worn edge of a board or a leaf: from the side of the outline `path` (counter-clockwise, closed) to its face at z, which starts r further in. s: which way it looks. */
export function rim(b, mat, path, z, r, s = 1) {
  const g = b._b(mat), D = dirs(path, true), n = path.length; let u = 0;
  D.forEach((d, i) => { if (!d) return; const N = [d[1], -d[0]], at = q => { const M = q ? [q[1], -q[0]] : N, c = M[0] * N[0] + M[1] * N[1], h = Math.max(0.4, 1 + c); return { m: [(M[0] + N[0]) / h, (M[1] + N[1]) / h], n: c > 0.8 ? [M[0] + N[0], M[1] + N[1]] : N }; }, A = at(D[(i - 1 + n) % n]), C = at(D[(i + 1) % n]), a = path[i], c = path[(i + 1) % n], k = g.nv; g.room(4, 6);
    g.v(a[0], a[1], z - s * r, A.n[0], A.n[1], 0, 0, u); g.v(c[0], c[1], z - s * r, C.n[0], C.n[1], 0, 0, u + d[2]); g.v(c[0] - C.m[0] * r, c[1] - C.m[1] * r, z, 0, 0, s, r * 1.4, u + d[2]); g.v(a[0] - A.m[0] * r, a[1] - A.m[1] * r, z, 0, 0, s, r * 1.4, u); if (s > 0) g.q(k, k + 1, k + 2, k + 3); else g.q(k, k + 3, k + 2, k + 1); u += d[2]; b.tris += 2; });
}
/** A leaf of the joiner's sheet with its real relief (R: M.relieve[cell]) over the box x0..x1, y0..y1 in the plane z. s: which way it looks; flip: mirrored; arch: its head is a half circle; n: how near. */
export function relief(b, R, cell, x0, x1, y0, y1, z, s, flip, arch, n, lock = null) {   // lock: [x, y] of a plate nailed over it, no stud under that
  const { P, I } = (Q.detail >= 5 ? n >= 2 ? R.f : n === 1 ? R.m : R.l : n >= 2 ? R.m : R.l), g = b._b('puertas'), nv = P.length / 3, k = g.nv, W = x1 - x0, H = y1 - y0, X = cell % 4, Y = cell >> 2, e = 0.003, mirror = (s > 0) === flip, r = W / 2, cy = y1 - r, cx = (x0 + x1) / 2; g.room(nv, I.length);
  for (let i = 0; i < nv; i++) { let u = P[i * 3], v = P[i * 3 + 1] / 2, h = P[i * 3 + 2], x = x0 + (mirror ? 1 - u : u) * W, y = y0 + v * H; if (lock && Math.abs(x - lock[0]) < 0.085 && Math.abs(y - lock[1]) < 0.13) h = Math.min(h, 0.001); if (arch && y > cy) { const d = Math.hypot(x - cx, y - cy); if (d > r) { x = cx + (x - cx) / d * r; y = cy + (y - cy) / d * r; h = -0.012; u = (x - x0) / W; if (mirror) u = 1 - u; v = (y - y0) / H; } } g.v(x, y, z + s * h, 0, 0, s, (X + e + u * (1 - 2 * e)) / 4, (Y + e / 2 + v * (1 - e)) / 2); }
  for (let i = 0; i < I.length; i += 3) if (flip) g.t(k + I[i], k + I[i + 2], k + I[i + 1]); else g.t(k + I[i], k + I[i + 1], k + I[i + 2]); b.tris += I.length / 3;
}
/** The round head of a nail on a face that looks to s (along z). */
export function stud(b, mat, x, y, z, s, r, h = r * 0.7) { const k = Math.round(9 * K()), g = b._b(mat), base = g.nv, m = 3; g.room((k + 1) * m + 1, k * (m * 2 - 1) * 3); for (let i = 0; i < m; i++) { const t = i / m * Math.PI / 2, c = Math.cos(t), S = Math.sin(t); for (let j = 0; j <= k; j++) { const a = j / k * TAU; g.v(x + Math.cos(a) * c * r, y + Math.sin(a) * c * r, z + s * S * h, Math.cos(a) * c, Math.sin(a) * c, s * (S + 0.15), x + Math.cos(a) * c * r, y + Math.sin(a) * c * r); } } const top = g.v(x, y, z + s * h, 0, 0, s, x, y);
  for (let i = 0; i < m; i++) for (let j = 0; j < k; j++) { const a = base + i * (k + 1) + j; if (i < m - 1) { if (s > 0) g.q(a, a + 1, a + k + 2, a + k + 1); else g.q(a, a + k + 1, a + k + 2, a + 1); } else if (s > 0) g.t(a, a + 1, top); else g.t(a, top, a + 1); } b.tris += k * (m * 2 - 1); }
/** Upright edge between two walls: at (x, z) meets a front that looks to +Z and a side that looks to sx; from y0 to y1, round and chipped. */
export function corner(b, mat, x, z, y0, y1, sx, r) {
  const n = b.near(y0), k = n === 2 ? Q.detail >= 5 ? 5 : 3 : 2, g = b._b(mat), e = b.m.elements, Y = [y0], top = Math.min(y1, 3.1 - e[13]), st = (Q.detail >= 5 ? 0.07 : 0.11) * (1 + 0.6 * b.far); if (CHIP[mat] && n === 2) for (let y = y0 + st; y < top - 0.05; y += st * (0.7 + 0.6 * dice(y, x, z + e[12]))) Y.push(y); Y.push(y1);
  const base = g.nv, m = k + 1, cx = x - sx * r, cz = z - r; g.room(Y.length * m, Y.length * k * 6);
  Y.forEach((y, i) => { const h = i && i < Y.length - 1 ? dice(x + e[12], y + e[13], z + e[14]) : 0, g2 = clamp((3 - y) / 2, 0.2, 1), dent = h > 1 - 0.2 * g2 ? r * (0.25 + 0.5 * dice(y, h, x)) : i && i < Y.length - 1 ? r * 0.12 * dice(h, y, z) : 0; for (let j = 0; j <= k; j++) { const t = j / k * Math.PI / 2, C = Math.cos(t), S = Math.sin(t), w = r - dent * Math.sin(t * 2), out = j === 0 || j === k ? 0.0015 : 0; g.v(cx + sx * (w * C - (j === k ? out : 0)), y, cz + w * S - (j === 0 ? out : 0), sx * C, 0, S, sx > 0 ? x + (1 - S) * r * 0 + r * (1 - t) : x - r * (1 - t), y); } });
  for (let i = 0; i < Y.length - 1; i++) for (let j = 0; j < k; j++) { const a = base + i * m + j; if (sx > 0) g.q(a, a + m, a + m + 1, a + 1); else g.q(a, a + 1, a + m + 1, a + m); } b.tris += (Y.length - 1) * k * 2;
}

// ───────────────────────────── roofs ─────────────────────────────
/** Round clay tiles running down a slope from A = [y, z] to B = [y, z] (B is the eave): covers over channels, thick at the lip, each laid by hand. */
export function tiles(b, x0, x1, A, B, per = 0.29, cap = 'cal', cut = null) {   // cut(x): how far down the slope the line at x runs, where a valley crosses it
  const n = Math.max(1, Math.round((x1 - x0) / per)), p = (x1 - x0) / n, dy = B[0] - A[0], dz = B[1] - A[1], l = Math.hypot(dy, dz), s = Math.sign(dz) || 1, ty = dy / l, tz = dz / l, ny = Math.abs(tz), nz = -ty * s, lod = b.near(B[0]) - b.far, g = b._b('teja'), t0 = g.ni, rows = Math.max(1, Math.round(l / 0.36)), k = lod >= 2 ? Math.round(8 * Math.sqrt(K())) : lod === 1 ? 6 : 4, th = 0.016, e = b.m.elements;
  // the frame of the slope: x along the eave, d down the slope from A, h out of it
  const at = (x, d, h, a, c, w, u, v) => g.v(x, A[0] + ty * d + ny * h, A[1] + tz * d + nz * h, a, ny * c + ty * w, nz * c + tz * w, u, v), flip = s < 0;
  const half = (X, d0, d1, r0, r1, h0, h1, up, o) => { // half a cone: up a cover, else a channel; r0, h0 at the upper end
    const i = g.nv; g.room((k + 1) * 2, k * 6); for (let j = 0; j <= k; j++) { const t = Math.PI * (j / k), c = -Math.cos(t), q = Math.sin(t) * (up ? 1 : -1); at(X + c * r0, d0, h0 + q * r0 * 0.82, up ? c : -c, up ? q : -q, 0, o + c * r0, d0); at(X + c * r1, d1, h1 + q * r1 * 0.82, up ? c : -c, up ? q : -q, 0, o + c * r1, d1); }
    for (let j = 0; j < k; j++) { const a = i + j * 2; if (flip) g.q(a, a + 2, a + 3, a + 1); else g.q(a, a + 1, a + 3, a + 2); }
    if (lod < 1) return; const m = g.nv; g.room((k + 1) * 4, k * 12); // the lip: its thickness, and the hollow behind it
    for (let j = 0; j <= k; j++) { const t = Math.PI * (j / k), c = -Math.cos(t), q = Math.sin(t) * (up ? 1 : -1), R = r1 - (up ? th : -th); at(X + c * r1, d1, h1 + q * r1 * 0.82, 0, 0, 1, o + c * r1, d1); at(X + c * R, d1, h1 + q * R * 0.82, 0, 0, 1, o + c * R, d1 + th); at(X + c * R, d1, h1 + q * R * 0.82, up ? -c : c, up ? -q : q, 0, o + c * R, d1); at(X + c * R, d1 - 0.09, h1 + q * R * 0.82, up ? -c : c, up ? -q : q, 0, o + c * R, d1 - 0.09); }
    for (let j = 0; j < k; j++) { const a = m + j * 4; if (flip) { g.q(a, a + 4, a + 5, a + 1); g.q(a + 2, a + 6, a + 7, a + 3); } else { g.q(a, a + 1, a + 5, a + 4); g.q(a + 2, a + 3, a + 7, a + 6); } }
  };
  const w = p * 0.36, L = l / rows;
  for (let i = 0; i <= n; i++) for (let q = 0; q < rows; q++) { const f = (a, c) => dice(i * 1.7 + a + e[12], q * 2.3 + c + x0, e[14] + B[1]) - 0.5, d0 = Math.max(0, q * L - 0.05), X = x0 + (i + 0.5) * p + f(3, 1) * 0.012, end = cut ? cut(X) : 1e9, d1 = Math.min(end, (q + 1) * L + f(1, 2) * 0.03), o = X + Math.floor(dice(i, q, x0) * 5) * 0.37;
    if (d1 <= d0 + 0.02) continue; if (i < n) half(X, d0, d1, w * 0.86, w, 0.012, 0.03 + f(5, 1) * 0.008, true, o);
    if (lod > 0 && q === rows - 1 && end > l) { const Y = clamp(x0 + i * p + f(7, 3) * 0.01, x0 + (i ? 0 : w * 0.5), x1 - (i < n ? 0 : w * 0.5)); half(Y, d0, d1 + 0.02, w * 0.74, w * 0.86, 0.045, 0.045, false, o + 0.4); } }
  { const g2 = b._b(cap), D = l - 0.05, r = w * 0.93, kk = Math.max(4, k - 2); for (let i = 0; i < n; i++) { const X = x0 + (i + 0.5) * p, c0 = g2.nv; if (cut && cut(X) < l) continue; g2.room(kk + 2, kk * 3); const V = (x, h) => g2.v(x, A[0] + ty * D + ny * h, A[1] + tz * D + nz * h, 0, ty, tz, x, h); V(X, 0); for (let j = 0; j <= kk; j++) { const t = Math.PI * j / kk; V(X - Math.cos(t) * r, 0.02 + Math.sin(t) * r * 0.8); } for (let j = 0; j < kk; j++) if (s > 0) g2.t(c0, c0 + j + 2, c0 + j + 1); else g2.t(c0, c0 + j + 1, c0 + j + 2); b.tris += kk; } }
  b.tris += (g.ni - t0) / 3;
}
/** The row that rides the ridge: half-round tiles along X, one over the next, bedded in lime. */
export function ridge(b, x0, x1, y, r = 0.1, z = 0) {
  const g = b._b('teja'), n = Math.max(1, Math.round((x1 - x0) / 0.36)), p = (x1 - x0) / n, lod = b.near(y) - b.far, k = lod >= 2 ? 8 : lod === 1 ? 6 : 4, t0 = g.ni, e = b.m.elements;
  for (let i = 0; i < n; i++) { const X = x0 + i * p, r0 = r * 0.9, r1 = r * 1.06, h = (dice(i + e[12], y, e[14]) - 0.5) * 0.012, a = g.nv; g.room((k + 1) * 4, k * 12); for (let j = 0; j <= k; j++) { const t = Math.PI * j / k, C = Math.cos(t), S = Math.sin(t), v = t * r; g.v(X, y + h + S * r0, z + C * r0, 0, S, C, X, v); g.v(X + p + 0.03, y + h + S * r1, z + C * r1, 0, S, C, X + p, v); g.v(X + p + 0.03, y + h + S * r1, z + C * r1, 1, 0, 0, X, v); g.v(X + p + 0.03, y + h + S * (r1 - 0.016), z + C * (r1 - 0.016), 1, 0, 0, X + 0.016, v); }
    for (let j = 0; j < k; j++) { const o = a + j * 4; g.q(o, o + 1, o + 5, o + 4); if (lod > 0) g.q(o + 2, o + 3, o + 7, o + 6); } }
  b.tris += (g.ni - t0) / 3;
}

// ───────────────────────────── what grows ─────────────────────────────
/** A sprig of the leaf sheet that is not flat: it curls away from the one who looks and droops at its tip. u0, v0: its cell; the rest as in kit.js. */
export function sprig(g, cell, x, y, z, nx, ny, nz, s, n, roll, up, curl = 0.28) {
  let ax = n[2], az = -n[0], l = Math.hypot(ax, az); if (l < 0.03) { ax = 1; az = 0; l = 1; } ax /= l; az /= l; const cx = n[1] * az, cy = n[2] * ax - n[0] * az, cz = -n[1] * ax, C = Math.cos(roll), S = Math.sin(roll), X = cell % 4, Y = 3 - (cell >> 2), e = 0.004, m = Q.detail >= 5 ? 3 : 2, base = g.nv, h = s / 2; g.room((m + 1) * (m + 1), m * m * 6);
  for (let j = 0; j <= m; j++) for (let i = 0; i <= m; i++) { const a = i / m * 2 - 1, c = j / m * 2 - 1, u = (a * C - c * S) * h, v = (a * S + c * C) * h, d = -curl * h * (a * a * 0.8 + c * c * 0.6) + curl * 0.35 * h, wu = 1 - 0.08 * Math.abs(c), k = 0.5 * curl; g.v(x + ax * u * wu + cx * v + n[0] * d, y + cy * v + n[1] * d, z + az * u * wu + cz * v + n[2] * d, nx + (ax * u + cx * v) / h * k, ny + up + cy * v / h * k, nz + (az * u + cz * v) / h * k, (X + e + (1 - 2 * e) * i / m) / 4, (Y + e + (1 - 2 * e) * j / m) / 4); }
  g.grid(base, m + 1, m + 1); return m * m * 2;
}

// ───────────────────────────── what grows ─────────────────────────────
// Single leaves and flowers cut out of the sheet of sprigs (assets/props/hojas, measured at 1400 px): inside their outline there is no hole, so the mesh is the leaf.
const HOJA = { clara: [302.3, 110.2, 335, 117.5, 7.6], media: [558.7, 45.4, 556.7, 14.2, 9.4], oscura: [662.5, 886.2, 693.6, 871.4, 7], bugan: [1184.8, 1003.5, 1183.5, 1039.5, 11.4] }, PX = 1400 / 2048, REDONDA = [[1280, 1190], [1202, 1326], [1358, 1326]].map(([x, y]) => [x * PX, y * PX, 67.5 * PX]),   // geranium: young leaf, full leaf, old leaf; its single flowers; a whole head
  FLOR = { rojo: [[704, 712], [828, 824]], rosa: [[192, 1224], [316, 1336]] }, CABEZA = { rojo: [[846, 748, 36], [799, 909, 38]], rosa: [[334, 1148, 36], [288, 1419, 38]] }, VERDE = [1202 * PX, 1352 * PX],
  BRACT = [[1311.3, 963.3, [[1312.6, 948.6], [1295.4, 970.6], [1325, 970.4]]], [1117.6, 795.1, [[1100, 789.4], [1131.4, 789.6], [1120.6, 812]]]], AZAHAR = [1329.4, 154.2, 10.6], su = x => x / 1400, sv = y => 1 - y / 1400;
const _a = [0, 0, 0], _b = [0, 0, 0], _c = [0, 0, 0];
function frame(d, roll) { // _a, _b across, _c along d
  let ax = d[2], az = -d[0], l = Math.hypot(ax, az); if (l < 0.03) { ax = 1; az = 0; l = 1; } ax /= l; az /= l; const bx = d[1] * az, by = d[2] * ax - d[0] * az, bz = -d[1] * ax, C = Math.cos(roll), S = Math.sin(roll);
  _a[0] = ax * C + bx * S; _a[1] = by * S; _a[2] = az * C + bz * S; _b[0] = bx * C - ax * S; _b[1] = by * C; _b[2] = bz * C - az * S; _c[0] = d[0]; _c[1] = d[1]; _c[2] = d[2];
}
/** One leaf, folded along its rib and bent over: from (x, y, z) towards d (length 1), len long; roll turns its face; n: the shading normal it leans on. */
export function leaf(g, kind, x, y, z, d, len, roll, n, fold = 0.3, bend = 0.35) {
  const [x0, y0, x1, y1, w] = HOJA[kind], L = Math.hypot(x1 - x0, y1 - y0), ux = (x1 - x0) / L, uy = (y1 - y0) / L, wid = w / L; frame(d, roll); const base = g.nv; g.room(9, 24);
  // across _a, along _c, the face looks to _b
  const P = (s, t, h) => { const X = s * wid * len, Z = t * len, H = h * len - bend * t * t * len, nx = -Math.sign(s) * fold * 1.3, k = bend * t * 1.2; g.v(x + _a[0] * X + _c[0] * Z + _b[0] * H, y + _a[1] * X + _c[1] * Z + _b[1] * H, z + _a[2] * X + _c[2] * Z + _b[2] * H, n[0] * 0.7 + (_b[0] + _a[0] * nx + _c[0] * k) * 0.55, n[1] * 0.7 + (_b[1] + _a[1] * nx + _c[1] * k) * 0.55, n[2] * 0.7 + (_b[2] + _a[2] * nx + _c[2] * k) * 0.55, su(x0 + ux * t * L - uy * s * w), sv(y0 + uy * t * L + ux * s * w)); };
  const f = fold * wid; P(0, 0.5, 0); P(0, 0, 0); for (const [s, t] of [[0.62, 0.17], [0.95, 0.43], [0.7, 0.76]]) P(s, t, f * s); P(0, 1, 0); for (const [s, t] of [[0.7, 0.76], [0.95, 0.43], [0.62, 0.17]]) P(-s, t, f * s);
  for (let i = 1; i < 9; i++) g.t(base, base + i, base + (i === 8 ? 1 : i + 1));
}
/** A round leaf of geranium, looking to d: hollow where its stalk holds it, its edge in waves (the teeth are cut by the picture). kind: 0 young, 1 full, 2 old. */
export function round(g, x, y, z, d, r, roll, n, lod = 2, kind = 1) {
  const [cx, cy, R] = REDONDA[kind], base = g.nv, k = lod > 1 ? 10 : 6, e = lod > 1 ? 1.085 : 1.19, ph = dice(x, y, z) * TAU, cup = 0.26 + 0.2 * dice(z, x, y); frame(d, roll);
  const P = (a, t, h) => { const c = Math.cos(a) * t, s = Math.sin(a) * t, X = _a[0] * c + _b[0] * s, Y = _a[1] * c + _b[1] * s, Z = _a[2] * c + _b[2] * s, l = cup * 1.3; g.v(x + (X + d[0] * h) * r, y + (Y + d[1] * h) * r, z + (Z + d[2] * h) * r, n[0] * 0.6 + d[0] - X * l, n[1] * 0.6 + d[1] - Y * l, n[2] * 0.6 + d[2] - Z * l, su(cx + c * R), sv(cy - s * R)); };
  if (lod < 1) { g.room(6, 12); for (let i = 0; i < 6; i++) P(i / 6 * TAU, e, i % 2 * 0.2); for (let i = 1; i < 5; i++) g.t(base, base + i, base + i + 1); return; }
  const wave = a => cup * (1 + 0.5 * Math.sin(2 * a + ph) + 0.35 * Math.sin(3 * a - ph * 2)); g.room(k * 2 + 1, k * 9); P(0, 0, 0);
  if (lod < 2) { for (let i = 0; i < k; i++) { const a = i / k * TAU; P(a, e, wave(a)); } for (let i = 0; i < k; i++) g.t(base, base + 1 + i, base + 1 + (i + 1) % k); return; }
  const m = 5; for (let i = 0; i < m; i++) { const a = (i + 0.25) / m * TAU; P(a, 0.56, wave(a) * 0.36); } for (let i = 0; i < k; i++) { const a = i / k * TAU; P(a, e, wave(a)); }
  for (let i = 0; i < m; i++) { const i1 = (i + 1) % m, o = base + 1 + m; g.t(base, base + 1 + i, base + 1 + i1); g.t(base + 1 + i, o + i * 2, o + i * 2 + 1); g.t(base + 1 + i, o + i * 2 + 1, base + 1 + i1); g.t(base + 1 + i1, o + i * 2 + 1, o + (i * 2 + 2) % k); }
}
/** One flower of geranium, five petals open to d. fine: a point at each petal and at each cut between two. */
function floret(g, c, x, y, z, d, r, roll, n, fine) {
  const [u, v] = c, q = 43.5, k = fine ? 10 : 5, base = g.nv; frame(d, roll); g.room(k + 1, k * 3);
  const P = (a, t, h) => { const c = Math.cos(a) * t, s = Math.sin(a) * t, X = _a[0] * c + _b[0] * s, Y = _a[1] * c + _b[1] * s, Z = _a[2] * c + _b[2] * s; g.v(x + (X + d[0] * h) * r, y + (Y + d[1] * h) * r, z + (Z + d[2] * h) * r, n[0] * 0.7 + d[0] * 0.8 + X * 0.35, n[1] * 0.7 + d[1] * 0.8 + Y * 0.35, n[2] * 0.7 + d[2] * 0.8 + Z * 0.35, su((u + c * q) * PX), sv((v - s * q) * PX)); };
  P(0, 0, -0.12); for (let i = 0; i < k; i++) { const a = Math.PI / 2 + (i + (fine ? 1 : 0.5)) / k * TAU, tip = fine && i % 2 === 0; P(a, fine ? 1.13 : 1.27, fine ? (tip ? 0.05 + 0.3 * dice(x + i, y, z) : 0.3) : 0.1 + 0.25 * dice(x + i, y, z)); } for (let i = 0; i < k; i++) g.t(base, base + 1 + i, base + 1 + (i + 1) % k);
}
/** The head of a geranium: an umbel of single flowers looking to all sides, with buds that hang below. d: where it looks; stem: how long the green stalk under it is. */
export function head(g, col, x, y, z, d, r, roll, stem = 0, lod = 2) {
  if (stem) stalk(g, [[x - d[0] * stem, y - d[1] * stem - stem * 0.25, z - d[2] * stem], [x, y, z]], r * 0.07);
  frame(d, roll); const A = [..._a], B = [..._b], at = (a, h) => { const s = Math.sqrt(Math.max(0, 1 - h * h)), C = Math.cos(a) * s, S = Math.sin(a) * s; return [A[0] * C + B[0] * S + d[0] * h, A[1] * C + B[1] * S + d[1] * h, A[2] * C + B[2] * S + d[2] * h]; };
  if (lod > 0) { const c = FLOR[col][dice(x, y, z) > 0.5 ? 1 : 0], n = lod > 1 ? Q.detail >= 5 ? 20 : 16 : lod < 1 ? 7 : 9, f = lod > 1 ? 0.47 : lod < 1 ? 0.66 : 0.58;
    for (let i = 0; i < n; i++) { const o = at(i * 2.39996 + roll, 1 - (i + 0.5) / n * 1.3), q = r * (0.66 + 0.2 * dice(i, x, z)), j = k => (dice(i, x, k) - 0.5) * 0.5; floret(g, c, x + o[0] * q, y + o[1] * q, z + o[2] * q, norm(o[0] + j(1), o[1] + j(2) + 0.1, o[2] + j(3)), r * f * (0.85 + 0.3 * dice(z, i, y)), i * 1.7, o, lod > 1); }
    if (lod > 1) for (let i = 0; i < 4; i++) { const o = at(i * 1.6 + roll, -0.45), q = r * (0.7 + 0.35 * dice(i, z, x)), e = [x + o[0] * q, y + o[1] * q - r * 0.18, z + o[2] * q]; stalk(g, [[x, y, z], [x + o[0] * q * 0.7, y + o[1] * q * 0.4, z + o[2] * q * 0.7], e], r * 0.03); leaf(g, 'clara', e[0], e[1] + r * 0.05, e[2], norm(o[0] * 0.3, -1, o[2] * 0.3), r * 0.3, i, o, 0.8, 0.2); }
    return; }
  const L = CABEZA[col], [cx, cy, R] = L[(roll * 7 | 0) & 1], k = 5, base = g.nv; g.room(k * 2 + 1, k * 9); g.v(x + d[0] * r, y + d[1] * r, z + d[2] * r, d[0], d[1], d[2], su(cx * PX), sv(cy * PX));
  [0.95, 1.95].forEach((e, j) => { const h = Math.cos(e), t = (j + 1) / 2 * 0.95; for (let i = 0; i < k; i++) { const a = (i + j * 0.5) / k * TAU, o = at(a, h), q = r * (0.85 + 0.3 * dice(a, x + e, z)); g.v(x + o[0] * q, y + o[1] * q, z + o[2] * q, ...o, su((cx + Math.cos(a) * R * t) * PX), sv((cy - Math.sin(a) * R * t) * PX)); } });
  for (let i = 0; i < k; i++) { const i1 = (i + 1) % k, a = base + 1; g.t(base, a + i, a + i1); g.t(a + i, a + k + i, a + i1); g.t(a + i1, a + k + i, a + k + i1); }
}
/** Three bracts of bougainvillea round their small white flowers, open to d. */
export function bract(g, x, y, z, d, r, roll, n) {
  const B = BRACT[(roll * 5 | 0) & 1], base = g.nv; frame(d, roll); g.room(7, 18); const [cx, cy, T] = B, P = (u, v, h) => { const X = (u - cx) / 16 * r, Y = -(v - cy) / 16 * r; g.v(x + _a[0] * X + _b[0] * Y + d[0] * h * r, y + _a[1] * X + _b[1] * Y + d[1] * h * r, z + _a[2] * X + _b[2] * Y + d[2] * h * r, n[0] * 0.8 + d[0] * 0.6 - (_a[0] * X + _b[0] * Y) / r * 0.7, n[1] * 0.8 + d[1] * 0.6 - (_a[1] * X + _b[1] * Y) / r * 0.7, n[2] * 0.8 + d[2] * 0.6 - (_a[2] * X + _b[2] * Y) / r * 0.7, su(u), sv(v)); };
  P(cx, cy, 0); for (let i = 0; i < 3; i++) { const t = T[i], q = T[(i + 1) % 3]; P(t[0], t[1], 0.5); P(cx + (t[0] + q[0] - 2 * cx) * 0.33, cy + (t[1] + q[1] - 2 * cy) * 0.33, 0.2); }
  const s = (T[0][0] - cx) * (T[1][1] - cy) - (T[0][1] - cy) * (T[1][0] - cx) < 0; for (let i = 1; i < 7; i++) { const j = i === 6 ? 1 : i + 1; if (s) g.t(base, base + i, base + j); else g.t(base, base + j, base + i); }
}
/** Orange blossom, five petals, open to d. */
export function blossom(g, x, y, z, d, r, roll) { const [cx, cy, R] = AZAHAR, base = g.nv; frame(d, roll); g.room(11, 30); g.v(x, y, z, d[0], d[1], d[2], su(cx), sv(cy)); for (let i = 0; i < 10; i++) { const a = (i / 10 + 0.05) * TAU, q = i % 2 ? 0.42 : 1, c = Math.cos(a) * q, s = Math.sin(a) * q, h = i % 2 ? 0 : 0.25; g.v(x + (_a[0] * c + _b[0] * s + d[0] * h) * r, y + (_a[1] * c + _b[1] * s + d[1] * h) * r, z + (_a[2] * c + _b[2] * s + d[2] * h) * r, d[0], d[1], d[2], su(cx + c * R), sv(cy - s * R)); } for (let i = 0; i < 10; i++) g.t(base, base + 1 + i, base + 1 + (i + 1) % 10); }
// ───────────────────────────── whole plants ─────────────────────────────
const norm = (x, y, z) => { const l = Math.hypot(x, y, z) || 1; return [x / l, y / l, z / l]; }, any = (F, d, k) => norm(d[0] + (F() - 0.5) * 2 * k, d[1] + (F() - 0.5) * 2 * k, d[2] + (F() - 0.5) * 2 * k), mid = (F, a, b) => a + (b - a) * F();
/** A green stalk through the points P, three sides, in the leaf sheet's own green. */
function stalk(g, P, r) {
  const n = P.length, base = g.nv; g.room(n * 3, (n - 1) * 18);
  for (let i = 0; i < n; i++) { const p = P[i], a = P[Math.max(0, i - 1)], c = P[Math.min(n - 1, i + 1)], q = r * (1 - 0.55 * i / (n - 1)); frame(norm(c[0] - a[0], c[1] - a[1], c[2] - a[2]), 0); for (let j = 0; j < 3; j++) { const t = j / 3 * TAU, C = Math.cos(t), S = Math.sin(t), X = _a[0] * C + _b[0] * S, Y = _a[1] * C + _b[1] * S, Z = _a[2] * C + _b[2] * S; g.v(p[0] + X * q, p[1] + Y * q, p[2] + Z * q, X, Y + 0.3, Z, su(VERDE[0] + C * 4), sv(VERDE[1] + S * 4)); } }
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < 3; j++) { const a = base + i * 3, k = (j + 1) % 3; g.q(a + j, a + k, a + 3 + k, a + 3 + j); }
}
/** A young shoot of an orange tree: a thin stalk from p towards d, its leaves by turns to one side and the other, the smallest at the tip. */
function shoot(g, F, p, d, len, k, kind, N) {
  const side = any(F, d, 1), n = 5 + (F() * 3 | 0), at = t => [p[0] + (d[0] * t + side[0] * t * t * 0.25) * len, p[1] + (d[1] * t + side[1] * t * t * 0.25 - t * t * 0.18) * len, p[2] + (d[2] * t + side[2] * t * t * 0.25) * len]; stalk(g, [at(0), at(0.5), at(1)], 0.0045 * k);
  for (let i = 0; i < n; i++) { const t = 0.22 + 0.78 * i / (n - 1), a = i * 2.4 + F(), q = at(t), w = i === n - 1 ? 0.15 : 0.75; frame(d, a); leaf(g, i > n - 3 && kind !== 'oscura' ? 'clara' : kind, q[0], q[1], q[2], norm(d[0] * 0.6 + _a[0] * w, d[1] * 0.6 + _a[1] * w - 0.05, d[2] * 0.6 + _a[2] * w), k * mid(F, 0.075, 0.105) * (1.1 - 0.35 * t), F() - 0.5, N, 0.32, mid(F, 0.15, 0.55)); }
}
/** The crown of an orange tree: a dozen heads of leaves on their boughs with dark hollows between, shoots that stand out against the sky. C its middle, R half its size [x, up, z]; F: dice 0..1.
 *  CELL: the cells of the sheet; single: the sheet has leaves to cut out one by one; hang: where the oranges are. */
export function crown(g, F, C, R, k, CELL, single, hang) {
  const nl = 12, L = [], G = Math.PI * (3 - Math.sqrt(5)), a0 = F() * TAU, ult = Q.detail >= 5, W = q => [C[0] + q[0] * R[0], C[1] + q[1] * (q[1] < 0 ? 0.82 : 1) * R[1], C[2] + q[2] * R[2]];
  for (let i = 0; i < nl; i++) { const y = 0.92 - (i + 0.5) / nl * 1.6, s = Math.sqrt(1 - y * y), a = a0 + i * G + (F() - 0.5) * 0.5, c = mid(F, 0.52, 0.66), r = mid(F, 0.4, 0.5); L.push([Math.sin(a) * s * c, y * c, Math.cos(a) * s * c, r]); }
  L.push([0, 0, 0, 0.6]); const deep = (q, i) => { let m = 9; for (let j = 0; j < L.length; j++) if (j !== i) m = Math.min(m, Math.hypot(q[0] - L[j][0], q[1] - L[j][1], q[2] - L[j][2]) / L[j][3]); return m; };
  L.forEach((l, i) => { const inner = i === nl, r = l[3], n = inner ? 0 : Math.round(46 * (ult ? 1.35 : 1));
    { const nu = 9, nv = 6, base = g.nv; g.room((nu + 1) * (nv + 1), nu * nv * 6); for (let v = 0; v <= nv; v++) for (let u = 0; u <= nu; u++) { const t = v / nv * Math.PI, a = u / nu * TAU, d = [Math.sin(t) * Math.sin(a), Math.cos(t), Math.sin(t) * Math.cos(a)], e = r * 0.7, q = W([l[0] + d[0] * e, l[1] + d[1] * e, l[2] + d[2] * e]); g.v(q[0], q[1], q[2], d[0], d[1] + 0.2, d[2], (CELL.dense % 4 + 0.08 + 0.84 * Math.abs((u * 0.45) % 2 - 1)) / 4, (3 - (CELL.dense >> 2) + 0.08 + 0.84 * Math.abs((v * 0.4) % 2 - 1)) / 4); } g.grid(base, nv + 1, nu + 1, true); }   // the dark inside of each head
    for (let j = 0; j < n; j++) { const y = 1 - (j + 0.5) / n * 2, s = Math.sqrt(1 - y * y), a = j * G + i, d = [Math.sin(a) * s, y, Math.cos(a) * s], w = r * mid(F, 0.86, 1.02), q = [l[0] + d[0] * w, l[1] + d[1] * w, l[2] + d[2] * w], e = deep(q, i); if (e < 0.95 || q[0] * l[0] + q[1] * l[1] + q[2] * l[2] < 0) continue;
      const p = W(q), o = norm(q[0], q[1], q[2]), N = norm(d[0] * 0.75 + o[0] * 0.45, d[1] * 0.75 + o[1] * 0.45 + 0.3, d[2] * 0.75 + o[2] * 0.45), dark = o[1] < -0.3 || e < 1.12 && o[1] < 0.5, c = dark ? CELL.dark : o[1] < 0.12 ? F() < 0.6 ? CELL.mid : CELL.dark : F() < 0.07 ? CELL.azahar : F() < 0.6 ? CELL.bright : CELL.mid, S = k * mid(F, 0.4, 0.55), f = any(F, d, j % 3 ? 0.35 : 0.8), kind = dark ? 'oscura' : c === CELL.mid ? 'media' : 'clara';
      sprig(g, c, p[0], p[1], p[2], N[0], N[1], N[2], S, f, F() * TAU, 0, 0.42); if (!single) continue;
      for (let m = 0; m < (ult ? 4 : 3); m++) { const t = any(F, d, 1.3), h = mid(F, 0.1, 0.4) * S; leaf(g, m && kind === 'media' ? 'oscura' : kind, p[0] + t[0] * h, p[1] + t[1] * h, p[2] + t[2] * h, norm(t[0] + d[0] * 0.6, t[1] + d[1] * 0.6 - 0.1, t[2] + d[2] * 0.6), k * mid(F, 0.062, 0.092), F() - 0.5, N, mid(F, 0.15, 0.4), mid(F, 0.1, 0.5)); }
      if (c === CELL.azahar) for (let m = 0; m < 3; m++) { const t = any(F, d, 0.6); blossom(g, p[0] + t[0] * 0.07 * k, p[1] + t[1] * 0.07 * k, p[2] + t[2] * 0.07 * k, t, 0.018 * k, m); }
      if (e > 1.15 && j % (ult ? 3 : 4) === 0) shoot(g, F, p, norm(d[0] + o[0] * 0.3 + (F() - 0.5) * 0.7, d[1] + (o[1] < -0.2 ? -0.35 : 0.45), d[2] + o[2] * 0.3 + (F() - 0.5) * 0.7), k * mid(F, 0.18, 0.34) * (o[1] < -0.2 ? 0.55 : 1), k, kind, N); } });
  for (const p of hang) { const d = norm((p[0] - C[0]) / R[0], (p[1] - C[1]) / R[1], (p[2] - C[2]) / R[2]), q = [p[0] - d[0] * 0.1 * k, p[1] + 0.05 * k - d[1] * 0.1 * k, p[2] - d[2] * 0.1 * k], N = norm(d[0], d[1] + 0.4, d[2]), low = d[1] < 0; sprig(g, low ? CELL.dark : CELL.mid, q[0], q[1], q[2], N[0], N[1], N[2], k * mid(F, 0.34, 0.44), any(F, [d[0], d[1] + 0.3, d[2]], 0.4), F() * TAU, 0, 0.5);   // an orange always hangs from leaves
    if (single) { const o = [p[0] - d[0] * 0.26 * k, p[1] + 0.14 * k - d[1] * 0.2 * k, p[2] - d[2] * 0.26 * k]; stalk(g, [o, [p[0] - d[0] * 0.05, p[1] + 0.11 * k, p[2] - d[2] * 0.05], [p[0], p[1] + 0.05, p[2]]], 0.005 * k); for (let i = 0; i < 4; i++) { const a = i * 1.7 + F(), t = norm(Math.sin(a) + d[0] * 0.5, 0.25 - F() * 0.5, Math.cos(a) + d[2] * 0.5); leaf(g, low ? 'media' : 'clara', p[0], p[1] + 0.052, p[2], t, k * mid(F, 0.07, 0.095), F() - 0.5, N, 0.3, 0.5); } } }
}
/** A geranium in its pot: some stems that lean out of it, leaves on their own stalks round each, the small bright ones at its tip, heads of flowers on long stalks above, and, when it trails, long
 *  stems hanging over the rim. (x, y, z) its middle; r: half its width; n: how rich; trail: how far the stems hang; from: where the rim is, below its middle; way: [x, z] the side they fall to, else all round. */
export function geranium(g, F, x, y, z, r, n, red, CELL, single, { droop = 0, trail = 0, rim = r * 0.6, from = r * 0.5, way = null, lod = 2 } = {}) {
  const cell = red ? CELL.geraR : CELL.geraP, col = red ? 'rojo' : 'rosa', G = Math.PI * (3 - Math.sqrt(5)), ult = Q.detail >= 5 ? 1.35 : 1, f0 = F() * TAU, f1 = F() * TAU, full = lod > 1, fat = lod < 1 ? 1.15 : 1;
  if (!single) { const N1 = Math.round(n * 1.3); for (let i = 0; i < N1; i++) { const a = i * G + (F() - 0.5) * 0.6, e = 1.35 + (-0.3 - droop - 1.35) * (i + 0.5) / N1, c = Math.cos(e), d = [Math.sin(a) * c, Math.sin(e), Math.cos(a) * c], q = r * mid(F, 0.6, 0.8); sprig(g, i % 3 ? CELL.geraL : cell, x + d[0] * q, y + d[1] * q, z + d[2] * q, d[0], d[1] + 0.4, d[2], r * mid(F, 0.8, 1.15), any(F, d, 0.4), F() * TAU, 0.1, 0.5); } return; }
  // the dark inside: leaves in the shade of the others, that let no light through
  const N1 = full ? 8 : lod > 0 ? 7 : 6; for (let i = 0; i < N1; i++) { const a = i * G + f1, e = 1.2 - 1.6 * (i + 0.5) / N1, c = Math.cos(e), d = [Math.sin(a) * c, Math.sin(e), Math.cos(a) * c], q = r * mid(F, 0.15, 0.34); sprig(g, CELL.geraL, x + d[0] * q, y + d[1] * q - r * 0.14, z + d[2] * q, d[0], d[1] * 0.5 - 0.35, d[2], r * mid(F, 0.75, 1.0), any(F, d, 0.4), F() * TAU, 0, 0.5); }
  const S = Math.max(5, Math.round((full ? 9 : lod > 0 ? 7 : 6) * (r > 0.3 ? 1 : 0.8))), each = Math.max(4, Math.round(n * (full ? 4.6 * ult : lod > 0 ? 2.8 : 1.6) / S)), size = 0.012 + r * 0.062, tips = [], O = [x, y - from, z];
  for (let k = 0; k < S; k++) { const a = f0 + k * G, e = k ? 1.12 - (1.15 + droop) * (k - 0.5) / (S - 1) + (F() - 0.5) * 0.25 : 1.4, L = r * mid(F, 0.66, 0.98) * (k ? 1 : 0.92), c = Math.cos(e), T = [x + Math.sin(a) * c * L, y + Math.sin(e) * L, z + Math.cos(a) * c * L], s = [O[0] + Math.sin(a) * rim * 0.4, O[1] - 0.02, O[2] + Math.cos(a) * rim * 0.4], q = [s[0] + (T[0] - s[0]) * 0.55, s[1] + (T[1] - s[1]) * 0.42 + r * 0.1, s[2] + (T[2] - s[2]) * 0.55];
    const at = t => [0, 1, 2].map(i => (1 - t) ** 2 * s[i] + 2 * t * (1 - t) * q[i] + t * t * T[i]); if (lod > 0) stalk(g, full ? [0, 0.35, 0.7, 1].map(at) : [s, q, T], 0.0042 * (r > 0.3 ? 1.3 : 0.8)); tips.push([T, at(0.72), a, e]);
    for (let i = 0; i < each; i++) { const t = 0.3 + 0.7 * ((i + 0.6) / each) ** 0.8, p = at(t), b = f1 + k + i * G, young = Math.max(0, t - 0.75) * 4, l = r * mid(F, 0.2, 0.36) * (1 - 0.62 * young), o = norm(Math.sin(b) + (p[0] - x) / r * 0.7, 0.12 + 0.55 * t + young * 0.5 - droop * 0.2, Math.cos(b) + (p[2] - z) / r * 0.7), X = p[0] + o[0] * l, Y = Math.max(p[1] + o[1] * l, O[1] + 0.004 - (Math.hypot(p[0] + o[0] * l - x, p[2] + o[2] * l - z) > rim ? r * 0.35 : 0)), Z = p[2] + o[2] * l;
      const R = size * (1.12 - 0.62 * young) * mid(F, 0.78, 1.18) * fat, N = norm((X - x) / r, (Y - y) / r + 0.45, (Z - z) / r), kind = young > 0.35 ? 0 : t < 0.5 && F() < 0.22 ? 2 : F() < 0.2 ? 0 : 1; round(g, X, Y, Z, norm(o[0] * 0.55 + (F() - 0.5) * 0.7, 0.75 + (F() - 0.5) * 0.5, o[2] * 0.55 + (F() - 0.5) * 0.7), R, Math.atan2(o[0], o[2]) + F(), N, lod, kind);
      if (full && i % 2) stalk(g, [p, [(p[0] + X) / 2, (p[1] + Y) / 2 - l * 0.08, (p[2] + Z) / 2], [X, Y, Z]], 0.0018 * (r > 0.3 ? 1.2 : 0.8)); } }
  const N3 = Math.max(3, Math.round((n * 0.18 + 4) * (full ? 1 : lod > 0 ? 0.9 : 0.75))), hr = 0.010 + r * 0.082; for (let i = 0; i < N3; i++) { const [T, q, a, e] = tips[i % S], b = a + (i >= S ? 1.1 : 0) + (F() - 0.5) * 0.9, up = r * mid(F, 0.2, 0.46) * (i % 3 ? 1 : 1.25), c = Math.cos(e) * 0.55, E = [T[0] + Math.sin(b) * c * up, T[1] + up, T[2] + Math.cos(b) * c * up], h = hr * mid(F, 0.72, 1.12) * (fat > 1 ? 1.12 : 1);
    if (lod > 0) stalk(g, [q, [(q[0] + E[0]) / 2 + Math.sin(b) * 0.012, (q[1] + E[1]) / 2, (q[2] + E[2]) / 2 + Math.cos(b) * 0.012], E], 0.0026 * (r > 0.3 ? 1.2 : 0.8)); head(g, col, E[0], E[1], E[2], norm(Math.sin(b) * 0.45, 0.9, Math.cos(b) * 0.45), h, F() * TAU, 0, lod); }
  if (trail) { const big = r > 0.3 ? 1.3 : 1, N4 = Math.round((way ? 5 : 7) * (ult > 1 ? 1.4 : 1) * (lod > 1 ? 1 : lod > 0 ? 0.8 : 0.6)); for (let i = 0; i < N4; i++) { const a = way ? Math.atan2(way[0], way[1]) + ((i + 0.5) / N4 - 0.5) * 2.4 : i / N4 * TAU + F() * 0.5, s = Math.sin(a), c = Math.cos(a), len = trail * mid(F, 0.45, 1.1), out = rim * mid(F, 1.15, 1.45), sway = (F() - 0.5) * 0.12, P = []; for (let j = 0; j <= 5; j++) { const t = j / 5, q = t < 0.2 ? rim * 0.6 + (out - rim * 0.6) * t * 5 : out * (1 + 0.12 * Math.sin(t * 5 + i)); P.push([x + s * q + c * sway * t, y - from + (t < 0.2 ? 0.05 * r / 0.15 * Math.sin(t * 5 * Math.PI) : 0) - Math.max(0, t - 0.15) / 0.85 * len, z + c * q - s * sway * t]); } stalk(g, P, 0.0032 * big);
      const m = Math.max(3, Math.round(len / 0.034 * ult * (lod > 1 ? 1 : lod > 0 ? 0.7 : 0.45))); for (let j = 0; j < m; j++) { const t = 0.12 + 0.88 * (j + F() * 0.6) / m, k = Math.min(4, t * 5 | 0), u = t * 5 - k, p = P[k].map((v, h) => v + (P[k + 1][h] - v) * u), b = a + (j % 2 ? 1 : -1) * mid(F, 0.3, 1.3), d = norm(Math.sin(b), 0.35 + F() * 0.4, Math.cos(b)), R = mid(F, 0.014, 0.027) * big * (1.1 - 0.4 * t) * fat; if (j % 5 === 3 || j === m - 1) head(g, col, p[0] + d[0] * 0.035, p[1] + 0.01, p[2] + d[2] * 0.035, d, R * 1.0, F() * TAU, 0.03, lod - 1); else round(g, p[0] + d[0] * R * 1.1, p[1] + d[1] * R, p[2] + d[2] * R * 1.1, d, R, F() * TAU, norm(s, 0.5, c), lod, t > 0.8 ? 0 : F() < 0.15 ? 2 : 1); } } }
}
/** Bark: a trunk or a bough through the points P, radius r(t), with swellings and a root that spreads. */
export function trunk(g, P, r, k, seed = 1) {
  const n = P.length, base = g.nv; g.room(n * (k + 1), n * k * 6); let v = 0, nx = 1, nz = 0, ny = 0;
  for (let i = 0; i < n; i++) { const p = P[i], q = P[Math.min(n - 1, i + 1)], o = P[Math.max(0, i - 1)], T = [q[0] - o[0], q[1] - o[1], q[2] - o[2]], l = Math.hypot(...T); T[0] /= l; T[1] /= l; T[2] /= l; const c = nx * T[0] + ny * T[1] + nz * T[2]; nx -= c * T[0]; ny -= c * T[1]; nz -= c * T[2]; const m = Math.hypot(nx, ny, nz); nx /= m; ny /= m; nz /= m; const bx = T[1] * nz - T[2] * ny, by = T[2] * nx - T[0] * nz, bz = T[0] * ny - T[1] * nx; if (i) v += Math.hypot(p[0] - o[0], p[1] - o[1], p[2] - o[2]) * (i === n - 1 ? 1 : 0.5);
    const t = i / (n - 1), R = r(t); for (let j = 0; j <= k; j++) { const a = j / k * TAU, f = 1 + 0.09 * Math.sin(3 * a + seed + t * 2) + 0.06 * Math.sin(5 * a - seed * 2 + t * 7) + 0.05 * Math.sin(t * 23 + 2 * a + seed), C = Math.cos(a), S = Math.sin(a), X = nx * C + bx * S, Y = ny * C + by * S, Z = nz * C + bz * S; g.v(p[0] + X * R * f, p[1] + Y * R * f, p[2] + Z * R * f, X, Y, Z, a * r(0.3), v); } }
  g.grid(base, n, k + 1, false);
}
/** A stone step that feet have worn for centuries: its nose is round and its middle lies lower. Front to +z; ends: close its two sides. */
export function tread(b, mat, x0, y0, z0, x1, y1, z1, ends = true, dip = 0.016) {
  const g = b._b(mat), t0 = g.ni, L = x1 - x0, n = half() ? clamp(Math.round(L / 0.4), 2, 10) : clamp(Math.round(L / 0.16), 6, 26), r = Math.min(0.026, (y1 - y0) * 0.45), arc = half() ? 2 : 4, base = g.nv, np = arc + 3, e = b.m.elements, sd = [e[12] + x0, e[13] + y1, e[14] + z1]; g.room((n + 1) * np + 2 * (np + 1), n * (np - 1) * 6 + 60);
  const low = t => dip * Math.max(0, 1 - (2 * t - 1) ** 2) ** 1.4;
  for (let i = 0; i <= n; i++) { const t = i / n, x = x0 + L * t, d = low(t), k = i % n ? (dice(sd[0] + i, sd[1], sd[2]) > 0.8 ? 0.011 : 0) * dice(i, sd[2], sd[0]) + 0.004 * dice(sd[2], i, sd[1]) : 0, nx = (low(Math.min(1, t + 0.02)) - low(Math.max(0, t - 0.02))) / (0.04 * L), Y = y1 - d - k * 0.6, Z = z1 - k; g.v(x, y0, Z, 0, 0, 1, x, y0);
    for (let j = 0; j <= arc; j++) { const a = j / arc * Math.PI / 2, c = Math.cos(a), s = Math.sin(a); g.v(x, Y - r + r * s, Z - r + r * c, nx * s, s, c, x, Y - r + r * a); } g.v(x, y1 - d * 0.7, z0, nx, 1, 0, x, y1 + (z1 - z0)); }
  for (let i = 0; i < n; i++) for (let j = 0; j < np - 1; j++) { const a = base + i * np + j; g.q(a, a + np, a + np + 1, a + 1); }
  if (ends) for (const [x, s, i] of [[x0, -1, 0], [x1, 1, n]]) { const c = g.nv, o = base + i * np; g.v(x, y0, z0, s, 0, 0, z0, y0); for (let j = 0; j < np; j++) { const k = (o + j) * 3; g.v(x, 0, 0, s, 0, 0, 0, 0); const q = (c + 1 + j) * 3; g.P.copyWithin(q, k, k + 3); } g.room(0, np * 3); for (let j = 1; j < np; j++) if (s > 0) g.t(c, c + j, c + j + 1); else g.t(c, c + j + 1, c + j); }
  b.tris += (g.ni - t0) / 3;
}
/** Kerb stones laid end to end along X from x0 to x1, each worn and settled in its own way; their backs at z0, their faces at z1. */
export function kerb(b, mat, x0, x1, z0, z1, top, seed = 1) {
  let x = x0, i = 0; if (plain()) { b.box(mat, x0, -0.02, z0, x1, top - 0.004, z1, 'bk'); return; } while (x < x1 - 0.05) { let l = 0.62 + 0.5 * dice(i, seed, 3); if (x1 - x - l < 0.35) l = x1 - x; const h = top + (dice(i, seed, 5) - 0.4) * 0.014, z = z1 + (dice(i, seed, 7) - 0.5) * 0.024, a = (dice(i, seed, 9) - 0.5) * 0.012; b.push(x + l / 2, 0, 0, a); tread(b, mat, -l / 2 + 0.004, -0.02, z0, l / 2 - 0.004, h, z, true, 0.006 * dice(i, seed, 11)); b.pop(); x += l; i++; }
}
/** A baluster of turned iron, 1 m high. */
export const baluster = n => stamp('balaustre' + n + Q.detail, m => turn(m, 0, 0, 0, [[0.0085, 0], [0.0085, 0.1], [0.0155, 0.108], [0.0155, 0.126], [0.0085, 0.136], [0.0105, 0.2], [0.0185, 0.29], [0.0125, 0.4], [0.008, 0.458], [0.0155, 0.468], [0.0155, 0.488], [0.008, 0.498], [0.0095, 0.62], [0.013, 0.7], [0.009, 0.81], [0.0085, 1]], { sides: n > 1 ? Math.round(9 * K()) : n > 0 ? 6 : 5, sub: 1, r: 0, u: 0.05 }));
/** A box w x h x d round its own centre, edges taken off by r. skip as in props.js: any of xXyYzZ. The grain follows its length. */
export function cuboid(w, h, d, r, skip = '') {
  const g = new Malla(80), H = [w / 2, h / 2, d / 2], F = ['x', 'y', 'z'].map(c => [!skip.includes(c), !skip.includes(c.toUpperCase())]), pt = [0, 0, 0], S = [w, h, d], inn = (a, s) => F[a][s] ? H[a] - r : H[a], sg = s => s ? 1 : -1;
  const V = (a, s, m) => { const lie = m === 0 ? S[2] > S[1] * 1.8 : m === 1 ? S[0] > S[2] * 1.8 : S[0] > S[1] * 1.8, u = (m === 0 ? pt[2] : pt[0]), v = m === 1 ? pt[2] : pt[1]; return g.v(pt[0], pt[1], pt[2], a === 0 ? sg(s) : 0, a === 1 ? sg(s) : 0, a === 2 ? sg(s) : 0, lie ? v : u, lie ? -u : v); };
  for (let a = 0; a < 3; a++) for (let s = 0; s < 2; s++) if (F[a][s]) { const p = (a + 1) % 3, q = (a + 2) % 3, k = g.nv; g.room(4, 6); for (const [i, j] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { pt[a] = sg(s) * H[a]; pt[p] = sg(i) * inn(p, i); pt[q] = sg(j) * inn(q, j); V(a, s, a); } if (s) g.q(k, k + 1, k + 2, k + 3); else g.q(k, k + 3, k + 2, k + 1); }
  for (let a = 0; a < 3; a++) { const p = (a + 1) % 3, q = (a + 2) % 3; for (let s = 0; s < 2; s++) for (let t = 0; t < 2; t++) if (F[p][s] && F[q][t]) { const k = g.nv, m = p === 1 ? q : p; g.room(4, 6); for (const e of [0, 1]) { pt[a] = sg(e) * inn(a, e); pt[p] = sg(s) * H[p]; pt[q] = sg(t) * (H[q] - r); V(p, s, m); pt[p] = sg(s) * (H[p] - r); pt[q] = sg(t) * H[q]; V(q, t, m); } if (s === t) g.q(k, k + 1, k + 3, k + 2); else g.q(k, k + 2, k + 3, k + 1); } }
  for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) for (let l = 0; l < 2; l++) if (F[0][i] && F[1][j] && F[2][l]) { g.room(3, 3); const X = sg(i), Y = sg(j), Z = sg(l), put = (a, s) => { pt[0] = X * (H[0] - (a === 0 ? 0 : r)); pt[1] = Y * (H[1] - (a === 1 ? 0 : r)); pt[2] = Z * (H[2] - (a === 2 ? 0 : r)); return V(a, s, 2); }, A = put(0, i), B = put(1, j), C = put(2, l); if ((i ^ j ^ l) === 1) g.t(A, B, C); else g.t(A, C, B); }
  return g.geometry();
}

// ───────────────────────────── the monuments ─────────────────────────────
const soft = (a, b, c, k = 0.64) => { const x = b.x - a.x, y = b.y - a.y, z = b.z - a.z, u = c.x - b.x, v = c.y - b.y, w = c.z - b.z; return (x * u + y * v + z * w) / ((Math.hypot(x, y, z) || 1) * (Math.hypot(u, v, w) || 1)) > k; };
/** More points on a line in space (or rows of numbers), k to a stretch, round where it bends little and sharp where it bends much. Long stretches beside short ones do not swell. */
export function bow(p, k) {
  const n = p.length; if (n < 3 || k < 2) return p; const V3 = p[0].isVector3, A = V3 ? p.map(q => [q.x, q.y, q.z]) : p, D = A[0].length, d = (i, j) => { let s = 0; for (let c = 0; c < Math.min(D, 3); c++) s += (A[j][c] - A[i][c]) ** 2; return Math.sqrt(s) || 1e-6; }, o = [p[0]];
  const T = A.map((q, i) => { if (!i || i === n - 1) return null; let s = 0; for (let c = 0; c < Math.min(D, 3); c++) s += (q[c] - A[i - 1][c]) * (A[i + 1][c] - q[c]); const a = d(i - 1, i), b = d(i, i + 1); return s / (a * b) > 0.5 ? q.map((v, c) => ((v - A[i - 1][c]) / a * b + (A[i + 1][c] - v) / b * a) / (a + b)) : null; });
  for (let i = 0; i < n - 1; i++) { const a = A[i], b = A[i + 1], l = d(i, i + 1), t0 = T[i], t1 = T[i + 1]; for (let j = 1; j <= k; j++) { if (j === k) { o.push(p[i + 1]); break; } const t = j / k, t2 = t * t, t3 = t2 * t, q = a.map((v, c) => { const e = b[c] - v, m0 = t0 ? t0[c] * l : t1 ? 1.5 * e - t1[c] * l * 0.5 : e, m1 = t1 ? t1[c] * l : t0 ? 1.5 * e - t0[c] * l * 0.5 : e; return (2 * t3 - 3 * t2 + 1) * v + (t3 - 2 * t2 + t) * m0 + (3 * t2 - 2 * t3) * b[c] + (t3 - t2) * m1; }); o.push(V3 ? new THREE.Vector3(...q) : q); } }
  return o;
}
const clean = (p, closed) => { const o = p.filter((q, i) => !i || Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]) > 1e-4); if (closed && o.length > 1 && Math.hypot(o[0][0] - o[o.length - 1][0], o[0][1] - o[o.length - 1][1]) < 1e-4) o.pop(); return o; };
/** The outline moved r to its left (as lip() and rim() count it): out of an opening walked up, over and down; for a counter-clockwise shape, into it. */
export function aside(path, r, closed) { const D = dirs(path, closed), n = path.length; return path.map((p, i) => { const a = closed ? D[(i - 1 + n) % n] : D[i - 1], c = closed ? D[i] : D[i], u = a ?? c, w = c ?? a, k = Math.max(0.4, 1 + u[0] * w[0] + u[1] * w[1]); return [p[0] - (u[1] + w[1]) / k * r, p[1] + (u[0] + w[0]) / k * r]; }); }
/** A flat stone cut to a counter-clockwise outline, from z0 to z1, its front edge worn. */
export function slab(b, mat, ring, z0, z1, r = wear(mat)) { ring = clean(ring, true); r = Math.min(r, (z1 - z0) * 0.6); b.poly(mat, aside(ring, r, true), z1, 1); rim(b, mat, ring, z1, r, 1); b.edges(mat, ring, z0, z1 - r, true); }
const SIXED = new Set(['vidrio', 'bronce', 'hierro']), DRAWN = /^azulejo|^retablo|^numero|^turno/;
/** The builder of the monuments (monu.js, monu2.js) with a finer hand. What draws straight into its arrays goes on working beside it. */
export function finerMonu(Base) {
  return class Fine extends Base {
    constructor(M) { super(M); this.fino = true; this.far = 0; this.least = 0; this.grain = false; this.tris = 0; this.mal = new Map(); }
    _b(mat) { let b = this.mal.get(mat); if (!b) { this.buf(mat); this.mal.set(mat, b = new Malla(256)); } b.e = this.m.elements; return b; }
    size() { const e = this.m.elements; return Math.hypot(e[0], e[1], e[2]); }
    near(y, x = 0, z = 0) { const e = this.m.elements, h = e[1] * x + e[5] * y + e[9] * z + e[13] + this.far * 0.5, u = Q.detail >= 5 ? 1.3 : 1; if (half()) return h < 3.05 ? 1 : 0; return Math.max(this.least, h < 3.05 * u ? 2 : h < 6.6 * u ? 1 : 0); }
    box(mat, x, y, z, sx, sy, sz, skip = '') { if (sx < 0 || sy < 0 || sz < 0 || Math.abs(this.size() - 1) > 0.02 || block(this, mat, x - sx / 2, y, z - sz / 2, x + sx / 2, y + sy, z + sz / 2, skip.replace('u', 't').replace('d', 'u')) < 0) super.box(mat, x, y, z, sx, sy, sz, skip); }
    edges(mat, pts, z0, z1, close) { const P = close ? [...pts, pts[0]] : pts, n = P.length; let run = [P[0]]; for (let i = 1; i < n; i++) { run.push(P[i]); const a = P[i - 1], b = P[i], c = P[i + 1]; if (!c || ((b[0] - a[0]) * (c[0] - b[0]) + (b[1] - a[1]) * (c[1] - b[1])) / ((Math.hypot(b[0] - a[0], b[1] - a[1]) || 1) * (Math.hypot(c[0] - b[0], c[1] - b[1]) || 1)) < 0.88) { this.edge(mat, run, z0, z1); run = [b]; } } }
    loft(mat, groups, seg = 12, x = 0, z = 0, ez = 1) {
      let R = 0, y0 = 1e9, sq = false; const k = this.size(); for (const g of groups) for (const p of g) { R = Math.max(R, Math.abs(p[0]) * k); y0 = Math.min(y0, p[1]); if (p[2]) sq = true; }
      if (seg <= 4 || seg <= 8 && R > 0.075 && SIXED.has(mat)) return super.loft(mat, groups, seg, x, z, ez);        // a lantern is meant to have its six sides
      const n = this.near(y0, x, z); const small = R < 0.27; let s = small ? Math.max(Math.min(seg, 12), Math.round(sides(R, n) * 0.85)) : Math.max(seg, sides(R, n)); if (R > 0.8 && n) s = Math.round(s * 1.5);
      if (sq || ez !== 1) return super.loft(mat, n ? groups.map(g => g.length > 2 ? bow(g.map(([r, y, q = 0]) => [r, y, q]), n === 2 ? 3 : 2) : g) : groups, Math.ceil(s / 8) * 8, x, z, ez);
      if (!n && seg >= s) return super.loft(mat, groups, seg, x, z, ez);
      let P = [], hard = new Set(); const b = this._b(mat), out = () => { if (P.length > 1) turn(b, x, 0, z, P, { sides: s, sub: small ? n === 2 ? 2 : 1 : n === 2 ? Math.round(3 * K()) : n === 1 ? 2 : 1, r: small ? 0 : Math.min(wear(mat), R * 0.1) / k, ph: Math.PI / 2, u: TAU * Math.max(...P.map(p => p[0])), v0: P[0][1], hard }); P = []; hard = new Set(); };
      for (const g of groups) { const e = P[P.length - 1], f = g[0], same = e && Math.abs(e[0] - f[0]) < 1e-5 && Math.abs(e[1] - f[1]) < 1e-5, step = e && !same && Math.abs(e[1] - f[1]) * k < R * 0.13 && Math.abs(e[0] - f[0]) * k < R * 0.4 && e[0] > 0 && f[0] > 0; if (e && (DRAWN.test(mat) || !same && !step)) out(); if (P.length) { hard.add(P.length - 1); if (step) hard.add(P.length); } for (let i = P.length && !step ? 1 : 0; i < g.length; i++) P.push([g[i][0], g[i][1]]); } out();
    }
    tube(mat, path, rad, k = 5) {
      const f = typeof rad === 'function', S = this.size(), r = (f ? Math.max(rad(0), rad(0.5), rad(1)) : rad) * S, m = path[path.length >> 1], n = this.near(m.y, m.x, m.z), l = path.length; let turnMax = 0;
      for (let i = 1; i < l - 1; i++) { const a = path[i].clone().sub(path[i - 1]), b = path[i + 1].clone().sub(path[i]), t = a.angleTo(b); if (t < 1.05) turnMax = Math.max(turnMax, t); }
      const P = n ? bow(path, clamp(Math.round(turnMax / (n === 2 ? 0.24 : 0.4)), 1, 4)) : path, s = Math.max(k, n === 2 ? r < 0.006 ? 6 : r < 0.02 ? 8 : sides(r, 2) : n === 1 ? r < 0.02 ? 5 : sides(r, 1) : k); super.tube(mat, P, rad, s);
      if (!n || path[0].distanceTo(path[l - 1]) < r * 2) return; const g = this.buf(mat);
      for (const [i, j, t] of [[0, 1, 0], [P.length - 1, P.length - 2, 1]]) { const q = f ? rad(t) : rad; if (q * S < 0.004) continue; const T = P[i].clone().sub(P[j]).normalize(), N = (Math.abs(T.y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0)).cross(T).normalize(), B = T.clone().cross(N), c = this.vert(g, P[i].clone().addScaledVector(T, q * 0.45), T, 0, 0); for (let a = 0; a <= s; a++) { const w = a / s * TAU, d = N.clone().multiplyScalar(Math.cos(w)).addScaledVector(B, Math.sin(w)); this.vert(g, P[i].clone().addScaledVector(d, q), d.clone().addScaledVector(T, 0.6), Math.cos(w) * q, Math.sin(w) * q); if (a) g.i.push(c, c + a, c + a + 1); } }
    }
    sweep(mat, path, side, prof) { const m = path[path.length >> 1]; super.sweep(mat, this.near(Math.min(m.y, path[0].y), m.x, m.z) ? bow(path, 2) : path, side, prof); }
    ribbon(mat, pts, w, rel, z, flat) {
      const n = flat ? 0 : this.near(pts[0][1], pts[0][0], z); if (!n) return super.ribbon(mat, pts, w, rel, z, flat); if (pts.length > 2) pts = bow(pts, n === 2 ? 3 : 2);
      const S = n === 2 ? [[-0.5, 0, -1.6], [-0.34, 0.66, -0.9], [0, 1, 0], [0.34, 0.66, 0.9], [0.5, 0, 1.6]] : [[-0.5, 0, -1.4], [0, 1, 0], [0.5, 0, 1.4]], m = pts.length, g = this._b(mat).room(m * S.length, m * S.length * 6), i0 = g.nv;
      for (let i = 0; i < m; i++) { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(m - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l; for (const [o, h, t] of S) { const x = pts[i][0] + nx * o * w, y = pts[i][1] + ny * o * w; g.v(x, y, z + h * rel, nx * t, ny * t, 1, x, y); } }
      g.grid(i0, m, S.length);
    }
    done(name) {
      const G = new THREE.Group(); G.name = name;
      for (const [mat, g] of this.g) {
        const f = this.mal.get(mat), a = g.p.length / 3, nv = a + (f?.nv ?? 0), ni = g.i.length + (f?.ni ?? 0); if (!ni) continue; const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), U = new Float32Array(nv * 2), I = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni); P.set(g.p); N.set(g.n); U.set(g.t); I.set(g.i);
        if (f) { P.set(f.P.subarray(0, f.nv * 3), a * 3); U.set(f.U.subarray(0, f.nv * 2), a * 2); for (let i = 0; i < f.nv * 3; i += 3) { const x = f.N[i], y = f.N[i + 1], z = f.N[i + 2], l = Math.sqrt(x * x + y * y + z * z) || 1; N[a * 3 + i] = x / l; N[a * 3 + i + 1] = y / l; N[a * 3 + i + 2] = z / l; } for (let i = 0, k = g.i.length; i < f.ni; i++) I[k + i] = f.I[i] + a; }
        const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.BufferAttribute(P, 3)); b.setAttribute('normal', new THREE.BufferAttribute(N, 3)); b.setAttribute('uv', new THREE.BufferAttribute(U, 2)); if (colours(this.M[mat])) b.setAttribute('color', new THREE.BufferAttribute(new Float32Array(nv * 3).fill(1), 3)); b.setIndex(new THREE.BufferAttribute(I, 1));
        const m = new THREE.Mesh(b, this.M[mat]); m.name = `${name}_${mat}`; m.castShadow = m.receiveShadow = true; G.add(m);
      }
      Object.assign(G.userData, { colliders: this.col, lights: this.lights, anchors: this.anchors }); return G;
    }
  };
}
/** How many segments an arch needs to look round: never fewer than it had. */
export const archSegs = (segs, span) => segs > 40 || half() ? segs : Math.max(segs, 2 * Math.round(clamp(Math.PI * span / 4 / (Q.detail >= 5 ? 0.035 : 0.055), segs / 2, segs * (Q.detail >= 5 ? 2 : 1.4))));
/** The front (and back) of a wall round an opening, with the arris worn. op: the opening, walked up, over and down. Gives back the outline the wall must leave free, and how much the lip takes. */
export function arris(b, mat, op, zf, zb, closed = false) { op = clean(op, closed); const r = Math.min(0.016, wear(mat) * 1.25); if (zf !== null) lip(b, mat, op, zf, r, closed, 1); if (zb !== null) lip(b, mat, op, zb, r, closed, -1); return { out: aside(op, r, closed), r }; }
/** A moulding that follows a plan [[x, z], ...], outside on the right hand; mit: its mitres, out: the outward direction of each stretch. */
export function runMould(b, mat, plan, prof, closed, out, mit) {
  const F = moulded(prof, wear(mat) * 0.6, Q.detail >= 5 ? 5 : 3), n = plan.length, np = F.length, g = b._b(mat); let u = 0;
  out.forEach((o, i) => { const a = plan[i], c = plan[(i + 1) % n], ma = mit[i], mc = mit[(i + 1) % n], l = Math.hypot(c[0] - a[0], c[1] - a[1]), N = out.length, at = j => { const q = closed ? out[(j + N) % N] : out[j]; return q && q[0] * o[0] + q[1] * o[1] > 0.8 ? [q[0] + o[0], q[1] + o[1]] : o; }, na = at(i - 1), nc = at(i + 1), k = g.nv; g.room(np * 2, np * 6);
    for (const [p, m, d, w] of [[a, ma, na, 0], [c, mc, nc, l]]) { const s = 1 / Math.hypot(d[0], d[1]); for (const q of F) g.v(p[0] + m[0] * q.a, q.b, p[1] + m[1] * q.a, d[0] * s * q.na, q.nb, d[1] * s * q.na, u + w, prof[0][1] + q.s); } u += l;
    for (let j = 0; j < np - 1; j++) { const s = k + j; g.q(s, s + np, s + np + 1, s + 1); } });
}
/** The foot and the impost of a square shaft: a moulding all round, from y up, h tall, e out from a shaft of half widths hx, hz. */
const ROUND = [[0, 1], [1, 0], [0, -1], [-1, 0]], MITRE = [[-1, 1], [1, 1], [1, -1], [-1, -1]];
export const impost = (y, h, e) => [[0, y], [e * 0.16, y], [e * 0.16, y + h * 0.16], [e * 0.8, y + h * 0.54], [e, y + h * 0.58], [e, y + h], [-0.02, y + h]];
export const foot = (y, h, e) => [[e, y], [e, y + h * 0.56], [e * 0.72, y + h * 0.6], [e * 0.84, y + h * 0.7], [e * 0.72, y + h * 0.8], [e * 0.34, y + h * 0.84], [e * 0.16, y + h], [-0.02, y + h]];
export function girdle(b, mat, x, z, hx, hz, prof) { runMould(b, mat, [[x - hx, z + hz], [x + hx, z + hz], [x + hx, z - hz], [x - hx, z - hz]], prof, true, ROUND, MITRE); }
/** The same moulding along any plan [[x, z], ...], outside on the right hand of the walk. */
export function skirt(b, mat, plan, prof, closed = false) {
  const n = plan.length, N = n - (closed ? 0 : 1), out = Array.from({ length: N }, (_, i) => { const p = plan[i], q = plan[(i + 1) % n], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [-(q[1] - p[1]) / l, (q[0] - p[0]) / l]; });
  runMould(b, mat, plan, prof, closed, out, plan.map((_, i) => { const a = out[closed ? (i - 1 + N) % N : Math.max(0, i - 1)], c = out[closed ? i % N : Math.min(N - 1, i)], x = a[0] + c[0], z = a[1] + c[1], k = 2 / Math.max(0.3, x * x + z * z); return [x * k, z * k]; }));
}
/** A stone that broke off a wall: the block w x h x d with some corners and edges struck off and its faces no longer flat. g: a Malla. */
export function broken(g, w, h, d, seed) {
  const H = [w / 2, h / 2, d / 2], m = Math.min(w, h, d), R = i => dice(seed * 1.7 + i, seed * 0.31, i * 2.3), cut = [], pt = [0, 0, 0], S = [w, h, d], a0 = [0, 0, 0], a1 = [0, 0, 0], a2 = [0, 0, 0];
  for (let i = 0; i < 4; i++) { const s = [0, 1, 2].map(k => (R(i * 7 + k) > 0.5 ? 1 : -1) * (0.35 + R(i * 7 + k + 3))); if (i > 1) s[Math.floor(R(i + 50) * 3)] *= 0.12; const l = Math.hypot(...s), n = s.map(x => x / l); cut.push([n, Math.abs(n[0]) * H[0] + Math.abs(n[1]) * H[1] + Math.abs(n[2]) * H[2] - m * (0.06 + 0.2 * R(i + 20))]); }
  const f = (p, q, a, s, u, v, o) => {
    pt[a] = s ? H[a] : -H[a]; pt[p] = u * S[p] - H[p]; pt[q] = v * S[q] - H[q]; let x = pt[0], y = pt[1], z = pt[2]; for (const [n, l] of cut) { const e = x * n[0] + y * n[1] + z * n[2] - l; if (e > 0) { x -= n[0] * e; y -= n[1] * e; z -= n[2] * e; } }
    const k = m * 0.011, c = 9 / m; o[0] = x + k * Math.sin(y * c + seed) * Math.cos(z * c * 1.3 + seed * 2); o[1] = y + k * Math.sin(z * c * 1.1 + seed * 3) * Math.cos(x * c + seed); o[2] = z + k * Math.sin(x * c * 1.2 + seed * 5) * Math.cos(y * c * 0.9 + seed); return o; };
  const cell = Q.detail >= 5 ? 0.03 : half() ? 0.13 : 0.06, few = half() ? 2 : 3;
  for (let a = 0; a < 3; a++) for (let s = 0; s < 2; s++) {
    const p = (a + 1) % 3, q = (a + 2) % 3, nu = Math.round(clamp(S[p] / cell, few, 16)), nv = Math.round(clamp(S[q] / cell, few, 16)), i0 = g.nv, t = s ? 1 : -1; g.room((nu + 1) * (nv + 1), 0);
    for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const u = i / nu, v = j / nv; f(p, q, a, s, u, v, a0); f(p, q, a, s, u + 0.02, v, a1); f(p, q, a, s, u, v + 0.02, a2); const x1 = a1[0] - a0[0], y1 = a1[1] - a0[1], z1 = a1[2] - a0[2], x2 = a2[0] - a0[0], y2 = a2[1] - a0[1], z2 = a2[2] - a0[2]; g.v(a0[0], a0[1], a0[2], (y1 * z2 - z1 * y2) * t, (z1 * x2 - x1 * z2) * t, (x1 * y2 - y1 * x2) * t, a === 0 ? a0[2] : a0[0], a === 1 ? a0[2] : a0[1]); }
    g.grid(i0, nu + 1, nv + 1, s === 1);
  }
}
/** A square pier with both, for the builders of the monuments. */
export function pier(b, mat, x, z, y, h, r) { b.box(mat, x, y, z, r * 2.6, h, r * 2.6, 'du'); girdle(b, mat, x, z, r * 1.3, r * 1.3, foot(y, r * 1.1, r * 0.25)); girdle(b, mat, x, z, r * 1.3, r * 1.3, impost(y + h - r * 1.3, r * 1.3, r * 0.35)); }
// A line laid on a round body at(a, t): w wide, h proud, thin at its edges. L: [[a, t], ...]
function vein(b, mat, at, L, w, h) {
  const n = L.length, P = L.map(q => at(q[0], q[1])), O = new THREE.Vector3(), rows = P.map((p, i) => { const T = P[Math.min(n - 1, i + 1)].clone().sub(P[Math.max(0, i - 1)]).normalize(), [u, t] = L[i], N = at(u + 0.02, t).sub(at(u - 0.02, t)).cross(at(u, Math.min(1, t + 0.02)).sub(at(u, Math.max(0, t - 0.02)))).normalize(), S = O.crossVectors(N, T).clone(), k = typeof w === 'function' ? w(i / (n - 1)) : w; return [-1, 0, 1].map(s => p.clone().addScaledVector(S, s * k / 2).addScaledVector(N, s ? -0.12 * h : h)); });
  b.grid(mat, rows);
}
/** The carved capital of a Nasrid column: a drum bound by a band of loops, and over it a square block of leaves with a cone at each corner. From y up, h tall; r: the shaft. */
export function nasrid(b, mat, x, y, z, r, h) {
  const top = Q.detail >= 5, W = top ? 64 : half() ? 24 : 40, H = top ? 14 : half() ? 6 : 9, R = t => t < 0.36 ? 0.93 + 0.09 * t / 0.36 : t < 0.5 ? 1.02 + (t - 0.36) / 0.14 * 0.09 : 1.11 + (t - 0.5) / 0.5 * 0.33, S = t => t < 0.3 ? 0 : t < 0.52 ? (t - 0.3) / 0.22 * 0.85 : 0.85 + (t - 0.52) * 0.22;
  const at = (a, t) => { const C = Math.cos(-a), Z = Math.sin(-a), sq = 1 / Math.max(Math.abs(C), Math.abs(Z)), k = r * R(t) * (1 + (sq - 1) * S(t)); return new THREE.Vector3(x + C * k, y + t * h, z + Z * k); }, row = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n));
  b.grid(mat, row(W, i => row(H, t => at(i * TAU, t))), { closed: true }); const m = top ? 12 : 8;
  for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * TAU; vein(b, mat, at, row(m, t => { const g = Math.PI * (1.18 - 1.36 * t); return [a - Math.cos(g) * 0.31, 0.12 + Math.sin(g) * 0.17]; }), r * 0.13, r * 0.075); if (top) vein(b, mat, at, row(4, t => [a, 0.03 + t * 0.17]), t => r * 0.16 * Math.sin(0.35 + t * 2.6), r * 0.06); }
  vein(b, mat, at, row(W, t => [t * TAU, 0.345]), r * 0.09, r * 0.05);
  for (let f = 0; f < 4; f++) { const A = f / 4 * TAU, leaf = (s0, t0, s1, t1, w, h = 0.085) => vein(b, mat, at, row(top ? 7 : 5, t => [A + s0 + (s1 - s0) * t * t, t0 + (t1 - t0) * Math.sin(t * 1.45) / Math.sin(1.45)]), t => r * w * (0.12 + Math.sin(Math.PI * Math.min(1, t * 0.97 + 0.03) ** 0.8)), r * h);
    leaf(0, 0.42, 0, 0.88, 0.36, 0.11); for (const s of [-1, 1]) { leaf(s * 0.05, 0.4, s * 0.52, 0.62, 0.24); leaf(s * 0.07, 0.52, s * 0.42, 0.8, 0.2); leaf(s * 0.05, 0.68, s * 0.26, 0.93, 0.15, 0.06); }
    const c = at(A + TAU / 8, 0.77), k = r * 0.17; c.x = x + (c.x - x) * 0.95; c.z = z + (c.z - z) * 0.95; ball(b._b(mat), c.x, c.y, c.z, k, k * 1.35, k, top ? 12 : 8, top ? 8 : 6); vein(b, mat, at, row(5, t => [A + TAU / 8, 0.42 + t * 0.24]), t => r * 0.2 * (0.3 + t * 0.7), r * 0.06); }
}
/** The leaves of a Roman capital: two crowns of acanthus that curl outwards, and a volute under each corner. */
export function acanthus(b, mat, x, y, z, r, h) {
  const top = Q.detail >= 5, nu = top ? 12 : half() ? 4 : 8, nv = top ? 14 : half() ? 6 : 9;
  for (const [n, ph, l, w, d0] of [[8, 0, 0.36, 0.41, 0.95], [8, 0.5, 0.62, 0.36, 0.93]]) for (let i = 0; i < n; i++) { const a = (i + ph) / n * TAU, sa = Math.sin(a), ca = Math.cos(a), L = h * l, c = r * 0.13;
    b.grid(mat, Array.from({ length: nu + 1 }, (_, p) => { const s = p / nu * 2 - 1; return Array.from({ length: nv + 1 }, (_, q) => { const t = q / nv, k = Math.min(1, t / 0.6), g = Math.max(0, t - 0.6) / 0.4 * 3.5, m = 1 - 0.45 * (g / 3.5) ** 2, u = s * r * w * (0.82 + 0.3 * Math.sin(k * 2.5)) * m, d = r * (d0 + 0.1 * k * k * (l > 0.5 ? 1.7 : 1)) + c * (1 - Math.cos(g)) + r * (0.035 * Math.cos(s * Math.PI * 3) * (1 - 0.5 * k) + 0.05 - 0.16 * s * s * s * s * (1 - g / 5)); return new THREE.Vector3(x + sa * d + ca * u, y + L * k + c * Math.sin(g), z + ca * d - sa * u); }); })); }
  for (let i = 0; i < 4; i++) { const a = (i + 0.5) / 4 * TAU, sa = Math.sin(a), ca = Math.cos(a), at = (d, e) => new THREE.Vector3(x + sa * d * r, y + e * h, z + ca * d * r), P = [at(1.0, 0.42), at(1.1, 0.62)]; for (let j = 0; j <= 12; j++) { const t = j / 12, g = Math.PI * (0.95 - 2.9 * t), q = 0.25 * (1 - 0.8 * t); P.push(at(1.5 + Math.cos(g) * q, 0.725 + Math.sin(g) * q * r / h)); } b.tube(mat, P, t => r * (0.09 - 0.045 * t), 7); }
}
