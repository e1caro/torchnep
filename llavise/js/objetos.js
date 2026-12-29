// The things a player holds at half a metre. Sculpted and painted by tools/materiales/enseres2.py (crates, lamps, candles, pots, tiles) and enseres3.py (what
// lies on the stalls: plates, books, rugs, keys, a gramophone...), taller.py is the kit; enseres4.py is chairs, scooter, bicycle, bell, grindstone, covers of the street, washing and portraits; each has one sheet, M.enseres2, 3 and 4. Here they are loaded and put in place. Each has four meshes: u (high and ultra), f (medium), m (the same thing
// far away, and what a phone draws at hand) and l (far away on a phone; phones also have their own small sheet, assets/props/s, and their meshes gzipped: _l.glbz).
import * as THREE from 'three';
import { Q } from './core.js';
import { mergeGeometries, mergeVertices, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { fine, half, plain, level, plainOf, Malla, dice, cuboid, wear } from './fino.js';

const { min } = Math;

const unzip = async url => { const r = await fetch(url); if (!r.ok) throw new Error(r.status + ' ' + url); return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); };

/** Reads a sheet and its meshes into M[name] (the material) and M.objetos (name -> { u, f, m, l }). pic is the picture reader of mats.js; small: a phone. */
export async function cargaObjetos(M, pic, name, size, small) {
  const at = small ? 'props/s/' : 'props/', [{ GLTFLoader }, { MeshoptDecoder }] = await Promise.all([import('../vendor/three-addons/loaders/GLTFLoader.js'), import('../vendor/three-addons/libs/meshopt_decoder.module.js')]), gl = new GLTFLoader(); gl.setMeshoptDecoder(MeshoptDecoder);
  const [map, normalMap, r, g] = await Promise.all([pic(at + name, size, 0, true), pic(at + name + '_n', size, 0), pic(at + name + '_r', size >> 1, 0), small ? unzip(new URL(`../assets/${at}${name}_l.glbz`, import.meta.url).href).then(b => gl.parseAsync(b, '')) : gl.loadAsync(new URL(`../assets/${at}${name}_f.glb`, import.meta.url).href)]);
  M[name] = new THREE.MeshStandardMaterial({ name, map, normalMap, aoMap: r, roughnessMap: r, metalnessMap: r, roughness: 1, metalness: 1, vertexColors: true }); if (name === 'enseres2') { const c = M.cera = M[name].clone(); c.name = 'cera'; c.emissive.set(0xff8a30); c.emissiveMap = map; c.emissiveIntensity = 0.28; }   // wax lets its own flame through
  if (!M.objetos) Object.defineProperty(M, 'objetos', { value: {} });
  g.scene.updateMatrixWorld(true); g.scene.traverse(o => { if (!o.isMesh) return; const q = o.geometry, n = q.attributes.position.count, G = new THREE.BufferGeometry(), T = q.attributes._tinta, f = (a, k) => { const out = new Float32Array(n * k); for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) out[i * k + j] = a.getComponent(i, j); return new THREE.BufferAttribute(out, k); };
    G.setAttribute('position', f(q.attributes.position, 3)); G.setAttribute('normal', f(q.attributes.normal, 3)); G.setAttribute('uv', f(q.attributes.uv, 2)); G.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(1), 3)); G.setIndex([...q.index.array]); G.applyMatrix4(o.matrixWorld);
    if (T) G.userData.tinta = Uint8Array.from({ length: n }, (_, i) => T.getX(i) > 0.5 ? 1 : 0); (M.objetos[o.name.slice(0, -2)] ??= { sheet: name })[o.name.at(-1)] = G; });
}

/** The solid shapes written in Sculta (tools/sculta: chests, tools, locks) into M.formas: name -> material -> { f, m, l }. They have no sheet of their own: they wear the materials of js/mats.js, their uv in metres. */
export async function cargaFormas(M, small) {
  const [{ GLTFLoader }, { MeshoptDecoder }] = await Promise.all([import('../vendor/three-addons/loaders/GLTFLoader.js'), import('../vendor/three-addons/libs/meshopt_decoder.module.js')]), gl = new GLTFLoader(), at = n => new URL('../assets/props/' + n, import.meta.url).href; gl.setMeshoptDecoder(MeshoptDecoder);
  const g = small ? await unzip(at('s/formas_l.glbz')).then(b => gl.parseAsync(b, '')) : await gl.loadAsync(at('formas_f.glb')); if (!M.formas) Object.defineProperty(M, 'formas', { value: {} });
  g.scene.updateMatrixWorld(true); g.scene.traverse(o => { if (!o.isMesh) return; const q = o.geometry, n = q.attributes.position.count, G = new THREE.BufferGeometry(), f = (a, k, by = 1, less = 0) => { const out = new Float32Array(n * k); for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) out[i * k + j] = (a.getComponent(i, j) - less) * by; return new THREE.BufferAttribute(out, k); };
    G.setAttribute('position', f(q.attributes.position, 3)); G.setAttribute('normal', f(q.attributes.normal, 3)); G.setAttribute('uv', f(q.attributes.uv, 2, 8, 0.25)); G.setIndex([...q.index.array]); G.applyMatrix4(o.matrixWorld);
    const [, name, mat, lv] = /^(.+?)[._]?((?:maderaClara|madera|hierro|bronce|oro|plata|piedra|marmol|barro|cal|negro|cuerda|almagra|naranja|hoja|ceramica|vidrio|ladrillo|losa|tronco))_(.)$/.exec(o.name) ?? []; if (name) ((M.formas[name] ??= {})[mat] ??= {})[lv] = G; });
}
/** put(b, name, x, y, z, rx, ry, rz, s, { step, as }): a shape of tools/sculta into a builder; step 1 a level lighter, as { madera: M.maderaClara } other materials for its parts. false: not loaded. */
export function formas(M) {
  const F = M.formas ?? {}; return { has: n => !!F[n], size(n) { const B = new THREE.Box3(), q = new THREE.Box3(); for (const g of Object.values(F[n] ?? {})) { const e = g.f ?? g.m ?? g.l; e.computeBoundingBox(); B.union(q.copy(e.boundingBox)); } return B; }, put(b, n, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1, { step = 0, as = {} } = {}) { const o = F[n]; if (!o) return false; const L = level() <= 2 ? plain() || level() < 2 ? 'l' : 'ml' : plain() ? 'ml' : 'fml';
    for (const [m, g] of Object.entries(o)) { const k = [...L].filter(c => g[c]), q = g[k[min(step, k.length - 1)]]; if (q && (as[m] ?? M[m])) b.add(as[m] ?? M[m], q.clone(), x, y, z, rx, ry, rz, s); } return true; } };
}

/** Laid rope along the points P (they are followed as they come), r its half thickness: three strands that wind round each other, their hollows deep enough to be seen. sides 6: plain and light. */
export function cabo(P, r, { sides = 12, step = 0.6, lay = 7 } = {}) {
  const V = P.map(p => new THREE.Vector3(...p)), pos = [], nor = [], uv = [], idx = [], T = new THREE.Vector3(), N = new THREE.Vector3(), B = new THREE.Vector3(), q = new THREE.Vector3(), L = [0], fine = sides > 7; for (let i = 1; i < V.length; i++) L.push(L[i - 1] + V[i].distanceTo(V[i - 1]));
  const all = L.at(-1), n = fine ? Math.max(2, Math.round(all / (r * step))) : V.length - 1, at = (d, o) => { let i = 1; while (i < V.length - 1 && L[i] < d) i++; return o.copy(V[i - 1]).lerp(V[i], (d - L[i - 1]) / Math.max(1e-6, L[i] - L[i - 1])); }, a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  for (let i = 0; i <= n; i++) { const d = fine ? all * i / n : L[i]; at(d, c); T.copy(at(Math.min(all, d + r), a)).sub(at(Math.max(0, d - r), b)).normalize(); if (!i) N.set(0, 1, 0).cross(T).lengthSq() < 0.01 ? N.set(1, 0, 0) : N.set(0, 1, 0); N.addScaledVector(T, -N.dot(T)).normalize(); B.crossVectors(T, N);
    for (let j = 0; j <= sides; j++) { const t = j / sides * 6.2832, w = 3 * (t - 6.2832 * d / (r * lay)), k = fine ? 1 - 0.2 * Math.pow(0.5 - 0.5 * Math.cos(w), 1.6) : 0.93, s = fine ? 0.62 * Math.sin(w) * 0.5 : 0; q.set(0, 0, 0).addScaledVector(N, Math.cos(t)).addScaledVector(B, Math.sin(t)); pos.push(c.x + q.x * r * k, c.y + q.y * r * k, c.z + q.z * r * k); a.copy(q).addScaledVector(N, Math.sin(t) * s).addScaledVector(B, -Math.cos(t) * s).normalize(); nor.push(a.x, a.y, a.z); uv.push(j / sides * 6.2832 * r, d); } }
  const w = sides + 1; for (let i = 0; i < n; i++) for (let j = 0; j < sides; j++) { const k = i * w + j; idx.push(k, k + 1, k + w + 1, k, k + w + 1, k + w); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return g;
}

const STEPS = { ultra: 'ufml', high: 'ufml', med: 'fml' };   // from the best to the lightest; what a level lacks is left out
/** What a builder of js/props.js uses: has(name); geo(name, o); put(b, name, x, y, z, rx, ry, rz, s, o). o: step 1 a thing small or hardly looked at (one level lighter), tint a colour for what may be painted, tone [r, g, b] over everything. */
export function objetos(M) {
  const O = M.objetos ?? {}, has = n => !!O[n], WHITE = [1, 1, 1];
  const geo = (n, { step = 0, tint, tone } = {}) => { const o = O[n], L = level() <= 2 ? plain() || level() < 2 ? 'l' : 'ml' : plain() ? 'ml' : STEPS[Q.level] ?? 'fml', k = [...L].filter(c => o[c]), g = o[k[min(step, k.length - 1)]] ?? o.m ?? o.l, q = g.clone(), A = q.attributes.color.array, T = tint != null && g.userData.tinta, c = T && new THREE.Color(tint), t = tone ?? WHITE;
    if (T || tone) for (let i = 0; i < A.length / 3; i++) { const p = T && T[i]; A[i * 3] = t[0] * (p ? c.r : 1); A[i * 3 + 1] = t[1] * (p ? c.g : 1); A[i * 3 + 2] = t[2] * (p ? c.b : 1); } return q; };
  const put = (b, n, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1, o = {}) => { if (!O[n]) return false; b.add(o.mat ?? M[O[n].sheet], geo(n, o), x, y, z, rx, ry, rz, s); return true; };
  return { has, geo, put };
}
/** A tone for one copy among many: never two crates of the same day. k how far it may go. */
export const tono = (seed, k = 0.12) => { const a = 1 - k * dice(seed, 1.7, 0.3), w = (dice(seed, 4.1, 9.2) - 0.5) * k * 0.5; return [a * (1 + w), a, a * (1 - w)]; };

/** A rug on the ground, 1.9 by 1.27 (its long side along X), sewn from pieces that repeat, with its folds, a corner that will not lie down and its fringes. kind 'lana' (stars and hooks) or 'jarapa' (rags). y: how high its skin is. */
export function alfombra(b, M, OB, { kind = 'lana', seed = 1, y = 0.04 } = {}) {
  if (!OB.has('tapC')) return false; const L = 0.316, H = L / 2, W = kind === 'lana' ? 6 * L : 0.475 * 4, D = 4 * L, r = k => dice(seed * 1.7, k * 3.1, 0.7), X = W / 2, Z = D / 2, sx = r(1) < 0.5 ? -1 : 1, sz = r(2) < 0.5 ? -1 : 1;
  const F = [0, 1, 2].map(k => { const a = (r(10 + k) - 0.5) * 1.1 + (k === 2 ? Math.PI / 2 : 0); return [Math.cos(a), Math.sin(a), (k === 2 ? Z : X) * (k % 2 ? -1 : 1) * (0.55 + 0.3 * r(20 + k)), 0.007 + 0.009 * r(30 + k), 0.024 + 0.014 * r(40 + k)]; });   // long low folds: where they run, how high and how wide
  const up = (x, z) => { let h = 0.0025 * Math.sin(x * 3.3 + seed) * Math.sin(z * 4.1 + seed * 2); for (const [c, s, p, A, w] of F) { const d = (x * c + z * s - p) / w; h += A * Math.exp(-d * d); } const e = Math.max(0, 1 - min(X - Math.abs(x), Z - Math.abs(z)) / 0.07), t = Math.max(0, x * sx + z * sz - (X + Z - 0.3)) / 0.3; return Math.max(-0.006, h - 0.007 * e * e) + 0.07 * t * t; };
  const sew = (name, cx, cz, turn, flat, step = 0) => { const g = OB.geo(name, { step, tone: WHITE_ }), P = g.attributes.position, N = g.attributes.normal, c = Math.cos(turn), s = Math.sin(turn); for (let i = 0; i < P.count; i++) { const px = P.getX(i), pz = P.getZ(i), x = cx + px * c + pz * s, z = cz - px * s + pz * c, h = up(x, z), e = 0.004, nx = N.getX(i), nz = N.getZ(i); P.setXYZ(i, x, y + h + P.getY(i), z); if (flat) { const gx = (up(x + e, z) - h) / e, gz = (up(x, z + e) - h) / e, l = Math.hypot(gx, 1, gz); N.setXYZ(i, -gx / l, 1 / l, -gz / l); } else N.setXYZ(i, nx * c + nz * s, N.getY(i), nz * c - nx * s); } b.add(M.enseres3, g); };
  const PI = Math.PI; if (kind === 'lana') { for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) sew('tapC', (i - 2) * L, (j - 1) * L, 0, true); for (let i = 0; i < 5; i++) for (const q of [-1, 1]) sew('tapB', (i - 2) * L, q * (Z - H / 2), q > 0 ? 0 : PI, true); for (let j = 0; j < 3; j++) for (const q of [-1, 1]) sew('tapB', q * (X - H / 2), (j - 1) * L, q * PI / 2, true); for (const p of [-1, 1]) for (const q of [-1, 1]) sew('tapE', p * (X - H / 2), q * (Z - H / 2), 0, true); }
  else for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) sew('tapJ', (i - 1.5) * 0.475, (j - 1.5) * L, 0, true);
  const n = Math.round(W / H); for (let i = 0; i < n; i++) for (const q of [-1, 1]) sew('orillo', (i + 0.5) * W / n - X, q * (Z + 0.001), 0, false); if (!plain()) for (let j = 0; j < 8; j++) for (const q of [-1, 1]) sew('fleco', q * X, (j - 3.5) * H, q > 0 ? 0 : PI, false, Q.level === 'med' ? 1 : 0); return true;
}
const WHITE_ = [1, 1, 1];

/** The still meshes of a group that share a material, in one: a thing nailed together from a dozen pieces is one draw for each material, not a dozen. What has a name, children of its own or is hidden is left alone. */
export function funde(G) {
  const by = new Map(); G.traverse(o => { if (o.isMesh && !o.name && !o.children.length && o.visible && !o.isInstancedMesh && !o.isSkinnedMesh && !o.userData.dynamic && !Array.isArray(o.material)) { const k = o.parent.uuid + o.material.uuid + o.castShadow; (by.get(k) ?? by.set(k, []).get(k)).push(o); } });
  for (const L of by.values()) { if (L.length < 2) continue; const g = mergeGeometries(L.map(o => { o.updateMatrix(); const q = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); for (const k in q.attributes) if (!['position', 'normal', 'uv'].includes(k)) q.deleteAttribute(k); return q.applyMatrix4(o.matrix); })); if (!g) continue; const m = new THREE.Mesh(g, L[0].material), P = L[0].parent; m.castShadow = L[0].castShadow; m.receiveShadow = L[0].receiveShadow; for (const o of L) o.removeFromParent(); P.add(m); }
  return G;
}

/** A cloth folded in a pile, w by h by d, its foot at y 0: the round fold looks to +Z, the layers show at the sides. top: nothing lies on it, so it has its creases and hollows. uv 0..1 over the top. */
export function doblada(w, h, d, seed = 1, top = true) {
  const g = new Malla(512), low = half(), A = low ? 3 : top ? 7 : 5, S = low ? 3 : top ? 9 : 6, r = k => dice(seed * 2.3, k * 1.9, 0.4) - 0.5, f = seed * 1.7, uv = (x, z, o = 0) => [min(0.985, Math.max(0.015, x / w + 0.5)), min(0.985, Math.max(0.015, 0.5 - (z + o) / d))];
  // one sheet that goes round the fold: from the hem at the back over the top, round the front and back under; bowed, a little askew, thinner at the free edge
  const sag = (u, v) => (top ? 0.0035 : 0.0015) * (1 - u * u) + (top ? 0.0028 * Math.sin(u * 3.1 + f) * Math.cos(v * 2.3 + f * 2) : 0), wid = v => w / 2 + 0.0035 * Math.sin(v * 2.7 + f) + 0.004 * r(1), dep = (u, q) => d / 2 + 0.0045 * Math.sin(u * 2.2 + f * q) + 0.003 * r(q);
  const M_ = low ? 2 : top ? 5 : 2, V = []; for (let k = 0; k < M_; k++) V.push([-1 + 1.86 * k / M_, 1, 0]); for (let k = 0; k <= A; k++) { const a = Math.PI * k / A; V.push([0.86, Math.cos(a), Math.sin(a)]); } V.push([-1, -1, 0]);
  const X = []; for (let k = 0; k <= S; k++) X.push(-1 + 2 * k / S); const R = h / 2 - 0.0015, i0 = g.nv, m = X.length, at = (u, [v, c, s]) => { const z1 = dep(u, 2), z = s > 0 || v > 0.8 ? z1 - R + s * R : (v < 0 ? v * dep(u, 3) : v * z1), e = 1 - (Math.abs(v) > 0.9 ? 0.0035 : 0); return [u * wid(v), h / 2 + c * (R * e + (c > 0 ? sag(u, v) : 0)), z]; };
  const P = V.map(q => X.map(u => at(u, q))), n3 = (j, i) => { const a = P[Math.max(0, j - 1)][i], b = P[min(P.length - 1, j + 1)][i], c = P[j][Math.max(0, i - 1)], e = P[j][min(m - 1, i + 1)], p = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], q = [e[0] - c[0], e[1] - c[1], e[2] - c[2]], n = [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]], l = Math.hypot(...n) || 1; return n.map(x => x / l); };
  g.room(P.length * m, (P.length - 1) * (m - 1) * 6); P.forEach((row, j) => row.forEach((p, i) => { const n = n3(j, i); g.v(...p, ...n, ...uv(p[0], p[2], V[j][1] < 0 ? -0.02 : 0)); })); g.grid(i0, P.length, m, true);
  // the sides and the back: the edges of the layers inside, each a soft round lip
  const n = low ? 2 : top ? 4 : 3, hl = (h - 0.002) / n, B = low || !top ? 2 : 3; for (const [ax, sg] of [[0, 1], [0, -1], [1, -1]]) { const L = low ? 1 : top ? 3 : 2; for (let k = 0; k < n; k++) { const i1 = g.nv, o = 0.0025 * r(k * 3 + ax + sg + 9) - 0.0012 - (ax ? 0.001 : 0); g.room((B + 1) * (L + 1), B * L * 6); for (let b = 0; b <= B; b++) { const t = -Math.PI / 2 + Math.PI * b / B, c = Math.cos(t), s = Math.sin(t); for (let q = 0; q <= L; q++) { const v = -1 + 2 * q / L, y = 0.001 + (k + 0.5 + s / 2) * hl + 0.0012 * Math.sin(v * 3 + k + f), e = o + (c - 1) * hl * 0.6 + 0.0008 * Math.sin(v * 5 + k * 2); if (ax) { const x = v * wid(-1) * 0.985, z = -(dep(v, 3) + e); g.v(x, y, z, 0, s, -c, ...uv(x, z, 0.012 * k)); } else { const z = v < 0 ? v * dep(sg, 3) : v * (dep(sg, 2) - R * 0.9), x = sg * (wid(v) + e); g.v(x, y, z, sg * c, s, 0, ...uv(x, z, 0.012 * k)); } } } g.grid(i1, B + 1, L + 1, ax ? true : sg > 0); } }
  return g.geometry();
}

/** A bolt of cloth, radius r, from y 0 to l: wound, with the free edge along it and the turns seen at both ends. */
export function rollo(r, l, seed = 1) {
  const g = new Malla(1024), n = half() ? 14 : 28, m = half() ? 2 : 4, q = half() ? 1 : 3, TAU = Math.PI * 2, f = seed * 1.9, e = 0.0032, rad = (i, t) => r * (1 + 0.012 * Math.sin(2 * i / n * TAU + f) + 0.01 * Math.sin(t * 5 + f)) - e * (1 - i / n), a = i => i / n * TAU + f; let i0 = g.nv; g.room((n + 1) * (m + 1) + 2 * (m + 1), n * m * 6 + m * 6);
  for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const t = j / m, R = rad(i, t); g.v(Math.sin(a(i)) * R, t * l, Math.cos(a(i)) * R, Math.sin(a(i)), 0, Math.cos(a(i)), 0.01 + 0.98 * i / n, 0.02 + 0.96 * t); } g.grid(i0, m + 1, n + 1);
  i0 = g.nv; for (let j = 0; j <= m; j++) for (const i of [n, 0]) { const t = j / m, R = rad(i, t); g.v(Math.sin(a(i)) * R, t * l, Math.cos(a(i)) * R, Math.cos(f), 0, -Math.sin(f), i ? 0.98 : 0.97, 0.02 + 0.96 * t); } g.grid(i0, m + 1, 2);
  for (const s of [0, 1]) { const K = 2 * q, i1 = g.nv, y = s * l, S = s ? 1 : -1; g.room((n + 1) * (K + 1), n * K * 6); for (let k = 0; k <= K; k++) { const c = 1 - k / K * 0.56, out = k % 2 ? -0.0045 : 0; for (let i = 0; i <= n; i++) { const w = c - (k ? 0.56 / q * (1 - i / n) * 0.5 : 0), R = rad(i, s) * w, tl = k % 2 ? 0.35 : -0.35; g.v(Math.sin(a(i)) * R, y + S * out, Math.cos(a(i)) * R, Math.sin(a(i)) * tl, S, Math.cos(a(i)) * tl, 0.01 + 0.98 * i / n, 0.03 + 0.012 * k); } } g.grid(i1, K + 1, n + 1, !s); }
  return g.geometry();
}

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
/* dark: on phones and on med a crate or an orange further than this throws no shadow of its own (a draw for each) */
export function aligera(part, near = 0) {
  const t = plainOf.get(part), q = t?.make(); if (!q) return part; const other = new Map(), D = (near || 9) * (Q.detail >= 5 ? 2 : 1), dark = Q.level === 'low' ? 10 : Q.level === 'med' ? 18 : 0; q.traverse(o => { if (o.isMesh && !o.userData.dynamic) other.set(o.material, o); });
  const hook = (m, a, b) => { m.doble = { D, a, b, dark };   /* the same, for js/lote.js */ m.onBeforeRender = (R, S, C) => { const e = m.matrixWorld.elements, c = C.matrixWorld.elements, k = (C.fov ?? 55) / 55, d = Math.hypot(e[12] - c[12], e[13] - c[13], e[14] - c[14]) * k, on = d < D; m.geometry.setDrawRange(on ? 0 : a, on ? a : b); if (dark) m.castShadow = d < dark; }; m.onBeforeShadow = () => { m.geometry.setDrawRange(a, b); }; };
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

/** A plain box of a district as it is seen from near: its edges worn as that material wears, the grain of wood along the board, no two boards cut from the same place. null: leave it as it is (glass, water, what is too thin, a phone's walls). */
const BORDE = new Set(['piedra', 'piedraHumeda', 'marmol', 'ladrillo', 'cal', 'albero', 'almagra', 'yeso', 'madera', 'maderaClara', 'hierro', 'bronce', 'oro', 'plata', 'barro', 'teja', 'losa']);
export function gastada(name, [w, h, d], pos) {
  if (!fine() || !BORDE.has(name)) return null; const thin = Math.min(w, h, d), long = Math.max(w, h, d), wood = name === 'madera' || name === 'maderaClara'; if (thin < 0.012 || (half() && (long > 7 || h > 2.6))) return null;
  const g = cuboid(w, h, d, Math.min(wear(name) * (long > 0.5 ? 1.3 : 1), thin * 0.28)), U = g.attributes.uv, N = g.attributes.normal, P = g.attributes.position, a = dice(pos[0], pos[1], pos[2]) * 3, c = dice(pos[2], pos[0], pos[1]) * 3;
  for (let i = 0; i < U.count; i++) if (wood) U.setXY(i, U.getX(i) + a, U.getY(i) + c); else if (Math.abs(N.getX(i)) > 0.5) U.setXY(i, P.getZ(i), P.getY(i)); else if (Math.abs(N.getY(i)) > 0.5) U.setXY(i, P.getX(i), P.getZ(i)); else U.setXY(i, P.getX(i), P.getY(i));
  return g;
}

/** Smooth noise -1..1 in space. */
function ruido(x, y, z, k) { const i = Math.floor(x), j = Math.floor(y), l = Math.floor(z), f = t => t * t * (3 - 2 * t), u = f(x - i), v = f(y - j), w = f(z - l), q = (a, b, c) => dice(i + a + k * 7, j + b - k * 3, l + c + k), m = (a, b, t) => a + (b - a) * t;
  return m(m(m(q(0, 0, 0), q(1, 0, 0), u), m(q(0, 1, 0), q(1, 1, 0), u), v), m(m(q(0, 0, 1), q(1, 0, 1), u), m(q(0, 1, 1), q(1, 1, 1), u), v), w) * 2 - 1; }
/** A squared stone that fell from a wall, w x h x d round its middle: its edges worn, a corner or two broken off along rough planes, its faces not quite flat. cuts: how many breaks. */
export function sillarRoto(w, h, d, seed = 1, { cuts = 2, grano = 1 } = {}) {
  const H = [w / 2, h / 2, d / 2], r = Math.min(0.03, Math.min(w, h, d) * 0.12), n = plain() ? 1 : half() ? 2 : Q.detail >= 5 ? 9 : 6, D = k => dice(seed, k * 1.7, 0.9), P = [], U = [], I = [], C = [];
  for (let k = 0; k < cuts; k++) { const s = [D(k + 1) < 0.5 ? -1 : 1, D(k + 11) < (k ? 0.5 : 0.15) ? -1 : 1, D(k + 21) < 0.5 ? -1 : 1], v = s.map((q, i) => q * (0.35 + D(k * 3 + i + 31)) / H[i]), l = Math.hypot(...v), N = v.map(q => q / l), far = N.reduce((a, q, i) => a + Math.abs(q) * H[i], 0); C.push([N, far * (k ? 0.74 + 0.16 * D(k + 41) : 0.58 + 0.2 * D(k + 41))]); }
  const g1 = L => { const o = [-L, -L + r]; for (let i = 1; i < n; i++) o.push((-1 + 2 * i / n) * (L - r)); o.push(L - r, L); return plain() ? [-L, L] : o; }, a0 = D(61) * 3, b0 = D(62) * 3;
  for (let a = 0; a < 3; a++) for (const s of [-1, 1]) { const p = (a + 1) % 3, q = (a + 2) % 3, A = g1(H[p]), B = g1(H[q]), i0 = P.length / 3; for (const y of B) for (const x of A) { const t = [0, 0, 0]; t[a] = s * H[a]; t[p] = x; t[q] = y; const inn = t.map((c, i) => Math.max(-H[i] + r, Math.min(H[i] - r, c))), e = t.map((c, i) => c - inn[i]), l = Math.hypot(...e) || 1; let o = inn.map((c, i) => c + e[i] / l * r); const uv = a === 0 ? [o[2], o[1]] : a === 1 ? [o[0], o[2]] : [o[0], o[1]];
      if (!plain()) { const k = ruido(o[0] * 5 + seed, o[1] * 5, o[2] * 5, 1) * 0.011 * grano; o = o.map((c, i) => c + e[i] / l * k); }
      for (const [N, c] of C) { const m = N[0] * o[0] + N[1] * o[1] + N[2] * o[2] - c; if (m > 0) { const k = plain() ? 0 : (ruido(o[0] * 7, o[1] * 7 + seed, o[2] * 7, 2) * 0.55 + ruido(o[0] * 19, o[1] * 19, o[2] * 19 + seed, 3) * 0.3) * 0.045 * Math.min(1, m * 22) * grano; o = o.map((x, i) => x - N[i] * (m - k)); } } P.push(...o); U.push(uv[0] + a0, uv[1] + b0); }
    for (let j = 0; j < B.length - 1; j++) for (let i = 0; i < A.length - 1; i++) { const c = i0 + j * A.length + i, m = A.length; if (s > 0) I.push(c, c + 1, c + m + 1, c, c + m + 1, c + m); else I.push(c, c + m + 1, c + 1, c, c + m, c + m + 1); } }
  let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(U), 2)); g.setIndex(I); g = toCreasedNormals(g, 0.62); return mergeVertices(g, 1e-4);
}
/** A blanket over a bed: w across (X), l along (Z), hanging down by `cae` at both sides and at the foot (+Z); y 0 is the top of the mattress. One uv square to every `paso` metres, so that a woven pattern keeps its size. */
export function colcha(w, l, cae, seed = 1, paso = 0.5) {
  const g = new Malla(4096), low = plain() || half(), k = low ? 2 : 6, f = seed * 1.3, along = l + cae, across = w + cae * 2, nu = Math.max(1, Math.round(across / paso)), nv = Math.max(1, Math.round(along / paso)), R = 0.05;
  const bend = (t, L) => { const m = Math.abs(t) - L; if (m <= -R) return [t, 0]; const s = Math.sign(t), q = R * Math.PI / 2, a = Math.min(1, (m + R) / q) * Math.PI / 2; return m + R <= q ? [s * (L - R + Math.sin(a) * R), -(1 - Math.cos(a)) * R] : [s * L, -R - (m + R - q)]; };
  const at = (a, b) => { const x0 = (a - 0.5) * across, z0 = b * along - l / 2, [x, yx] = bend(x0, w / 2), [z, yz] = z0 > 0 ? bend(z0, l / 2) : [z0, 0], hang = Math.min(1, -(yx + yz) / 0.15), y = Math.max(yx, -cae) + Math.max(yz, -cae), fold = 0.016 * Math.sin((yx < yz ? z0 : x0) * 17 + f) * hang + 0.008 * Math.sin((yx < yz ? z0 : x0) * 31 + f * 2) * hang, top = (1 - hang) * (0.012 * Math.sin(x0 * 5 + f) * Math.sin(z0 * 3.4 + f * 1.7) + 0.005 * Math.sin(x0 * 13 + z0 * 9 + f));
    return [x + (yx < -R ? Math.sign(x0) * (0.012 + fold) : 0), Math.max(y, -cae) + top + 0.01 + (hang > 0.9 ? 0.012 * Math.sin(x0 * 9 + z0 * 7 + f) : 0), z + (yz < -R ? 0.012 + fold : 0)]; };
  const e = 0.002; for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const i0 = g.nv; g.room((k + 1) * (k + 1), k * k * 6); for (let b = 0; b <= k; b++) for (let a = 0; a <= k; a++) { const u = (i + a / k) / nu, v = (j + b / k) / nv, p = at(u, v), q = at(u + e, v), r = at(u, v + e), A = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], B = [r[0] - p[0], r[1] - p[1], r[2] - p[2]]; g.v(...p, B[1] * A[2] - B[2] * A[1], B[2] * A[0] - B[0] * A[2], B[0] * A[1] - B[1] * A[0], a / k, b / k); } g.grid(i0, k + 1, k + 1, true); }
  return g.geometry();
}
