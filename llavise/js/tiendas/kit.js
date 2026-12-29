// The common kit of the shops and taverns: a little builder of merged meshes, painted signs (tiles, chalk, gilt glass), and the furniture
// every place shares (counter, glass case, shelves, bottles, awning, door front). Each place then dresses itself with its own.
// Local frame of a place: x to the right, z out of the wall into the street, y up; the floor is y = 0 and the inside is z < 0.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { boxGeo } from '../world.js';
import { Q, rng } from '../core.js';
import { fine, half, plainOf, cuboid, turn, Malla, wear, dice as azar } from '../fino.js';
import { paintLetter, INK } from '../azulejo.js';
import { escribe, lienzo, marco, mide } from '../rotulo.js';
import { ligera, enteros } from './modelos.js';
import { comun as brillo } from '../juntos.js';

const { PI, sin, cos, max, min, hypot } = Math, TAU = PI * 2, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), ONE = V(1, 1, 1);

// ------------------------------------------------------------------ shapes
export const box = boxGeo;
/** A shape and what stands for it from across the street and in the shadows. */
const doble = (g, lejos) => { if (lejos !== g) g.userData.lejos = lejos; return g; };
/** How many sides a round thing of radius r wants, seen from a pace away. */
const lados = (r, n) => max(n, Math.round(half() ? min(20, 8 + r * 50) : min(56, 13 + r * 105) * (Q.detail >= 5 ? 1.25 : Q.level === 'med' ? 0.8 : 1)));
/** A profile [[r, y], ...] turned round: joined by a smooth line except where it breaks, and every edge taken off by a hair. */
export function lathe(prof, seg = 16, a0 = 0, a1 = TAU) {
  const g = new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(max(r, 1e-5), y)), seg, a0, a1 - a0), u = g.attributes.uv, R = max(...prof.map(p => p[0])), H = max(...prof.map(p => p[1])); for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * R * (a1 - a0), u.getY(i) * H);
  if (!fine() || seg < 7 || a1 - a0 < TAU - 1e-6) return g; const m = new Malla(1024); turn(m, 0, 0, 0, prof, { sides: lados(R, seg), sub: half() ? 1 : R < 0.03 ? 2 : 4, r: min(0.003, R * 0.06), u: R * TAU }); return doble(m.geometry(), g);
}
export function tube(pts, r, seg = 12, sides = 6, closed = false) {
  const c = new THREE.CatmullRomCurve3(pts.map(p => p.isVector3 ? p : V(...p)), closed), L = c.getLength(), hace = (seg, sides) => { const g = new THREE.TubeGeometry(c, seg, r, sides, closed), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * L, u.getY(i) * r * TAU); return g; };
  const g = hace(seg, sides); return fine() && !half() && sides > 4 && sides < 7 ? doble(hace(Math.round(seg * 1.5), r < 0.004 ? 6 : 9), g) : g;
}
export function sheet(nx, ny, f) { const g = new THREE.PlaneGeometry(1, 1, nx, ny), p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) { const a = u.getX(i), b = u.getY(i), [x, y, z] = f(a, b); p.setXYZ(i, x, y, z); } g.computeVertexNormals(); return g; }
/** Several geometries, one draw. */
export class B {
  constructor(M) { this.M = M; this.l = new Map(); this.f = new Map(); this.p = new Map(); this.ud = { colliders: [], lights: [], anchors: {} }; this.st = [new THREE.Matrix4()]; this.kids = []; this.n = 0; }
  get top() { return this.st.at(-1); }
  /** Everything fn puts stands at x, y, z, turned by ry (radians) and scaled. */
  at(x, y, z, ry, fn, s = 1) { this.st.push(this.top.clone().multiply(_m.compose(V(x, y, z), _q.setFromEuler(_e.set(0, ry, 0)), V(s, s, s)))); fn(this); this.st.pop(); return this; }
  /** Flat colours are painted on the corners of what they cover, and share one material for each kind of shine: a shop has fifty colours and would else be drawn in fifty goes.
   *  A shape that brings its plain twin (userData.lejos) is drawn from near, and the twin from far. */
  put(mat, g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) {
    let m = typeof mat === 'string' ? this.M[mat] : mat; if (!m) throw new Error('no material ' + mat); const pl = m.userData.plano; if (pl) m = comun(pl, this.dentro ?? 0); const punto = pl && !pl.n ? (this.dentro ? LUZ.indexOf(cerca(this.dentro, LUZ.slice(1))) * 21 : 0) + ME.indexOf(pl.m) * 7 + RU.indexOf(pl.r) : -1; if (m.name.startsWith('pieza:')) m = calida(m, Math.max(0.12, (this.dentro ?? 0) * 1.5), 0xffd6a8); else if (!pl && this.dentro && m.isMeshStandardMaterial && !m.transparent && !(m.emissiveIntensity > 0.02 && m.emissive?.getHex())) m = calida(m, this.dentro);
    const L = g.userData.lejos, k = this.n++, M = _m.compose(V(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), typeof s === 'number' ? V(s, s, s) : V(...s)).premultiply(this.top), va = (o, to) => {
      const q = new THREE.BufferGeometry(), n = o.attributes.position.count; for (const k of ['position', 'normal', 'uv']) if (o.attributes[k]) q.setAttribute(k, o.attributes[k].clone()); q.setIndex(o.index ? o.index.clone() : Array.from({ length: n }, (_, i) => i)); q.applyMatrix4(M);
      if (punto >= 0) q.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2).fill(0.5).map((v, i) => i & 1 ? v : (punto + 0.5) / PUNTO), 2));
      if (pl) { const C = new Float32Array(n * 3), t = pl.n ? 1 / VETA : 1, W = o.userData.canto, F = o.userData.tono, a = W ? 0.955 + 0.09 * azar(k, 3.1, 7.7) : 1; for (let i = 0; i < n; i++) { const e = W ? W[i] * (0.6 + 0.8 * azar(k, i >> 2, 1.3)) : 0; for (let j = 0; j < 3; j++) C[i * 3 + j] = t * a * (F ? F[i * 3 + j] : 1) * (e > 0 ? pl.c[j] + ((pl.g ?? pl.c)[j] - pl.c[j]) * min(1, e) : pl.c[j]); } q.setAttribute('color', new THREE.BufferAttribute(C, 3)); } (to.get(m) ?? to.set(m, []).get(m)).push(q); };
    if (L) { va(g, this.f); va(L, this.p); } else va(g, this.l); return this;
  }
  /** A block standing on y. */
  box(mat, w, h, d, x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0) { return this.put(mat, this.canto(mat, w, h, d), x, y + h / 2, z, rx, ry, rz); }
  /** Its shape: with the edges worn, if it is of something that wears and stands where it is seen. */
  canto(mat, w, h, d) { const t = typeof mat === 'string' ? mat : mat.userData.plano ? mat.userData.plano.n ? 'madera' : 'liso' : '', a = min(w, h, d); return fine() && GASTA[t] && a > (half() ? 0.02 : 0.006) && (!half() || max(w, h, d) > 0.2) ? canteado(w, h, d, min(GASTA[t], a * 0.24)) : boxGeo(w, h, d); }
  /** The same, and solid. */
  solid(mat, w, h, d, x = 0, y = 0, z = 0, ry = 0) { this.box(mat, w, h, d, x, y, z, ry); return this.col(w, h, d, x, y, z, ry); }
  cyl(mat, r0, r1, h, x = 0, y = 0, z = 0, seg = 12, open = false) { return this.put(mat, lathe(open ? [[r0, 0], [r1, h]] : [[0, 0], [r0, 0], [r1, h], [0, h]], seg), x, y, z); }
  rod(mat, a, b, r, seg = 6) { const A = V(...a), D = V(...b).sub(A), L = D.length(), q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), D.normalize()), hace = n => new THREE.CylinderGeometry(r, r, L, n).applyQuaternion(q), g = fine() && !half() && seg > 3 ? doble(hace(max(seg, r < 0.004 ? 6 : 10)), hace(seg)) : hace(seg); return this.put(mat, g, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); }
  col(w, h, d, x = 0, y = 0, z = 0, ry = 0, nav = true) { const p = V(x, y + h / 2, z).applyMatrix4(this.top), r = new THREE.Euler().setFromRotationMatrix(this.top, 'YXZ').y + ry; this.ud.colliders.push({ size: [w, h, d], pos: p.toArray(), rotY: r, nav }); return this; }
  light(x, y, z, o = {}) { this.ud.lights.push({ pos: V(x, y, z).applyMatrix4(this.top).toArray(), color: 0xffb45e, intensity: 1, range: 8, dentro: !!this.dentro, ...o }); return this; }
  anchor(n, x, y, z) { this.ud.anchors[n] = V(x, y, z).applyMatrix4(this.top).toArray(); return this; }
  add(o, x = 0, y = 0, z = 0, ry = 0, s = 1) { const g = new THREE.Group(); g.add(o); g.applyMatrix4(this.top.clone().multiply(new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), V(s, s, s)))); this.kids.push(g); return this; }
  group(name = 'tienda') {
    const g = new THREE.Group(), todo = (G, L) => { for (const [m, l] of L) { const e = new THREE.Mesh(mergeGeometries(l), m); if (m.userData.noShadow) e.userData.noShadow = true; G.add(e); } return G; }; g.name = name; todo(g, this.l);
    if (this.f.size) { const f = todo(new THREE.Group(), this.f), P = this.p; plainOf.set(f, { made: new Set(f.children), make: () => todo(new THREE.Group(), P) }); g.add(f); }
    for (const k of this.kids) g.add(k); g.userData = this.ud; return g; }
}

/** How far the edges of each thing are worn, in metres. */
const GASTA = { madera: 0.005, maderaClara: 0.005, marmol: 0.006, piedra: 0.012, negro: 0.004, hierro: 0.002, bronce: 0.002, oro: 0.002, plata: 0.002, liso: 0.003 };
/** A box with its edges worn; which corners are on the edge is noted, for the paint to have gone there. */
function canteado(w, h, d, r) { const g = cuboid(w, h, d, r), W = new Float32Array(g.attributes.position.count); for (let i = 24; i < W.length; i++) W[i] = 1; g.userData.canto = W; return doble(g, boxGeo(w, h, d)); }

// ------------------------------------------------------------------ paint
const cache = new Map(), memo = (k, f) => cache.get(k) ?? cache.set(k, f()).get(k);
const VETA = 0.7;
/** Boards painted by hand, for when the picture of the wood is no longer at hand: eight to the width, each its shade and its streaks. */
const tablas = (x, n) => { const R = rng(8), a = n / 8; for (let i = 0; i < 8; i++) { const v = 96 + R() * 26 | 0; x.fillStyle = `rgb(${v},${v},${v})`; x.fillRect(i * a, 0, a, n); for (let j = 0; j < 26; j++) { x.fillStyle = `rgba(${R() < 0.5 ? '0,0,0' : '255,255,255'},${0.04 + R() * 0.09})`; x.fillRect(i * a + R() * a, 0, 0.6 + R() * 1.6, n); } x.fillStyle = 'rgba(0,0,0,.6)'; x.fillRect(i * a, 0, Math.max(1, n / 320), n); } };
/** The grain of the boards alone, in greys round VETA: what shows through a coat of paint. */
const veta = M => memo('veta', () => {
  const t = M.madera.map, im = t?.image, n = Q.level === 'low' ? 256 : 512; if (!t) return null; let c; try { c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'); try { x.drawImage(im, 0, 0, n, n); } catch (e) { tablas(x, n); } const D = x.getImageData(0, 0, n, n), a = D.data, L = new Float32Array(n * n); let sum = 0;
    for (let i = 0; i < L.length; i++) sum += L[i] = (a[i * 4] / 255) ** 2.2 * 0.3 + (a[i * 4 + 1] / 255) ** 2.2 * 0.6 + (a[i * 4 + 2] / 255) ** 2.2 * 0.1; sum /= L.length; if (!(sum > 0)) return null; for (let i = 0; i < L.length; i++) a[i * 4] = a[i * 4 + 1] = a[i * 4 + 2] = 255 * VETA * max(0.35, min(1.4, 1 + 0.55 * (L[i] / sum - 1))); x.putImageData(D, 0, 0); } catch (e) { return null; }
  const o = new THREE.CanvasTexture(c); o.wrapS = o.wrapT = THREE.RepeatWrapping; o.repeat.copy(t.repeat); o.offset.copy(t.offset); o.anisotropy = 4; return o; });
/** Flat paint over boards. */
export const pint = (M, hex, rough = 0.42) => memo('pint' + hex + rough, () => { const m = new THREE.MeshStandardMaterial({ name: 'pint' + hex, color: hex, roughness: rough, normalMap: M.madera.normalMap, normalScale: new THREE.Vector2(0.7, 0.7) }), c = m.color.toArray(), l = c[0] * 0.3 + c[1] * 0.6 + c[2] * 0.1, g = l < 0.3 ? c.map((v, i) => v * 0.55 + [0.2, 0.125, 0.066][i] * (0.35 + l)) : c.map((v, i) => v * [0.74, 0.68, 0.6][i]); m.userData.plano = { c, g, r: cerca(rough, [0.3, 0.42]), m: 0, s: THREE.FrontSide, n: M.madera.normalMap ?? true, v: veta(M) }; return m; });
export const liso = (hex, rough = 0.5, metal = 0, o = {}) => memo('liso' + hex + rough + metal + JSON.stringify(o), () => { const m = new THREE.MeshStandardMaterial({ name: 'liso' + hex, color: hex, roughness: rough, metalness: metal, ...o }), k = Object.keys(o); if (!k.length || (k.length === 1 && k[0] === 'side')) m.userData.plano = { c: m.color.toArray(), g: m.color.toArray().map(v => metal > 0.3 ? min(1, v * 1.25 + 0.02) : v < 0.35 ? v * 1.3 + 0.012 : v * 0.86), r: cerca(rough, [0.06, 0.15, 0.3, 0.42, 0.55, 0.75, 0.93]), m: cerca(metal, [0, 0.4, 0.85]), s: o.side ?? THREE.FrontSide }; return m; });
const cerca = (v, l) => l.reduce((a, b) => Math.abs(b - v) < Math.abs(a - v) ? b : a);
/** The one material for all flat colours, whatever their shine: that is read in a palette of single points, G roughness, B metal, R how much of its own colour it gives back inside a lit room.
 *  Boards have another, for their grain. So a whole shop of fifty colours is two or three draws. */
const RU = [0.06, 0.15, 0.3, 0.42, 0.55, 0.75, 0.93], ME = [0, 0.4, 0.85], LUZ = [0, 0.1, 0.16, 0.24, 0.32], PUNTO = 128;
const paleta = () => memo('paleta', () => { const d = new Uint8Array(PUNTO * 4); LUZ.forEach((l, k) => ME.forEach((m, j) => RU.forEach((r, i) => d.set([l / 0.32 * 255, r * 255, m * 255, 255].map(Math.round), (k * 21 + j * 7 + i) * 4)))); const t = new THREE.DataTexture(d, PUNTO, 1); t.needsUpdate = true; return t; });
const comun = (p, k) => { k = k ? cerca(k, LUZ.slice(1)) : 0;
  if (p.n) return memo(`comun${p.s}|${k}|n`, () => { const m = new THREE.MeshStandardMaterial({ name: `comun|${k}`, vertexColors: true, roughness: 0.38, side: p.s, normalMap: p.n.isTexture ? p.n : null, normalScale: new THREE.Vector2(0.7, 0.7), map: p.v }); if (!p.v) m.color.setScalar(VETA); if (k) { m.emissive.set(0xffb070); m.emissiveIntensity = k; m.onBeforeCompile = brillo; m.customProgramCacheKey = () => 'comun-dentro'; } return m; });
  return memo('comun' + p.s, () => { const t = paleta(), m = new THREE.MeshStandardMaterial({ name: 'comun', vertexColors: true, roughness: 1, metalness: 1, roughnessMap: t, metalnessMap: t, side: p.s, emissive: 0xffb070, emissiveIntensity: 0.32 }); m.onBeforeCompile = brillo; m.customProgramCacheKey = () => 'comun-dentro'; return m; }); };
/** The same material as it looks in a room full of lamps: a little of its own colour given back, warm. For insides, which the lamps of the street do not reach. */
export const calida = (mat, k = 0.16, hue = 0xffb070) => memo('cal' + mat.uuid + k + hue, () => { const m = mat.clone(); m.name = mat.name + ':dentro'; m.emissive = new THREE.Color(hue).multiply(m.color); m.emissiveMap = m.map ?? null; m.emissiveIntensity = k; m.onBeforeCompile = mat.onBeforeCompile; m.customProgramCacheKey = mat.customProgramCacheKey; return m; });
export const cristal = () => memo('cristal', () => { const m = new THREE.MeshStandardMaterial({ name: 'cristal', color: 0xe6f2ee, roughness: 0.03, metalness: 0, transparent: true, opacity: 0.13, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 2.4 }); m.userData.noShadow = true; return m; });
export const liquido = (hex, op = 0.72) => memo('liq' + hex + op, () => { const m = new THREE.MeshStandardMaterial({ name: 'liq' + hex, color: hex, roughness: 0.05, transparent: true, opacity: op, depthWrite: false, emissive: hex, emissiveIntensity: 0.12 }); m.userData.noShadow = true; return m; });
export const tela = (hex, both = true) => memo('tela' + hex, () => new THREE.MeshStandardMaterial({ name: 'tela' + hex, color: hex, roughness: 0.92, side: both ? THREE.DoubleSide : THREE.FrontSide }));
/** A picture drawn once on a canvas. o: { rough, glow, alpha } */
export function pintura(key, w, h, draw, o = {}) {
  return memo('pic' + key, () => { const c = lienzo(w, h, draw), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (o.repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.setScalar(1 / o.repeat); }
    return new THREE.MeshStandardMaterial({ name: key.slice(0, 30), map: t, roughness: o.rough ?? 0.7, side: o.both ? THREE.DoubleSide : THREE.FrontSide, ...(o.alpha ? { transparent: true, alphaTest: 0.02, depthWrite: false } : {}), ...(o.cut ? { alphaTest: 0.5 } : {}), ...(o.glow ? { emissive: 0xffffff, emissiveMap: t, emissiveIntensity: o.glow } : {}) }); });
}
const quad = (w, h) => new THREE.PlaneGeometry(w, h);
const dice = (s) => rng([...String(s)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7));

// --- chalk: the hand is in js/rotulo.js
export const tizaW = (s, h) => mide(s.toUpperCase(), h, { mano: 'tiza' });
/** Chalk writing: x the left edge, y the baseline, h the height of a capital. Returns the right edge. */
export const tiza = (ctx, text, x, y, h, col = '#f2efe4') => x + escribe(ctx, text.toUpperCase(), x, y, h, { mano: 'tiza', col, al: 'izq', gasto: 'tiza', k: 0.8 });
const dust = (x, w, h, R, col) => { for (let i = 0; i < 26; i++) { x.globalAlpha = 0.02 + R() * 0.035; x.fillStyle = col; x.beginPath(); x.ellipse(R() * w, R() * h, w * (0.05 + R() * 0.2), h * (0.02 + R() * 0.08), R() * 3, 0, 7); x.fill(); } x.globalAlpha = 1; };
/** A blackboard. lines: 'text' or ['dish', 'price'] or { t, c: colour, h: relative height, mid } */
export function pizarra(b, lines, { w = 1.2, h = 1.6, px = 440, title = null, fg = '#f2efe4', frame = 'madera', key = '' } = {}, x = 0, y = 0, z = 0, ry = 0, rx = 0) {
  const m = pintura('piz' + key + title + JSON.stringify(lines) + w + h, Math.round(w * px), Math.round(h * px), (c, W, H) => {
    const R = dice(title + lines.length); c.fillStyle = '#1c2220'; c.fillRect(0, 0, W, H); dust(c, W, H, R, '#cfd6cf'); const pad = W * 0.055; let yy = pad;
    const rows = [...(title ? [{ t: title, c: '#ffd36a', h: 1.5, mid: 1, line: 1 }] : []), ...lines.map(l => typeof l === 'string' ? { t: l } : Array.isArray(l) ? { t: l[0], p: l[1], c: l[2] } : l)], sum = rows.reduce((a, r) => a + (r.h ?? 1) * 1.72, 0), u = Math.min((H - pad * 2) / sum, H * 0.12);
    for (const r of rows) { let s = u * (r.h ?? 1); const full = W - pad * 2 - (r.p != null ? tizaW(String(r.p), s) + s * 0.8 : 0), tw = tizaW(r.t, s), q = min(1, full / tw), hh = s * q; const base = yy + s * 1.38, x0 = r.mid ? (W - tizaW(r.t, hh)) / 2 : pad; const e = tiza(c, r.t, x0, base, hh, r.c ?? fg, R);
      if (r.p != null) { const pw = tizaW(String(r.p), s); tiza(c, String(r.p), W - pad - pw, base, s, '#ffd9a0', R); c.fillStyle = r.c ?? fg; c.globalAlpha = 0.5; for (let d = e + s * 0.2; d < W - pad - pw - s * 0.4; d += s * 0.42) c.fillRect(d, base - s * 0.08 + (R() - 0.5) * 2, s * 0.09, s * 0.09); c.globalAlpha = 1; }
      if (r.line) { c.strokeStyle = r.c; c.globalAlpha = 0.7; c.lineWidth = s * 0.07; c.beginPath(); c.moveTo(x0, base + s * 0.36); c.quadraticCurveTo(W / 2, base + s * 0.5, W - x0, base + s * 0.3); c.stroke(); c.globalAlpha = 1; } yy += s * 1.72; } }, { rough: 0.92, glow: 0.3 });
  b.at(x, y, z, ry, () => { b.put(m, quad(w, h), 0, h / 2, 0.012, rx); const t = 0.05; if (frame) { for (const s of [-1, 1]) { b.put(frame, boxGeo(t, h + t * 2, 0.035), s * (w / 2 + t / 2), h / 2, 0.01, rx); b.put(frame, boxGeo(w, t, 0.035), 0, h / 2 + s * (h / 2 + t / 2), 0.01, rx); } } }); return b;
}
/** Letters on glazed tiles, one to a tile, in a painted border: a street sign on the façade of a house. h: the side of a tile in metres. */
export function azulejos(b, text, { t = 0.3, top = '', ink = INK.azul, band = '#cf8f2e', ground = '#f1ecdd', glow = 0.22 } = {}, x = 0, y = 0, z = 0, ry = 0) {
  const L = text.split('\n'), n = max(...L.map(l => l.length)), B0 = 0.36, up = top ? 0.55 : 0, W = n + 2 * B0, H = L.length + up + 2 * B0, px = min(112, 2000 / W | 0);
  const m = pintura('az' + text + top + ink + band + ground + glow, Math.round(W * px), Math.round(H * px), (c, w, h) => {
    const R = dice(text); c.fillStyle = '#a59a86'; c.fillRect(0, 0, w, h); c.save(); c.scale(px, px); const g0 = new THREE.Color(ground);
    const tile = (x0, y0, a, d) => { const k = 0.955 + R() * 0.07, q = 0.018; c.fillStyle = `rgb(${[g0.r, g0.g, g0.b].map(v => min(255, 255 * Math.pow(v, 1 / 2.2) * k) | 0)})`; c.fillRect(x0 + q, y0 + q, a - 2 * q, d - 2 * q); const s = c.createLinearGradient(x0, y0, x0 + a * 0.5, y0 + d); s.addColorStop(0, 'rgba(255,255,255,.3)'); s.addColorStop(0.5, 'rgba(255,255,255,0)'); s.addColorStop(1, 'rgba(90,70,40,.16)'); c.fillStyle = s; c.fillRect(x0 + q, y0 + q, a - 2 * q, d - 2 * q); };
    for (let i = 0; i < n; i++) { for (const yy of [0, H - B0]) { tile(B0 + i, yy, 1, B0); } if (up) tile(B0 + i, B0, 1, up); } for (let j = 0; j < Math.ceil(H - 2 * B0); j++) for (const xx of [0, W - B0]) { const hh = min(1, H - 2 * B0 - j); tile(xx, B0 + j, B0, hh); } for (const xx of [0, W - B0]) for (const yy of [0, H - B0]) tile(xx, yy, B0, B0);
    c.lineWidth = 0.075; c.strokeStyle = ink; c.strokeRect(0.1, 0.1, W - 0.2, H - 0.2); c.strokeStyle = band; c.lineWidth = 0.07; c.strokeRect(0.2, 0.2, W - 0.4, H - 0.4); c.lineWidth = 0.02; c.strokeStyle = ink; c.strokeRect(0.28, 0.28, W - 0.56, H - 0.56);
    L.forEach((l, r) => { const o = (n - l.length) / 2; for (let i = 0; i < n; i++) tile(B0 + i, B0 + up + r, 1, 1); [...l].forEach((ch, i) => { if (ch !== ' ') paintLetter(c, ch, B0 + o + i + 0.5, B0 + up + r + 0.83, 0.66, { ink, max: 0.82 }); }); });
    if (up) { const s = 0.3, tw = [...top].length * 0.3; [...top].forEach((ch, i) => { if (ch !== ' ') paintLetter(c, ch, W / 2 - tw / 2 + (i + 0.5) * 0.3, B0 + up * 0.8, s, { ink, max: 0.28 }); }); } c.restore(); }, { rough: 0.16, glow });
  b.at(x, y, z, ry, () => { b.box('ladrillo', W * t, H * t, 0.03, 0, 0, 0); b.put(m, quad(W * t, H * t), 0, H * t / 2, 0.0165); }); return { w: W * t, h: H * t };
}
/** Lettering on a board or on glass, with gold leaf unless oro is false. mano: the hand (js/rotulo.js); under it, sub in small capitals. */
export function rotulo(b, text, { w = 3, h = 0.6, bg = '#143026', fg = '#e8c878', mano = 'ligada', oro = true, line = true, rough = 0.4, glow = 0, sub = null } = {}, x = 0, y = 0, z = 0, ry = 0) {
  const m = pintura('rot' + text + sub + w + h + bg + fg + mano, min(1400, Math.round(w * 340)), Math.round(min(1400, Math.round(w * 340)) * h / w), (c, W, H) => {
    if (bg) { c.fillStyle = bg; c.fillRect(0, 0, W, H); } if (line) { marco(c, H * 0.09, H * 0.09, W - H * 0.18, H * 0.82, H * 0.028, fg, { esquina: 'muesca', semilla: text }); }
    const suelta = mano === 'ligada', o = { mano, col: fg, oro, max: W * 0.86, sombra: { x: 4, y: 6, col: 'rgba(0,0,0,.6)' }, gasto: 'oro', k: 0.5 }; escribe(c, text, W / 2, H * (sub ? suelta ? 0.53 : 0.55 : suelta ? 0.68 : 0.7), H * (sub ? 0.36 : 0.42), o);
    if (sub) escribe(c, sub.toUpperCase(), W / 2, H * 0.84, H * 0.115, { col: fg, max: W * 0.84, esp: 12, pelos: 0, gasto: 'oro', k: 0.4 }); }, { rough, glow, alpha: !bg });
  if (bg) b.at(x, y, z, ry, () => b.box('madera', w - 0.004, h - 0.004, 0.045, 0, 0.002, -0.024)); b.put(m, quad(w, h), x, y + h / 2, z, 0, ry); return b;      // a board: wood behind the paint
}

// ------------------------------------------------------------------ furniture
const BOT = [[[0, 0], [0.036, 0], [0.037, 0.16], [0.03, 0.2], [0.013, 0.235], [0.013, 0.29], [0.016, 0.295], [0.016, 0.305], [0, 0.305]], [[0, 0], [0.04, 0], [0.042, 0.02], [0.042, 0.15], [0.02, 0.19], [0.014, 0.2], [0.014, 0.26], [0, 0.26]], [[0, 0], [0.034, 0], [0.034, 0.19], [0.014, 0.23], [0.012, 0.32], [0, 0.32]]];
/** A row of bottles, no two alike, from x0 to x1 on a shelf. */
export function botellas(b, x0, x1, y, z, seed = 1, along = 'x', gap = 0.095) {
  const R = rng(seed), glass = [0x1d3a20, 0x4a2a10, 0x15240f, 0x6d4a1a, 0xa9b9a4, 0x23180e], lab = [0xe8dcbc, 0xc23a2a, 0xe0b23c, 0x2f5f8f, 0xf2efe4];
  for (let p = x0 + gap / 2; p < x1; p += gap * (0.9 + R() * 0.35)) { if (R() < 0.06) continue; const g = liso(glass[R() * 6 | 0], 0.12), k = BOT[R() * 3 | 0], s = 0.9 + R() * 0.2, [X, Z] = along === 'x' ? [p, z + (R() - 0.5) * 0.03] : [z + (R() - 0.5) * 0.03, p]; b.put(g, lathe(k, 9), X, y, Z, 0, R() * 6, 0, s); b.put(liso(lab[R() * 5 | 0], 0.75), lathe([[0.0385, 0.05], [0.0385, 0.13]], 9), X, y, Z, 0, 0, 0, s * 1.02); if (R() < 0.6) b.put(liso([0xb58a3c, 0x7a1c1c, 0x1a1a1a][R() * 3 | 0], 0.5), lathe([[0.0165, 0.255], [0.017, 0.3], [0, 0.306]], 7), X, y, Z, 0, 0, 0, s); } return b;
}
/** Dough out of the star of a syringe and fried, along the points P: ridged, browned where it stands out, pale and oily in its furrows. */
export function masa(P, r, seg, seed = 1) {
  const c = new THREE.CatmullRomCurve3(P.map(p => V(...p))), L = c.getLength(), hace = (seg, n, k) => {
    const g = new THREE.TubeGeometry(c, seg, r, n, false), p = g.attributes.position, m = g.attributes.normal, F = new Float32Array(p.count * 3), f = g.parameters.radialSegments + 1; for (let i = 0; i < p.count; i++) { const a = i % f / n * TAU, l = (i / f | 0) / seg * L, q = 0.5 + 0.5 * cos(a * k + l * 9), h = azar(seed, Math.round(l * 90), 2.2), e = r * (0.24 * q - 0.12 + 0.05 * (h - 0.5)); p.setXYZ(i, p.getX(i) + m.getX(i) * e, p.getY(i) + m.getY(i) * e, p.getZ(i) + m.getZ(i) * e);
      const up = 0.5 + 0.5 * m.getY(i), t = (0.62 + 0.42 * q) * (0.94 + 0.1 * h) * (0.7 + 0.3 * up), o = q * (0.35 + 0.65 * azar(seed, Math.round(l * 22), 5.1)); F[i * 3] = t * (1 - 0.1 * o); F[i * 3 + 1] = t * (1 - 0.26 * o); F[i * 3 + 2] = t * (1 - 0.45 * o); }
    for (const [j, d] of [[0, 1], [seg, -1]]) { const A = c.getPointAt(j / seg), D = c.getPointAt((j + d) / seg); A.lerp(D, 0.75); for (let i = 0; i < f; i++) { p.setXYZ(j * f + i, A.x, A.y, A.z); F[(j * f + i) * 3 + 1] *= 1.1; F[(j * f + i) * 3 + 2] *= 1.3; } }     // where it was cut
    g.computeVertexNormals(); const N = g.attributes.normal; for (let j = 0; j <= seg; j++) { const a = j * f, b = a + n, v = V(N.getX(a) + N.getX(b), N.getY(a) + N.getY(b), N.getZ(a) + N.getZ(b)).normalize(); N.setXYZ(a, v.x, v.y, v.z); N.setXYZ(b, v.x, v.y, v.z); } g.userData.tono = F; return g; };
  const g = hace(seg, 7, 7); return fine() && !half() ? doble(hace(Math.round(seg * 1.6), Q.level === 'med' ? 14 : 24, 6), g) : g;
}
/** A tin with its lid pressed on, its beads and a paper label gone a little brown; r and h its size. */
export function lata(b, x, y, z, col, { r = 0.05, h = 0.16, papel = 0xe8d9b4, ry = 0, tapa = null } = {}) {
  const c = liso(col, 0.42, 0.4), e = 0.0022; b.at(x, y, z, ry, () => {
    b.put(c, lathe([[0, 0.002], [r - 0.004, 0.002], [r - 0.002, 0], [r + e, 0.001], [r + e, 0.004], [r, 0.006], [r, h * 0.22], [r + e * 0.6, h * 0.235], [r, h * 0.25], [r, h * 0.74], [r + e * 0.6, h * 0.755], [r, h * 0.77], [r, h * 0.86]], 16), 0, 0, 0);
    b.put(tapa ? liso(tapa, 0.3, 0.7) : c, lathe([[r + 0.0012, h * 0.8], [r + 0.0032, h * 0.802], [r + 0.0032, h * 0.965], [r - 0.001, h], [r - 0.006, h * 0.992], [r - 0.009, h * 0.965], [r * 0.4, h * 0.975], [0, h * 0.985]], 16), 0, 0, 0);
    b.put(liso(papel, 0.75), lathe([[r + 0.0008, h * 0.3], [r + 0.0008, h * 0.69]], 16), 0, 0, 0); for (const q of [0.34, 0.65]) b.put(liso(col, 0.55), lathe([[r + 0.0013, h * q - 0.0014], [r + 0.0013, h * q + 0.0014]], 16), 0, 0, 0);
    const k = sheet(6, 1, (u, v) => { const t = (u - 0.5) * 0.9, w = r + 0.0014, m = 1 - Math.abs(u - 0.5) * 2; return [sin(t) * w, h * (0.495 + (v - 0.5) * 0.2 * Math.sqrt(m + 0.02)), cos(t) * w]; }); b.put(liso(col, 0.55), k); }); return b;
}
/** The coffee machine of a corner bar, of the kind that stands up: an enamelled foot, a boiler like a bell with its brass bands, two arms, a gauge, a pipe for the steam. Its front to +z; 0.44 wide, 0.7 high. */
export function cafetera(b, x, y, z, { esmalte = 0xa83324, ry = 0, tazas = 4 } = {}) {
  const e = liso(esmalte, 0.15, 0), ac = liso(0xc3c7c9, 0.15, 0.85), la = liso(0xb98a3a, 0.3, 0.85), ne = liso(0x17130f, 0.3), g = lathe;
  b.at(x, y, z, ry, () => {
    for (const s of [-1, 1]) for (const q of [-1, 1]) b.cyl(ne, 0.016, 0.02, 0.02, s * 0.17, 0, q * 0.11, 12); b.box(e, 0.44, 0.075, 0.31, 0, 0.018, 0); b.box(ac, 0.452, 0.012, 0.322, 0, 0.09, 0);
    b.box(ne, 0.3, 0.004, 0.1, 0, 0.1, 0.09); for (let i = 0; i < 12; i++) b.rod(ac, [-0.143 + i * 0.026, 0.107, 0.042], [-0.143 + i * 0.026, 0.107, 0.138], 0.0026, 5); for (const q of [0.041, 0.139]) b.rod(ac, [-0.15, 0.107, q], [0.15, 0.107, q], 0.0034, 6);     // where it drips
    b.put(ac, g([[0.128, 0.1], [0.132, 0.106], [0.128, 0.116], [0.108, 0.124], [0.1, 0.14], [0.1, 0.42], [0.108, 0.43], [0.112, 0.44], [0.108, 0.45], [0.1, 0.47], [0.082, 0.51], [0.05, 0.545], [0.02, 0.56], [0.014, 0.566], [0.014, 0.578], [0.022, 0.59], [0.022, 0.604], [0.012, 0.618], [0.004, 0.64], [0, 0.65]], 20), 0, 0, -0.035);
    b.put(e, g([[0.1012, 0.19], [0.1025, 0.194], [0.1025, 0.256], [0.1012, 0.26]], 20), 0, 0, -0.035); for (const q of [0.168, 0.282, 0.398]) b.put(la, g([[0.1, q - 0.007], [0.1035, q - 0.005], [0.105, q], [0.1035, q + 0.005], [0.1, q + 0.007]], 20), 0, 0, -0.035);
    for (const s of [-1, 1]) {      // the arms: a neck out of the boiler, the head, the cup of the filter and its handle
      b.put(la, tube([[s * 0.05, 0.33, 0.045], [s * 0.075, 0.332, 0.075], [s * 0.085, 0.322, 0.1], [s * 0.085, 0.3, 0.105]], 0.014, 10, 6)); b.put(ac, g([[0, 0.03], [0.02, 0.03], [0.034, 0.02], [0.036, 0.0], [0.034, -0.004], [0.031, -0.006], [0.031, -0.026], [0.02, -0.036], [0.008, -0.038], [0.006, -0.05], [0, -0.05]], 14), s * 0.085, 0.275, 0.105);
      b.at(s * 0.085, 0.26, 0.105, s * 0.35, () => { b.rod(ac, [0, 0, 0.03], [0, -0.004, 0.06], 0.0065, 8); b.put(ne, g([[0, 0], [0.009, 0.001], [0.0115, 0.012], [0.0105, 0.05], [0.0135, 0.085], [0.011, 0.1], [0, 0.104]], 10), 0, -0.004, 0.058, PI / 2 + 0.05); });
      b.put(ac, tube([[s * 0.098, 0.3, -0.035], [s * 0.15, 0.3, -0.03], [s * 0.172, 0.285, -0.015], [s * 0.178, 0.2, 0.01], [s * 0.182, 0.15, 0.022]], 0.005, 14, 6)); b.put(ne, g([[0, 0], [0.016, 0.002], [0.019, 0.009], [0.016, 0.016], [0, 0.018]], 10), s * 0.15, 0.308, -0.03); }
    b.put(la, g([[0, 0], [0.027, 0], [0.03, 0.004], [0.03, 0.012], [0.026, 0.016], [0.024, 0.012], [0, 0.012]], 16), 0, 0.345, 0.062, PI / 2); b.put(liso(0xf4efe0, 0.3), g([[0.0235, 0.0126], [0, 0.0128]], 16), 0, 0.345, 0.062, PI / 2); b.rod(ne, [-0.004, 0.34, 0.0756], [0.013, 0.358, 0.0756], 0.0011, 4);
    const lo = liso(0xf3f0e6, 0.15); for (let i = 0; i < tazas; i++) b.put(lo, g([[0, 0.003], [0.017, 0.003], [0.018, 0], [0.02, 0.002], [0.029, 0.022], [0.032, 0.046], [0.0305, 0.046], [0.0275, 0.023], [0.016, 0.008], [0, 0.007]], 12), i < 2 ? (i ? 0.085 : -0.085) : -0.19 + (i - 2) * 0.38, i < 2 ? 0.11 : 0.103, i < 2 ? 0.1 : 0.085);
  }); return b;
}
/** A glass case on a counter: w long (x), h, d; the open side is -z. Returns the height of its floor and of its shelf. */
export function vitrina(b, w, h, d, x, y, z, { shelf = true, trim = 'bronce', foot = 'marmol', ry = 0 } = {}) {
  b.at(x, y, z, ry, () => { b.box(foot, w, 0.05, d, 0, 0, 0); const t = 0.018, c = cristal(); for (const s of [-1, 1]) for (const q of [-1, 1]) b.box(trim, t, h, t, s * (w / 2 - t / 2), 0.05, q * (d / 2 - t / 2)); for (const q of [-1, 1]) { b.box(trim, w, t, t, 0, h + 0.05 - t, q * (d / 2 - t / 2)); } for (const s of [-1, 1]) b.box(trim, t, t, d, s * (w / 2 - t / 2), h + 0.05 - t, 0);
    b.put(c, quad(w - t, h - t), 0, 0.05 + h / 2, d / 2 - 0.004); for (const s of [-1, 1]) b.put(c, quad(d - t, h - t), s * (w / 2 - 0.004), 0.05 + h / 2, 0, 0, PI / 2); b.put(c, quad(w, d), 0, h + 0.052, 0, -PI / 2); if (shelf) { b.box(c, w - 0.03, 0.008, d * 0.72, 0, 0.05 + h * 0.5, -d * 0.1); } b.col(w, h + 0.05, d, 0, 0, 0, 0, false); });
  return [y + 0.05, y + 0.05 + h * 0.5 + 0.008];
}
/** A small beer, a tall sherry glass, a jug... stood at x, y, z. */
export function copa(b, kind, x, y, z, full = 1) {
  const c = cristal(); if (kind === 'cana') { b.put(c, lathe([[0, 0.004], [0.024, 0], [0.025, 0.012], [0.033, 0.115], [0.032, 0.115], [0.0235, 0.014], [0, 0.012]], 12), x, y, z); if (full) { const h = 0.012 + 0.083 * full; b.put(liquido(0xe0a02c, 0.86), lathe([[0, 0.0125], [0.0234, 0.0125], [0.0234 + 0.0075 * full, h], [0, h]], 12), x, y, z); b.put(liso(0xfffaf0, 0.8), lathe([[0, h], [0.0232 + 0.0078 * full, h], [0.0325, h + 0.014], [0.026, h + 0.021], [0, h + 0.023]], 12), x, y, z); } }
  else if (kind === 'catavino') { b.put(c, lathe([[0, 0.002], [0.026, 0], [0.024, 0.005], [0.004, 0.01], [0.0035, 0.07], [0.012, 0.078], [0.022, 0.1], [0.021, 0.14], [0.017, 0.165], [0.016, 0.165], [0.02, 0.14], [0.021, 0.1], [0, 0.078]], 12), x, y, z); if (full) b.put(liquido(0xe8cf7a, 0.7), lathe([[0, 0.08], [0.012, 0.082], [0.0205, 0.1], [0.0205, 0.1 + 0.03 * full], [0, 0.1 + 0.03 * full]], 12), x, y, z); }
  return b;
}
/** A hanging lamp with a glass globe. */
export function globo(b, x, y, z, drop = 0.8, o = {}) { b.rod('hierro', [x, y, z], [x, y - drop, z], 0.008, 5); b.put(o.metal ?? 'bronce', lathe([[0, 0.12], [0.03, 0.11], [0.07, 0.06], [0.085, 0.03], [0.09, 0]], 12), x, y - drop - 0.06, z); b.put('vidrio', lathe([[0, -0.2], [0.06, -0.185], [0.105, -0.13], [0.115, -0.08], [0.1, -0.03], [0.07, 0]], 14), x, y - drop - 0.05, z); if (o.light !== false) b.light(x, y - drop - 0.2, z, { intensity: o.k ?? 1, range: o.range ?? 9, color: o.color ?? 0xffb45e }); return b; }
/** An awning of striped cloth over the street. */
export function toldo(b, w, out, y, z, cols = ['#f3ead2', '#1f5a3a'], drop = 0.55) {
  const m = pintura('toldo' + cols, 256, 64, (c, W, H) => { cols.forEach((q, i) => { c.fillStyle = q; c.fillRect(i * W / cols.length, 0, W / cols.length + 1, H); }); for (let i = 0; i < 900; i++) { c.fillStyle = `rgba(${i % 2 ? '255,255,255' : '40,30,20'},.05)`; c.fillRect(Math.random() * W, Math.random() * H, 1 + Math.random() * 9, 1); } }, { rough: 0.95, both: true, repeat: 1 }), n = Math.round(w / 0.36);
  const g = sheet(n * 2, 3, (u, v) => [(u - 0.5) * w, y - drop * (1 - v) - 0.02 * Math.abs(sin(u * n * PI)) * (1 - v), z + out * (1 - v)]), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * n / 2); b.put(m, g);
  const f = sheet(n * 6, 1, (u, v) => { const q = (u * n) % 1; return [(u - 0.5) * w, y - drop - 0.02 * Math.abs(sin(u * n * PI)) - (1 - v) * (0.12 + 0.05 * sin(q * PI)), z + out + 0.01]; }), fu = f.attributes.uv; for (let i = 0; i < fu.count; i++) fu.setX(i, fu.getX(i) * n / 2); b.put(m, f); b.rod('hierro', [-w / 2, y - drop, z + out], [w / 2, y - drop, z + out], 0.014, 5); for (const s of [-1, 1]) b.rod('hierro', [s * w / 2, y - drop, z + out], [s * w / 2, y - drop * 0.4, z], 0.011, 5); return b;
}
/** A crumpled paper napkin or two on the floor, as in every bar that is any good. */
export function servilletas(b, n, x0, z0, x1, z1, seed = 3, y = 0.004) { const R = rng(seed), m = liso(0xf1eee4, 0.95, 0, { side: THREE.DoubleSide }); for (let i = 0; i < n; i++) { const s = 0.035 + R() * 0.03, k = R() * 9; b.put(m, sheet(3, 3, (u, v) => [(u - 0.5) * s * 2, 0.012 * (1 + sin(u * 9 + k) * cos(v * 7 + k * 2)) + 0.004, (v - 0.5) * s * 2]), x0 + R() * (x1 - x0), y, z0 + R() * (z1 - z0), 0, R() * 6); } return b; }
/** The upper floor of a front: wall, balconies, cornice. */
export function pisoAlto(b, K, w, { y0 = 4.4, y1 = 7.6, mat = 'cal', trim = 'albero', n = 3, seed = 1, lit = [1], tile = 'azulejoA', depth = 0.3 } = {}) {
  const e = w / n, ow = 1.15, oh = 2.05, yb = y0 + 0.2; let px = -w / 2; for (let i = 0; i < n; i++) { const c = -w / 2 + e * (i + 0.5); b.box(mat, c - ow / 2 - px, y1 - y0, depth, (px + c - ow / 2) / 2, y0, -depth / 2); b.box(mat, ow, y1 - yb - oh, depth, c, yb + oh, -depth / 2); b.box(mat, ow, yb - y0, depth, c, y0, -depth / 2); px = c + ow / 2; const g = K.window({ w: ow, h: oh, balcony: true, reja: false, shutters: true, lit: lit.includes(i), seed: seed + i * 7, trim }); g.userData = {}; b.add(g, c, yb, 0); }
  b.box(mat, w / 2 - px, y1 - y0, depth, (px + w / 2) / 2, y0, -depth / 2); b.box(trim, w + 0.1, 0.16, 0.5, 0, y1 - 0.02, -0.12); b.box(trim, w + 0.16, 0.08, 0.6, 0, y1 + 0.14, -0.1); b.box(mat, w, 0.7, 0.24, 0, y1 + 0.2, -0.16); b.box(trim, w + 0.06, 0.08, 0.34, 0, y1 + 0.9, -0.16); b.col(w, y1 - y0 + 0.9, depth, 0, y0, -depth / 2, 0, false); return b;
}
// ------------------------------------------------------------------ rooms and fronts
/** The wall of a front with its holes. huecos: [{ x, w, y0, y1 }] from left to right (y0 = 0 for a door). Solid, 0.34 thick, plastered inside with `dentro`. */
export function frente(b, w, h, huecos, { mat = 'cal', dentro = 'albero', t = 0.34, zocalo = null, alto = 0.9, umbral = 'piedra' } = {}) {
  const seg = (x0, x1, y0, y1) => { if (x1 - x0 < 0.02 || y1 - y0 < 0.02) return; b.solid(mat, x1 - x0, y1 - y0, t, (x0 + x1) / 2, y0, -t / 2); const k = b.dentro; b.dentro = 0.1; b.box(dentro, x1 - x0, y1 - y0, 0.02, (x0 + x1) / 2, y0, -t - 0.01); b.dentro = k; if (zocalo && y0 < 0.1) b.box(zocalo, x1 - x0, min(alto, y1), 0.03, (x0 + x1) / 2, 0, 0.015); };
  let px = -w / 2; for (const q of [...huecos].sort((a, c) => a.x - c.x)) { seg(px, q.x - q.w / 2, 0, h); seg(q.x - q.w / 2, q.x + q.w / 2, q.y1, h); if (q.y0 > 0.02) seg(q.x - q.w / 2, q.x + q.w / 2, 0, q.y0); else b.box(umbral, q.w + 0.2, 0.03, t + 0.3, q.x, -0.014, -t / 2 + 0.05); px = q.x + q.w / 2; } seg(px, w / 2, 0, h); return b;
}
/** The room behind a front: floor, three walls and ceiling, with their colliders. zocalo: tiles or boards up to `alto`. */
export function sala(b, w, d, h, { suelo = 'barro', pared = 'albero', zocalo = null, alto = 1.2, cenefa = 'madera', techo = 'madera', vigas = 0, t = 0.34 } = {}) {
  b.dentro ||= 0.1; b.box(suelo, w - 0.1, 0.4, d - t + 0.05, 0, -0.39, -(d + t) / 2); b.col(w, 0.5, d, 0, -0.49, -d / 2); b.box(techo, w, 0.06, d - t, 0, h, -(d + t) / 2); b.col(w, 0.2, d, 0, h, -d / 2, 0, false);
  const wall = (len, x, z, ry) => b.at(x, 0, z, ry, () => { b.box(pared, len, h, 0.2, 0, 0, -0.1); b.col(len, h + 0.5, 0.2, 0, 0, -0.1); if (zocalo) { b.box(zocalo, len, alto, 0.03, 0, 0.09, 0.015); if (cenefa) b.box(cenefa, len, 0.06, 0.055, 0, alto + 0.08, 0.025); b.box(cenefa ?? 'madera', len, 0.1, 0.045, 0, 0, 0.02); } });
  wall(w, 0, -d + 0.2, 0); wall(d - t, -w / 2 + 0.2, -(d + t) / 2 + 0.1, PI / 2); wall(d - t, w / 2 - 0.2, -(d + t) / 2 + 0.1, -PI / 2); for (let i = 0; i < vigas; i++) b.box('madera', 0.13, 0.18, d - t - 0.2, -w / 2 + 0.5 + i * (w - 1) / max(1, vigas - 1), h - 0.18, -(d + t) / 2); return b;
}
/** Marble or metal on a carcass: a counter of length l along x, its front to +z. */
export function mostrador(b, l, { h = 1.05, d = 0.62, cuerpo = 'madera', tapa = 'marmol', panel = null, rodapie = 'negro', vuelo = 0.07, paneles = 0 } = {}, x = 0, y = 0, z = 0, ry = 0) {
  return b.at(x, y, z, ry, () => { b.box(cuerpo, l, h - 0.05, d, 0, 0, 0); b.box(rodapie, l - 0.02, 0.09, 0.02, 0, 0, d / 2 + 0.003); b.box(tapa, l + 0.06, 0.05, d + vuelo * 2, 0, h - 0.05, 0); b.col(l, h, d + vuelo, 0, 0, 0); if (panel && !paneles) b.box(panel, l - 0.12, h - 0.3, 0.02, 0, 0.14, d / 2 + 0.008); for (let i = 0; i < paneles; i++) { const e = l / paneles, X = -l / 2 + e * (i + 0.5); if (panel) b.box(panel, e - 0.16, h - 0.36, 0.016, X, 0.17, d / 2 + 0.008); for (const s of [-1, 1]) { b.box(cuerpo, 0.035, h - 0.32, 0.03, X + s * (e / 2 - 0.08), 0.15, d / 2 + 0.012); b.box(cuerpo, e - 0.13, 0.035, 0.03, X, s < 0 ? 0.13 : h - 0.2, d / 2 + 0.012); } } });
}
/** Shelves against a wall (its face at z = 0, looking +z). Gives back the heights of the boards. */
export function estante(b, l, ys, { d = 0.3, mat = 'madera', fondo = null, lados = true, techo = null, div = 0 } = {}, x = 0, z = 0, ry = 0, y = 0) {
  b.at(x, y, z, ry, () => { const y0 = min(...ys) - 0.02, y1 = techo ?? max(...ys) + 0.42; if (fondo) b.box(fondo, l, y1 - y0, 0.02, 0, y0, 0.01); for (const q of ys) b.box(mat, l, 0.028, d, 0, q - 0.028, d / 2); if (lados) for (const s of [-1, 1]) b.box(mat, 0.035, y1 - y0, d + 0.02, s * l / 2, y0, d / 2); for (let i = 1; i < div; i++) b.box(mat, 0.028, y1 - y0, d, -l / 2 + i * l / div, y0, d / 2); if (techo) { b.box(mat, l + 0.1, 0.07, d + 0.08, 0, techo, d / 2); b.box(mat, l + 0.18, 0.035, d + 0.14, 0, techo + 0.07, d / 2); } }); return ys;
}
/** One of the sculpted goods, its light copy (or a chosen one whole), stood at x, y, z. */
/** What is sold in a paper cone stands in a ring of wire. */
const CONOS = { boquerones: 1, altramuces: 1 };
export const percha = (b, s = 1) => { const m = liso(0xb4b6b4, 0.3, 0.7), P = [], q = i => { const t = i / 20 * 2 * PI; return [cos(t) * 0.0285 * s, 0.074 * s, sin(t) * 0.0285 * s]; }; for (let i = 0; i <= 20; i++) P.push(q(i)); b.put(m, tube(P, 0.0016 * s, 40, 5), 0, 0, 0); for (let i = 0; i < 3; i++) { const t = i * 2.094 + 0.4, c = cos(t), k = sin(t); b.rod(m, [c * 0.029 * s, 0.074 * s, k * 0.029 * s], [c * 0.036 * s, 0.001, k * 0.036 * s], 0.0016 * s, 5); } };
export function pieza(b, n, x, y, z, ry = 0, s = 1, rx = 0, rz = 0, entera = false) { if (CONOS[n] && !rx && !rz) b.at(x, y, z, ry, () => percha(b, s)); const g = entera ? enteros(n) : ligera(n); if (g) b.put(g.mat, g.geo, x, y, z, rx, ry, rz, s); return b; }
/** A chair and what sits on it: returns the seat for whoever comes. */
export const asiento = (cx, cz, yaw, dist = 0.5, y = 0, extra = {}) => { const a = yaw * PI / 180, f = [sin(a), cos(a)], x = cx + f[0] * 0.2, z = cz + f[1] * 0.2; return { x, y, z, yaw, mesa: [x + f[0] * dist * 0.62, y + 0.752, z + f[1] * dist * 0.62], sal: [cx - f[0] * 0.1 + f[1] * 0.75, cz - f[1] * 0.1 - f[0] * 0.75], ...extra }; };
export const limpia = g => { g.userData = {}; return g; };
/** Light behind glass: a strip lamp under a shelf that shows but costs no lamp. */
export const tira = (b, w, x, y, z, ry = 0) => b.at(x, y, z, ry, () => b.box('vidrio', w, 0.012, 0.02, 0, 0, 0));
export { quad, V, INK };
