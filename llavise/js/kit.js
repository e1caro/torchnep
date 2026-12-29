// Llavisé — the architecture kit: Sevillian houses, walls, doors, windows, balconies, roofs, paving, alleys.
// Conventions in DESIGN.md: metres, Y up, facing +Z, UVs in metres, shared materials from M (never cloned).
import * as THREE from 'three';
import { colours } from './juntos.js';
import { Q } from './core.js';
import { numerosDeCasa } from './rotulo.js';
import { fine, finer, stamp, band as fineBand, reveal as fineReveal, tiles as fineTiles, ridge as fineRidge, sprig as fineSprig, relief, stud, corner as roundCorner, lip, rim, wear, tube, flow, dice, tread, kerb, baluster, geranium as fineGeranium, plain, half, level, twofold } from './fino.js';

let SHEET = false; // the modelled leaf sheet (M.hojas) is there; if not, plants are made of single cards
const CELL = { bright: 0, mid: 1, dense: 2, bugan: 4, geraR: 5, geraP: 8, geraL: 10, buganL: 11, colgante: 13, aspidistra: 14, helecho: 15 }; // as LEAF in props.js
let LEAVES = null; // the same leaves in relief (M.relieve), on high and ultra
let PIECES = null; // the sculpted lantern and its bracket (M.piezas, material M.enseres)
let WOOD = false, LOUVRE = 4; // the joiner's sheet (M.puertas): 0 studs, 1 panels, 2 green panels, 3 squares; 4, 5 louvres, 6 panels, 7 old boards. LOUVRE: the colour of the shutters of the house being built
const CLAY = 0.1; // M.barro is a tiled floor: turned clay (pots, pipes) samples inside one plain tile of it
const STOREY = 3.2, WARM = 0xffb45e;

function rng(seed) {
  let a = (Math.imul((seed | 0) + 11, 0x9e3779b1) ^ 0x5bd1e995) >>> 0;
  const f = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f(); f();
  f.range = (lo, hi) => lo + (hi - lo) * f();
  f.pick = a => a[Math.min(a.length - 1, Math.floor(f() * a.length))];
  f.chance = p => f() < p;
  return f;
}

// ---------------------------------------------------------------------------------------------------------------
// Mesh builder: one indexed buffer per material. Faces get metre-true UVs from their own plane (u runs level,
// v runs up the face), taken in the local space of the part, so a 1 m pattern is 1 m on every face at any angle.
// ---------------------------------------------------------------------------------------------------------------
const _n = new THREE.Vector3(), _t = new THREE.Vector3(), _v = new THREE.Vector3(), _e1 = new THREE.Vector3(), _e2 = new THREE.Vector3(), _p = new THREE.Vector3(), _nm = new THREE.Matrix3();

class Builder {
  constructor() { this.buf = new Map(); this.m = new THREE.Matrix4(); this.stack = []; this.tris = 0; this.colliders = []; this.lights = []; }
  push(x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0) {
    this.stack.push(this.m.clone());
    this.m.multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')).setPosition(x, y, z));
    return this;
  }
  pop() { this.m = this.stack.pop(); return this; }
  world(x, y, z) { const p = new THREE.Vector3(x, y, z).applyMatrix4(this.m); return [p.x, p.y, p.z]; }
  collide(sx, sy, sz, x, y, z) {
    const e = this.m.elements; let rotY = Math.atan2(e[8], e[0]);
    const q = Math.round(rotY / (Math.PI / 2));
    if (Math.abs(rotY - q * Math.PI / 2) < 1e-4) { if (q & 1) [sx, sz] = [sz, sx]; rotY = 0; }
    this.colliders.push({ type: 'box', size: [sx, sy, sz], pos: this.world(x, y, z), rotY });
  }
  light(x, y, z, intensity = 1, range = 9) { this.lights.push({ pos: this.world(x, y, z), color: WARM, intensity, range }); }
  _b(mat) { let b = this.buf.get(mat); if (!b) this.buf.set(mat, b = { p: [], n: [], u: [], i: [] }); return b; }
  absorb(o) {
    for (const [k, s] of o.buf) { const b = this._b(k), base = b.p.length / 3; for (const v of s.p) b.p.push(v); for (const v of s.n) b.n.push(v); for (const v of s.u) b.u.push(v); for (const v of s.i) b.i.push(v + base); }
    this.tris += o.tris; this.colliders.push(...o.colliders); this.lights.push(...o.lights);
  }
  // a ready geometry, scaled by s and turned by ry
  mesh(mat, g, x, y, z, s = 1, ry = 0) {
    const b = this._b(mat), base = b.p.length / 3, m = this.m.clone().multiply(new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z)).scale(_v.set(s, s, s)), { position: P, normal: N, uv: U } = g.attributes; _nm.getNormalMatrix(m);
    for (let i = 0; i < P.count; i++) { _p.fromBufferAttribute(P, i).applyMatrix4(m); _n.fromBufferAttribute(N, i).applyMatrix3(_nm).normalize(); b.p.push(_p.x, _p.y, _p.z); b.n.push(_n.x, _n.y, _n.z); b.u.push(U.getX(i), U.getY(i)); }
    for (const i of g.index.array) b.i.push(base + i); // a sculpted piece is not charged to the budget of its house
  }
  // Convex polygon, counter-clockwise seen from outside. N: optional normal per vertex; U: optional uv per vertex.
  poly(mat, P, N, U) {
    const b = this._b(mat), base = b.p.length / 3;
    _e1.set(P[1][0] - P[0][0], P[1][1] - P[0][1], P[1][2] - P[0][2]);
    _e2.set(P[2][0] - P[0][0], P[2][1] - P[0][1], P[2][2] - P[0][2]);
    _n.crossVectors(_e1, _e2);
    if (_n.lengthSq() < 1e-14 && P[3]) { _e1.copy(_e2); _e2.set(P[3][0] - P[0][0], P[3][1] - P[0][1], P[3][2] - P[0][2]); _n.crossVectors(_e1, _e2); }
    _n.normalize();
    if (Math.abs(_n.y) > 0.999) _t.set(1, 0, 0); else _t.set(_n.z, 0, -_n.x).normalize();
    _v.crossVectors(_n, _t);
    _nm.setFromMatrix4(this.m);
    const fn = _e1.copy(_n).applyMatrix3(_nm).normalize().clone();
    for (let i = 0; i < P.length; i++) {
      const q = P[i]; _p.set(q[0], q[1], q[2]);
      if (U) b.u.push(U[i][0], U[i][1]); else b.u.push(_p.dot(_t), _p.dot(_v));
      _p.applyMatrix4(this.m); b.p.push(_p.x, _p.y, _p.z);
      if (N) { _e2.set(N[i][0], N[i][1], N[i][2]).applyMatrix3(_nm).normalize(); b.n.push(_e2.x, _e2.y, _e2.z); } else b.n.push(fn.x, fn.y, fn.z);
    }
    for (let i = 2; i < P.length; i++) b.i.push(base, base + i - 1, base + i);
    this.tris += P.length - 2;
  }
  // Box by its min and max corners. `skip` lists faces to leave out: f b l r t u (front +Z, back, left -X, right, top, under)
  box(mat, x0, y0, z0, x1, y1, z1, skip = '') {
    const s = c => !skip.includes(c);
    if (s('f')) this.poly(mat, [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]]);
    if (s('b')) this.poly(mat, [[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]]);
    if (s('r')) this.poly(mat, [[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]]);
    if (s('l')) this.poly(mat, [[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]]);
    if (s('t')) this.poly(mat, [[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]]);
    if (s('u')) this.poly(mat, [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]]);
  }
  // Moulding along X. prof: [[z, y], ...] from the bottom of the wall round the outside to the top.
  mould(mat, x0, x1, prof, caps = true) {
    for (let i = 1; i < prof.length; i++) { const [za, ya] = prof[i - 1], [zb, yb] = prof[i]; this.poly(mat, [[x0, ya, za], [x1, ya, za], [x1, yb, zb], [x0, yb, zb]]); }
    if (caps) { // fan from the wall line, so that hollow (cavetto) profiles stay right
      const zw = Math.min(...prof.map(p => p[0]));
      for (let i = 1; i < prof.length; i++) {
        const [za, ya] = prof[i - 1], [zb, yb] = prof[i]; if (Math.abs(yb - ya) < 1e-5) continue;
        const q = [[za, ya], [zb, yb]]; if (zb > zw + 1e-5) q.push([zw, yb]); if (za > zw + 1e-5) q.push([zw, ya]); if (q.length < 3) continue;
        this.poly(mat, q.map(([z, y]) => [x0, y, z])); this.poly(mat, q.map(([z, y]) => [x1, y, z]).reverse());
      }
    }
  }
  // Turned shape round Y. prof: [[r, y], ...] from bottom to top.
  lathe(mat, x, y, z, prof, seg = 6, smooth = true, ph = 0) {
    const R = prof[1]; const len = [0]; for (let i = 1; i < prof.length; i++) len.push(len[i - 1] + Math.hypot(prof[i][0] - prof[i - 1][0], prof[i][1] - prof[i - 1][1]));
    const nr = prof.map((_, i) => { const a = prof[Math.max(0, i - 1)], c = prof[Math.min(prof.length - 1, i + 1)]; const dy = c[1] - a[1], dr = c[0] - a[0], l = Math.hypot(dy, dr) || 1; return [dy / l, -dr / l]; });
    for (let s = 0; s < seg; s++) {
      const a0 = ph + s / seg * Math.PI * 2, a1 = ph + (s + 1) / seg * Math.PI * 2, c0 = Math.sin(a0), s0 = Math.cos(a0), c1 = Math.sin(a1), s1 = Math.cos(a1);
      for (let i = 1; i < prof.length; i++) {
        const [r0, y0] = prof[i - 1], [r1, y1] = prof[i], P = [], N = [], U = [], n0 = nr[i - 1], n1 = nr[i];
        const k = mat === 'barro' ? 0.12 : 1, o = mat === 'barro' ? CLAY : 0, add = (r, yy, c, si, n, u, v) => { P.push([x + c * r, y + yy, z + si * r]); N.push([c * n[0], n[1], si * n[0]]); U.push([o + u * Math.PI * 2 * R[0] * k, o + (v % 0.8) * k]); };
        add(r0, y0, c0, s0, n0, s / seg, len[i - 1]); if (r0 > 1e-4) add(r0, y0, c1, s1, n0, (s + 1) / seg, len[i - 1]);
        if (r1 > 1e-4) add(r1, y1, c1, s1, n1, (s + 1) / seg, len[i]); add(r1, y1, r1 > 1e-4 ? c0 : c1, r1 > 1e-4 ? s0 : s1, n1, s / seg, len[i]);
        if (P.length > 2) this.poly(mat, P, smooth ? N : null, U);
      }
    }
  }
  // Three-sided bar of side about s; `out` = '+z' '+x' '-x' says which way its edge points. Closed, so it casts a shadow.
  bar(mat, x, y0, y1, z, s = 0.018, out = '+z') {
    const h = s * 0.75, c = out === '+z' ? [[x + s / 2 * 1.2, z - h / 2], [x, z + h], [x - s / 2 * 1.2, z - h / 2]].reverse() : out === '+x' ? [[x - h / 2, z - s * 0.6], [x + h, z], [x - h / 2, z + s * 0.6]].reverse() : [[x + h / 2, z + s * 0.6], [x - h, z], [x + h / 2, z - s * 0.6]].reverse();
    const nr = q => { const l = Math.hypot(q[0] - x, q[1] - z) || 1; return [(q[0] - x) / l, 0, (q[1] - z) / l]; }; // three sides shaded as a round bar
    for (let i = 0; i < 3; i++) { const a = c[i], d = c[(i + 1) % 3]; if (this.thrifty && Math.abs(a[out === '+z' ? 1 : 0] - d[out === '+z' ? 1 : 0]) < 1e-6) continue; /* hidden back face */ this.poly(mat, [[a[0], y0, a[1]], [d[0], y0, d[1]], [d[0], y1, d[1]], [a[0], y1, a[1]]], [nr(a), nr(d), nr(d), nr(a)]); }
  }
  // Cast knot round a bar.
  knot(mat, x, y, z, r = 0.024, h = 0.05) { this.lathe(mat, x, y - h / 2, z, [[r * 0.5, 0], [r, h * 0.3], [r, h * 0.7], [r * 0.5, h]], 5); }
  // Flat iron strap following points in the XY plane, seen from both sides.
  ribbon(mat, pts, z, w = 0.02, two = true) {
    const L = offsetPath(pts, w / 2, false), R = offsetPath(pts, -w / 2, false);
    for (let i = 1; i < pts.length; i++) {
      const q = [[R[i - 1][0], R[i - 1][1], z], [R[i][0], R[i][1], z], [L[i][0], L[i][1], z], [L[i - 1][0], L[i - 1][1], z]];
      this.poly(mat, q); if (two) this.poly(mat, q.slice().reverse());
    }
  }
  build(M, name) {
    const g = new THREE.Group(); g.name = name;
    for (const [mat, b] of this.buf) {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(b.n, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(b.u, 2));
      if (colours(M[mat])) geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(b.p.length).fill(1), 3));
      geo.setIndex(b.i);
      const m = new THREE.Mesh(geo, M[mat]); m.name = `${name}_${mat}`; m.castShadow = m.receiveShadow = true; g.add(m);
    }
    g.userData.colliders = this.colliders; g.userData.lights = this.lights; g.userData.anchors = {};
    return g;
  }
}

// On high and ultra (Q.detail over 1) every part is drawn by the finer builder of fino.js; below, by the one above.
const Fine = finer(Builder), builder = () => fine() ? new Fine() : new Builder(), SEG = n => fine() ? Math.round(n * (Q.detail >= 5 ? 4 : half() ? 1.5 : 2.6)) : n;
/** Is this to be drawn fine? On a phone only what a hand could reach. */
const rich = (b, y) => b.fino && (!half() || b.near(y) > 0);
// ---------------------------------------------------------------------------------------------------------------
// 2D helpers for openings
// ---------------------------------------------------------------------------------------------------------------
function offsetPath(p, w, closed) { // to the left of the direction of travel, mitred
  const n = p.length, out = [];
  for (let i = 0; i < n; i++) {
    const a = p[i - 1] ?? (closed ? p[n - 1] : null), b = p[i], c = p[i + 1] ?? (closed ? p[0] : null);
    const nn = (u, v) => { const dx = v[0] - u[0], dy = v[1] - u[1], l = Math.hypot(dx, dy) || 1; return [-dy / l, dx / l]; };
    const n0 = a ? nn(a, b) : nn(b, c), n1 = c ? nn(b, c) : n0, mx = n0[0] + n1[0], my = n0[1] + n1[1], d = Math.max(0.4, 1 + n0[0] * n1[0] + n0[1] * n1[1]);
    out.push([b[0] + mx / d * w, b[1] + my / d * w]);
  }
  return out;
}
// Outline of an opening, from its lower left corner up, over the head and down to the lower right corner.
function openPath({ x = 0, w, y0 = 0, h, kind = 'gap', seg = 9 }) {
  const a = w / 2, t = y0 + h; seg = SEG(seg);
  if (kind === 'arch' || kind === 'round') { const c = t - a, p = [[x - a, y0]]; for (let i = 0; i <= seg; i++) { const g = Math.PI * (1 - i / seg); p.push([x + a * Math.cos(g), c + a * Math.sin(g)]); } p.push([x + a, y0]); return p; }
  if (kind === 'horseshoe') { const R = a * 1.16, c = t - R, k = Math.acos(a / R), p = [[x - a, y0]]; for (let i = 0; i <= seg + 3; i++) { const g = Math.PI + k - (Math.PI + 2 * k) * i / (seg + 3); p.push([x + R * Math.cos(g), c + R * Math.sin(g)]); } p.push([x + a, y0]); return p; }
  if (kind === 'seg') { const rise = w * 0.14, p = [[x - a, y0]]; for (let i = 0, k = SEG(5); i <= k; i++) { const f = i / k; p.push([x - a + w * f, t - rise * (2 * f - 1) ** 2]); } p.push([x + a, y0]); return p; }
  return [[x - a, y0], [x - a, t], [x + a, t], [x + a, y0]];
}
// Wall face in the plane z, holes cut out of it. top: [[x, y], ...] left to right.
function face(b, mat, x0, x1, top, opens, z, back = false, worn = null) { // worn: { r, y0, y1 } leaves room at both ends for a round corner of radius r
  const hole = o => o.path ?? openPath(o), lows = opens.filter(o => (o.y0 ?? 0) <= 0.001).sort((p, q) => p.x - q.x), holes = opens.filter(o => (o.y0 ?? 0) > 0.001).map(hole);
  const contour = [[x0, 0]]; for (const o of lows) contour.push(...hole(o)); contour.push([x1, 0]); if (worn) contour.push([x1, worn.y0], [x1 - worn.r, worn.y0], [x1 - worn.r, worn.y1], [x1, worn.y1]); for (let i = top.length - 1; i >= 0; i--) contour.push(top[i]); if (worn) contour.push([x0, worn.y1], [x0 + worn.r, worn.y1], [x0 + worn.r, worn.y0], [x0, worn.y0]);
  const V = a => a.map(p => new THREE.Vector2(p[0], p[1])), all = [contour, ...holes].flat();
  const tri = THREE.ShapeUtils.triangulateShape(V(contour), holes.map(V)), bf = b._b(mat), s = back ? -1 : 1, up = (A, B, C) => (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]) > 0;
  if (b.fino) { const k = bf.room(all.length, tri.length * 3).nv; for (const [x, y] of all) bf.v(x, y, z, 0, 0, s, x * s, y); for (const [i, j, l] of tri) if (up(all[i], all[j], all[l]) === !back) bf.t(k + i, k + j, k + l); else bf.t(k + i, k + l, k + j); b.tris += tri.length; return; }
  const base = bf.p.length / 3;
  _nm.setFromMatrix4(b.m); const n = new THREE.Vector3(0, 0, s).applyMatrix3(_nm).normalize();
  for (const [x, y] of all) { _p.set(x, y, z).applyMatrix4(b.m); bf.p.push(_p.x, _p.y, _p.z); bf.n.push(n.x, n.y, n.z); bf.u.push(x * s, y); }
  for (const [i, j, k] of tri) { const A = all[i], B = all[j], C = all[k], ccw = (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]) > 0; if (ccw === !back) bf.i.push(base + i, base + j, base + k); else bf.i.push(base + i, base + k, base + j); }
  b.tris += tri.length;
}
// The inside faces of an opening, from z0 (deep) to z1, with a running u so a pattern does not break on the curve.
function reveal(b, mat, path, z0, z1, closed = false) {
  if (b.fino) return fineReveal(b, mat, path, z0, z1, closed);
  let u = 0; const n = path.length;
  for (let i = 1; i < n + (closed ? 1 : 0); i++) { const a = path[i - 1], c = path[i % n], l = Math.hypot(c[0] - a[0], c[1] - a[1]); if (l < 1e-5) continue;
    b.poly(mat, [[a[0], a[1], z1], [a[0], a[1], z0], [c[0], c[1], z0], [c[0], c[1], z1]], null, [[z1, u], [z0, u], [z0, u + l], [z1, u + l]]); u += l; }
}
// Raised band round an opening. Front face at z + proud, outer edge chamfered when bev > 0.
function band(b, mat, path, width, z, proud, { bev = 0, closed = false, back = z, thin = false } = {}) {
  if (rich(b, path[0][1])) return fineBand(b, mat, path, width, z, proud, { closed, back, thin });
  if (thin) proud = 0.014;
  const O = offsetPath(path, width, closed), I = bev ? offsetPath(path, width - bev, closed) : O, zf = z + proud, zo = bev ? z + proud * 0.35 : zf, n = path.length;
  for (let i = 1; i < n + (closed ? 1 : 0); i++) { const j = i - 1, k = i % n; if (Math.hypot(path[k][0] - path[j][0], path[k][1] - path[j][1]) < 1e-5) continue;
    b.poly(mat, [[...path[j], zf], [...path[k], zf], [...I[k], zf], [...I[j], zf]]);
    if (bev) b.poly(mat, [[...I[j], zf], [...I[k], zf], [...O[k], zo], [...O[j], zo]]);
    if (!thin) b.poly(mat, [[...O[j], zo], [...O[k], zo], [...O[k], back], [...O[j], back]]);
  }
  if (!closed && !thin) for (const [k, s] of [[0, 1], [n - 1, -1]]) { const q = [[...path[k], back], [...path[k], zf], [...O[k], zf], [...O[k], back]]; b.poly(mat, s > 0 ? q : q.reverse()); }
}
// Glass. The uv tells M.vidrio and M.negro which of the four rooms to show behind it (past 50 = a room, see mats.js); the picture is 1 x 1.9 m.
function roomUV(x0, y0, w, h, cell) { const a = w / h * 1.9, su = Math.min(1, a / 1.45), sv = Math.min(1, 1.3 / a), v0 = (1 - sv) * 0.7, u0 = (1 - su) / 2; return (x, y) => [100 + (cell + 0.01 + 0.98 * (u0 + su * (x - x0) / w)) / 4, 0.004 + 0.992 * (v0 + sv * (y - y0) / h)]; }
function pane(b, mat, path, z) {
  const X = path.map(p => p[0]), Y = path.map(p => p[1]), x0 = Math.min(...X), y0 = Math.min(...Y), w = Math.max(...X) - x0, h = Math.max(...Y) - y0, U = roomUV(x0, y0, w, h, Math.floor(Math.abs(Math.sin(x0 * 12.9 + y0 * 78.2 + b.m.elements[12] * 3.7 + b.m.elements[14] * 9.1 + w * 5.3) * 43758.5) % 4)), q = path.slice().reverse();
  b.poly(mat, q.map(p => [p[0], p[1], z]), null, q.map(p => U(p[0], p[1])));
}

// ---------------------------------------------------------------------------------------------------------------
// Small parts
// ---------------------------------------------------------------------------------------------------------------
function scroll(cx, cy, r, turns, start, dir, seg, r1 = 0.3) { const p = []; for (let i = 0; i <= seg; i++) { const f = i / seg, a = start + dir * f * turns * Math.PI * 2, q = r * (1 - (1 - r1) * f); p.push([cx + Math.cos(a) * q, cy + Math.sin(a) * q]); } return p; }

function card(b, mat, x, y, z, nx, ny, nz, s, r) { // one folded leaf or petal, facing roughly (nx, ny, nz)
  const n = new THREE.Vector3(nx + (r() - 0.5) * 0.9, ny + (r() - 0.5) * 0.9 + 0.15, nz + (r() - 0.5) * 0.9).normalize(), a = new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).cross(n).normalize(), c = new THREE.Vector3().crossVectors(n, a), k = s * 0.62;
  const N = [nx * 0.6 + n.x, ny * 0.6 + n.y + 0.2, nz * 0.6 + n.z], P = [[-a.x * s, -a.y * s, -a.z * s], [-c.x * k, -c.y * k, -c.z * k], [a.x * s, a.y * s, a.z * s], [c.x * k, c.y * k, c.z * k]].map(p => [p[0] + x, p[1] + y, p[2] + z]);
  b.poly(mat, P, [N, N, N, N], [[0, 0], [s * 2, 0], [s * 2, s * 2], [0, s * 2]]);
}
// A sprig from the leaf sheet: a square of side s that faces (nx, ny, nz), lit as if it were part of a round crown.
function sprig(b, cell, x, y, z, nx, ny, nz, s, r, roll = r() * 6.28, lean = 0.7, up = 0.35) {
  if (b.fino && !half()) { const q = [nx + (r() - 0.5) * lean, ny + (r() - 0.5) * lean, nz + (r() - 0.5) * lean], l = Math.hypot(...q) || 1; b.tris += fineSprig(b._b('hojas'), cell, x, y, z, nx, ny, nz, s, q.map(v => v / l), roll, up); return; }
  const n = new THREE.Vector3(nx + (r() - 0.5) * lean, ny + (r() - 0.5) * lean, nz + (r() - 0.5) * lean).normalize(), a = new THREE.Vector3(0, 1, 0).cross(n); if (a.lengthSq() < 1e-3) a.set(1, 0, 0); a.normalize(); const c = new THREE.Vector3().crossVectors(n, a), C = Math.cos(roll) * s / 2, S = Math.sin(roll) * s / 2;
  const N = [nx, ny + up, nz], P = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => { const u = i * C - j * S, v = i * S + j * C; return [x + a.x * u + c.x * v, y + a.y * u + c.y * v, z + a.z * u + c.z * v]; }), X = cell % 4, Y = 3 - (cell >> 2), e = 0.004;
  b.poly('hojas', P, [N, N, N, N], [[X + e, Y + e], [X + 1 - e, Y + e], [X + 1 - e, Y + 1 - e], [X + e, Y + 1 - e]].map(q => [q[0] / 4, q[1] / 4]));
}
// A clump of foliage: a dark lumpy core with leaves and flowers scattered over it.
function clump(b, x, y, z, rx, ry, rz, leaves, flowers, r, s = 0.07, core = 5, trail = null) {
  if (SHEET && b.fino && PIECES && rich(b, y)) { const red = r() < 0.6, F = rng(Math.round(x * 977 + y * 331 + z * 557 + r() * 1e6)); for (let i = Math.max(6, Math.round((leaves + flowers) * 0.5)) * 5; i > 0; i--) r();   // as many throws of the house's dice as the plain clump below, so that both houses are the same house
    const g = b._b('hojas'), t0 = g.ni, n = b.near(y) - b.far; fineGeranium(g, F, x, y, z, (rx + rz) / 2 * 1.12, Math.round((leaves + flowers) * (n > 1 ? 1.1 : n > 0 ? 0.8 : 0.55)), red, CELL, true, { lod: half() ? 0.5 : n, droop: trail ? 0.5 : 0.2, trail: trail ? trail[2] * (n > 0 ? 1 : 0.8) : 0, rim: rx * 0.68, from: ry * 0.72, way: trail && [trail[0], trail[1]] }); b.tris += half() ? leaves + flowers : (g.ni - t0) / 3; return; }   // a phone's house pays for it what the plain clump costs, and keeps the rest of its dress
  if (SHEET) { const n = Math.max(6, Math.round((leaves + flowers) * (b.fino && !half() ? 1.5 : 0.5))), f = r() < 0.6 ? CELL.geraR : CELL.geraP, q = r() * 6.28; for (let i = 0; i < n; i++) { const e = 1.25 - 1.5 * i / n, a = q + i * 2.4, c = Math.cos(e), nx = Math.cos(a) * c, ny = Math.sin(e), nz = Math.sin(a) * c; const k = b.fino && !half() ? 0.5 + 0.4 * r() : 0.6; sprig(b, i % 3 === 2 ? CELL.geraL : f, x + nx * rx * k, y + ny * ry * k, z + nz * rz * k, nx, ny, nz, (rx + ry + rz) / 3 * (b.fino && !half() ? 1.2 + r() * 0.5 : 1.75 + r() * 0.5), r); } return; }
  if (core) b.lathe('hoja', x, y, z, [[0, -ry * 0.85], [0.8, -ry * 0.15], [0.62, ry * 0.5], [0, ry * 0.85]].map(([q, h], i) => [q * Math.min(rx, rz) * (0.9 + r() * 0.2), h]), core, true, r() * 6);
  for (let i = 0; i < leaves + flowers; i++) {
    const a = r() * Math.PI * 2, e = Math.asin(r() * 1.7 - 0.7), c = Math.cos(e), nx = Math.cos(a) * c, ny = Math.sin(e), nz = Math.sin(a) * c, k = 0.8 + r() * 0.35;
    card(b, i < leaves ? 'hoja' : 'flor', x + nx * rx * k, y + ny * ry * k, z + nz * rz * k, nx, ny, nz, s * (0.75 + r() * 0.5), r);
  }
}
// Bougainvillea: a lumpy mantle lying over a wall top (height h, half thickness t) with a ragged hem on the +Z side, flowers set close on its skin.
function vine(b, x0, x1, h, t, r) {
  const n = Math.max(6, Math.round((x1 - x0) / 0.3)), G = [], ph = r() * 9, drift = (u, v) => Math.sin(u * 1.15 + ph) + Math.sin(v * 2.1 + u * 0.7 + ph * 2);
  for (let i = 0; i <= n; i++) {
    const f = i / n, x = x0 + (x1 - x0) * f, e = Math.sqrt(Math.max(0, 1 - (2 * f - 1) ** 2)), k = 0.35 + 0.65 * e, drop = 0.16 + e * (0.42 + 0.34 * Math.sin(ph + i * 0.9) + 0.35 * r() ** 2), J = () => (r() - 0.5) * 0.09;
    G.push([[h - 0.12, -t - 0.2], [h + 0.3 * k + 0.12, -t * 0.7], [h + 0.52 * k + 0.1, t * 0.5], [h + 0.22 * k + 0.06, t + 0.3 * k], [h - drop * 0.45, t + 0.13 + 0.17 * k], [h - drop, t + 0.05]].map(([y, z], m) => [x + J() * (i % n ? 1 : 0.3), y + (m === 5 ? 0 : J()), z + (m === 5 ? 0 : J())]));
  }
  const N = G.map((c, i) => c.map((p, m) => { const a = G[Math.min(n, i + 1)][m], d = G[Math.max(0, i - 1)][m], e = c[Math.min(5, m + 1)], g = c[Math.max(0, m - 1)]; const v = new THREE.Vector3(g[0] - e[0], g[1] - e[1], g[2] - e[2]), u = new THREE.Vector3(a[0] - d[0], a[1] - d[1], a[2] - d[2]); return u.cross(v).normalize().toArray(); }));
  for (let i = 0; i < n; i++) for (let m = 0; m < 5; m++) { const q = [[i, m + 1], [i + 1, m + 1], [i + 1, m], [i, m]], T = (i + m) & 1 ? [[0, 1, 2], [0, 2, 3]] : [[0, 1, 3], [1, 2, 3]];
    for (const t of T) { const k = t.map(j => q[j]), cu = (k[0][0] + k[1][0] + k[2][0]) / 3, cv = (k[0][1] + k[1][1] + k[2][1]) / 3; const P = k.map(([a, c]) => G[a][c]), Q = k.map(([a, c]) => N[a][c]); if (SHEET) b.poly('hojas', P, Q, [[2.1, 3.1], [2.9, 3.1], [2.5, 3.9]].map(e => [e[0] / 4, e[1] / 4])); else b.poly(drift(cu, cv) + (r() - 0.5) * 1.1 > 0.45 ? 'flor' : 'hoja', P, Q); } }
  const at = (u, v) => { const i = Math.min(n - 1, Math.floor(u)), m = Math.min(4, Math.floor(v)), fu = u - i, fv = v - m, L = A => [0, 1, 2].map(k => (A[i][m][k] * (1 - fu) + A[i + 1][m][k] * fu) * (1 - fv) + (A[i][m + 1][k] * (1 - fu) + A[i + 1][m + 1][k] * fu) * fv); return [L(G), L(N)]; };
  if (SHEET) {
    for (let i = 0, q = n * (b.fino && !half() ? 26 : 9); i < q; i++) { const u = ((i * 0.618034) % 1) * n, v = 0.9 + r() * 4.05, [p, m] = at(u, v), o = r() * 0.07; sprig(b, drift(u, v) + (r() - 0.5) * 1.4 > -0.35 ? CELL.bugan : CELL.buganL, p[0] + m[0] * o, p[1] + m[1] * o, p[2] + m[2] * o, ...m, b.fino && !half() ? 0.24 + r() * 0.18 : 0.36 + r() * 0.2, r, undefined, 1.0); }
    for (let i = 1; i < n; i++) { const g = G[i][5], l = 1 + Math.floor(r() ** 2 * 4); for (let q = 0; q < l; q++) sprig(b, (i + q) % 3 ? CELL.bugan : CELL.buganL, g[0] + (r() - 0.5) * 0.12, g[1] - 0.04 - q * 0.17, g[2] + 0.03, 0, 0.1, 1, 0.36 - q * 0.05, r); }
    return;
  }
  for (let i = 0, q = n * 19; i < q; i++) { // flowers gather in drifts, leaves fill between
    const u = r() * n, v = 1.2 + r() * 3.8, [p, m] = at(u, v), fl = drift(u, v) > (r() < 0.75 ? 0.0 : -1.2), lf = drift(u, v) > 0.35, o = 0.02 + r() * 0.05; card(b, fl && !(lf && r() < 0.35) ? 'flor' : 'hoja', p[0] + m[0] * o, p[1] + m[1] * o, p[2] + m[2] * o, ...m, 0.09 + r() * 0.05, r);
  }
  for (let i = 1; i < n; i++) { const g = G[i][5], l = 2 + Math.floor(r() ** 2 * 7); for (let q = 0; q < l; q++) card(b, q % 3 === 1 ? 'hoja' : 'flor', g[0] + (r() - 0.5) * 0.1, g[1] - 0.02 - q * 0.075, g[2] + 0.02, 0, 0.1, 1, 0.1 - q * 0.007, r); } // trailing ends
}
/** A rain pipe on the wall plane z: lengths of clay set one in the mouth of the next (or of painted zinc, soldered in rings), held by iron hoops, its foot of cast iron with a shoe that throws the water on the street. */
function downpipe(b, m, x, z, H) {
  const zc = z + 0.085, n = b.fino ? b.near(0.5) - b.far : 0; b.box(m, x - 0.09, H - 0.36, z + 0.02, x + 0.09, H - 0.2, z + 0.17, 'b');
  if (n < 1) { b.lathe(m, x, 0.95, zc, [[0.045, 0], [0.045, H - 1.3]], 5); b.lathe('hierro', x, 0.12, zc, [[0.052, 0], [0.052, 0.85]], 5); return; }
  const paid = b.tris, k = n > 1 ? 14 : 9, clay = m === 'barro', L = clay ? 0.62 : 1.15, top = H - 0.3, near = Math.min(top, n > 1 ? 4.6 : 3.4);
  let y = 0.93; for (; y < near - 0.2; y += L) { const e = Math.min(L, top - y), w = clay ? 0.0565 : 0.0495; b.lathe(m, x, y, zc, clay ? [[0.043, 0], [0.043, e - 0.085], [0.047, e - 0.075], [w, e - 0.062], [w, e - 0.012], [w - 0.003, e - 0.003], [0.043, e]] : [[0.044, 0], [0.044, e - 0.03], [w, e - 0.024], [w, e - 0.008], [0.044, e]], k); }
  if (y < top) b.lathe(m, x, y, zc, [[0.044, 0], [0.044, top - y]], 7);
  for (let h = clay ? 1.42 : 1.5; h < near; h += clay ? 1.24 : 1.15) { b.lathe('hierro', x, h, zc, [[0.045, 0], [0.051, 0.002], [0.051, 0.028], [0.045, 0.03]], k); for (const s of [-1, 1]) b.box('hierro', x + (s < 0 ? -0.085 : 0.044), h, z, x + (s < 0 ? -0.044 : 0.085), h + 0.03, z + 0.012, 'b'); }
  b.lathe('hierro', x, 0.2, zc, [[0.049, 0], [0.049, 0.62], [0.052, 0.63], [0.063, 0.645], [0.064, 0.72], [0.066, 0.735], [0.066, 0.76], [0.058, 0.765], [0.046, 0.75]], k); b.lathe('hierro', x, 0.36, zc, [[0.049, 0], [0.055, 0.006], [0.055, 0.02], [0.049, 0.026]], k);
  const g = b._b('hierro'); if (g.v) tube(g, [[x, 0.215, zc], [x, 0.15, zc + 0.006], [x, 0.1, zc + 0.035], [x, 0.075, zc + 0.08], [x, 0.066, zc + 0.125], [x, 0.0655, zc + 0.127], [x, 0.0665, zc + 0.09]], 0.049, 0.049, k, { up: [1, 0, 0], caps: false, taper: t => t > 0.8 ? 0.86 : 1 });
  b.tris = paid + 40;
}
function pot(b, x, y, z, s, r, rich = true, trail = null) {
  if (PIECES?.tiesto && b.fino && b.near(y) - b.far > (s > 1.5 ? 0 : 1)) { b.mesh('enseres', PIECES.tiesto_l ?? PIECES.tiesto, x, y, z, s * 0.4167, r() * 6.28); } else b.lathe('barro', x, y, z, b.fino && b.near(y) - b.far > 0 ? [[0, 0], [0.066 * s, 0], [0.072 * s, 0.01 * s], [0.098 * s, 0.14 * s], [0.12 * s, 0.146 * s], [0.128 * s, 0.158 * s], [0.13 * s, 0.186 * s], [0.124 * s, 0.2 * s], [0.108 * s, 0.2 * s], [0.1 * s, 0.17 * s], [0, 0.168 * s]] : [[0.066 * s, 0], [0.1 * s, 0.145 * s], [0.123 * s, 0.15 * s], [0.128 * s, 0.2 * s], [0.108 * s, 0.2 * s], [0.1 * s, 0.17 * s]], 9, true, r());
  clump(b, x, y + 0.27 * s, z, 0.16 * s, 0.13 * s, 0.16 * s, (rich ? 8 : 6) + (s > 1.5 ? 6 : 0), (rich ? 8 : 6) + (s > 1.5 ? 6 : 0), r, Math.min(0.09, 0.067 * s), s > 1.5 ? 5 : 0, trail);
}
function lantern(b, x, y, z, reach = 0.42, wall = true) { // iron bracket from the wall plane z, farol hung from its tip
  if (PIECES?.farol_l) { // the sculpted one, in the same space: on a wall it stands on its bracket, else it hangs
    const s = 0.58, y0 = y - (wall ? 0.42 : 0.5), zc = z + reach, q = Math.SQRT2 * s; if (wall) b.mesh('enseres', PIECES.brazo_l, x, y0 - 0.09 * reach / 0.5, z, reach / 0.5);
    b.mesh('enseres', PIECES.farol_l, x, y0, zc, s); b.lathe('vidrio', x, y0, zc, [[0.108 * q, 0.13 * s], [0.184 * q, 0.495 * s]], 4, false, Math.PI / 4); b.light(x, y - 0.22, zc + 0.02, 1, 9); return;
  }
  if (wall) {
    b.box('hierro', x - 0.03, y - 0.28, z, x + 0.03, y + 0.1, z + 0.02, 'b');
    b.box('hierro', x - 0.012, y - 0.012, z, x + 0.012, y + 0.012, z + reach + 0.04, 'b');
    b.push(x, y, z, -Math.PI / 2); b.ribbon('hierro', [[0.01, -0.24], [reach * 0.34, -0.2], [reach * 0.6, -0.09], [reach * 0.5, -0.03], [reach * 0.4, -0.08]], 0, 0.02); b.pop();
  }
  const zc = z + reach, t = y - 0.07, H = 0.3, a = 0.12, c = 0.075, q = Math.SQRT2;
  b.lathe('vidrio', x, t - H - 0.02, zc, [[c * q * 0.9, 0], [a * q * 0.94, H]], 4, false, Math.PI / 4);
  b.lathe('hierro', x, t - H - 0.08, zc, [[0, 0], [c * q * 1.1, 0.045], [c * q * 1.1, 0.065]], 4, false, Math.PI / 4);
  b.lathe('hierro', x, t - 0.03, zc, [[a * q * 0.9, -0.005], [a * q * 1.2, 0], [0.05, 0.09], [0.055, 0.12], [0, 0.15]], 4, false, Math.PI / 4);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { // corner irons
    const w = 0.012, p = [[x + sx * c, zc + sz * c], [x + sx * a, zc + sz * a]], y0 = t - H - 0.02, y1 = t - 0.02, e = 0.003;
    const F = (dx, dz) => { const q0 = [[p[0][0] + (dx ? sx * e : -sx * w), y0, p[0][1] + (dx ? -sz * w : sz * e)], [p[0][0] + sx * e, y0, p[0][1] + sz * e], [p[1][0] + sx * e, y1, p[1][1] + sz * e], [p[1][0] + (dx ? sx * e : -sx * w), y1, p[1][1] + (dx ? -sz * w : sz * e)]]; b.poly('hierro', ((dx ? -1 : 1) * sx * sz > 0) ? q0 : q0.reverse()); };
    F(1, 0); F(0, 1);
  }
  b.light(x, t - H * 0.5, zc + 0.02, 1, 9);
}
// Row of round tiles running down a slope from A = [y, z] to B = [y, z] (B is the eave), whitewashed mortar at the ends.
function tiles(b, x0, x1, A, B, per = 0.29, cap = 'cal') {
  if (b.fino && !half()) return fineTiles(b, x0, x1, A, B, per, cap);
  const n = Math.max(1, Math.round((x1 - x0) / per)), p = (x1 - x0) / n, dy = B[0] - A[0], dz = B[1] - A[1], l = Math.hypot(dy, dz), s = Math.sign(dz) || 1, ny = Math.abs(dz) / l, nz = -dy * s / l * 1, h = p * 0.34;
  const prof = [[0.06, 0, -0.85, 0.45], [0.27, h, -0.45, 0.9], [0.73, h, 0.45, 0.9], [0.94, 0, 0.85, 0.45]];
  for (let i = 0; i < n; i++) {
    const X = x0 + i * p, at = (k, E, q = 1) => [X + prof[k][0] * p, E[0] + ny * prof[k][1] * q, E[1] + s * nz * prof[k][1] * q], N = k => [prof[k][2], ny * prof[k][3], s * nz * prof[k][3]];
    for (let k = 0; k < 3; k++) { const P = [at(k, B), at(k + 1, B), at(k + 1, A), at(k, A)], NN = [N(k), N(k + 1), N(k + 1), N(k)], U = [[P[0][0], 0], [P[1][0], 0], [P[2][0], l], [P[3][0], l]]; if (s > 0) b.poly('teja', P, NN, U); else b.poly('teja', P.reverse(), NN.reverse(), U.reverse()); }
    const K = [B[0] - dy / l * 0.035, B[1] - dz / l * 0.035], c = [at(0, K), at(3, K), at(2, K, 0.86), at(1, K, 0.86)]; b.poly(cap, s > 0 ? c : c.reverse());
  }
}

// ---------------------------------------------------------------------------------------------------------------
// Windows, doors, balconies. `z` is the wall plane; the wall has the matching hole already.
// ---------------------------------------------------------------------------------------------------------------
function shutter(b, x, y0, y1, z, w, ang, side, slats = 5) { // hinged at x; side -1 = left leaf. ang 0 = closed, opens outwards
  b.push(x, 0, z, side < 0 ? -ang : ang); const s = -side, t = 0.035, xa = Math.min(0, s * w), xb = Math.max(0, s * w);
  if (WOOD) { const f = slats && ang > 1.6 ? -1 : 1; joinery(b, slats ? LOUVRE : 6, xa, xb, y0, y1, f * t / 2, f); if (b.fino) b.box('madera', xa, y0, -t / 2 + (f < 0 ? 0.012 : 0), xb, y1, t / 2 - (f > 0 ? 0.012 : 0), f > 0 ? 'f' : 'b'); else b.box('madera', xa, y0, -t / 2, xb, y1, t / 2, (f > 0 ? 'f' : 'b') + (slats ? '' : 'tub' + (side < 0 ? 'l' : 'r'))); b.pop(); return; }
  b.box('madera', xa, y0, -t / 2, xb, y1, t / 2, slats ? '' : 'tub' + (side < 0 ? 'l' : 'r'));
  if (!slats) { b.pop(); return; }
  const m = 0.07, st = (y1 - y0 - m * 2) / slats; // louvres on the face that shows: tilted blades catch the light one by one
  const faces = ang > 1.6 ? [-1] : [1];
  for (const f of faces) for (let i = 0; i < slats; i++) { const a = y0 + m + i * st, zf = f * (t / 2 + 0.022), zb = f * (t / 2 + 0.003), q = [[xa + m, a, zf], [xb - m, a, zf], [xb - m, a + st * 0.96, zb], [xa + m, a + st * 0.96, zb]]; b.poly('madera', f > 0 ? q : q.reverse()); }
  b.pop();
}
function rejaBox(b, x, y0, y1, z, w, proud, crown = true, maxBars = 9) { // the projecting grille of a ground floor window
  const h = w / 2, zf = z + proud, n = Math.min(maxBars, Math.max(4, Math.round(w / 0.145))), rails = [y0 + 0.03, ...(maxBars > 6 ? [y0 + (y1 - y0) * 0.36] : []), y1 - (crown ? 0.06 : 0.014)], ns = maxBars > 7 ? 1 : 0;
  for (let i = 0; i <= n; i++) b.bar('hierro', x - h + w * i / n, y0, y1, zf, 0.02);
  for (let i = 1; i <= ns; i++) { const zz = z + proud * i / (ns + 1); b.bar('hierro', x - h, y0, y1, zz, 0.02, '-x'); b.bar('hierro', x + h, y0, y1, zz, 0.02, '+x'); }
  for (const y of rails) { b.box('hierro', x - h - 0.012, y - 0.013, zf - 0.016, x + h + 0.012, y + 0.013, zf + 0.017, 'blr'); for (const s of [-1, 1]) b.box('hierro', x + s * h - 0.012, y - 0.013, z, x + s * h + 0.012, y + 0.013, zf + 0.012, s < 0 ? 'bfur' : 'bful'); }
  if (maxBars > 6) for (let i = 0; i <= n; i++) b.knot('hierro', x - h + w * i / n, rails[1], zf + 0.002, 0.027, 0.052); // cast knots where the bars cross
  if (b.fino && crown && maxBars > 6 && b.near(y0) - b.far > 1 && (b.smith ?? 1) < 0.5) { const Y = rails[1], a = Math.min(0.05, w / n * 0.33), H = Math.min(0.17, (y1 - y0) * 0.1); for (let i = 0; i < n; i++) { const X = x - h + w * (i + 0.5) / n, s = i % 2 ? 1 : -1, P = scroll(0, 0, a, 0.9, Math.PI / 2, -s, 5, 0.35); b.ribbon('hierro', [...P.map(([p, q]) => [X + p * 0.8, Y + H + q]).reverse(), ...P.map(([p, q]) => [X - p * 0.8, Y - H - q + 0.0])], zf, 0.015, false); } } // a band of S scrolls over the middle rail
  if (crown) { // two scrolls and a spear, the copete
    const r = Math.min(0.13, w * 0.12), y = y1 - 0.02;
    for (const s of [-1, 1]) { const p = scroll(0, 0, r, 0.95, Math.PI, -1, 6, 0.35).map(([px, py]) => [x + s * (px * 1.25 + r * 1.65), y + py * 0.9 + r * 0.35]); b.ribbon('hierro', [[x + s * 0.02, y - 0.02], ...p], zf, 0.022, false); b.ribbon('hierro', [[x + s * h * 0.98, y1 - 0.05], [x + s * h * 0.8, y1 + 0.05], [x + s * h * 0.58, y1 + 0.045]], zf, 0.02, false); }
    b.lathe('hierro', x, y - 0.03, zf, [[0.014, 0], [0.012, r * 1.7], [0.032, r * 1.95], [0, r * 2.9]], 3, false);
  }
}
function windowDress(b, { x = 0, y0, w, h, z, depth = 0.2, kind = 'gap', trim = 'albero', tw = 0.13, wall = 'cal', reja = null, shutters = null, lit = false, sill = true, slats = 5, r, crown = true, back = z, bars = 9, door = false, muntins = true, hood = false, bev = true, thin = false, seg = 7 }) {
  const path = openPath({ x, w, y0, h, kind, seg }), zp = z - depth, y1 = y0 + h, a = w / 2;
  reveal(b, wall, path, zp, z + (trim ? thin ? 0.014 : 0.05 : 0) - (b.fino && trim ? wear(trim) * 0.75 : 0), true);
  pane(b, lit ? 'vidrio' : 'negro', path, zp + 0.005);
  // glazing bars: warm light cut into panes
  if (muntins && rich(b, y0)) { const f = 0.045, z0 = zp + 0.006, z1 = zp + 0.034, ar = kind === 'gap', top = ar ? y1 - f : y1 - (kind === 'arch' ? a * 0.05 : 0); if (ar) { b.box('madera', x - a, y0, z0, x - a + f, y1, z1, 'bl'); b.box('madera', x + a - f, y0, z0, x + a, y1, z1, 'br'); b.box('madera', x - a + f, y1 - f, z0, x + a - f, y1, z1, 'blrt'); b.box('madera', x - a + f, y0, z0, x + a - f, y0 + f * (door ? 5 : 1.5), z1, 'blru'); }
    b.box('madera', x - 0.034, y0 + (ar ? f : 0), z0, x + 0.034, top, z1 + 0.002, 'btu'); b.box('madera', x - 0.012, y0 + (ar ? f : 0), z1, x + 0.012, top, z1 + 0.014, 'btu'); for (const g of door ? [0.3, 0.52, 0.74] : [0.36, 0.68]) for (const s of [-1, 1]) b.box('madera', s < 0 ? x - a + (ar ? f : 0) : x + 0.034, y0 + h * g - 0.013, z0, s < 0 ? x - 0.034 : x + a - (ar ? f : 0), y0 + h * g + 0.013, z1 - 0.006, 'blr'); }
  else if (muntins) { const zz = zp + 0.03, q = (xa, ya, xb, yb) => b.poly('madera', [[xa, ya, zz], [xb, ya, zz], [xb, yb, zz], [xa, yb, zz]]), top = kind === 'gap' ? y1 : y1 - (kind === 'arch' ? a * 0.05 : 0); q(x - 0.035, y0, x + 0.035, top); if (kind === 'gap' && crown === 'full') { q(x - a, y0, x - a + 0.05, y1); q(x + a - 0.05, y0, x + a, y1); q(x - a, y1 - 0.05, x + a, y1); } for (const f of door ? [0.3, 0.66] : [0.5]) q(x - a, y0 + h * f - 0.02, x + a, y0 + h * f + 0.02); if (door) q(x - a, y0, x + a, y0 + h * 0.18); }
  if (trim) band(b, trim, sill || door ? path : [...path, path[0]], tw, z, 0.05, { bev: kind === 'gap' && bev ? 0.035 : 0, back, thin });
  if (hood && trim) b.mould(trim, x - a - tw - 0.05, x + a + tw + 0.05, [[back, y1 + tw - 0.01], [z + 0.06, y1 + tw - 0.01], [z + 0.13, y1 + tw + 0.06], [z + 0.13, y1 + tw + 0.09], [back, y1 + tw + 0.1]]);
  if (sill) { const p = reja === 'box' ? 0.27 : 0.1, e = reja === 'box' ? 0.1 : tw + 0.02; // moulded sill, deep enough to carry the projecting reja
b.mould(trim ?? wall, x - a - e, x + a + e, reja === 'box' || crown === 'full' ? [[back, y0 - 0.14], [z + p * 0.45, y0 - 0.13], [z + p * 0.8, y0 - 0.06], [z + p, y0 - 0.055], [z + p, y0], [zp, y0 + 0.004]] : [[back, y0 - 0.11], [z + p, y0 - 0.06], [z + p, y0], [zp, y0 + 0.004]], !thin); }
  if (reja === 'box') rejaBox(b, x, y0 + 0.005, y1 + 0.1, z, w + 0.1, 0.2, crown, bars);
  if (reja === 'flat') { const n = Math.min(bars, Math.round(w / 0.13)), zf = z - 0.03; for (let i = 1; i < n; i++) b.bar('hierro', x - a + w * i / n, y0, y1 - (kind === 'arch' ? a - Math.sqrt(Math.max(0, a * a - (w * i / n - a) ** 2)) : 0), zf, 0.018); for (const f of [0.12, 0.6]) b.box('hierro', x - a, y0 + h * f - 0.012, zf - 0.014, x + a, y0 + h * f + 0.012, zf + 0.018, 'lr'); }
  if (shutters && kind === 'gap') {
    if (shutters === 'in') for (const s of [-1, 1]) shutter(b, x + s * (a - 0.02), y0 + 0.02, y1 - 0.02, zp + 0.06, a - 0.03, r.pick([0.1, 0.25, 0.45, 0.62]), s, crown === 'full' ? slats : 0);
    else { const base = r.pick([2.65, 2.9, 2.2]); for (const s of [-1, 1]) shutter(b, x + s * (a - 0.0), y0 + 0.02, y1 - 0.02, z + 0.085, a, r.chance(0.3) ? r.range(1.75, 2.3) : base + r() * 0.12, s, slats); }
  }
}
function balcony(b, { x = 0, y, w = 2.2, depth = 0.8, z, pots = 3, r, tile = 'azulejoA', brackets = true, gap = 0.125, full = true, slim = false }) { // floor top at y
  const h = w / 2, zf = z + depth, rh = 1.02;
  b.mould('piedra', x - h - 0.05, x + h + 0.05, [[zf - 0.06, y - 0.13], [zf - 0.02, y - 0.12], [zf + 0.02, y - 0.05], [zf + 0.05, y - 0.045], [zf + 0.05, y]], false);
  b.poly('piedra', [[x - h - 0.05, y, zf + 0.05], [x + h + 0.05, y, zf + 0.05], [x + h + 0.05, y, z], [x - h - 0.05, y, z]]);
  for (const s of [-1, 1]) { const X = x + s * (h + 0.05), q = [[X, y - 0.13, z], [X, y - 0.13, zf - 0.06], [X, y - 0.05, zf + 0.03], [X, y, zf + 0.05], [X, y, z]]; b.poly('piedra', s < 0 ? q : q.reverse()); }
  b.poly(tile, [[x - h - 0.05, y - 0.13, z], [x + h + 0.05, y - 0.13, z], [x + h + 0.05, y - 0.13, zf - 0.06], [x - h - 0.05, y - 0.13, zf - 0.06]]); // tiled underside, the thing you see from the street
  if (brackets && b.fino && !half()) for (const s of [-1, 1]) { b.push(x + s * (h - 0.16), y - 0.13, z, -Math.PI / 2); const D = depth, n = b.near(-0.3) - b.far, g = b._b('hierro'), i0 = g.ni; // forged brackets: a strap that swells out to carry the slab, and two scrolls in its elbow
    b.box('hierro', 0, -0.52, -0.02, 0.018, 0, 0.02, 'l'); b.box('hierro', 0.018, -0.02, -0.02, D - 0.05, 0, 0.02, 't'); tube(g, flow([[0.012, -0.47], [D * 0.2, -0.41], [D * 0.44, -0.27], [D * 0.62, -0.12], [D - 0.07, -0.03]], n > 0 ? 3 : 2).map(p => [p[0], p[1], 0]), 0.011, 0.02, n > 0 ? 6 : 4); b.tris += (g.ni - i0) / 3;
    b.ribbon('hierro', scroll(0.135, -0.135, 0.105, 1.15, -Math.PI / 2, 1, 9, 0.3), 0, 0.022); if (n > 0) b.ribbon('hierro', scroll(D * 0.5, -0.085, 0.06, 1.0, -Math.PI * 0.9, 1, 7, 0.35), 0, 0.018); b.pop(); }
  else if (brackets) for (const s of [-1, 1]) { const X = x + s * (h - 0.16); b.push(X, y - 0.13, z, -Math.PI / 2);
    const o = slim ? [[0, -0.44], [depth * 0.3, -0.36], [depth * 0.62, -0.1], [depth - 0.08, -0.03]] : [[0, -0.44], [depth * 0.22, -0.39], [depth * 0.45, -0.25], [depth * 0.62, -0.1], [depth - 0.08, -0.03]], O = offsetPath(o, 0.045, false); b.box('hierro', 0, -0.5, -0.025, 0.02, 0, 0.025, 'ltu');
    for (const zz of [0.018, -0.018]) for (let i = 1; i < o.length; i++) { const q = [[...o[i - 1], zz], [...o[i], zz], [...O[i], zz], [...O[i - 1], zz]]; b.poly('hierro', zz > 0 ? q : q.reverse()); }
    if (full) b.ribbon('hierro', scroll(0.13, -0.13, 0.1, 0.9, -Math.PI / 2, 1, 6, 0.4), 0, 0.024);
    b.pop(); }
  const n = Math.min(16, Math.max(4, Math.round(w / gap))), ns = slim ? 2 : Math.max(2, Math.round(depth / 0.22)), y0 = y + 0.03, y1 = y + rh;
  // on the fine levels every house has its smith: bars that belly out over the street, turned balusters, or scrolls between straight bars
  const smith = b.fino && !half() && full && !slim ? b.smith ?? dice(x, y, w) : 1, belly = smith < 0.4 ? 0.13 : 0, lathe = smith >= 0.4 && smith < 0.75, out = yy => { const t = (yy - y - 0.1) / 0.66; return t <= 0 || t >= 1 ? 0 : belly * Math.sin(Math.PI * t ** 0.72) ** 1.25; };
  if (belly || lathe) { const g = b._b('hierro'), i0 = g.ni, lod = b.near(y + 0.5) - b.far, s = lod > 1 ? 8 : lod > 0 ? 5 : 4, T = lod > 0 ? [0.1, 0.16, 0.24, 0.33, 0.43, 0.54, 0.65, 0.76] : [0.1, 0.2, 0.34, 0.52, 0.76], rod = (X, Z, dx, dz) => { if (lathe) return lod > 0 ? g.put(baluster(lod), X, y0, Z, 1, y1 - y0, 1) : tube(g, [[X, y0, Z], [X, y1, Z]], 0.009, 0.009, 4, { caps: false }); tube(g, [[X, y0, Z], ...T.map(t => { const o = out(y + t); return [X + dx * o, y + t, Z + dz * o]; }), [X, y1, Z]], 0.0085, 0.0085, s, { caps: false }); };
    for (let i = 1; i < n; i++) rod(x - h + w * i / n, zf - 0.02, 0, 1); for (let i = 1; i < ns; i++) for (const q of [-1, 1]) rod(x + q * h, zf - 0.02 - (depth - 0.02) * i / ns, q, 0); if (belly) { for (const q of [-1, 1]) rod(x + q * h, zf - 0.02, q * 0.8, 0.8); const Y = y + 0.36, o = out(Y) + 0.012, X = h + o, Z = zf - 0.02 + o; tube(g, [[x - X, Y, z], [x - X, Y, Z - o], [x - h - o * 0.8, Y, Z - o * 0.2], [x - h, Y, Z], [x + h, Y, Z], [x + h + o * 0.8, Y, Z - o * 0.2], [x + X, Y, Z - o], [x + X, Y, z]], 0.006, 0.011, lod > 1 ? 8 : 5, { up: [0, 1, 0], caps: false }); } else for (const q of [-1, 1]) b.bar('hierro', x + q * h, y, y1, zf - 0.02, 0.03); b.tris += (g.ni - i0) / 3; }
  else for (let i = 0; i <= n; i++) b.bar('hierro', x - h + w * i / n, i % n ? y0 : y, y1, zf - 0.02, i % n ? 0.016 : 0.032);
  if (!belly && !lathe) for (let i = 1; i < ns; i++) { const zz = zf - 0.02 - (depth - 0.02) * i / ns; b.bar('hierro', x - h, y0, y1, zz, 0.016, '-x'); b.bar('hierro', x + h, y0, y1, zz, 0.016, '+x'); }
  if (b.fino && !half()) { const g = b._b('hierro'), i0 = g.ni, zr = zf - 0.02, n = b.near(y1) - b.far, q = 0.02, P = [[x - h, y1, z], [x - h, y1, zr - q], [x - h + q * 0.3, y1, zr - q * 0.3], [x - h + q, y1, zr], [x + h - q, y1, zr], [x + h - q * 0.3, y1, zr - q * 0.3], [x + h, y1, zr - q], [x + h, y1, z]]; tube(g, P, 0.026, 0.015, n > 1 ? 12 : 8, { up: [0, 1, 0], caps: false }); tube(g, P.map(p => [p[0], p[1] - 0.02, p[2]]), 0.014, 0.012, 4, { up: [0, 1, 0], caps: false }); b.tris += (g.ni - i0) / 3; } // the hand rail, round on top, goes round the corners in one piece
  for (const [yy, t] of [[y + 0.08, 0.012], ...(slim ? [] : [[y + rh - 0.14, 0.01]]), ...(b.fino && !half() ? [] : [[y1, 0.02]])]) { b.box('hierro', x - h - t, yy - t, zf - 0.02 - t * 1.3, x + h + t, yy + t, zf - 0.02 + t * 1.3, yy < y1 ? 'lru' : 'lr'); for (const s of [-1, 1]) b.box('hierro', x + s * h - t, yy - t, z, x + s * h + t, yy + t, zf - 0.03, yy < y1 ? (s < 0 ? 'bfur' : 'bful') : 'bfu'); }
  if (!slim) { // cast knots half way up, and a frieze of rings under the hand rail
    if (!lathe) for (let i = 1; i < n; i++) if (i % 2) b.knot('hierro', x - h + w * i / n, y + 0.5, zf - 0.016 + out(y + 0.5), 0.026, 0.062);
    if (smith >= 0.75 && smith < 1) for (let i = 0; i < n; i += 2) { const X = x - h + w * (i + 0.5) / n, a = Math.min(0.036, w / n * 0.27); for (const s of [-1, 1]) { const P = scroll(0, 0, a, 0.95, Math.PI / 2, -1, 6, 0.35); b.ribbon('hierro', [...P.map(([p, q]) => [X + s * (p * 0.5 + a * 0.62), y + 0.62 + q]).reverse(), ...P.map(([p, q]) => [X + s * (p * 0.5 + a * 0.62), y + 0.38 - q])], zf - 0.02, 0.014, false); } }
    if (full) for (let i = 0; i < n; i += 1 + (b.far ?? 0)) { const X = x - h + w * (i + 0.5) / n, R = Math.min(0.043, w / n / 2 - 0.008); b.ribbon('hierro', Array.from({ length: 9 }, (_, k) => [X + Math.cos(k * Math.PI / 4) * R, y + rh - 0.075 - Math.sin(k * Math.PI / 4) * R]), zf - 0.012, 0.012, false); }
  }
  if (full) for (const s of [-1, 1]) b.lathe('ceramica', x + s * h, y1 + 0.01, zf - 0.02, [[0.012, 0], [0.045, 0.05], [0, 0.11]], 4);
  for (let i = 0; i < pots; i++) { // half stand on the floor behind the bars, half hang outside from iron rings
    const f = pots === 1 ? 0.3 : (i + 0.5) / pots, X = x - h + 0.2 + (w - 0.4) * f + (r() - 0.5) * 0.1; if (i % 2 === 0) pot(b, X, y + 0.42 + r() * 0.1 + (belly ? 0.26 : 0), zf + 0.13, 1, r, true, [0, 1, dice(X, y, w) < 0.65 ? 0.2 + 0.4 * dice(y, X, w) : 0.08]); else pot(b, X, y, zf - 0.2, 1.35, r);
  }
}
function blind(b, x, y, w, z, zRail, yRail, drop) { // esparto blind, hung from the lintel and thrown over the rail
  const p = [[z + 0.1, y], [z + 0.2, y - 0.5], [zRail - 0.22, yRail + 0.35], [zRail + 0.02, yRail + 0.04], [zRail + 0.07, yRail - drop]], a = w / 2; let v = 0;
  for (let i = 1; i < p.length; i++) { const l = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]), q = [[x - a, p[i][1], p[i][0]], [x + a, p[i][1], p[i][0]], [x + a, p[i - 1][1], p[i - 1][0]], [x - a, p[i - 1][1], p[i - 1][0]]], U = [[-a, v + l], [a, v + l], [a, v], [-a, v]]; b.poly('maderaClara', q, null, U); b.poly('maderaClara', q.map(k => [k[0], k[1], k[2] - 0.012]).reverse(), null, U.reverse()); v += l; }
  b.box('maderaClara', x - a - 0.02, yRail - drop - 0.05, zRail + 0.045, x + a + 0.02, yRail - drop, zRail + 0.095);
}
function cierro(b, { x, y, w, h, z, depth = 0.62, lit, trim, tile, slim = false }) { // glazed bay: the closed balcony of Seville
  const a = w / 2, zf = z + depth, y1 = y + h, zi = zf - 0.05;
  b.mould(trim, x - a - 0.08, x + a + 0.08, [[z, y - 0.5], [z + depth * 0.3, y - 0.42], [z + depth * 0.65, y - 0.2], [zf + 0.02, y - 0.12], [zf + 0.08, y - 0.1], [zf + 0.08, y]]);
  b.poly(trim, [[x - a - 0.08, y, zf + 0.08], [x + a + 0.08, y, zf + 0.08], [x + a + 0.08, y, z], [x - a - 0.08, y, z]]);
  const g = lit ? 'vidrio' : 'negro', py = y + 0.62;
  { const k = Math.max(1, Math.round((w - 0.06) / 0.95)), W = (w - 0.06) / k, top = y1 - 0.1; for (let i = 0; i < k; i++) { const X = x - a + 0.03 + W * i; pane(b, g, [[X, py], [X, top], [X + W, top], [X + W, py]], zi); }
    for (const s of [-1, 1]) { const U = roomUV(z, py, zi - z, top - py, (s + 1) / 2), X = x + s * (a - 0.03), q = [[X, py, zi], [X, py, z], [X, top, z], [X, top, zi]]; if (s < 0) q.reverse(); b.poly(g, q, null, q.map(p => U(p[2], p[1]))); } }
  b.box('madera', x - a, y, z, x + a, py, zf, 'btu'); b.box('madera', x - a, y1 - 0.14, z, x + a, y1, zf, 'bt');
  b.box('madera', x - a - 0.02, py - 0.03, z, x + a + 0.02, py + 0.03, zf + 0.025, 'b');
  const n = Math.max(3, Math.round(w / 0.45)); for (let i = 0; i <= n; i++) { const X = x - a + 0.03 + (w - 0.06) * i / n, e = i % n ? 0.022 : 0.035; b.box('madera', X - e, py, zi, X + e, y1 - 0.14, zf + (i % n ? -0.01 : 0), i === 0 || i === n ? 'btu' : 'btu'); }
  if (!slim) for (let i = 0; i < n; i++) { const c = w / n, X = x - a + c * i; b.box('madera', X + 0.09, y + 0.12, zf, X + c - 0.09, py - 0.12, zf + 0.02, 'b'); }
  b.box('madera', x - a, y1 - 0.62, zi, x + a, y1 - 0.58, zf - 0.015, 'blr'); for (const s of [-1, 1]) b.box('madera', x + s * a - 0.03, py, z + depth * 0.45, x + s * a + 0.03, y1 - 0.14, z + depth * 0.45 + 0.05, 'btu');
  b.mould(trim, x - a - 0.1, x + a + 0.1, [[z, y1], [zf + 0.03, y1], [zf + 0.1, y1 + 0.07], [zf + 0.1, y1 + 0.1], [z, y1 + 0.24]]);
}
// A leaf of the joiner's sheet laid over an outline (or the box x0..x1, y0..y1) in the plane z; s: which way it looks; flip: mirrored.
function joinery(b, cell, x0, x1, y0, y1, z, s = 1, flip = false, path = null) {
  if (LEAVES?.[cell] && rich(b, y0)) return relief(b, LEAVES[cell], cell, x0, x1, y0, y1, z, s, flip, !!path, b.close ? 3 : b.near(y0) - b.far, b.lock);
  if (rich(b, y0)) { const p = path ?? [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]; rim(b, 'madera', p, z, 0.005, s); path = offsetPath(p, 0.005, true); }
  const q = path ?? [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], P = s > 0 ? q : q.slice().reverse(), e = 0.003;
  b.poly('puertas', P.map(p => [p[0], p[1], z]), null, P.map(p => { const f = (p[0] - x0) / (x1 - x0), u = (s > 0) !== flip ? f : 1 - f; return [(cell % 4 + e + u * (1 - 2 * e)) / 4, ((cell >> 2) + e / 2 + (p[1] - y0) / (y1 - y0) * (1 - e)) / 2]; }));
}
function leafBody(b, { x0, x1, y0, y1, z, t = 0.07, kind = 'studded', head = null, studs = [3, 5], both = false, backStuds = true, cell = null, flip = false, lock = null }) { // a door leaf between x0 and x1
  if (WOOD && kind !== 'iron') {
    const zf = z + t / 2, zb = z - t / 2, c = cell ?? (kind === 'plank' ? 7 : kind === 'postigo' ? 3 : 0), p = head?.slice().reverse(), top = head ? Math.max(...head.map(q => q[1])) : y1;
    b.lock = lock; joinery(b, c, x0, x1, y0, top, zf, 1, flip, p); b.lock = null; if (both) joinery(b, c, x0, x1, y0, top, zb, -1, flip, p);
    const e = b.fino ? LEAVES ? 0.012 : 0.005 : 0; if (head) reveal(b, 'madera', p, zb + (both ? e : 0), zf - e, true); else b.box('madera', x0, y0, zb + (both ? e : 0), x1, y1, zf - e, both ? 'fb' : 'fbu'); return;
  }
  const w = x1 - x0, m = kind === 'iron' ? 'hierro' : 'madera', zf = z + t / 2, zb = z - t / 2, sides = both ? [1, -1] : [1];
  if (head) { const p = head; b.poly(m, p.slice().reverse().map(q => [q[0], q[1], zf])); if (both) b.poly(m, p.map(q => [q[0], q[1], zb])); reveal(b, m, p.slice().reverse(), zb, zf, true); }
  else b.box(m, x0, y0, zb, x1, y1, zf, both ? '' : 'bu');
  const slab = (s, mat, xa, ya, xb, yb, d) => s > 0 ? b.box(mat, xa, ya, zf, xb, yb, zf + d, 'b') : b.box(mat, xa, ya, zb - d, xb, yb, zb, 'f');
  const H = y1 - y0;
  for (const s of sides) {
    if (kind === 'plank') { for (const f of head ? [0.12, 0.42, 0.68] : [0.14, 0.5, 0.84]) slab(s, 'madera', x0 + 0.04, y0 + H * f - 0.06, x1 - 0.04, y0 + H * f + 0.06, 0.03); }
    else if (kind === 'iron') { for (const f of [0.03, 0.5, 0.95]) slab(s, 'hierro', x0 + 0.02, y0 + H * f - 0.04, x1 - 0.02, y0 + H * f + 0.04, 0.025); for (const X of [x0 + 0.05, x1 - 0.05]) slab(s, 'hierro', X - 0.04, y0, X + 0.04, y1 - (head ? w * 0.4 : 0), 0.02); }
    if (s > 0 || (kind === 'studded' && backStuds)) { const [nx, ny] = kind === 'plank' ? [2, 3] : studs, q = kind === 'iron' ? 0.028 : 0.032; // pyramid nail heads
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const X = x0 + w * (i + 0.5) / nx, Y = kind === 'plank' ? y0 + H * (head ? [0.12, 0.42, 0.68] : [0.14, 0.5, 0.84])[j] : y0 + (H - (head ? w * 0.35 : 0)) * (j + 0.5) / ny, zz = s > 0 ? zf + (kind === 'plank' ? 0.031 : kind === 'iron' ? 0.026 : 0.001) : zb - (kind === 'iron' ? 0.026 : 0.001), c = [[X - q, Y - q, zz], [X + q, Y - q, zz], [X + q, Y + q, zz], [X - q, Y + q, zz]], ap = [X, Y, zz + s * q * 1.1]; if (b.fino) { stud(b, kind === 'iron' ? 'hierro' : 'bronce', X, Y, zz, s, q * 0.9); continue; } for (let k = 0; k < 4; k++) { const A = c[k], B = c[(k + 1) % 4]; b.poly(kind === 'iron' ? 'hierro' : 'bronce', s > 0 ? [A, B, ap] : [B, A, ap]); } } }
  }
}
function ring(b, x, y, z, R = 0.07) { const p = []; for (let i = 0; i <= 7; i++) { const a = Math.PI / 2 + i / 7 * Math.PI * 2; p.push([x + Math.cos(a) * R, y - R + Math.sin(a) * R]); } b.ribbon('bronce', p, z + 0.02, 0.018, false); b.lathe('bronce', x, y - 0.03, z, [[0.035, 0.0], [0.03, 0.05], [0, 0.06]], 4, false, Math.PI / 4); }

function finial(b, x, y, z, s, kind, mat) { // glazed ceramic on the parapet: pinecone, ball or urn
  const P = kind === 'jarra' ? [[0.045, 0], [0.12, 0.2], [0.07, 0.33], [0.1, 0.38]] : kind === 'bola' ? [[0.045, 0], [0.12, 0.13], [0.1, 0.27], [0, 0.34]] : [[0.045, 0], [0.11, 0.12], [0.075, 0.28], [0, 0.44]];
  b.box('cal', x - 0.13 * s, y, z - 0.13 * s, x + 0.13 * s, y + 0.1 * s, z + 0.13 * s, 'u'); b.lathe(mat, x, y + 0.1 * s, z, P.map(([a, c]) => [a * s, c * s]), 5);
}
// Shape of the parapet's top edge, from left to right: flat, a raised centre, a curved gable or steps.
function crest(kind, w, y, h) {
  const a = w / 2; if (kind === 'flat') return [[-a, y], [a, y]];
  const c = Math.min(w * 0.24, 1.5), p = [[-a, y]];
  if (kind === 'step') p.push([-c - 0.25, y], [-c - 0.25, y + h * 0.5], [-c + 0.15, y + h * 0.5], [-c + 0.15, y + h], [c - 0.15, y + h], [c - 0.15, y + h * 0.5], [c + 0.25, y + h * 0.5], [c + 0.25, y]);
  else { const k2 = SEG(2), k6 = SEG(6); p.push([-c - 0.4, y]); for (let i = 0; i <= k2; i++) { const g = i / k2 * Math.PI / 2; p.push([-c - 0.4 + 0.4 * Math.sin(g), y + h * 0.35 * (1 - Math.cos(g))]); } for (let i = 0; i <= k6; i++) { const g = Math.PI * (1 - i / k6); p.push([c * 0.92 * Math.cos(g), y + h * 0.42 + h * 0.62 * Math.sin(g)]); } for (let i = k2; i >= 0; i--) { const g = i / k2 * Math.PI / 2; p.push([c + 0.4 - 0.4 * Math.sin(g), y + h * 0.35 * (1 - Math.cos(g))]); } p.push([c + 0.4, y]); }
  p.push([a, y]); return p.filter((q, i) => !i || Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]) > 1e-4);
}
function coping(b, mat, top, z0, z1, over = 0.05, th = 0.07, slim = false) { // slab following a top edge
  const O = offsetPath(top, th, false);
  for (let i = 1; i < top.length; i++) { const a = top[i - 1], c = top[i], p = O[i - 1], q = O[i], A = z0 - over, B = z1 + over;
    b.poly(mat, [[...a, B], [...c, B], [...q, B], [...p, B]]); if (!slim) b.poly(mat, [[...c, A], [...a, A], [...p, A], [...q, A]]); b.poly(mat, [[...p, B], [...q, B], [...q, A], [...p, A]]); b.poly(mat, [[...a, z1], [...c, z1], [...c, B], [...a, B]].reverse());
  }
  for (const [k, s] of [[0, 1], [top.length - 1, -1]]) { const q = [[...top[k], z0 - over], [...top[k], z1 + over], [...O[k], z1 + over], [...O[k], z0 - over]]; b.poly(mat, s > 0 ? q : q.reverse()); }
}
/** The number of a house on its plate, half a side s, from the sheet of numbers (js/rotulo.js). */
function numero(b, n, x, y, z, s) {
  const i = (n - 1) % 8, j = Math.floor((n - 1) / 8), e = 0.03, u0 = (i + e) / 8, u1 = (i + 1 - e) / 8, v0 = 1 - (j + 1 - e) / 6, v1 = 1 - (j + e) / 6; b.poly('numeros', [[x - s, y - s, z], [x + s, y - s, z], [x + s, y + s, z], [x - s, y + s, z]], null, [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]);
}

// ---------------------------------------------------------------------------------------------------------------
// The house
// ---------------------------------------------------------------------------------------------------------------
const STYLES = {
  santacruz: { wall: ['cal', 'cal', 'cal', 'cal', 'albero'], trim: ['albero', 'albero', 'albero', 'almagra', 'cal'], base: ['albero', 'azulejoA', 'albero', 'almagra', 'azulejoB'], teja: 0.5, crest: ['flat', 'flat', 'curve'], top: ['flor', 'vent'], cierro: 0.2, arch: 0.4, fin: 'azulejoA', soberado: 0.35 },
  triana: { wall: ['cal', 'cal', 'cal', 'almagra', 'albero'], trim: ['almagra', 'albero', 'almagra', 'albero', 'cal'], base: ['azulejoC', 'azulejoB', 'azulejoC', 'azulejoA', 'azulejoB'], teja: 0.3, crest: ['curve', 'step', 'flat'], cierro: 0.4, arch: 0.2, fin: 'azulejoB', soberado: 0.15 },
  feria: { wall: ['cal', 'cal', 'albero', 'cal', 'cal'], trim: ['almagra', 'ladrillo', 'albero', 'ladrillo', 'albero'], base: ['almagra', 'azulejoB', 'piedra', 'albero', 'almagra'], teja: 0.5, crest: ['step', 'flat', 'flat'], cierro: 0.25, arch: 0.3, fin: 'azulejoB', soberado: 0.5 },
};
function houseOnce(b, { w = 8, d = 7, floors = 2, seed = 1, style = 'santacruz', door = true, lit = 0.3, lantern: lamp = true, budget = 1480, detail = 1, seen = null, again = null, probe = false } = {}) {
  const S = STYLES[style] ?? STYLES.santacruz, r = rng(seed * 7 + style.length * 101), z = d / 2, a = w / 2, H = floors * STOREY + Math.max(0, r.range(-0.15, 0.6)), info = { anchors: {} };
  if (b.fino) b.smith = dice(seed, w, 4.4); LOUVRE = Math.abs(Math.sin(seed * 12.9 + w * 4.1) * 43758.5) % 1 < 0.6 ? 4 : 5;
  const wall = r.pick(S.wall); let trim = r.pick(S.trim), base = r.pick(S.base);
  if (trim === wall) trim = wall === 'cal' ? 'albero' : 'cal'; if (base === wall) base = wall === 'albero' ? 'almagra' : S.base.find(m => m !== wall && m.startsWith('azulejo')) ?? 'albero';
  if (wall === 'almagra' || wall === 'albero') trim = 'cal';
  const tile = base.startsWith('azulejo') ? base : style === 'triana' ? 'azulejoC' : 'azulejoA', lampTris = lamp ? 75 : 0;
  const teja = r.chance(S.teja), ph = teja ? 0 : r.range(0.75, 1.05), slope = r.range(0.28, 0.4);
  let asked = 0; const start = b.tris, left = () => { const n = again ? again[asked++] : (budget - b.tris + start) * detail; seen?.push(n); return n; };   // again: the answers of another drawing of this house, so that both hang out the same pots

  // --- bays ---
  const nb = Math.max(1, Math.min(w > 9 && floors < 3 ? 4 : 3, Math.round(w / r.range(1.95, 2.6)))), edge = 0.22, bw = (w - edge * 2) / nb, bx = i => -a + edge + bw * (i + 0.5);
  const di = !door ? -1 : nb === 3 && r.chance(0.55) ? 1 : Math.floor(r() * nb), dArch = r.chance(S.arch), dw = Math.min(r.range(1.2, 1.6), bw - 0.42), dh = dArch ? 2.8 : r.range(2.35, 2.6);
  const ww = Math.max(0.7, Math.min(r.range(0.95, 1.2), bw - 0.62)), opens = [], jobs = [];
  if (probe) { if (di >= 0) info.anchors.door = b.world(bx(di), 0.03, z); return info; }   // only asked where its door would be
  const L = () => r.chance(lit);
  // ground floor
  const gy = 1.12, gh = r.range(1.5, 1.7);
  for (let i = 0; i < nb; i++) {
    if (i === di) { opens.push({ x: bx(i), w: dw, y0: 0, h: dh, kind: dArch ? 'arch' : 'gap', seg: 10 }); continue; }
    const o = { x: bx(i), w: ww, y0: gy, h: gh, kind: 'gap' }; opens.push(o); jobs.push({ ...o, reja: 'box', shutters: 'in', lit: L(), pri: 0 });
  }
  // upper floors
  for (let f = 1; f < floors; f++) {
    const Y = f * STOREY, last = f === floors - 1;
    if (last && floors > 2 && r.chance(S.soberado)) { // soberado: a row of little arches under the roof
      const n = Math.min(detail < 0.5 ? 4 : 5, Math.max(2, Math.round(w / 1.35))), g = (w - 1.0) / n, aw = Math.min(0.66, g - 0.3); for (let i = 0; i < n; i++) { const o = { x: -a + 0.5 + g * (i + 0.5), w: aw, y0: Y + 1.05, h: 1.15, kind: 'arch', seg: detail < 0.7 ? 5 : 7 }; opens.push(o); jobs.push({ ...o, reja: null, lit: L(), sill: false, tw: 0.09, muntins: false, pri: 1, arcade: true }); } jobs.push({ sillrun: Y + 1.05, pri: 1 }); continue;
    }
    const mode = f === 1 ? (r.chance(S.cierro) ? 'cierro' : nb >= 3 ? r.pick(['centre', 'centre', 'pair', 'long']) : r.pick(['all', 'one', 'all', 'long'])) : r.pick(['windows', 'windows', 'small', 'one']), k = nb === 3 ? 1 : Math.floor(r() * nb), hh = f === 1 ? 2.3 : 2.05;
    if (mode === 'long' && nb > 1) { const i0 = nb > 2 ? Math.floor(r() * (nb - 1)) : 0; jobs.push({ bal: true, x: (bx(i0) + bx(i0 + 1)) / 2, y: Y + 0.1, w: Math.min(bw + ww + 0.5, 3.6), pri: 1 }); for (let i = 0; i < nb; i++) addUp(i, i === i0 || i === i0 + 1 ? 'open' : 'win'); }
    else for (let i = 0; i < nb; i++) addUp(i, mode === 'all' ? 'bal' : mode === 'pair' ? (i === 0 || i === nb - 1 ? 'bal' : 'win') : mode === 'cierro' && i === k ? 'cierro' : (mode === 'centre' || mode === 'one' || mode === 'long') && i === k ? 'bal' : mode === 'small' ? 'small' : 'win');
    function addUp(i, t) {
      const x = bx(i), lt = L();
      if (t === 'cierro') { jobs.push({ cierro: true, x, y: Y + 0.18, w: Math.min(ww + 0.55, bw - 0.25), h: 2.45, lit: lt, pri: 0 }); return; }
      const o = t === 'win' ? { x, w: ww * 0.95, y0: Y + 0.82, h: hh - 0.72, kind: 'gap' } : t === 'small' ? { x, w: Math.min(0.75, ww), y0: Y + 1.1, h: 1.05, kind: 'gap' } : { x, w: ww, y0: Y + 0.1, h: hh, kind: 'gap' };
      opens.push(o); const isDoor = t === 'bal' || t === 'open'; const bl = isDoor && r.chance(0.22);
      jobs.push({ ...o, door: isDoor, sill: !isDoor, reja: t === 'win' && r.chance(0.55) ? 'flat' : null, shutters: bl ? null : isDoor || r.chance(0.55) ? 'out' : null, lit: lt, pri: 1, hood: isDoor && r.chance(0.5) });
      if (t === 'bal') { const W = Math.min(ww + 0.75, bw - 0.12); jobs.push({ bal: true, x, y: Y + 0.1, w: W, pri: 1, blind: bl ? { y: Y + 0.1 + hh, w: ww * 0.92 } : null }); }
    }
  }

  // --- the body: facade with real holes, plain sides and back ---
  const top = teja ? [[-a, H], [a, H]] : crest(w < 3.6 ? 'flat' : r.pick(S.crest), w, H + ph, r.range(0.5, 0.8)), yt = teja ? H : H + ph;
  const cr = b.fino ? 0.022 : 0, c0 = 1.0, c1 = H - 0.3; face(b, wall, -a, a, top, opens, z, false, b.fino ? { r: cr, y0: c0, y1: c1 } : null);
  if (b.fino) for (const s of [-1, 1]) { const X = s * a, q = (y0, y1, za, zb) => { const p = [[X, y0, zb], [X, y0, za], [X, y1, za], [X, y1, zb]]; b.poly('cal', s > 0 ? p : p.reverse()); }; q(0, yt, -z, z - cr); q(0, c0, z - cr, z); q(c1, yt, z - cr, z); roundCorner(b, wall, X, z, c0, c1, s, cr); } // the plaster turns the corner round, knocked here and there
  else { b.poly('cal', [[a, 0, z], [a, 0, -z], [a, yt, -z], [a, yt, z]]); b.poly('cal', [[-a, 0, -z], [-a, 0, z], [-a, yt, z], [-a, yt, -z]]); }
  b.poly('cal', [[a, 0, -z], [-a, 0, -z], [-a, yt, -z], [a, yt, -z]]);
  b.collide(w, yt, d, 0, yt / 2, 0);

  // --- base course ---
  const dr = di >= 0 ? [bx(di) - dw / 2 - 0.17, bx(di) + dw / 2 + 0.17] : null, bh = 1.0, isTile = base.startsWith('azulejo'), pr = isTile ? 0.035 : 0.05, capM = isTile ? (trim === 'cal' ? 'albero' : trim) : base;
  for (const [xa, xb] of dr ? [[-a, dr[0]], [dr[1], a]] : [[-a, a]]) if (xb - xa > 0.06) {
    b.box(base, xa, 0, z, xb, bh, z + pr, 'but'); b.mould(capM, xa, xb, [[z, bh - 0.03], [z + pr + 0.03, bh - 0.02], [z + pr + 0.03, bh + 0.02], [z, bh + 0.06]]);
    if (isTile) b.box('piedra', xa, 0, z, xb, 0.14, z + pr + 0.03, 'bu');
  }
  // --- painted corners and string courses ---
  const y0c = bh + 0.05, corner = r.chance(0.7), cw = r.range(0.16, 0.24);
  if (corner) for (const s of [-1, 1]) { const xa = s < 0 ? -a : a - cw; if (b.fino) { b.box(trim, s < 0 ? xa + 0.02 : xa, y0c, z, s < 0 ? xa + cw : xa + cw - 0.02, H - 0.12, z + 0.025, s < 0 ? 'butl' : 'butr'); roundCorner(b, trim, s * a, z + 0.025, y0c, H - 0.12, s, 0.02); continue; } b.box(trim, xa, y0c, z, xa + cw, H - 0.12, z + 0.025, s < 0 ? 'butl' : 'butr'); }
  for (let f = 1; f < floors; f++) if (r.chance(0.75) && detail > 0) { const y = f * STOREY - 0.12; b.mould(trim, -a, a, [[z, y], [z + 0.05, y + 0.02], [z + 0.07, y + 0.1], [z + 0.07, y + 0.13], [z, y + 0.15]]); }
  // --- cornice ---
  const cp = teja ? 0.24 : r.range(0.16, 0.26), cm = r.chance(0.6) ? trim : 'cal';
  b.mould(cm, -a, a, [[z, H - 0.3], [z + 0.045, H - 0.29], [z + 0.045, H - 0.2], [z + cp * 0.45, H - 0.17], [z + cp * 0.8, H - 0.08], [z + cp, H - 0.06], [z + cp, H + 0.01], [z, H + 0.05]]);
  info.pipeTop = H - 0.3;
  // --- door ---
  if (di >= 0) {
    const x = bx(di), path = openPath(opens.find(o => o.y0 === 0)), leafH = dArch ? dh - dw / 2 : dh, fm = trim === 'cal' && wall === 'cal' ? 'piedra' : r.chance(0.35) ? 'piedra' : trim === 'cal' && wall !== 'cal' ? 'cal' : trim;
    reveal(b, fm, path, z - 0.24, z + 0.07 - (b.fino ? wear(fm) * 0.75 : 0)); band(b, fm, path, 0.17, z, 0.07, { bev: dArch ? 0 : 0.045 });
    if (dArch) { // fanlight with iron rays
      const c = [x, leafH], R = dw / 2, fan = [[x - R, leafH]], k = SEG(8); for (let i = 0; i <= k; i++) { const g = Math.PI * (1 - i / k); fan.push([x + R * Math.cos(g), leafH + R * Math.sin(g)]); } pane(b, r.chance(lit + 0.3) ? 'vidrio' : 'negro', fan.slice(1), z - 0.2);
      for (let i = 1; i < 6; i++) { const g = Math.PI * i / 6; b.ribbon('hierro', [[c[0] + Math.cos(g) * 0.12, c[1] + Math.sin(g) * 0.12], [c[0] + Math.cos(g) * R, c[1] + Math.sin(g) * R]], z - 0.17, 0.02, false); } b.ribbon('hierro', scroll(x, leafH, 0.13, 0.5, Math.PI, -1, 5, 1), z - 0.168, 0.025, false); b.ribbon('hierro', scroll(x, leafH, R * 0.66, 0.5, Math.PI, -1, 7, 1), z - 0.168, 0.02, false);
      b.box(fm === 'piedra' ? 'piedra' : 'madera', x - R, leafH - 0.05, z - 0.24, x + R, leafH + 0.04, z - 0.12, 'blr');
    } else if (r.chance(0.7)) b.mould(fm, x - dw / 2 - 0.27, x + dw / 2 + 0.27, [[z, dh + 0.16], [z + 0.08, dh + 0.17], [z + 0.17, dh + 0.27], [z + 0.17, dh + 0.31], [z, dh + 0.36]]);
    const kind = r.pick(['studded', 'studded', 'plank', 'two']), zl = z - 0.18, cell = kind === 'plank' ? 3 : kind === 'two' ? 2 : Math.floor(Math.abs(Math.sin(w * 31.7 + H * 7.3 + x * 3.1)) * 1.999);
    if (kind === 'plank' || dw < 1.15) leafBody(b, { x0: x - dw / 2, x1: x + dw / 2, y0: 0.02, y1: leafH, z: zl, kind: kind === 'two' ? 'studded' : kind, cell, studs: [4, detail < 0.7 ? (detail ? 4 : 3) : 5] });
    else if (b.fino) b.box('madera', x - 0.03, 0.02, zl - 0.03, x + 0.03, leafH, zl + 0.012, 'bulrt'); // the rebate behind the joint of the two leaves
    if (kind !== 'plank' && dw >= 1.15) for (const s of [-1, 1]) leafBody(b, { x0: s < 0 ? x - dw / 2 : x + 0.008, x1: s < 0 ? x - 0.008 : x + dw / 2, y0: 0.02, y1: leafH, z: zl + (s > 0 && r.chance(0.0) ? 0.05 : 0), cell, flip: s > 0, studs: [2, kind === 'two' || detail < 0.7 ? (detail ? 4 : 3) : 5] });
    if (detail > 0 && !WOOD) ring(b, x + (dw > 1.15 ? 0.16 : dw * 0.32), 1.35, zl + 0.036, 0.065);
    b.box(fm === 'cal' ? 'piedra' : 'marmol', x - dw / 2 - 0.2, 0, z - 0.24, x + dw / 2 + 0.2, 0.03, z + 0.06, 'bu'); if (b.fino && !b.far) tread(b, 'piedra', x - dw / 2 - 0.12, 0, z + 0.05, x + dw / 2 + 0.12, 0.12, z + 0.36, true, 0.02); else b.box('piedra', x - dw / 2 - 0.12, 0, z + 0.05, x + dw / 2 + 0.12, 0.12, z + 0.36, 'bu'); // worn step
    info.anchors.door = b.world(x, 0.03, z);
    // number tile beside the door
    const roomR = nb === 1 || di === nb - 1 ? a - (x + dw / 2) : bw, sN = roomR > 0.75 ? 1 : -1, nx = x + sN * (dw / 2 + 0.36), ny = 1.75; if (Math.abs(nx) < a - 0.14 && detail > 0) { b.box('marmol', nx - 0.1, ny - 0.1, z, nx + 0.1, ny + 0.1, z + 0.018, 'bf'); numero(b, 1 + Math.floor(r() * 48), nx, ny, z + 0.018, 0.1); }
  }
  // --- lantern: on the pier beside the door ---
  if (lamp) { const piers = []; for (let i = 0; i <= nb; i++) piers.push(i === 0 ? -a + 0.24 : i === nb ? a - 0.34 : (bx(i - 1) + bx(i)) / 2); const dx = di >= 0 ? bx(di) : 0, c = piers.filter(p => Math.abs(p) < a - 0.15 || nb < 3).sort((p, q) => Math.abs(p - dx) - Math.abs(q - dx)), p = c.length > 1 && r.chance(0.5) ? c[1] : c[0]; lantern(b, p, 2.98, z, 0.42); }

  // --- roof (its share of the budget comes before the garnish) ---
  if (teja) roofTeja(b, { w, d, pitch: slope, y: H, over: 0.36, per: detail < 0.7 ? 0.42 : w > 7 ? 0.36 : 0.32 });
  else {
    const pt = 0.2; b.poly('barro', [[-a, H, z - pt], [a, H, z - pt], [a, H, -z], [-a, H, -z]]); // the azotea floor, terracotta
    const inner = top.map(q => [q[0], q[1]]); face(b, 'cal', -a, a, inner, [], z - pt, true);
    b.box('cal', -a, H, -z, -a + 0.18, yt, z - pt, 'flbu'); b.box('cal', a - 0.18, H, -z, a, yt, z - pt, 'fbru'); b.box('cal', -a, H, -z, a, yt, -z + 0.18, 'blru');
    coping(b, cm === 'cal' ? (trim === 'cal' ? 'ladrillo' : trim) : r.pick([cm, 'ladrillo']), top, z - pt, z, 0.045, 0.07, detail < 0.7);
    const fk = r.pick(['pina', 'jarra', 'bola']), fm = r.pick([S.fin, 'ceramica', S.fin]), xs = [-a + 0.2, a - 0.2]; const mid = Math.max(...top.map(q => q[1])); if (detail > 0.25 || mid < yt + 0.1) for (const x of xs) finial(b, x, yt + 0.07, z - pt / 2, 1, fk, fm); if (mid > yt + 0.1) finial(b, 0, mid + 0.07, z - pt / 2, 1.1, fk, fm);
    if (mid > yt + 0.1 && style === 'triana') { const y = yt - 0.32, m = 0.26; b.box(tile, -m, y, z, m, y + m * 2, z + 0.03, 'b'); band(b, 'ladrillo', [[-m, y], [-m, y + 2 * m], [m, y + 2 * m], [m, y]], 0.05, z, 0.04, { closed: true }); }
    if (floors < 4 && w > 4.2 && r.chance(0.4) && detail > 0.5) { // mirador: the little room on the roof where the washing hangs
      const mw = r.range(1.9, 2.5), mx = r.pick([-1, 1]) * (a - mw / 2 - 0.35), z1 = z - 1.5, z0 = -z + 0.5, mh = 2.3, o = { x: mx, w: 0.8, y0: H + 0.75, h: 1.1, kind: 'arch', seg: 6 };
      b.push(0, 0, 0); face(b, 'cal', mx - mw / 2, mx + mw / 2, [[mx - mw / 2, H + mh], [mx + mw / 2, H + mh]], [o], z1); b.pop(); reveal(b, trim, openPath(o), z1 - 0.15, z1, true); pane(b, L() ? 'vidrio' : 'negro', openPath(o), z1 - 0.15);
      b.box('cal', mx - mw / 2, H, z0, mx + mw / 2, H + mh, z1, 'fut'); b.push(mx, 0, (z0 + z1) / 2); const e = 0.16, hw = mw / 2 + e, hd = (z1 - z0) / 2 + e, yy = H + mh; b.box(trim, -hw, yy - 0.05, -hd, hw, yy + 0.06, hd, 't'); const ap = [0, yy + 0.75, 0], q = [[-hw, yy + 0.06, hd], [hw, yy + 0.06, hd], [hw, yy + 0.06, -hd], [-hw, yy + 0.06, -hd]]; for (let i = 0; i < 4; i++) b.poly('teja', [q[i], q[(i + 1) % 4], ap]); b.pop();
    }
  }
  // --- rain pipe down one party wall ---
  const wet = r.chance(0.8), phone = Q.level === 'low'; if (wet && detail > 0.1) { const x = a - 0.09, m = r.pick(['cal', 'barro', 'barro']); downpipe(b, m, x, z, H); } else if (wet && phone) { const t = b.tris; downpipe(b, 'cal', a - 0.09, z, H); b.tris = t; }   // on a phone the bare houses keep their pipe and the pot at their door, outside their budget

  // --- windows, then balconies, garnish as the budget allows ---
  let big = jobs.filter(j => !j.sillrun).length; jobs.sort((p, q) => p.pri - (p.bal ? 0.5 : 0) - q.pri + (q.bal ? 0.5 : 0));
  for (const j of jobs) {
    if (j.sillrun) { b.mould(trim, -a + cw, a - cw, [[z, j.sillrun - 0.12], [z + 0.1, j.sillrun - 0.07], [z + 0.1, j.sillrun - 0.01], [z, j.sillrun]]); continue; }
    const share = left() / big--; // triangles each remaining part may use
    if (j.bal) { const rich = share > 240 && detail > 0.7; balcony(b, { slim: !rich, x: j.x, y: j.y, w: j.w, depth: r.range(0.5, 0.72), z, r, tile, gap: rich ? 0.13 : detail > 0.4 ? 0.17 : 0.23, full: rich, pots: share > 230 ? 3 : share > 125 || detail === 1 ? 2 : share > 55 ? 1 : 0 }); if (j.blind) blind(b, j.x, j.blind.y - 0.05, j.blind.w, z, z + 0.6, j.y + 1.02, r.range(0.25, 0.7)); continue; }
    if (j.cierro) { cierro(b, { ...j, z, slim: detail < 0.4, trim: trim === 'cal' && wall === 'cal' ? 'albero' : trim, tile }); continue; }
    windowDress(b, { ...j, z, trim, wall: wall === 'cal' ? 'cal' : trim, tw: j.tw ?? 0.12, r, slats: share > 150 ? 5 : 3, crown: share > 130, bars: detail > 0.7 ? 9 : detail > 0.4 ? 8 : 6, bev: detail > 0.7 || j.pri === 0, thin: detail < 0.5 && j.pri > 0, seg: j.seg ?? 7, shutters: j.pri === 0 || share > 70 ? j.shutters : null, reja: j.reja === 'flat' && share < 80 ? null : j.reja, hood: j.hood && share > 90 });
  }
  // --- a tile picture with its own little roof, on a blank stretch of wall ---
  if (left() > 90 && style !== 'feria' && nb > 1) for (let i = 1; i < nb; i++) { const x = (bx(i - 1) + bx(i)) / 2, gap = bw - ww - 0.3; if (gap < 0.85 || !r.chance(0.6)) continue; const s = Math.min(0.3, gap / 2 - 0.12), y = STOREY + 1.35; if (jobs.some(j => j.bal && Math.abs(j.x - x) < j.w / 2 + 0.25)) continue; b.box(tile, x - s, y - s * 1.25, z, x + s, y + s * 1.25, z + 0.03, 'b'); band(b, 'ladrillo', [[x - s, y - s * 1.25], [x - s, y + s * 1.25], [x + s, y + s * 1.25], [x + s, y - s * 1.25]], 0.06, z, 0.045, { closed: true }); tiles(b, x - s - 0.1, x + s + 0.1, [y + s * 1.25 + 0.24, z], [y + s * 1.25 + 0.13, z + 0.24], 0.2); break; }
  // --- pots along the foot of the wall ---
  const rest = left() > 110; if ((rest || phone) && r.chance(0.5)) { const x = di >= 0 ? bx(di) + (bx(di) > 0 ? -1 : 1) * (dw / 2 + 0.45) : -a + 0.5, t = b.tris; if (Math.abs(x) < a - 0.25) pot(b, x, 0, z + 0.3, 1.7, r); if (!rest) b.tris = t; }
  info.height = yt; return info;
}
// Garnish is thinned out until the house fits its budget; the composition does not change.
const PLENTY = { low: 1, med: 1.5 }, WHOLE = new Map(); // times the triangles the districts allow a house
/** A house within its budget, drawn plain. Gives it back with how much of it there was room for. */
function within(b, o) {
  const q = Q.detail; Q.detail = 1; try { return fits(b, o); } finally { Q.detail = q; }   // measured with the few-sided shapes, whatever is drawn afterwards
}
const STEPS = [1, 0.8, 0.62, 0.45, 0.3, 0.15, 0.05, 0];
function fits(b, o) {   // the richest of STEPS that keeps to the budget. The less garnish the fewer triangles, so the bare house is asked first (most of a phone's are) and the rest by halves
  const key = JSON.stringify([o, Q.level]), known = WHOLE.get(key), drawn = new Map(); o = { ...o, budget: (o.budget ?? 1480) * (PLENTY[Q.level] ?? 2.4) };
  const draw = k => { let h = drawn.get(k); if (h) return h; const t = new Builder(), seen = [], d = STEPS[k]; t.m.copy(b.m); t.thrifty = d < 0.5; const i = houseOnce(t, { ...o, detail: d, seen }); drawn.set(k, h = { t, i, d, o, seen }); return h; }, ok = k => draw(k).t.tris <= o.budget;
  let k = known; if (k === undefined) { let a = 0; k = 7; if (ok(7)) while (a < k) { const m = (a + k) >> 1; if (ok(m)) k = m; else a = m + 1; } WHOLE.set(key, k); }
  return draw(k);
}
const KEPT = new Map();   // the last houses measured: on a phone that drawing is also the one seen from far away, asked for a moment later
const keep = (k, t) => { KEPT.set(k, t); if (KEPT.size > 24) KEPT.delete(KEPT.keys().next().value); }, kept = k => { const t = KEPT.get(k); KEPT.delete(k); return t; };
function house(b, o = {}) {
  if (o.probe && fine()) return houseOnce(b, o);
  if (half() && !o.probe) { const h = within(b, o), t = builder(); keep(JSON.stringify([o, Q.level]), h); t.m.copy(b.m); t.thrifty = h.t.thrifty; const i = houseOnce(t, { ...h.o, detail: h.d, again: h.seen }); b.absorb(t); return i; }   // a phone: the house it always had, fine as high as a hand reaches
  if (fine() && !half() && !o.probe) { const t = builder(); t.m.copy(b.m); t.far = (o.budget ?? 1480) < 900 ? 1 : 0; const i = houseOnce(t, { ...o, budget: 1e9, detail: 1 }); b.absorb(t); return i; } // rich and whole: what can be seen from close is fine, what is high up is plain
  if (plain() && level() > 2 && !o.probe) { const t = new Builder(); t.m.copy(b.m); const i = houseOnce(t, { ...o, budget: 1e9, detail: 0.7 }); b.absorb(t); return i; } // the same house in plain shapes, for far away
  const h = plain() && kept(JSON.stringify([o, Q.level])), { t, i } = h && h.t.m.equals(b.m) ? h : within(b, o); b.absorb(t); return i;
}
function roofTeja(b, { w, d, pitch = 0.35, y = 0, over = 0.3, per = 0.3 }) { // ridge along X, slopes to front and back
  const a = w / 2, z = d / 2, R = y + 0.05 + z * pitch, e = [y + 0.05 - over * pitch, z + over], th = 0.05;
  b.poly('teja', [[-a, e[0], e[1]], [a, e[0], e[1]], [a, R, 0], [-a, R, 0]]); b.poly('teja', [[a, y + 0.05, -z], [-a, y + 0.05, -z], [-a, R, 0], [a, R, 0]]);
  b.poly('ladrillo', [[-a, e[0] - th, e[1]], [a, e[0] - th, e[1]], [a, e[0], e[1]], [-a, e[0], e[1]]]); b.poly('cal', [[-a, y + 0.05 - th, z], [a, y + 0.05 - th, z], [a, e[0] - th, e[1]], [-a, e[0] - th, e[1]]]);
  for (const s of [-1, 1]) { const q = [[s * a, y, z], [s * a, y, -z], [s * a, y + 0.05, -z], [s * a, R, 0], [s * a, y + 0.05, z]]; b.poly('cal', s > 0 ? q : q.reverse()); const v = [[s * a, e[0] - th, e[1]], [s * a, y + 0.05 - th, z], [s * a, y + 0.05, z], [s * a, e[0], e[1]]]; b.poly('cal', s > 0 ? v : v.reverse()); }
  tiles(b, -a, a, [e[0] + 0.62 * pitch + 0.0, e[1] - 0.62], [e[0] + 0.0, e[1] + 0.04], per);
  if (b.fino && !half()) return fineRidge(b, -a, a, R - 0.05, 0.13);
  const c = [[-0.15, -0.08], [-0.085, 0.075], [0.085, 0.075], [0.15, -0.08]]; for (let i = 1; i < 4; i++) { const [za, ya] = c[4 - i], [zb, yb] = c[3 - i]; b.poly('teja', [[-a, R + ya, za], [a, R + ya, za], [a, R + yb, zb], [-a, R + yb, zb]]); }
}

// ---------------------------------------------------------------------------------------------------------------
function arquillo(b, { span = 3, h = 3.2, depth = 1.2, room = true, trim = 'albero', seed = 3, lit = true }) {
  const a = span / 2, z = depth / 2, p = 0.22, o = { x: 0, w: span - p * 2, y0: 0, h, kind: 'arch', seg: 12 }, r = rng(seed), top = room ? h + 2.75 : h + 0.55;
  // a flatter arch than a half circle keeps the headroom at the sides
  const R = o.w / 2, rise = Math.min(R, 0.95), sp = h - rise, path = [[-R, 0]], k = SEG(12); for (let i = 0; i <= k; i++) { const g = Math.PI * (1 - i / k); path.push([R * Math.cos(g), sp + rise * Math.sin(g)]); } path.push([R, 0]);
  const win = room ? { x: 0, w: 0.8, y0: h + 0.75, h: 1.3, kind: 'gap' } : null;
  for (const s of [1, -1]) {
    b.push(0, 0, 0, s > 0 ? 0 : Math.PI);
    const all = [[-a, 0], ...path, [a, 0], [a, top], [-a, top]], V = q => q.map(k => new THREE.Vector2(k[0], k[1])), hole = win ? openPath(win) : [], tri = THREE.ShapeUtils.triangulateShape(V(all), win ? [V(hole)] : []), pts = [...all, ...hole];
    for (const t of tri) { let [A, B, C] = t.map(i => pts[i]); if ((B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]) < 0) [B, C] = [C, B]; b.poly('cal', [[...A, z], [...B, z], [...C, z]]); }
    band(b, trim, path.slice(1, -1), 0.16, z, 0.05);
    for (const q of [-1, 1]) b.box(trim, q < 0 ? -a : a - p - 0.05, sp - 0.14, z - 0.02, q < 0 ? -a + p + 0.05 : a, sp, z + 0.07, 'b');
    if (win) { b.mould(trim, -a, a, [[z, h + 0.3], [z + 0.06, h + 0.32], [z + 0.09, h + 0.4], [z, h + 0.44]], false); windowDress(b, { ...win, z, trim, tw: 0.11, r, reja: s > 0 ? 'box' : null, bars: 7, crown: false, shutters: s > 0 ? 'in' : 'out', slats: 4, lit }); b.mould(trim, -a, a, [[z, top - 0.2], [z + 0.05, top - 0.19], [z + 0.14, top - 0.06], [z + 0.14, top], [z, top + 0.02]], false); }
    b.pop();
  }
  reveal(b, 'cal', path, -z, z);
  for (const s of [-1, 1]) { const q = [[s * a, 0, z], [s * a, 0, -z], [s * a, top, -z], [s * a, top, z]]; b.poly('cal', s > 0 ? q : q.reverse()); b.collide(p, sp, depth, s * (a - p / 2), sp / 2, 0); }
  b.collide(span, top - h, depth, 0, (top + h) / 2, 0);
  const e = z + 0.22; tiles(b, -a, a, [top + e * 0.45, 0], [top + 0.02, e], 0.29); tiles(b, -a, a, [top + e * 0.45, 0], [top + 0.02, -e], 0.29);
  b.poly('teja', [[-a, top + 0.02, e], [a, top + 0.02, e], [a, top + e * 0.45, 0], [-a, top + e * 0.45, 0]]); b.poly('teja', [[a, top + 0.02, -e], [-a, top + 0.02, -e], [-a, top + e * 0.45, 0], [a, top + e * 0.45, 0]]); b.poly('cal', [[-a, top + 0.015, -e], [a, top + 0.015, -e], [a, top + 0.015, e], [-a, top + 0.015, e]]);
  for (const s of [-1, 1]) { const q = [[s * a, top, e], [s * a, top, -e], [s * a, top + e * 0.45, 0]]; b.poly('cal', s > 0 ? q : q.reverse()); }
  b.lathe('hierro', 0, h - 0.42, 0, [[0.01, 0], [0.01, 0.42]], 3, false); b.push(0, h - 0.36, 0); lantern(b, 0, 0, 0, 0, false); b.pop();
}
function floor(b, { w = 4, d = 4, mat = 'adoquin', border = null, borderW = 0.4, collide = true }) {
  const a = w / 2, z = d / 2, q = border ? borderW : 0, F = (m, x0, z0, x1, z1) => b.poly(m, [[x0, 0, z1], [x1, 0, z1], [x1, 0, z0], [x0, 0, z0]]);
  F(mat, -a + q, -z + q, a - q, z - q);
  if (q) { F(border, -a, z - q, a, z); F(border, -a, -z, a, -z + q); F(border, -a, -z + q, -a + q, z - q); F(border, a - q, -z + q, a, z - q); }
  if (collide) b.collide(w, 0.2, d, 0, -0.1, 0);
}
function wall(b, { w = 6, h = 3.5, t = 0.4, mat = 'cal', zocalo = null, zocaloH = 1.1, trim = null, coping: cop = 'teja', openings = [] }) {
  const a = w / 2, z = t / 2, ops = openings.map(o => ({ kind: 'gap', y0: 0, seg: 11, ...o })).sort((p, q) => p.x - q.x), top = [[-a, h], [a, h]];
  face(b, mat, -a, a, top, ops, z); face(b, mat, -a, a, top, ops, -z, true);
  for (const s of [-1, 1]) { const q = [[s * a, 0, z], [s * a, 0, -z], [s * a, h, -z], [s * a, h, z]]; b.poly(mat, s > 0 ? q : q.reverse()); }
  if (cop !== 'teja') b.poly(mat, [[-a, h, z], [a, h, z], [a, h, -z], [-a, h, -z]]);
  for (const o of ops) { const p = openPath(o), low = o.y0 <= 0.001; reveal(b, trim ?? mat, p, -z - (trim ? 0.04 : 0), z + (trim ? 0.04 : 0), !low); for (const s of [1, -1]) if (trim) { b.push(0, 0, 0, s > 0 ? 0 : Math.PI); band(b, trim, openPath({ ...o, x: o.x * s }), 0.16, z, 0.04, { closed: !low }); b.pop(); } }
  // the solid stretches at the foot of the wall
  const lows = ops.filter(o => o.y0 < zocaloH), runs = []; let x = -a; for (const o of lows) { runs.push([x, o.x - o.w / 2 - (trim ? 0.16 : 0)]); x = o.x + o.w / 2 + (trim ? 0.16 : 0); } runs.push([x, a]);
  if (zocalo) { for (const [xa, xb] of runs) if (xb - xa > 0.02) for (const s of [1, -1]) { b.push(0, 0, 0, s > 0 ? 0 : Math.PI); const [p, q] = s > 0 ? [xa, xb] : [-xb, -xa]; b.box(zocalo, p, 0, z, q, zocaloH - 0.04, z + 0.03, 'but'); b.mould(trim ?? 'albero', p, q, [[z, zocaloH - 0.05], [z + 0.055, zocaloH - 0.045], [z + 0.055, zocaloH - 0.005], [z, zocaloH + 0.03]]); b.pop(); }
    for (const o of lows.filter(k => k.y0 > 0.05)) for (const s of [1, -1]) { b.push(0, 0, 0, s > 0 ? 0 : Math.PI); const e = o.w / 2 + (trim ? 0.16 : 0); b.box(zocalo, s * o.x - e, 0, z, s * o.x + e, o.y0 - (trim ? 0.16 : 0), z + 0.03, 'bu'); b.pop(); } }
  // colliders: full-height piers between openings, then lintels and the walls under windows
  let cx = -a; const col = (xa, xb, ya, yb) => { if (xb - xa > 0.02 && yb - ya > 0.02) b.collide(xb - xa, yb - ya, t, (xa + xb) / 2, (ya + yb) / 2, 0); };
  for (const o of ops) { col(cx, o.x - o.w / 2, 0, h); col(o.x - o.w / 2, o.x + o.w / 2, o.y0 + o.h, h); col(o.x - o.w / 2, o.x + o.w / 2, 0, o.y0); cx = o.x + o.w / 2; } col(cx, a, 0, h);
  if (cop === 'teja') { ridgeTiles(b, -a, a, h, z); }
  else if (cop === 'flat') for (const s of [1, -1]) { b.push(0, 0, 0, s > 0 ? 0 : Math.PI); b.mould(trim ?? 'piedra', -a - 0.03, a + 0.03, [[0, h - 0.06], [z + 0.02, h - 0.06], [z + 0.09, h + 0.01], [z + 0.09, h + 0.07], [0, h + 0.1]]); b.pop(); }
  else if (cop === 'merlon') { for (const s of [1, -1]) { b.push(0, 0, 0, s > 0 ? 0 : Math.PI); b.mould(mat, -a, a, [[z, h - 0.16], [z + 0.07, h - 0.12], [z + 0.07, h - 0.04], [z, h]]); b.pop(); } const n = Math.max(1, Math.round(w / 0.95)), p = w / n, m = Math.min(0.27, p * 0.3), q = z * 0.95; for (let i = 0; i < n; i++) { const X = -a + p * (i + 0.5); b.box(mat, X - m, h, -q, X + m, h + 0.55, q, 'tu'); const y = h + 0.55, ap = [X, y + 0.42, 0], c = [[X - m - 0.03, y, q + 0.03], [X + m + 0.03, y, q + 0.03], [X + m + 0.03, y, -q - 0.03], [X - m - 0.03, y, -q - 0.03]]; for (let k = 0; k < 4; k++) b.poly(mat, [c[k], c[(k + 1) % 4], ap]); } }
}
function ridgeTiles(b, x0, x1, h, z, per = 0.31) {
  const e = z + 0.12, r = h + 0.03 + e * 0.6; for (const s of [1, -1]) { tiles(b, x0, x1, [r, 0], [h + 0.03, s * e], per); const q = [[x0, h + 0.03, s * e], [x1, h + 0.03, s * e], [x1, r, 0], [x0, r, 0]]; b.poly('teja', s > 0 ? q : q.reverse()); }
  b.poly('cal', [[x0, h + 0.025, -e], [x1, h + 0.025, -e], [x1, h + 0.025, e], [x0, h + 0.025, e]]); for (const s of [-1, 1]) { const X = s < 0 ? x0 : x1, q = [[X, h, e], [X, h, -e], [X, r, 0]]; b.poly('cal', s > 0 ? q : q.reverse()); }
  if (b.fino && !half()) return fineRidge(b, x0, x1, r + 0.01, 0.1);
  const c = [[0.1, 0.03], [0.06, 0.12], [-0.06, 0.12], [-0.1, 0.03]]; for (let i = 1; i < 4; i++) b.poly('teja', [[x0, r + c[i - 1][1], c[i - 1][0]], [x1, r + c[i - 1][1], c[i - 1][0]], [x1, r + c[i][1], c[i][0]], [x0, r + c[i][1], c[i][0]]]);
}

// ---------------------------------------------------------------------------------------------------------------
export function makeKit(M) {
  if (!M.numeros && typeof document !== 'undefined') { const t = new THREE.CanvasTexture(numerosDeCasa()); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; M.numeros = new THREE.MeshStandardMaterial({ name: 'numeros', map: t, roughness: 0.32 }); }
  SHEET = !!M.hojas; WOOD = !!M.puertas; LEAVES = fine() && M.relieve || null; PIECES = M.enseres ? M.piezas : null;
  const done = (b, name, anchors) => { const g = b.build(M, name); Object.assign(g.userData.anchors, anchors); g.userData.tris = b.tris; return g; };
  const K = { fine: fine() };
  K.house = (o = {}) => { const b = o.probe ? new Builder() : builder(), i = house(b, o), g = done(b, 'house', i.anchors); g.userData.height = i.height; return g; };
  K.wall = (o = {}) => { const b = builder(); wall(b, o); return done(b, 'wall'); };
  K.tapia = ({ w = 6, h = 2.8, seed = 1 } = {}) => {
    const b = builder(), r = rng(seed * 13), base = r.pick(['albero', 'almagra', 'albero']); wall(b, { w, h, t: 0.36, zocalo: base, zocaloH: 0.7, trim: base, coping: 'teja' });
    // bougainvillea: it grows behind, lies on the coping and hangs down the street side in tongues
    const c = r.range(-0.18, 0.18) * w, sp = w * r.range(0.62, 0.86); vine(b, Math.max(-w / 2 + 0.1, c - sp / 2), Math.min(w / 2 - 0.1, c + sp / 2), h, 0.18, r);
    return done(b, 'tapia', { vine: [c, h, 0.3] });
  };
  K.window = ({ w = 1.1, h = 1.9, reja = true, shutters = true, balcony: bal = false, pots = true, lit = false, trim = 'albero', seed = 1 } = {}) => { // base of the opening at y = 0, wall plane at z = 0
    const b = builder(), r = rng(seed * 17 + 3), z = 0.14;
    windowDress(b, { y0: bal ? 0.02 : 0, w, h, z, depth: 0.13, back: 0, trim, tw: 0.14, r, reja: bal ? null : reja ? 'box' : null, shutters: shutters ? (reja && !bal ? 'in' : 'out') : null, lit, sill: !bal, door: bal, bars: bal ? 8 : 8, slats: bal ? 3 : reja ? 0 : 6, crown: 'full' });
    if (bal) balcony(b, { y: 0, w: w + 0.8, depth: 0.7, z: 0, r, pots: pots ? 1 : 0, gap: 0.22, full: false, slim: true });
    else if (pots && !reja) { pot(b, -w * 0.22, 0, z + 0.02, 0.9, r); pot(b, w * 0.2, 0, z + 0.02, 0.9, r); } else if (pots) pot(b, r.pick([-1, 1]) * w * 0.2, 0, z + 0.1, 0.8, r);
    return done(b, 'window');
  };
  K.balcony = ({ w = 2.2, depth = 0.8, pots = true, seed = 1, tile = 'azulejoA' } = {}) => { const b = builder(); balcony(b, { y: 0, w, depth, z: 0, r: rng(seed * 19), pots: pots ? 2 : 0, tile, gap: Math.max(0.15, w / (pots ? 11 : 12)), full: !pots, slim: !!pots }); b.collide(w + 0.1, 1.15, depth, 0, 0.45, depth / 2); return done(b, 'balcony'); };
  K.roof = ({ w = 8, d = 7, kind = 'teja', pitch = 0.35 } = {}) => {
    const b = builder();
    if (kind === 'teja') { roofTeja(b, { w, d, pitch }); b.collide(w, d / 2 * pitch * 0.6, d * 0.8, 0, d / 2 * pitch * 0.3, 0); }
    else { const a = w / 2, z = d / 2, h = 0.95, t = 0.2; b.poly('barro', [[-a, 0.02, z], [a, 0.02, z], [a, 0.02, -z], [-a, 0.02, -z]]);
      for (const [W, D, ry] of [[w, z, 0], [w, z, Math.PI], [d, a, Math.PI / 2], [d, a, -Math.PI / 2]]) { b.push(0, 0, 0, ry); const e = W / 2, k = ry % Math.PI ? t : 0; b.box('cal', -e + k, 0, D - t, e - k, h, D, k ? 'utlr' : 'ut'); coping(b, 'ladrillo', [[-e + k * 1.3, h], [e - k * 1.3, h]], D - t, D, 0.05, 0.07); if (!k) for (const s of [-1, 1]) finial(b, s * (e - t / 2), h + 0.07, D - t / 2, 1, 'pina', 'azulejoB'); b.collide(W, h, t, 0, h / 2, D - t / 2); b.pop(); }
      b.collide(w, 0.2, d, 0, -0.08, 0); }
    return done(b, 'roof', { top: [0, kind === 'teja' ? d / 2 * pitch : 0.02, 0] });
  };
  K.floor = (o = {}) => { const b = builder(); floor(b, o); return done(b, 'floor'); };
  K.stairs = ({ w = 2, steps = 8, rise = 0.18, run = 0.3, mat = 'piedra', sides = true } = {}) => { // climbs towards -Z
    const b = builder(), D = steps * run, z0 = D / 2, a = w / 2;
    for (let i = 0; i < steps; i++) { const y = i * rise, z = z0 - i * run; b.poly(mat, [[-a, y, z], [a, y, z], [a, y + rise - 0.045, z], [-a, y + rise - 0.045, z]]); if (b.fino) tread(b, mat, -a, y + rise - 0.06, z - run, a, y + rise, z + 0.03, !sides, w > 1.2 ? 0.022 : 0.014); else b.box(mat, -a, y + rise - 0.045, z - run, a, y + rise, z + 0.03, sides ? 'blr' : 'b'); b.collide(w, y + rise, run, 0, (y + rise) / 2, z - run / 2); }
    const H = steps * rise; b.poly(mat, [[a, 0, -z0], [-a, 0, -z0], [-a, H, -z0], [a, H, -z0]]);
    if (sides) for (const s of [-1, 1]) { const xa = s < 0 ? -a - 0.22 : a, xb = xa + 0.22, k = 0.42; // whitewashed cheek walls with a stone cap
      b.poly('cal', [[xb, 0, z0 + 0.2], [xb, 0, -z0], [xb, H + k, -z0], [xb, k + rise * 0.3, z0], [xb, k, z0 + 0.2]]); b.poly('cal', [[xa, 0, -z0], [xa, 0, z0 + 0.2], [xa, k, z0 + 0.2], [xa, k + rise * 0.3, z0], [xa, H + k, -z0]]); b.poly('cal', [[xa, 0, z0 + 0.2], [xb, 0, z0 + 0.2], [xb, k, z0 + 0.2], [xa, k, z0 + 0.2]]); b.poly('cal', [[xb, 0, -z0], [xa, 0, -z0], [xa, H + k, -z0], [xb, H + k, -z0]]);
      const T = [[z0 + 0.24, k], [z0, k + rise * 0.3], [-z0, H + k]], th = 0.06, e = 0.04; for (let i = 1; i < 3; i++) { const [zA, yA] = T[i - 1], [zB, yB] = T[i]; b.poly('ladrillo', [[xa - e, yA + th, zA], [xb + e, yA + th, zA], [xb + e, yB + th, zB], [xa - e, yB + th, zB]]); b.poly('ladrillo', [[xb + e, yA, zA], [xb + e, yB, zB], [xb + e, yB + th, zB], [xb + e, yA + th, zA]]); b.poly('ladrillo', [[xa - e, yB, zB], [xa - e, yA, zA], [xa - e, yA + th, zA], [xa - e, yB + th, zB]]); } b.poly('ladrillo', [[xa - e, k, z0 + 0.24], [xb + e, k, z0 + 0.24], [xb + e, k + th, z0 + 0.24], [xa - e, k + th, z0 + 0.24]]);
      const n = Math.max(3, Math.ceil(steps / 2)); for (let i = 0; i < n; i++) { const zc = z0 - D * (i + 0.5) / n, y = H * (i + 0.5) / n + k + 0.06; b.collide(0.22, y, D / n, (xa + xb) / 2, y / 2, zc); } }
    // for the map of the ways on foot the flight is one slope over the noses: step by step, whether it joined up hung on where the map's grid happened to fall
    const g = done(b, 'stairs', { bottom: [0, 0, z0], top: [0, H, -z0] }), tilt = Math.atan2(H, D); g.userData.colliders.push({ size: [w, 0.1, Math.hypot(H, D)], pos: [0, H / 2 - 0.05 * Math.cos(tilt), run - 0.05 * Math.sin(tilt)], rot: [tilt, 0, 0], only: 'nav' }); return g;
  };
  /** Kerb stones, `len` along X, looking to +Z from the wall at z = 0. High and ultra only: null elsewhere (the caller lays its flat strip). */
  K.bordillo = fine() ? ({ len = 6, width = 0.45, top = 0.03, mat = 'losa', seed = 1 } = {}) => { const b = builder(); kerb(b, mat, -len / 2, len / 2, 0, width, top, seed); const g = done(b, 'bordillo'); g.userData.noShadow = true; return g; } : null;
  K.arquillo = (o = {}) => { const b = builder(); arquillo(b, o); return done(b, 'arquillo'); };
  K.door = ({ w = 1.3, h = 2.5, kind = 'studded', frame = 'albero', arch = 'flat', t = 0.4 } = {}) => { // clear opening w x h, for a K.wall gap of the same size and thickness t
    const b = builder(), z = t / 2, path = openPath({ w, h, kind: arch === 'round' ? 'arch' : 'gap', seg: 8 }), lz = 0.02;
    reveal(b, frame, offsetPath(path, -0.03, false), -z - 0.06, z + 0.06);
    for (const s of [1, -1]) { b.push(0, 0, 0, s > 0 ? 0 : Math.PI); band(b, frame, offsetPath(path, -0.03, false), 0.23, z, 0.06, { bev: arch === 'round' ? 0 : 0.05, back: 0 }); if (arch !== 'round') b.mould(frame, -w / 2 - 0.29, w / 2 + 0.29, [[0, h + 0.19], [z + 0.07, h + 0.2], [z + 0.15, h + 0.28], [z + 0.15, h + 0.32], [0, h + 0.36]]); b.pop(); }
    b.box('piedra', -w / 2 - 0.1, 0, -z - 0.12, w / 2 + 0.1, 0.025, z + 0.12, 'u');
    for (const s of [-1, 1]) b.collide(0.06, h, t, s * (w / 2), h / 2, 0);
    const L = builder(); L.close = true; const c = w / 2 - 0.035, W = c * 2, y0 = 0.035, k = kind === 'postigo' ? 'studded' : kind, top = h - 0.04; // leaf space: hinge at x = 0
    const head = arch === 'round' ? openPath({ x: W / 2, w: W, y0, h: top - y0, kind: 'arch', seg: 8 }) : null;
    leafBody(L, { x0: 0, x1: W, y0, y1: top, z: 0, t: 0.08, kind: k, head, studs: kind === 'postigo' ? [4, 2] : kind === 'iron' ? [2, 3] : [3, 5], both: true, backStuds: kind !== 'postigo', lock: [W * (kind === 'postigo' ? 0.7 : 0.86), 1.08] });
    if (kind === 'postigo') { const x0 = W * 0.22, x1 = W * 0.8, y1 = Math.min(1.75, h * 0.72), q = 0.035; { const f = 'b', zz = 0.04; L.box('hierro', x0 - q, 0.12, zz, x0, y1 + q, zz + 0.025, f); L.box('hierro', x1, 0.12, zz, x1 + q, y1 + q, zz + 0.025, f); L.box('hierro', x0, y1, zz, x1, y1 + q, zz + 0.025, f + 'lr'); } for (const y of [0.45, 1.4]) L.box('hierro', x0 - 0.06, y - 0.025, 0.066, x0 + 0.24, y + 0.025, 0.078, 'b'); }
    for (const y of [h * 0.2, h * 0.7]) L.box('hierro', 0, y - 0.03, kind === 'plank' ? 0.07 : 0.042, W * (kind === 'postigo' ? 0.17 : 0.55), y + 0.03, kind === 'plank' ? 0.082 : 0.055, 'b'); // strap hinges
    if (L.fino) for (const y of [h * 0.2, h * 0.7]) { const e = W * (kind === 'postigo' ? 0.17 : 0.55), q = kind === 'plank' ? 0.07 : 0.042, f = q + 0.006; for (const s of [-1, 1]) L.ribbon('hierro', [[e - 0.02, y + s * 0.012], [e + 0.045, y + s * 0.03], [e + 0.07, y + s * 0.062], [e + 0.045, y + s * 0.078], [e + 0.024, y + s * 0.062]], f, 0.017); L.ribbon('hierro', [[e - 0.02, y], [e + 0.06, y], [e + 0.115, y]], f, 0.024); for (let i = 0; i < 4; i++) stud(L, 'hierro', e * (0.12 + i * 0.25), y, q + 0.013, 1, 0.012); L.lathe('hierro', 0, y - 0.05, q - 0.006, [[0, 0], [0.013, 0.004], [0.013, 0.096], [0, 0.1]], 8); } // forged ends, nails and the pin they turn on
    const kx = W * (kind === 'postigo' ? 0.7 : 0.86), ky = 1.08, zz = kind === 'iron' ? 0.066 : kind === 'plank' ? 0.04 : 0.04; // lock plate with a keyhole a hand could fill
    L.box('bronce', kx - 0.075, ky - 0.12, zz, kx + 0.075, ky + 0.12, zz + 0.014, 'b'); L.poly('negro', [0, 1, 2, 3, 4, 5].map(i => [kx + 0.024 * Math.cos(i * Math.PI / 3), ky + 0.025 + 0.024 * Math.sin(i * Math.PI / 3), zz + 0.016])); L.poly('negro', [[kx - 0.022, ky - 0.06, zz + 0.016], [kx + 0.022, ky - 0.06, zz + 0.016], [kx + 0.01, ky + 0.02, zz + 0.016], [kx - 0.01, ky + 0.02, zz + 0.016]]);
    if (!(L.fino && LEAVES && /studded|postigo/.test(kind))) ring(L, kx, 1.45, 0.041, 0.075); // the relief of the studded leaf has its own knocker
    const g = done(b, 'door', { lock: [-c + kx, ky, lz + zz + 0.016], hinge: [-c, 0, lz], threshold: [0, 0.025, z] }), leaf = L.build(M, 'leaf');
    leaf.userData = { dynamic: true, collider: { type: 'box', size: [W, h, 0.09], pos: [W / 2, h / 2, 0], rotY: 0 } }; leaf.children.forEach(m => { m.userData.dynamic = true; }); leaf.position.set(-c, 0, lz); g.add(leaf); g.userData.tris += L.tris; return g;
  };
  K.alley = ({ len = 24, width = 2.6, seed = 1, lit = 0.3, styles = null, arch = true, budget = 1240 } = {}) => { // starts at z = 0 and runs to z = -len
    const b = builder(), r = rng(seed * 31 + 5), gap = 1.35, archZ = arch && len > 9 ? len * r.range(0.36, 0.62) : null, runs = archZ === null ? [[0, len]] : [[0, archZ - gap / 2], [archZ + gap / 2, len]], doors = {}; let nh = 0;
    const st = styles ?? r.pick([['santacruz', 'santacruz', 'triana'], ['triana', 'triana', 'feria'], ['santacruz', 'feria', 'santacruz'], ['santacruz', 'triana', 'feria']]);
    const D = 5.5;
    for (const side of [-1, 1]) for (const [z0, z1] of runs) {
      const L = z1 - z0, n = Math.max(1, Math.round(L / 3.95)), ws = Array.from({ length: n }, () => r.range(0.8, 1.25)), sum = ws.reduce((p, q) => p + q, 0); let zc = z0;
      ws.forEach((q, i) => { const w = q / sum * L, set = r.range(0, 0.22), fl = r.pick([2, 2, 3, 2, 3]); b.push(side * (width / 2 + set + D / 2), 0, -(zc + w / 2), side < 0 ? Math.PI / 2 : -Math.PI / 2);
        const inf = house(b, { w, d: D, floors: fl, seed: seed * 97 + nh * 7 + 3, style: r.pick(st), lit, lantern: (nh + (side > 0 ? 1 : 0)) % 2 === 0, budget }); b.pop(); if (inf.anchors.door) doors['door' + nh] = inf.anchors.door; nh++; zc += w; });
    }
    if (archZ !== null) { b.push(0, 0, -archZ); for (const s of [-1, 1]) { const x0 = width / 2 + 0.05, x1 = width / 2 + D; b.box('cal', s < 0 ? -x1 : x0, 0, -gap / 2, s < 0 ? -x0 : x1, 6.6, gap / 2, 'u'); b.collide(D, 6.6, gap, s * (width / 2 + D / 2), 3.3, 0); } arquillo(b, { span: width + 0.12, h: 3.25, depth: 1.15, seed: seed + 5, trim: r.pick(['albero', 'almagra']), lit: true }); b.pop(); }
    // paving: cobbles, a stone gutter down the middle, flags along the walls
    const F = (m, x0, x1, y = 0) => b.poly(m, [[x0, y, 0], [x1, y, 0], [x1, y, -len], [x0, y, -len]]), a = width / 2 + 0.26; F('losa', -a, -width / 2 + 0.42, 0.012); F('losa', width / 2 - 0.42, a, 0.012); F('losa', -0.16, 0.16, 0.012); F('adoquin', -width / 2 + 0.42, -0.16, 0.012); F('adoquin', 0.16, width / 2 - 0.42, 0.012); b.collide(width + 0.6, 0.2, len, 0, -0.088, -len / 2);
    return done(b, 'alley', { start: [0, 0, 0], end: [0, 0, -len], ...(archZ !== null ? { arch: [0, 0, -archZ] } : {}), ...doors });
  };
  return twofold(K);
}

// ---------------------------------------------------------------------------------------------------------------
export function demo(THREE_, M, view = 'house', query = new URLSearchParams()) {
  const K = makeKit(M), num = (k, d) => query.has(k) ? +query.get(k) : d, str = (k, d) => query.get(k) ?? d, seed = num('seed', 1), style = str('style', 'santacruz');
  const row = (items, gap = 0) => { const g = new THREE.Group(); g.userData = { colliders: [], lights: [], anchors: {} }; let tot = items.reduce((s, i) => s + i[1], 0) + gap * (items.length - 1), x = -tot / 2; for (const [o, w, z = 0] of items) { o.position.set(x + w / 2, 0, z); x += w + gap; g.add(o); for (const c of o.userData.colliders ?? []) g.userData.colliders.push({ ...c, pos: [c.pos[0] + o.position.x, c.pos[1], c.pos[2] + z] }); for (const l of o.userData.lights ?? []) g.userData.lights.push({ ...l, pos: [l.pos[0] + o.position.x, l.pos[1], l.pos[2] + z] }); } return g; };
  switch (view) {
    case 'street': { const S = ['santacruz', 'triana', 'feria'], r = rng(seed * 5), it = []; for (let i = 0; i < num('n', 6); i++) { const w = r.range(4.2, 8.2), h = K.house({ w, d: 7, floors: r.pick([2, 2, 3]), seed: seed * 20 + i, style: str('style', S[i % 3]), lit: num('lit', 0.3) }); console.log('house', i, S[i % 3], w.toFixed(1), h.userData.tris); it.push([h, w]); } return row(it); }
    case 'wall': return row([[K.wall({ w: 7, zocalo: 'azulejoA', trim: 'albero', openings: [{ x: -1.8, w: 1.3, y0: 0, h: 2.5, kind: 'arch' }, { x: 1.6, w: 1.1, y0: 1.3, h: 1.4, kind: 'horseshoe' }] }), 7], [K.wall({ w: 5, h: 4, mat: 'ladrillo', trim: 'almagra', coping: 'merlon', openings: [{ x: 0, w: 1.8, y0: 0, h: 2.9, kind: 'horseshoe' }] }), 5], [K.wall({ w: 3, h: 2.4, coping: 'flat', openings: [{ x: 0, w: 1, y0: 0, h: 2, kind: 'gap' }] }), 3]], 0.8);
    case 'door': return row(['studded', 'plank', 'iron', 'postigo'].map((k, i) => { const d = K.door({ kind: k, frame: ['albero', 'piedra', 'ladrillo', 'piedra'][i], arch: i === 1 || i === 3 ? 'round' : 'flat', w: num('w', i === 3 ? 1.6 : 1.3), h: i === 3 ? 2.8 : 2.5 }); d.getObjectByName('leaf').rotation.y = -num('open', 0); console.log(k, d.userData.tris); return [d, 2]; }), 0.4);
    case 'window': return row([[K.window({ lit: true }), 1.8], [K.window({ reja: false, trim: 'almagra' }), 2.2], [K.window({ balcony: true, h: 2.3 }), 2.2]].map((x, i) => { x[0].children.forEach(m => { m.position.y = 1; }); console.log('window', i, x[0].userData.tris); return x; }), 0.4);
    case 'roof': return row([[K.roof({ w: 6, d: 5, kind: 'teja' }), 6], [K.roof({ w: 6, d: 5, kind: 'azotea' }), 6]], 1);
    case 'floor': { const g = K.floor({ w: 6, d: 5, mat: 'losa', border: 'azulejoA' }); g.children.forEach(m => { m.position.y = 0.02; }); return g; }
    case 'house': return K.house({ seed, style, w: num('w', 8), floors: num('floors', 2), lit: num('lit', 0.3) });
    case 'stairs': return K.stairs({ sides: !query.has('nosides') });
    default: { const o = { seed, lit: num('lit', 0.3) }; if (view === 'balcony') delete o.lit; const g = K[view](o); if (view === 'balcony') g.children.forEach(m => { m.position.y = 1.2; }); return g; }
  }
}
