// The things a player holds at half a metre: crates, lamps, candles, pots, tiles... Sculpted and painted by tools/materiales/enseres2.py (taller.py is the
// kit), all in one sheet, M.enseres2; here they are loaded and put in place. Each has four meshes: u (high and ultra), f (medium), m (the same thing
// far away, and what a phone draws at hand) and l (far away on a phone; phones also have their own small sheet, assets/props/s).
import * as THREE from 'three';
import { Q } from './core.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { fine, plain, level, plainOf, Malla, dice } from './fino.js';

const { min } = Math;

/** Reads a sheet and its meshes into M[name] (the material) and M.objetos (name -> { u, f, m, l }). pic is the picture reader of mats.js; small: a phone. */
export async function cargaObjetos(M, pic, name, size, small) {
  const at = small ? 'props/s/' : 'props/', [{ GLTFLoader }, { MeshoptDecoder }] = await Promise.all([import('../vendor/three-addons/loaders/GLTFLoader.js'), import('../vendor/three-addons/libs/meshopt_decoder.module.js')]), gl = new GLTFLoader(); gl.setMeshoptDecoder(MeshoptDecoder);
  const [map, normalMap, r, g] = await Promise.all([pic(at + name, size, 0, true), pic(at + name + '_n', size, 0), pic(at + name + '_r', size >> 1, 0), gl.loadAsync(new URL(`../assets/${at}${name}${small ? '_l' : '_f'}.glb`, import.meta.url).href)]);
  M[name] = new THREE.MeshStandardMaterial({ name, map, normalMap, aoMap: r, roughnessMap: r, metalnessMap: r, roughness: 1, metalness: 1, vertexColors: true }); if (name === 'enseres2') { const c = M.cera = M[name].clone(); c.name = 'cera'; c.emissive.set(0xff8a30); c.emissiveMap = map; c.emissiveIntensity = 0.28; }   // wax lets its own flame through
  if (!M.objetos) Object.defineProperty(M, 'objetos', { value: {} });
  g.scene.updateMatrixWorld(true); g.scene.traverse(o => { if (!o.isMesh) return; const q = o.geometry, n = q.attributes.position.count, G = new THREE.BufferGeometry(), T = q.attributes._tinta, f = (a, k) => { const out = new Float32Array(n * k); for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) out[i * k + j] = a.getComponent(i, j); return new THREE.BufferAttribute(out, k); };
    G.setAttribute('position', f(q.attributes.position, 3)); G.setAttribute('normal', f(q.attributes.normal, 3)); G.setAttribute('uv', f(q.attributes.uv, 2)); G.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(1), 3)); G.setIndex([...q.index.array]); G.applyMatrix4(o.matrixWorld);
    if (T) G.userData.tinta = Uint8Array.from({ length: n }, (_, i) => T.getX(i) > 0.5 ? 1 : 0); (M.objetos[o.name.slice(0, -2)] ??= { sheet: name })[o.name.at(-1)] = G; });
}

const STEPS = { ultra: 'ufml', high: 'ufml', med: 'fmlu' };
/** What a builder of js/props.js uses: has(name); geo(name, o); put(b, name, x, y, z, rx, ry, rz, s, o). o: step 1 a thing small or hardly looked at (one level lighter), tint a colour for what may be painted, tone [r, g, b] over everything. */
export function objetos(M) {
  const O = M.objetos ?? {}, has = n => !!O[n], WHITE = [1, 1, 1];
  const geo = (n, { step = 0, tint, tone } = {}) => { const o = O[n], L = level() <= 2 ? plain() || level() < 2 ? 'lmfu' : 'mlfu' : plain() ? 'mlfu' : STEPS[Q.level] ?? 'fmlu', k = [...L].filter(c => o[c]), g = o[k[min(step, k.length - 1)]] ?? o[k[0]], q = g.clone(), A = q.attributes.color.array, T = tint != null && g.userData.tinta, c = T && new THREE.Color(tint), t = tone ?? WHITE;
    if (T || tone) for (let i = 0; i < A.length / 3; i++) { const p = T && T[i]; A[i * 3] = t[0] * (p ? c.r : 1); A[i * 3 + 1] = t[1] * (p ? c.g : 1); A[i * 3 + 2] = t[2] * (p ? c.b : 1); } return q; };
  const put = (b, n, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1, o = {}) => { if (!O[n]) return false; b.add(o.mat ?? M[O[n].sheet], geo(n, o), x, y, z, rx, ry, rz, s); return true; };
  return { has, geo, put };
}
/** A tone for one copy among many: never two crates of the same day. k how far it may go. */
export const tono = (seed, k = 0.12) => { const a = 1 - k * dice(seed, 1.7, 0.3), w = (dice(seed, 4.1, 9.2) - 0.5) * k * 0.5; return [a * (1 + w), a, a * (1 - w)]; };

/** A painted panel of tiles, w by h, its back at z 0: nx by ny tiles set by hand, each with its glaze round the edge, none quite level with the next. The picture lies over all of them (uv 0..1). */
export function panel(w, h, nx, ny, { t = 0.018, seed = 1, z0 = 0.004 } = {}) {
  const g = new Malla(1024), dense = fine(), one = !dense && !plain(), n = Q.detail >= 5 ? 5 : dense ? 4 : 1; if (one || !dense) { nx = one ? 1 : nx; ny = one ? 1 : ny; }
  const tw = w / nx, th = h / ny, r = 0.0032, gap = one ? 0 : 0.0006, arc = dense ? [[0, 0], [0.13, 0.5], [0.5, 0.87], [1, 1]] : [[0, 0], [1, 1]];   // from the side of the tile to its face
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
    const d = k => dice(seed + i * 3.1, j * 5.7 + k, k * 1.3) - 0.5, cx = -w / 2 + (i + 0.5) * tw, cy = -h / 2 + (j + 0.5) * th, ax = d(1) * 0.008, ay = d(2) * 0.008, up = d(3) * 0.0011, a = tw / 2 - gap, b = th / 2 - gap, zf = (x, y) => t + up + ax * x + ay * y - 0.0007 * ((x / a) ** 2 + (y / b) ** 2), xs = [], put = (x, y, z, nx_, ny_, nz) => g.v(cx + x, cy + y, z, nx_, ny_, nz, (cx + x) / w + 0.5, (cy + y) / h + 0.5);
    for (const [q, e] of arc) xs.push([-1 + q * r / a, e, -1]); for (let k = 1; k < n; k++) xs.push([(-1 + r / a) + k / n * 2 * (1 - r / a), 1, 0]); for (const [q, e] of [...arc].reverse()) xs.push([1 - q * r / a, e, 1]); const m = xs.length, ys = xs.map(([p, e, s]) => [s ? s * (1 - (1 - Math.abs(p)) * a / b) : p, e, s]);
    g.room(m * m + 8 * m, m * m * 6 + 48 * m); const i0 = g.nv; for (const [py, ey, sy] of ys) for (const [px, ex, sx] of xs) { const e = min(ex, ey), x = px * a, y = py * b, l = sx && ex < 1 ? 1 - ex : 0, o = sy && ey < 1 ? 1 - ey : 0; put(x, y, zf(x, y) - r * (1 - e), sx * l * 1.6, sy * o * 1.6, 0.25 + e); } g.grid(i0, m, m);
    for (const [ux, uy, vx, vy, A, B] of [[1, 0, 0, -1, a, b], [-1, 0, 0, 1, a, b], [0, 1, 1, 0, b, a], [0, -1, -1, 0, b, a]]) { const p = [-1, 1].map(s => [s * ux * A + vx * B, s * uy * A + vy * B]), k0 = g.nv; for (const z of [z0, null]) for (const [x, y] of p) put(x, y, z ?? zf(x, y) - r, vx, vy, 0); g.q(k0, k0 + 1, k0 + 3, k0 + 2); }
  }
  return g.geometry();
}
/** A loose thing (one that can be knocked about) draws its fine shape from near and its plain one from far and in the shadows: both live in one geometry, one after the other. Call it once, when it is put in the world. */
export function aligera(part, near = 0) {
  const t = plainOf.get(part), q = t?.make(); if (!q) return part; const other = new Map(), D = (near || 9) * (Q.detail >= 5 ? 2 : 1); q.traverse(o => { if (o.isMesh && !o.userData.dynamic) other.set(o.material, o); });
  const hook = (m, a, b) => { m.onBeforeRender = (R, S, C) => { const e = m.matrixWorld.elements, c = C.matrixWorld.elements, k = (C.fov ?? 55) / 55, on = Math.hypot(e[12] - c[12], e[13] - c[13], e[14] - c[14]) * k < D; m.geometry.setDrawRange(on ? 0 : a, on ? a : b); }; m.onBeforeShadow = () => { m.geometry.setDrawRange(a, b); }; };
  const mine = []; part.traverse(o => { if (o.isMesh && !o.userData.dynamic) mine.push(o); });
  for (const m of mine) { const o = other.get(m.material); if (o) { other.delete(m.material); const ga = m.geometry, gb = o.geometry; if (!ga.index || !gb.index || Object.keys(ga.attributes).sort().join() !== Object.keys(gb.attributes).sort().join()) continue; const g = mergeGeometries([ga, gb]); if (!g) continue; m.geometry = g; hook(m, ga.index.count, gb.index.count); } else if (m.geometry.index) hook(m, m.geometry.index.count, 0); }
  for (const o of other.values()) if (o.geometry.index) { o.removeFromParent(); o.geometry = o.geometry.clone(); hook(o, 0, o.geometry.index.count); o.castShadow = o.receiveShadow = true; part.add(o); }
  return part;
}
/** The face of a loose tile takes the picture straight on: uv from its place. */
export function cara(g, side) { const p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / side + 0.5, p.getY(i) / side + 0.5); g.deleteAttribute('color'); return g; }

/** What the kiln does to a painted tile or plate: the brush never quite straight, colour thin in the middle of a stroke and gathered at its edge, a ground that is not one white, pinholes. Works on the canvas x itself, in its own pixels: a box at px, py, w by h; ground: the colour with no paint. */
let paper = null;   // a canvas kept in memory: reading back from the one being painted, tile by tile, is slow
export function esmalta(x, px, py, w, h, seed = 1, ground = [243, 239, 226]) {
  px = Math.round(px); py = Math.round(py); w = Math.round(w); h = Math.round(h); paper ??= document.createElement('canvas').getContext('2d', { willReadFrequently: true }); paper.canvas.width = w; paper.canvas.height = h; paper.drawImage(x.canvas, px, py, w, h, 0, 0, w, h); const D = paper.getImageData(0, 0, w, h), a = D.data, s = new Uint8ClampedArray(a), G = ground, side = Math.max(w, h), n = w * h, amt = new Float32Array(n), soft = new Float32Array(n);
  const cloud = (cells, k) => { const m = cells + 2, t = Float32Array.from({ length: m * m }, (_, i) => dice(i % m + seed * 7.3, (i / m | 0) * 1.31 + k * 5.7, seed + k) * 2 - 1), fx = new Float32Array(w), ix = new Int32Array(w); for (let i = 0; i < w; i++) { const u = i / side * cells; ix[i] = u | 0; const f = u - ix[i]; fx[i] = f * f * (3 - 2 * f); } let j = -1, r = 0, fy = 0; return (i, y) => { if (y !== j) { j = y; const v = y / side * cells, b = v | 0, f = v - b; r = b * m; fy = f * f * (3 - 2 * f); } const q = r + ix[i], e = fx[i], A = t[q] + (t[q + 1] - t[q]) * e, B = t[q + m] + (t[q + m + 1] - t[q + m]) * e; return A + (B - A) * fy; }; };
  const wx = cloud(9, 1), wy = cloud(9, 2), wz = cloud(34, 3), big = cloud(5, 4), mid = cloud(26, 5), fin = cloud(90, 6), str = cloud(60, 7), W = side * 0.0065;
  for (let y = 0, i = 0; y < h; y++) for (let c = 0; c < w; c++, i++) { const f = wz(c, y) * 0.35, X = Math.min(w - 1, Math.max(0, Math.round(c + (wx(c, y) + f) * W))), Y = Math.min(h - 1, Math.max(0, Math.round(y + (wy(c, y) - f) * W))), q = (Y * w + X) * 4, o = i * 4; a[o] = s[q]; a[o + 1] = s[q + 1]; a[o + 2] = s[q + 2]; amt[i] = min(1, (Math.abs(s[q] - G[0]) + Math.abs(s[q + 1] - G[1]) + Math.abs(s[q + 2] - G[2])) / 150); }
  const R = Math.max(1, Math.round(side * 0.007)), row = new Float32Array(n);   // how much paint there is about each point
  for (let y = 0; y < h; y++) { let t = 0; for (let c = -R; c < w; c++) { if (c + R < w) t += amt[y * w + c + R]; if (c - R - 1 >= 0) t -= amt[y * w + c - R - 1]; if (c >= 0) row[y * w + c] = t / (2 * R + 1); } }
  for (let c = 0; c < w; c++) { let t = 0; for (let y = -R; y < h; y++) { if (y + R < h) t += row[(y + R) * w + c]; if (y - R - 1 >= 0) t -= row[(y - R - 1) * w + c]; if (y >= 0) soft[y * w + c] = t / (2 * R + 1); } }
  for (let y = 0, i = 0; y < h; y++) for (let c = 0; c < w; c++, i++) {
    const o = i * 4, p = amt[i], B = big(c, y), m = mid(c, y), f = fin(c, y), thin = p * min(0.34, Math.max(0, 0.09 + 0.15 * m + 0.1 * f + 0.09 * str(c, y)) * (0.4 + 0.6 * soft[i])), edge = p * Math.max(0, 1 - soft[i]) * 0.42, g = 1 + 0.028 * B + 0.014 * m + 0.008 * f, hole = f > 0.86 && p < 0.3 ? 0.88 : 1, halo = (1 - p) * soft[i] * 0.22;   // a breath of colour runs into the white
    for (let k = 0; k < 3; k++) { let v = a[o + k]; v += (G[k] - v) * thin; v *= 1 - edge; if (halo > 0.01) v += ([150, 176, 214][k] - v) * halo; a[o + k] = v * g * hole * (k === 2 ? 1 - 0.02 * B : 1); }
  }
  x.putImageData(D, px, py);
}
