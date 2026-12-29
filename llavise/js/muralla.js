// What «Extramuros» is made of: the wall of rammed earth with its towers, the fence of doors, those who lie outside and their lights, the lanterns
// of the Office. Everything carved for it is in assets/macarena (made by tools/macarena, see each script); the district js/districts/macarena.js
// puts it in its place. Nothing here knows about the story.
import * as THREE from 'three';
import { escribe, lienzo as lienzoP, marco as orlaP } from './rotulo.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Q, rng, clamp } from './core.js';

const DIR = new URL('../assets/macarena/', import.meta.url).href, PI = Math.PI, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), lerp = (a, b, t) => a + (b - a) * t, sst = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
let lista = null;

// ───────────────────────────── what comes from files ─────────────────────────────
/** The materials and the light meshes. They leave the graphics card with the district that used them. */
export const obra = w => lista ??= carga(w.gfx.renderer.capabilities.getMaxAnisotropy?.() ?? 4).catch(e => { lista = null; throw e; });
async function carga(aniso) {
  const chico = Q.level === 'low' || Q.level === 'med', S = chico ? 's/' : '', tl = new THREE.TextureLoader(), texs = [];
  const pic = async (f, { srgb = false, metros = 0, an = 4 } = {}) => { const t = await tl.loadAsync(`${DIR}${f}.webp`); if (srgb) t.colorSpace = THREE.SRGBColorSpace; if (metros) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.setScalar(1 / metros); } t.anisotropy = Math.min(aniso, an); texs.push(t); return t; };
  const [{ GLTFLoader }, { MeshoptDecoder }] = await Promise.all([import('../vendor/three-addons/loaders/GLTFLoader.js'), import('../vendor/three-addons/libs/meshopt_decoder.module.js')]);
  const gl = new GLTFLoader(); gl.setMeshoptDecoder(MeshoptDecoder);
  const mallas = async f => { const g = await gl.loadAsync(`${DIR}${f}.glb`), P = {}; g.scene.updateMatrixWorld(true); g.scene.traverse(o => { if (!o.isMesh) return; const q = o.geometry, n = q.attributes.position.count, G = new THREE.BufferGeometry(), a = (k, d) => { const s = q.attributes[k], r = new Float32Array(n * d); for (let i = 0; i < n; i++) for (let j = 0; j < d; j++) r[i * d + j] = s.getComponent(i, j); return new THREE.BufferAttribute(r, d); }; G.setAttribute('position', a('position', 3)); G.setAttribute('normal', a('normal', 3)); if (q.attributes.uv) G.setAttribute('uv', a('uv', 2)); G.setAttribute('color', q.attributes.color ? a('color', 3) : new THREE.BufferAttribute(new Float32Array(n * 3).fill(1), 3)); G.setIndex([...q.index.array]); G.applyMatrix4(o.matrixWorld); P[o.name] = G; }); return P; };
  const T = { srgb: true, metros: 5.1, an: 8 }, [tc, tn, tr, vc, vn, vr, ac, an, ar, hosp, cosas, gente] = await Promise.all([pic(S + 'tapial', T), pic(S + 'tapial_n', { metros: 5.1, an: 8 }), pic(S + 'tapial_r', { metros: 5.1 }), pic(S + 'valla', { srgb: true, an: 8 }), pic(S + 'valla_n', { an: 8 }), pic(S + 'valla_r'), pic(S + 'aduana', { srgb: true }), pic(S + 'aduana_n'), pic(S + 'aduana_r'), pic(S + 'hospital', { srgb: true }), mallas('aduana'), mallas('tendidos')]);
  const own = m => { m.userData.own = true; m.addEventListener('dispose', () => { for (const t of texs) t.dispose(); lista = null; }); return m; };
  const std = (name, map, normalMap, r, o = {}) => own(new THREE.MeshStandardMaterial({ name, map, normalMap, roughnessMap: r, roughness: 1, metalness: 0, vertexColors: true, ...o }));
  return {
    tapial: std('tapial', tc, tn, tr, { normalScale: new THREE.Vector2(1.25, 1.25) }),
    valla: std('valla', vc, vn, vr, { aoMap: vr, metalnessMap: vr, metalness: 1 }),
    cosas: std('aduana', ac, an, ar, { aoMap: ar, metalnessMap: ar, metalness: 1 }),
    gente: own(new THREE.MeshStandardMaterial({ name: 'tendidos', vertexColors: true, roughness: 0.92 })),
    hospital: own(new THREE.MeshBasicMaterial({ name: 'hospital', map: hosp, transparent: true, alphaTest: 0.35, color: 0x8b95b4 })),
    pieza: n => (Q.level === 'low' && cosas[n + '_l']) || cosas[n], tendidos: gente, texs };
}

// ───────────────────────────── rammed earth ─────────────────────────────
const H3 = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
export function ruido(x, y, z) { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), f = t => t * t * (3 - 2 * t), u = f(x - i), v = f(y - j), w = f(z - k), g = (a, b, c) => H3(i + a, j + b, k + c); return lerp(lerp(lerp(g(0, 0, 0), g(1, 0, 0), u), lerp(g(0, 1, 0), g(1, 1, 0), u), v), lerp(lerp(g(0, 0, 1), g(1, 0, 1), u), lerp(g(0, 1, 1), g(1, 1, 1), u), v), w) * 2 - 1; }

/** Grows blocks of tapial: soft edges, a face that is never flat, dirt where the ground and the rain have put it. World metres. */
export class Barro {
  constructor() { this.P = []; this.N = []; this.U = []; this.C = []; this.I = []; this.n = 0; }
  /** A block of size s centred at c, turned by yaw. seg: metres between corners of the grid; r: the worn edge; amp: how uneven; cap: a pyramid on top; tal: how far the foot comes out;
   *  skip: faces left out, of 'xXyYzZ' (small letter the negative side); tono: a colour multiplier; top: where the stains of the edge hang from. */
  bloque(s, c, yaw = 0, { seg = 0.9, r = 0.05, amp = 0.035, cap = 0, tal = 0, skip = '', tono = 1, top = null, suelo = 0, u0 = null, tint = null } = {}) {
    const h = [s[0] / 2, s[1] / 2, s[2] / 2], cy = Math.cos(yaw), sy = Math.sin(yaw), off = u0 ?? H3(c[0], c[1], c[2]) * 5.1, T = top ?? c[1] + h[1], R = Math.min(r, h[0] * 0.6, h[1] * 0.6, h[2] * 0.6), tn = tint ?? [1, 1, 1];
    const lines = (H, mid) => { const n = Math.max(1, Math.ceil((2 * H - 2 * R) / seg)), o = [-H]; for (let i = 0; i <= n; i++) o.push(-H + R + (2 * H - 2 * R) * i / n); o.push(H); if (mid && n % 2) o.push(0); return o.sort((a, b) => a - b); };
    for (let ax = 0; ax < 3; ax++) for (const sg of [-1, 1]) {
      if (skip.includes('xyz'[ax]) && sg < 0 || skip.includes('XYZ'[ax]) && sg > 0) continue;
      const a = (ax + 1) % 3, b = (ax + 2) % 3, pir = cap && ax === 1 && sg > 0, A = lines(h[a], pir), B = lines(h[b], pir), base = this.n;
      for (const v of B) for (const u of A) {
        const p = [0, 0, 0], n = [0, 0, 0]; p[ax] = sg * h[ax]; p[a] = u; p[b] = v; let l = 0; const q = p.map((t, i) => { const k = clamp(t, -(h[i] - R), h[i] - R); n[i] = t - k; l += n[i] * n[i]; return k; }); l = Math.sqrt(l) || 1; for (let i = 0; i < 3; i++) { n[i] /= l; p[i] = q[i] + n[i] * R; }
        if (pir) { const kx = Math.abs(p[0]) / h[0], kz = Math.abs(p[2]) / h[2], m = Math.max(kx, kz); p[1] += cap * (1 - m); const e = kx > kz ? [Math.sign(p[0]) * cap / h[0], 1, 0] : [0, 1, Math.sign(p[2]) * cap / h[2]], L = Math.hypot(...e); if (m > 0.02) for (let i = 0; i < 3; i++) n[i] = lerp(e[i] / L, n[i], m > 0.93 ? 0.5 : 0); }
        const wy = c[1] + p[1]; if (tal && Math.abs(n[1]) < 0.7) { const k = tal * (1 - clamp((wy - suelo) / 4.2)) ** 2; p[0] += n[0] * k; p[2] += n[2] * k; }
        const X = c[0] + p[0] * cy + p[2] * sy, Z = c[2] - p[0] * sy + p[2] * cy, d = (ruido(X * 0.55, wy * 0.55, Z * 0.55) + 0.45 * ruido(X * 2.3, wy * 2.1, Z * 2.3)) * amp, nx = n[0] * cy + n[2] * sy, nz = -n[0] * sy + n[2] * cy;
        this.P.push(X + nx * d, wy + n[1] * d, Z + nz * d); this.N.push(nx, n[1], nz);
        if (ax === 1) this.U.push(X, Z); else this.U.push((ax === 0 ? -sg * p[2] : sg * p[0]) + off, wy);
        const m = 1 + 0.17 * ruido(X * 0.21 + 7, wy * 0.27, Z * 0.21), g = lerp(0.56, 1, sst(suelo - 0.2, suelo + 1.7 + 0.5 * ruido(X * 0.7, 3, Z * 0.7), wy)), st = 1 - 0.26 * Math.exp(-Math.max(0, T - wy) / 0.55) * (0.5 + 0.5 * ruido(X * 1.7, 1, Z * 1.7)), k = tono * m * g * (ax === 1 && sg > 0 ? 0.92 : st); this.C.push(k * tn[0], k * tn[1] * lerp(1.0, 0.985, 1 - g), k * tn[2] * lerp(1, 0.93, 1 - g)); this.n++;
      }
      const w = A.length; for (let j = 0; j < B.length - 1; j++) for (let i = 0; i < w - 1; i++) { const o = base + j * w + i, t = [o, o + 1, o + w + 1, o, o + w + 1, o + w]; if (sg < 0) t.reverse(); this.I.push(...t); }
    }
    return this;
  }
  /** Into the world, centred on itself so that what is out of sight is not drawn. */
  pon(w, mat, cols = []) {
    if (!this.n) return null; const g = new THREE.BufferGeometry(), F = a => new Float32Array(a); g.setAttribute('position', new THREE.BufferAttribute(F(this.P), 3)); g.setAttribute('normal', new THREE.BufferAttribute(F(this.N), 3)); g.setAttribute('uv', new THREE.BufferAttribute(F(this.U), 2)); g.setAttribute('color', new THREE.BufferAttribute(F(this.C), 3)); g.setIndex(this.I);
    g.computeBoundingBox(); const c = g.boundingBox.getCenter(V()); g.translate(-c.x, 0, -c.z); const G = new THREE.Group(); G.add(new THREE.Mesh(g, mat)); G.userData = { colliders: cols.map(k => ({ ...k, pos: [k.pos[0] - c.x, k.pos[1], k.pos[2] - c.z] })), lights: [], anchors: {} }; return w.add(G, c.x, c.z, 0, 0);
  }
}

/** A frame of its own on the wall: x along it, z towards the city, y up. Gives world places and turns. */
export function marco(x, z, ux, uz) { const yaw = Math.atan2(-uz, ux), c = Math.cos(yaw), s = Math.sin(yaw); return { x, z, yaw, deg: yaw * 180 / PI, p: (a, y, b) => [x + a * c + b * s, y, z - a * s + b * c], xz: (a, b) => [x + a * c + b * s, z - a * s + b * c] }; }

export const ALTO = 6.6, FUERA = -1.2, DENTRO = 1.32;      // the walk is ALTO metres high; the middle of its battlements and of its low wall inside, measured from the middle of the wall
/** One stretch of wall from a to b (x, z), with its walk. Outside is on the left of a → b seen from above with north up. huecos: stretches of the inner low wall left open, [from, to] metres from a. nav: whether anybody walks here. */
export function lienzo(w, O, a, b, { huecos = [], nav = true, suelo = true, pretil = true, tint = null, lejos = false } = {}) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L, f = marco(a[0], a[1], ux, uz), B = new Barro(), col = [], y = ALTO, seg = lejos ? 3 : 0.95, o = { tint, seg };
  const block = (s, c, k = {}) => { B.bloque(s, f.p(...c), f.yaw, { ...o, ...k }); if (k.col !== false) col.push({ type: 'box', size: s, pos: f.p(...c), rotY: f.yaw, nav: k.nav ?? nav }); };
  block([L, y, 2.9], [L / 2, y / 2, 0], { tal: 0.28, skip: 'yxX' + (suelo ? '' : ''), top: y, amp: 0.05, u0: a[0] * 0.7 });
  block([L, 0.78, 0.5], [L / 2, y + 0.39, FUERA], { skip: 'yxX', r: 0.03, amp: 0.02, suelo: y - 0.5 });
  const n = Math.max(1, Math.round(L / 1.46)), p = L / n; for (let i = 0; i < n; i++) { const roto = H3(a[0] + i, 5, a[1]) > 0.86 ? 0.45 + 0.4 * H3(i, 8, a[1]) : 1; block([0.93, 0.92 * roto, 0.48], [(i + 0.5) * p, y + 0.76 + 0.46 * roto, FUERA], { skip: 'y', cap: roto < 1 ? 0.06 : 0.36, r: 0.045, amp: roto < 1 ? 0.07 : 0.022, seg: lejos ? 2 : 0.45, nav: false, suelo: -9, top: 99 }); }
  if (pretil) { let c = 0; for (const [x0, x1] of [...huecos, [L, L]]) { if (x0 - c > 0.05) block([x0 - c, 0.92, 0.26], [(c + x0) / 2, y + 0.46, DENTRO], { skip: 'y', r: 0.03, amp: 0.015, suelo: y - 0.5 }); c = x1; } }
  B.pon(w, O.tapial, col); return f;
}

/** A square tower on the wall: solid to the walk, a room the walk goes through, and a terrace with battlements where a lantern stands. oeste, este: how each mouth is ('paso' open, 'ciega' walled up). Returns its frame. */
export function torre(w, O, x, z, ux, uz, { oeste = 'paso', este = 'paso', norte = 'saetera', tint = null, sala = 3.15, lejos = false } = {}) {
  const f = marco(x, z, ux, uz), B = new Barro(), col = [], y = ALTO, y1 = y + sala, y2 = y1 + 0.34, g = 0.62, X = 2.5, Z0 = -4.0, Z1 = 1.64, zc = (Z0 + Z1) / 2, D = Z1 - Z0, seg = lejos ? 3 : 0.95;
  const block = (s, c, k = {}) => { if (s[0] <= 0.02 || s[1] <= 0.02 || s[2] <= 0.02) return; B.bloque(s, f.p(...c), f.yaw, { tint, seg, ...k }); if (k.col !== false) col.push({ type: 'box', size: s, pos: f.p(...c), rotY: f.yaw, nav: k.nav ?? !lejos }); };
  const ent = { top: y2, suelo: -9, amp: 0.03, u0: x };
  block([2 * X, y, D], [0, y / 2, zc], { tal: 0.34, skip: lejos ? 'yY' : 'y', amp: 0.055, top: 99, u0: x });
  if (lejos) block([2 * X, y2 - y, D], [0, (y + y2) / 2, zc], { ...ent, skip: 'y' });
  else {
    block([2 * X, sala, g], [0, y + sala / 2, Z1 - g / 2], { ...ent, skip: 'yY' });
    if (norte === 'saetera') { block([X - 0.19, sala, g], [-(X + 0.19) / 2, y + sala / 2, Z0 + g / 2], { ...ent, skip: 'yY' }); block([X - 0.19, sala, g], [(X + 0.19) / 2, y + sala / 2, Z0 + g / 2], { ...ent, skip: 'yY' }); block([0.38, 0.85, g], [0, y + 0.425, Z0 + g / 2], { ...ent, skip: 'yxX' }); block([0.38, sala - 2.05, g], [0, y + sala - (sala - 2.05) / 2, Z0 + g / 2], { ...ent, skip: 'YxX' }); } else block([2 * X, sala, g], [0, y + sala / 2, Z0 + g / 2], { ...ent, skip: 'yY' });
    for (const [s, k] of [[-1, oeste], [1, este]]) { const cx = s * (X - g / 2), a0 = Z0 + g, a1 = -0.52, b0 = 0.72, b1 = Z1 - g; block([g, sala, a1 - a0], [cx, y + sala / 2, (a0 + a1) / 2], { ...ent, skip: 'yY' }); block([g, sala, b1 - b0], [cx, y + sala / 2, (b0 + b1) / 2], { ...ent, skip: 'yY' }); block([g, sala - 2.2, b0 - a1], [cx, y + 2.2 + (sala - 2.2) / 2, (a1 + b0) / 2], { ...ent, skip: 'YzZ' }); if (k === 'ciega') { w.box('ladrillo', [0.4, 2.2, 1.24], f.p(cx, y + 1.1, 0.1), f.deg); } }
    w.box('ladrillo', [2 * X - 1.2, 0.06, D - 1.2], f.p(0, y + 0.006, zc), f.deg, { collide: false, shadow: false }); w.box('madera', [2 * X - 1.2, 0.1, D - 1.2], f.p(0, y1 - 0.05, zc), f.deg, { collide: false }); for (const q of [-1.2, 0, 1.2]) w.box('madera', [0.16, 0.18, D - 1.1], f.p(q, y1 - 0.16, zc), f.deg, { collide: false });
    block([2 * X, y2 - y1, D], [0, (y1 + y2) / 2, zc], { ...ent, r: 0.03, nav: false, skip: 'y' });
  }
  const tz = 0.42, sill = 0.62; for (const [sx, sz, cx, cz] of [[2 * X, tz, 0, Z0 + tz / 2], [2 * X, tz, 0, Z1 - tz / 2], [tz, D - 2 * tz, -X + tz / 2, zc], [tz, D - 2 * tz, X - tz / 2, zc]]) { block([sx, sill, sz], [cx, y2 + sill / 2, cz], { ...ent, skip: 'y', r: 0.03, amp: 0.015, nav: false }); const lar = Math.max(sx, sz), n = Math.round(lar / 1.35); for (let i = 0; i < n; i++) { const q = -lar / 2 + lar * (i + 0.5) / n, r = H3(x + i, cx, cz) > 0.88 ? 0.5 : 1; block(sx > sz ? [0.78, 0.8 * r, 0.42] : [0.42, 0.8 * r, 0.78], sx > sz ? [cx + q, y2 + sill + 0.4 * r, cz] : [cx, y2 + sill + 0.4 * r, cz + q], { ...ent, skip: 'y', cap: r < 1 ? 0.05 : 0.32, r: 0.04, amp: 0.02, seg: lejos ? 2 : 0.45, nav: false, col: false }); } }
  B.pon(w, O.tapial, col); f.y = y; f.techo = y2; f.zc = zc; return f;
}

/** The Torre Blanca: eight sides, taller than its sisters. Its room is a house: a window over the gallery that goes round it inside. */
export function torreBlanca(w, O, x, z, ux, uz, { ap = 3.7, cz = -1.25, alto = 6.4 } = {}) {
  const f = marco(x, z, ux, uz), B = new Barro(), col = [], y = ALTO, H = y + alto, lado = 2 * ap * Math.tan(PI / 8), g = 0.6, tint = [1.12, 1.13, 1.14]; f.cz = cz; f.ap = ap; f.techo = H;
  for (let i = 0; i < 8; i++) {
    const a = i * PI / 4, F = marco(...f.xz(Math.sin(a) * (ap - g / 2), cz + Math.cos(a) * (ap - g / 2)), Math.cos(f.yaw + a), -Math.sin(f.yaw + a)), put = (s, c, k = {}) => { B.bloque(s, F.p(...c), F.yaw, { tint, seg: 0.95, u0: i * 3.1 + x, amp: 0.05, top: H, ...k }); col.push({ type: 'box', size: s, pos: F.p(...c), rotY: F.yaw, nav: k.nav ?? true }); }, W = lado + 0.06, ven = i === 0;
    put([W, y, g], [0, y / 2, 0], { tal: 0.3, skip: 'yY' });
    if (ven) { const v = 1.3, y0 = 1.0, y1 = 2.25; for (const s of [-1, 1]) put([(W - v) / 2, alto, g], [s * (W + v) / 4, y + alto / 2, 0], { skip: 'yY', suelo: -9 }); put([v, y0, g], [0, y + y0 / 2, 0], { skip: 'yxX', suelo: -9 }); put([v, alto - y1, g], [0, y + y1 + (alto - y1) / 2, 0], { skip: 'YxX', suelo: -9 }); w.box('maderaClara', [v + 0.16, 0.07, g + 0.22], F.p(0, y + y0 + 0.02, 0.05), F.deg); } else put([W, alto, g], [0, y + alto / 2, 0], { skip: 'yY', suelo: -9 });
    for (const q of [-0.27, 0.27]) put([0.8, 0.9, 0.44], [q * W, H + 0.45, 0.05], { skip: 'y', cap: 0.36, r: 0.045, amp: 0.02, seg: 0.45, nav: false, suelo: -9, top: 99 });
    for (const [yy, hh, d] of [[y + 3.5, 0.2, 0.09], [H - 0.3, 0.3, 0.12]]) w.box('ladrillo', [W + d, hh, g + 2 * d], F.p(0, yy, 0), F.deg, { collide: false });
  }
  B.pon(w, O.tapial, col); const s = new THREE.Shape(); for (let i = 0; i < 8; i++) { const a = (i + 0.5) * PI / 4, R = (ap - 0.2) / Math.cos(PI / 8), p = [Math.sin(a) * R, Math.cos(a) * R]; i ? s.lineTo(...p) : s.moveTo(...p); }
  const piso = (mat, yy) => { const g2 = new THREE.ExtrudeGeometry(s, { depth: 0.2, bevelEnabled: false }).rotateX(-PI / 2), G = new THREE.Group(); G.add(new THREE.Mesh(g2, w.M[mat])); G.userData = { colliders: [{ type: 'box', size: [2 * ap - 1.4, 0.2, 2 * ap - 1.4], pos: [0, 0.1, 0], rotY: 0, nav: false }], lights: [], anchors: {} }; w.add(G, ...f.xz(0, cz), f.deg, yy); }; piso('ladrillo', y - 0.19); piso('madera', y + 3.2); piso('ladrillo', H - 0.3);
  return f;
}

// ───────────────────────────── the doors ─────────────────────────────
// w, h, head (0 square, 1 round, 2 low arch): the same as FORMA in tools/macarena/puertas.py, which says what happened to each
export const PUERTAS = [[.90, 1.98, 0], [.86, 1.96, 0], [.80, 1.98, 0], [.62, 1.90, 0], [.92, 1.98, 1], [.98, 1.84, 0], [.88, 1.96, 0], [.84, 1.98, 0], [.80, 1.96, 0], [.78, 1.92, 0], [.90, 1.94, 0], [.86, 1.96, 0], [.94, 1.98, 0], [.98, 1.70, 0], [.76, 1.98, 0], [.94, 1.88, 0], [.84, 1.98, 2], [.88, 1.94, 0]];
export const HATCH = { x0: 0.24, x1: 0.66, y0: 1.30, y1: 1.72 };      // the ventanillo of the house's door
const contorno = k => { const [W, H, a] = PUERTAS[k], o = [[0, 0], [W, 0]]; if (!a) return [...o, [W, H], [0, H]]; const r = W / 2, f = a === 1 ? r : 0.24, R = (f * f + r * r) / (2 * f), cy = H - R, t0 = Math.asin(r / R); for (let i = 0; i <= 10; i++) { const t = t0 - 2 * t0 * i / 10; o.push([r + R * Math.sin(t), cy + R * Math.cos(t)]); } return o; };
const recta = (a, b, c, d) => [[a, c], [b, c], [b, d], [a, d]];
/** One leaf, its lower left corner at 0, its good face to +z. hueco: 'gato' or 'ventanillo'; solo: only that rectangle of it. */
export function puerta(k, { t = 0.05, hueco = null, solo = null, tint = [1, 1, 1] } = {}) {
  const out = solo ? recta(solo.x0, solo.x1, solo.y0, solo.y1) : contorno(k), s = new THREE.Shape(out.map(p => new THREE.Vector2(...p))), W = PUERTAS[k][0], holes = [];
  if (hueco === 'ventanillo') holes.push(recta(HATCH.x0, HATCH.x1, HATCH.y0, HATCH.y1)); if (k === 9 && !solo) { const c = [[.115, .006]]; for (let i = 0; i <= 8; i++) { const a = PI - PI * i / 8; c.push([.20 + .085 * Math.cos(a), .15 + .085 * Math.sin(a)]); } c.push([.285, .006]); holes.push(c); }
  for (const h of holes) s.holes.push(new THREE.Path(h.map(p => new THREE.Vector2(...p)))); const P = [], N = [], U = [], I = [], uv = (x, y) => [((k % 6) + x) / 6, (Math.floor(k / 6) * 2 + y) / 6], sg = new THREE.ShapeGeometry(s), sp = sg.attributes.position, si = sg.index.array;
  for (const [z, n] of [[t / 2, 1], [-t / 2, -1]]) { const b = P.length / 3; for (let i = 0; i < sp.count; i++) { P.push(sp.getX(i), sp.getY(i), z); N.push(0, 0, n); U.push(...uv(sp.getX(i), sp.getY(i))); } for (let i = 0; i < si.length; i += 3) n > 0 ? I.push(b + si[i], b + si[i + 1], b + si[i + 2]) : I.push(b + si[i], b + si[i + 2], b + si[i + 1]); }
  const canto = (loop, inn) => loop.forEach((p, i) => { const q = loop[(i + 1) % loop.length], dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy); if (l < 1e-4) return; const nx = (inn ? 1 : 1) * dy / l, ny = -dx / l, b = P.length / 3, e = inn ? -0.012 : 0.012, u = (a, m) => uv(clamp(a[0] - nx * e * m, 0.004, W - 0.004), a[1] - ny * e * m); for (const [a, z, m] of [[p, t / 2, 1], [q, t / 2, 1], [q, -t / 2, 2.4], [p, -t / 2, 2.4]]) { P.push(a[0], a[1], z); N.push(nx, ny, 0); U.push(...u(a, m)); } I.push(b, b + 2, b + 1, b, b + 3, b + 2); });
  canto(out, false); for (const h of holes) canto([...h].reverse(), false); sg.dispose();
  const g = new THREE.BufferGeometry(), n = P.length / 3, C = new Float32Array(n * 3); for (let i = 0; i < n; i++) C.set(tint, i * 3); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(N), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(U), 2)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setIndex(I); return g;
}

const M4 = new THREE.Matrix4(), E = new THREE.Euler(), QT = new THREE.Quaternion(), UNO = V(1, 1, 1);
/** A stretch of fence: doors nailed one on another, two high, from a to b (x, z); its good side is on the right of a → b (the city's). libre: [from, to] metres where the lower row is left open (the door of the house). Returns { g, puertas: [{ pos, k }] }: g is one live group, so that it can be hidden until it is time. */
export function valla(w, O, a, b, { seed = 1, libre = [] } = {}) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), f = marco(a[0], a[1], (b[0] - a[0]) / L, (b[1] - a[1]) / L), r = rng(seed * 97 + 5), G = [], hierro = [], palo = [], lista = [], bolsa = []; let ult = -1;
  const saca = () => { if (!bolsa.length) for (let i = 1; i < 18; i++) bolsa.splice(Math.floor(r() * (bolsa.length + 1)), 0, i); let k = bolsa.pop(); if (k === ult) { bolsa.unshift(k); k = bolsa.pop(); } return ult = k; };
  const clava = (cx, cy, dz, x, y, c, s) => { const g = new THREE.ConeGeometry(0.013 + r() * 0.004, 0.012, 5).rotateX(PI / 2); g.translate(cx + x * c - y * s, cy + x * s + y * c, dz + 0.031); hierro.push(g); };
  const pon = (k, cx, cy, gira, dz = 0) => { const [W, H] = PUERTAS[k], lum = r.range(0.72, 1.06), g = puerta(k, { tint: [lum * r.range(0.94, 1.05), lum, lum * r.range(0.93, 1.04)] }); g.translate(-W / 2, -H / 2, 0); g.applyMatrix4(M4.compose(V(cx, cy, dz), QT.setFromEuler(E.set(r.range(-0.012, 0.012), r.range(-0.02, 0.02), gira)), UNO)); G.push(g); const c = Math.cos(gira), s = Math.sin(gira); for (const x of [-W / 2 + 0.035, W / 2 - 0.035]) for (const y of [-H / 2 + 0.12, r.range(-0.2, 0.2), H / 2 - 0.12]) if (r() < 0.8) clava(cx, cy, dz, x + r.range(-0.008, 0.008), y, c, s); lista.push({ k, x: cx, y: cy, gira }); };
  for (let fila = 0; fila < 2; fila++) {
    const y0 = fila * 2.0; let x = 0; const muros = fila ? [] : libre; let guard = 0;
    while (x < L - 0.05 && guard++ < 200) {
      const m = muros.find(q => x > q[0] - 0.02 && x < q[1] - 0.02); if (m) { x = m[1]; continue; } const fin = Math.min(L, ...muros.filter(q => q[0] >= x).map(q => q[0])), hay = fin - x;
      if (hay > 1.85 && r() < 0.27) { const k1 = saca(), k2 = saca(), A = Math.max(PUERTAS[k1][1], PUERTAS[k2][1]); let y = y0 + 0.02; for (const k of [k1, k2]) { pon(k, x + A / 2 + r.range(-0.02, 0.02), y + PUERTAS[k][0] / 2, (r() < 0.5 ? 1 : -1) * PI / 2 + r.range(-0.012, 0.012), r.range(-0.012, 0.012)); y += PUERTAS[k][0] + 0.02; } const falta = y0 + 2 - y; if (falta > 0.06) palo.push([A, falta - 0.02, 0.03, x + A / 2, y + falta / 2, 0]); x += A + r.range(0.008, 0.03); }
      else { const k = saca(), [W, H] = PUERTAS[k]; if (W > hay + 0.02) { if (hay > 0.4) pon(k, fin - W / 2 + 0.03, y0 + H / 2 + 0.01, r() < 0.3 ? PI : 0, 0.062); else palo.push([hay + 0.1, 1.98, 0.03, x + hay / 2, y0 + 0.99, 0]); x = fin; continue; } pon(k, x + W / 2, y0 + H / 2 + r.range(0, 0.05) + (fila ? r.range(-0.04, 0.16) : 0), (r() < 0.24 ? PI : 0) + r.range(-0.014, 0.014), r.range(-0.015, 0.015)); x += W + r.range(0.006, 0.035); }
    }
  }
  const extra = Math.round(L / 6.5); for (let i = 0; i < extra; i++) { const x = r.range(1, L - 1); if (libre.some(q => x > q[0] - 1.3 && x < q[1] + 1.3)) continue; pon(saca(), x, r.range(1.5, 2.7), r.pick([PI / 2, 0.21, -0.16, PI + 0.12, -PI / 2 + 0.1]), 0.075); }
  for (const y of [0.42, 1.86, 2.2, 3.62]) { let c = 0; for (const [p, q] of [...(y < 2 ? libre : []), [L, L]]) { if (p - c > 0.1) palo.push([p - c, 0.13, 0.05, (c + p) / 2, y, -0.075]); c = q; } } for (let x = 0.4; x < L; x += 2.1) if (!libre.some(q => x > q[0] - 0.1 && x < q[1] + 0.1)) palo.push([0.14, 4.0, 0.12, x, 2.0, -0.16]);
  const g = new THREE.Group(); g.name = 'valla'; g.userData.dynamic = true; g.add(new THREE.Mesh(mergeGeometries(G, false), O.valla)); for (const q of G) q.dispose(); if (hierro.length) g.add(new THREE.Mesh(mergeGeometries(hierro.map(q => q.toNonIndexed()), false), w.M.hierro));
  if (palo.length) g.add(new THREE.Mesh(mergeGeometries(palo.map(([sx, sy, sz, x, y, z]) => { const q = new THREE.BoxGeometry(sx, sy, sz), p = q.attributes.position, u = q.attributes.uv, tall = sy > sx; for (let i = 0; i < u.count; i++) u.setXY(i, tall ? p.getX(i) + p.getZ(i) + x : p.getY(i) + p.getZ(i) + y * 3, tall ? p.getY(i) : p.getX(i) + x); q.translate(x, y, z); return q; }), false), w.M.madera));
  const P = new THREE.Group(); P.add(g); P.userData = { colliders: [], lights: [], anchors: {} }; { let c = 0; for (const [p, q] of [...libre, [L, L]]) { if (p - c > 0.05) P.userData.colliders.push({ type: 'box', size: [p - c, 4.1, 0.24], pos: [(c + p) / 2, 2.05, -0.06], rotY: 0 }); if (q > p) P.userData.colliders.push({ type: 'box', size: [q - p, 2.0, 0.24], pos: [(p + q) / 2, 3.1, -0.06], rotY: 0, nav: false }); c = q; } }
  const h = w.add(P, a[0], a[1], f.deg); return { g: h.dyn('valla') ?? g, f, L, puertas: lista.map(q => ({ ...q, pos: V(...f.p(q.x, q.y, 0.05)) })) };
}

// ───────────────────────────── light outside, and light inside ─────────────────────────────
let halo = null; const brillo = () => halo ??= (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, '#fff'); g.addColorStop(0.14, 'rgba(255,255,255,.75)'); g.addColorStop(0.42, 'rgba(255,255,255,.16)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
/** Small lamps of those who are outside, all of them one draw. list: [{ pos, s (size), c }]. Each breathes by itself; none goes out. */
export function lucecitas(w, list) {
  const n = list.length, P = new Float32Array(n * 3), D = new Float32Array(n * 4), r = rng(77), g = new THREE.BufferGeometry(); list.forEach((l, i) => { P.set([l.pos.x, l.pos.y, l.pos.z], i * 3); D.set([l.s ?? 1, r(), r.range(0.0, 1), l.c ?? r()], i * 4); }); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('d', new THREE.BufferAttribute(D, 4));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, uniforms: { map: { value: brillo() }, t: { value: 0 }, px: { value: 800 }, k: { value: 1 } },
    vertexShader: `attribute vec4 d; uniform float t, px; varying vec3 vC; varying float vK; void main() { vec4 mv = modelViewMatrix * vec4(position + vec3(sin(t * 0.13 + d.y * 40.0) * 0.12, 0.0, 0.0) * d.z, 1.0); float f = 0.80 + 0.13 * sin(t * (5.0 + 4.0 * d.y) + d.z * 50.0) + 0.09 * sin(t * 13.0 * (0.7 + d.z) + d.y * 90.0); f *= 0.72 + 0.28 * smoothstep(-0.6, 0.2, sin(t * 0.7 * (0.5 + d.y) + d.z * 30.0)); vC = mix(vec3(1.0, 0.44, 0.13), vec3(1.0, 0.68, 0.32), d.w) * f; float z = max(-mv.z, 0.5); vK = exp(-z * 0.0052); gl_Position = projectionMatrix * mv; gl_PointSize = clamp(d.x * px * 0.62 / z, 3.2, px * 0.16); }`,
    fragmentShader: `uniform sampler2D map; uniform float k; varying vec3 vC; varying float vK; void main() { float a = texture2D(map, gl_PointCoord).a, c = smoothstep(0.55, 1.0, a); gl_FragColor = vec4((vC * a * 1.5 + vec3(1.0, 0.86, 0.6) * c * 1.6) * vK * k, 1.0); }` });
  const p = new THREE.Points(g, m); p.frustumCulled = false; p.renderOrder = 5; m.userData.own = true; w.root.add(p);
  // and the ground that each one lights
  const gm = new THREE.MeshBasicMaterial({ map: brillo(), color: 0xff9a48, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.32, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), im = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2), gm, n), mt = new THREE.Matrix4(); list.forEach((l, i) => { const R = (l.s ?? 1) * 3.4; mt.makeScale(R, 1, R).setPosition(l.pos.x, l.suelo ?? 0.05, l.pos.z); im.setMatrixAt(i, mt); }); im.frustumCulled = false; im.renderOrder = 2; w.root.add(im);
  return { p, im, u: m.uniforms, late(t, h) { m.uniforms.t.value = t; m.uniforms.px.value = h; } };
}

/** People lying in rows. list: [{ x, z, yaw, tipo, luz }]; the heads towards -z when yaw is 0. */
export function tendidos(w, O, list) {
  const g = new THREE.Group(), q = new THREE.Quaternion(), c = new THREE.Color(), r = rng(31), Y = V(0, 1, 0); for (const [n, geo] of Object.entries(O.tendidos)) { const L = list.filter(p => p.tipo === n); if (!L.length) continue; const im = new THREE.InstancedMesh(geo, O.gente, L.length); L.forEach((p, i) => { const s = p.s ?? r.range(0.94, 1.04); im.setMatrixAt(i, M4.compose(V(p.x, p.y ?? 0.01, p.z), q.setFromAxisAngle(Y, p.yaw ?? 0), V(s, s, s))); const k = r.range(0.82, 1.08); im.setColorAt(i, c.setRGB(k * r.range(0.96, 1.05), k, k * r.range(0.94, 1.05))); }); im.receiveShadow = true; im.castShadow = false; im.computeBoundingSphere(); im.userData.sharedGeo = true; g.add(im); } w.root.add(g); return g;
}

/** The light of the Office: a white globe on an iron post, that neither moves nor warms. Returns the lamp. */
export function globo(w, x, z, { h = 3.1, y = 0, k = 1, range = 10, post = true, r = 0.17, col = true } = {}) {
  const g = new THREE.Group(), M = w.M, add = (geo, m) => g.add(new THREE.Mesh(geo, m)), white = w.blanco ??= Object.assign(new THREE.MeshStandardMaterial({ name: 'globo', color: 0xf4f8ff, emissive: 0xe4edff, emissiveIntensity: 3.4, roughness: 0.3 }), { userData: { own: true } });
  if (post) { add(new THREE.CylinderGeometry(0.035, 0.05, h - 0.3, 9).translate(0, (h - 0.3) / 2, 0), M.hierro); add(new THREE.LatheGeometry([[0.17, 0], [0.17, 0.05], [0.09, 0.1], [0.075, 0.34], [0.05, 0.4]].map(p => new THREE.Vector2(...p)), 12), M.hierro); } add(new THREE.LatheGeometry([[0.05, -0.32], [0.09, -0.24], [0.1, -r * 0.8], [0.07, -r * 0.75]].map(p => new THREE.Vector2(...p)), 12).translate(0, h, 0), M.hierro); add(new THREE.LatheGeometry([[0.07, r * 0.85], [0.1, r * 0.95], [0.04, r * 1.15], [0, r * 1.6]].map(p => new THREE.Vector2(...p)), 12).translate(0, h, 0), M.hierro); add(new THREE.SphereGeometry(r, 18, 12).translate(0, h, 0), white);
  g.userData = { colliders: post && col ? [{ type: 'box', size: [0.2, 2.4, 0.2], pos: [0, 1.2, 0], rotY: 0 }] : [], lights: [{ pos: [0, h, 0], color: 0xdfe9ff, intensity: k, range }], anchors: {} }; return w.add(g, x, z, 0, y).lights[0];
}

/** A lantern of a tower: a beam that can be seen, the round it makes where it falls, and a lamp that travels with it. apunta(p) turns it. */
export function foco(w, O, x, y, z, { r = 1.75, k = 0.95 } = {}) {
  const pie = new THREE.Mesh(O.pieza('reflector'), O.cosas), g = new THREE.Group(), at = V(x, y + 1.25, z); pie.position.set(x, y, z); pie.castShadow = true; w.root.add(pie); g.position.copy(at); w.root.add(g);
  const lente = new THREE.Mesh(new THREE.CircleGeometry(0.15, 20), new THREE.MeshBasicMaterial({ color: 0xf2f7ff, transparent: false })); lente.material.color.multiplyScalar(4); lente.position.z = 0.236; pie.add(lente); lente.position.y = 1.25;
  const cg = new THREE.CylinderGeometry(1, 0.13, 1, 28, 1, true).translate(0, 0.5, 0).rotateX(PI / 2), haz = new THREE.Mesh(cg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false, uniforms: { k: { value: 1 }, c: { value: new THREE.Color(0xcfdcff) } }, vertexShader: 'varying float vL; varying vec3 vN, vE; void main() { vL = position.z; vec4 p = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * vec3(position.xy, 0.0)); vE = normalize(-p.xyz); gl_Position = projectionMatrix * p; }', fragmentShader: 'varying float vL; varying vec3 vN, vE; uniform float k; uniform vec3 c; void main() { float e = pow(clamp(abs(dot(vN, vE)) / max(length(vN) * length(vE), 1e-4), 0.0, 1.0), 1.6), z = max(1.0 - vL, 0.0); /* with antialiasing vL goes a little over 1 at the rim: the power of a negative number is not a number, and the glow spreads it over the whole picture */ gl_FragColor = vec4(c * e * k * (0.20 * pow(z, 1.4) + 0.035) * smoothstep(1.0, 0.86, vL), 1.0); }' })); haz.renderOrder = 4; haz.frustumCulled = false; g.add(haz);
  const ro = new THREE.Mesh(new THREE.CircleGeometry(1, 36).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ map: brillo2(), color: 0xdce6ff, transparent: true, opacity: 0.62, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })); ro.renderOrder = 3; w.root.add(ro); for (const m of [haz.material, ro.material, lente.material]) m.userData.own = true;
  const lamp = w.lamp([x, y, z], { color: 0xdfe9ff, intensity: k, range: 6.5 }), d = V(), F = { at, lamp, r, on: true, p: V(x, y, z), pie, apunta(p, suelo = p.y) { d.subVectors(p, at); const l = d.length(); g.lookAt(at.x + d.x, at.y + d.y, at.z + d.z); haz.scale.set(r, r, l + r * 0.35); pie.rotation.y = Math.atan2(d.x, d.z); F.p.copy(p); ro.position.set(p.x, suelo + 0.03, p.z); const q = Math.min(2.1, Math.max(1, l / Math.max(1.2, at.y - p.y) * 0.62)); ro.scale.set(r, 1, r * q); ro.rotation.y = Math.atan2(d.x, d.z); lamp.pos.set(p.x - d.x / l * 1.1, p.y + 1.5, p.z - d.z / l * 1.1); }, pon(on) { F.on = on; haz.visible = ro.visible = on; lamp.intensity = on ? k : 0; lente.material.color.setScalar(on ? 4 : 0.08); } }; F.apunta(V(x + 3, y - 3, z)); return F;
}
let disco = null; const brillo2 = () => disco ??= (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,.8)'); g.addColorStop(0.7, 'rgba(255,255,255,.62)'); g.addColorStop(0.86, 'rgba(255,255,255,.9)'); g.addColorStop(0.95, 'rgba(255,255,255,.2)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })();

/** The pool lights of the engine copy a lamp's place only when it changes hands; a lamp that moves has to take its light along. */
export function sigue(w, lamps) { for (const l of lamps) { const i = w.lamps.indexOf(l); if (i >= 0) for (const p of w.gfx.pool) if (p.userData.lamp === i) p.position.copy(l.pos); } }

/** Letters painted by hand on enamel: lines [{ t, s (size in cm), y (middle, cm), c, mano }]. A part of w x h metres, facing +z. */
export function letrero(w_, h_, lines, { fondo = '#eef1ee', orla = '#23407c', px = 220 } = {}) {
  const cm = px / 100, c = lienzoP(Math.round(w_ * px), Math.round(h_ * px), (x, W, H) => {
    x.fillStyle = fondo; x.fillRect(0, 0, W, H); const gr = x.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, 'rgba(255,255,255,.5)'); gr.addColorStop(1, 'rgba(120,140,160,.16)'); x.fillStyle = gr; x.fillRect(0, 0, W, H);
    orlaP(x, 2.6 * cm, 2.6 * cm, W - 5.2 * cm, H - 5.2 * cm, 1.8 * cm, orla, { esquina: 'curva' }); if (h_ > 0.4) orlaP(x, 5 * cm, 5 * cm, W - 10 * cm, H - 10 * cm, 0.5 * cm, orla, { esquina: 'curva', semilla: 2 });
    for (const l of lines) { const hc = l.s * 0.7 * cm; escribe(x, l.t, l.al === 'izq' ? 9 * cm : W / 2, l.y * cm + hc / 2, hc, { mano: l.mano ?? 'palo', col: l.c ?? orla, al: l.al, max: W - (h_ > 0.4 ? 16 : 9) * cm, gasto: 'chapa', k: 0.35 }); }
  });
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4; const m = new THREE.MeshStandardMaterial({ map, roughness: 0.22, envMapIntensity: 1.2 }); m.userData.own = true; const g = new THREE.Group(), p = new THREE.Mesh(new THREE.BoxGeometry(w_, h_, 0.03), [m, m, m, m, m, m]); g.add(new THREE.Mesh(new THREE.PlaneGeometry(w_, h_).translate(0, 0, 0.016), m)); p.geometry.dispose(); g.userData = { colliders: [], lights: [], anchors: {} }; return g;
}

/** What is over everything here: no stars and no grates, only rock too high to be seen, a little less black where the lamps of the city reach it. */
export function boveda(w) {
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, vertexShader: 'varying vec3 vD; void main() { vD = position; vec4 p = projectionMatrix * mat4(mat3(modelViewMatrix)) * vec4(position, 1.0); gl_Position = p.xyww; }', fragmentShader: `varying vec3 vD; float h2(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); } float n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1.0, 0.0)), f.x), mix(h2(i + vec2(0.0, 1.0)), h2(i + vec2(1.0, 1.0)), f.x), f.y); }
    void main() { vec3 d = normalize(vD); float h = max(d.y, 0.0), city = 0.5 + 0.5 * dot(normalize(d.xz + 1e-4), normalize(vec2(0.35, 1.0))); vec3 c = mix(vec3(0.0105, 0.0150, 0.0420), vec3(0.0030, 0.0040, 0.0125), pow(h, 0.42)); vec2 q = d.xz / (h + 0.22) * 2.2; float r = n2(q) * 0.6 + n2(q * 2.3 + 7.0) * 0.4; c *= 0.72 + 0.56 * r; c += vec3(0.034, 0.019, 0.008) * exp(-h * 10.0) * (1.0 - city) * 0.6 + vec3(0.008, 0.011, 0.024) * exp(-h * 5.0) * city; gl_FragColor = vec4(c, 1.0); }` });
  m.userData.own = true; const s = new THREE.Mesh(new THREE.SphereGeometry(10, 32, 20), m); s.frustumCulled = false; s.renderOrder = -10; w.root.add(s); return s;
}
