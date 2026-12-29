// What Plaza de Armas is made of: the baked pieces (tools/estacion), the iron of the vault, the tracery of the great window, the board of
// split flaps, the painted lettering, the trains that can leave and the steam. js/districts/estacion.js puts it all in its place.
import * as THREE from 'three';
import { Q, rng } from '../core.js';
import { escribe, rotula, letrerillo, marco, gasta } from '../rotulo.js';

const BASE = new URL('../../assets/estacion/', import.meta.url), PI = Math.PI, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (v, a, b) => Math.min(b, Math.max(a, v)), sst = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// ------------------------------------------------------------------ the baked sheets
const SHEETS = { maquina: ['loco', 'tender', 'rueda', 'ruedaV', 'acople', 'biela', 'cruceta'], coches: ['coche', 'furgon', 'puerta', 'saca'], fachada: ['portico', 'torre', 'pabellon', 'taquilla', 'persiana'], nave: ['nave', 'ciego'], cosas: ['reloj', 'farola', 'aplique', 'banco', 'topera', 'senal', 'brazo', 'marco', 'palanca', 'maleta', 'maletin', 'maletag', 'bolsa', 'baul', 'carretilla', 'cajon', 'percha', 'reja'] };
async function pic(file, size, srgb, alpha = false) {
  const b = await (await fetch(new URL(file, BASE))).blob(), im = await createImageBitmap(b, { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none', ...(size ? { resizeWidth: size, resizeHeight: size, resizeQuality: 'high' } : {}) });
  const t = new THREE.Texture(im); t.flipY = false; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = Q.level === 'low' ? 2 : 8; t.format = THREE.RGBAFormat; t.needsUpdate = true; return t;
}
/** Everything that was modelled: { mat: { sheet: Material }, geo: { piece: BufferGeometry }, of: { piece: sheet } }. A new set for every visit, freed with the world. */
export async function loadPieces() {
  const [{ GLTFLoader }, { MeshoptDecoder }] = await Promise.all([import('../../vendor/three-addons/loaders/GLTFLoader.js'), import('../../vendor/three-addons/libs/meshopt_decoder.module.js')]);
  const low = Q.level === 'low', top = Q.level === 'high' || Q.level === 'ultra', S = top ? 2048 : 1024, N = top ? 2048 : 1024, R = top ? 1024 : 512, P = { mat: {}, geo: {}, of: {} }, gl = new GLTFLoader(); gl.setMeshoptDecoder(MeshoptDecoder);
  await Promise.all(Object.entries(SHEETS).map(async ([s, names]) => {
    const [g, map, normalMap, r, dark] = await Promise.all([gl.loadAsync(new URL(s + '.glb', BASE).href), pic(s + '.webp', S, true), low ? null : pic(s + '_n.webp', N), low ? null : pic(s + '_r.webp', R), s === 'maquina' || s === 'coches' ? pic(s + '_negra.webp', S / 2, true) : null]);
    const make = (name, col) => { const m = new THREE.MeshStandardMaterial(low ? { name, map: col, roughness: 0.75, metalness: 0 } : { name, map: col, normalMap, aoMap: r, roughnessMap: r, metalnessMap: r, roughness: 1, metalness: 1 }); m.userData.own = true; if (!low) m.addEventListener('dispose', () => { normalMap.dispose(); r.dispose(); }); return m; };
    P.mat[s] = make('est_' + s, map); if (dark) P.mat[s + '_negra'] = make('est_' + s + '_negra', dark);
    g.scene.updateMatrixWorld(true); g.scene.traverse(o => { if (!o.isMesh) return; const n = o.name || o.parent.name, q = o.geometry.clone(); for (const k of ['position', 'normal', 'uv']) { const a = q.attributes[k]; if (!a) continue; const f = new Float32Array(a.count * a.itemSize); for (let i = 0; i < a.count; i++) { f[i * a.itemSize] = a.getX(i); f[i * a.itemSize + 1] = a.getY(i); if (a.itemSize > 2) f[i * a.itemSize + 2] = a.getZ(i); } q.setAttribute(k, new THREE.BufferAttribute(f, a.itemSize)); } q.applyMatrix4(o.matrixWorld); P.geo[n] = q; });
    for (const n of names) { P.of[n] = s; if (low && P.geo[n + '_l']) P.geo[n] = P.geo[n + '_l']; if (!P.geo[n]) console.warn('estacion: no piece', n); }
  }));
  P.mesh = (n, dark = false) => new THREE.Mesh(P.geo[n], P.mat[P.of[n] + (dark ? '_negra' : '')]);
  return P;
}

// ------------------------------------------------------------------ geometry by the metre
/** Collects simple shapes by material and hands them over as one group. */
export class Pila {
  constructor() { this.m = new Map(); }
  q(mat, a, b, c, d, uv = null) { // a quad, seen from the side where it runs anticlockwise
    let k = this.m.get(mat); if (!k) this.m.set(mat, k = { p: [], n: [], u: [], i: [] }); const o = k.p.length / 3, n = V().subVectors(b, a).cross(V().subVectors(d, a)).normalize(), L = a.distanceTo(b), H = a.distanceTo(d), U = uv ?? [0, 0, L, 0, L, H, 0, H];
    for (const v of [a, b, c, d]) { k.p.push(v.x, v.y, v.z); k.n.push(n.x, n.y, n.z); } k.u.push(...U); k.i.push(o, o + 1, o + 2, o, o + 2, o + 3); return this;
  }
  barra(mat, a, b, w, h, up = V(0, 1, 0), caps = false) { // a bar from a to b, w across and h along up
    const t = V().subVectors(b, a).normalize(), s = V().crossVectors(t, up).normalize(); if (s.lengthSq() < 0.5) s.set(1, 0, 0).cross(t).normalize(); const u = V().crossVectors(s, t).normalize(), X = s.multiplyScalar(w / 2), Y = u.multiplyScalar(h / 2), c = (p, i, j) => p.clone().addScaledVector(X, i).addScaledVector(Y, j);
    const A = [c(a, 1, 1), c(a, -1, 1), c(a, -1, -1), c(a, 1, -1)], B = [c(b, 1, 1), c(b, -1, 1), c(b, -1, -1), c(b, 1, -1)]; for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; this.q(mat, A[i], B[i], B[j], A[j]); }
    if (caps) { this.q(mat, A[0], A[1], A[2], A[3]); this.q(mat, B[3], B[2], B[1], B[0]); } return this;
  }
  /** A flat strip along a line of the plane z: w wide, d deep, centred on z. */
  cinta(mat, pts, w, d, z = 0, closed = false) {
    const n = pts.length, L = [], R = []; for (let i = 0; i < n; i++) { const a = pts[closed ? (i + n - 1) % n : Math.max(0, i - 1)], p = pts[i], b = pts[closed ? (i + 1) % n : Math.min(n - 1, i + 1)]; let ax = p[0] - a[0], ay = p[1] - a[1], bx = b[0] - p[0], by = b[1] - p[1]; const la = Math.hypot(ax, ay), lb = Math.hypot(bx, by); if (la > 1e-6) { ax /= la; ay /= la; } else { ax = bx / lb; ay = by / lb; } if (lb > 1e-6) { bx /= lb; by /= lb; } else { bx = ax; by = ay; } let mx = ax + bx, my = ay + by; const lm = Math.hypot(mx, my) || 1; mx /= lm; my /= lm; const k = w / 2 / Math.max(0.5, mx * ax + my * ay); L.push([p[0] - my * k, p[1] + mx * k]); R.push([p[0] + my * k, p[1] - mx * k]); }
    const f = (p, s) => V(p[0], p[1], z + s * d / 2); for (let i = 0; i < (closed ? n : n - 1); i++) { const j = (i + 1) % n; this.q(mat, f(R[i], 1), f(R[j], 1), f(L[j], 1), f(L[i], 1)); this.q(mat, f(L[i], -1), f(L[j], -1), f(R[j], -1), f(R[i], -1)); this.q(mat, f(L[i], 1), f(L[j], 1), f(L[j], -1), f(L[i], -1)); this.q(mat, f(R[i], -1), f(R[j], -1), f(R[j], 1), f(R[i], 1)); } return this;
  }
  grupo() { const g = new THREE.Group(); for (const [mat, k] of this.m) { const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(k.p, 3)); b.setAttribute('normal', new THREE.Float32BufferAttribute(k.n, 3)); b.setAttribute('uv', new THREE.Float32BufferAttribute(k.u, 2)); b.setIndex(k.i); g.add(new THREE.Mesh(b, mat)); } return g; }
}

// ------------------------------------------------------------------ the hall: half an ellipse of iron on brick walls
export const HALL = { w: 15, wall: 9.5, rise: 7.8, len: 105, bay: 7 };
const arcY = (x, a = HALL.w, b = HALL.rise, y0 = HALL.wall) => y0 + b * Math.sqrt(Math.max(0, 1 - (x / a) ** 2)), arcP = (t, a, b, y0) => [a * Math.cos(t), y0 + b * Math.sin(t)];
/** One rib of the vault on the plane z 0. */
export function rib(mat, gold) {
  const P = new Pila(), n = Q.level === 'low' ? 14 : 22, A = [], B = []; for (let i = 0; i <= n; i++) { const t = PI * i / n; A.push(arcP(t, 14.9, 7.65, 9.5)); B.push(arcP(t, 13.95, 6.75, 9.35)); }
  P.cinta(mat, A, 0.16, 0.24); P.cinta(mat, B, 0.13, 0.22); for (let i = 0; i < n; i++) { const p = i % 2 ? A[i] : B[i], q = i % 2 ? B[i + 1] : A[i + 1]; P.barra(mat, V(...p, 0), V(...q, 0), 0.07, 0.07, V(0, 0, 1)); if (i) P.barra(mat, V(...A[i], 0), V(...B[i], 0), 0.05, 0.05, V(0, 0, 1)); }
  for (const s of [-1, 1]) { const c = []; for (let i = 0; i <= 8; i++) { const t = PI / 2 * i / 8; c.push([s * (14.55 - 1.7 * (1 - Math.cos(t))), 8.5 + 1.95 * Math.sin(t)]); } P.cinta(mat, c, 0.1, 0.16); for (const [r, x, y] of [[0.36, 14.25, 9.75], [0.22, 13.72, 10.32]]) { const o = []; for (let i = 0; i < 12; i++) o.push([s * x + r * Math.cos(i * PI / 6), y + r * Math.sin(i * PI / 6)]); P.cinta(mat, o, 0.05, 0.1, 0, true); } }
  if (gold) for (const x of [-8, 0, 8]) P.cinta(gold, [0, 1, 2, 3, 4, 5, 6, 7].map(i => [x * 0.93 + 0.24 * Math.cos(i * PI / 4), arcY(x * 0.93, 13.95, 6.75, 9.35) - 0.36 + 0.24 * Math.sin(i * PI / 4)]), 0.05, 0.08, 0, true);
  return P.grupo();
}
/** The skin of the vault between z0 and z1: boards at the sides, a strip of glass along the crown. */
export function skin(z0, z1, boards, zinc, glass, iron) {
  const P = new Pila(), n = 20, T = i => { const t = PI * i / n; return arcP(t, 15.05, 7.85, 9.5); }, L = Math.abs(z1 - z0), hi = Math.max(z0, z1), lo = Math.min(z0, z1); let u = 0;
  for (let i = 0; i < n; i++) { const a = T(i), b = T(i + 1), d = Math.hypot(b[0] - a[0], b[1] - a[1]), clear = i >= 7 && i < 13; const uv = [0, u, L, u, L, u + d, 0, u + d]; P.q(clear ? glass : boards, V(a[0], a[1], lo), V(a[0], a[1], hi), V(b[0], b[1], hi), V(b[0], b[1], lo), uv.map((v, k) => clear ? v / 1.4 : v)); if (!clear) P.q(zinc, V(b[0] * 1.012, b[1] + 0.16, lo), V(b[0] * 1.012, b[1] + 0.16, hi), V(a[0] * 1.012, a[1] + 0.16, hi), V(a[0] * 1.012, a[1] + 0.16, lo), uv); u += d; }
  for (const i of [1, 3, 5, 7, 10, 13, 15, 17, 19]) { const p = arcP(PI * i / n, 14.86, 7.6, 9.5); P.barra(iron, V(p[0], p[1], lo), V(p[0], p[1], hi), 0.1, 0.18); }
  for (let z = lo + 1.4; z < hi; z += 1.4) for (let i = 7; i < 13; i++) { const a = T(i), b = T(i + 1); if (Q.level !== 'low') P.barra(iron, V(a[0], a[1] - 0.03, z), V(b[0], b[1] - 0.03, z), 0.035, 0.05); }
  return P.grupo();
}
/** The great window: nine lancets with two lights and a rose in each, cut to the curve of the vault. On the plane z 0, from y0 up. */
export function tracery(iron, gold, y0) {
  const P = new Pila(), lan = [], W = 10 / 3, low = Q.level === 'low', arc = (cx, cy, r, a, b, n) => Array.from({ length: n + 1 }, (_, i) => [cx + r * Math.cos(a + (b - a) * i / n), cy + r * Math.sin(a + (b - a) * i / n)]);
  const cusp = (cx, cy, R, k, dip, n, rot = 0) => Array.from({ length: k * n }, (_, i) => { const a = rot + 2 * PI * i / (k * n), f = Math.abs(Math.sin(k * (a - rot) / 2)); return [cx + (R - dip * (1 - f ** 0.7)) * Math.cos(a), cy + (R - dip * (1 - f ** 0.7)) * Math.sin(a)]; });
  for (let i = -4; i <= 4; i++) {
    const cx = i * W, a = 1.46; let s = 14; const ok = y => { for (let k = 0; k <= 10; k++) for (const sg of [-1, 1]) { const t = PI / 3 * k / 10, x = cx + sg * (a - 2 * a * (1 - Math.cos(t))), yy = y + 2 * a * Math.sin(t); if (Math.abs(x) > 14.6 || yy > arcY(x, 14.5, 7.3, 9.3)) return false; } return true; }; while (!ok(s) && s > y0 + 0.4) s -= 0.1;
    const top = s + a * Math.sqrt(3), n = low ? 5 : 9; lan.push({ cx, a, s, top }); const right = arc(cx - a, s, 2 * a, 0, PI / 3, n), left = arc(cx + a, s, 2 * a, PI, 2 * PI / 3, n);
    P.cinta(iron, [[cx + a, y0], ...right], 0.20, 0.34); P.cinta(iron, [[cx - a, y0], ...left], 0.20, 0.34); P.cinta(iron, [[cx, top - 0.05], [cx, arcY(cx, 14.6, 7.4, 9.4)]], 0.12, 0.2);
    const rr = 0.60, ry = s + 0.78; if (top > y0 + 4) { P.cinta(iron, arc(cx, ry, rr, 0, 2 * PI, low ? 12 : 20).slice(0, -1), 0.10, 0.24, 0, true); P.cinta(iron, cusp(cx, ry, rr - 0.06, 6, 0.2, low ? 4 : 6, PI / 6), 0.05, 0.12, 0, true); P.cinta(gold, arc(cx, ry, 0.13, 0, 2 * PI, 8).slice(0, -1), 0.05, 0.16, 0, true); }
    const b = 0.66, ss = Math.max(y0 + 0.6, s - 0.78); P.cinta(iron, [[cx, y0], [cx, ss + 0.5]], 0.12, 0.28);
    for (const q of [-1, 1]) { const c = cx + q * 0.73, m = low ? 4 : 6, l = arc(c + b, ss, 2 * b, PI, 2 * PI / 3, m), r = arc(c - b, ss, 2 * b, PI / 3, 0, m); P.cinta(iron, [...l, ...r], 0.09, 0.22); if (!low) for (const g of [-1, 1]) P.cinta(iron, [[c + g * b, ss - 0.35], [c + g * (b - 0.26), ss - 0.12], [c + g * (b - 0.12), ss + 0.22], [c + g * 0.2, ss + 0.42], [c, ss + b * 1.3]], 0.045, 0.12); }
    for (let y = y0 + 1.9; y < ss - 0.5; y += 1.9) P.cinta(iron, [[cx - a, y], [cx + a, y]], 0.09, 0.2);
  }
  const E = Array.from({ length: 33 }, (_, i) => arcP(PI * i / 32, 14.72, 7.5, 9.4)); P.cinta(iron, E, 0.42, 0.5); P.cinta(gold, E.map(([x, y]) => [x * 0.982, 9.4 + (y - 9.4) * 0.972]), 0.05, 0.54);
  for (let i = -4.5; i <= 4.5; i++) { const x = i * W, t = arcY(x, 14.6, 7.4, 9.3); if (Math.abs(x) < 14.8) P.cinta(iron, [[x, y0], [x, t]], 0.16, 0.44); } P.cinta(iron, [[-14.8, y0 + 0.12], [14.8, y0 + 0.12]], 0.3, 0.56); for (const s of [-1, 1]) P.cinta(iron, [[s * 14.75, y0], [s * 14.75, 9.6]], 0.34, 0.5);
  if (!low) for (let i = 1; i < 32; i++) { const [x, y] = arcP(PI * i / 32, 15.3, 8.15, 9.5), [x2, y2] = arcP(PI * (i + 0.5) / 32, 15.42, 8.3, 9.5); P.cinta(iron, [[x, y - 0.32], [x2, y2], [arcP(PI * (i + 1) / 32, 15.3, 8.15, 9.5)[0], arcP(PI * (i + 1) / 32, 15.3, 8.15, 9.5)[1] - 0.32]], 0.09, 0.12, 0.42); }     // the scalloped edge of the gable
  P.cinta(iron, Array.from({ length: 33 }, (_, i) => arcP(PI * i / 32, 15.35, 8.2, 9.5)), 0.3, 0.2, 0.42);
  P.barra(iron, V(0, 17.6, 0.3), V(0, 20.4, 0.3), 0.09, 0.09); for (const [y, r] of [[18.2, 0.24], [18.9, 0.15]]) P.cinta(gold, arc(0, y, r, 0, 2 * PI, 12).slice(0, -1), 0.08, 0.2, 0.3, true);
  return { group: P.grupo(), lancets: lan };
}
/** The far end of the hall: open below, a lattice of iron and glass above. On the plane z 0. */
export function northEnd(iron, gold, y0 = 8.9) {
  const P = new Pila(), E = Array.from({ length: 29 }, (_, i) => arcP(PI * i / 28, 14.72, 7.5, 9.4)); P.cinta(iron, E, 0.4, 0.44); for (const y of [y0, y0 + 0.95]) P.cinta(iron, [[-14.8, y], [14.8, y]], 0.2, 0.36); const n = 26; for (let i = 0; i < n; i++) { const a = -14.6 + 29.2 * i / n, b = -14.6 + 29.2 * (i + 1) / n; P.cinta(iron, i % 2 ? [[a, y0 + 0.9], [b, y0 + 0.05]] : [[a, y0 + 0.05], [b, y0 + 0.9]], 0.08, 0.14); }
  const top = y0 + 1; for (let k = -8; k <= 8; k++) for (const s of [-1, 1]) { const pts = []; for (let y = top; y < 17; y += 0.35) { const x = k * 3.4 + s * (y - top) * 0.62; if (Math.abs(x) < 14.6 && y < arcY(x, 14.6, 7.35, 9.4) && Math.hypot(x, y - 12.7) > 2.05) pts.push([x, y]); else if (pts.length > 1) { P.cinta(iron, [pts[0], pts.at(-1)], 0.07, 0.12); pts.length = 0; } else pts.length = 0; } if (pts.length > 1) P.cinta(iron, [pts[0], pts.at(-1)], 0.07, 0.12); }
  for (const [r, w] of [[2.05, 0.24], [1.55, 0.12]]) P.cinta(iron, Array.from({ length: 28 }, (_, i) => [r * Math.cos(i * PI / 14), 12.7 + r * Math.sin(i * PI / 14)]), w, 0.3, 0, true); P.cinta(gold, Array.from({ length: 28 }, (_, i) => [1.8 * Math.cos(i * PI / 14), 12.7 + 1.8 * Math.sin(i * PI / 14)]), 0.06, 0.34, 0, true); for (let i = 0; i < 12; i++) { const a = i * PI / 6 + PI / 12; P.barra(iron, V(1.6 * Math.cos(a), 12.7 + 1.6 * Math.sin(a), 0), V(2 * Math.cos(a), 12.7 + 2 * Math.sin(a), 0), 0.06, 0.1, V(0, 0, 1)); }
  return P.grupo();
}
/** The surface under the curve of the vault, from y0 up (for panes): on the plane z, looking at +z or -z. uv in metres / k. */
export function pane(mat, y0, z, front = true, k = 1.4, hole = null) {
  const s = new THREE.Shape(); s.moveTo(-14.6, y0); s.lineTo(14.6, y0); for (let i = 0; i <= 28; i++) s.lineTo(...arcP(PI * i / 28, 14.6, 7.4, 9.4)); if (hole) { const h = new THREE.Path(); h.absarc(0, hole[0], hole[1], 0, 2 * PI, true); s.holes.push(h); }
  const g = new THREE.ShapeGeometry(s, 6), u = g.attributes.uv, p = g.attributes.position; for (let i = 0; i < u.count; i++) u.setXY(i, p.getX(i) / k + 0.5, p.getY(i) / k); if (!front) g.rotateY(PI); const m = new THREE.Mesh(g, mat); m.position.z = z; return m;
}

// ------------------------------------------------------------------ painted by hand: leaded glass, lettering, the dial, the board
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d', { willReadFrequently: false })]; };
const tex = (c, rep = false) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
/** A tile of leaded panes, 4 x 4 lozenges, each of its own dirt. warm: lamplight behind it; else the moon. alpha says how much of what is behind is lost. */
export function leaded(kind = 'warm', seed = 3) {
  const N = 512, [c, g] = canvas(N, N), r = rng(seed), n = 2, d = N / n; g.clearRect(0, 0, N, N);
  if (kind === 'frost') {   // ground glass: nothing to see through it but light
    g.fillStyle = 'rgba(222,222,212,0.86)'; g.fillRect(0, 0, N, N); for (let i = 0; i < 260; i++) { const x = r() * N, y = r() * N, q = 30 + r() * 90, a = r() * 0.05; for (const ox of [-N, 0, N]) for (const oy of [-N, 0, N]) { const G = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, q), k = i % 2 ? '255,250,232' : '120,112,92'; G.addColorStop(0, `rgba(${k},${a})`); G.addColorStop(1, `rgba(${k},0)`); g.fillStyle = G; g.fillRect(x + ox - q, y + oy - q, 2 * q, 2 * q); } }
    return tex(c, true);
  }
  const cols = kind === 'warm' ? [[255, 196, 112], [255, 208, 134], [250, 182, 98], [255, 220, 156]] : [[74, 104, 170], [88, 122, 190], [66, 92, 156], [98, 130, 192]];
  const loz = (x, y, f, a, b) => { g.beginPath(); g.moveTo(x, y - d / 2); g.lineTo(x + d / 2, y); g.lineTo(x, y + d / 2); g.lineTo(x - d / 2, y); g.closePath(); const q = g.createLinearGradient(x - d / 2, y - d / 2, x + d / 2, y + d / 2); q.addColorStop(0, `rgba(${f},${a})`); q.addColorStop(1, `rgba(${f},${b})`); g.fillStyle = q; g.fill(); };
  for (let j = 0; j < n * 2; j++) for (let i = 0; i < n; i++) { let f = r.pick(cols), k = 0.82 + r() * 0.18; f = f.map(v => Math.round(v * k)); const a = 0.46 + r() * 0.12, b = a * (0.7 + r() * 0.3), x = (i + (j & 1) * 0.5) * d, y = j * d / 2; for (const ox of [0, N]) for (const oy of [0, N]) if (ox === 0 || x < d) if (oy === 0 || y < d) loz(x + ox, y + oy, f, a, b); }
  for (let i = 0; i < 700; i++) { g.fillStyle = `rgba(18,14,10,${r() * 0.07})`; const x = r() * N, y = r() * N; g.beginPath(); g.ellipse(x, y, 1 + r() * 9, 2 + r() * 26, 0, 0, 7); g.fill(); }
  g.strokeStyle = 'rgba(12,12,14,0.96)'; g.lineWidth = 9; for (let i = -n; i <= n * 2; i++) { g.beginPath(); g.moveTo(i * d, 0); g.lineTo(i * d + N, N); g.moveTo(i * d, N); g.lineTo(i * d + N, 0); g.stroke(); } g.fillStyle = 'rgba(12,12,14,1)'; for (let j = 0; j <= n * 2; j++) for (let i = 0; i <= n; i++) { g.beginPath(); g.arc((i + (j & 1) * 0.5) * d, j * d / 2, 9, 0, 7); g.fill(); }
  return tex(c, true);
}
/** All the words of the station on one sheet, painted by the game's own hands (js/rotulo.js). text('VIAJEROS', w, h, style) gives a plate ready to be put somewhere. */
const ESTILO = {   // ground, letters, hand, wear
  esmalte: ['#16306e', '#f3efe0', 'palo', 'chapa'], oro: [null, '#d9b25c', 'romana', 'oro'], plantilla: [null, '#1c1510', 'plantilla', 'madera'], papel: ['#d9cda8', '#2a211a', 'bodega', 'papel'],
  negro: ['#17191a', '#efe9d6', 'palo', 'chapa'], azul: ['#e9e6d8', '#1c3a80', 'romana', 'chapa'], rojo: ['#7c1a16', '#f1e6c8', 'bodega', 'chapa'], tiza: ['#1d2420', '#e8e4d6', 'tiza', 'tiza'], laton: ['#a9853f', '#2a1d0c', 'palo', 'chapa'],
};
export class Rotulos {
  constructor() { this.k = Q.level === 'low' ? 0.5 : 1; [this.c, this.g] = canvas(2048 * this.k, 1536 * this.k); this.g.scale(this.k, this.k); this.t = tex(this.c); this.x = this.y = 4; this.row = 0; this.mat = new THREE.MeshStandardMaterial({ name: 'est_rotulos', map: this.t, transparent: false, alphaTest: 0.4, roughness: 0.62, metalness: 0, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }); this.mat.userData.own = true; this.R = rng(5); }
  pon(w, h, draw, px = 150) {
    const W = Math.min(1000, Math.round(w * px)), H = Math.min(500, Math.round(h * px)); if (this.x + W + 4 > 2048) { this.x = 4; this.y += this.row + 6; this.row = 0; } if (this.y + H > 1534) console.warn('estacion: no room for more words'); const x = this.x, y = this.y, [c, g] = canvas(Math.ceil(W * this.k), Math.ceil(H * this.k)); g.scale(this.k, this.k); draw(g, W, H, this.R); this.g.drawImage(c, x, y, W, H); this.x += W + 6; this.row = Math.max(this.row, H); this.t.needsUpdate = true;
    const q = new THREE.PlaneGeometry(w, h), u = q.attributes.uv; for (let i = 0; i < 4; i++) u.setXY(i, (x + 1 + u.getX(i) * (W - 2)) / 2048, 1 - (y + 1 + (1 - u.getY(i)) * (H - 2)) / 1536); const m = new THREE.Mesh(q, this.mat); m.userData.noShadow = true; return m;
  }
  /** style: one of ESTILO. */
  text(s, w, h, style = 'esmalte', px = 150, o = {}) {
    return this.pon(w, h, (g, W, H, r) => {
      const [bg, col, mano, gasto] = ESTILO[style], bare = !bg, e = Math.min(H, W) * 0.07;
      if (bg) { g.fillStyle = bg; g.fillRect(0, 0, W, H); for (let i = 0; i < W * H / 900; i++) { g.fillStyle = `rgba(${style === 'papel' ? '90,64,30' : '0,0,0'},${r() * 0.12})`; g.beginPath(); g.ellipse(r() * W, r() * H, 1 + r() * 8, 1 + r() * 8, 0, 0, 7); g.fill(); } if (style !== 'papel' && style !== 'tiza') marco(g, e, e, W - 2 * e, H - 2 * e, Math.max(2, H * 0.025), col, { esquina: style === 'oro' || style === 'rojo' ? 'muesca' : 'recta' }); }
      letrerillo(g, W * (bare ? 0.02 : 0.08), H * (bare ? 0.05 : 0.17), W * (bare ? 0.96 : 0.84), H * (bare ? 0.9 : 0.66), s, { mano, col, gasto, k: style === 'plantilla' ? 0.5 : 0.35, oro: style === 'oro', sombra: style === 'oro' ? { x: 5, y: 5, col: '#140a04' } : style === 'rojo' ? { x: 5, y: 6, col: '#2b0605' } : undefined, debajo: style === 'papel' ? 'bastarda' : 'brocha', ...o });
      if (style === 'esmalte' || style === 'negro' || style === 'azul') for (let i = 0; i < 7; i++) { const x = r() < 0.5 ? r() * W * 0.06 : W - r() * W * 0.06, y = r() * H, q = 2 + r() * H * 0.05; g.fillStyle = 'rgba(60,30,16,0.9)'; g.beginPath(); g.ellipse(x, y, q, q * 0.7, r() * 3, 0, 7); g.fill(); }
    }, px);
  }
  /** Travel posters of cities that have a Below: two or three flat inks and a name. */
  cartel(name, sub, k, w = 1.1, h = 1.6) {
    return this.pon(w, h, (g, W, H, r) => {
      const P = [['#f0dfb4', '#c4502a', '#27455f', '#e8b04a'], ['#e9dcc0', '#2f6d6a', '#7c2a2a', '#e2a458'], ['#ecd9ae', '#3a3f74', '#b8552e', '#efc05e'], ['#e6d8b8', '#8a3324', '#2f5a48', '#dd9a3e']][k % 4]; g.fillStyle = P[0]; g.fillRect(0, 0, W, H); const e = W * 0.06, X = e, Y = e, w2 = W - 2 * e, h2 = H * 0.74; g.save(); g.beginPath(); g.rect(X, Y, w2, h2); g.clip(); g.fillStyle = P[3]; g.fillRect(X, Y, w2, h2); g.fillStyle = P[0]; g.beginPath(); g.arc(W * (0.3 + 0.4 * (k % 2)), H * 0.26, W * 0.17, 0, 7); g.fill(); g.fillStyle = P[2];
      if (k % 4 === 0) { for (const [x, b, t] of [[0.28, 0.16, 0.3], [0.52, 0.2, 0.16], [0.76, 0.14, 0.34]]) { g.fillRect(W * (x - b / 2), H * t, W * b, H); g.beginPath(); g.moveTo(W * (x - b / 2), H * t); g.lineTo(W * x, H * (t - 0.09)); g.lineTo(W * (x + b / 2), H * t); g.fill(); } } else if (k % 4 === 1) { for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(W * (0.1 + i * 0.2), H * 0.62, W * 0.12, PI, 0); g.fill(); g.fillRect(W * (0.1 + i * 0.2) - W * 0.12, H * 0.62, W * 0.03, H); } g.fillRect(0, H * 0.44, W, H * 0.09); } else if (k % 4 === 2) { g.fillRect(W * 0.56, H * 0.13, W * 0.15, H); g.beginPath(); g.moveTo(W * 0.54, H * 0.13); g.lineTo(W * 0.635, H * 0.03); g.lineTo(W * 0.73, H * 0.13); g.fill(); g.fillRect(0, H * 0.5, W * 0.6, H); g.fillStyle = P[0]; g.beginPath(); g.arc(W * 0.635, H * 0.2, W * 0.05, 0, 7); g.fill(); } else { g.beginPath(); g.moveTo(0, H * 0.6); g.quadraticCurveTo(W * 0.3, H * 0.34, W * 0.6, H * 0.52); g.quadraticCurveTo(W * 0.8, H * 0.42, W, H * 0.5); g.lineTo(W, H); g.lineTo(0, H); g.fill(); g.fillRect(W * 0.2, H * 0.3, W * 0.05, H * 0.3); }
      g.fillStyle = P[1]; g.beginPath(); g.moveTo(0, H); g.lineTo(0, H * 0.66); g.quadraticCurveTo(W * 0.5, H * 0.56, W, H * 0.7); g.lineTo(W, H); g.fill(); g.strokeStyle = P[0]; g.lineWidth = W * 0.012; for (const q of [-0.05, 0.05]) { g.beginPath(); g.moveTo(W * (0.5 + q * 7), H * 0.82); g.quadraticCurveTo(W * (0.5 + q), H * 0.7, W * (0.56 + q * 0.3), H * 0.615); g.stroke(); } g.restore();
      rotula(g, W * 0.08, H * 0.80, W * 0.84, H * 0.105, [name], { mano: 'bodega', col: P[1] }); rotula(g, W * 0.12, H * 0.918, W * 0.76, H * 0.05, [sub], { mano: 'brocha', col: P[2] });
      for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '70,46,20' : '244,232,200'},${r() * 0.14})`; g.beginPath(); g.ellipse(r() * W, r() * H, 1 + r() * 9, 1 + r() * 7, 0, 0, 7); g.fill(); } g.fillStyle = 'rgba(60,40,20,0.18)'; g.fillRect(W / 2 - 1, 0, 2, H); g.fillRect(0, H * 0.5, W, 2);
    }, 170);
  }
}
/** The dial, at a quarter to twelve. */
export function dial(r = 1.0) {
  const N = 512, [c, g] = canvas(N, N), m = N / 2; const q = g.createRadialGradient(m, m, 20, m, m, m); q.addColorStop(0, '#fff3d2'); q.addColorStop(0.7, '#f6e0ae'); q.addColorStop(1, '#d9b06a'); g.fillStyle = q; g.fillRect(0, 0, N, N); g.strokeStyle = '#1d1712'; g.lineWidth = 5; for (const k of [0.95, 0.70]) { g.beginPath(); g.arc(m, m, m * k, 0, 7); g.stroke(); }
  for (let i = 0; i < 60; i++) { const a = i * PI / 30; g.lineWidth = i % 5 ? 3 : 9; g.beginPath(); g.moveTo(m + Math.cos(a) * m * 0.95, m + Math.sin(a) * m * 0.95); g.lineTo(m + Math.cos(a) * m * 0.90, m + Math.sin(a) * m * 0.90); g.stroke(); }
  g.fillStyle = '#1d1712'; ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'].forEach((t, i) => { const a = i * PI / 6; g.save(); g.translate(m + Math.sin(a) * m * 0.80, m - Math.cos(a) * m * 0.80); g.rotate(a); escribe(g, t, 0, N * 0.044, N * 0.088, { mano: 'romana', col: '#1d1712', max: N * 0.13 }); g.restore(); });
  const hand = (a, l, w) => { g.save(); g.translate(m, m); g.rotate(a); g.beginPath(); g.moveTo(-w, m * 0.18); g.lineTo(-w * 0.8, -m * l * 0.55); g.lineTo(-w * 1.9, -m * l * 0.68); g.lineTo(0, -m * l); g.lineTo(w * 1.9, -m * l * 0.68); g.lineTo(w * 0.8, -m * l * 0.55); g.lineTo(w, m * 0.18); g.closePath(); g.fill(); g.restore(); }; hand((11 + 45 / 60) * PI / 6, 0.52, 9); hand(45 * PI / 30, 0.84, 6.5); g.beginPath(); g.arc(m, m, 17, 0, 7); g.fill();
  const mat = new THREE.MeshBasicMaterial({ name: 'est_esfera', map: tex(c), color: new THREE.Color(1.15, 1.02, 0.8), fog: true }); mat.userData.own = true; const o = new THREE.Mesh(new THREE.CircleGeometry(r, 40), mat); o.userData.noShadow = true; return o;
}
/** The board of split flaps. rows: strings; set(row, text) turns its letters one by one; tick(dt) moves them. onFlap is called for the sound. */
export class Tablon {
  constructor(w = 8.6, cols = 46, rows = 8) {
    this.cols = cols; this.rows = rows; this.cw = 30; this.ch = 50; [this.c, this.g] = canvas(cols * this.cw + 24, rows * this.ch + 24); this.t = tex(this.c); this.t.generateMipmaps = true; this.abc = ' ABCDEFGHIJKLMNÑOPQRSTUVWXYZÁÉÍÓÚ0123456789.:-'; [this.ac, this.ag] = canvas(this.abc.length * this.cw, this.ch); [...this.abc].forEach((s, i) => { if (s !== ' ') escribe(this.ag, s, (i + 0.46) * this.cw, this.ch * 0.70, this.ch * 0.46, { mano: 'palo', col: '#efe8d2', max: this.cw * 0.76 }); }); this.now = Array.from({ length: rows }, () => Array(cols).fill(' ')); this.want = this.now.map(r => [...r]); this.wait = this.now.map(r => r.map(() => 0)); this.half = this.now.map(r => r.map(() => 0)); this.acc = 0; this.onFlap = null;
    this.mat = new THREE.MeshBasicMaterial({ name: 'est_tablon', map: this.t, color: 0xb9b2a4, fog: true }); this.mat.userData.own = true; const h = w * this.c.height / this.c.width; this.h = h; this.o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), this.mat); this.o.userData.dynamic = true; const g = this.g; g.fillStyle = '#0b0c0c'; g.fillRect(0, 0, this.c.width, this.c.height); for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) this.cell(j, i); this.t.needsUpdate = true;
  }
  cell(j, i, mid = false) {
    const g = this.g, x = 12 + i * this.cw, y = 12 + j * this.ch, w = this.cw - 2.5, h = this.ch - 7, s = this.now[j][i], q = g.createLinearGradient(0, y, 0, y + h); q.addColorStop(0, '#26282a'); q.addColorStop(0.49, '#1b1d1e'); q.addColorStop(0.5, '#2b2d2f'); q.addColorStop(1, '#1f2122'); g.fillStyle = '#060707'; g.fillRect(x - 1, y - 3, this.cw, this.ch); g.fillStyle = q; g.fillRect(x, y, w, h);
    const n = this.abc.indexOf(s); if (n > 0) { const f = mid ? 0.4 : 1; g.drawImage(this.ac, n * this.cw, 0, this.cw, this.ch, x - 1, y - 3 + this.ch * (1 - f) / 2, this.cw, this.ch * f); }
    g.fillStyle = '#050606'; g.fillRect(x, y + h / 2 - 1, w, 2);
  }
  row(j, s) { const t = s.toUpperCase().padEnd(this.cols).slice(0, this.cols); for (let i = 0; i < this.cols; i++) { this.now[j][i] = this.want[j][i] = t[i]; this.cell(j, i); } this.t.needsUpdate = true; }
  /** Turn a row over: each letter waits its turn and then runs through a few others. first: the column that starts. */
  turn(j, s, { step = 0.035, first = 0, spin = 7 } = {}) { const t = s.toUpperCase().padEnd(this.cols).slice(0, this.cols); for (let i = 0; i < this.cols; i++) { this.want[j][i] = t[i]; const k = (i - first + this.cols) % this.cols; this.wait[j][i] = 1e-3 + k * step; this.half[j][i] = t[i] === this.now[j][i] && t[i] === ' ' ? 0 : spin + (i * 7 % 5); } this.busy = true; }
  tick(dt) {
    if (!this.busy) return; this.acc += dt; if (this.acc < 0.045) return; const d = this.acc; this.acc = 0; let left = false, n = 0; const A = 'ABCDEFGHIJKLMNÑOPQRSTUVWXYZ0123456789';
    for (let j = 0; j < this.rows; j++) for (let i = 0; i < this.cols; i++) { if (!this.half[j][i]) continue; left = true; if ((this.wait[j][i] -= d) > 0) continue; const k = --this.half[j][i]; this.now[j][i] = k ? A[(i * 5 + k * 11 + j) % A.length] : this.want[j][i]; this.cell(j, i, k % 2 === 1); n++; }
    if (n) { this.t.needsUpdate = true; this.onFlap?.(n); } this.busy = left;
  }
}

// ------------------------------------------------------------------ trains
/** A shape seen in a mirror (x), with its faces still outwards. */
const mirror = g => { for (const n of ['position', 'normal']) { const a = g.attributes[n]; for (let i = 0; i < a.count; i++) a.setX(i, -a.getX(i)); } const I = g.index; for (let i = 0; i < I.count; i += 3) { const a = I.getX(i); I.setX(i, I.getX(i + 1)); I.setX(i + 1, a); } return g; };
/** Where an engine breathes and shines: F, how far its middle is behind its front buffers. */
const EYES = F => ({ chimney: V(0, 4.4, F - 3.25), cocks: V(1.2, 0.5, F - 3.7), safety: V(0, 3.5, F + 1.75), lamps: [V(0, 1.47, F - 4.5), V(0.92, 1.47, F - 4.5), V(-0.92, 1.47, F - 4.5)] });
const WL = [-2.55, -0.75, 1.35], WT = [5.55, 6.9, 8.2], RL = 0.70, RV = 0.50, ROD = 1.9, CR = 0.30;
/** An engine with its tender and what it draws, front at -z, y 0 on the rail, z 0 at the front buffers. cars: ['furgon', 'coche', ...]. roll(d) turns the wheels d metres. */
export function train(P, cars, { dark = false, still = false } = {}) {
  const o = new THREE.Group(), body = new Map(), put = (n, x, y, z, ry = 0, sx = 1) => { const m = P.mat[P.of[n] + (dark ? '_negra' : '')], g = P.geo[n].clone().applyMatrix4(new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), ry), V(1, 1, 1))); body.has(m) ? body.get(m).push(g) : body.set(m, [g]); }, F = 5.17;
  put('loco', 0, 0, F); put('tender', 0, 0, F); const at = []; let z = F + 9.89; for (const c of cars) { const L = c === 'coche' ? 10 : 7.6; z += L / 2 + 0.46; put(c, 0, 0, z); at.push({ kind: c, z }); z += L / 2 + 0.46; }
  for (const [m, L] of body) { const g = merge(L), k = new THREE.Mesh(g, m); k.castShadow = k.receiveShadow = true; o.add(k); }
  if (still) { const L = [], wg = (n, s, x, y, z, a) => L.push(P.geo[n].clone().applyMatrix4(new THREE.Matrix4().compose(V(s * x, y, z), new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), s < 0 ? -a : a).premultiply(new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), s < 0 ? PI : 0)), V(1, 1, 1))));
    for (const s of [1, -1]) { const a = 0.6 + (s < 0 ? PI / 2 : 0); for (const q of WL) wg('rueda', s, 0.86, RL, q + F, a); for (const q of WT) wg('ruedaV', s, 0.86, RV, q + F, 0); for (const c of at) for (const q of c.kind === 'coche' ? [-3.1, 3.1] : [-2.2, 2.2]) wg('ruedaV', s, 0.86, RV, c.z + q, 0); const y = RL + CR * Math.cos(a), zz = WL[1] + F + CR * Math.sin(a), t = Math.asin((y - RL) / ROD); const rod = (n, x, yy, z, rx) => { const g = P.geo[n].clone().applyMatrix4(new THREE.Matrix4().compose(V(0, 0, 0), new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), rx), V(1, 1, 1))); if (s < 0) mirror(g); L.push(g.translate(s * x, yy, z)); }; rod('acople', 1.02, y, zz, 0); rod('biela', 1.10, y, zz, -t); rod('cruceta', 1.10, RL, zz - ROD * Math.cos(t), 0); }
    const k = new THREE.Mesh(merge(L), P.mat['maquina' + (dark ? '_negra' : '')]); o.add(k); return { o, len: z, cars: at, F, ...EYES(F) }; }
  const wm = P.mat['maquina' + (dark ? '_negra' : '')], inst = (geo, L) => { const k = new THREE.InstancedMesh(P.geo[geo], wm, L.length); k.castShadow = true; k.receiveShadow = true; k.frustumCulled = false; o.add(k); return { k, L }; };
  const A = inst('rueda', WL.flatMap(q => [[1, q], [-1, q]])), B = inst('ruedaV', [...WT.map(q => [q + F, 0.86]), ...at.flatMap(a => (a.kind === 'coche' ? [-3.1, 3.1] : [-2.2, 2.2]).map(q => [a.z + q, 0.86]))].flatMap(([q, x]) => [[1, q - F], [-1, q - F]]));
  const rods = [1, -1].map(s => { const r = {}; for (const n of ['acople', 'biela', 'cruceta']) { r[n] = new THREE.Mesh(s < 0 ? mirror(P.geo[n].clone()) : P.geo[n], wm); r[n].castShadow = true; o.add(r[n]); } r.s = s; return r; }), m4 = new THREE.Matrix4(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), X = V(1, 0, 0), Y = V(0, 1, 0), one = V(1, 1, 1); let a0 = 0.6;
  const roll = d => { a0 -= d / RL; const set = (I, r) => { I.L.forEach(([s, z], i) => { const a = (r === RL ? a0 : a0 * RL / RV) + (s < 0 && r === RL ? PI / 2 : 0); q1.setFromAxisAngle(X, a); if (s < 0) { q2.setFromAxisAngle(Y, PI); q1.multiply(q2); q2.setFromAxisAngle(X, 0); } m4.compose(V(s * 0.86, r, z + F), q1, one); I.k.setMatrixAt(i, m4); }); I.k.instanceMatrix.needsUpdate = true; }; set(A, RL); set(B, RV);
    for (const r of rods) { const a = a0 + (r.s < 0 ? PI / 2 : 0), cy = CR * Math.cos(a), cz = CR * Math.sin(a), y = RL + cy, z = WL[1] + F + cz, t = Math.asin(cy / ROD); r.acople.position.set(r.s * 1.02, y, z); r.biela.position.set(r.s * 1.10, y, z); r.biela.rotation.x = -t; r.cruceta.position.set(r.s * 1.10, RL, z - ROD * Math.cos(t)); } };
  roll(0); o.userData.dynamic = true;
  return { o, roll, len: z, cars: at, F, ...EYES(F) };
}
export function merge(L) { let n = 0, k = 0; for (const g of L) { n += g.attributes.position.count; k += g.index ? g.index.count : g.attributes.position.count; } const p = new Float32Array(n * 3), q = new Float32Array(n * 3), u = new Float32Array(n * 2), I = new Uint32Array(k); let o = 0, j = 0; for (const g of L) { const c = g.attributes.position.count; p.set(g.attributes.position.array, o * 3); q.set(g.attributes.normal.array, o * 3); u.set(g.attributes.uv.array, o * 2); if (g.index) for (let i = 0; i < g.index.count; i++) I[j++] = g.index.getX(i) + o; else for (let i = 0; i < c; i++) I[j++] = i + o; o += c; } const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.BufferAttribute(p, 3)); b.setAttribute('normal', new THREE.BufferAttribute(q, 3)); b.setAttribute('uv', new THREE.BufferAttribute(u, 2)); b.setIndex(new THREE.BufferAttribute(I, 1)); return b; }

// ------------------------------------------------------------------ steam
/** Clouds of painted puffs (tools/estacion/vapor.py), lit from above by the moon and from the side by the nearest gas globes. Each source blows while its `on` is above 0. */
export class Steam {
  constructor(tx, max) {
    this.N = max; this.P = []; this.free = Array.from({ length: max }, (_, i) => i); this.S = []; this.lamps = []; this.t = 0; this.R = rng(17); const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); this.a = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4); this.b = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4); this.w = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3); for (const k of [this.a, this.b, this.w]) k.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aP', this.a); g.setAttribute('aQ', this.b); g.setAttribute('aW', this.w); g.instanceCount = 0;
    this.mat = new THREE.ShaderMaterial({ name: 'est_vapor', transparent: true, depthWrite: false, fog: true, uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { map: { value: null }, sky: { value: new THREE.Color(0x8fa6e8) }, air: { value: new THREE.Color(0x3a4568) }, k: { value: 1 } }]),
      vertexShader: `attribute vec4 aP, aQ; attribute vec3 aW; varying vec2 vU; varying float vA, vY, vS; varying vec3 vW; varying float vD; varying float vR;
#include <fog_pars_vertex>
void main(){ float c = cos(aQ.x), s = sin(aQ.x); vec4 m = viewMatrix * vec4(aP.xyz, 1.0); vec2 p = mat2(c, s, -s, c) * position.xy * aP.w; m.xy += p; vD = -m.z; float f = aQ.z; vU = (vec2(mod(f, 4.0), 3.0 - floor(f / 4.0)) + position.xy * 0.485 + 0.5) / 4.0; vA = aQ.y; vS = aQ.w; vW = aW; vR = aQ.x; vec4 w = inverse(viewMatrix) * m; vY = w.y; gl_Position = projectionMatrix * m; vec4 mvPosition = m;
#include <fog_vertex>
}`,
      fragmentShader: `uniform sampler2D map; uniform vec3 sky, air; uniform float k; varying vec2 vU; varying float vA, vY, vD, vS, vR; varying vec3 vW;
#include <fog_pars_fragment>
void main(){ vec4 t = texture2D(map, vU); float up = mix(t.g, t.r, 0.5 + 0.5 * cos(vR)); float dn = mix(t.r, t.g, 0.5 + 0.5 * cos(vR)); float a = t.a * vA * smoothstep(0.35, 2.6, vD) * smoothstep(-0.28, 0.5, vY); if (a < 0.004) discard; vec3 c = sky * up * vS + air * (0.35 + 0.65 * t.b) + vW * (0.25 * t.b + 0.9 * dn + 0.25 * up); gl_FragColor = vec4(c * k, a);
#include <fog_fragment>
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` });
    this.mat.uniforms.map.value = tx; this.mat.userData.own = true; this.mat.addEventListener('dispose', () => this.mat.uniforms.map.value?.dispose()); this.o = new THREE.Mesh(g, this.mat); this.o.frustumCulled = false; this.o.renderOrder = 20; this.o.userData.dynamic = true; this.o.castShadow = false; this.cam = V(0, 2, 0); this.o.onBeforeRender = (r, s, c) => { if (c.isPerspectiveCamera) c.getWorldPosition(this.cam); };
  }
  /** pos, dir (metres a second), rate (puffs a second), life, r0 to r1 (size), a (thickness), wide (how far from pos a puff may start), drag, up (rises), shade (0 smoke, 1 steam) */
  source(o) { const s = { rate: 10, life: 3, r0: 0.4, r1: 2, a: 0.5, wide: 0.1, drag: 0.8, up: 0.3, shade: 1, spread: 0.35, on: 1, acc: 0, ...o }; this.S.push(s); return s; }
  tick(dt) {
    this.t += dt; const R = this.R, few = Q.level === 'low' ? 0.42 : Q.level === 'med' ? 0.75 : 1;
    for (const s of this.S) { if (s.on <= 0) continue; const p0 = typeof s.pos === 'function' ? s.pos() : s.pos; if (!p0) continue; const d2 = (p0.x - this.cam.x) ** 2 + (p0.z - this.cam.z) ** 2; if (d2 > 8100) continue; s.acc += dt * s.rate * s.on * few * (d2 > 2500 ? 0.5 : 1); while (s.acc > 1) { s.acc--; if (this.P.length >= this.N) break; const a = R() * 2 * PI, q = R() * s.wide; this.P.push({ x: p0.x + Math.cos(a) * q, y: p0.y + (R() - 0.5) * s.wide * 0.4, z: p0.z + Math.sin(a) * q, vx: s.dir[0] + (R() - 0.5) * s.spread * 2, vy: s.dir[1] + (R() - 0.5) * s.spread, vz: s.dir[2] + (R() - 0.5) * s.spread * 2, t: 0, life: s.life * (0.7 + R() * 0.6), r0: s.r0, r1: s.r1 * (0.75 + R() * 0.5) / Math.sqrt(few), a: s.a * (0.7 + R() * 0.5), rot: R() * 6.28, w: (R() - 0.5) * 0.35, f: Math.floor(R() * 4), s, lw: null }); } }
    const L = this.P; for (let i = L.length - 1; i >= 0; i--) { const p = L[i]; p.t += dt; if (p.t > p.life) { L[i] = L[L.length - 1]; L.pop(); continue; } const s = p.s, k = Math.exp(-s.drag * dt); p.vx *= k; p.vz *= k; p.vy = p.vy * k + s.up * dt; p.x += p.vx * dt; p.y = Math.max(0.1, p.y + p.vy * dt); p.z += p.vz * dt; p.rot += p.w * dt; p.d = (p.x - this.cam.x) ** 2 + (p.y - this.cam.y) ** 2 + (p.z - this.cam.z) ** 2;
      if (!p.lw || p.t - p.lt > 0.4) { p.lt = p.t; const c = p.lw ??= [0, 0, 0]; c[0] = c[1] = c[2] = 0; for (const l of this.lamps) { const dx = l.pos.x - p.x, dy = l.pos.y - p.y, dz = l.pos.z - p.z, e = dx * dx + dy * dy + dz * dz; if (e > 90) continue; const q = (l.k ?? 1) * 1.5 / (1 + e * 0.42) * (1 - e / 90); c[0] += l.r * q; c[1] += l.g * q; c[2] += l.b * q; } } }
    L.sort((a, b) => b.d - a.d); const n = L.length, A = this.a.array, B = this.b.array, W = this.w.array; for (let i = 0; i < n; i++) { const p = L[i], u = p.t / p.life, r = p.r0 + (p.r1 - p.r0) * (1 - (1 - u) ** 2.2), al = p.a * Math.min(1, u * 9) * (1 - u) ** 1.3 * 1.5, f = Math.min(3, Math.floor(u * 3.6)) * 4 + p.f; A.set([p.x, p.y, p.z, r], i * 4); B.set([p.rot, Math.min(1, al), f, p.s.shade], i * 4); W.set(p.lw, i * 3); }
    for (const k of [this.a, this.b, this.w]) { k.clearUpdateRanges?.(); k.addUpdateRange?.(0, n * k.itemSize); k.needsUpdate = true; } this.o.geometry.instanceCount = n;
  }
}
export const steamTexture = () => pic('vapor.webp', Q.level === 'low' ? 512 : 1024, false);
export { clamp, sst };
