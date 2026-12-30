// The heads of tools/rostros: one common mesh for everybody (ICT-FaceKit, MIT). A person's file brings only its form and its pictures; places on the picture, triangles, bones and expressions
// are the same for all and come once, in assets/people/cara.bin (phones, low level) or hi/cara.bin (computers). See handoff/personajes/CABEZAS.md.
// Expressions: what each one moves lies in a single picture for the whole cast (uGestos), and the vertex shader adds the few that are at work: a face at rest costs nothing, and no head carries its own copy.
// The lids are kept off the ball in the shader too, so they slide over the cornea as it turns, however far they are closed.
import * as THREE from 'three'; import { MeshoptDecoder } from '../vendor/three-addons/libs/meshopt_decoder.module.js';
/** How wide the pupils stand open: 1 in the sun, 1.35 by lamplight. */
export const PUPILA = { value: 1.35 };
const NG = 14, TW = 2048, { min, max, abs, hypot, exp } = Math, SETS = new Map();

/** What all heads share. small: the set for phones. */
export function shared(base, small) { return SETS.get(small) ?? SETS.set(small, load(new URL(small ? 'cara.bin' : 'hi/cara.bin', base).href, small).catch(e => { SETS.delete(small); throw e; })).get(small); }
async function load(url) {
  const r = await fetch(url); if (!r.ok) throw new Error(url + ' ' + r.status); const b = await r.arrayBuffer(); await MeshoptDecoder.ready; const v = new DataView(b), jl = v.getUint32(4, true), H = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 8, jl))), at = 8 + jl;
  const get = (k, T) => { const [o, l, n, s, mode] = H.blobs[k], out = new Uint8Array(n * s); MeshoptDecoder.decodeGltfBuffer(out, n, s, new Uint8Array(b, at + o, l), mode, 'NONE'); return new T(out.buffer); };
  const S = { n: H.n, names: H.names, lods: H.lods, con: H.con, eye: H.eye, dict: Object.fromEntries(H.names.map((k, i) => [k, i])), uv: new THREE.BufferAttribute(get('uv', Uint16Array), 2, true), ras: get('ras', Uint8Array), index: new THREE.BufferAttribute(get('i', H.blobs.i[3] === 2 ? Uint16Array : Uint32Array), 1), bones: {} };
  for (const s of 'fm') S.bones[s] = { j: new THREE.BufferAttribute(get('j' + s, Uint8Array), 4), w: new THREE.BufferAttribute(get('w' + s, Uint8Array), 4, true) };
  { const d = get('d', Int16Array); asoman(d, S, H.step); S.moves = picture(d, get('dn', Int8Array), H.step / 1000); } S.moves.count = H.n; if (H.lash) { const n = H.lash.n; S.lash = { n, index: new THREE.BufferAttribute(get('pi', Uint16Array), 1), uv: new THREE.BufferAttribute(Float32Array.from(get('puv', Uint16Array), x => x / 65535 * 3), 2), moves: picture(get('pd', Int16Array), null, H.lash.step / 1000) }; S.lash.moves.count = n; }
  return S;
}
/** An open mouth shows the edge of the upper teeth. In the common mesh they hang so high behind the lip that only the two at the corners were seen, like fangs: they come down as the mouth opens (mm at full weight), where nobody can tell. */
const ASOMA = { jaw: 4.6, aa: 2.6, ee: 1.6, oh: 1 };
function asoman(d, S, step) { const n = S.n, J = S.dict.jaw * n, up = []; for (let i = 0; i < n; i++) if (S.uv.getX(i) > 0.725 && S.uv.getY(i) > 0.467 && abs(d[(J + i) * 4 + 1] * step) < 0.5) up.push(i); for (const k in ASOMA) if (k in S.dict) for (const i of up) d[(S.dict[k] * n + i) * 4 + 1] -= Math.round(ASOMA[k] / step); }
// two points of the picture for each vertex of each expression: how far it goes (metres), how its normal turns
function picture(d, n, step) { const N = d.length / 4, h = Math.ceil(N * 2 / TW), a = new Uint16Array(TW * h * 4), F = THREE.DataUtils.toHalfFloat; for (let i = 0; i < N; i++) for (let c = 0; c < 3; c++) { a[i * 8 + c] = d[i * 4 + c] ? F(d[i * 4 + c] * step) : 0; if (n && n[i * 4 + c]) a[i * 8 + 4 + c] = F(n[i * 4 + c] / 127); }
  const t = new THREE.DataTexture(a, TW, h, THREE.RGBAFormat, THREE.HalfFloatType); t.needsUpdate = true; t.name = 'gestos'; t.onUpdate = () => { t.image.data = null; t.onUpdate = null; }; t.image.data = a; return t; }

/** Meshes just loaded from h_<name>.glb: those of the new heads get what is shared, and hair, beard and the rest of the same file are moved from the old skull to the new one. */
export async function arrive(L, base) {
  const heads = L.filter(x => x.userData.rostro); if (!heads.length) return L; const I = heads[0].userData, small = !L.some(x => x.name === 'pestana'), S = await shared(base, small);
  for (const x of heads) { const g = x.geometry, lash = x.name === 'pestana', Q = lash ? S.lash : S, sk = S.bones[I.sex], own = a => new THREE.BufferAttribute(a.array, a.itemSize, a.normalized); g.setIndex(own(Q.index)).setAttribute('uv', own(Q.uv));      // the numbers are shared, the buffers of the card are not: a head that leaves must not take them away from the others
    if (lash) { const n = Q.n, j = new Uint8Array(n * 4), w = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { j[i * 4] = 13; w[i * 4] = 255; } g.setAttribute('skinIndex', new THREE.BufferAttribute(j, 4)).setAttribute('skinWeight', new THREE.BufferAttribute(w, 4, true)); g.userData.lods = [[0, Q.index.count, 0], [0, 0, 0.0053]]; }
    else { const r = S.ras.slice(), c = g.attributes._curva; for (let i = 0; i < S.n; i++) r[i * 4 + 1] = c.getX(i) * 255; g.deleteAttribute('_curva'); g.setAttribute('_rasgo', new THREE.BufferAttribute(r, 4, true)).setAttribute('skinIndex', own(sk.j)).setAttribute('skinWeight', own(sk.w)); g.userData.lods = S.con; }
    if (!lash && !I.escote) tuck(g, I); g.userData.rostro = I; x.morphTargetDictionary = S.dict; x.material.userData.gestos = Q.moves; x.material.userData.info = I; g.computeBoundingBox(); g.computeBoundingSphere(); }
  const mata = L.find(x => x.userData.puesto && x.name === 'hair'); if (mata) for (const x of heads) if (x.name !== 'pestana') raices(x.geometry, mata.geometry, I);
  for (const x of L) if (x.userData.puesto) x.geometry.userData.lods = x.userData.lods; else if (!heads.includes(x)) { if (x.morphTargetInfluences) sinPestanas(x.geometry, I); move(x.geometry, I); x.geometry.userData.mudado = true; }
  return L;
}

/** How near the hair is, for each point of brow and temples (1 touching it, 0 at 25 mm): the shader lets short hairs grow there, so a head of hair begins in the skin and not at a torn edge. It travels where the wet of lids and lips has no use. */
function raices(g, h, I) {
  const p = g.attributes.position, uv = g.attributes.uv, a = g.attributes._rasgo, q = h.attributes.position, ix = h.index, n = Math.min(ix.count, h.userData.lods?.[0]?.[1] ?? ix.count), y0 = (I.ojos[0][1] + I.ojos[1][1]) / 2 - 0.02, z0 = I.ojos[0][2] - 0.1, P = [];
  const keep = (x, y, z) => { if (y > y0 - 0.02 && z > z0 - 0.02) P.push(x, y, z); }; for (let i = 0; i < q.count; i++) keep(q.getX(i), q.getY(i), q.getZ(i)); for (let i = 0; i < n; i += 3) { const v = [0, 1, 2].map(k => ix.getX(i + k)), m = f => (f.call(q, v[0]) + f.call(q, v[1]) + f.call(q, v[2])) / 3; keep(m(q.getX), m(q.getY), m(q.getZ)); }
  for (let i = 0; i < p.count; i++) { const u = uv.getX(i), v = uv.getY(i), x = p.getX(i), y = p.getY(i), z = p.getZ(i); if (u > 0.725 || v > 0.3 || y < y0 || z < z0 || (v > 0.17 && u > 0.19 && u < 0.535)) continue; let d = 6.25e-4; for (let k = 0; k < P.length; k += 3) d = min(d, (P[k] - x) ** 2 + (P[k + 1] - y) ** 2 + (P[k + 2] - z) ** 2); a.setW(i, 1 - Math.sqrt(d) / 0.025); }
}

/** The old hair of some brings the lashes of the old head: loose pieces close round the eye. They go, the new head has its own. */
function sinPestanas(g, I) {
  const ix = g.index, p = g.attributes.position, n = p.count, f = Int32Array.from({ length: n }, (_, i) => i), r = i => { while (f[i] !== i) i = f[i] = f[f[i]]; return i; }, at = new Map(), far = new Float32Array(n);
  for (let i = 0; i < n; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = (Math.round(x * 2e4) * 1e5 + Math.round(y * 2e4)) * 1e5 + Math.round(z * 2e4); if (at.has(k)) f[i] = r(at.get(k)); else at.set(k, i); far[i] = z < I.ojos[0][2] ? 1 : min(...I.ojos.map(o => hypot(x - o[0], y - o[1], z - o[2]))); }
  for (let i = 0; i < ix.count; i += 3) { const a = r(ix.getX(i)); f[r(ix.getX(i + 1))] = a; f[r(ix.getX(i + 2))] = a; } const top = new Float32Array(n); for (let i = 0; i < n; i++) { const k = r(i); top[k] = max(top[k], far[i]); }
  for (let i = 0; i < ix.count; i += 3) if (top[r(ix.getX(i))] < 0.028 * I.s) { ix.setX(i + 1, ix.getX(i)); ix.setX(i + 2, ix.getX(i)); }
}

// The clothes of before were cut round other necks: under their collars this one draws in by some 2 mm and goes straight down as a tube, no shoulders, so that whoever looks into the collar sees neck. (With the bodies of tools/cuerpos/base it must not: there both edges are one.)
function tuck(g, I) {
  const p = g.attributes.position, n = g.attributes.normal, s = I.s, y0 = (I.ojos[0][1] + I.ojos[1][1]) / 2, ze = (I.ojos[0][2] + I.ojos[1][2]) / 2, x0 = (I.ojos[0][0] + I.ojos[1][0]) / 2;
  for (let i = 0; i < p.count; i++) { const h = (y0 - p.getY(i)) / s; if (h < 0.128) continue; const z0 = ze - (0.080 + 0.6 * (min(h, 0.152) - 0.116)) * s, k = min(1, max(0, h - 0.134) / 0.02) * 0.0025; let x = p.getX(i) - n.getX(i) * k - x0, z = p.getZ(i) - n.getZ(i) * k - z0;
    const r = hypot(x, z), R = (0.0535 - 0.22 * max(0, h - 0.130)) * s, e = r - R; if (e > 0) { const f = (R + 0.004 * (1 - exp(-e / 0.004)) * max(0, 1 - max(0, h - 0.130) / 0.02)) / r; x *= f; z *= f; const l = hypot(x, z) || 1; n.setXYZ(i, x / l, 0, z / l); } p.setXYZ(i, x + x0, p.getY(i) - n.getY(i) * k * 0.4, z + z0); } }

/** From the old skull to the new: every point goes as the skin nearest to it went. For whatever was made on a head of before (hair, beards, hats). */
export function move(g, I, m) {
  const C = I.cambio, p = g.attributes.position, n = p.count, P = new Float32Array(n * 3), v = new THREE.Vector3(); for (let i = 0; i < n; i++) { v.fromBufferAttribute(p, i); if (m) v.applyMatrix4(m); let a = 0, b = 0, c = 0, s = 0; for (const q of C) { const d = (v.x - q[0]) ** 2 + (v.y - q[1]) ** 2 + (v.z - q[2]) ** 2, w = 1 / (d * d + 1.6e-7) ; a += q[3] * w; b += q[4] * w; c += q[5] * w; s += w; } v.x += a / s; v.y += b / s; v.z += c / s; v.toArray(P, i * 3); }
  g.setAttribute('position', new THREE.BufferAttribute(P, 3)); return g;
}

// Skin from the edge of a wide neckline in under the neck: b_f6 is bare to the shoulders and was cut round a longer neck. BORDE: where our necks end, every 20 degrees from the front to the back: mm over ESC[0], mm out from its axis at z = ESC[1] (hueco.py)
const ESCOTES = /^b_f6$/, ESC = [1.4273, -0.0482], BORDE = [[-57, 75], [-49, 72], [-40, 82], [-25, 98], [7, 89], [20, 87], [20, 96]];
/** The missing skin of that body, to be worn as one more part of it, or null. x: its mesh as loaded. */
export function escote(x, part) {
  if (!ESCOTES.test(part) || x.name !== 'body') return null; const g = x.geometry, p = g.attributes.position, ix = g.index, [o, n] = g.userData.lods?.[0] ?? [0, ix.count], ids = new Map(), id = i => { const k = [p.getX(i), p.getY(i), p.getZ(i)].map(v => Math.round(v * 1e4)).join(); if (!ids.has(k)) ids.set(k, ids.size); return ids.get(k); }, E = new Map();
  for (let t = o; t < o + n; t += 3) { const v = [0, 1, 2].map(k => ix.getX(t + k)), w = v.map(id); if (w[0] === w[1] || w[1] === w[2] || w[0] === w[2]) continue; for (let k = 0; k < 3; k++) { const a = w[k], b = w[(k + 1) % 3], q = min(a, b) + '_' + max(a, b); if (E.has(q)) E.set(q, null); else E.set(q, [v[k], v[(k + 1) % 3], a, b]); } }
  const at = i => [Math.atan2(p.getX(i), p.getZ(i) - ESC[1]), hypot(p.getX(i), p.getZ(i) - ESC[1]), p.getY(i) - ESC[0]], to = a => { const u = abs(a) * 9 / Math.PI, k = min(BORDE.length - 2, Math.floor(u)), f = u - k; return [0, 1].map(c => (BORDE[k][c] * (1 - f) + BORDE[k + 1][c] * f) / 1000); }, next = new Map(), open = [], f = Int32Array.from({ length: ids.size }, (_, i) => i), root = i => { while (f[i] !== i) i = f[i] = f[f[i]]; return i; }, turn = new Map();
  for (const e of E.values()) if (e) f[root(e[2])] = root(e[3]); for (const e of E.values()) if (e) { const d = at(e[1])[0] - at(e[0])[0], k = root(e[2]); turn.set(k, (turn.get(k) ?? 0) + Math.atan2(Math.sin(d), Math.cos(d))); }      // the edge that goes round the neck, not those of the straps
  for (const e of E.values()) if (e && abs(turn.get(root(e[2]))) > 5 && e.slice(0, 2).every(i => { const [a, r] = at(i); return abs(a) < 2.1 && r > to(a)[1] - 0.012; })) open.push(e); if (!open.length) return null;
  const from = [...new Set(open.flatMap(e => e.slice(0, 2)))], m = from.length, A = {}, strap = i => { const a = abs(at(i)[0]); return a > 1.36 && a < 1.72; }, like = from.map(i => strap(i) ? from.filter(j => !strap(j)).sort((x, y) => abs(at(x)[0] - at(i)[0]) - abs(at(y)[0] - at(i)[0]))[0] ?? i : i);      // where the strap lies on the edge, the colour of the skin beside it
  for (const k in g.attributes) { const a = g.attributes[k], c = a.itemSize, T = a.isInterleavedBufferAttribute ? a.data.array.constructor : a.array.constructor, out = new THREE.BufferAttribute(new T(m * 3 * c), c, a.normalized); from.forEach((i, j) => { for (let q = 0; q < c; q++) { const v = a.getComponent(/^(position|skin)/.test(k) ? i : like[j], q); out.setComponent(j, q, v); out.setComponent(j + m, q, v); out.setComponent(j + 2 * m, q, v); } }); A[k] = out; }
  from.forEach((i, j) => { next.set(i, j); const [a] = at(i), [y, r] = to(a), put = (k, d, h) => A.position.setXYZ(k, Math.sin(a) * d, ESC[0] + h, ESC[1] + Math.cos(a) * d); put(j + m, r + 0.001, y - 0.0015); put(j + 2 * m, r - 0.012, y + (abs(a) < 1 ? 0.008 : 0.002)); });      // up to the end of the neck, and on under it
  for (let k = 0; k < m * 3; k++) { const i = like[k % m]; A.uv.setXY(k, A.uv.getX(k) + (A.position.getX(k) - p.getX(i)) * 0.1, A.uv.getY(k) + (A.position.getZ(k) - p.getZ(i)) * 0.1); }      // a patch of one single colour has no way up for its bumps
  const G = new THREE.BufferGeometry(), I = []; for (const [i, j] of open) { const a = next.get(i), b = next.get(j); for (const o of [0, m]) I.push(b + o, a + o, a + o + m, b + o, a + o + m, b + o + m); } for (const k in A) G.setAttribute(k, A[k]); G.setIndex(I); G.name = 'escote'; G.computeBoundingBox(); G.computeBoundingSphere(); return G;
}

const SUITS = new Map();
/** A beard, a moustache, a head of hair of js/pelos.js on this new face (hats stay where they are: PELOS.fit takes the skull in under them). */
// whose stubble is painted on the new skin: of the old piece only the moustache stays, the short locks (six points each) would come through in patches
const RASURA = /^(aguador|sereno)\.pelo$/, sinRastrojo = g => { const ix = g.index, n = g.attributes.position.count, f = Int32Array.from({ length: n }, (_, i) => i), r = i => { while (f[i] !== i) i = f[i] = f[f[i]]; return i; }, c = new Uint16Array(n), out = []; for (let i = 0; i < ix.count; i += 3) { const a = r(ix.getX(i)); f[r(ix.getX(i + 1))] = a; f[r(ix.getX(i + 2))] = a; } for (let i = 0; i < n; i++) c[r(i)]++; for (let i = 0; i < ix.count; i += 3) if (c[r(ix.getX(i))] > 6) out.push(ix.getX(i), ix.getX(i + 1), ix.getX(i + 2)); return new THREE.BufferAttribute(new ix.array.constructor(out), 1); };
/** Somebody else's moustache in this person's colour: the locks keep what sets one apart from another. */
const tinte = (g, [r, v, b]) => { const c = g.attributes.color, d = c.clone(), n = c.count, m = [0, 0, 0]; for (let i = 0; i < n; i++) { m[0] += c.getX(i); m[1] += c.getY(i); m[2] += c.getZ(i); } const k = [r, v, b].map((x, i) => x * n / Math.max(m[i], 1e-6)); for (let i = 0; i < n; i++) d.setXYZ(i, Math.min(1, c.getX(i) * k[0]), Math.min(1, c.getY(i) * k[1]), Math.min(1, c.getZ(i) * k[2])); g.setAttribute('color', d); };
/** The same moustache after the scissors. alto, ancho: how much of its height and width is left; puntas: how far up the tips go (mm); mosca: whether the tuft under the lip stays; color: for whom their own file does not say it. H: the head under it: it lies on that skin, a narrower one no longer has the shape of the lip it was made on. */
const poda = (g, I, H, { alto = 1, ancho = 1, puntas = 0, mosca = true, color }) => {
  const p = g.attributes.position, n = p.count, ix = g.index, f = Int32Array.from({ length: n }, (_, i) => i), r = i => { while (f[i] !== i) i = f[i] = f[f[i]]; return i; }; for (let i = 0; i < ix.count; i += 3) { const a = r(ix.getX(i)); f[r(ix.getX(i + 1))] = a; f[r(ix.getX(i + 2))] = a; }
  const top = new Float32Array(n).fill(-9), low = new Float32Array(n).fill(9); for (let i = 0; i < n; i++) { const a = r(i), y = p.getY(i); top[a] = Math.max(top[a], y); low[a] = min(low[a], y); } const under = i => { const a = r(i); return top[a] < I.boca[1] - 0.002 * I.s; };
  const X = (I.ojos[0][0] + I.ojos[1][0]) / 2, B = 12, sum = new Float32Array(B), num = new Float32Array(B), bin = x => min(B - 1, abs(x - X) / 0.004), P = new Float32Array(n * 3); let wide = 0; for (let i = 0; i < n; i++) if (!under(i)) { const b = bin(p.getX(i)) | 0; sum[b] += p.getY(i); num[b]++; wide = Math.max(wide, abs(p.getX(i) - X)); }
  const mid = x => { const b = bin(x), k = b | 0, q = min(B - 1, k + 1), m = i => num[i] ? sum[i] / num[i] : null, a = m(k), c = m(q) ?? a; return a === null ? null : a + (c - a) * (b - k); };
  const h = H.attributes.position, uv = H.attributes.uv, S = []; for (let i = 0; i < h.count; i++) if (uv.getX(i) < 0.725 && abs(h.getX(i) - I.boca[0]) < 0.05 && abs(h.getY(i) - I.boca[1]) < 0.04 && h.getZ(i) > I.boca[2] - 0.05) S.push([h.getX(i), h.getY(i), h.getZ(i)]);
  const skin = (x, y) => { let a = 0, s = 0; for (const q of S) { const d = (q[0] - x) ** 2 + (q[1] - y) ** 2, w = 1 / (d * d + 1e-13); a += q[2] * w; s += w; } return s ? a / s : -9; };
  for (let i = 0; i < n; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); if (!under(i)) { const c = mid(x) ?? y, u = abs(x - X) / wide, w = X + (x - X) * ancho, v = c + (y - c) * alto + puntas / 1000 * u * u * u, was = skin(x, y), now = skin(w, v); z = Math.max(z + now - was, now + 0.0009); x = w; y = v; } P[i * 3] = x; P[i * 3 + 1] = y; P[i * 3 + 2] = z; } g.setAttribute('position', new THREE.BufferAttribute(P, 3));
  if (!mosca) { const out = []; for (let i = 0; i < ix.count; i += 3) if (!under(ix.getX(i))) out.push(ix.getX(i), ix.getX(i + 1), ix.getX(i + 2)); g.index = new THREE.BufferAttribute(new ix.array.constructor(out), 1); } if (color && g.attributes.color) tinte(g, color); };
export function suit(p, I, corte, H) { if (!I || !p.hair || p.rostro) return p; const k = p.name + I.boca + (corte ? JSON.stringify(corte) : ''); let q = SUITS.get(k); if (!q) { const g = new THREE.BufferGeometry(), o = p.geo; g.index = o.index; for (const n in o.attributes) if (n !== 'sombra') g.attributes[n] = o.attributes[n]; g.morphAttributes = o.morphAttributes; g.morphTargetsRelative = o.morphTargetsRelative; g.userData = o.userData; g.name = o.name; for (const c of o.groups) g.addGroup(c.start, c.count, c.materialIndex); if (RASURA.test(p.name)) g.index = sinRastrojo(g); move(g, I); if (I.vello && g.attributes.color) tinte(g, I.vello); if (corte) poda(g, I, H, corte); SUITS.set(k, q = { ...p, geo: g }); } return q; }

// ------------------------------------------------------------------ what the vertex shader does more
const DECL = lash => `
#define NG ${NG}
uniform highp sampler2D uGestos; uniform vec2 uG[ NG ]; uniform int uGn, uGv; uniform vec4 uOjo[ 2 ]; uniform vec3 uMira[ 2 ]; uniform float uEsc;
vec3 gP = vec3( 0.0 ), gN = vec3( 0.0 );
void gesto() { for ( int i = 0; i < NG; i ++ ) { if ( i >= uGn ) break; int k = ( int( uG[ i ].x ) * uGv + gl_VertexID ) * 2; ivec2 t = ivec2( k & ${TW - 1}, k >> 11 ); gP += uG[ i ].y * texelFetch( uGestos, t, 0 ).xyz;${lash ? '' : ' gN += uG[ i ].y * texelFetch( uGestos, t + ivec2( 1, 0 ), 0 ).xyz;'} } }
void parpado( inout vec3 p, float m ) { int e = p.x > 0.0 ? 0 : 1; vec3 d = p - uOjo[ e ].xyz; float l = length( d ), k = uOjo[ e ].w; if ( l > 0.022 * k || d.z < 0.003 ) return; float a = degrees( acos( clamp( dot( d, uMira[ e ] ) / l, -1.0, 1.0 ) ) ), R = k * ( 0.01498 + 0.00172 * ( 1.0 - smoothstep( 2.0, 31.0, a ) ) ) + m; if ( l < R ) p = uOjo[ e ].xyz + d * ( R / l ); }
`;
/** Adds expressions and lids to a material that is already dressed (surface of js/piel.js). */
function moving(m, lash) {
  const was = m.onBeforeCompile, u = m.userData.uni = { uGestos: { value: m.userData.gestos }, uG: { value: Array.from({ length: NG }, () => new THREE.Vector2()) }, uGn: { value: 0 }, uGv: { value: m.userData.gestos.count }, uOjo: { value: m.userData.info.ojos.map((o, i) => new THREE.Vector4(...o, m.userData.info.bola[i])) }, uMira: { value: [new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, 0, 1)] }, uEsc: { value: m.userData.info.s }, uGlow: { value: 0 }, uCerrado: { value: new THREE.Vector2() }, uPupila: PUPILA, uPest: { value: new THREE.Vector3(...(m.userData.pest ?? [1, 0, 1])) } }, key = m.customProgramCacheKey();
  m.onBeforeCompile = (s, r) => { was?.call(m, s, r); Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>' + DECL(lash)).replace('#include <beginnormal_vertex>', 'gesto();\n#include <beginnormal_vertex>\n' + (lash ? '' : 'objectNormal = normalize( objectNormal + gN );')).replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed += gP * uEsc;\n' + (lash ? 'parpado( transformed, uv.x > 2.0 ? 0.00006 : uv.x > 1.0 ? 0.00012 : 0.0002 );' : 'if ( uv.x < 0.72 || uv.y > 0.465 || uv.y < 0.28 ) parpado( transformed, 0.0002 );')); };
  m.customProgramCacheKey = () => key + (lash ? 'pestana' : 'rostro'); return m;
}
const twin = m => { const all = m.userData; m.userData = {}; const c = m.clone(); m.userData = all; c.defines = { ...m.defines }; c.onBeforeCompile = m.userData.base; c.customProgramCacheKey = m.userData.baseKey; c.userData = { ...m.userData }; return moving(c, m.name === 'pestana'); };

/** Dresses the material of a new head. surface: that of js/piel.js, which knows the kinds 'rostro' and 'pestana'. */
export function finish(m, name, surface, dense) {
  const lash = name === 'pestana'; m.name = name; m.metalness = 0; m.envMapIntensity = 1; for (const k of ['map', 'normalMap']) if (m[k]) m[k].anisotropy = 8; if (lash) { m.transparent = true; m.depthWrite = false; m.polygonOffset = true; m.polygonOffsetFactor = m.polygonOffsetUnits = -2; m.side = THREE.DoubleSide; m.forceSinglePass = true; } else { m.normalScale.set(1, -1); if (dense) m.defines.DENSE = ''; }
  if (lash) { surface(m, 'pestana'); const was = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { was.call(m, s, r);    // shut lids: no wet line and no shade, there is no ball to see
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vAb; uniform vec2 uCerrado;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vAb = 1.0 - smoothstep( 0.55, 0.9, position.x > 0.0 ? uCerrado.x : uCerrado.y );');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vAb;').replace('if ( diffuseColor.a < 0.004 ) discard;', 'if ( clase > 0.5 ) { diffuseColor.a *= vAb; raiz *= vAb; } if ( diffuseColor.a < 0.004 ) discard;'); }; } else { const more = () => {}; more.code = SKIN; more.decl = 'uniform float uGlow, uPupila; varying vec4 vRa; varying float vCer; float velloK = 0.0;\n'; surface(m, 'rostro', more); const was = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { was.call(m, s, r); s.fragmentShader = s.fragmentShader.replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n { float k = ( 1.0 - 0.85 * velloK ) * mix( smoothstep( 0.12, 0.55, texelRoughness.r ), 1.0, eyeK ) * ( 1.0 - 0.95 * vCer * max( eyeK, vRa.a ) ); material.specularColor *= k; material.specularF90 *= k; }').replace('vec3 totalSpecular =', 'if ( eyeK > 0.5 ) { float lejos = smoothstep( 0.002, 0.007, fwidth( vMapUv.x ) ); reflectedLight.indirectSpecular *= 1.0 - 0.7 * lejos; reflectedLight.directSpecular *= 1.0 - 0.7 * lejos; }      // an iris a few pixels wide would drown in its own shine\n vec3 totalSpecular =');
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 _rasgo; varying vec4 vRa; varying float vCer; uniform vec2 uCerrado;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vRa = _rasgo; vCer = position.y < uOjo[ 0 ].y - 0.025 ? 0.0 : smoothstep( 0.82, 0.97, position.x > 0.0 ? uCerrado.x : uCerrado.y );'); }; } m.userData.base = m.onBeforeCompile; m.userData.baseKey = m.customProgramCacheKey; return m;
}

/** A mesh of somebody on stage: its own small set of numbers for the shader, filled just before it is drawn. bones: how the eyes stand. */
const _g = new THREE.Vector3(), _q = new THREE.Quaternion(), Z = new THREE.Vector3(0, 0, 1);
export function wear(m, bones, rig) {
  if (!m.geometry.userData.rostro) return m; const I = m.geometry.userData.rostro, mat = m.material = twin(m.material), u = mat.userData.uni, D = m.morphTargetDictionary, F = m.morphTargetInfluences, id = rig.id, was = m.onBeforeRender, lash = m.name === 'pestana'; if (lash) { m.castShadow = false; m.renderOrder = 2; }
  const eyes = ['LEye', 'REye'].map(k => { const i = id[k], p = rig.parent[i]; return { b: bones[i], rest: new THREE.Quaternion().fromArray(rig.q[i]).invert(), up: rig.wq[p], down: rig.wq[p].clone().invert() }; });
  m.onBeforeRender = (r, sc, cam, g, mt, gr) => { was.call(m, r, sc, cam, g, mt, gr); let gx = 0, gy = 0; eyes.forEach((e, i) => { _q.copy(e.up).multiply(e.b.quaternion).multiply(e.rest).multiply(e.down); _g.copy(Z).applyQuaternion(_q); u.uMira.value[i].copy(_g); gx += _g.x / 2; gy += _g.y / 2; });
    let n = 0; u.uCerrado.value.set(0, 0); const put = (i, w) => { if (i !== undefined && w > 0.004 && n < NG) u.uG.value[n++].set(i, w); }, down = min(1, max(0, -gy) / 0.42), up = min(1, max(0, gy) / 0.42); put(D.lookDown, down); put(D.lookUp, up); put(D.lookL, min(1, max(0, gx) / 0.5)); put(D.lookR, min(1, max(0, -gx) / 0.5));
    for (let i = 0; i < F.length; i++) { let w = F[i]; if (!w) continue; if (i === D.blinkL || i === D.blinkR) w = max(0, (w - 0.08) / 0.92) * I.cierre[i === D.blinkL ? 0 : 1] * (1 - 0.55 * down); if (i === D.blinkL) u.uCerrado.value.x = w; if (i === D.blinkR) u.uCerrado.value.y = w; put(i, w); } u.uGn.value = n; };
  return m;
}

// ------------------------------------------------------------------ what js/piel.js must know of these heads: where is skin, eye, gum, tooth on the common picture
const SKIN = `vec2 fu = vMapUv; float right = step( 0.725, fu.x ), gumK = right * step( 0.467, fu.y ); eyeK = right * step( 0.28, fu.y ) * step( fu.y, 0.465 ); skinK = ( 1.0 - eyeK ) * ( 1.0 - gumK );
      float lip = vRa.b, ojal = step( 0.19, fu.y ) * step( 0.2, fu.x ) * step( fu.x, 0.525 ), wet = vRa.a * skinK * ojal, raiz = vRa.a * skinK * ( 1.0 - ojal ); aoV = min( aoV, mix( texelRoughness.r, pow( texelRoughness.r, 1.9 ), skinK ) ); float vello = smoothstep( 0.60, 0.72, texelRoughness.g ) * skinK;
      if ( raiz > 0.4 ) { raiz = smoothstep( 9.0, 3.0, 25.0 * ( 1.0 - raiz ) + 9.0 * ( texture2D( uDet, vec2( fu.x * 34.0, fu.y * 3.0 ) ).g - 0.5 ) ); vec3 pc = textureLod( map, vec2( 0.3465, 0.012 ), 4.0 ).rgb * diffuse; float pl = max( dot( pc, vec3( 0.3, 0.6, 0.1 ) ), 0.004 ); pc = mix( pc, 0.45 * pc * pc / pl, smoothstep( 0.20, 0.05, pl ) ); diffuseColor.rgb = mix( diffuseColor.rgb, pc, 0.85 * raiz ); vello = max( vello, 0.85 * raiz ); aoV *= 1.0 - 0.25 * raiz; } velloK = vello; poroK = mix( 1.0, texelRoughness.b, skinK ) * ( 1.0 - 0.8 * vello );
      #ifdef RICO
      if ( skinK > 0.5 ) curvK = clamp( 35.0 * vRa.g, 0.7, 6.0 );
      #endif
      if ( skinK > 0.5 ) { thinK = vRa.r; oilK = saturate( ( 0.50 - roughnessFactor ) * 4.0 ) * ( 1.0 - lip ); smoothN = normalize( mix( smoothN, normal, 0.35 ) );
        normal = bumpN( normal, detH( fu * 42.0, vec4( 0.0, 1.0, 0.0, 0.0 ) ) * 0.00009 * ( 1.0 - lip ), faceDirection ); roughnessFactor = mix( max( roughnessFactor, 0.34 ), 0.10, wet ); }
      if ( gumK > 0.5 ) { aoV = 0.17 + 0.68 * texelRoughness.r; bentN = smoothN; roughnessFactor = mix( 0.75, 0.24, smoothstep( 0.15, 0.6, texelRoughness.r ) ); poroK = 0.5; }      // baked with the mouth shut: js/sombra.js knows nothing of it
      if ( eyeK > 0.5 ) { aoV *= 0.6; vec2 c = vec2( 0.8125, 0.3725 ), e = ( fu - c ) / 0.0875; float r = length( e ); vec3 V = normalize( vViewPosition ), N = smoothN, sx = dFdx( - vViewPosition ), sy = dFdy( - vViewPosition ); vec2 du = vec2( dFdx( fu.x ), dFdy( fu.x ) ), dv = vec2( dFdx( fu.y ), dFdy( fu.y ) );
        if ( r < 0.56 ) { vec3 R = refract( - V, N, 0.745 ); float t = 0.0021 * smoothstep( 0.56, 0.38, r ) / max( - dot( R, N ), 0.4 ); vec3 T = R * t; float a = dot( sx, sx ), b = dot( sx, sy ), d = dot( sy, sy ), det = a * d - b * b; vec2 q = vec2( dot( T, sx ), dot( T, sy ) ); // the iris lies some two millimetres under the glass: seen from the side it moves
          if ( det > 0.0 ) { vec2 k = vec2( d * q.x - b * q.y, a * q.y - b * q.x ) / det, o = vec2( dot( k, du ), dot( k, dv ) ) / 0.0875; o *= min( 1.0, 0.20 / max( length( o ), 1e-4 ) ); e += o; } float t1 = length( e ) * 2.0, p1 = 0.34 * uPupila, t2 = t1 < p1 ? t1 / uPupila : t1 < 1.0 ? 0.34 + ( t1 - p1 ) * 0.66 / ( 1.0 - p1 ) : t1; e *= t2 / max( t1, 1e-3 ); { diffuseColor.rgb = textureGrad( map, c + e * 0.0875, vec2( du.x, dv.x ), vec2( du.y, dv.y ) ).rgb * diffuse; } }
        float ri = length( e ); irisK = smoothstep( 0.50, 0.44, ri ); irisN = normalize( N - upT( N, r ) * ri * 1.4 ); roughnessFactor = 0.055; normal = N; totalEmissiveRadiance += uGlow * vec3( 1.0, 0.42, 0.08 ) * 3.0 * smoothstep( 0.62, 0.12, ri );
        diffuseColor.rgb *= 1.0 - 0.97 * vCer; roughnessFactor = mix( roughnessFactor, 0.95, vCer ); aoV *= 1.0 - 0.9 * vCer; }      // what is left to see between shut lids is a dark line, not a white one
      skinK *= 1.0 - velloK; castaK = velloK; roughnessFactor = mix( roughnessFactor, 0.9, velloK );      // painted hair is no skin: it neither glows nor shines`;
