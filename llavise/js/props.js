// Props of Llavisé: orange trees, lamps, the Thursday market, pottery, signs, keys. Procedural geometry only.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Q } from './core.js';
import { tintPiece } from './mats.js';
import { fine, plain, twofold, Malla, turn, sides as sidesOf, cuboid, sprig, leaf as oneLeaf, round as roundLeaf, head, bract, blossom, trunk, crown, geranium as fineGeranium, tube as fineTube, flow } from './fino.js';
import { escribe, mide, marco, gasta, nitidez } from './rotulo.js';
import { marca } from './pegatinas.js';

const { PI, sin, cos, sqrt, min, max, abs, floor, round, hypot } = Math, TAU = PI * 2;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const lerp = (a, b, t) => a + (b - a) * t;
const WARM = 0xffb45e;

function rng(seed = 1) {
  let a = (floor(seed * 7919) + 0x6d2b79f5) >>> 0;
  const f = () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f(); f();
  f.r = (a, b) => a + (b - a) * f(); f.i = n => floor(f() * n); f.pick = l => l[floor(f() * l.length)];
  return f;
}

// ------------------------------------------------------------------ geometry
function geo(p, n, u, idx) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  if (n) g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2));
  g.setIndex(idx); if (!n) g.computeVertexNormals();
  return g;
}
// Box centred on the origin. UVs in metres, or 0..1 per face with unit = true. skip: faces to leave out, any of 'xXyYzZ' (capital = positive side)
function box(w, h, d, { unit = false, skip = '' } = {}) {
  if (!unit && fine()) { const m = min(w, h, d); if (m >= 0.009) return cuboid(w, h, d, min(0.005, m * 0.22), skip); }
  const p = [], n = [], u = [], ix = [], x = w / 2, y = h / 2, z = d / 2;
  const f = (k, N, a, b, c, e, uw, vh) => { if (skip.includes(k)) return; const o = p.length / 3; p.push(...a, ...b, ...c, ...e); for (let i = 0; i < 4; i++) n.push(...N); if (unit) uw = vh = 1; u.push(0, 0, uw, 0, uw, vh, 0, vh); ix.push(o, o + 1, o + 2, o, o + 2, o + 3); };
  f('Z', [0, 0, 1], [-x, -y, z], [x, -y, z], [x, y, z], [-x, y, z], w, h); f('z', [0, 0, -1], [x, -y, -z], [-x, -y, -z], [-x, y, -z], [x, y, -z], w, h);
  f('X', [1, 0, 0], [x, -y, z], [x, -y, -z], [x, y, -z], [x, y, z], d, h); f('x', [-1, 0, 0], [-x, -y, -z], [-x, -y, z], [-x, y, z], [-x, y, -z], d, h);
  f('Y', [0, 1, 0], [-x, y, z], [x, y, z], [x, y, -z], [-x, y, -z], w, d); f('y', [0, -1, 0], [-x, -y, -z], [x, -y, -z], [x, -y, z], [-x, -y, z], w, d);
  return geo(p, n, u, ix);
}
// Profile [[r, y], ...] walked bottom to top on the outside (and down again on the inside). Creases by themselves at sharp corners.
function lathe(pts, seg = 12, { flat = false, phase = 0, rmod = null, sx = 1, sz = 1 } = {}) {
  if (!flat && !rmod && seg > 3 && fine()) { const R = max(...pts.map(q => q[0])), g = new Malla(256), u5 = Q.detail >= 5; turn(g, 0, 0, 0, pts, { sides: sidesOf(R, R < 0.03 ? 1 : 2), sub: R < 0.03 ? 1 : pts.length > 7 && !u5 ? 2 : 3, r: min(0.004, R * 0.07), ph: phase, u: TAU * R }); const q = g.geometry(); if (sx !== 1 || sz !== 1) q.scale(sx, 1, sz); return q; }
  const m = pts.length - 1, N = [], L = [0], p = [], n = [], u = [], ix = [];
  for (let i = 0; i < m; i++) { const dr = pts[i + 1][0] - pts[i][0], dy = pts[i + 1][1] - pts[i][1], l = hypot(dr, dy) || 1e-6; N.push([dy / l, -dr / l]); L.push(L[i] + l); }
  const R = max(...pts.map(q => q[0]));
  const avg = (a, b) => { if (!a || !b || a[0] * b[0] + a[1] * b[1] < 0.6) return null; const x = a[0] + b[0], y = a[1] + b[1], l = hypot(x, y); return [x / l, y / l]; };
  for (let i = 0; i < m; i++) {
    const n0 = avg(N[i - 1], N[i]) || N[i], n1 = avg(N[i], N[i + 1]) || N[i], [r0, y0] = pts[i], [r1, y1] = pts[i + 1];
    for (let s = 0; s < seg; s++) {
      const a = s / seg * TAU + phase, b = (s + 1) / seg * TAU + phase, o = p.length / 3, ma = rmod ? rmod(s, y0) : 1, mb = rmod ? rmod((s + 1) % seg, y0) : 1;
      let na = [sin(a), cos(a)], nb = [sin(b), cos(b)];
      if (flat) { const ex = sin(b) * mb - sin(a) * ma, ez = cos(b) * mb - cos(a) * ma, l = hypot(ex, ez); na = nb = [-ez / l, ex / l]; }
      const put = (r, y, th, mm, nn, nr, v) => { p.push(sin(th) * r * mm * sx, y, cos(th) * r * mm * sz); n.push(nn[0] * nr[0], nr[1], nn[1] * nr[0]); u.push((th - phase) * R, v); };
      put(r0, y0, a, ma, na, n0, L[i]); put(r0, y0, b, mb, nb, n0, L[i]); put(r1, y1, b, mb, nb, n1, L[i + 1]); put(r1, y1, a, ma, na, n1, L[i + 1]);
      if (r0 > 1e-5) ix.push(o, o + 1, o + 2); if (r1 > 1e-5) ix.push(o, o + 2, o + 3);
    }
  }
  return geo(p, n, u, ix);
}
function smooth(pts, n, closed = false) { return new THREE.CatmullRomCurve3(pts.map(q => q.isVector3 ? q : V(...q)), closed, 'centripetal').getPoints(fine() ? n * 2 : n); }
// Tube along points; r a number or f(t). phase rotates the section
function tube(pts, r, sides = 6, { closed = false, cap = false } = {}) {
  pts = pts.map(q => q.isVector3 ? q : V(...q)); if (fine()) { const R = typeof r === 'number' ? r : r(0.5); sides = max(sides, R < 0.004 ? 4 : R < 0.009 ? 5 : R < 0.018 ? 7 : R < 0.04 ? 9 : 12) + (Q.detail >= 5 ? 2 : 0); }
  if (closed && pts[0].distanceTo(pts[pts.length - 1]) > 1e-5) pts.push(pts[0].clone());
  const m = pts.length, T = pts.map((q, i) => closed && (i === 0 || i === m - 1) ? pts[1].clone().sub(pts[m - 2]).normalize() : pts[min(i + 1, m - 1)].clone().sub(pts[max(i - 1, 0)]).normalize());
  let nn = abs(T[0].y) > 0.9 ? V(1, 0, 0) : V(0, 1, 0); const p = [], n = [], u = [], ix = [], R = i => typeof r === 'function' ? r(i / (m - 1)) : r;
  let len = 0;
  for (let i = 0; i < m; i++) {
    nn = nn.clone().addScaledVector(T[i], -nn.dot(T[i])).normalize(); const bi = T[i].clone().cross(nn), rr = R(i); if (i) len += pts[i].distanceTo(pts[i - 1]);
    for (let s = 0; s <= sides; s++) { const a = (s + 0.5) / sides * TAU, c = cos(a), d = sin(a), x = nn.x * c + bi.x * d, y = nn.y * c + bi.y * d, z = nn.z * c + bi.z * d; p.push(pts[i].x + x * rr, pts[i].y + y * rr, pts[i].z + z * rr); n.push(x, y, z); u.push(s / sides * TAU * R(0), len); }
  }
  const w = sides + 1;
  for (let i = 0; i < m - 1; i++) for (let s = 0; s < sides; s++) { const a = i * w + s; ix.push(a, a + 1, a + w, a + 1, a + w + 1, a + w); }
  if (cap && !closed) for (const e of [0, m - 1]) { const o = p.length / 3, d = e ? T[e] : T[0].clone().negate(); for (let s = 0; s < sides; s++) { const k = (e * w + s) * 3; p.push(p[k], p[k + 1], p[k + 2]); n.push(d.x, d.y, d.z); u.push(cos(s / sides * TAU) * R(e), sin(s / sides * TAU) * R(e)); } for (let s = 1; s < sides - 1; s++) e ? ix.push(o, o + s, o + s + 1) : ix.push(o, o + s + 1, o + s); }
  return geo(p, n, u, ix);
}
const rod = (a, b, r, sides = 4, cap = false) => tube([a, b], r, sides, { cap });
const ringPts = (r, n, plane = 'xy') => Array.from({ length: n = fine() ? max(n, min(48, round(n * 1.8))) : n }, (_, i) => { const a = i / n * TAU, c = cos(a) * r, s = sin(a) * r; return plane === 'xy' ? V(c, s, 0) : plane === 'xz' ? V(c, 0, s) : V(0, c, s); });
const torus = (r, t, n = 12, sides = 4, plane = 'xy') => tube(ringPts(r, n, plane), t, sides, { closed: true });
// Sheet from f(u, v) -> [x, y, z]; UVs scaled to (us, vs)
function sheet(nu, nv, f, us = 1, vs = 1) {
  if (fine() && max(nu, nv) > 2) { const k = Q.detail >= 5 ? 4 : 3; if (nu > 1) nu *= k; if (nv > 1) nv *= k; }
  const p = [], u = [], ix = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { p.push(...f(i / nu, j / nv)); u.push(i / nu * us, j / nv * vs); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + nu + 1; ix.push(a, a + 1, b + 1, a, b + 1, b); }
  return geo(p, null, u, ix);
}
// Body made of superellipse sections along Z: [{ x, y, z, rx, ry, e }]
function loft(secs, sides = 10, { cap = true } = {}) {
  const p = [], u = [], ix = [], w = sides + 1;
  secs.forEach((s, i) => { for (let k = 0; k <= sides; k++) { const a = k / sides * TAU, e = 2 / (s.e || 2), c = cos(a), d = sin(a); p.push((s.x || 0) + Math.sign(c) * abs(c) ** e * s.rx, s.y + Math.sign(d) * abs(d) ** e * s.ry, s.z); u.push(k / sides, i / (secs.length - 1)); } });
  for (let i = 0; i < secs.length - 1; i++) for (let k = 0; k < sides; k++) { const a = i * w + k; ix.push(a, a + 1, a + w, a + 1, a + w + 1, a + w); }
  const g = geo(p, null, u, ix), n = g.attributes.normal; // close the seam
  secs.forEach((_, i) => { const a = i * w, b = a + sides, v = V(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize(); n.setXYZ(a, v.x, v.y, v.z); n.setXYZ(b, v.x, v.y, v.z); });
  if (!cap) return g;
  const P = [], N = [], U = [], I = [];
  for (const e of [0, secs.length - 1]) { const o = P.length / 3; for (let k = 0; k < sides; k++) { const q = (e * w + k) * 3; P.push(p[q], p[q + 1], p[q + 2]); N.push(0, 0, e ? 1 : -1); U.push(0.5, 0.5); } for (let k = 1; k < sides - 1; k++) e ? I.push(o, o + k, o + k + 1) : I.push(o, o + k + 1, o + k); }
  return mergeGeometries([g, geo(P, N, U, I)]);
}
// Flat plate cut from a 2D outline [[x, y], ...] (holes: list of outlines), depth along Z, centred
function plate(out, depth, holes = []) {
  const S = new THREE.Shape(out.map(q => new THREE.Vector2(...q))); holes.forEach(h => S.holes.push(new THREE.Path(h.map(q => new THREE.Vector2(...q)))));
  const bev = depth > 0.01 && fine() ? min(0.004, depth * 0.2) : 0;
  const g = depth ? new THREE.ExtrudeGeometry(S, bev ? { depth: depth - bev * 2, bevelEnabled: true, bevelThickness: bev, bevelSize: bev, bevelOffset: -bev, bevelSegments: 1, curveSegments: 1 } : { depth, bevelEnabled: false, curveSegments: 1 }) : new THREE.ShapeGeometry(S, 1);
  if (depth) g.translate(0, 0, bev - depth / 2);
  if (!g.index) g.setIndex([...Array(g.attributes.position.count).keys()]);
  g.clearGroups(); return g;
}
function ball(r, detail = 0, exact = false) { // icosphere with smooth normals
  if (fine() && detail < 2 && !exact) detail++;
  const s = new THREE.IcosahedronGeometry(1, detail), P = s.attributes.position, p = [], n = [], u = [], ix = [], seen = new Map();
  for (let i = 0; i < P.count; i++) { const v = [P.getX(i), P.getY(i), P.getZ(i)], k = v.map(q => q.toFixed(3)).join(); if (!seen.has(k)) { seen.set(k, p.length / 3); p.push(v[0] * r, v[1] * r, v[2] * r); n.push(...v); u.push(Math.atan2(v[0], v[2]) * r, v[1] * r); } ix.push(seen.get(k)); }
  return geo(p, n, u, ix);
}
function deform(g, f) { const P = g.attributes.position, v = V(0, 0, 0); for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); f(v); P.setXYZ(i, v.x, v.y, v.z); } g.computeVertexNormals();
  const N = g.attributes.normal, at = new Map(); for (let i = 0; i < P.count; i++) { const k = `${P.getX(i).toFixed(4)},${P.getY(i).toFixed(4)},${P.getZ(i).toFixed(4)}`; at.has(k) ? at.get(k).push(i) : at.set(k, [i]); }
  for (const l of at.values()) { const n = l.map(i => V(N.getX(i), N.getY(i), N.getZ(i))); l.forEach((i, j) => { const s = V(0, 0, 0); for (const q of n) if (q.dot(n[j]) > 0.35) s.add(q); if (s.lengthSq() > 0) s.normalize(); N.setXYZ(i, s.x, s.y, s.z); }); } return g; } // smooth again across the seams
function uvXY(g, w, h, ox = 0.5, oy = 0.5, axes = 'xy') { // planar 0..1 UVs from position
  const P = g.attributes.position, U = g.attributes.uv; for (let i = 0; i < P.count; i++) U.setXY(i, P.getX(i) / w + ox, (axes === 'xy' ? P.getY(i) : -P.getZ(i)) / h + oy); return g;
}

// Collects geometry by material and makes one mesh for each
class Build {
  constructor() { this.parts = new Map(); this.m = new THREE.Matrix4(); this.stack = []; this.ud = { colliders: [], lights: [], anchors: {} }; }
  add(mat, g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) {
    const S = Array.isArray(s) ? V(...s) : V(s, s, s);
    g.applyMatrix4(new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), S)); g.applyMatrix4(this.m);
    if (!this.parts.has(mat)) this.parts.set(mat, []); this.parts.get(mat).push(g); return this;
  }
  at(x, y, z, rx, ry, rz, s, f) {
    this.stack.push(this.m.clone());
    this.m.multiply(new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), V(s, s, s)));
    f(this); this.m = this.stack.pop(); return this;
  }
  pt(x, y, z) { return V(x, y, z).applyMatrix4(this.m).toArray(); }
  light(x, y, z, intensity = 1, range = 9, color = WARM) { this.ud.lights.push({ pos: this.pt(x, y, z), color, intensity, range }); }
  col(sx, sy, sz, x, y, z, rotY = 0) { this.ud.colliders.push({ type: 'box', size: [sx, sy, sz], pos: [x, y, z], rotY }); }
  group(name) {
    const G = new THREE.Group(); G.name = name;
    for (const [mat, l] of this.parts) { const me = new THREE.Mesh(l.length > 1 ? mergeGeometries(l) : l[0], mat); me.castShadow = me.receiveShadow = true; me.name = name + ':' + (mat.name || 'x'); G.add(me); }
    Object.assign(G.userData, this.ud); return G;
  }
}
function moving(parent, b, name, x = 0, y = 0, z = 0) { // a child that the game animates about its own origin
  const g = b.group(name); g.userData = { dynamic: true }; g.traverse(o => { o.userData.dynamic = true; }); g.position.set(x, y, z); parent.add(g); return g;
}

// ------------------------------------------------------------------ painting
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.lineCap = x.lineJoin = 'round'; return [c, x]; };
function tex(c, srgb = true) { const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = Q.tex === 'low' ? 4 : 8; const w = c.width, h = c.height;
  t.onUpdate = () => { t.onUpdate = null; t.image = { data: null, width: w, height: h }; c.width = c.height = 1; };   // on the graphics card now: let the canvas go (as mats.js does with its own)
  return t; }
/** Pixels of an atlas per pixel of its design: the low level paints the leaf and goods sheets at half size. */
const atlasK = () => Q.tex === 'low' ? 0.5 : 1;
function speckle(x, w, h, n, a, R) { for (let i = 0; i < n; i++) { x.fillStyle = `rgba(${R() < 0.5 ? '0,0,0' : '255,255,255'},${a * R()})`; const s = R.r(0.5, 0.012 * w + 1); x.fillRect(R() * w, R() * h, s, s); } }
function flower(x, cx, cy, r, petal, eye, n = 5) { x.fillStyle = petal; for (let i = 0; i < n; i++) { const a = i / n * TAU; x.beginPath(); x.ellipse(cx + cos(a) * r * 0.55, cy + sin(a) * r * 0.55, r * 0.5, r * 0.34, a, 0, TAU); x.fill(); } x.fillStyle = eye; x.beginPath(); x.arc(cx, cy, r * 0.24, 0, TAU); x.fill(); }
function leafShape(x, len, w) { x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(len * 0.25, -w, len * 0.7, -w * 0.8, len, 0); x.bezierCurveTo(len * 0.7, w * 0.8, len * 0.25, w, 0, 0); }
function leaf(x, px, py, a, len, w, dark, light, rib) {
  x.save(); x.translate(px, py); x.rotate(a); leafShape(x, len, w); const g = x.createLinearGradient(0, -w, 0, w); g.addColorStop(0, light); g.addColorStop(0.5, light); g.addColorStop(0.52, dark); g.addColorStop(1, dark); x.fillStyle = g; x.fill();
  if (rib) { x.strokeStyle = rib; x.lineWidth = w > 1 ? max(1.5, w * 0.09) : w * 0.1; x.beginPath(); x.moveTo(0, 0); x.lineTo(len * 0.92, 0); x.stroke(); } x.restore();
}

// Leaf atlas, 4 x 4 cells of 512 px, alpha-tested. One material for everything that grows, and shawl fringes.
const LEAF = { bright: 0, mid: 1, dense: 2, azahar: 3, bugan: 4, geraR: 5, palm: 6, fringe: 7, geraP: 8, dark: 9, geraL: 10, buganL: 11, fruta: 12, colgante: 13, aspidistra: 14, helecho: 15 };
function leafMaterial(wind) {
  const K = atlasK(), S = 512, W = 4 * S * K, H = 4 * S * K, [cv, x] = canvas(W, H), R = rng(11), base = []; x.scale(K, K);
  const cell = (i, bg, f) => { base[i] = bg; x.save(); x.beginPath(); x.rect((i % 4) * S, floor(i / 4) * S, S, S); x.clip(); x.translate((i % 4) * S + S / 2, floor(i / 4) * S + S / 2); f(); x.restore(); };
  const greens = [['#1e4d22', '#37722b', '#7ba04c'], ['#163c1e', '#265a26', '#527f3c'], ['#0d2616', '#143619', '#22492a']];
  const cluster = k => { // sprigs of alternate leaves, laid over each other, dark ones first
    for (let s = 0; s < 15; s++) { const a0 = s * 2.4 + R(), r0 = 26 + (14 - s) * 7.5, bend = R.r(-0.09, 0.09); let a = a0 + R.r(-0.7, 0.7), px = cos(a0) * r0 - cos(a) * 45, py = sin(a0) * r0 - sin(a) * 45; const kk = s < 6 ? min(2, k + 1) : R() < 0.25 ? max(0, k - 1) : k, c = greens[kk], m = 9;
      for (let i = 0; i < m; i++) { const l = R.r(70, 92) * (i > m - 3 ? 0.8 : 1), side = i === m - 1 ? 0 : i % 2 ? 1 : -1, room = 250 - hypot(px, py); if (room < 30) break; leaf(x, px, py, a + side * R.r(0.6, 1.0), min(l, room), l * 0.27, c[0], c[1], c[2]); px += cos(a) * 15; py += sin(a) * 15; a += bend; } } };
  cell(0, [44, 106, 51], () => cluster(0)); cell(1, [31, 82, 41], () => cluster(1)); cell(9, [18, 52, 32], () => cluster(2));
  cell(12, [50, 90, 40], () => { cluster(0); for (const [px, py] of [[-88, 40], [60, 92], [52, -84]]) { const g = x.createRadialGradient(px - 16, py - 20, 4, px, py, 52); g.addColorStop(0, '#ffc060'); g.addColorStop(0.45, '#f08a1c'); g.addColorStop(1, '#b04e0c'); x.fillStyle = g; x.beginPath(); x.arc(px, py, 50, 0, TAU); x.fill(); for (let i = 0; i < 3; i++) leaf(x, px + R.r(-14, 14), py - 48, R.r(-0.6, 3.6), 74, 20, '#1e4d22', '#37722b', '#7ba04c'); } });
  cell(2, [14, 40, 25], () => { x.fillStyle = '#081a10'; x.beginPath(); x.rect(-228, -228, 456, 456); x.clip(); x.fillRect(-S, -S, 2 * S, 2 * S); for (let i = 0; i < 260; i++) { const l = R.r(70, 110); leaf(x, R.r(-280, 256), R.r(-280, 256), R() * TAU, l, l * 0.27, R() < 0.5 ? '#0a2012' : '#0d2816', '#12321b', '#1c452580'); } });
  cell(3, [40, 95, 48], () => { cluster(0); for (let i = 0; i < 15; i++) { const a = R() * TAU, r = R.r(20, 165); flower(x, cos(a) * r, sin(a) * r, R.r(17, 23), '#f3f1e2', '#f2c94c'); } });
  const bracts = (cols, n, lv) => { for (let i = 0; i < n * lv; i++) { const a = R() * TAU, r = sqrt(R()) * 170; leaf(x, cos(a) * r, sin(a) * r, a + R.r(-1, 1), R.r(50, 75), 19, '#2a6130', '#4b8c3f'); }
    for (let i = 0; i < n; i++) { const a = R() * TAU, r = sqrt(R()) * 192, px = cos(a) * r, py = sin(a) * r, t = R() * TAU, c = R.pick(cols); for (let k = 0; k < 3; k++) leaf(x, px, py, t + k * TAU / 3, R.r(40, 50), 19, c[0], c[1], c[2]); x.fillStyle = '#fff3c9'; x.beginPath(); x.arc(px, py, 5, 0, TAU); x.fill(); } };
  const mag = [['#a8156a', '#d42a8c', '#f58ac4'], ['#8c0f62', '#b81f80', '#e570b4'], ['#c0227c', '#e64a9f', '#ffb0d8']];
  cell(4, [190, 34, 124], () => bracts(mag, 62, 0.35)); cell(11, [120, 60, 80], () => bracts(mag, 22, 2.4));
  const round_ = (n, spread) => { for (let i = 0; i < n; i++) { const a = R() * TAU, r = sqrt(R()) * spread, q = R.r(38, 58), px = cos(a) * r, py = sin(a) * r, k = R(); x.save(); x.translate(px, py); x.rotate(a + PI / 2); x.fillStyle = k < 0.35 ? '#2c6630' : k < 0.75 ? '#3f8038' : '#57984a'; x.beginPath(); for (let j = 0; j <= 28; j++) { const t = j / 28 * TAU, rr = q * (1 + 0.07 * cos(t * 7)); x.lineTo(sin(t) * rr, cos(t) * rr * 0.92); } x.fill(); x.strokeStyle = 'rgba(20,50,20,.45)'; x.lineWidth = q * 0.14; x.beginPath(); x.arc(0, 0, q * 0.58, 0, TAU); x.stroke(); x.strokeStyle = 'rgba(170,210,130,.6)'; x.lineWidth = 2.5; for (let j = 0; j < 5; j++) { const t = (j - 2) * 0.62; x.beginPath(); x.moveTo(0, q * 0.5); x.lineTo(sin(t) * q * 0.85, q * 0.5 - cos(t) * q * 1.2); x.stroke(); } x.restore(); } };
  const heads = (cols, n) => { for (let i = 0; i < n; i++) { const a = i / n * TAU + R() * 0.6, r = R.r(40, 165), px = cos(a) * r, py = sin(a) * r; for (let j = 0; j < 17; j++) { const t = R() * TAU, q = sqrt(R()) * 42; flower(x, px + cos(t) * q, py + sin(t) * q, R.r(15, 20), R.pick(cols), '#fff0c0'); } } };
  cell(5, [160, 60, 50], () => { round_(26, 175); heads(['#d3202c', '#e8323a', '#b41424', '#f0504c'], 7); });
  cell(8, [190, 90, 110], () => { round_(26, 175); heads(['#ee6fa0', '#f79cc0', '#de4f88', '#ffc4da'], 7); });
  cell(10, [50, 110, 52], () => round_(44, 190));
  cell(6, [70, 110, 50], () => { for (let i = 0; i < 25; i++) { const t = i / 24, y = 246 - t * 420, l = 250 * sin(PI * min(1, 0.16 + t * 0.62)) ** 0.8 * (1 - t * 0.25); for (const s of [-1, 1]) leaf(x, 0, y, s > 0 ? -0.55 - t * 0.5 : PI + 0.55 + t * 0.5, l, 6.2, s > 0 ? '#3f6b30' : '#4d7d38', s > 0 ? '#5b8b42' : '#6b9b4c'); } x.strokeStyle = '#a89a55'; x.lineWidth = 11; x.beginPath(); x.moveTo(0, 256); x.lineTo(0, -120); x.stroke(); });
  cell(7, [230, 220, 195], () => { for (let half = 0; half < 2; half++) { const y0 = half * 256 - 256; for (let i = 0; i < 43; i++) { const px = i * 12 - 254; x.strokeStyle = half ? (i % 2 ? '#1b1a20' : '#2a2830') : (i % 2 ? '#efe4c8' : '#d8c9a4'); x.lineWidth = 6.5; x.beginPath(); const nx = px + (i % 2 ? 6 : -6); x.moveTo(px, y0); x.lineTo(nx, y0 + 46); x.lineTo(nx + R.r(-5, 5), y0 + R.r(205, 240)); x.stroke(); } } });
  const src = x.getImageData(0, 0, W, H).data, out = new Uint8Array(W * H * 4); // flip, and give clear pixels a leaf colour so mip levels keep no dark fringe
  for (let y = 0; y < H; y++) for (let i = 0; i < W; i++) { const s = (y * W + i) * 4, d = ((H - 1 - y) * W + i) * 4, a = src[s + 3], c = a < 40 ? base[floor(y / (S * K)) * 4 + floor(i / (S * K))] : null; out[d] = c ? c[0] : src[s]; out[d + 1] = c ? c[1] : src[s + 1]; out[d + 2] = c ? c[2] : src[s + 2]; out[d + 3] = a; }
  const t = new THREE.DataTexture(out, W, H, THREE.RGBAFormat); t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 4; t.needsUpdate = true; cv.width = cv.height = 1;
  t.onUpdate = () => { t.onUpdate = null; t.image = { data: null, width: W, height: H }; };   // 16 MB that only the graphics card needs
  const m = new THREE.MeshStandardMaterial({ map: t, alphaTest: 0.36, side: THREE.DoubleSide, roughness: 0.8, envMapIntensity: 0.6, name: 'hojas' });
  m.onBeforeCompile = s => { // both faces keep the crown's round normals; a breath of wind
    s.uniforms.uWind = wind;
    s.vertexShader = 'uniform float uWind;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n{ vec3 q = position; transformed += 0.022 * vec3(sin(uWind * 1.3 + q.x * 1.7 + q.y * 2.3), 0.5 * sin(uWind * 1.9 + q.z * 2.1 + q.x), cos(uWind * 1.1 + q.z * 1.9 + q.y * 1.4)); }');
    s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0'));
  };
  return m;
}
const leafCell = (g, i) => { const U = g.attributes.uv, c = i % 4, r = floor(i / 4), e = 0.012; for (let k = 0; k < U.count; k++) U.setXY(k, (c + e + U.getX(k) * (1 - 2 * e)) / 4, 1 - (r + 1 - e - U.getY(k) * (1 - 2 * e)) / 4); return g; };

// Motifs drawn inside a unit square (0..1) scaled by the caller: the story's twelve lost tiles, also used on stall tiles
const BLUE = '#1f4fa3', NAVY = '#173a7d', YEL = '#e0a326', GRN = '#1f7a5a', ORA = '#e07a1c', INK = '#13264f';
function motif(x, n, s = 1) {
  x.save(); x.scale(s, s); x.lineWidth = 0.022; x.strokeStyle = NAVY; x.fillStyle = BLUE; const L = (...p) => { x.beginPath(); p.forEach((q, i) => i ? x.lineTo(...q) : x.moveTo(...q)); }, C = (a, b, r) => { x.beginPath(); x.arc(a, b, r, 0, TAU); };
  const lf = (a, b, t, l) => leaf(x, a, b, t, l, l * 0.3, GRN, '#2f9a70', '#bfe0c8');
  switch (n % 12) {
    case 0: x.strokeStyle = '#5a3d1e'; L([0.5, 0.2], [0.5, 0.42]); x.stroke(); for (const a of [-0.5, 0.35, 2.7, 3.6]) lf(0.5, 0.33, a, 0.28); C(0.5, 0.58, 0.18); x.fillStyle = ORA; x.fill(); x.strokeStyle = '#9a4a10'; x.stroke(); C(0.44, 0.52, 0.045); x.fillStyle = '#ffc874'; x.fill(); break;
    case 1: for (let k = -3; k <= 3; k++) { x.strokeStyle = k % 2 ? BLUE : '#3f74c8'; x.lineWidth = 0.02; x.beginPath(); for (let i = 0; i <= 60; i++) { const t = i / 60 * TAU, r = 1 + k * 0.11; x.lineTo(0.5 + sin(2 * t) * 0.17 * r, 0.5 - cos(t) * 0.255 * (1 + k * 0.045)); } x.stroke(); } x.strokeStyle = '#b8332a'; x.lineWidth = 0.028; L([0.37, 0.47], [0.63, 0.53]); x.stroke(); L([0.37, 0.53], [0.63, 0.47]); x.stroke(); break;
    case 2: x.save(); x.translate(0.5, 0.5); x.rotate(PI / 4); x.strokeStyle = BLUE; x.lineWidth = 0.05; for (const [a, b] of [[-0.24, -0.06], [-0.24, 0.06], [-0.32, 0]]) { x.beginPath(); x.arc(a, b, 0.055, 0, TAU); x.stroke(); } L([-0.17, 0], [0.32, 0]); x.stroke(); x.fillStyle = BLUE; x.fillRect(0.16, 0, 0.045, 0.13); x.fillRect(0.235, 0, 0.03, 0.09); x.fillRect(0.29, 0, 0.045, 0.13); x.restore(); break;
    case 3: x.fillStyle = YEL; x.fillRect(0.4, 0.42, 0.2, 0.42); x.strokeRect(0.4, 0.42, 0.2, 0.42); x.fillRect(0.425, 0.28, 0.15, 0.14); x.strokeRect(0.425, 0.28, 0.15, 0.14); x.fillRect(0.45, 0.2, 0.1, 0.08); x.strokeRect(0.45, 0.2, 0.1, 0.08); L([0.45, 0.2], [0.5, 0.12], [0.55, 0.2]); x.fill(); x.stroke(); L([0.5, 0.12], [0.5, 0.06]); x.stroke(); x.fillStyle = NAVY; for (const y of [0.49, 0.61, 0.73]) { x.fillRect(0.46, y, 0.03, 0.06); x.fillRect(0.51, y, 0.03, 0.06); } C(0.5, 0.36, 0.035); x.fill(); break;
    case 4: x.strokeStyle = GRN; x.lineWidth = 0.1; x.beginPath(); x.moveTo(0.3, 0.36); x.bezierCurveTo(0.5, 0.3, 0.66, 0.42, 0.58, 0.58); x.stroke(); x.lineWidth = 0.05; x.beginPath(); x.moveTo(0.59, 0.55); x.bezierCurveTo(0.52, 0.8, 0.28, 0.8, 0.26, 0.66); x.stroke(); x.lineWidth = 0.035; for (const q of [[0.4, 0.36, 0.36, 0.52], [0.46, 0.34, 0.54, 0.22], [0.6, 0.48, 0.74, 0.44], [0.57, 0.6, 0.7, 0.68]]) { L([q[0], q[1]], [q[2], q[3]]); x.stroke(); } x.fillStyle = GRN; x.beginPath(); x.ellipse(0.24, 0.37, 0.13, 0.05, -0.05, 0, TAU); x.fill(); C(0.3, 0.335, 0.022); x.fillStyle = YEL; x.fill(); break;
    case 5: x.fillStyle = '#8a5a2c'; L([0.2, 0.6], [0.8, 0.56], [0.7, 0.74], [0.3, 0.74]); x.closePath(); x.fill(); x.stroke(); L([0.5, 0.6], [0.5, 0.16]); x.stroke(); x.fillStyle = '#fbf6e8'; x.beginPath(); x.moveTo(0.34, 0.24); x.quadraticCurveTo(0.76, 0.34, 0.66, 0.54); x.lineTo(0.34, 0.54); x.quadraticCurveTo(0.46, 0.4, 0.34, 0.24); x.fill(); x.stroke(); x.fillStyle = '#b8332a'; x.fillRect(0.485, 0.3, 0.035, 0.17); x.fillRect(0.43, 0.365, 0.15, 0.035); x.strokeStyle = BLUE; for (const y of [0.79, 0.85]) { x.beginPath(); for (let i = 0; i <= 24; i++) x.lineTo(0.16 + i * 0.0283, y + sin(i * 1.1) * 0.015); x.stroke(); } break;
    case 6: x.fillStyle = YEL; x.beginPath(); x.moveTo(0.28, 0.7); x.bezierCurveTo(0.4, 0.6, 0.34, 0.26, 0.5, 0.26); x.bezierCurveTo(0.66, 0.26, 0.6, 0.6, 0.72, 0.7); x.closePath(); x.fill(); x.stroke(); C(0.5, 0.75, 0.045); x.fillStyle = BLUE; x.fill(); x.fillRect(0.34, 0.19, 0.32, 0.06); L([0.33, 0.62], [0.67, 0.62]); x.stroke(); break;
    case 7: x.fillStyle = YEL; x.beginPath(); x.moveTo(0.2, 0.52); x.quadraticCurveTo(0.45, 0.78, 0.74, 0.6); x.lineTo(0.74, 0.5); x.closePath(); x.fill(); x.stroke(); x.beginPath(); x.arc(0.78, 0.55, 0.07, 0, TAU); x.stroke(); L([0.47, 0.68], [0.47, 0.8]); x.stroke(); L([0.34, 0.81], [0.6, 0.81]); x.stroke(); x.fillStyle = ORA; x.beginPath(); x.moveTo(0.2, 0.5); x.bezierCurveTo(0.08, 0.38, 0.2, 0.32, 0.21, 0.18); x.bezierCurveTo(0.3, 0.32, 0.32, 0.42, 0.2, 0.5); x.fill(); break;
    case 8: x.strokeStyle = BLUE; x.lineWidth = 0.075; x.beginPath(); for (let i = 0; i <= 60; i++) { const t = i / 60; x.lineTo(0.5 + sin(t * TAU * 1.5) * 0.23, 0.82 - t * 0.56); } x.stroke(); x.strokeStyle = '#8fd0c0'; x.lineWidth = 0.02; x.setLineDash([0.02, 0.045]); x.stroke(); x.setLineDash([]); x.fillStyle = BLUE; x.beginPath(); x.ellipse(0.5, 0.24, 0.085, 0.06, 0, 0, TAU); x.fill(); C(0.48, 0.225, 0.017); x.fillStyle = YEL; x.fill(); x.strokeStyle = '#b8332a'; x.lineWidth = 0.014; L([0.58, 0.24], [0.68, 0.22]); x.stroke(); break;
    case 9: x.fillStyle = '#fbf3da'; x.beginPath(); x.arc(0.5, 0.42, 0.21, PI * 0.86, PI * 0.14); x.lineTo(0.62, 0.72); x.lineTo(0.38, 0.72); x.closePath(); x.fill(); x.stroke(); x.fillStyle = NAVY; for (const q of [0.42, 0.58]) { C(q, 0.44, 0.055); x.fill(); } L([0.5, 0.5], [0.475, 0.565], [0.525, 0.565]); x.fill(); x.lineWidth = 0.014; for (let i = 0; i < 5; i++) { L([0.42 + i * 0.04, 0.62], [0.42 + i * 0.04, 0.71]); x.stroke(); } break;
    case 10: for (let i = 0; i < 9; i++) { const a = PI + 0.18 + i * (PI - 0.36) / 9, b = a + (PI - 0.36) / 9; x.fillStyle = i % 2 ? '#b8332a' : '#fbf3da'; x.beginPath(); x.moveTo(0.5, 0.74); x.arc(0.5, 0.74, 0.42, a, b); x.closePath(); x.fill(); x.lineWidth = 0.01; x.stroke(); } x.fillStyle = YEL; x.beginPath(); x.moveTo(0.5, 0.76); x.arc(0.5, 0.74, 0.17, PI + 0.18, -0.18); x.closePath(); x.fill(); x.stroke(); break;
    default: x.strokeStyle = GRN; x.lineWidth = 0.028; L([0.5, 0.46], [0.48, 0.86]); x.stroke(); lf(0.49, 0.72, -0.6, 0.2); lf(0.49, 0.76, 3.7, 0.2); for (let r = 3; r > 0; r--) for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + r; x.fillStyle = ['#e0483c', '#c42f2a', '#a01f22'][r - 1]; C(0.5 + cos(a) * r * 0.055, 0.35 + sin(a) * r * 0.048, 0.062); x.fill(); } x.fillStyle = GRN; L([0.44, 0.47], [0.56, 0.47], [0.52, 0.57], [0.48, 0.57]); x.fill();
  }
  x.restore();
}
function tileFrame(x, s, k = 0) { // glazed ground and corner ornament of a painted tile
  x.fillStyle = '#f3efe2'; x.fillRect(0, 0, s, s); const a = [BLUE, GRN, NAVY][k % 3];
  x.strokeStyle = a; x.lineWidth = s * 0.02; x.strokeRect(s * 0.035, s * 0.035, s * 0.93, s * 0.93); x.strokeStyle = YEL; x.lineWidth = s * 0.012; x.strokeRect(s * 0.062, s * 0.062, s * 0.876, s * 0.876);
  for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { x.save(); x.translate(i * s, j * s); x.scale(i ? -1 : 1, j ? -1 : 1); x.fillStyle = a; x.beginPath(); x.moveTo(s * 0.035, s * 0.035); x.lineTo(s * 0.23, s * 0.035); x.quadraticCurveTo(s * 0.17, s * 0.17, s * 0.035, s * 0.23); x.fill(); x.fillStyle = YEL; x.beginPath(); x.arc(s * 0.085, s * 0.085, s * 0.027, 0, TAU); x.fill(); x.restore(); }
}

// Goods atlas, 8 x 8 cells of 256 px: plates, tiles, photographs, cloth, signs. One material for all that is painted.
const G_ = { plate: 0, tile: 8, photo: 16, cloth: 24, dots: 32, stripe: 34, suitcase: 40, clock: 41, tag: 42, books: 43, dial: 44, matric: 45, tints: 46, linen: 47, sign: 48 };
const TINT = { cream: 0, aqua: 1, black: 2, lemon: 3, red: 4, navy: 5, pink: 6, brown: 7, mustard: 8, olive: 9, sky: 10, white: 11, grey: 12, tan: 13, plum: 14, green: 15 };
const TINTS = ['#e6d8b4', '#6fae9e', '#18171b', '#e8b81e', '#8c2018', '#22376e', '#d9799b', '#5b3520', '#c98d26', '#6f7440', '#7ba6c9', '#f3efe6', '#7d8086', '#a9713f', '#56304f', '#2f6b4c'];
const SIGNS = [['LLAVES', 'de lo perdido y lo cerrado', '#8c2f22', '#f3dfae'], ['TRIANA', 'loza y cacharro', '#f3efe2', '#1f4fa3'], ['COSAS PERDIDAS', 'pregunte por la suya', '#2b4260', '#fbe7b8'], ['MANTONES', 'telas · flecos', '#56304f', '#f4c9d8'], ['NARANJAS', 'agrias y dulces', '#1f5a3a', '#f6a53a'], ['ANTIGÜEDADES', 'lo que ya no suena', '#4d2f1c', '#ffd87c'], ['AFILADOR', 'cuchillos · tijeras', '#1c1c20', '#e2ded2']];
function goodsMaterial() {
  const K = atlasK() * nitidez(), S = 256, [c, x] = canvas(2048 * K, 2048 * K), R = rng(5); x.scale(K, K);
  const cell = (i, bg, f, w = 1) => { x.save(); x.beginPath(); x.rect((i % 8) * S, floor(i / 8) * S, S * w, S); x.clip(); x.translate((i % 8) * S, floor(i / 8) * S); x.fillStyle = bg; x.fillRect(0, 0, S * w, S); f(); x.restore(); };
  for (let i = 0; i < 8; i++) cell(i, '#f1ecdc', () => { // plates of Triana
    const a = [BLUE, GRN, BLUE, '#b5662a', NAVY, GRN, BLUE, '#8c2f22'][i], b = [YEL, ORA, '#5f8fd6', GRN, YEL, BLUE, ORA, YEL][i]; x.translate(128, 128);
    const ringed = (r, w, col) => { x.strokeStyle = col; x.lineWidth = w; x.beginPath(); x.arc(0, 0, r, 0, TAU); x.stroke(); };
    ringed(121, 8, a); ringed(110, 3, b); ringed(76, 3, a); for (let k = 0; k < 16; k++) { x.save(); x.rotate(k / 16 * TAU); if (i % 3 === 0) { leaf(x, 80, 0, 0, 27, 8, a, a); x.fillStyle = b; x.beginPath(); x.arc(94, 17, 5, 0, TAU); x.fill(); } else if (i % 3 === 1) { x.fillStyle = k % 2 ? a : b; x.beginPath(); x.moveTo(80, -11); x.lineTo(106, 0); x.lineTo(80, 11); x.fill(); } else { x.strokeStyle = a; x.lineWidth = 4; x.beginPath(); x.arc(92, 0, 11, 0, PI * 1.4); x.stroke(); } x.restore(); }
    if (i % 2) { flower(x, 0, 0, 52, a, b, 8); flower(x, 0, 0, 27, b, '#f1ecdc', 6); } else { x.translate(-72, -72); motif(x, [4, 0, 5, 0, 11, 0, 8, 0][i], 144); } });
  for (let i = 0; i < 8; i++) cell(G_.tile + i, '#f3efe2', () => { if (i < 5) { tileFrame(x, S, i); motif(x, [0, 11, 3, 5, 10][i], S); } else { x.translate(128, 128); const a = [BLUE, GRN, NAVY][i - 5]; for (let k = 0; k < 8; k++) { x.save(); x.rotate(k * PI / 4); x.fillStyle = k % 2 ? a : YEL; x.beginPath(); x.moveTo(0, 0); x.lineTo(34, 84); x.lineTo(0, 124); x.lineTo(-34, 84); x.fill(); x.restore(); } flower(x, 0, 0, 40, '#f3efe2', a, 8); } });
  for (let i = 0; i < 8; i++) cell(G_.photo + i, ['#5b3a1e', '#c79a3a', '#2a1a12', '#8a6a3a'][i % 4], () => { // framed photographs of people nobody remembers
    x.strokeStyle = 'rgba(255,230,170,.45)'; x.lineWidth = 4; x.strokeRect(12, 12, 232, 232); x.fillStyle = '#e6d9ba'; x.fillRect(28, 28, 200, 200); const g = x.createRadialGradient(128, 118, 20, 128, 128, 120); g.addColorStop(0, '#cdb48a'); g.addColorStop(1, '#7c6040'); x.fillStyle = g; if (i % 3 === 1) { x.beginPath(); x.ellipse(128, 128, 76, 92, 0, 0, TAU); x.fill(); x.clip(); } else x.fillRect(44, 40, 168, 176);
    const n = i % 4 === 3 ? 3 : i % 4 === 2 ? 2 : 1; for (let k = 0; k < n; k++) { const px = 128 + (k - (n - 1) / 2) * 52, s = (n > 1 ? 0.62 : 1) * (k === 1 && n === 3 ? 0.75 : 1), y = 216; x.fillStyle = k % 2 ? '#efe2c4' : '#3a2a1c'; x.beginPath(); x.moveTo(px - 54 * s, y); x.quadraticCurveTo(px - 46 * s, y - 72 * s, px, y - 76 * s); x.quadraticCurveTo(px + 46 * s, y - 72 * s, px + 54 * s, y); x.fill(); x.fillStyle = '#e2cba0'; x.beginPath(); x.ellipse(px, y - 104 * s, 23 * s, 29 * s, 0, 0, TAU); x.fill(); x.fillStyle = '#33241a'; x.beginPath(); x.ellipse(px, y - 121 * s, 26 * s, 19 * s, 0, PI, 0); x.fill(); if (i % 2) x.fillRect(px - 38 * s, y - 124 * s, 76 * s, 7 * s); } });
  const shawl = (bg, fl) => () => { for (let k = 0; k < 15; k++) { const px = R.r(20, 236), py = R.r(20, 236), r = R.r(16, 30); for (let j = 0; j < 3; j++) leaf(x, px, py, R() * TAU, r * 1.8, 6, GRN, '#4a9a6a'); flower(x, px, py, r, R.pick(fl), '#f4d060', 7); flower(x, px, py, r * 0.55, R.pick(fl), '#7a1a1a', 6); } };
  [['#17161b', ['#e0483c', '#f39ab8', '#f3e6c4']], ['#efe4c8', ['#c42f2a', '#d9799b', '#c98d26']], ['#9c2320', ['#f3e6c4', '#f2b04a', '#f39ab8']], ['#1f4f78', ['#f3e6c4', '#f39ab8', '#f2c832']], ['#c98d26', ['#b3281f', '#f3e6c4', '#56304f']], ['#56304f', ['#f39ab8', '#f2c832', '#f3e6c4']], ['#2f6b4c', ['#f3e6c4', '#e0483c', '#f2c832']], ['#d9799b', ['#fff', '#9c2320', '#f2c832']]].forEach(([bg, f], i) => cell(G_.cloth + i, bg, shawl(bg, f)));
  const dots = (i, bg, fg) => cell(i, bg, () => { x.fillStyle = fg; for (let a = 0; a < 9; a++) for (let b = 0; b < 9; b++) { x.beginPath(); x.arc(a * 32 + (b % 2) * 16, b * 32, 8.5, 0, TAU); x.fill(); } });
  dots(32, '#9c2018', '#f7efe0'); dots(33, '#f3ead6', '#1c1b20');
  [['#efe3c4', '#1f4fa3'], ['#d8a23c', '#8c2f22'], ['#e9dfc8', '#2f6b4c'], ['#dfe6ee', '#7ba6c9'], ['#7a2b3a', '#d8b06a'], ['#22376e', '#d9d2c0']].forEach(([a, b], i) => cell(34 + i, a, () => { x.fillStyle = b; for (let k = 0; k < 8; k++) { x.fillRect(k * 32 + 4, 0, 13, S); x.fillRect(k * 32 + 23, 0, 3, S); } if (i > 2) { x.globalAlpha = 0.5; for (let k = 0; k < 8; k++) x.fillRect(0, k * 32 + 6, S, 10); } }));
  cell(G_.suitcase, '#8a5630', () => { speckle(x, S, S, 500, 0.12, R); x.strokeStyle = '#4e2e18'; x.lineWidth = 9; x.strokeRect(5, 5, 246, 246); for (const px of [58, 176]) { x.fillStyle = '#4e2e18'; x.fillRect(px, 0, 22, S); x.fillStyle = '#d4a73a'; x.fillRect(px - 4, 78, 30, 24); x.fillStyle = '#4e2e18'; x.fillRect(px + 3, 84, 16, 12); } x.save(); x.translate(128, 160); x.rotate(-0.12); x.fillStyle = '#e8dcbc'; x.fillRect(-36, -20, 68, 40); x.fillStyle = '#7a2b22'; escribe(x, 'CÁDIZ', -2, 8, 15, { col: '#7a2b22', max: 58 }); x.restore(); });
  cell(G_.clock, '#c79a3a', () => { x.translate(128, 128); x.fillStyle = '#f6efdb'; x.beginPath(); x.arc(0, 0, 112, 0, TAU); x.fill(); x.strokeStyle = '#6a4a18'; x.lineWidth = 6; x.stroke(); ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'].forEach((t, k) => { x.save(); x.rotate(k * PI / 6); x.translate(0, -86); escribe(x, t, 0, 12, 24, { col: '#1c1712', max: 42, pelos: 0 }); x.restore(); }); x.strokeStyle = '#1c1712'; for (const [a, l, w] of [[-0.95, 44, 9], [0.8, 70, 6]]) { x.lineWidth = w; x.beginPath(); x.moveTo(0, 0); x.lineTo(sin(a) * l, -cos(a) * l); x.stroke(); } });
  cell(G_.tag, '#e9dcb8', () => { x.strokeStyle = '#9a8350'; x.lineWidth = 8; x.strokeRect(4, 4, 248, 248); x.fillStyle = '#5a4322'; x.beginPath(); x.arc(128, 34, 13, 0, TAU); x.fill(); escribe(x, '¿de', 122, 122, 52, { mano: 'pluma', col: '#22315e', giro: -0.05 }); escribe(x, 'quién?', 130, 196, 52, { mano: 'pluma', col: '#22315e', giro: -0.03, max: 210 }); });
  cell(G_.books, '#3b2618', () => { let px = 0; while (px < S) { const w = R.r(18, 36); x.fillStyle = R.pick(['#7a2b22', '#22376e', '#2f5a42', '#8a5a2c', '#4a2a44', '#b08a4a']); x.fillRect(px, R.r(0, 16), w - 2, S); x.fillStyle = '#d4a73a'; for (const y of [48, 56, 196]) x.fillRect(px + 2, y, w - 6, 3); x.fillRect(px + w * 0.3, 90, w * 0.35, 60); px += w; } });
  cell(G_.dial, '#d8d8d4', () => { x.fillStyle = '#16161a'; for (let k = 0; k < 10; k++) { escribe(x, k, 128, (k + 0.5) * 25.6 + 9.5, 19, { mano: 'palo', col: '#16161a', pelos: 0 }); x.fillRect(96, k * 25.6 - 1, 64, 1.5); } });
  cell(G_.matric, '#f4f2ea', () => { x.strokeStyle = '#16161a'; x.lineWidth = 8; x.strokeRect(6, 6, 244, 244); x.fillStyle = '#1f4fa3'; x.fillRect(10, 10, 40, 236); for (const [t, y] of [['1503', 116], ['ESP', 208]]) escribe(x, t, 150, y, 66, { mano: 'palo', col: '#16161a', max: 176, sombra: { x: 2, y: 3, col: 'rgba(0,0,0,.25)', suelta: 1 }, gasto: 'chapa', k: 0.5, pelos: 0 }); });
  cell(G_.tints, '#888', () => TINTS.forEach((t, i) => { x.fillStyle = t; x.fillRect((i % 4) * 64, floor(i / 4) * 64, 64, 64); }));
  cell(G_.linen, '#f0e8d6', () => { for (let k = 0; k < 60; k++) { x.strokeStyle = `rgba(120,100,70,${R() * 0.12})`; x.lineWidth = R.r(1, 5); const px = R() * S; x.beginPath(); x.moveTo(px, 0); x.lineTo(px + R.r(-20, 20), S); x.stroke(); } x.strokeStyle = 'rgba(140,120,80,.35)'; x.lineWidth = 2; for (const k of [85, 170]) { x.beginPath(); x.moveTo(k, 0); x.lineTo(k, S); x.stroke(); } });
  const sign = (i, bg, fg, f) => cell(G_.sign + i * 2, bg, () => { speckle(x, 512, 256, 500, 0.1, R); f(fg); gasta(x, 'madera', i > 5 ? 0.14 : 0.3, 300 * K, R, 'source-atop', '#7a6248'); }, 2);
  SIGNS.forEach(([a, b, bg, fg], i) => sign(i, bg, fg, () => {   // each stall had its board painted by somebody else
    const [E, e, m1, h1, y1, m2, h2, o, giro] = [['muesca', '#d4a24a', 'bodega', 82, 142, 'brocha', 31, { sombra: { x: 7, y: 8, col: '#3f0f09' } }], ['curva', fg, 'ligada', 92, 146, 'romana', 26, { rubrica: 0 }, -0.05], ['recta', '#b98a3c', 'romana', 72, 134, 'ligada', 38, { sombra: { x: 4, y: 5, col: '#0d1620' } }], [null, fg, 'ligada', 104, 150, 'brocha', 31, { sombra: { x: 5, y: 5, col: '#2a1226' } }, -0.06], ['recta', '#f3dca0', 'brocha', 88, 140, 'ligada', 40, { sombra: { x: 6, y: 7, col: '#0c2a1a' } }], ['muesca', '#a97b34', 'romana', 60, 132, 'ligada', 40, { oro: 1, sombra: { x: 6, y: 7, col: '#140b06' } }], [null, fg, 'bodega', 80, 138, 'palo', 27, { gasto: 'chapa', k: 0.7 }]][i];
    if (E) { marco(x, 17, 17, 478, 222, 6, e, { esquina: E, semilla: i }); marco(x, 29, 29, 454, 198, 1.8, e, { esquina: E, semilla: i + 9 }); } else { x.fillStyle = e; x.fillRect(0, 16, 512, 5); x.fillRect(0, 235, 512, 5); }
    const t = m1 === 'ligada' ? a[0] + a.slice(1).toLowerCase() : a; escribe(x, t, 256, y1, h1, { mano: m1, col: fg, max: 420, gasto: 'madera', k: 0.6, giro, ...o }); escribe(x, m2 === 'romana' ? b.toUpperCase() : b, 256, 205, h2, { mano: m2, col: i === 0 ? '#e9b64a' : i === 3 ? '#f2d58c' : fg, max: 400, gasto: 'madera', k: 0.4 });
  }));
  sign(7, '#14161c', '#ffc53a', () => { marca(x, 256, 104, 370, { col: '#f6ecd0', llave: '#f2b92c', sombra: '#8c1c14' }); escribe(x, 'Cerrajera', 190, 222, 46, { mano: 'ligada', col: '#f2b92c', giro: -0.04 }); escribe(x, '24 H', 392, 222, 50, { mano: 'bodega', col: '#fff', max: 120 }); });
  const t = tex(c); return new THREE.MeshStandardMaterial({ map: t, roughness: 0.62, side: THREE.DoubleSide, name: 'generos' });
}
const inCell = (g, i, w = 1) => { const U = g.attributes.uv, c = i % 8, r = floor(i / 8), e = 0.012; for (let k = 0; k < U.count; k++) U.setXY(k, (c + e + min(1, max(0, U.getX(k))) * (w - 2 * e)) / 8, 1 - (r + 1 - e - min(1, max(0, U.getY(k))) * (1 - 2 * e)) / 8); return g; };
const tint = (g, t) => { const i = TINT[t] ?? t, U = g.attributes.uv, u = (6 + (i % 4 + 0.5) / 4) / 8, v = 1 - (5 + (floor(i / 4) + 0.5) / 4) / 8; for (let k = 0; k < U.count; k++) U.setXY(k, u, v); return g; };

// Thrown terracotta for pots: rings left by the fingers, a few pale salts. UVs in metres, 0.25 m a repeat.
function clayMaterial(ground = '#b8603c', dark = '120,48,26', pale = '240,170,120', name = 'arcilla') {
  const S = 256, [c, x] = canvas(S, S), [bc, y] = canvas(S, S), R = rng(41); x.fillStyle = ground; x.fillRect(0, 0, S, S); y.fillStyle = '#888'; y.fillRect(0, 0, S, S);
  for (let i = 0; i < 70; i++) { const h = R.r(1, 7), py = R() * S, k = R() < 0.5; x.fillStyle = k ? `rgba(${dark},${R() * 0.22})` : `rgba(${pale},${R() * 0.2})`; x.fillRect(0, py, S, h); y.fillStyle = k ? `rgba(0,0,0,${R() * 0.3})` : `rgba(255,255,255,${R() * 0.3})`; y.fillRect(0, py, S, h); }
  for (let i = 0; i < 26; i++) { const px = R() * S, py = R() * S, r = R.r(8, 34), g = x.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, `rgba(${R() < 0.5 ? pale : dark},.16)`); g.addColorStop(1, `rgba(${dark},0)`); x.fillStyle = g; x.fillRect(px - r, py - r, 2 * r, 2 * r); }
  speckle(x, S, S, 700, 0.12, R); const t = [tex(c), tex(bc, false)]; for (const q of t) { q.wrapS = q.wrapT = THREE.RepeatWrapping; q.repeat.set(4, 4); }
  return new THREE.MeshStandardMaterial({ map: t[0], bumpMap: t[1], bumpScale: 1, roughness: 0.8, name });
}
// Key atlas: eight old keys side by side, bow up, alpha-tested, for the curtains of the key stall
function bowR(k, a) { // outline of a key's bow in polar form, about 1
  return [1, 1 / max(abs(cos(a)), abs(sin(a))) * 0.82, 0.78 + 0.28 * abs(sin(1.5 * (a + PI / 2))), 0.8 + 0.24 * abs(cos(2 * a)), 1 / (abs(cos(a)) + abs(sin(a))) * 1.15, 0.86 + 0.2 * -sin(a) * -1 * 0.6 + 0.12 * cos(2 * a), 0.92 + 0.13 * cos(6 * a), 1.05 - 0.22 * abs(sin(a))][k % 8];
}
function keyMaterial() {
  const [c, x] = canvas(1024, 512), R = rng(3), cols = [['#4a4a52', '#c9c9d2'], ['#8a6428', '#f0cd84'], ['#5a5550', '#cfc6ba'], ['#6d4524', '#dba066'], ['#8f9098', '#ffffff'], ['#3a3a40', '#a4a4b0'], ['#9a7a30', '#ffe39a'], ['#5e4a38', '#c8a37e']];
  for (let i = 0; i < 8; i++) for (let pass = 0; pass < 3; pass++) {
    x.save(); x.translate(i * 128 + 64, 0); x.lineWidth = [19, 13, 4][pass]; x.strokeStyle = x.fillStyle = ['#15120f', cols[i][0], cols[i][1]][pass]; const o = pass === 2 ? -3 : 0; x.translate(o, o);
    x.beginPath(); for (let k = 0; k <= 48; k++) { const a = k / 48 * TAU, r = 41 * bowR(i, a); x.lineTo(cos(a) * r, 64 - sin(a) * r); } x.stroke();
    x.beginPath(); x.moveTo(0, 108); x.lineTo(0, 470); x.stroke(); if (pass < 2) { x.fillRect(-15 - 3 * (1 - pass), 118, 30 + 6 * (1 - pass), 11); x.fillRect(-13 - 3 * (1 - pass), 142, 26 + 6 * (1 - pass), 7); }
    const g = 3 * (1 - pass); if (pass < 2) for (let k = 0; k < 4; k++) { const l = [[48, 30, 48, 20], [40, 48, 20, 48], [50, 50, 24, 50], [30, 48, 48, 30], [48, 14, 48, 48], [36, 44, 28, 52], [50, 22, 36, 50], [44, 48, 48, 16]][i][k]; x.fillRect(0, 384 + k * 19 - g, l + g, 14 + 2 * g); } x.restore();
  }
  const t = tex(c); return new THREE.MeshStandardMaterial({ map: t, alphaTest: 0.4, side: THREE.DoubleSide, metalness: 0.55, roughness: 0.42, name: 'llavesPlanas' });
}
function keyCard(k, L) { const w = L / 4, g = sheet(1, 1, (u, v) => [(u - 0.5) * w, (v - 0.87) * L, 0]), U = g.attributes.uv; for (let i = 0; i < 4; i++) U.setX(i, (k % 8 + 0.02 + U.getX(i) * 0.96) / 8); return g; }
// A solid old key: hangs from the origin along -Y. L long
function keyGeo(k, L, { bow = 8, sides = 3 } = {}) {
  const r = L * 0.15, t = L * 0.026, l = [], P = []; for (let i = 0; i < bow; i++) { const a = (i + 0.5) / bow * TAU, q = r * bowR(k, a); P.push(V(cos(a) * q, sin(a) * q - r, 0)); }
  l.push(tube(P, t, sides, { closed: true }), rod([0, -2 * r + t, 0], [0, -L, 0], t * 1.15, 4, true));
  const y = -L * 0.97, w = L * 0.17, h = L * 0.2, a = [0.4, 0.55, 0.3, 0.65][k % 4], c = [0.55, 0.3, 0.6, 0.45][(k >> 1) % 4];
  l.push(plate([[0, y], [w, y], [w, y + h * 0.3], [w * a, y + h * 0.3], [w * a, y + h * 0.45], [w, y + h * 0.45], [w, y + h * 0.7], [w * c, y + h * 0.7], [w * c, y + h], [0, y + h]], t * 1.3)); return mergeGeometries(l);
}

// ------------------------------------------------------------------ the builders
export function makeProps(M) {
  const wind = M.hojas?.userData.wind ?? { value: 0 }, lazy = f => { let v; return () => v || (v = f()); };
  const HO = lazy(() => M.hojas ?? leafMaterial(wind)), GE = lazy(goodsMaterial), KE = lazy(keyMaterial), cache = new Map();
  const memo = (k, f) => { if (!cache.has(k)) cache.set(k, f()); return cache.get(k); };
  const SIGN_PX = { low: 640, med: 1000 };   // pixels to the metre of a painted street sign (1500 from high up)
  const CLAY = clayMaterial(); // M.barro and M.teja carry floor and roof tile patterns, wrong on a pot
  const GRIT = lazy(() => clayMaterial('#a39a88', '70,62,52', '225,215,195', 'asperon')); // whetstone
  const PZ = Object.fromEntries(Object.entries(M.piezas ?? {}).map(([n, g]) => [n, Q.level === 'low' && M.piezas[n + '_l'] || g])), piece = (b, n, ...at) => PZ[n] ? (b.add(M.enseres, (plain() && (PZ[n + '_l'] || PZ[n + '_m']) || PZ[n]).clone(), ...at), true) : false;   // sculpted pieces, all of one material; false: not there, build it here
  const P = { wind }; // the game sets P.wind.value = seconds, and leaves stir
  // A district is over: its street signs' pictures go with it (each text is its own picture; the next district paints its own).
  P.release = () => { for (const [k, m] of cache) if (k.startsWith('placa|')) { m.map?.dispose(); m.bumpMap?.dispose(); m.dispose(); cache.delete(k); } };

  // A leaf card standing at p, facing d, with shading normal n
  const card = (b, cell, p, d, roll, w, h, n) => {
    const q = new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), d).multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), roll));
    const g = leafCell(sheet(1, 1, (u, v) => V((u - 0.5) * w, (v - 0.5) * h, 0).applyQuaternion(q).add(p).toArray()), cell), N = g.attributes.normal; for (let i = 0; i < 4; i++) N.setXYZ(i, n.x, n.y, n.z); b.add(HO(), g);
  };
  const orb = (r, k) => { const g = new Malla(160); turn(g, 0, 0, 0, Array.from({ length: 8 }, (_, i) => { const a = (i / 7 - 0.5) * PI; return [i % 7 ? cos(a) * r * (i === 6 ? 0.94 : 1) : 0, sin(a) * r * 0.96]; }), { sides: k, sub: 1, r: 0, u: TAU * r }); return g.geometry(); };   // an orange, a little flat
  const flame = (b, x, y, z, s = 1) => b.add(M.llama, lathe([[0, 0], [0.011, 0.012], [0.009, 0.026], [0, 0.056]], 5), x, y, z, 0, 0, 0, s);
  const fruit = (b, x, y, z, r = 0.08, top = false, k = 10) => b.add(M.naranja, fine() && r < 0.07 ? orb(r * 1.04, top ? 14 : k) : top === 'top' ? lathe([[r * 0.62, -r * 0.8], [r * 0.92, -r * 0.4], [r * 1.03, 0], [r * 0.92, r * 0.4], [r * 0.62, r * 0.8], [0, r]], 10) : ball(r * 1.04, top || (r > 0.07 && Q.level !== 'low') ? 2 : 1), x, y, z, top ? sin(x * 9) * 0.3 : x * 9, y * 7, top ? sin(z * 9) * 0.3 : z * 5);

  // ---------------- green things
  // On high and ultra a plant is one mesh of bent sprigs with single leaves and flowers standing out of it (single ones only with the sculpted sheet).
  const lush = Q.detail >= 5 ? 1.55 : 1, unit = d => { const l = hypot(...d) || 1; return [d[0] / l, d[1] / l, d[2] / l]; };
  const DIR = (R, d, k) => unit([d[0] + R.r(-k, k), d[1] + R.r(-k, k), d[2] + R.r(-k, k)]);
  P.naranjo = ({ h = 4.5, seed = 1, fruit: nf = 14, alcorque = true, pick = 0 } = {}) => {
    const b = new Build(), R = rng(seed), k = h / 4.5, rx = 1.42 * k * R.r(0.94, 1.06), ry = 1.2 * k, cy = h - ry * 1.02, lean = V(R.r(-0.1, 0.1), 0, R.r(-0.1, 0.1)), C = V(lean.x, cy, lean.z), fork = cy - ry * 0.86;
    if (!fine()) b.add(M.tronco, tube(smooth([[0, -0.02, 0], [lean.x * -0.4, fork * 0.45, lean.z * -0.3], [lean.x * 0.8, fork, lean.z * 0.8]], 4), t => 0.105 * k * (1.45 - 0.55 * min(1, t * 2.2)) * (t > 0.8 ? 1.12 : 1), 10));
    const wood = fine() ? new Malla(2048) : null; if (wood) trunk(wood, flow([[0, -0.03, 0], [lean.x * -0.2, fork * 0.2, lean.z * -0.15], [lean.x * -0.4, fork * 0.5, lean.z * -0.3], [lean.x * 0.3, fork * 0.8, lean.z * 0.3], [lean.x * 0.8, fork + 0.05, lean.z * 0.8]], 4), t => 0.105 * k * (0.94 + 0.75 * max(0, 1 - t * 5) ** 1.6 + (t > 0.78 ? (t - 0.78) * 0.9 : 0)), Q.detail >= 5 ? 26 : 18, seed);
    const a0 = R() * TAU; for (let i = 0; i < 3; i++) { const a = a0 + i * TAU / 3 + R.r(-0.3, 0.3); if (wood) { const s = sin(a), c = cos(a), X = lean.x, Z = lean.z; trunk(wood, flow([[X * 0.8, fork - 0.1, Z * 0.8], [X * 0.9 + s * 0.12 * k, fork + 0.13 * k, Z * 0.9 + c * 0.12 * k], [X + s * 0.32 * k, fork + 0.4 * k, Z + c * 0.32 * k], [X + s * 0.8 * k, fork + 0.95 * k, Z + c * 0.8 * k]], 3), t => k * (0.082 - t * 0.055), 10, seed + i); for (const q of [-0.8, 0.7]) trunk(wood, flow([[X + s * 0.32 * k, fork + 0.4 * k, Z + c * 0.32 * k], [X + sin(a + q * 0.5) * 0.55 * k, fork + 0.6 * k, Z + cos(a + q * 0.5) * 0.55 * k], [X + sin(a + q) * 0.95 * k, fork + 0.72 * k, Z + cos(a + q) * 0.95 * k]], 2), t => k * (0.036 - t * 0.022), 7, seed + q); continue; } b.add(M.tronco, tube([[lean.x * 0.8, fork - 0.07, lean.z * 0.8], [lean.x + sin(a) * 0.28 * k, fork + 0.32 * k, lean.z + cos(a) * 0.28 * k], [lean.x + sin(a) * 0.75 * k, fork + 0.85 * k, lean.z + cos(a) * 0.75 * k]], t => k * (0.07 - t * 0.035), 6)); }
    if (wood) b.add(M.tronco, wood.geometry());
    const f1 = R() * 9, f2 = R() * 9, wob = d => 1 + 0.075 * sin(d.x * 3.1 + f1) * cos(d.z * 2.7 + f2) + 0.06 * sin(d.y * 4.3 + d.x * 2 + f2);
    const place = (d, s) => { const w = wob(d) * s, y = d.y < 0 ? d.y * 0.8 : d.y; return V(d.x * rx * w, y * ry * w, d.z * rx * w).add(C); };
    const green = fine() ? new Malla(8192) : null, hang = [], core = ball(1, 1, true); { const Q = core.attributes.position, d = V(0, 0, 0); for (let i = 0; i < Q.count; i++) { d.fromBufferAttribute(Q, i).normalize(); const p = place(d, green ? 0.5 : 0.76); Q.setXYZ(i, p.x, p.y, p.z); } const g = core.toNonIndexed(), U = g.attributes.uv; for (let i = 0; i < U.count; i += 3) { const a = R() * TAU; for (let j = 0; j < 3; j++) U.setXY(i + j, 0.5 + 0.42 * cos(a + j * TAU / 3), 0.5 + 0.42 * sin(a + j * TAU / 3)); } g.setIndex([...Array(U.count).keys()]); b.add(HO(), leafCell(g, LEAF.dense)); }
    const n = 174, g = PI * (3 - sqrt(5));
    for (let i = 0; i < n; i++) {
      const y = 1 - (i + 0.5) / n * 1.93, q = sqrt(max(0, 1 - y * y)), a = i * g + R.r(-0.25, 0.25), d = V(sin(a) * q, y, cos(a) * q).normalize(), spike = i % 3 === 0, p = place(d, spike ? R.r(0.9, 1.01) : R.r(0.8, 0.95));
      const N = d.clone().multiplyScalar(0.85).add(V(R.r(-0.25, 0.25), 0.28, R.r(-0.25, 0.25))).normalize(); let f, roll;
      if (spike) { const t = V(cos(a), R.r(-0.5, 0.5), -sin(a)); f = t.addScaledVector(d, -t.dot(d)).normalize(); roll = R() * TAU; } else { f = d.clone().add(V(R.r(-0.42, 0.42), R.r(-0.35, 0.4), R.r(-0.42, 0.42))).normalize(); roll = R() * TAU; }
      const s = k * R.r(0.6, 0.78), c = d.y < -0.35 ? LEAF.dark : d.y < 0.1 ? (R() < 0.18 ? LEAF.fruta : R() < 0.6 ? LEAF.mid : LEAF.dark) : R() < 0.05 ? LEAF.azahar : R() < 0.07 ? LEAF.fruta : R() < 0.55 ? LEAF.bright : LEAF.mid;
      if (!green) card(b, c, p, f, roll, s, s, N);
    }
    const sep = [], F = []; for (let i = 0; i < nf; i++) { const y = lerp(-0.86, 0.5, ((i * 0.618 + R() * 0.1) % 1) ** 1.3), q = sqrt(1 - y * y), a = i * TAU / nf * 1.0 + R.r(-0.2, 0.2) + (i % 2) * PI, d = V(sin(a) * q, y, cos(a) * q); F.push(place(d, 1.0)); }
    F.sort((p, q) => p.y - q.y).forEach((p, i) => { b.ud.anchors['fruit' + i] = p.toArray(); hang.push(p.toArray()); if (i < pick) sep.push(p); else fruit(b, p.x, p.y, p.z, 0.054, i < 5); });
    for (let i = 0; i < nf * 1.4; i++) { const y = R.r(-0.75, 0.55), q = sqrt(1 - y * y), a = R() * TAU, p = place(V(sin(a) * q, y, cos(a) * q), R.r(0.86, 0.98)); hang.push(p.toArray()); fruit(b, p.x, p.y, p.z, R.r(0.046, 0.054), false, 8); }   // the rest of the crop, half hidden
    if (green) { crown(green, rng(seed + 31), C.toArray(), [rx, ry, rx], k, LEAF, M.hojas && M.enseres, hang); b.add(HO(), green.geometry()); }
    if (alcorque) { const w = 1.1; for (let i = 0; i < 4; i++) b.at(0, 0, 0, 0, i * PI / 2, 0, 1, () => b.add(M.piedra, box(w + 0.14, 0.09, 0.14, { skip: 'yxX' }), 0, 0.02, w / 2)); b.add(M.tierra ?? M.albero, sheet(1, 1, (u, v) => [(u - 0.5) * w, 0.022, (0.5 - v) * w], w, w)); }
    b.col(0.26 * k, fork + 0.3, 0.26 * k, 0, (fork + 0.3) / 2, 0); b.ud.anchors.crown = C.toArray();
    const G = b.group('naranjo'); if (sep.length) G.userData.fruitMeshes = sep.map((p, i) => { const me = new THREE.Mesh(memo('fruit' + Q.detail, () => ball(0.064, 2)), M.naranja); me.name = 'fruit' + i; me.position.copy(p); me.userData.dynamic = true; me.castShadow = true; G.add(me); return me; });
    return G;
  };
  P.orange = () => { const b = new Build(); b.add(M.naranja, ball(0.08, Q.level === 'low' ? 1 : 2), 0, 0.08, 0); b.add(M.hoja, lathe([[0.012, 0], [0.006, 0.006], [0, 0.007]], 5), 0, 0.157, 0); b.ud.body = { shape: 'sphere', size: [0.08], mass: 0.2 }; return b.group('orange'); };
  P.palmera = ({ h = 9, seed = 1 } = {}) => {
    const b = new Build(), R = rng(seed), top = h - 1.1, bx = R.r(-0.35, 0.35), bz = R.r(-0.35, 0.35), T = V(bx, top, bz);
    if (fine()) { // a stem ringed by the scars of old fronds, a head of cut stalks, fronds that bend and are folded along their rib
      const F = rng(seed + 5), wood = new Malla(4096), P = flow([[0, -0.05, 0], [bx * 0.03, top * 0.2, bz * 0.03], [bx * 0.2, top * 0.5, bz * 0.2], [bx * 0.55, top * 0.78, bz * 0.55], [bx, top, bz]], Q.detail >= 5 ? 26 : 16); trunk(wood, P, t => (t < 0.05 ? 0.3 - t * 1.6 : 0.215 + 0.03 * max(0, t - 0.85) / 0.15) + 0.014 * abs(((t * P.length * 0.5) % 1) - 0.5), Q.detail >= 5 ? 24 : 16, seed); turn(wood, bx, top - 0.35, bz, [[0.2, 0], [0.33, 0.2], [0.34, 0.42], [0.2, 0.6], [0, 0.72]], { sides: 18, sub: 2, r: 0.01, u: 2 });
      for (let i = 0; i < 44; i++) { const a = i * 2.39996, y = top - 0.32 + (i / 44) * 0.62, r = 0.3 - abs(i / 44 - 0.45) * 0.12; fineTube(wood, [[bx + sin(a) * (r - 0.06), y, bz + cos(a) * (r - 0.06)], [bx + sin(a) * (r + 0.05), y + 0.07, bz + cos(a) * (r + 0.05)], [bx + sin(a) * (r + 0.09), y + 0.17, bz + cos(a) * (r + 0.09)]], 0.045, 0.022, 5, { up: [0, 1, 0], taper: t => 1 - t * 0.35 }); } b.add(M.tronco, wood.geometry());
      const g = new Malla(4096), m = Q.detail >= 5 ? 12 : 9, n = Q.detail >= 5 ? 62 : 46, e0 = 0.012, C = LEAF.palm % 4, Rw = LEAF.palm >> 2;
      for (let i = 0; i < n; i++) { const t = i / n, a = i * 2.39996 + F.r(-0.2, 0.2), L = F.r(2.1, 2.7) * (t < 0.12 ? 0.75 : 1), droop = lerp(0.9, 2.1, t) * F.r(0.85, 1.15), W = 0.45, S = sin(a), K = cos(a), tw = F.r(-0.35, 0.35), base = g.nv; let x = 0.14, y = 0, e = lerp(1.4, -0.85, t ** 0.85); g.room((m + 1) * 5, m * 24);
        for (let j = 0; j <= m; j++) { const v = j / m, w = W * (v < 0.06 ? 0.55 : v < 0.55 ? 1 : sqrt(max(0.002, 1 - ((v - 0.55) / 0.45) ** 2))), ce = cos(e), se = sin(e); for (let q = 0; q < 5; q++) { const o = (q - 2) / 2, ab = abs(o), out = o * w * cos(ab * 0.75), up = -ab * w * (0.12 + 0.42 * ab) + o * w * tw * v, rr = x - se * up, yy = y + ce * up, s = o * 0.6; g.v(bx + S * rr + K * out, top + 0.12 + yy, bz + K * rr - S * out, -S * se + K * s, ce, -K * se - S * s, (C + e0 + (0.5 + o * 0.5) * (1 - 2 * e0)) / 4, 1 - (Rw + 1 - e0 - v * (1 - 2 * e0)) / 4); } x += ce * L / m; y += se * L / m; e -= droop / m; }
        g.grid(base, m + 1, 5, true); }
      b.add(HO(), g.geometry()); b.col(0.45, top, 0.45, 0, top / 2, 0); return b.group('palmera');
    }
    b.add(M.tronco, tube(smooth([[0, -0.03, 0], [bx * 0.1, top * 0.4, bz * 0.1], [bx, top, bz]], 9), t => (t < 0.08 ? 0.27 : t > 0.93 ? 0.3 : 0.19 + 0.02 * sin(t * 40)), 7));
    b.add(M.tronco, lathe([[0.17, -0.35], [0.34, -0.1], [0.3, 0.14], [0.08, 0.3]], 7), bx, top, bz);
    const n = 27; for (let i = 0; i < n; i++) { const t = i / n, a = i * 2.39996 + R.r(-0.15, 0.15), up = lerp(1.35, -0.75, t ** 0.85), L = R.r(2.2, 2.6) * (t < 0.15 ? 0.8 : 1), droop = lerp(0.9, 2.0, t) * R.r(0.9, 1.1), s = 5, W = 0.46; const pts = []; let x = 0.12, y = 0, e = up; for (let j = 0; j <= s; j++) { pts.push([x, y, e]); x += cos(e) * L / s; y += sin(e) * L / s; e -= droop / s; }
      const g = sheet(2, s, (u, v) => { const [r, y, e] = pts[round(v * s)], o = (u - 0.5) * 2, w = o * W * (v < 0.05 ? 0.5 : 1), dr = -abs(o) * W * 0.42; const rr = r - sin(e) * dr; return [T.x + sin(a) * rr + cos(a) * w, T.y + 0.12 + y + cos(e) * dr, T.z + cos(a) * rr - sin(a) * w]; }), N = g.attributes.normal; if (N.getY(4) < 0 && up > -0.2) for (let j = 0; j < N.count; j++) N.setXYZ(j, -N.getX(j), -N.getY(j), -N.getZ(j)); b.add(HO(), leafCell(g, LEAF.palm)); }
    b.col(0.45, top, 0.45, 0, top / 2, 0); return b.group('palmera');
  };
  const pot = (b, x, y, z, r, h, mat, seg = 9) => (mat === CLAY && piece(b, 'tiesto', x, y, z, 0, x * 7, 0, [r / 0.278, h / 0.48, r / 0.278])) || b.add(mat, lathe([[r * 0.68, 0], [r * 0.84, h * 0.42], [r * 0.95, h * 0.77], [r * 1.06, h * 0.79], [r * 1.1, h * 0.87], [r * 1.07, h * 0.98], [r * 0.98, h], [r * 0.9, h * 0.97], [r * 0.85, h * 0.86], [0, h * 0.88]], seg + 4), x, y, z);
  const geranium = (b, x, y, z, r, R, n, cell, droop = 0) => {
    if (fine()) { const g = new Malla(4096); for (let i = 0; i < n * 4; i++) R();   // the caller's dice roll on as they did
      fineGeranium(g, rng(x * 3.1 + z * 7.7 + r * 31 + cell), x, y, z, r, n, cell === LEAF.geraR, LEAF, M.hojas && M.enseres, { droop, trail: droop > 0.3 ? droop * 0.5 : 0, rim: r * 0.62, from: r * 0.32, way: droop > 0.6 ? [0, 1] : null, lod: r > 0.3 ? 2 : 1 }); b.add(HO(), g.geometry()); return; }
    for (let i = 0; i < n; i++) { const a = i * 2.4 + R(), e = lerp(1.25, -0.25 - droop, i / n), d = V(sin(a) * cos(e), sin(e), cos(a) * cos(e)), s = r * R.r(1.15, 1.5), p = V(x, y, z).addScaledVector(d, r * 0.78); const f = d.clone().add(V(R.r(-0.4, 0.4), R.r(-0.2, 0.5), R.r(-0.4, 0.4))).normalize(); card(b, i % 4 === 3 ? LEAF.geraL : cell, p, f, R() * TAU, s, s, d.clone().add(V(0, 0.4, 0)).normalize()); } };
  P.maceta = ({ kind = 'floor', seed = 1 } = {}) => {
    const b = new Build(), R = rng(seed), F = [LEAF.geraR, LEAF.geraP], mats = [CLAY, CLAY, M.azulejoA, M.ceramica];
    if (kind === 'wall') { b.add(M.hierro, torus(0.112, 0.007, 12, 3, 'xz'), 0, 0, 0.14); b.add(M.hierro, box(0.03, 0.14, 0.012), 0, -0.03, 0.006); b.add(M.hierro, rod([0, -0.09, 0.01], [0, -0.005, 0.05], 0.005, 3)); pot(b, 0, -0.14, 0.14, 0.108, 0.18, R.pick(mats), 10); geranium(b, 0, 0.09, 0.15, 0.19, R, 17, F[R.i(2)], 0.7); }
    else if (kind === 'row') { const n = 4; for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * 0.33 + R.r(-0.03, 0.03), s = R.r(0.9, 1.12); pot(b, x, 0, 0, 0.1 * s, 0.17 * s, mats[(i + seed) % 4], 7); geranium(b, x, 0.22 * s, 0, 0.15 * s, R, 11, F[(i + seed) % 2], 0.4); } }
    else { if (!piece(b, 'tiesto')) b.add(CLAY, lathe([[0.2, 0], [0.205, 0.035], [0.178, 0.045], [0.168, 0.06], [0.212, 0.19], [0.24, 0.29], [0.252, 0.37], [0.25, 0.4], [0.272, 0.407], [0.292, 0.42], [0.3, 0.445], [0.292, 0.472], [0.272, 0.48], [0.255, 0.475], [0.246, 0.44], [0, 0.45]], 28)); geranium(b, 0, 0.66, 0, 0.36, R, 38, F[seed % 2 | 0], 0.25); b.col(0.5, 0.5, 0.5, 0, 0.25, 0); }
    return b.group('maceta');
  };
  P.buganvilla = ({ w = 3, h = 2.5, seed = 1 } = {}) => {
    const b = new Build(), R = rng(seed), n = round(min(190, 46 * sqrt(w * h))), f = [R() * 6, R() * 6];
    const reach = u => (0.45 + 0.3 * sin(u * 5 + f[0]) + 0.25 * sin(u * 11 + f[1])) * (1 - abs(u) ** 4 * 0.6);
    if (fine()) { const g = new Malla(8192), F = rng(seed + 77), single = M.hojas && M.enseres, N1 = round(n * 1.9), m = lush > 1 ? 5 : 3;
      const bunch = (c, X, Y, Z, N, S, d) => { sprig(g, c, X, Y, Z, ...N, S, d, F() * TAU, 0.05, F.r(0.1, 0.35)); if (!single) return;
        for (let j = 0; j < m; j++) { const a = F() * TAU, e = S * 0.46 * sqrt(F()), h = F.r(0.012, 0.04), x = X + cos(a) * e + d[0] * h, y = Y + sin(a) * e * 0.9 + d[1] * h, z = Z - (d[0] * cos(a) + d[1] * sin(a)) * e / max(0.4, d[2]) * 0.8 + d[2] * h; if (z < 0.02 && y < 0.2) continue; if (c === LEAF.bugan || j % 3 === 0) bract(g, x, y, z, unit([d[0] + F.r(-0.6, 0.6), d[1] + F.r(-0.3, 0.7), d[2]]), F.r(0.022, 0.031), F() * TAU, N); else oneLeaf(g, 'bugan', x, y, z, unit([F.r(-1, 1), F.r(-1, 0.3), F.r(0.2, 0.8)]), F.r(0.045, 0.065), F.r(-1, 1), N, 0.2, 0.3); } };
      for (let i = 0; i < N1; i++) { const u = ((i * 0.61803 + F() * 0.05) % 1) * 2 - 1, t = (i / N1) ** 0.85, len = h * max(0.25, reach(u)) * 1.15, y = 0.28 - t * (min(len, h) + 0.1) + F.r(-0.05, 0.05), z = 0.09 + 0.27 * sin(PI * min(1, t * 1.1 + 0.18)) * F.r(0.45, 1) * (0.85 + 0.3 * sin(u * 9 + f[0]) * sin(t * 7 + f[1])); if (y > 0.12 && z < 0) continue; bunch(F() < 0.42 ? LEAF.buganL : LEAF.bugan, u * w / 2 * 0.93 + F.r(-0.09, 0.09), y, z, unit([u * 0.3 + F.r(-0.3, 0.3), 0.35 - t * 0.3, 1]), F.r(0.32, 0.5) * (1 - t * 0.3), unit([F.r(-0.6, 0.6), F.r(-0.3, 0.6), 1])); }
      for (let i = 0; i < w * 3; i++) sprig(g, i % 2 ? LEAF.bugan : LEAF.buganL, F.r(-0.46, 0.46) * w, 0.24, F.r(-0.16, 0.08), 0, 1, 0.3, 0.5, unit([F.r(-0.5, 0.5), 1, 0.4]), F() * TAU, 0.05, 0.3);
      b.add(HO(), g.geometry()); const wood = new Malla(512); for (let i = 0; i < 4; i++) { const x = (i - 1.5) * w * 0.22; trunk(wood, flow([[x, 0.14, 0.0], [x + 0.06, -h * 0.08, 0.07], [x - 0.03, -h * 0.18, 0.04], [x + 0.03, -h * 0.34, 0.07]], 4), t => 0.02 - t * 0.012, 7, i); } b.add(M.tronco, wood.geometry()); return b.group('buganvilla'); }
    for (let i = 0; i < n; i++) { const u = ((i * 0.61803 + R() * 0.05) % 1) * 2 - 1, t = (i / n) ** 0.8, len = h * max(0.25, reach(u)) * 1.15, y = 0.28 - t * (min(len, h) + 0.15), z = 0.1 + 0.26 * sin(PI * min(1, t * 1.1 + 0.18)) * R.r(0.6, 1), s = R.r(0.42, 0.6) * (1 - t * 0.3); if (y > 0.12 && z < 0) continue; const N = V(u * 0.3 + R.r(-0.3, 0.3), 0.35 - t * 0.3, 1).normalize(), d = V(R.r(-0.7, 0.7), R.r(-0.3, 0.6), 1).normalize(); card(b, R() < 0.3 ? LEAF.buganL : LEAF.bugan, V(u * w / 2 * 0.92, y, z), d, R() * TAU, s, s, N); }
    for (let i = 0; i < round(w * 2); i++) card(b, i % 2 ? LEAF.bugan : LEAF.buganL, V(R.r(-0.45, 0.45) * w, 0.22, R.r(-0.18, 0.05)), V(R.r(-0.5, 0.5), 1, 0.4).normalize(), R() * TAU, 0.55, 0.55, V(0, 1, 0.3).normalize());
    for (let i = 0; i < 3; i++) { const x = (i - 1) * w * 0.27; b.add(M.tronco, tube([[x, 0.1, 0.02], [x + 0.05, -h * 0.12, 0.07], [x - 0.02, -h * 0.26, 0.05]], t => 0.018 - t * 0.012, 3)); }
    return b.group('buganvilla');
  };

  // ---------------- light
  // Lantern: y = 0 at its foot, 0.88 tall
  const lantern = (b, { ring = false } = {}) => {
    const q = Math.SQRT2, sq = { flat: true, phase: PI / 4 };
    if (piece(b, 'farol')) { b.add(M.vidrio, lathe([[0.108 * q, 0.13], [0.184 * q, 0.495]], 4, sq)); if (ring) b.add(M.hierro, torus(0.035, 0.007, 8, 3), 0, 0.885, 0); b.light(0, 0.32, 0); return; }
    b.add(M.hierro, lathe([[0.05, 0], [0.045, 0.06], [0.125 * q, 0.1], [0.125 * q, 0.125]], 4, sq));
    b.add(M.vidrio, lathe([[0.108 * q, 0.125], [0.186 * q, 0.5]], 4, sq));
    for (let i = 0; i < 4; i++) { const a = PI / 4 + i * PI / 2, s = sin(a), c = cos(a), r0 = 0.113 * q, r1 = 0.191 * q; b.add(M.hierro, rod([s * r0, 0.12, c * r0], [s * r1, 0.5, c * r1], 0.013, 3)); b.add(M.hierro, lathe([[0.02, 0], [0, 0.085]], 3), s * 0.21 * q, 0.535, c * 0.21 * q); const a2 = a + PI / 2, m = 0.17 * q; b.add(M.hierro, rod([s * m, 0.405, c * m], [sin(a2) * m, 0.405, cos(a2) * m], 0.007, 3)); }
    b.add(M.hierro, lathe([[0.175 * q, 0.495], [0.218 * q, 0.5], [0.218 * q, 0.535], [0.13 * q, 0.6], [0.078 * q, 0.69], [0.085 * q, 0.705], [0.05, 0.735], [0.03, 0.77]], 4, sq));
    if (ring) b.add(M.hierro, torus(0.035, 0.007, 8, 3), 0, 0.8, 0); else { for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; b.add(M.hierro, lathe([[0.012, 0], [0, 0.075]], 3), sin(a) * 0.045, 0.737, cos(a) * 0.045, cos(a) * 0.4, 0, -sin(a) * 0.4); } b.add(M.hierro, lathe([[0.018, 0.76], [0.024, 0.8], [0, 0.875]], 4)); }
    b.light(0, 0.32, 0);
  };
  P.farol = ({ kind = 'post' } = {}) => {
    const b = new Build();
    if (kind === 'post' || kind === 'post2') {
      const two = kind === 'post2';
      if (!piece(b, 'farola')) {
      b.add(M.hierro, lathe([[0.2, 0], [0.2, 0.12], [0.155, 0.17], [0.13, 0.5], [0.16, 0.56], [0.155, 0.61], [0.085, 0.72]], 8));
      b.add(M.hierro, lathe([[0.082, 0.7], [0.055, 2.62]], 14, { flat: true, rmod: s => s % 2 ? 0.7 : 1.12 }));
      b.add(M.hierro, lathe([[0.05, 2.58], [0.088, 2.64], [0.088, 2.7], [0.042, 2.8], [0.038, 3.16], [0.07, 3.21], [0.036, 3.33]], 6)); }
      if (two) { for (const s of [-1, 1]) { b.add(M.hierro, tube(smooth([[0, 2.72, 0], [s * 0.2, 2.62, 0], [s * 0.5, 2.68, 0], [s * 0.6, 2.95, 0], [s * 0.6, 3.05, 0]], 7), 0.022, 4)); b.add(M.hierro, tube(smooth([[s * 0.04, 3.05, 0], [s * 0.26, 3.06, 0], [s * 0.34, 2.9, 0], [s * 0.24, 2.82, 0], [s * 0.2, 2.9, 0]], 7), 0.013, 3)); b.at(s * 0.6, 3.03, 0, 0, 0, 0, 1, lantern); } b.add(M.hierro, lathe([[0.05, 3.3], [0.07, 3.4], [0.02, 3.5], [0, 3.72]], 6)); }
      else { b.add(M.hierro, rod([-0.3, 3.02, 0], [0.3, 3.02, 0], 0.013, 4)); for (const s of [-1, 1]) b.add(M.hierro, lathe([[0, -0.03], [0.03, 0], [0, 0.03]], 4), s * 0.31, 3.02, 0); b.at(0, 3.3, 0, 0, 0, 0, 1.08, lantern); }
      b.col(0.34, 3.2, 0.34, 0, 1.6, 0); b.ud.anchors.base = [0, 0, 0];
    } else if (kind === 'wall') { // origin: the middle of the wall plate
      if (!piece(b, 'brazo')) {
      b.add(M.hierro, plate([[-0.05, -0.34], [0, -0.4], [0.05, -0.34], [0.05, 0.12], [0, 0.18], [-0.05, 0.12]], 0.018), 0, 0, 0.009);
      const sc = (...p) => p.map(([z, y]) => [0, y, z]);
      b.add(M.hierro, tube(smooth(sc([0.01, 0.06], [0.2, 0.075], [0.36, 0.06], [0.5, 0.06]), 5), 0.016, 4)); b.add(M.hierro, tube(smooth(sc([0.02, -0.3], [0.2, -0.27], [0.36, -0.12], [0.35, 0.0], [0.26, 0.02], [0.2, -0.05], [0.24, -0.1]), 14), 0.013, 4)); b.add(M.hierro, tube(smooth(sc([0.03, -0.1], [0.1, -0.13], [0.15, -0.06], [0.1, 0.0], [0.06, -0.04]), 8), 0.009, 3));
      b.add(M.hierro, lathe([[0, -0.06], [0.03, -0.02], [0.02, 0.05], [0.045, 0.09]], 6), 0, 0.02, 0.5); }
      b.at(0, 0.09, 0.5, 0, 0, 0, 0.9, lantern);
    } else { // hanging: origin is the hook; the lantern swings from it
      b.add(M.hierro, lathe([[0.05, -0.03], [0.05, 0]], 6)); b.add(M.hierro, torus(0.025, 0.006, 6, 3), 0, -0.045, 0); const L = new Build(); L.m.makeTranslation(0, -1.48, 0);
      for (let i = 0; i < 7; i++) { const g = torus(0.028, 0.0055, 4, 3); L.stack.push(L.m); L.m = new THREE.Matrix4(); L.add(M.hierro, g, 0, -0.09 - i * 0.092, 0, 0, i % 2 ? PI / 2 : 0, 0, [0.7, 1.9, 1]); L.m = L.stack.pop(); }
      lantern(L, { ring: true }); b.ud.lights = L.ud.lights; const G = b.group('farol'); moving(G, L, 'lantern'); G.userData.anchors.hook = [0, 0, 0]; return G;
    }
    return b.group('farol');
  };
  const candil = b => {
    b.add(M.oro, lathe([[0.062, 0], [0.066, 0.01], [0.03, 0.02], [0.013, 0.035], [0.01, 0.07], [0.02, 0.08], [0.012, 0.09], [0.02, 0.105]], 9));
    b.add(M.oro, deform(lathe([[0, 0.1], [0.04, 0.105], [0.058, 0.128], [0.052, 0.142], [0.018, 0.15], [0.012, 0.168], [0, 0.172]], 10), v => { if (v.z > 0.015) { v.x *= max(0.25, 1 - (v.z - 0.015) * 14); v.z *= 1 + 0.75 * min(1, v.z * 18); } }));
    b.add(M.oro, tube(smooth([[0, 0.125, -0.05], [0, 0.155, -0.085], [0, 0.13, -0.115], [0, 0.1, -0.085], [0, 0.112, -0.052]], 8), 0.0055, 4)); flame(b, 0, 0.133, 0.088, 1.05); b.light(0, 0.17, 0.09, 0.55, 6);
  };
  P.candil = () => { const b = new Build(); candil(b); b.ud.anchors.grip = [0, 0.13, -0.1]; b.ud.anchors.flame = [0, 0.155, 0.088]; return b.group('candil'); };
  P.vela = ({ n = 5, seed = 1 } = {}) => {
    const b = new Build(), R = rng(seed + n), put = []; for (let i = 0; i < n; i++) { let x, z, k = 0; do { x = R.r(-0.06, 0.06) * sqrt(n); z = R.r(-0.035, 0.035) * sqrt(n); } while (k++ < 30 && put.some(q => hypot(q[0] - x, q[1] - z) < 0.062)); put.push([x, z]); const r = R.r(0.019, 0.028), h = R.r(0.05, 0.2); b.add(M.ceramica, lathe([[r * 1.9, 0], [r * 1.15, 0.009], [r, h * 0.72], [r * 1.12, h * 0.9], [r * 0.95, h], [0, h - 0.006]], 6, { phase: R() * 3 }), x, 0, z); b.add(M.negro, rod([x, h - 0.006, z], [x, h + 0.012, z], 0.0018, 3)); flame(b, x, h + 0.006, z, R.r(0.8, 1.05)); }
    b.light(0, 0.24, 0, 0.35 + 0.08 * n, 6); return b.group('vela');
  };

  // ---------------- crates, pottery, bar furniture
  const crate = (b, w, h, d, mat = M.maderaClara) => { const t = 0.014; for (const s of [-1, 1]) { for (let i = 0; i < 3; i++) { b.add(mat, box(w, h * 0.27, t), 0, h * (0.16 + i * 0.335), s * (d / 2 - t / 2)); b.add(mat, box(t, h * 0.27, d - 2 * t, { skip: 'zZ' }), s * (w / 2 - t / 2), h * (0.16 + i * 0.335), 0); } } for (const x of [-1, 1]) for (const z of [-1, 1]) b.add(mat, box(0.03, h * 0.98, 0.03, { skip: 'y' }), x * (w / 2 - 0.03), h / 2, z * (d / 2 - 0.03)); b.add(mat, box(w - 0.02, 0.012, d - 0.02), 0, 0.012, 0); };
  P.caja = ({ seed = 1 } = {}) => { const b = new Build(), R = rng(seed), w = R.r(0.5, 0.62), h = R.r(0.34, 0.44), d = 0.42; if (!piece(b, 'caja', 0, 0, 0, 0, seed % 2 ? PI : 0, 0, [w / 0.56, h / 0.39, d / 0.42])) { crate(b, w, h, d, R() < 0.5 ? M.maderaClara : M.madera); for (let i = 0; i < 3; i++) b.add(M.maderaClara, box(w - 0.03, 0.012, d * 0.3, { skip: 'y' }), 0, h - 0.004, (i - 1) * d * 0.325); } b.ud.body = { shape: 'box', size: [w, h, d], mass: 8 }; return b.group('caja'); };
  P.barril = () => { const b = new Build(); if (piece(b, 'barril', 0, 0, 0, 0, 0.7)) { b.ud.body = { shape: 'cyl', size: [0.315, 0.88], mass: 25 }; return b.group('barril'); } const r = y => 0.25 + 0.065 * sin(PI * y / 0.88); const Y = [0, 0.2, 0.44, 0.68, 0.88]; b.add(M.madera, lathe([...Y.map(y => [r(y), y]), [r(0.88) - 0.025, 0.88], [r(0.88) - 0.03, 0.85], [0, 0.85]], 14)); for (const y of [0.03, 0.22, 0.6, 0.79]) b.add(M.hierro, lathe([[r(y) + 0.001, y], [r(y) + 0.008, y], [r(y + 0.05) + 0.008, y + 0.05], [r(y + 0.05) + 0.001, y + 0.05]], 14)); b.add(M.maderaClara, lathe([[0.028, 0], [0.022, 0.03], [0, 0.03]], 6), 0, 0.44, 0.31, PI / 2); b.ud.body = { shape: 'cyl', size: [0.315, 0.88], mass: 25 }; return b.group('barril'); };
  P.cesta = ({ fruit: ff = true, seed = 1 } = {}) => { const b = new Build(), R = rng(seed); if (!piece(b, 'cesto')) b.add(M.cuerda, lathe([[0, 0.004], [0.16, 0], [0.225, 0.13], [0.24, 0.25], [0.26, 0.262], [0.245, 0.28], [0.22, 0.265], [0.2, 0.15], [0, 0.14]], 13)); else b.add(M.cuerda, lathe([[0.2, 0.12], [0, 0.12]], 10)); if (!M.piezas) for (const s of [-1, 1]) b.add(M.cuerda, tube(smooth([[s * 0.24, 0.26, -0.08], [s * 0.28, 0.35, -0.04], [s * 0.28, 0.35, 0.04], [s * 0.24, 0.26, 0.08]], 5), 0.013, 4)); if (ff) { for (let i = 0; i < 6; i++) fruit(b, sin(i * TAU / 6) * 0.135, 0.255 + R() * 0.015, cos(i * TAU / 6) * 0.135, 0.078); fruit(b, 0.01, 0.325, 0.01, 0.08); } b.ud.body = { shape: 'cyl', size: [0.26, 0.28], mass: 4 }; return b.group('cesta'); };
  const potShape = {
    cantaro: [[0, 0], [0.085, 0], [0.09, 0.02], [0.15, 0.13], [0.165, 0.22], [0.14, 0.31], [0.07, 0.375], [0.052, 0.41], [0.055, 0.45], [0.075, 0.475], [0.06, 0.475], [0.04, 0.44], [0, 0.4]],
    botijo: [[0, 0], [0.075, 0], [0.07, 0.02], [0.13, 0.09], [0.145, 0.155], [0.125, 0.215], [0.06, 0.255], [0.022, 0.265], [0, 0.27]],
    lebrillo: [[0, 0], [0.13, 0], [0.24, 0.13], [0.265, 0.135], [0.265, 0.155], [0.235, 0.152], [0.13, 0.025], [0, 0.02]],
    tinaja: [[0, 0], [0.2, 0], [0.22, 0.03], [0.4, 0.38], [0.47, 0.72], [0.43, 1.02], [0.29, 1.22], [0.25, 1.27], [0.3, 1.32], [0.3, 1.36], [0.22, 1.35], [0.2, 1.24], [0, 1.15]],
  };
  const pottery = (b, kind, x, y, z, s, ry, mat, seg = 12) => b.at(x, y, z, 0, ry, 0, s, () => {
    if (PZ[kind] && mat === CLAY) { const g = PZ[kind].clone(), k = 0.9 + 0.1 * sin(x * 7 + z * 5 + ry * 3), C = g.attributes.color; for (let i = 0; i < C.count; i++) C.setXYZ(i, 0.92 * k, 0.76 * k, 0.66 * k); b.add(M.enseres, g); return; }   // no two of the same firing
    const pr = potShape[kind]; b.add(mat, lathe(pr, seg));
    if (kind === 'cantaro') b.add(mat, tube(smooth([[0, 0.43, 0.052], [0, 0.44, 0.13], [0, 0.36, 0.165], [0, 0.27, 0.152]], 5), 0.015, 4, { cap: true }));
    if (kind === 'botijo') { b.add(mat, tube(smooth([[0, 0.2, -0.105], [0, 0.32, -0.06], [0, 0.335, 0.03], [0, 0.215, 0.105]], 6), 0.014, 4)); b.add(mat, lathe([[0.026, 0], [0.018, 0.05], [0.027, 0.07], [0.014, 0.07]], 6), 0, 0.215, 0.09, 0.9); b.add(mat, lathe([[0.02, 0], [0.009, 0.075], [0, 0.075]], 5), 0, 0.225, -0.07, -0.65); }
    if (kind === 'lebrillo') { const g = lathe([[0.232, 0.149], [0.129, 0.028], [0, 0.0225]], seg); b.add(GE(), inCell(uvXY(g, 0.47, 0.47, 0.5, 0.5, 'xz'), 4)); }
  });
  P.cantaro = ({ kind = 'cantaro', seed = 1 } = {}) => { const b = new Build(), R = rng(seed), s = kind === 'tinaja' ? 1 : R.r(0.92, 1.12); pottery(b, kind, 0, 0, 0, s, seed * 1.3, kind === 'tinaja' || kind === 'cantaro' ? CLAY : R() < 0.5 ? M.ceramica : CLAY, kind === 'tinaja' ? 14 : 12);
    if (kind === 'tinaja') { if (!M.piezas) b.add(M.cuerda, torus(0.262, 0.016, 14, 4, 'xz'), 0, 1.245, 0); b.col(0.8, 1.35, 0.8, 0, 0.675, 0); } else { const [r, h] = { cantaro: [0.165, 0.475], botijo: [0.145, 0.33], lebrillo: [0.265, 0.155] }[kind]; b.ud.body = { shape: 'cyl', size: [r * s, h * s], mass: 3 }; if (kind === 'cantaro') b.add(M.azulejoA, PZ.cantaro ? lathe([[0.152, 0.128], [0.1672, 0.185], [0.1692, 0.21], [0.1682, 0.238]], 20) : lathe([[0.152, 0.13], [0.1665, 0.2], [0.1675, 0.22], [0.166, 0.235]], 12), 0, 0, 0, 0, seed * 1.3, 0, s); } return b.group(kind); };
  P.silla = ({ seed = 1 } = {}) => {
    const b = new Build(), t = ['green', 'red', 'navy', 'mustard'][floor(seed) % 4], A = (p, q, r = 0.015, s = 4) => b.add(GE(), tint(rod(p, q, r, s, true), t)), w = 0.19, d = 0.18;
    if (PZ.silla) { b.add(M.enseres, tintPiece(PZ.silla, [0x3f7a4c, 0xa8382c, 0x2f4f86, 0xc08a2c][floor(seed) % 4])); b.col(0.42, 0.47, 0.42, 0, 0.235, 0); b.ud.anchors.seat = [0, 0.46, 0]; return b.group('silla'); }
    for (const s of [-1, 1]) { A([s * w, 0, d], [s * w, 0.47, d], 0.018); A([s * w * 0.92, 0, -d - 0.02], [s * w * 0.95, 0.45, -d], 0.018); A([s * w * 0.95, 0.44, -d], [s * w * 0.95, 0.94, -d - 0.07], 0.018); A([s * w, 0.18, d], [s * w * 0.93, 0.18, -d], 0.01, 3); A([s * w, 0.3, d], [s * w * 0.93, 0.3, -d], 0.01, 3); }
    A([-w, 0.24, d], [w, 0.24, d], 0.011, 3); A([-w, 0.33, d], [w, 0.33, d], 0.011, 3); for (const [y, h] of [[0.6, 0.05], [0.72, 0.05], [0.86, 0.09]]) b.add(GE(), tint(box(w * 1.86, h, 0.014), t), 0, y, -d - (y - 0.45) * 0.14, -0.14); flowerDot(b, 0, 0.86, -d - 0.048);
    const g = sheet(4, 4, (u, v) => [(u - 0.5) * 0.41, 0.462 - 0.022 * sin(PI * u) * sin(PI * v), (0.5 - v) * 0.4], 0.41, 0.4); b.add(M.cuerda, g); for (let i = 0; i < 4; i++) b.at(0, 0, 0, 0, i * PI / 2, 0, 1, () => b.add(M.cuerda, tube([[-0.2, 0.452, 0.193], [0.2, 0.452, 0.193]], 0.016, 4))); b.col(0.42, 0.47, 0.42, 0, 0.235, 0); b.ud.anchors.seat = [0, 0.46, 0]; return b.group('silla');
  };
  const flowerDot = (b, x, y, z) => { for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; b.add(GE(), tint(plate([[0, 0], [0.012, 0.012], [0.024, 0], [0.012, -0.012]], 0), i ? 'white' : 'pink'), x, y, z + 0.008, -0.14, 0, a); } };
  P.mesa = ({ r = 0.45 } = {}) => { const b = new Build(); if (!piece(b, 'mesa', 0, 0, 0, 0, 0, 0, [r / 0.45, 1, r / 0.45])) { b.add(M.marmol, lathe([[0, 0.715], [r - 0.02, 0.715], [r, 0.722], [r, 0.74], [r - 0.006, 0.746], [0, 0.746]], 20)); b.add(M.oro, lathe([[r + 0.001, 0.718], [r + 0.004, 0.72], [r + 0.004, 0.736], [r + 0.001, 0.738]], 20)); b.add(M.hierro, lathe([[0.05, 0.05], [0.025, 0.12], [0.022, 0.3], [0.038, 0.34], [0.022, 0.38], [0.022, 0.62], [0.09, 0.71]], 7)); for (let i = 0; i < 3; i++) b.at(0, 0, 0, 0, i * TAU / 3, 0, 1, () => b.add(M.hierro, tube(smooth([[0, 0.2, 0.015], [0, 0.17, 0.13], [0, 0.06, 0.22], [0, 0.015, 0.31]], 5), 0.017, 4, { cap: true }))); } b.col(r * 1.7, 0.75, r * 1.7, 0, 0.375, 0); b.ud.anchors.top = [0, 0.746, 0]; return b.group('mesa'); };

  // ---------------- cloth
  const garment = (b, kind, x, y, cell, R, isTint) => { // hung from y, in the plane z = 0
    const O = { shirt: [[-0.3, -0.1], [-0.2, 0], [0.2, 0], [0.3, -0.1], [0.42, -0.42], [0.31, -0.47], [0.22, -0.2], [0.23, -0.68], [0, -0.7], [-0.23, -0.68], [-0.22, -0.2], [-0.31, -0.47], [-0.42, -0.42]], trousers: [[-0.2, 0], [0.2, 0], [0.24, -0.5], [0.23, -0.98], [0.06, -0.98], [0, -0.38], [-0.06, -0.98], [-0.23, -0.98], [-0.24, -0.5]], sock: [[-0.05, 0], [0.05, 0], [0.05, -0.22], [0.13, -0.27], [0.12, -0.33], [0, -0.33], [-0.05, -0.26]], dress: [[-0.17, 0], [0.17, 0], [0.15, -0.3], [0.24, -0.62], [0.36, -0.68], [0.32, -0.76], [0.45, -0.98], [0.15, -1.03], [-0.15, -1.0], [-0.45, -1.03], [-0.32, -0.76], [-0.36, -0.68], [-0.24, -0.62], [-0.15, -0.3]] }[kind];
    let g; if (!O) { const w = 1.15, h = 1.0, f = R() * 6; g = sheet(8, 4, (u, v) => [(u - 0.5) * w, -(1 - v) * h - 0.05 * sin(PI * u) , 0.05 * sin(u * 13 + f) * (1.1 - v)]); } else { g = plate(O, 0); uvXY(g, 1.1, 1.1, 0.5, 0.98); const f = R() * 6; deform(g, v => { v.z = 0.045 * sin(v.x * 8 + v.y * 5 + f) * min(1, -v.y * 3); }); }
    b.add(GE(), isTint ? tint(g, cell) : inCell(g, cell), x, y, 0); if (kind === 'dress') for (const [yy, w] of [[-0.68, 0.7], [-1.0, 0.88]]) b.add(GE(), tint(sheet(8, 1, (u, v) => [(u - 0.5) * w, yy + (v - 0.5) * 0.09 + 0.012 * sin(u * 25), 0.03 + 0.03 * sin(u * 25)]), 'white'), x, y, 0);
    for (const s of kind === 'sock' ? [0] : [-1, 1]) b.add(M.maderaClara, box(0.012, 0.07, 0.016), x + s * (O ? 0.15 : 0.5), y + 0.005, 0);
  };
  /** The wheel of a cart, its axle along Z: ten turned spokes, felloes with their joints, an iron tyre, a hub with its rings. High and ultra only. */
  P.rueda = ({ r = 0.46, w = 0.07 } = {}) => { const b = new Build(), W = new Malla(4096), C = new Malla(2048), H = new Malla(2048), n = 60, ring = q => Array.from({ length: n + 1 }, (_, i) => { const a = i / n * TAU; return [cos(a) * q, sin(a) * q, 0]; });
    fineTube(W, ring(r - 0.052), 0.034, w * 0.42, 10, { closed: true }); fineTube(H, ring(r - 0.012), 0.0105, w * 0.5, 8, { closed: true }); for (let i = 0; i < 5; i++) { const a = (i + 0.5) / 5 * TAU; for (const s of [-1, 1]) stampBolt(H, cos(a) * (r - 0.05), sin(a) * (r - 0.05), s * w * 0.42, s); }
    for (let i = 0; i < 10; i++) { const a = i / 10 * TAU, c = cos(a), s = sin(a), z = (i % 2 - 0.5) * 0.012; fineTube(C, Array.from({ length: 9 }, (_, k) => { const t = k / 8; return [c * lerp(0.05, r - 0.06, t), s * lerp(0.05, r - 0.06, t), z * (1 - t)]; }), 0.019, 0.015, 8, { taper: t => 1 - 0.34 * sin(PI * min(1, t * 1.05)) ** 2 + (t < 0.15 ? 0.25 : 0), caps: false }); }
    b.add(M.madera, W.geometry()); b.add(M.maderaClara, C.geometry()); b.add(M.madera, lathe([[0, -0.115], [0.036, -0.115], [0.046, -0.105], [0.052, -0.075], [0.066, -0.045], [0.074, 0], [0.066, 0.045], [0.052, 0.075], [0.046, 0.105], [0.036, 0.115], [0, 0.115]], 22), 0, 0, 0, PI / 2); for (const s of [-1, 1]) { b.add(M.hierro, torus(0.0535, 0.0065, 26, 6), 0, 0, s * 0.082); b.add(M.hierro, torus(0.0665, 0.006, 26, 6), 0, 0, s * 0.05); b.add(M.hierro, lathe([[0, 0], [0.024, 0], [0.026, 0.006], [0.022, 0.026], [0.012, 0.032], [0, 0.033]], 14), 0, 0, s * 0.112, s * PI / 2); }
    b.add(M.hierro, H.geometry()); return b.group('rueda'); };
  const stampBolt = (g, x, y, z, s) => { const b = g.nv, k = 8; g.room(k + 1, k * 3); g.v(x, y, z + s * 0.006, 0, 0, s, x, y); for (let i = 0; i < k; i++) { const a = i / k * TAU; g.v(x + cos(a) * 0.011, y + sin(a) * 0.011, z - s * 0.002, cos(a), sin(a), s * 0.6, x, y); } for (let i = 0; i < k; i++) if (s > 0) g.t(b, b + 1 + i, b + 1 + (i + 1) % k); else g.t(b, b + 1 + (i + 1) % k, b + 1 + i); };
  /** The body of a handcart: bed at 0.62, 2.1 long (X) and 1.1 wide, its shafts to +X, the axle at x = -0.25. High and ultra only; its outer sizes are those of the plain one in js/districts/triana.js. */
  P.carreta = () => { const b = new Build(), I = new Malla(2048), S = new Malla(2048);
    for (let i = 0; i < 6; i++) b.add(M.madera, box(2.1 - (i % 3) * 0.012, 0.034, 0.176), 0, 0.683 - (i % 2) * 0.003, -0.458 + i * 0.1832); for (const x of [-0.8, -0.25, 0.3, 0.85]) b.add(M.madera, box(0.09, 0.06, 1.06), x, 0.637, 0);
    for (const z of [-0.52, 0.52]) { fineTube(S, flow([[-1.12, 0.585, z], [0.2, 0.585, z], [1.1, 0.585, z], [1.65, 0.6, z * 0.97], [2.14, 0.575, z * 0.94]], 5), 0.042, 0.042, 12, { taper: t => t < 0.62 ? 1.08 : 1.08 - (t - 0.62) * 1.1 }); for (let k = 0; k < 3; k++) b.add(k === 2 ? M.madera : M.maderaClara, box(2.02 - (k === 1 ? 0.02 : 0), 0.098, 0.024), 0, 0.768 + k * 0.112, z); for (const x of [-0.86, -0.3, 0.27, 0.84]) { b.add(M.madera, box(0.05, 0.4, 0.035), x, 0.87, z + Math.sign(z) * 0.028); for (let k = 0; k < 3; k++) stampBolt(I, x, 0.768 + k * 0.112, z + Math.sign(z) * 0.047, Math.sign(z)); } for (let i = 0; i < 7; i++) fineTube(S, Array.from({ length: 13 }, (_, k) => { const a = k / 12 * TAU, x = 1.86 + i * 0.026; return [x, 0.586 + cos(a) * 0.034, z * 0.952 + sin(a) * 0.034]; }), 0.012, 0.012, 5, { up: [1, 0, 0], closed: true }); }
    for (const x of [-1, 1]) for (let k = 0; k < 3; k++) b.add(k === 2 ? M.madera : M.maderaClara, box(0.024, 0.098, 1.04), x, 0.768 + k * 0.112, 0); for (const x of [-1, 1]) for (const z of [-1, 1]) { for (const y of [0.76, 0.99]) { b.add(M.hierro, box(0.16, 0.03, 0.006), x * 0.945, y, z * 0.536); b.add(M.hierro, box(0.006, 0.03, 0.14), x * 1.015, y, z * 0.468); stampBolt(I, x * 0.9, y, z * 0.54, z); } }
    for (const z of [-0.4, 0.4]) b.add(M.madera, lathe([[0, 0], [0.026, 0], [0.034, 0.02], [0.03, 0.08], [0.042, 0.3], [0.036, 0.5], [0.044, 0.6]], 12), 0.95, 0, z); b.add(M.madera, box(0.11, 0.11, 1.16), -0.25, 0.5, 0); b.add(M.hierro, rod([-0.25, 0.46, -0.78], [-0.25, 0.46, 0.78], 0.024, 12, true));
    b.add(M.madera, S.geometry()); b.add(M.hierro, I.geometry()); return b.group('carreta'); };
  P.tendedero = ({ len = 4, seed = 1 } = {}) => { // origin: the middle of the line's ends, clothes hang below
    const b = new Build(), R = rng(seed), sag = 0.05 * len, Y = x => -sag * (1 - (2 * x / len) ** 2); b.add(M.cuerda, tube(Array.from({ length: 9 }, (_, i) => { const x = (i / 8 - 0.5) * len; return [x, Y(x), 0]; }), 0.006, 3)); const W = { sheet: 1.25, shirt: 0.8, trousers: 0.55, sock: 0.2, dress: 0.95 }, kinds = ['shirt', 'sheet', 'dress', 'sock', 'sock', 'trousers', 'shirt', 'sheet', 'dress']; let x = -len / 2 + 0.2, k = R.i(5); while (x < len / 2 - 0.3) { const q = kinds[k++ % 9]; if (x + W[q] > len / 2 - 0.1) { if (W[q] <= 0.2) break; if (k > 40) break; if (x + 0.2 > len / 2 - 0.1) break; continue; } const c = { sheet: [R() < 0.6 ? G_.linen : G_.stripe + 3, 0], shirt: R() < 0.5 ? [G_.stripe + R.i(4), 0] : ['white', 1], trousers: [R.pick(['navy', 'brown', 'grey']), 1], sock: [R.pick(['red', 'mustard', 'sky']), 1], dress: R() < 0.15 ? [G_.dots + R.i(2), 0] : [R.pick(['plum', 'aqua', 'mustard', 'green', 'navy']), 1] }[q]; garment(b, q, x + W[q] / 2, Y(x + W[q] / 2) - 0.01, c[0], R, c[1]); x += W[q] + R.r(0, 0.1); }
    return b.group('tendedero');
  };
  // A rope from p to q that hangs s metres, laid of three strands when it is seen from near.
  const rope = (p, q, s, r, n = 8) => { const g = new Malla(256), P = Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return [lerp(p[0], q[0], t), lerp(p[1], q[1], t) - s * 4 * t * (1 - t), lerp(p[2], q[2], t)]; }); fineTube(g, P, r, r, 7, { up: [0, 1, 0.01] }); return g.geometry(); };
  P.toldoCalle = ({ len = 10, width = 4, y = 6, seed = 1 } = {}) => { // the street runs along Z
    const b = new Build(), R = rng(seed), n = max(1, round(len / 2.5)), L = len / n; for (let i = 0; i < n; i++) { const z0 = -len / 2 + i * L + 0.12, l = L - 0.24, s = R.r(0.28, 0.45), dy = R.r(-0.12, 0.12), sk = R.r(-0.12, 0.12), W = width - 0.7; b.add(GE(), inCell(sheet(5, 4, (u, v) => [(u - 0.5) * W * (1 - 0.1 * sin(PI * v)), y + dy + sk * (u - 0.5) - s * sin(PI * v) * (0.55 + 0.45 * sin(PI * u)) - 0.1 * sin(PI * u), z0 + (1 - v) * l * (1 - 0) + 0.1 * sin(PI * u) * (v - 0.5)], 1, 1), G_.linen)); if (fine()) { const g = new Malla(256), H = (u, v) => [(u - 0.5) * W * (1 - 0.1 * sin(PI * v)), y + dy + sk * (u - 0.5) - s * sin(PI * v) * (0.55 + 0.45 * sin(PI * u)) - 0.1 * sin(PI * u), z0 + (1 - v) * l + 0.1 * sin(PI * u) * (v - 0.5)], T = f => Array.from({ length: 13 }, (_, i) => f(i / 12)); for (const E of [T(t => H(t, 0)), T(t => H(t, 1)), T(t => H(0, t)), T(t => H(1, t))]) fineTube(g, E, 0.012, 0.012, 5, { up: [0, 1, 0.01] }); b.add(M.cuerda, g.geometry()); for (const v of [0, 1]) for (const q of [-1, 1]) { const E = H(q < 0 ? 0 : 1, v); b.add(M.cuerda, rope([q * width / 2, y + dy + 0.18, E[2]], E, 0.03, 0.009, 5)); b.add(M.hierro, torus(0.028, 0.006, 8, 4, 'yz'), E[0], E[1], E[2]); } } // a hem with a cord in it, rings and hanging ties
      else for (const z of [z0, z0 + l]) for (const q of [-1, 1]) b.add(M.cuerda, rod([q * width / 2, y + dy + 0.18, z], [q * W / 2, y + dy + sk * q / 2, z], 0.011, 3)); }
    for (const q of [-1, 1]) b.add(M.cuerda, fine() ? rope([q * width / 2, y + 0.24, -len / 2], [q * width / 2, y + 0.24, len / 2], 0.012 * len, 0.012, 16) : rod([q * width / 2, y + 0.18, -len / 2], [q * width / 2, y + 0.18, len / 2], 0.012, 3)); return b.group('toldoCalle');
  };

  // ---------------- the Thursday market
  const KINDS = ['llaves', 'ceramica', 'perdidos', 'telas', 'fruta', 'antiguedades', 'afilador'], TOP = 0.86;
  const dish = (b, i, r, x, y, z, rx, ry, seg = 10) => { const g = lathe(seg < 10 ? [[r, r * 0.17], [r * 0.62, r * 0.06], [0, r * 0.05]] : [[r * 0.45, 0], [r, r * 0.17], [r * 0.62, r * 0.06], [0, r * 0.05]], seg); b.add(GE(), inCell(uvXY(g, r * 2.02, r * 2.02, 0.5, 0.5, 'xz'), i % 8), x, y, z, rx, ry); };
  const quad = (w, h) => sheet(1, 1, (u, v) => [(u - 0.5) * w, (v - 0.5) * h, 0]);
  const picture = (b, i, w, h, x, y, z, rx = 0, ry = 0) => { b.add(M.madera, box(w, h, 0.022, { skip: 'Z' }), x, y, z, rx, ry); b.at(x, y, z, rx, ry, 0, 1, () => b.add(GE(), inCell(quad(w, h), i), 0, 0, 0.0112)); };
  const goods = {
    llaves(b, R) {
      const one = (k, l) => { if (!fine()) return keyCard(k, l); const g = memo('llave' + k % 8 + Q.detail, () => keyGeo(k, 0.25, { bow: 11, sides: 5 })).clone(), s = l * 3.92; g.scale(s, s, s); return g; }, metal = k => fine() ? k % 4 === 1 ? M.bronce : k % 4 === 3 ? M.oro : M.hierro : KE();
      const row = (n, x0, x1, y, z0, z1, l0, l1, ry = 0) => { for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; const k = R.i(8); b.add(metal(k + i), one(k, R.r(l0, l1)), lerp(x0, x1, t) + R.r(-0.01, 0.01), y, lerp(z0, z1, t) + R.r(-0.025, 0.025), R.r(-0.06, 0.06), ry + R.r(-0.7, 0.7), R.r(-0.07, 0.07)); } };
      b.add(GE(), tint(sheet(12, 1, (u, v) => [(u - 0.5) * 2.3, lerp(0.9, 2.55, v), -0.755 + 0.012 * sin(u * 40)]), 'cream')); for (const [y, n] of [[2.3, 40], [1.97, 42], [1.64, 42], [1.31, 38]]) { b.add(M.hierro, rod([-1.14, y + 0.01, -0.72], [1.14, y + 0.01, -0.72], 0.008, 3)); row(n, -1.1, 1.1, y, -0.72, -0.72, 0.22, 0.34); }
      for (const s of [-1, 1]) { b.add(M.hierro, rod([s * 1.16, 2.1, -0.7], [s * 1.16, 2.1, 0.66], 0.008, 3)); row(20, s * 1.16, s * 1.16, 2.09, -0.6, 0.58, 0.17, 0.32, PI / 2); }
      row(32, -1.1, 1.1, 2.2, 0.64, 0.64, 0.14, 0.27); b.add(M.hierro, rod([-1.17, 2.21, 0.64], [1.17, 2.21, 0.64], 0.008, 3));
      for (const x of [-0.72, 0.05, 0.75]) { crateTray(b, x, TOP, 0.2, 0.58, 0.44); b.add(GE(), tint(box(0.55, 0.002, 0.42, { skip: 'yxXzZ' }), 'cream'), x, TOP + 0.037, 0.2); for (let i = 0; i < 22; i++) { const k = R.i(8); b.add(metal(k + i), one(k, R.r(0.17, 0.25)), x + R.r(-0.2, 0.2), TOP + 0.044 + i * 0.002, 0.2 + R.r(-0.1, 0.14), -PI / 2 + R.r(-0.05, 0.05), R() * TAU, 0); } }
      for (const [x, y, r] of [[-0.45, 2.12, 0.15], [0.5, 2.12, 0.13]]) { b.add(M.hierro, rod([x, 2.42, 0.35], [x, y - 0.01, 0.35], 0.005, 3)); b.add(M.hierro, torus(r, 0.009, 14, 3), x, y - r, 0.35); for (let i = 0; i < 11; i++) { const a = -PI / 2 + (i - 5) * 0.23, p = [x + cos(a) * r, y - r + sin(a) * r + 0.01, 0.35 + (i % 2) * 0.012, 0, (i - 5) * 0.16, (i - 5) * 0.08]; if (i % 3 === 2) b.add(i % 2 ? M.bronce : M.hierro, keyGeo(i + 1, 0.22, { bow: 7 }), ...p); else b.add(metal(i), one(i, 0.24), ...p); } }
      b.add(M.oro, keyGeo(3, 0.62, { bow: 16, sides: 5 }), 0, 3.12, 0.62); b.add(M.hierro, rod([0, 2.3, 0.62], [0, 2.56, 0.62], 0.02, 4));
    },
    ceramica(b, R) {
      for (let r = 0; r < 2; r++) { const y = 1.2 + r * 0.42; b.add(M.maderaClara, box(2.2, 0.025, 0.16), 0, y - 0.03, -0.72); for (let i = 0; i < 6; i++) dish(b, R.i(8), R.r(0.14, 0.17), -0.92 + i * 0.37, y + 0.145, -0.76, PI / 2 - 0.12, 0, 9); }
      for (const [x, z, n] of [[-0.85, 0.36, 7], [-0.5, 0.4, 4], [0.1, 0.42, 9]]) { for (let i = 0; i < n - 1; i++) b.add(M.ceramica, lathe([[0.07, 0], [0.15, 0.021]], 9), x, TOP + i * 0.019, z, 0, i); b.add(M.ceramica, lathe([[0.1, 0], [0.125, n * 0.018]], 9), x, TOP, z); dish(b, R.i(8), 0.155, x, TOP + (n - 1) * 0.019, z, 0, R(), 12); }
      pottery(b, 'cantaro', -0.85, TOP, 0.02, 0.95, 0.6, CLAY, 10); pottery(b, 'cantaro', -0.42, TOP, 0.0, 0.8, 2, M.ceramica, 10); pottery(b, 'botijo', 0.42, TOP, 0.38, 1, 1.2, M.ceramica, 10); pottery(b, 'botijo', 0.12, TOP, 0.02, 0.95, -0.8, CLAY, 9); pottery(b, 'lebrillo', 0.78, TOP + 0.1, 0.12, 1, 0, M.ceramica, 11);
      b.at(0.78, TOP, 0.12, 0, 0, 0, 1, () => b.add(CLAY, lathe([[0.13, 0], [0.13, 0.1]], 8))); pottery(b, 'tinaja', -1.42, 0, 0.75, 0.55, 0, CLAY, 10); pottery(b, 'cantaro', 1.38, 0, 0.8, 1.15, 1, CLAY, 9);
      for (let i = 0; i < 6; i++) b.at(-0.8 + i * 0.32, 0, 0.62, -0.18, 0, 0, 1, () => b.add(GE(), inCell(box(0.2, 0.2, 0.014, { unit: true, skip: 'z' }), G_.tile + i), 0, 0.1, 0.12));
    },
    perdidos(b, R) {
      b.add(M.cuerda, tube([[-1.16, 2.36, 0.6], [-0.5, 2.29, 0.6], [0.5, 2.29, 0.6], [1.16, 2.36, 0.6]], 0.005, 3));
      const GL = [[-0.045, 0], [0.045, 0], [0.048, 0.07], [0.09, 0.1], [0.098, 0.14], [0.078, 0.15], [0.052, 0.125], [0.052, 0.2], [0.03, 0.215], [0.02, 0.16], [0.012, 0.235], [-0.01, 0.235], [-0.014, 0.16], [-0.03, 0.22], [-0.052, 0.205], [-0.055, 0.1]];
      ['red', 'navy', 'mustard', 'pink', 'black', 'olive', 'white'].forEach((t, i) => { const x = -0.95 + i * 0.32, y = 2.3 + 0.045 * (i === 0 || i === 6); b.add(GE(), tint(plate(GL.map(([a, c]) => [a * (i % 2 ? 1.15 : -1.15), -c * 1.15]).map(q => q), 0.018), t), x, y, 0.6, 0, R.r(-0.4, 0.4), R.r(-0.1, 0.1)); });
      for (let r = 0; r < 2; r++) for (let i = 0; i < 6; i++) picture(b, G_.photo + (i * 3 + r) % 8, R.r(0.24, 0.32), R.r(0.28, 0.36), -0.95 + i * 0.38, 1.78 - r * 0.42 + R.r(-0.03, 0.03), -0.7, 0, 0); b.add(M.madera, box(2.3, 1.0, 0.03), 0, 1.58, -0.74);
      for (let i = 0; i < 26; i++) b.add(GE(), inCell(quad(0.085, 0.085), G_.tag), -1.1 + i * 0.088, 2.35 + R.r(-0.03, 0), 0.66 + R.r(-0.02, 0.02), R.r(-0.1, 0.1), R.r(-0.5, 0.5), R.r(-0.25, 0.25));
      b.at(-0.68, TOP, 0.2, 0, 0.18, 0, 1, () => { b.add(GE(), inCell(box(0.6, 0.38, 0.17, { unit: true }), G_.suitcase), 0, 0.19, 0); b.add(M.madera, tube(smooth([[-0.07, 0.38, 0], [-0.05, 0.42, 0], [0.05, 0.42, 0], [0.07, 0.38, 0]], 5), 0.009, 4)); });
      bear(b, -0.6, TOP + 0.385, 0.2, 0.9); // sits on the suitcase
      b.at(-0.16, TOP, 0.4, 0, 0.5, 0, 1, () => shoe(b, 'red')); b.at(0.1, TOP, 0.38, 0, -0.3, 0, 1.45, () => shoe(b, 'brown'));
      b.add(GE(), tint(lathe([[0.19, 0], [0.2, 0.006], [0.1, 0.014], [0.095, 0.1], [0.07, 0.12], [0, 0.105]], 12), 'grey'), 0.3, TOP, 0.12); b.add(GE(), tint(lathe([[0.1, 0.014], [0.0975, 0.04]], 12), 'black'), 0.302, TOP + 0.002, 0.12, 0, 0, 0, 1.02);
      b.add(CLAY, lathe([[0.1, 0], [0.11, 0.05], [0.105, 0.42], [0.12, 0.44], [0.1, 0.44]], 9), 0.86, TOP, 0.12); ['black', 'red', 'green', 'navy', 'plum'].forEach((t, i) => b.at(0.86 + sin(i * 1.3) * 0.05, TOP + 0.05, 0.12 + cos(i * 1.3) * 0.05, cos(i * 1.3) * 0.2, 0, -sin(i * 1.3) * 0.2, 1, () => { b.add(GE(), tint(lathe([[0.008, 0], [0.034, 0.35], [0.028, 0.52], [0.008, 0.56]], 6), t)); b.add(M.maderaClara, tube(smooth([[0, 0.55, 0], [0, 0.72, 0], [0.03, 0.76, 0], [0.06, 0.73, 0], [0.058, 0.7, 0]], 6), 0.01, 4)); }));
      for (let i = 0; i < 4; i++) picture(b, G_.photo + i * 2 + 1, 0.16, 0.2, 0.36 + (i % 4) * 0.13, TOP + 0.1, 0.42 - (i % 2) * 0.1, -0.3, R.r(-0.4, 0.4));
      b.at(1.5, 0.28, 0.95, 0.0, 0.4, 0, 1, () => umbrella(b, 'red')); b.at(-1.25, 0, 0.75, 0, 0.5, 0, 1, () => b.add(GE(), inCell(box(0.7, 0.45, 0.2, { unit: true }), G_.suitcase), 0, 0.225, 0));
    },
    telas(b, R) {
      b.add(M.maderaClara, rod([-1.18, 2.3, -0.68], [1.18, 2.3, -0.68], 0.016, 4)); [0, 2, 1].forEach((c, i) => shawl(b, c, -0.76 + i * 0.76, 2.29, -0.66, 0.72, 1.15, c === 0 ? 1 : 0, R));
      for (const s of [-1, 1]) shawl(b, s > 0 ? 3 : 5, s * 1.18, 2.08, 0.05, 0.85, 0.8, 0, R, PI / 2); b.add(M.maderaClara, rod([-1.18, 2.1, -0.75], [-1.18, 2.1, 0.68], 0.014, 4)); b.add(M.maderaClara, rod([1.18, 2.1, -0.75], [1.18, 2.1, 0.68], 0.014, 4));
      const col = [G_.stripe, 'red', G_.stripe + 1, 'plum', G_.dots, 'mustard', G_.stripe + 4, 'aqua', G_.dots + 1, 'green']; const bolt = (x, y, z, ry, i, l) => b.at(x, y, z, 0, ry, 0, 1, () => { const g = lathe([[0.03, 0], [0.062, 0.0], [0.062, l], [0.03, l]], 9); { const U = g.attributes.uv; for (let k = 0; k < U.count; k++) U.setXY(k, (U.getX(k) / 0.39) % 1.001, U.getY(k) / l); } b.add(GE(), typeof col[i % 10] === 'string' ? tint(g, col[i % 10]) : inCell(g, col[i % 10]), 0, 0.062, -l / 2, PI / 2); b.add(M.maderaClara, lathe([[0, -0.02], [0.03, -0.02], [0.03, 0.02]], 6), 0, 0.062, -l / 2, PI / 2); b.add(M.maderaClara, lathe([[0.03, 0], [0.03, 0.02], [0, 0.02]], 6), 0, 0.062, l / 2, PI / 2); });
      for (let r = 0; r < 3; r++) for (let i = 0; i < 5 - r; i++) bolt(0.5 + (i + r * 0.5) * 0.126, TOP + r * 0.108, 0.13, R.r(-0.03, 0.03), i * 3 + r * 4, 0.7);
      for (const [x, z, n] of [[-0.86, 0.33, 7], [-0.5, 0.33, 5], [-0.14, 0.33, 8], [-0.86, -0.02, 9], [-0.5, -0.02, 8], [-0.14, -0.02, 10], [0.2, 0.35, 4]]) for (let i = 0; i < n; i++) { const c = R.i(16), g = softBox(0.31, 0.034, 0.28); b.add(GE(), c < 8 ? inCell(g, G_.cloth + c) : tint(g, R.i(16)), x + R.r(-0.01, 0.01), TOP + 0.018 + i * 0.035, z, 0, R.r(-0.08, 0.08)); }
      for (const [x, c] of [[-0.76, 7], [0.76, 6]]) { const w = 0.5; b.add(GE(), inCell(sheet(4, 4, (u, v) => { const t = (1 - v) * 0.75; return t < 0.2 ? [x + (u - 0.5) * w, TOP + 0.012 + (x < 0 ? 0.262 : 0) * 0, 0.4 + t] : [x + (u - 0.5) * w, TOP - (t - 0.2) + 0.012, 0.605 + min(0.055, (t - 0.2) * 0.3) + 0.01 * sin(u * 14)]; }), G_.cloth + c)); fringe(b, x, TOP - 0.54, 0.662, w, 0.14, 0); }
    },
    fruta(b, R) {
      const FR = (b, lemon, x, y, z, r, far) => lemon ? b.add(GE(), tint(ball(r), 'lemon'), x, y, z, R() * 3, R() * 3, 0, [0.85, 0.85, 1.25]) : fruit(b, x, y, z, r, far ? false : 'top');
      const heap = (x, y, z, rx, lemon) => b.at(x, y, z, rx, 0, 0, 1, () => { box5(b, 0.5, 0.17, 0.38); b.add(lemon ? GE() : M.naranja, lemon ? tint(box(0.47, 0.01, 0.35, { skip: 'yxXzZ' }), 'mustard') : box(0.47, 0.01, 0.35, { skip: 'yxXzZ' }), 0, 0.12, 0); const r = lemon ? 0.05 : 0.066, nx = lemon ? 4 : 3, nz = 3; for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) FR(b, lemon, (i - (nx - 1) / 2) * 0.46 / nx + R.r(-0.01, 0.01), 0.155 + R() * 0.02, (j - 1) * 0.115 + R.r(-0.01, 0.01), r); FR(b, lemon, -0.06, 0.225, 0.03, r); FR(b, lemon, 0.08, 0.225, -0.04, r); });
      [0, 0, 1, 0].forEach((l, i) => heap(-0.8 + i * 0.535, TOP + 0.03, 0.34, 0.3, l)); [1].forEach((l, i) => heap(-0.62 + i * 0.6, TOP + 0.19, -0.03, 0.3, l)); b.add(M.madera, box(2.0, 0.16, 0.3, { skip: 'y' }), 0, TOP + 0.08, -0.05);
      b.at(-1.0, 0, 0.95, 0, 0.2, 0, 1, () => { crate(b, 0.5, 0.3, 0.38); for (let i = 0; i < 6; i++) fruit(b, -0.15 + (i % 3) * 0.15, 0.3, -0.08 + (i > 2) * 0.16, 0.075); });
      b.at(0.86, TOP + 0.16, -0.02, 0, 0, 0, 1, () => { b.add(M.oro, lathe([[0.07, 0], [0.02, 0.03], [0.012, 0.36], [0, 0.4]], 7)); b.add(M.oro, rod([-0.17, 0.35, 0], [0.17, 0.33, 0], 0.007, 3)); for (const s of [-1, 1]) { b.add(M.oro, lathe([[0, 0], [0.08, 0.025], [0.075, 0.025], [0, 0.006]], 9), s * 0.17, 0.12 - s * 0.01, 0); for (let k = 0; k < 3; k++) b.add(M.oro, rod([s * 0.17, 0.34 - s * 0.01, 0], [s * 0.17 + sin(k * 2.1) * 0.075, 0.145, cos(k * 2.1) * 0.075], 0.002, 3)); } });
      for (let i = 0; i < 7; i++) { const x = -1.05 + i * 0.35; b.add(M.cuerda, rod([x, 2.33, 0.62], [x, 1.95, 0.62], 0.004, 3)); for (let k = 0; k < 2; k++) FR(b, i % 3 === 1, x + (k ? 0.03 : -0.03), 2.1 - k * 0.12, 0.62, 0.055, 1); card(b, LEAF.bright, V(x, 2.17, 0.64), V(R.r(-0.4, 0.4), 0, 1).normalize(), R() * TAU, 0.24, 0.24, V(0, 0.4, 0.9)); }
    },
    antiguedades(b, R) {
      b.at(-0.66, TOP, 0.1, 0, 0.25, 0, 1, () => { b.add(M.madera, box(0.36, 0.14, 0.36), 0, 0.07, 0); b.add(M.oro, box(0.38, 0.02, 0.38), 0, 0.012, 0); b.add(M.negro, lathe([[0.15, 0.142], [0.15, 0.15], [0, 0.15]], 14)); b.add(GE(), tint(lathe([[0.045, 0.151], [0, 0.151]], 8), 'red')); b.add(M.oro, tube(smooth([[0.02, 0.17, -0.02], [0.05, 0.2, -0.17], [0, 0.34, -0.2], [0, 0.44, -0.1]], 7), t => 0.012 + t * 0.012, 5)); b.add(M.oro, lathe([[0.024, 0], [0.04, 0.12], [0.08, 0.24], [0.165, 0.34], [0.27, 0.4], [0.275, 0.405], [0.165, 0.348], [0.07, 0.24], [0.02, 0.03]], 12, { rmod: s => s % 2 ? 0.95 : 1.03 }), 0, 0.43, -0.12, 1.05); b.add(M.hierro, tube([[0.18, 0.08, 0.05], [0.25, 0.08, 0.05], [0.25, 0.02, 0.05], [0.29, 0.02, 0.05]], 0.006, 3)); });
      const clock = (x, y, z, s, ry) => b.at(x, y, z, 0, ry, 0, s, () => { b.add(M.madera, box(0.3, 0.05, 0.15), 0, 0.025, 0); b.add(M.madera, plate([[-0.12, 0.05], [0.12, 0.05], [0.12, 0.26], [0.08, 0.35], [0, 0.385], [-0.08, 0.35], [-0.12, 0.26]], 0.12)); disc(b, G_.clock, 0.085, 0, 0.21, 0.062); b.add(M.oro, torus(0.09, 0.008, 12, 3), 0, 0.21, 0.063); });
      clock(-0.14, TOP, 0.33, 1, 0.1); clock(0.2, TOP, -0.02, 1.25, -0.15);
      b.at(1.33, 0, 0.5, 0, -0.25, 0, 1, () => { b.add(M.madera, box(0.38, 0.4, 0.26), 0, 0.2, 0); b.add(M.madera, box(0.27, 0.95, 0.2), 0, 0.85, 0); b.add(M.madera, box(0.38, 0.42, 0.26), 0, 1.5, 0); b.add(M.madera, plate([[-0.22, 0], [0.22, 0], [0.12, 0.09], [0, 0.17], [-0.12, 0.09]], 0.28), 0, 1.71, 0); disc(b, G_.clock, 0.155, 0, 1.5, 0.133); b.add(M.negro, box(0.16, 0.72, 0.01), 0, 0.85, 0.1); b.add(M.oro, rod([0, 1.2, 0.108], [0, 0.65, 0.108], 0.006, 3)); b.add(M.oro, lathe([[0, 0], [0.055, 0.008], [0, 0.016]], 10), 0, 0.63, 0.102, PI / 2); });
      const oval = (x, y, z, rx, a, c) => b.at(x, y, z, rx, 0, 0, 1, () => { const p = ringPts(1, 16).map(v => V(v.x * a, v.y * c, 0)); b.add(M.oro, tube(p, 0.026, 5, { closed: true })); b.add(M.plata, plate(p.map(v => [v.x, v.y]), 0), 0, 0, 0.004); b.add(M.oro, lathe([[0, 0], [0.05, 0.03], [0, 0.09]], 5), 0, c + 0.01, 0); }); oval(0.1, 1.85, -0.7, -0.05, 0.27, 0.36);
      b.at(0.74, TOP, 0.14, 0, 0.3, 0, 1, () => { b.add(M.oro, lathe([[0.15, 0], [0.155, 0.03], [0.14, 0.03], [0, 0.028]], 12)); for (let i = 0; i < 11; i++) { const a = i / 11 * TAU; b.add(M.oro, tube([[sin(a) * 0.145, 0.03, cos(a) * 0.145], [sin(a) * 0.145, 0.27, cos(a) * 0.145], [sin(a) * 0.09, 0.37, cos(a) * 0.09], [0, 0.41, 0]], 0.0035, 3)); } b.add(M.oro, torus(0.145, 0.005, 11, 3, 'xz'), 0, 0.27, 0); b.add(M.oro, torus(0.03, 0.005, 8, 3), 0, 0.44, 0); b.add(M.cuerda, rod([-0.06, 0.2, 0], [0.06, 0.2, 0], 0.005, 3)); b.add(GE(), tint(loft([{ y: 0, z: -0.06, rx: 0.004, ry: 0.004 }, { y: 0.004, z: -0.02, rx: 0.018, ry: 0.018 }, { y: 0.012, z: 0.015, rx: 0.02, ry: 0.022 }, { y: 0.03, z: 0.032, rx: 0.014, ry: 0.014 }, { y: 0.028, z: 0.052, rx: 0.002, ry: 0.002 }], 6), 'lemon'), 0, 0.226, 0, -0.5, 0.8); });
      for (const [x, z] of [[0.44, 0.42], [0.55, 0.44]]) { b.add(M.oro, lathe([[0.05, 0], [0.045, 0.012], [0.012, 0.03], [0.018, 0.07], [0.009, 0.1], [0.012, 0.18], [0.03, 0.2], [0.012, 0.2]], 7), x, TOP, z); b.add(M.ceramica, lathe([[0.011, 0.2], [0.01, 0.3], [0, 0.3]], 6), x, TOP, z); }
      b.at(-0.95, TOP, 0.4, 0, 0.1, 0, 1, () => b.add(GE(), inCell(box(0.24, 0.2, 0.15, { unit: true }), G_.books), 0, 0.1, 0)); for (const [i, x, y] of [[1, -0.82, 1.7], [7, -0.46, 1.76], [3, 0.62, 1.75], [2, 0.95, 1.62]]) picture(b, G_.photo + i, 0.28, 0.34, x, y, -0.7); b.add(M.madera, box(2.3, 0.05, 0.03), 0, 1.98, -0.73); b.add(M.madera, box(2.3, 0.05, 0.03), 0, 1.48, -0.73); b.at(-1.3, 0, 0.72, 0, 0.4, 0, 1, () => { b.add(M.madera, box(0.55, 0.34, 0.36), 0, 0.17, 0); b.add(M.madera, tube([[-0.275, 0.34, 0], [0.275, 0.34, 0]], 0.17, 8, { cap: true })); for (const x of [-0.2, 0.2]) b.add(M.oro, box(0.04, 0.34, 0.375), x, 0.17, 0); b.add(M.oro, box(0.08, 0.1, 0.02), 0, 0.32, 0.185); });
    },
    afilador(b, R) {
      b.at(0.05, 0, 0.35, 0, PI / 2 - 0.25, 0, 1, () => bicycle(b)); // the grinder's bicycle, up on its stand
      b.at(-0.0, 0, -0.62, 0, 0, 0, 1, () => { b.add(M.madera, box(2.2, 0.7, 0.03), 0, 1.6, -0.1); for (let i = 0; i < 13; i++) { const x = -1.0 + i * 0.165; if (i % 4 === 3) scissors(b, x, 1.84, -0.06, R.r(0.8, 1.1)); else knife(b, x, 1.9 - (i % 3) * 0.02, -0.07, R.r(0.24, 0.4), i); } for (let i = 0; i < 9; i++) knife(b, -0.95 + i * 0.24, 1.46, -0.07, R.r(0.16, 0.24), i + 3); });
      b.at(1.25, 0, 0.75, 0, -0.4, 0, 1, () => { crate(b, 0.45, 0.4, 0.34); b.add(M.maderaClara, box(0.44, 0.02, 0.33), 0, 0.4, 0); b.add(M.piedra, box(0.24, 0.05, 0.08), -0.04, 0.435, 0.04, 0, 0.3); panflute(b, 0.02, 0.415, -0.09); }); b.at(-1.28, 0, 0.7, 0, 0.5, 0, 1, () => { b.add(M.plata, lathe([[0.12, 0], [0.15, 0.24], [0.155, 0.25], [0.14, 0.24], [0, 0.2]], 10)); ['black', 'plum', 'navy'].forEach((t, i) => b.at(0.03 * i - 0.03, 0.02, 0, 0.1 - i * 0.12, 0, 0.12 - i * 0.12, 1, () => { b.add(GE(), tint(lathe([[0.006, 0.05], [0.032, 0.4], [0.008, 0.6]], 6), t)); b.add(M.maderaClara, rod([0, 0.58, 0], [0, 0.76, 0], 0.01, 4, true)); })); });
    },
  };
  const crateTray = (b, x, y, z, w, d) => { b.add(M.madera, box(w, 0.012, d), x, y + 0.03, z, 0.0); for (const s of [-1, 1]) { b.add(M.maderaClara, box(w, 0.065, 0.014), x, y + 0.033, z + s * d / 2); b.add(M.maderaClara, box(0.014, 0.065, d), x + s * w / 2, y + 0.033, z); } };
  const box5 = (b, w, h, d) => { for (const s of [-1, 1]) { b.add(M.maderaClara, box(w, h * 0.42, 0.014, { skip: 'yxX' }), 0, h * 0.22, s * d / 2); b.add(M.maderaClara, box(w, h * 0.42, 0.014, { skip: 'yxX' }), 0, h * 0.74, s * d / 2); b.add(M.maderaClara, box(0.014, h * 0.94, d, { skip: 'y' }), s * w / 2, h * 0.48, 0); } };
  const disc = (b, cell, r, x, y, z) => b.add(GE(), inCell(uvXY(lathe([[r, 0], [0, 0]], 14), r * 2.3, r * 2.3, 0.5, 0.5, 'xz'), cell), x, y, z, PI / 2);
  const softBox = (w, h, d) => { const g = box(w, h, d, { unit: true, skip: 'y' }); return g; };
  const fringe = (b, x, y, z, w, h, half, ry = 0) => { const n = max(1, round(w / 0.35)); b.at(x, y, z, 0, ry, 0, 1, () => { for (let i = 0; i < n; i++) { const g = sheet(1, 1, (u, v) => [((i + u) / n - 0.5) * w, (v - 1) * h, 0]), U = g.attributes.uv; for (let k = 0; k < 4; k++) U.setY(k, 0.5 * U.getY(k) * 0.98 + 0.01 + (half ? 0 : 0.5)); b.add(HO(), leafCell(g, LEAF.fringe)); } }); };
  const shawl = (b, c, x, y, z, w, h, half, R, ry = 0) => { const f = R() * 6; b.at(x, y, z, 0, ry, 0, 1, () => { b.add(GE(), inCell(sheet(7, 3, (u, v) => [(u - 0.5) * w * (0.86 + 0.14 * (1 - v)), (v - 1) * h, 0.035 * sin(u * 16 + f) * (1.15 - v)]), G_.cloth + c)); fringe(b, 0, -h + 0.01, 0.0, w, 0.24, half); }); };
  const bear = (b, x, y, z, s) => b.at(x, y, z, 0, 0.2, 0, s, () => { const T = (r, d, px, py, pz, t, sc = 1) => b.add(GE(), tint(ball(r, d), t), px, py, pz, 0, 0, 0, sc); T(0.075, 1, 0, 0.075, 0, 'tan', [1, 1.1, 0.9]); T(0.062, 1, 0, 0.2, 0.01, 'tan'); T(0.028, 0, 0, 0.188, 0.062, 'cream'); T(0.01, 0, 0, 0.196, 0.088, 'black'); for (const q of [-1, 1]) { T(0.025, 0, q * 0.047, 0.252, 0, 'tan'); T(0.032, 0, q * 0.055, 0.03, 0.07, 'tan', [1, 1, 1.6]); T(0.026, 0, q * 0.082, 0.1, 0.03, 'tan', [1, 1.8, 1]); T(0.007, 0, q * 0.022, 0.212, 0.066, 'black'); } });
  const shoe = (b, t) => { b.add(GE(), tint(loft([{ y: 0.05, z: -0.075, rx: 0.018, ry: 0.035 }, { y: 0.052, z: -0.06, rx: 0.03, ry: 0.044, e: 3 }, { y: 0.045, z: -0.01, rx: 0.029, ry: 0.038, e: 3 }, { y: 0.032, z: 0.03, rx: 0.034, ry: 0.024, e: 2.6 }, { y: 0.026, z: 0.07, rx: 0.031, ry: 0.018 }, { y: 0.022, z: 0.09, rx: 0.014, ry: 0.01 }], 8), t)); b.add(GE(), tint(box(0.062, 0.012, 0.165), 'cream'), 0, 0.006, 0.005); b.add(GE(), tint(lathe([[0.024, 0], [0, 0.001]], 8), 'black'), 0, 0.0945, -0.04); b.add(GE(), tint(box(0.07, 0.014, 0.018), 'cream'), 0, 0.068, 0.008, 0.5); };
  const umbrella = (b, t) => { const n = 8, g = lathe([[0.5, 0], [0.4, 0.13], [0.22, 0.22], [0, 0.26]], n, { rmod: s => 1 }); b.at(0, 0, 0, -2.0, 0, 0, 1, () => { b.add(GE(), tint(g, t), 0, 0, 0); for (let i = 0; i < n; i++) { const a = i / n * TAU; b.add(M.hierro, rod([0, 0.08, 0], [sin(a) * 0.4, 0.122, cos(a) * 0.4], 0.004, 3)); } b.add(M.hierro, rod([0, 0.32, 0], [0, -0.4, 0], 0.008, 4)); b.add(M.maderaClara, tube(smooth([[0, -0.38, 0], [0, -0.52, 0], [0.035, -0.56, 0], [0.07, -0.52, 0]], 6), 0.013, 4)); }); };
  const knife = (b, x, y, z, l, i) => b.at(x, y, z, 0, 0, 0, 1, () => { b.add(M.plata, plate([[-0.016, 0], [0.016, 0], [0.018, -l * 0.7], [-0.012, -l], [-0.017, -l * 0.95]], 0), 0, 0, 0.012); b.add(i % 2 ? M.madera : M.maderaClara, box(0.026, 0.11, 0.018), 0, 0.05, 0.012); });
  const scissors = (b, x, y, z, s) => b.at(x, y, z + 0.01, 0, 0, 0, s, () => { for (const q of [-1, 1]) { b.add(M.plata, plate([[-0.011, 0], [0.011, 0], [0.002, -0.17]], 0.005), 0, 0, q * 0.003, 0, 0, q * 0.14); b.add(M.negro, torus(0.026, 0.006, 8, 3), q * 0.032, 0.07, 0, 0, 0, 0, [0.85, 1.25, 1]); b.add(M.plata, rod([0, 0, 0], [q * 0.018, 0.045, 0], 0.006, 3)); } });
  const panflute = (b, x, y, z) => b.at(x, y, z, 0, 0.4, 0, 1, () => { for (let i = 0; i < 8; i++) b.add(M.maderaClara, rod([-0.06 + i * 0.017, 0.01, 0.05], [-0.06 + i * 0.017, 0.01, -0.02 - i * 0.007], 0.0085, 4, true)); b.add(M.cuerda, box(0.15, 0.022, 0.014), 0, 0.01, 0.02); });
  const bicycle = b => { // faces +Z
    const R = 0.34, zr = -0.52, zf = 0.55, y = R + 0.05, T = (p, q, r = 0.015) => b.add(GE(), tint(rod(p, q, r, 5), 'green'));
    for (const z of [zr, zf]) { b.add(M.negro, torus(R, 0.02, 20, 4, 'yz'), 0, y, z); b.add(M.plata, torus(R - 0.028, 0.008, 14, 3, 'yz'), 0, y, z); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; b.add(M.plata, rod([(i % 2) * 0.03 - 0.015, y, z], [0, y + cos(a) * (R - 0.03), z + sin(a) * (R - 0.03)], 0.0022, 3)); } b.add(M.plata, rod([-0.05, y, z], [0.05, y, z], 0.016, 5, true)); b.add(GE(), tint(sheet(1, 7, (u, v) => { const a = lerp(-1.5, 1.2, v) - (z < 0 ? 0.1 : -0.1); return [(u - 0.5) * 0.06, y + cos(a) * (R + 0.04), z + sin(a) * (R + 0.04)]; }), 'green')); }
    const bb = [0, y - 0.05, -0.05], st = [0, y + 0.42, -0.2], ht = [0, y + 0.48, 0.36], hb = [0, y + 0.36, 0.4]; T(bb, st); T(st, ht); T(bb, hb); T(ht, hb, 0.02); for (const s of [-1, 1]) { T([s * 0.035, y, zr], bb, 0.009); T([s * 0.035, y, zr], st, 0.009); T([s * 0.03, y, zf], hb, 0.011); b.add(M.hierro, rod([s * 0.2, 0, zr - 0.1], [s * 0.04, y, zr], 0.013, 4)); } b.add(M.hierro, rod([-0.2, 0.012, zr - 0.1], [0.2, 0.012, zr - 0.1], 0.013, 4));
    b.add(M.madera, loft([{ y: 0, z: -0.14, rx: 0.08, ry: 0.025 }, { y: 0, z: -0.06, rx: 0.085, ry: 0.03 }, { y: 0, z: 0.06, rx: 0.035, ry: 0.024 }, { y: -0.005, z: 0.14, rx: 0.018, ry: 0.015 }], 8), 0, y + 0.55, -0.22); T(st, [0, y + 0.54, -0.24], 0.012);
    b.add(M.plata, tube(smooth([[-0.28, y + 0.6, 0.2], [-0.25, y + 0.64, 0.33], [0, y + 0.58, 0.37], [0.25, y + 0.64, 0.33], [0.28, y + 0.6, 0.2]], 10), 0.012, 4)); T(ht, [0, y + 0.6, 0.35], 0.012); b.add(M.hierro, torus(0.085, 0.008, 12, 3, 'yz'), 0.035, bb[1], bb[2]); for (const s of [-1, 1]) { b.add(M.hierro, rod([s * 0.05, bb[1], bb[2]], [s * 0.05, bb[1] - s * 0.13, bb[2] + s * 0.08], 0.008, 3)); b.add(M.negro, box(0.08, 0.02, 0.05), s * 0.1, bb[1] - s * 0.13, bb[2] + s * 0.08); }
    b.add(GRIT(), lathe([[0, -0.03], [0.155, -0.03], [0.16, -0.025], [0.16, 0.025], [0.155, 0.03], [0, 0.03]], 18), 0.0, y + 0.66, 0.1, 0, 0, PI / 2); b.add(M.hierro, rod([-0.09, y + 0.66, 0.1], [0.09, y + 0.66, 0.1], 0.012, 4, true)); for (const s of [-1, 1]) T([s * 0.05, y + 0.45, 0.05], [s * 0.05, y + 0.66, 0.1], 0.011); b.add(M.hierro, lathe([[0, -0.012], [0.05, -0.012], [0.05, 0.012], [0, 0.012]], 9), 0.085, y + 0.66, 0.1, 0, 0, PI / 2); b.add(M.cuerda, tube([[0.085, y + 0.66, 0.05], [0.05, bb[1], bb[2] - 0.085], [0.05, bb[1] - 0.02, bb[2] + 0.08], [0.085, y + 0.66, 0.15]], 0.006, 3));
    b.add(M.madera, box(0.26, 0.2, 0.3), 0, y + 0.5, zr - 0.05); b.add(M.hierro, box(0.2, 0.015, 0.4), 0, y + 0.39, zr - 0.03); b.add(M.oro, box(0.05, 0.05, 0.01), 0, y + 0.52, zr - 0.205);
  };
  P.puesto = ({ kind = 'llaves', seed = 1 } = {}) => {
    const b = new Build(), R = rng(seed + KINDS.indexOf(kind) * 3), ki = max(0, KINDS.indexOf(kind)), W = 1.2, zb = -0.78, zf = 0.7, hb = 2.68, hf = 2.36, bike = kind === 'afilador';
    for (const s of [-1, 1]) { b.add(M.madera, rod([s * W, 0, zb], [s * W, hb, zb], 0.032, 4)); b.add(M.madera, rod([s * W, 0, zf], [s * W, hf, zf], 0.032, 4)); b.add(M.madera, rod([s * W, hb - 0.03, zb], [s * W, hf - 0.03, zf], 0.02, 4)); b.col(0.09, hf, 0.09, s * W, hf / 2, zf); b.col(0.09, hb, 0.09, s * W, hb / 2, zb); }
    b.add(M.madera, rod([-W, hf - 0.03, zf], [W, hf - 0.03, zf], 0.022, 4)); b.add(M.madera, rod([-W, hb - 0.03, zb], [W, hb - 0.03, zb], 0.022, 4));
    const z1 = zf + 0.36, ye = hf - 0.1, aw = 2.66, sg = R.r(0.08, 0.13), rib = u => abs(sin(u * PI * 2)), front = u => ye - 0.03 * rib(u); // awning: lies on the front and back bars and sags between them
    const f0 = seed * 1.7 + ki, wrinkle = (u, t) => fine() ? 0.012 * sin(u * 31 + f0 + t * 2.5) * sin(PI * t) + 0.007 * sin(u * 67 - t * 5 + f0 * 2) * sin(PI * t) ** 0.5 : 0;
    if (fine()) { const bar = u => 0.012 + 0.004 * abs(sin(u * PI * 13)); b.add(M.toldo, sheet(17, 7, (u, v) => { if (v < 0.25) { const t = v * 4; return [(u - 0.5) * aw, lerp(front(u), hf + bar(u), t) - 0.02 * sin(PI * t) * rib(u) + wrinkle(u, t) * 0.5, lerp(z1, zf, t)]; } const t = (v - 0.25) / 0.75; return [(u - 0.5) * aw * (1 - 0.012 * sin(PI * t)), lerp(hf + bar(u), hb + 0.012, t) - sg * 1.25 * sin(PI * t) ** 0.9 * (0.25 + 0.75 * rib(u)) + wrinkle(u, t), lerp(zf, zb - 0.1, t)]; }, aw, 2.0)); }
    else b.add(M.toldo, sheet(8, 4, (u, v) => [(u - 0.5) * aw, v < 0.25 ? lerp(front(u), hf + 0.012, v * 4) : lerp(hf + 0.012, hb + 0.012, (v - 0.25) / 0.75) - sg * sin(PI * (v - 0.25) / 0.75) * rib(u), v < 0.25 ? lerp(z1, zf, v * 4) : lerp(zf, zb - 0.1, (v - 0.25) / 0.75)], aw, 2.0));
    if (fine()) { const g = new Malla(512), poles = [[-W, hf - 0.03, zf], [W, hf - 0.03, zf], [-W, hb - 0.03, zb], [W, hb - 0.03, zb]]; for (const [x, y, z] of poles) for (let i = 0; i < 4; i++) { const t = i * 0.016 - 0.024, a = i % 2 ? 0.5 : -0.5; fineTube(g, Array.from({ length: 11 }, (_, k) => { const c = k / 10 * TAU; return [x + sin(c) * 0.043, y + t + sin(c + a) * 0.026, z + cos(c) * 0.043]; }), 0.008, 0.008, 5, { up: [0, 1, 0], closed: true }); }
      for (const s of [-1, 1]) for (const [Y, Z] of [[ye, z1], [hf + 0.012, zf], [hb + 0.012, zb - 0.1]]) fineTube(g, flow([[s * aw / 2, Y, Z], [s * (aw / 2 - 0.05), Y - 0.09, Z - 0.02], [s * W, Y - 0.16, Z > zf ? zf + 0.05 : Z + 0.04]], 3), 0.005, 0.005, 5); b.add(M.cuerda, g.geometry()); }
    const n = 13, w = aw / n; if (fine()) { const g = new Malla(2048), m = 8, k = 6; for (let i = 0; i < n; i++) { const y0 = front(i / n), y1 = front((i + 1) / n), base = g.nv, sway = 0.6 + 0.8 * abs(sin(i * 2.3 + f0)), at = (a, t) => { const d = (0.075 + 0.075 * sqrt(max(0, 1 - (2 * a - 1) ** 2))) * t; return [-aw / 2 + (i + a) * w, lerp(y0, y1, a) - d, z1 + 0.006 + (0.035 * sway * sin(PI * a + 0.3) - 0.016 + 0.012 * sin(a * 9 + i)) * t * t]; }; g.room((m + 1) * (k + 1), m * k * 6);
        for (let r = 0; r <= k; r++) for (let c = 0; c <= m; c++) { const a = c / m, t = r / k, p = at(a, t), q = at(a + 0.02, t), s = at(a, t + 0.04), A = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], B = [s[0] - p[0], s[1] - p[1], s[2] - p[2]]; g.v(p[0], p[1], p[2], B[1] * A[2] - B[2] * A[1], B[2] * A[0] - B[0] * A[2], B[0] * A[1] - B[1] * A[0], (i + a) * w, p[1] - lerp(y0, y1, a)); } g.grid(base, k + 1, m + 1, true); }
      b.add(M.toldo, g.geometry()); const c = new Malla(1024); fineTube(c, Array.from({ length: n * 8 + 1 }, (_, j) => { const i = min(n - 1, j / 8 | 0), a = j / 8 - i, sway = 0.6 + 0.8 * abs(sin(i * 2.3 + f0)); return [-aw / 2 + (i + a) * w, lerp(front(i / n), front((i + 1) / n), a) - 0.075 - 0.075 * sqrt(max(0, 1 - (2 * a - 1) ** 2)), z1 + 0.006 + 0.035 * sway * sin(PI * a + 0.3) - 0.016 + 0.012 * sin(a * 9 + i)]; }), 0.006, 0.006, 5); b.add(M.cuerda, c.geometry()); }   // every scallop moves by itself, corded along its edge
    else { const p = [], u = [], ix = []; for (let i = 0; i < n; i++) { const o = p.length / 3, y0 = front(i / n), y1 = front((i + 1) / n); for (const [a, d] of [[0, 0], [0, 0.07], [0.22, 0.125], [0.5, 0.145], [0.78, 0.125], [1, 0.07], [1, 0]]) { p.push(-aw / 2 + (i + a) * w, lerp(y0, y1, a) - d, z1 + 0.012 * d * 10); u.push((i + a) * w, -d); } for (let k = 1; k < 6; k++) ix.push(o, o + k, o + k + 1); } b.add(M.toldo, geo(p, null, u, ix)); }
    if (!bike) {
      b.add(M.maderaClara, box(2.16, 0.035, 0.84), 0, TOP - 0.0175, 0.17); for (const x of [-0.85, 0.85]) for (const s of [-1, 1]) b.add(M.madera, rod([x, 0, 0.17 + s * 0.34], [x, TOP - 0.03, 0.17 + s * 0.08], 0.024, 4)); for (const x of [-0.85, 0.85]) b.add(M.madera, rod([x, 0.3, -0.05], [x, 0.3, 0.4], 0.016, 4));
      if (fine()) { const col = ['red', 'cream', 'navy', 'plum', 'green', 'brown'][ki], over = ['cream', 'navy', 'cream', 'mustard', 'cream', 'mustard'][ki], F = rng(seed * 7 + ki), f1 = F() * 6, f2 = F() * 6, pleat = (x, v) => { const h = x * 27 + 1.1 * sin(x * 5.3 + f1) + 0.6 * sin(x * 11 + f2), k = max(0, 1 - v); return (0.72 * sin(h) + 0.28 * sin(h * 2 + 1 + f2)) * (0.004 + 0.036 * k ** 0.7) + 0.034 * k * k; }, flat = x => { const t = min(1, max(0, (abs(x) - 0.44) / 0.16)); return t * t * (3 - 2 * t); };
        const hem = x => 0.018 + 0.016 * (0.5 + 0.5 * sin(x * 27 + 1.1 * sin(x * 5.3 + f1) + 2)), turnY = (y, v) => v > 0.94 ? TOP + 0.003 - 0.012 * (1 - sin((v - 0.94) / 0.06 * PI / 2)) : y, turnZ = v => v > 0.94 ? 0.012 * (1 - cos((1 - (v - 0.94) / 0.06) * PI / 2)) - 0.012 : 0;
        b.add(GE(), tint(sheet(34, 4, (u, v) => { const x = (u - 0.5) * 2.2, y = lerp(hem(x), TOP - 0.009, min(1, v / 0.94)); return [x, turnY(y, v), 0.612 + turnZ(v) + pleat(x, min(1, v / 0.94)) * (0.25 + 0.75 * flat(x)) - 0.012 * (1 - flat(x)) * (1 - v)]; }), col));
        for (const s of [-1, 1]) b.add(GE(), tint(sheet(12, 4, (u, v) => { const z = s > 0 ? lerp(0.6, -0.24, u) : lerp(-0.24, 0.6, u), y = lerp(hem(z + 3 * s), TOP - 0.009, min(1, v / 0.94)); return [s * (1.1 + turnZ(v) + pleat(z + 3 * s, min(1, v / 0.94)) * 0.9), turnY(y, v), z]; }), col));
        const spans = 4, sw = 2.24 / spans; for (let i = 0; i < spans; i++) { const x0 = -1.12 + i * sw, dip = F.r(0.1, 0.135), sk = F.r(-0.12, 0.12); b.add(GE(), tint(sheet(6, 4, (u, v) => { const t = 1 - v, a = sin(PI * u ** (1 + sk)), c = 0.035 + dip * a; return [x0 + u * sw, TOP + 0.004 - c * t, 0.628 + 0.03 * a * sin(PI * min(1, t * 0.9 + 0.1)) + 0.009 * sin(t * 19 + i) * a * min(1, t * 5)]; }), over)); }   // a cloth of another colour caught up along the front in four festoons
        for (let i = 0; i <= spans; i++) { const x = -1.12 + i * sw + (i ? i === spans ? -0.01 : 0 : 0.01); b.add(GE(), tint(ball(0.022, 1), over), x, TOP - 0.028, 0.642, 0, 0, 0, [1.1, 0.8, 0.8]); for (const q of [-1, 1]) b.add(GE(), tint(sheet(2, 2, (u, v) => { const t = 1 - v; return [x + q * (0.008 + 0.022 * t) + (u - 0.5) * (0.016 + 0.04 * t), TOP - 0.035 - (0.1 + 0.02 * q) * t - 0.012 * abs(u - 0.5) * t, 0.646 + 0.008 * sin(u * 8 + q) * t]; }), over)); } }
      const ct = [G_.cloth, 'navy', 'plum', 'black', 'green', 'red'][ki], sk = sheet(28, 1, (u, v) => [(u - 0.5) * 2.2, lerp(0.07, TOP + 0.002, v), 0.606 + (0.03 * sin(u * 28 * PI / 2) + 0.012 * sin(u * 17)) * (1 - v * 0.75) + 0.02 * (1 - v)]); if (!fine()) { b.add(GE(), tint(sk, ['red', 'cream', 'navy', 'plum', 'green', 'brown'][ki])); for (const s of [-1, 1]) b.add(GE(), tint(sheet(6, 1, (u, v) => [s * (1.095 + 0.015 * sin(u * 17) * (1 - v)), lerp(0.1, TOP + 0.002, v), lerp(0.6, -0.24, u)]), ['red', 'cream', 'navy', 'plum', 'green', 'brown'][ki])); }
      b.add(M.maderaClara, box(0.92, 0.47, 0.02, { skip: 'Z' }), 0, 0.47, 0.655); b.add(GE(), inCell(quad(0.92, 0.47), G_.sign + ki * 2, 2), 0, 0.47, 0.6665); b.col(2.2, TOP, 0.86, 0, TOP / 2, 0.17);
    } else { b.at(0, 2.2, zf + 0.03, 0, 0, 0, 1, () => { b.add(M.maderaClara, box(0.7, 0.35, 0.02, { skip: 'Z' }), -0.65, -0.2, 0); b.add(GE(), inCell(quad(0.7, 0.35), G_.sign + ki * 2, 2), -0.65, -0.2, 0.0115); for (const q of [-0.95, -0.35]) b.add(M.cuerda, rod([q, -0.03, 0], [q, 0.15, 0], 0.005, 3)); }); b.col(1.5, 1.2, 0.5, 0.05, 0.6, 0.35, -0.25); }
    goods[kind in goods ? kind : 'llaves'](b, R);
    const lx = { llaves: 0, ceramica: 0.25, perdidos: 0.1, telas: 0.15, fruta: 0.0, antiguedades: 0.45, afilador: 0.5 }[kind] ?? 0; b.add(M.hierro, rod([lx, 2.42, 0.22], [lx, 2.09, 0.22], 0.006, 3)); b.at(lx, 1.72, 0.22, 0, PI / 8, 0, 0.46, b => lantern(b, { ring: true })); b.ud.lights = [{ pos: [lx, 1.86, 0.24], color: WARM, intensity: 0.6, range: 7 }];
    b.ud.anchors.keeper = [0, 0, -0.5]; b.ud.anchors.front = [0, 0, 1.45]; b.ud.anchors.lamp = [lx, 1.76, 0.22]; if (!bike) b.ud.anchors.counter = [0.3, TOP, 0.45]; return b.group('puesto:' + kind);
  };

  // ---------------- signs
  const crackle = (x, W, H, R, n) => { x.strokeStyle = 'rgba(90,80,60,.13)'; x.lineWidth = 1; for (let i = 0; i < n; i++) { let px = R() * W, py = R() * H, a = R() * TAU; x.beginPath(); x.moveTo(px, py); for (let k = 0; k < 6; k++) { a += R.r(-0.7, 0.7); px += cos(a) * 16; py += sin(a) * 16; x.lineTo(px, py); } x.stroke(); } };
  P.placa = ({ text = 'Calle Susona', w = 0.7, h = 0.3, style = 'calle' } = {}) => {
    const mat = memo(`placa|${text}|${w}|${h}|${style}`, () => {
      const k = min(SIGN_PX[Q.tex] ?? 1500, 2048 / max(w, h)), W = round(w * k), H = round(h * k), [c, x] = canvas(W, H), [bc, y] = canvas(W >> 1, H >> 1), R = rng(text.length * 7 + text.charCodeAt(0)), nx = max(1, round(w / 0.14)), ny = max(1, round(h / 0.14)), tw = W / nx, th = H / ny, blue = '#17397f', u = 0.01 * k;
      const azul = style === 'azulejo'; y.scale(0.5, 0.5);
      for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const l = R.r(-4, 4); x.fillStyle = `rgb(${242 + l},${238 + l},${224 + l * 1.5})`; x.fillRect(i * tw, j * th, tw + 1, th + 1); const g = x.createRadialGradient((i + 0.4) * tw, (j + 0.35) * th, 2, (i + 0.5) * tw, (j + 0.5) * th, tw * 0.8); g.addColorStop(0, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(150,140,110,.13)'); x.fillStyle = g; x.fillRect(i * tw, j * th, tw, th); }
      const m = u * 1.3, B = u * (azul ? 4.6 : 2.4); // border
      if (azul) { x.fillStyle = BLUE; x.fillRect(m, m, W - 2 * m, H - 2 * m); x.fillStyle = '#f6f0dc'; x.fillRect(m + B, m + B, W - 2 * (m + B), H - 2 * (m + B)); const nX = round((W - 2 * m - B) / B), nY = round((H - 2 * m - B) / B), put = (px, py, i) => { x.save(); x.translate(px, py); if (i % 2) flower(x, 0, 0, B * 0.38, YEL, ORA, 6); else { x.rotate(PI / 4); x.fillStyle = '#f6f0dc'; x.fillRect(-B * 0.2, -B * 0.2, B * 0.4, B * 0.4); x.fillStyle = GRN; x.fillRect(-B * 0.11, -B * 0.11, B * 0.22, B * 0.22); } x.restore(); }; for (let i = 0; i <= nX; i++) for (const q of [m + B / 2, H - m - B / 2]) put(m + B / 2 + i * (W - 2 * m - B) / nX, q, i); for (let j = 1; j < nY; j++) for (const q of [m + B / 2, W - m - B / 2]) put(q, m + B / 2 + j * (H - 2 * m - B) / nY, j); x.strokeStyle = YEL; x.lineWidth = u * 0.4; x.strokeRect(m + B, m + B, W - 2 * (m + B), H - 2 * (m + B)); }
      else { x.strokeStyle = blue; x.lineWidth = u * 1.0; x.strokeRect(m + u * 0.5, m + u * 0.5, W - 2 * m - u, H - 2 * m - u); x.lineWidth = u * 0.28; x.strokeRect(m + u * 1.9, m + u * 1.9, W - 2 * m - u * 3.8, H - 2 * m - u * 3.8); for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { x.save(); x.translate(i * W, j * H); x.scale(i ? -1 : 1, j ? -1 : 1); x.fillStyle = blue; x.beginPath(); x.moveTo(m + u * 1.9, m + u * 1.9); x.lineTo(m + u * 4.6, m + u * 1.9); x.quadraticCurveTo(m + u * 3.4, m + u * 3.4, m + u * 1.9, m + u * 4.6); x.fill(); x.restore(); } }
      const T = text.toUpperCase(), inW = W - 2 * (m + B) - u * 3, inH = H - 2 * (m + B) - u * 1.6, words = T.split(' '); let best = null; // choose the line breaks that let the letters be largest
      const lay = lines => { const mw = max(...lines.map(l => mide(l, 68))) * 1.04, s = min(inW / mw * 100, inH / (lines.length * 0.92 - 0.1) / 0.98); if (!best || s > best.s * 1.12) best = { s, lines }; };
      const split = (i, cur) => { if (i === words.length) return lay(cur); split(i + 1, [...cur.slice(0, -1), cur[cur.length - 1] + ' ' + words[i]]); if (cur.length < 4) split(i + 1, [...cur, words[i]]); }; if (words.length < 9) split(1, [words[0]]); else lay([T]);
      const s = min(best.s, H * 0.42), gap = s * 0.92; best.lines.forEach((l, i) => { const py = H / 2 + s * 0.335 + (i - (best.lines.length - 1) / 2) * gap; escribe(x, l, W / 2, py, s * 0.68, { col: azul ? INK : blue, semilla: i, sombra: { x: 2.2, y: 2.4, col: 'rgba(60,100,190,.3)', suelta: 1 }, nube: 0.3 }); });
      crackle(x, W, H, R, 60); y.fillStyle = '#fff'; y.fillRect(0, 0, W, H); for (const q of [x, y]) { q.strokeStyle = q === x ? 'rgba(120,108,84,.75)' : '#000'; q.lineWidth = u * 0.2; for (let i = 1; i < nx; i++) { q.beginPath(); q.moveTo(i * tw, 0); q.lineTo(i * tw, H); q.stroke(); } for (let j = 1; j < ny; j++) { q.beginPath(); q.moveTo(0, j * th); q.lineTo(W, j * th); q.stroke(); } }
      return new THREE.MeshStandardMaterial({ map: tex(c), bumpMap: tex(bc, false), bumpScale: 1.5, roughness: 0.28, name: 'placa' });
    });
    const b = new Build(); b.add(M.ceramica, box(w, h, 0.018, { skip: 'zZ' }), 0, 0, 0.009); b.add(mat, quad(w, h), 0, 0, 0.0181); return b.group('placa');
  };
  P.tapaNo8do = ({ r = 0.42 } = {}) => {
    const mat = memo('tapa', () => {
      const S = 1024, [c, x] = canvas(S, S), [bc, y] = canvas(S, S), R = rng(8);
      const both = f => { f(x, '#8c8c94'); f(y, '#fff'); };
      x.fillStyle = '#3a3a40'; x.fillRect(0, 0, S, S); y.fillStyle = '#333'; y.fillRect(0, 0, S, S);
      both((q, col) => { q.translate(S / 2, S / 2); q.strokeStyle = q.fillStyle = col; for (const [rr, w] of [[492, 22], [452, 7], [300, 9]]) { q.lineWidth = w; q.beginPath(); q.arc(0, 0, rr, 0, TAU); q.stroke(); }
        for (let ring = 0; ring < 3; ring++) { const n = [44, 40, 36][ring], rr = [424, 376, 330][ring]; for (let i = 0; i < n; i++) { const a = (i + ring * 0.5) / n * TAU; q.save(); q.rotate(a); q.translate(rr, 0); q.rotate(PI / 4); q.fillRect(-11, -11, 22, 22); q.restore(); } }
        const F = { col, pelos: 0, nube: 0 }; escribe(q, 'NO', -165, 58, 114, F); escribe(q, 'DO', 165, 58, 114, F);
        for (let k = -2; k <= 2; k++) { q.lineWidth = 8; q.beginPath(); for (let i = 0; i <= 80; i++) { const t = i / 80 * TAU, m = 1 + k * 0.17; q.lineTo(sin(2 * t) * 37 * m, -cos(t) * 112 * (1 + k * 0.045)); } q.closePath(); q.stroke(); } q.lineWidth = 9; q.beginPath(); q.moveTo(-34, -9); q.lineTo(34, 9); q.moveTo(-34, 9); q.lineTo(34, -9); q.stroke();
        escribe(q, 'SEVILLA', 0, -236, 34, { ...F, arco: 236, esp: 42 }); escribe(q, 'DE ABAJO', 0, 268, 34, { ...F, arco: -268, esp: 38 });
        q.fillStyle = q === x ? '#08080a' : '#000'; for (const s of [-1, 1]) { q.beginPath(); q.ellipse(s * 471, 0, 9, 26, 0, 0, TAU); q.fill(); } });
      x.setTransform(1, 0, 0, 1, 0, 0); for (let i = 0; i < 900; i++) { x.fillStyle = `rgba(${R.pick(['110,60,30', '0,0,0', '160,160,170'])},${R() * 0.16})`; x.beginPath(); x.arc(R() * S, R() * S, R.r(2, 16), 0, TAU); x.fill(); }
      return new THREE.MeshStandardMaterial({ map: tex(c), bumpMap: tex(bc, false), bumpScale: 7, metalness: 0.45, roughness: 0.5, name: 'tapaNo8do' });
    });
    const b = new Build(); b.add(mat, uvXY(lathe([[r, 0.014], [0, 0.014]], 32), 2.02 * r, 2.02 * r, 0.5, 0.5, 'xz')); b.add(M.hierro, lathe([[r + 0.035, 0.0], [r + 0.03, 0.012], [r + 0.004, 0.013], [r, 0.004]], 32)); b.ud.anchors.top = [0, 0.02, 0]; return b.group('tapaNo8do');
  };
  P.rejilla = ({ w = 1, d = 0.5 } = {}) => { const b = new Build(), y = 0.012; b.add(M.negro, sheet(1, 1, (u, v) => [(u - 0.5) * w, 0.004, (0.5 - v) * d], w, d)); for (const s of [-1, 1]) { b.add(M.hierro, box(w, 0.024, 0.045, { skip: 'y' }), 0, y, s * (d / 2 - 0.022)); b.add(M.hierro, box(0.045, 0.024, d - 0.09, { skip: 'yzZ' }), s * (w / 2 - 0.022), y, 0); } const n = round((w - 0.09) / 0.055); for (let i = 1; i < n; i++) b.add(M.hierro, box(0.022, 0.02, d - 0.09, { skip: 'yzZ' }), -w / 2 + 0.045 + i * (w - 0.09) / n, y - 0.002, 0); b.add(M.hierro, box(w - 0.09, 0.016, 0.022, { skip: 'yxX' }), 0, y - 0.003, 0); return b.group('rejilla'); };
  P.azulejoPerdido = ({ n = 0 } = {}) => {
    n = ((floor(n) % 12) + 12) % 12; const mat = memo('perdido' + n, () => { const S = 512, [c, x] = canvas(S, S), R = rng(n + 20); tileFrame(x, S, n); motif(x, n, S); crackle(x, S, S, R, 30); if (n % 3 === 1) { x.fillStyle = '#b5764a'; x.beginPath(); x.moveTo(S, S); x.lineTo(S - 46, S); x.lineTo(S - 30, S - 22); x.lineTo(S, S - 50); x.fill(); } const t = tex(c); return new THREE.MeshStandardMaterial({ map: t, roughness: 0.2, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.22, name: 'azulejoPerdido' + n }); });
    const b = new Build(), a = -0.3; b.at(0, 0, 0.03, a, 0, 0, 1, () => { b.add(M.barro, box(0.2, 0.2, 0.018, { skip: 'Z' }), 0, 0.1, 0); b.add(mat, quad(0.2, 0.2), 0, 0.1, 0.0091); }); b.ud.anchors.center = [0, 0.1, 0]; return b.group('azulejoPerdido');
  };

  // ---------------- story objects
  P.cajetin = () => { // origin: the top of the shackle, where it hangs
    const b = new Build(), w = 0.075, h = 0.115, d = 0.042, y = -0.055 - h / 2; b.add(M.plata, tube(smooth([[-0.022, -0.056, 0], [-0.022, -0.022, 0], [0, -0.004, 0], [0.022, -0.022, 0], [0.022, -0.056, 0]], 9), 0.005, 5));
    b.at(0, y, 0, 0, 0, 0, 1, () => { b.add(GE(), tint(loft([{ y: 0, z: -d / 2, rx: w / 2 - 0.004, ry: h / 2 - 0.004, e: 7 }, { y: 0, z: -d / 2 + 0.004, rx: w / 2, ry: h / 2, e: 7 }, { y: 0, z: d / 2 - 0.004, rx: w / 2, ry: h / 2, e: 7 }, { y: 0, z: d / 2, rx: w / 2 - 0.004, ry: h / 2 - 0.004, e: 7 }], 12), 'grey')); b.add(M.negro, box(0.062, 0.034, 0.002, { skip: 'z' }), 0, 0.012, d / 2 + 0.0008); b.add(M.negro, box(0.05, 0.012, 0.006), 0, -0.034, d / 2 + 0.002); b.add(M.plata, box(0.03, 0.007, 0.006), 0, -0.034, d / 2 + 0.004);
      for (let i = 0; i < 4; i++) { const g = lathe([[0.012, -0.0055], [0.013, -0.0045], [0.013, 0.0045], [0.012, 0.0055]], 10), U = g.attributes.uv, q = g.attributes.position; for (let k = 0; k < U.count; k++) { const th = Math.round(U.getX(k) / 0.013 / TAU * 10) / 10; U.setXY(k, 0.5 + q.getY(k) / 0.0045 * 0.11, 1 - ((th + 0.05 + [0.1, 0.5, 0, 0.3][i]) % 1.0001)); } for (let k = 0; k < U.count; k += 4) { const a = U.getY(k), c = U.getY(k + 1); if (c > a) { U.setY(k + 1, a - 0.1); U.setY(k + 2, a - 0.1); } } b.add(GE(), inCell(g, G_.dial), -0.0225 + i * 0.015, 0.012, d / 2 - 0.007, 0, 0, -PI / 2); } });
    b.ud.anchors.dials = [0, y + 0.012, d / 2 + 0.006]; return b.group('cajetin');
  };
  P.moto = () => {
    const b = new Build(), PA = 'aqua', T = (g, t, ...a) => b.add(GE(), tint(g, t), ...a), wr = 0.2;
    for (const z of [-0.55, 0.62]) { b.add(M.negro, lathe([[0.12, -0.045], [0.17, -0.05], [wr, -0.024], [wr, 0.024], [0.17, 0.05], [0.12, 0.045]], 14), 0, wr, z, 0, 0, PI / 2); T(lathe([[0, -0.05], [0.05, -0.045], [0.125, -0.025]], 10), 'cream', 0, wr, z, 0, 0, PI / 2); T(lathe([[0.125, 0.025], [0.05, 0.045], [0, 0.05]], 10), 'cream', 0, wr, z, 0, 0, PI / 2); }
    T(loft([{ y: 0.5, z: -0.86, rx: 0.05, ry: 0.06 }, { y: 0.49, z: -0.8, rx: 0.13, ry: 0.15 }, { y: 0.46, z: -0.62, rx: 0.205, ry: 0.22, e: 2.3 }, { y: 0.45, z: -0.42, rx: 0.21, ry: 0.235, e: 2.4 }, { y: 0.45, z: -0.24, rx: 0.17, ry: 0.23, e: 2.8 }, { y: 0.44, z: -0.12, rx: 0.12, ry: 0.22, e: 3 }], 12), PA);
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) b.add(M.negro, box(0.006, 0.012, 0.13), s * (0.21 - i * 0.003), 0.44 + i * 0.03, -0.45); // vents
    T(box(0.36, 0.05, 0.62), PA, 0, 0.245, 0.12); b.add(M.negro, box(0.33, 0.012, 0.56), 0, 0.273, 0.13); T(loft([{ y: 0.72, z: -0.8, rx: 0.1, ry: 0.035 }, { y: 0.735, z: -0.72, rx: 0.14, ry: 0.05, e: 2.6 }, { y: 0.715, z: -0.42, rx: 0.145, ry: 0.05, e: 2.6 }, { y: 0.725, z: -0.16, rx: 0.1, ry: 0.045, e: 2.4 }, { y: 0.715, z: -0.09, rx: 0.05, ry: 0.025 }], 10), 'brown');
    const sh = off => sheet(4, 6, (u, v) => { const q = (u - 0.5) * 2, w = lerp(0.17, 0.215, sin(v * PI * 0.8)) * (v > 0.85 ? 0.72 : 1); return [q * w, lerp(0.23, 0.9, v), lerp(0.4, 0.5, v < 0.2 ? 0 : (v - 0.2) * 0.9) - 0.055 * q * q * 1.6 + (v < 0.17 ? -0.02 : 0) + off]; }); T(sh(0.012), PA); { const g = sh(-0.012), I = g.index; for (let i = 0; i < I.count; i += 3) { const a = I.getX(i); I.setX(i, I.getX(i + 1)); I.setX(i + 1, a); } g.computeVertexNormals(); T(g, PA); } T(tube([0, 0.17, 0.5, 0.83, 1].flatMap(v => { const w = lerp(0.17, 0.215, sin(v * PI * 0.8)) * (v > 0.85 ? 0.72 : 1); return [[w, lerp(0.23, 0.9, v), lerp(0.4, 0.5, v < 0.2 ? 0 : (v - 0.2) * 0.9) - 0.088]]; }), 0.009, 3), 'white'); T(tube([0, 0.17, 0.5, 0.83, 1].map(v => { const w = lerp(0.17, 0.215, sin(v * PI * 0.8)) * (v > 0.85 ? 0.72 : 1); return [-w, lerp(0.23, 0.9, v), lerp(0.4, 0.5, v < 0.2 ? 0 : (v - 0.2) * 0.9) - 0.088]; }), 0.009, 3), 'white');
    T(loft([{ y: 0.0, z: -0.24, rx: 0.05, ry: 0.06, e: 2.4 }, { y: 0.055, z: -0.14, rx: 0.085, ry: 0.1, e: 2.4 }, { y: 0.085, z: 0, rx: 0.09, ry: 0.105, e: 2.2 }, { y: 0.045, z: 0.15, rx: 0.075, ry: 0.09, e: 2.2 }, { y: -0.01, z: 0.24, rx: 0.02, ry: 0.03 }], 8), PA, 0, 0.36, 0.62); b.add(M.hierro, rod([0, 0.4, 0.56], [0, 0.9, 0.47], 0.025, 5)); b.add(M.plata, rod([0.07, wr, 0.62], [0.05, 0.42, 0.58], 0.014, 4));
    T(loft([{ y: 0, z: -0.09, rx: 0.07, ry: 0.035 }, { y: 0.01, z: -0.03, rx: 0.1, ry: 0.06 }, { y: 0.01, z: 0.05, rx: 0.085, ry: 0.07 }, { y: 0.005, z: 0.085, rx: 0.075, ry: 0.068 }], 10), PA, 0, 0.955, 0.47); b.add(M.vidrio, lathe([[0.062, 0], [0.05, 0.014], [0, 0.022]], 10), 0, 0.96, 0.552, PI / 2); b.add(M.plata, torus(0.066, 0.008, 12, 3), 0, 0.96, 0.555);
    for (const s of [-1, 1]) { T(rod([s * 0.07, 0.955, 0.45], [s * 0.24, 0.975, 0.41], 0.024, 6), PA); b.add(M.negro, rod([s * 0.23, 0.974, 0.412], [s * 0.35, 0.985, 0.385], 0.019, 6, true)); b.add(M.plata, rod([s * 0.22, 0.965, 0.44], [s * 0.34, 0.965, 0.45], 0.005, 3)); b.add(M.hierro, tube([[s * 0.17, 0.98, 0.42], [s * 0.21, 1.12, 0.42], [s * 0.25, 1.17, 0.41]], 0.005, 3)); b.add(M.negro, lathe([[0, 0], [0.05, 0.004], [0.045, 0.02], [0, 0.026]], 9), s * 0.27, 1.19, 0.4, PI / 2); }
    b.add(M.hierro, box(0.22, 0.02, 0.3), 0, 0.775, -0.82); for (const s of [-1, 1]) b.add(M.hierro, rod([s * 0.09, 0.77, -0.7], [s * 0.1, 0.62, -0.72], 0.01, 3)); b.at(0, 0.975, -0.86, 0, 0, 0, 1, () => { const bw = 0.44, bh = 0.37, bd = 0.38; T(box(bw, bh, bd), 'black'); T(box(bw + 0.02, 0.035, bd + 0.02), 'red', 0, 0.075, 0); const S = () => inCell(quad(0.4, 0.2), G_.sign + 14, 2); b.add(GE(), S(), 0, -0.055, -bd / 2 - 0.002, 0, PI, 0); b.at(0, -0.055, 0, 0, PI / 2, 0, 1, () => b.add(GE(), inCell(quad(0.35, 0.19), G_.sign + 14, 2), 0, 0, bw / 2 + 0.002)); b.at(0, -0.055, 0, 0, -PI / 2, 0, 1, () => b.add(GE(), inCell(quad(0.35, 0.19), G_.sign + 14, 2), 0, 0, bw / 2 + 0.002)); b.add(M.plata, box(0.05, 0.05, 0.012), 0, 0.075, -bd / 2 - 0.012); });
    T(box(0.1, 0.05, 0.03), 'red', 0, 0.56, -0.86); b.add(GE(), inCell(quad(0.18, 0.13), G_.matric), 0, 0.4, -0.885, 0, PI, 0); T(tube([[0.13, 0.2, -0.3], [0.17, 0.19, -0.55], [0.17, 0.23, -0.82]], t => 0.022 + (t > 0.4 ? 0.016 : 0), 6, { cap: true }), 'grey'); for (const s of [-1, 1]) b.add(M.hierro, rod([s * 0.09, 0.23, -0.18], [s * 0.19, 0.005, -0.26], 0.013, 4)); b.add(M.hierro, rod([-0.19, 0.012, -0.26], [0.19, 0.012, -0.26], 0.012, 4));
    b.col(0.5, 1.15, 1.88, 0, 0.575, -0.11); b.ud.anchors.seat = [0, 0.77, -0.4]; b.ud.anchors.side = [0.75, 0, 0]; b.ud.anchors.box = [0, 1.16, -0.86]; b.ud.lights = [{ pos: [0, 0.96, 0.75], color: 0xffe2b0, intensity: 0.5, range: 6 }]; return b.group('moto');
  };
  P.llavero = ({ n = 13 } = {}) => { // origin: the top of the ring, where a hand or hook holds it
    const b = new Build(), r = 0.175; b.add(M.hierro, torus(r, 0.009, 28, 5), 0, -r, 0); b.add(M.hierro, lathe([[0.012, -0.022], [0.017, -0.016], [0.017, 0.016], [0.012, 0.022]], 7), 0, -0.002, 0, 0, 0, PI / 2);
    for (let i = 0; i < n; i++) { const t = n > 1 ? i / (n - 1) - 0.5 : 0, a = -PI / 2 + t * 2.7, L = 0.17 + 0.055 * ((i * 7) % 5) / 4; b.add([M.hierro, M.bronce, M.hierro, M.oro, M.plata][i % 5], keyGeo(i, L, { bow: 9, sides: 3 }), cos(a) * r, -r + sin(a) * r + 0.012, (i % 2 ? 1 : -1) * 0.007, 0, (i % 2 ? 0.55 : -0.5), t * 0.55); }
    const G = new Build().group('llavero'); moving(G, b, 'ring'); G.userData.anchors.grip = [0, 0, 0]; return G;
  };
  const STROKES = { A: [[0, 0, 1.5, 5], [1.5, 5, 3, 0], [0.6, 1.8, 2.4, 1.8]], B: [[0, 0, 0, 5], [0, 5, 2.4, 5], [0, 0, 3, 0], [0, 2.5, 3, 2.5], [3, 0, 3, 2.5], [2.4, 2.5, 2.4, 5]], R: [[0, 0, 0, 5], [0, 5, 3, 5], [3, 5, 3, 2.5], [0, 2.5, 3, 2.5], [1.4, 2.5, 3, 0]], E: [[0, 0, 0, 5], [0, 5, 3, 5], [0, 2.5, 2.4, 2.5], [0, 0, 3, 0]], S: [[0, 5, 3, 5], [0, 2.5, 0, 5], [0, 2.5, 3, 2.5], [3, 0, 3, 2.5], [0, 0, 3, 0]], V: [[0, 5, 1.5, 0], [3, 5, 1.5, 0]], I: [[1.5, 0, 1.5, 5]], L: [[0, 0, 0, 5], [0, 0, 3, 0]] };
  P.llaveGrande = ({ kind = 'hierro', pose = 'stand' } = {}) => {
    const b = new Build(), silver = kind === 'plata', A = silver ? M.plata : M.hierro, Z = silver ? M.oro : M.bronce; const body = () => { // along +Y, tip at 0, 0.3 m
      b.add(A, lathe([[0, 0], [0.0045, 0.002], [0.0065, 0.008], [0.0065, 0.165], [0.011, 0.17], [0.011, 0.176], [0.0075, 0.18], [0.0085, 0.187], [0.014, 0.193], [0.009, 0.2], [0.006, 0.209]], 8)); b.add(Z, lathe([[0.0068, 0.08], [0.0105, 0.084], [0.0068, 0.088]], 8)); b.add(Z, lathe([[0.0068, 0.092], [0.0105, 0.096], [0.0068, 0.1]], 8));
      const cy = 0.25, R = 0.044, lobes = silver ? 4 : 3, off = silver ? PI / 4 : PI / 2; b.add(A, tube(ringPts(R, 24), 0.0045, 5, { closed: true }), 0, cy, 0); for (let i = 0; i < lobes; i++) { const a = off + i * TAU / lobes; b.add(Z, torus(silver ? 0.0165 : 0.018, 0.003, 10, 4), cos(a) * 0.0225, cy + sin(a) * 0.0225, 0); b.add(A, lathe([[0, -0.008], [0.007, 0], [0, 0.011]], 5), cos(a) * (R + 0.006), cy + sin(a) * (R + 0.006), 0, 0, 0, a - PI / 2); } b.add(Z, lathe([[0, -0.006], [0.0085, 0], [0, 0.006]], 6), 0, cy, 0, PI / 2);
      const text = silver ? ['ABRE', 'SEVI'] : ['LLAV', 'ISE'], u = 0.0034, bx = 0.006; b.add(A, box(0.0045, 0.066, 0.008), bx + 0.0015, 0.0405, 0); b.add(A, box(0.068, 0.0045, 0.008), bx + 0.035, 0.0405, 0); b.add(A, box(0.068, 0.004, 0.008), bx + 0.035, 0.01, 0); b.add(A, box(0.068, 0.004, 0.008), bx + 0.035, 0.071, 0); // letters cut in the bit, held between bars
      text.forEach((t, r) => [...t].forEach((c, i) => STROKES[c].forEach(([x0, y0, x1, y1]) => { const x = bx + 0.006 + i * (t.length < 4 ? 0.0215 : 0.0158) + (x0 + x1) / 2 * u * 0.86, y = (r ? 0.0118 : 0.0425) + (y0 + y1) / 2 * u * 1.58; b.add(A, box(hypot((x1 - x0) * 0.86, (y1 - y0) * 1.58) * u + 0.0018, 0.0022, 0.0055), x, y, 0, 0, 0, Math.atan2((y1 - y0) * 1.58, (x1 - x0) * 0.86)); })));
    };
    if (pose === 'flat') { b.at(0, 0.0055, 0.15, -PI / 2, 0, 0, 1, body); b.ud.anchors.grip = [0, 0.006, -0.1]; } else { body(); b.ud.anchors.grip = [0, 0.25, 0]; } b.ud.anchors.tip = pose === 'flat' ? [0, 0.006, 0.15] : [0, 0, 0]; return b.group('llaveGrande');
  };
  P.campana = ({ r = 0.5 } = {}) => { // origin on the ground: stands in a timber frame; child 'bell' turns about X at the pivot
    const b = new Build(), H = 0.25 + r * 3.2, B = new Build(), k = r / 0.5; for (const s of [-1, 1]) { b.add(M.madera, box(0.14, H + 0.1, 0.16), s * r * 1.5, (H + 0.1) / 2, 0); b.add(M.madera, box(0.16, 0.12, r * 2), s * r * 1.5, 0.06, 0); for (const q of [-1, 1]) b.add(M.madera, rod([s * r * 1.5, 0.1, q * r * 0.85], [s * r * 1.5, H * 0.55, 0], 0.045, 4)); b.add(M.hierro, box(0.16, 0.05, 0.18), s * r * 1.5, H + 0.0, 0); b.col(0.16, H + 0.1, 0.18, s * r * 1.5, (H + 0.1) / 2, 0); }
    const p = [[0.36, -1.02], [0.5, -1.04], [0.5, -1.0], [0.42, -0.86], [0.345, -0.68], [0.305, -0.46], [0.29, -0.3], [0.26, -0.21], [0.16, -0.15], [0, -0.13]].map(([a, y]) => [a * k, y * k]); B.add(M.bronce, lathe(p, 20)); B.add(M.negro, lathe([[0, -0.2 * k], [0.24 * k, -0.24 * k], [0.29 * k, -0.6 * k], [0.36 * k, -1.02 * k]], 14)); for (const [a, y] of [[0.436, -0.9], [0.301, -0.42], [0.297, -0.36]]) B.add(M.bronce, lathe([[a * k, (y - 0.012) * k], [(a + 0.013) * k, y * k], [a * k, (y + 0.012) * k]], 20));
    B.add(M.madera, plate([[-r * 1.38, -0.05], [r * 1.38, -0.05], [r * 1.38, 0.05], [r * 0.75, 0.09], [r * 0.6, 0.36 * k], [-r * 0.6, 0.36 * k], [-r * 0.75, 0.09], [-r * 1.38, 0.05]], 0.16 * k), 0, 0, 0); for (const s of [-1, 1]) { B.add(M.hierro, rod([s * r * 1.36, 0, 0], [s * r * 1.52, 0, 0], 0.028, 6)); B.add(M.hierro, box(0.05 * k, 0.5 * k, 0.18 * k), s * 0.13 * k, 0.1 * k, 0); } B.add(M.hierro, rod([0, -0.2 * k, 0], [0, -0.98 * k, 0], 0.018 * k, 5)); B.add(M.hierro, ball(0.075 * k, 1), 0, -1.0 * k, 0); const G = b.group('campana'); moving(G, B, 'bell', 0, H, 0); G.userData.anchors.pivot = [0, H, 0]; G.userData.anchors.mouth = [0, H - 1.05 * k, 0]; return G;
  };
  P.piedraAfilar = ({ r = 0.6 } = {}) => { // wheel turns about X; its rim faces +Z
    const b = new Build(), W = new Build(), y = r + 0.35, a = 0.09 + 0.06; W.add(GRIT(), lathe([[0, -0.085], [r * 0.3, -0.085], [r - 0.02, -0.08], [r, -0.06], [r, 0.06], [r - 0.02, 0.08], [r * 0.3, 0.085], [0, 0.085]], 28), 0, 0, 0, 0, 0, PI / 2); for (const s of [-1, 1]) { W.add(M.hierro, lathe([[0, 0], [r * 0.24, 0], [r * 0.22, 0.02], [0.05, 0.035], [0, 0.035]], 10), s * 0.085, 0, 0, 0, 0, -s * PI / 2); for (let i = 0; i < 4; i++) W.add(M.hierro, ball(0.014), s * 0.11, cos(i * PI / 2) * r * 0.17, sin(i * PI / 2) * r * 0.17); } W.add(M.hierro, rod([-a - 0.12, 0, 0], [a + 0.05, 0, 0], 0.022, 6, true)); W.add(M.hierro, box(0.02, 0.17, 0.045), -a - 0.12, -0.065, 0); W.add(M.hierro, rod([-a - 0.12, -0.13, 0], [-a - 0.19, -0.13, 0], 0.014, 5, true));
    for (const s of [-1, 1]) { for (const q of [-1, 1]) b.add(M.hierro, rod([s * (a + 0.05), 0, q * r * 0.72], [s * a, y, 0], 0.024, 4)); b.add(M.hierro, box(0.06, 0.09, 0.12), s * a, y, 0); b.add(M.hierro, rod([s * (a + 0.045), 0.16, -r * 0.62], [s * (a + 0.045), 0.16, r * 0.62], 0.016, 4)); } for (const q of [-1, 1]) b.add(M.hierro, rod([-a - 0.05, 0.03, q * r * 0.7], [a + 0.05, 0.03, q * r * 0.7], 0.018, 4)); b.add(M.madera, box(0.24, 0.028, 0.42), -a - 0.16, 0.1, r * 0.45, 0.16); b.add(M.hierro, rod([-a - 0.17, 0.12, r * 0.3], [-a - 0.17, y - 0.13, 0], 0.01, 4)); b.add(M.hierro, sheet(8, 1, (u, v) => { const t = lerp(-1.0, 1.0, u); return [(v - 0.5) * 0.24, y + cos(t) * (r + 0.06), sin(t) * -(r + 0.06)]; }, 1, 0.24)); for (const s of [-1, 1]) for (const t of [-0.8, 0.8]) b.add(M.hierro, rod([s * a, y, 0], [s * 0.115, y + cos(t) * (r + 0.06), -sin(t) * (r + 0.06)], 0.009, 3)); b.add(M.madera, box(0.3, 0.05, 0.16), 0, y + 0.02, r + 0.1); for (const s of [-1, 1]) b.add(M.hierro, rod([s * a, y, 0.03], [s * a, y, r + 0.12], 0.014, 4));
    b.col(0.45, y + r * 0.95, r * 1.9, 0, (y + r * 0.95) / 2, 0); const G = b.group('piedraAfilar'); moving(G, W, 'wheel', 0, y, 0); Object.assign(G.userData.anchors, { axle: [0, y, 0], edge: [0, y, r + 0.02], pedal: [-a - 0.16, 0.13, r * 0.5] }); return G;
  };
  P.compuerta = ({ w = 3, h = 3 } = {}) => {
    const b = new Build(), D = new Build(), J = 0.42, T = h + 0.1; for (const s of [-1, 1]) { const x = s * (w / 2 + J / 2 - 0.06); b.add(M.piedra, box(J, T, 0.22), x, T / 2, 0.21); b.add(M.piedra, box(J, T, 0.22), x, T / 2, -0.21); b.add(M.piedra, box(J - 0.12, T, 0.2, { skip: 'zZ' }), x + s * 0.06, T / 2, 0); b.add(M.piedra, box(J + 0.14, 0.24, 0.8), x, 0.12, 0); b.col(J, T, 0.64, x, T / 2, 0); }
    const wo = w + 2 * J + 0.1; b.add(M.piedra, box(wo, 0.38, 0.26), 0, T + 0.19, 0.22); b.add(M.piedra, box(wo, 0.38, 0.26), 0, T + 0.19, -0.22); b.add(M.piedra, box(wo + 0.12, 0.1, 0.3), 0, T + 0.43, 0.23); b.add(M.piedra, box(wo + 0.12, 0.1, 0.3), 0, T + 0.43, -0.23); b.add(M.piedra, box(w, 0.06, 0.64, { skip: 'y' }), 0, 0.03, 0); b.col(wo, 0.5, 0.7, 0, T + 0.24, 0);
    const n = round(w / 0.3), pw = w / n; for (let i = 0; i < n; i++) D.add(M.madera, box(pw - 0.012, h + 0.03, 0.1 + (i % 2) * 0.012), -w / 2 + (i + 0.5) * pw, h / 2 + 0.075, 0); for (const y of [0.35, h * 0.5, h - 0.3]) for (const s of [-1, 1]) { D.add(M.hierro, box(w - 0.02, 0.13, 0.018), 0, y, s * 0.066); for (let i = 0; i < n; i++) D.add(M.hierro, lathe([[0.028, 0], [0.018, 0.018], [0, 0.022]], 5), -w / 2 + (i + 0.5) * pw, y, s * 0.075, s * PI / 2); } for (const s of [-1, 1]) for (const q of [-1, 1]) D.add(M.hierro, box(hypot(w * 0.92, h - 0.75) / 2, 0.08, 0.012), q * w * 0.23, h * 0.51 + s * (h - 0.7) * 0.24, 0.068, 0, 0, Math.atan2(h - 0.7, w * 0.92) * s * q); D.add(M.bronce, lathe([[0.2, 0], [0.19, 0.02], [0.15, 0.025], [0.14, 0.015], [0.04, 0.018], [0, 0.018]], 16), 0, h * 0.5, 0.075, PI / 2); D.add(M.negro, plate([[-0.022, -0.07], [0.022, -0.07], [0.011, 0], [0.026, 0.02], [0.02, 0.05], [0, 0.06], [-0.02, 0.05], [-0.026, 0.02], [-0.011, 0]], 0), 0, h * 0.5 + 0.01, 0.0985, 0, 0, 0, 1.4); for (let i = 0; i < 8; i++) D.add(M.oro, ball(0.012), cos(i * PI / 4) * 0.17, h * 0.5 + sin(i * PI / 4) * 0.17, 0.099);
    for (const s of [-1, 1]) D.add(M.hierro, box(0.07, 0.95, 0.05), s * w * 0.22, h + 0.4, 0); // the racks that lift it
    const wy = T + 0.95, R = 0.42; b.add(M.hierro, torus(R, 0.032, 22, 5), 0, wy, 0.42); for (let i = 0; i < 6; i++) { const a = i * PI / 3 + 0.26; b.add(M.hierro, rod([cos(a) * 0.06, wy + sin(a) * 0.06, 0.42], [cos(a) * R, wy + sin(a) * R, 0.42], 0.02, 4)); b.add(M.maderaClara, rod([cos(a) * R, wy + sin(a) * R, 0.42], [cos(a) * (R + 0.15), wy + sin(a) * (R + 0.15), 0.42], 0.022, 5, true)); } b.add(M.bronce, lathe([[0.09, 0], [0.08, 0.05], [0.03, 0.08], [0, 0.085]], 9), 0, wy, 0.4, PI / 2); b.add(M.hierro, rod([0, wy, 0.44], [0, wy, -0.25], 0.04, 6)); for (const s of [-1, 1]) b.add(M.hierro, plate([[-0.2, -0.5], [0.2, -0.5], [0.07, 0.07], [-0.07, 0.07]], 0.05), 0, wy, s * 0.22); b.add(M.hierro, rod([-w * 0.3, wy - 0.12, 0], [w * 0.3, wy - 0.12, 0], 0.03, 6)); for (const s of [-1, 1]) { b.add(M.hierro, lathe([[0.03, -0.05], [0.13, -0.05], [0.13, 0.05], [0.03, 0.05]], 12, { flat: true, rmod: i => i % 2 ? 0.8 : 1.05 }), s * w * 0.22, wy - 0.12, 0.12, 0, 0, PI / 2); b.add(M.hierro, box(0.06, 0.5, 0.4), s * w * 0.3, wy - 0.25, 0); }
    b.ud.colliders.push({ type: 'box', size: [w, h, 0.14], pos: [0, h / 2, 0], rotY: 0, name: 'panel' }); const G = b.group('compuerta'); moving(G, D, 'panel'); Object.assign(G.userData.anchors, { lock: [0, h * 0.5, 0.12], wheel: [0, wy, 0.45], front: [0, 0, 1.2] }); return G;
  };
  return twofold(P);
}

// ------------------------------------------------------------------ preview
export function demo(THREE_, M, view, query) {
  const P = makeProps(M), out = new THREE.Group(); out.userData = { colliders: [], lights: [], anchors: {}, tick: (dt, t) => { P.wind.value = t; out.traverse(o => { if (o.userData.dynamic && o.isGroup) { if (o.name === 'lantern' || o.name === 'bell' || o.name === 'ring') o.rotation[o.name === 'bell' ? 'x' : 'z'] = 0.12 * sin(t * 1.7); if (o.name === 'wheel') o.rotation.x = t * 2; } }); } };
  const opt = {}; if (query) for (const [k, v] of query) if (!['m', 'v', 'az', 'el', 'dist', 'tx', 'ty', 'tz', 'light', 't', 'fov', 'colliders', 'lights', 'noground'].includes(k)) opt[k] = v === 'true' ? true : v === 'false' ? false : v !== '' && !isNaN(v) ? +v : v;
  const put = (g, x, y, z, ry = 0) => { g.position.set(x, y, z); g.rotation.y = ry; out.add(g); const m = new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z), f = p => V(...p).applyMatrix4(m).toArray(); for (const c of g.userData.colliders || []) out.userData.colliders.push({ ...c, pos: f(c.pos), rotY: (c.rotY || 0) + ry }); for (const l of g.userData.lights || []) out.userData.lights.push({ ...l, pos: f(l.pos) }); };
  const lift = (n, o) => ({ farol: { wall: 2, hanging: 3 }[o.kind], maceta: o.kind === 'wall' ? 1.2 : 0, buganvilla: 2.6, tendedero: 2, placa: 1, cajetin: 1, llavero: 1 }[n] || 0);
  const tris = g => { let t = 0; g.traverse(o => { if (o.isMesh) t += o.geometry.index.count / 3; }); return t; };
  if (view === 'market') { KIND_ORDER.forEach((k, i) => { const x = (i - 3) * 3.3; put(P.puesto({ kind: k, seed: i + 1 }), x, 0, 0); }); [['barril', {}], ['cantaro', { kind: 'tinaja' }], ['caja', { seed: 2 }], ['cesta', {}], ['cantaro', { kind: 'cantaro' }], ['barril', {}]].forEach(([n, o], i) => put(P[n](o), (i - 2.5) * 3.3 + 0.1, 0, 0.2, i)); return out; }
  if (view === 'all') { const L = [['naranjo'], ['naranjo', { seed: 2, h: 4 }], ['palmera'], ['farol'], ['farol', { kind: 'post2' }], ['farol', { kind: 'wall' }], ['farol', { kind: 'hanging' }], ['maceta'], ['maceta', { kind: 'wall' }], ['maceta', { kind: 'row' }], ['buganvilla'], ['candil'], ['vela'], ['orange'], ...KIND_ORDER.map(kind => ['puesto', { kind }]), ['toldoCalle', { len: 5, width: 3, y: 3 }], ['barril'], ['caja'], ['cesta'], ...['cantaro', 'botijo', 'lebrillo', 'tinaja'].map(kind => ['cantaro', { kind }]), ['silla'], ['mesa'], ['tendedero', { len: 2.6 }], ['placa'], ['placa', { style: 'azulejo', text: 'Plaza de Santa Cruz', h: 0.45 }], ['tapaNo8do'], ['rejilla'], ['cajetin'], ['moto'], ['llavero'], ['llaveGrande'], ['llaveGrande', { kind: 'plata', pose: 'flat' }], ['campana'], ['piedraAfilar'], ['compuerta', { w: 1.8, h: 2 }], ['azulejoPerdido'], ['azulejoPerdido', { n: 4 }]]; const n = 8; L.forEach(([k, o = {}], i) => { const g = P[k](o); console.log(k, o.kind || '', tris(g)); put(g, (i % n - (n - 1) / 2) * 3, lift(k, o), (floor(i / n) - 2.5) * 3); }); return out; }
  if (view === 'atlas') { const pl = P.puesto({ kind: 'telas' }), q = P.naranjo({}); [[pl, 'generos', -1.1], [q, 'hojas', 1.1]].forEach(([g, n, x]) => { let m; g.traverse(o => { if (o.material?.name === n) m = o.material; }); const s = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); s.position.set(x, 1.2, 0); out.add(s); }); return out; }
  if (view === 'azulejos') { for (let i = 0; i < 12; i++) put(P.azulejoPerdido({ n: i }), (i % 4 - 1.5) * 0.25, 0.27 * (2 - floor(i / 4)), 0); return out; }
  if (view === 'sillas') { put(P.mesa({}), 0, 0, 0); for (let i = 0; i < 3; i++) put(P.silla({ seed: i }), sin(i * 2.1) * 0.75, 0, cos(i * 2.1) * 0.75, i * 2.1 + PI); put(P.candil({}), 0, 0.746, 0); return out; }
  if (view === 'loza') { ['cantaro', 'botijo', 'lebrillo', 'tinaja'].forEach((k, i) => put(P.cantaro({ kind: k, seed: i + 1 }), (i - 1.5) * 0.75, 0, 0)); put(P.barril({}), -1.8, 0, 0); put(P.caja({ seed: 2 }), 2.1, 0, 0); put(P.cesta({}), 0, 0, 0.7); return out; }
  put((P[view] || P.naranjo)(opt), 0, lift(view, opt), 0); return out;
}
const KIND_ORDER = ['llaves', 'ceramica', 'perdidos', 'telas', 'fruta', 'antiguedades', 'afilador'];
