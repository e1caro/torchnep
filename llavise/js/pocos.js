// People on the lowest setting (phones): few triangles, and few of them in the picture. Nothing here runs on the other settings. ?pocos=0 turns it off.
// Each shape gets, once, a ladder of simpler lists of triangles over the same corners, so bones, pictures and faces go on as they are. A step of the ladder says how far the shape may stray (metres), both as it stands
// and with every joint bent, or an elbow would be left without the rings it bends at. meshoptimizer (vendor/meshoptimizer) does it, in a worker.
// All that takes seconds on a phone, so the ladders of the whole cast are made beforehand (assets/pocos.bin, by tools/pocos.mjs) and known by a number made from the shape. The worker is only for a shape that has changed since.
// A person gets so many triangles, by how far away they are; all that they wear goes down the ladder together until the sum fits. Hidden skin was taken out before (covered(), js/people.js).
import * as THREE from 'three';
import { Q } from './core.js';
import { MeshoptDecoder } from '../vendor/three-addons/libs/meshopt_decoder.module.js';

const OFF = /[?&]pocos=0/.test(globalThis.location?.search ?? '');
export const pocos = () => Q.level === 'low' && !OFF;
/** How far each step may stray, in metres. */
const STEPS = [0.0006, 0.001, 0.0016, 0.0024, 0.0035, 0.005, 0.007, 0.0095, 0.013, 0.018, 0.025, 0.034, 0.047, 0.065, 0.09, 0.13];
/** Triangles for one person: she whom one plays and whoever speaks in a shot; at arm's length (BY metres: seldom more than two); nearer than NEAR; farther; beyond FAR. */
export const SUMS = { ella: 8000, junto: 5000, cerca: 3000, lejos: 1200, fondo: 400 };
const BY = 3.5, NEAR = 8, FAR = 20, MOST = { ella: 0.007, junto: 0.013, cerca: 0.018, lejos: 0.034, fondo: 0.034 };   // and however much they wear, no farther down than this
/** A face is looked at more than a hem, and a buckle less; far away they are all alike. A short cape (fino, js/ropa.js) lies so close on the sleeves that they would cross. */
const CARE = { head: { ella: 6, junto: 5, cerca: 5.3, lejos: 3, fondo: 1.6 }, hair: 0.8, beard: 1.2, props: 0.8 }, care = (m, g) => { const c = CARE[m.name] ?? m.userData.fino ?? 1; return c[g] ?? c; };
/** How far this piece may stray, on this person as they stand now. */
export const trazo = (h, m) => (h.mas?.has(m) ? STEPS[STEPS.indexOf(h.trazo) - 1] : h.trazo) / care(m, h.grado);

// ------------------------------------------------------------------ the worker
/** P places, B the same with the joints bent, N normals, U places in the picture, Z which of its fabrics (null if it has only one); I triangles. skin: a head, a body or a cap, which has no big loose parts. Gives the lists, null where a step wins little. */
function ladder(S, { P, B, N, U, Z, I, steps, locks, skin }) {
  const to = new Map(), back = []; const J = new Uint32Array(I.length); for (let i = 0; i < I.length; i++) { let k = to.get(I[i]); if (k === undefined) { to.set(I[i], k = back.length); back.push(I[i]); } J[i] = k; }
  const n = back.length, X = new Float32Array(n * 3), A = new Float32Array(n * 9); for (let i = 0; i < n; i++) { const v = back[i]; for (let c = 0; c < 3; c++) { X[i * 3 + c] = P[v * 3 + c]; A[i * 9 + c] = B[v * 3 + c]; A[i * 9 + 3 + c] = N[v * 3 + c]; } A[i * 9 + 6] = U ? U[v * 2] : 0; A[i * 9 + 7] = U ? U[v * 2 + 1] : 0; A[i * 9 + 8] = Z ? Z[v] : 0; }
  const k = 1 / S.getScale(X, 3), W = [k, k, k, 0.006 * k, 0.006 * k, 0.006 * k, 0.5 * k, 0.5 * k, 0.05 * k];
  // what is long and thin (a pole, a sword, a pipe, a leg in its stocking) would be gone as soon as a step is as wide as it is: such a piece never strays more than a part of its own thickness
  const same = S.generatePositionRemap(X, 3), up = Int32Array.from(same), top = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }; for (let t = 0; t < J.length; t += 3) for (const e of [1, 2]) { const a = top(J[t]), b = top(J[t + e]); if (a !== b) up[b] = a; }
  // where two fabrics meet, their edge stays an edge: a hem of another colour became teeth
  let edge = null; if (Z) { const z = new Map(); for (let i = 0; i < n; i++) { const c = z.get(same[i]), v = Z[back[i]]; if (c === undefined) z.set(same[i], v); else if (c !== v) z.set(same[i], -1); } edge = Uint8Array.from({ length: n }, (_, i) => z.get(same[i]) === -1 ? 2 : 0); if (!edge.some(Boolean)) edge = null; }
  const M = new Map(); for (let i = 0; i < n; i++) { const r = top(i), x = X[i * 3], y = X[i * 3 + 1], z = X[i * 3 + 2]; let e = M.get(r); if (!e) M.set(r, e = new Float64Array(10)); e[0]++; e[1] += x; e[2] += y; e[3] += z; e[4] += x * x; e[5] += y * y; e[6] += z * z; e[7] += x * y; e[8] += x * z; e[9] += y * z; }
  // and what is small and loose (a button, a lens, a medal, a key, an earring) either keeps an outline that reads, coarser from CLOSE on, or is left out whole when a step is as big as it is: never a sliver of it
  const thin = new Map(), small = new Map(), CLOSE = 0.0131; for (const [r, e] of M) { const m = e[0], x = e[1] / m, y = e[2] / m, z = e[3] / m, a = e[4] / m - x * x, b = e[5] / m - y * y, c = e[6] / m - z * z, d = e[7] / m - x * y, f = e[8] / m - x * z, g = e[9] / m - y * z, h = (a + b + c) / 3, p = Math.sqrt(((a - h) ** 2 + (b - h) ** 2 + (c - h) ** 2 + 2 * (d * d + f * f + g * g)) / 6); if (p < 1e-9) continue; const q = Math.acos(Math.max(-1, Math.min(1, ((a - h) * ((b - h) * (c - h) - g * g) - d * (d * (c - h) - g * f) + f * (d * g - (b - h) * f)) / (2 * p * p * p)))) / 3, l1 = Math.sqrt(Math.max(0, h + 2 * p * Math.cos(q))), l2 = Math.sqrt(Math.max(0, 3 * h - (h + 2 * p * Math.cos(q)) - (h + 2 * p * Math.cos(q + 2.0943951))));
    if (l1 > 0.07 && l2 < 0.055 && l1 > 3.5 * l2) thin.set(r, Math.max(0.0015, l2 * 0.55)); else if (l1 < 0.07) small.set(r, { l1, l2, rod: l1 > 2.2 * l2, x, y, z, near: 9, edge: 0, area: 0, n: 0 }); }
  const side = (a, b) => Math.hypot(X[a * 3] - X[b * 3], X[a * 3 + 1] - X[b * 3 + 1], X[a * 3 + 2] - X[b * 3 + 2]), big = (a, b, c) => { const u = side(a, b), v = side(b, c), w = side(c, a), h = (u + v + w) / 2; return Math.sqrt(Math.max(0, h * (h - u) * (h - v) * (h - w))); };
  if (locks) small.clear(); if (small.size) { for (let i = 0; i < n; i++) { const o = small.get(top(i)); if (o) o.near = Math.min(o.near, Math.hypot(X[i * 3] - o.x, X[i * 3 + 1] - o.y, X[i * 3 + 2] - o.z)); } for (let t = 0; t < J.length; t += 3) { const o = small.get(top(J[t])); if (!o) continue; o.n++; o.area += big(J[t], J[t + 1], J[t + 2]); o.edge = Math.max(o.edge, side(J[t], J[t + 1]), side(J[t + 1], J[t + 2]), side(J[t + 2], J[t])); } }
  for (const [r, o] of small) if (o.l1 > (o.rod ? 0.055 : 0.04) && (o.n > 200 || skin)) small.delete(r);   // a head, a cap, a cuff
  for (const o of small.values()) { const l = Math.max(0.001, Math.round(o.l1 * 1000) / 1000), w = Math.max(0.001, Math.round(Math.min(o.l1, o.l2) * 1000) / 1000), ring = !o.rod && o.near > 0.85 * o.l1 && o.edge < 1.77 * o.l1; o.cap = o.rod ? 0.0025 : ring ? 0.0015 : Math.max(0.0015, 0.4 * w); o.far = o.rod || ring ? o.cap : 0.42 * w; if (o.l1 > 0.04) { o.cap = Math.min(o.cap, 0.005); o.far = Math.min(o.far, 0.008); } o.gone = o.rod || ring ? (l > 0.023 ? 0.0249 : Math.min(0.0179, 4 * l)) : 4.8 * l; o.ring = ring; o.lo = [9, 9, 9]; o.hi = [-9, -9, -9]; }
  // what touches and is of a like size is one thing (the face of a medal and its rim, a key's bow and its shaft): it stays or goes together
  if (small.size) { for (let i = 0; i < n; i++) { const o = small.get(top(i)); if (o) for (let k = 0; k < 3; k++) { const v = X[i * 3 + k]; if (v < o.lo[k]) o.lo[k] = v; if (v > o.hi[k]) o.hi[k] = v; } }
    const GAP = 0.003, L = [...small.values()].filter(o => o.n).sort((a, b) => a.lo[1] - b.lo[1]), first = o => { while (o.of) o = o.of; return o; }, pairs = []; for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length && L[j].lo[1] <= L[i].hi[1] + GAP; j++) { const a = L[i], b = L[j]; if (a.l1 > 6 * b.l1 || b.l1 > 6 * a.l1 || a.lo[0] > b.hi[0] + GAP || b.lo[0] > a.hi[0] + GAP || a.lo[2] > b.hi[2] + GAP || b.lo[2] > a.hi[2] + GAP) continue; pairs.push([a, b, Math.min(a.l1, b.l1)]); }
    for (const [a, b] of pairs.sort((p, q) => q[2] - p[2])) { const p = first(a), q = first(b); if (p === q || (p.m ?? 1) + (q.m ?? 1) > 6) continue; q.of = p; p.m = (p.m ?? 1) + (q.m ?? 1); p.gone = Math.max(p.gone, q.gone); p.l1 = Math.max(p.l1, q.l1); }
    for (const o of small.values()) { const f = first(o); o.gone = f.gone; o.key = `${o.cap} ${o.far} ${f.gone} ${Math.round(f.l1 * 1000)}`; } const like = new Map(); for (const o of small.values()) if (o.n) like.set(o.key, (like.get(o.key) ?? 0) + 1); for (const o of small.values()) o.like = like.get(o.key); }
  // locks of hair are strips that no step can join: from the middle of the ladder on the smallest are left out, by how much of the head they cover
  const rank = new Map(); if (locks) { const area = new Map(); let all = 0; for (let t = 0; t < J.length; t += 3) { const a = J[t] * 3, b = J[t + 1] * 3, c = J[t + 2] * 3, ux = X[b] - X[a], uy = X[b + 1] - X[a + 1], uz = X[b + 2] - X[a + 2], vx = X[c] - X[a], vy = X[c + 1] - X[a + 1], vz = X[c + 2] - X[a + 2], w = Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx), r = top(J[t]); area.set(r, (area.get(r) ?? 0) + w); all += w; } let sum = 0; for (const [r, w] of [...area].sort((a, b) => b[1] - a[1])) { rank.set(r, sum / all); sum += w; } }
  const parts = new Map(); for (let t = 0; t < J.length; t += 3) { const r = top(J[t]), w = thin.get(r) ?? small.get(r)?.key ?? 0; let l = parts.get(w); if (!l) parts.set(w, l = []); l.push(J[t], J[t + 1], J[t + 2]); }
  const P2 = [...parts].map(([w, l]) => ({ w, last: Uint32Array.from(l), still: false, few: typeof w === 'string' ? small.get(top(l[0])) : null, kept: [] })), out = []; let kept = J.length;
  const less = (l, q, free = q > 0.006) => S.simplifyWithAttributes(l, X, 3, A, 9, W, edge, 0, q, ['ErrorAbsolute', ...(locks ? [] : ['Prune']), ...(free ? ['Permissive'] : [])])[0], split = l => { const m = new Map(); for (let t = 0; t < l.length; t += 3) { const r = top(l[t]); let k = m.get(r); if (!k) m.set(r, k = []); k.push(l[t], l[t + 1], l[t + 2]); } return m; };
  /** Small loose parts, all of one size: whichever stops looking like itself stays as it was a step before. */
  const loose = (p, e) => { const { cap, far, gone } = p.few; if (e >= gone) { p.last = p.kept = []; p.still = true; return; } const q = Math.min(e, e < CLOSE ? cap : far), free = e > 0.0045, at = free ? q : -q; if (p.at === at || !p.last.length) return; p.at = at; const was = split(p.last), now = split(less(p.last, q, free)), out = []; for (const [r, l] of was) { const k = now.get(r) ?? [], o = small.get(r); let a = 0; for (let t = 0; t < k.length; t += 3) a += big(k[t], k[t + 1], k[t + 2]); if (k.length >= 3 * Math.min(4, o.n) && a > (o.rod ? 0.4 : 0.68) * o.area) for (const v of k) out.push(v); else for (const v of l) p.kept.push(v); } p.last = Uint32Array.from(out); };
  for (const e of steps) { let sum = 0; for (const p of P2) { if (p.still) { sum += p.last.length; continue; } if (p.few) { loose(p, e); sum += p.last.length + p.kept.length; continue; } const q = p.w && e > p.w ? p.w : e; p.still = q !== e; p.last = less(p.last, q); if (locks && e > 0.01) { const most = Math.max(0.4, 0.95 - 0.2 * Math.log2(e / 0.01)); p.last = p.last.filter((v, i, L) => rank.get(top(L[i - i % 3])) < most); } sum += p.last.length; }
    // too many of them (the links of a chain, a fringe): what costs most for its size goes first, and what is there many times over; whole things of a size at once
    const F0 = new Map(); for (const p of P2) if (p.few && p.last.length + p.kept.length) { const k = p.w.split(' ').slice(2).join(' '); let g = F0.get(k); if (!g) F0.set(k, g = { P: [], n: 0, l1: +k.split(' ')[1], many: 0 }); g.P.push(p); g.many += p.few.like; g.n += p.last.length + p.kept.length; } const F = [...F0.values()].filter(g => g.l1 < 42 || g.P.every(p => p.few.rod || p.few.ring)).sort((a, b) => b.n * b.many / (b.l1 * b.l1 + 1) - a.n * a.many / (a.l1 * a.l1 + 1)), most = 3 * (e < 0.0069 ? 1e6 : e < 0.0094 ? 2800 : e < 0.0129 ? 2000 : e < 0.0179 ? 1200 : e < 0.0249 ? 500 : 250); let all = F.reduce((s, g) => s + g.n, 0); while (all > most && F.length) { const g = F.shift(); all -= g.n; sum -= g.n; for (const p of g.P) { p.last = p.kept = []; p.still = true; } }
    if (sum > kept * 0.72) { out.push(null); continue; } kept = sum; const L = new Uint32Array(sum); let at = 0; for (const p of P2) for (const l of [p.last, p.kept]) for (const v of l) L[at++] = back[v]; out.push(L); }
  return out;
}
let W, id = 0; const WAIT = new Map(), QUEUE = []; export const cuenta = { asked: 0, known: 0, missed: [], made: 0, empty: 0, ms: 0, from: 0, first: 0, last: 0 };
function worker() {
  if (W !== undefined) return W; W = null; const src = new URL('../vendor/meshoptimizer/meshopt_simplifier.js', import.meta.url);
  fetch(src).then(r => r.ok ? r.text() : Promise.reject(new Error(r.status))).then(t => { const w = new Worker(URL.createObjectURL(new Blob([t.replace(/export\s*\{[^}]*\};?/, ''), `\n${ladder}\nonmessage = async e => { await MeshoptSimplifier.ready; const t = performance.now(); let L = []; try { L = ladder(MeshoptSimplifier, e.data); } catch (x) { L = []; } postMessage({ id: e.data.id, L, ms: performance.now() - t }, L.filter(Boolean).map(a => a.buffer)); };`], { type: 'text/javascript' }))); w.onmessage = e => done(e.data); w.onerror = e => { console.warn('pocos: worker', e.message); W = null; WAIT.clear(); QUEUE.length = 0; }; W = w; pump(); }).catch(e => console.warn('pocos:', e?.message)); return W;
}
const plain = (a, n) => { const o = new Float32Array(a.count * n), g = ['getX', 'getY', 'getZ']; if (a.array && !a.isInterleavedBufferAttribute && !a.normalized && a.itemSize === n) { o.set(a.array.subarray(0, o.length)); return o; } for (let c = 0; c < n; c++) for (let i = 0, q = c; i < a.count; i++, q += n) o[q] = a[g[c]](i); return o; };
const there = a => !!(a && (a.isInterleavedBufferAttribute ? a.data.array.length : a.array?.length));
const _q = new THREE.Quaternion(), _v = new THREE.Vector3(), _a = new THREE.Vector3(), _m = new THREE.Matrix4();
/** The corners with every joint bent by half a right angle, hips and knees by more than a right one, each across its own bone; and a skirt (js/vuelo.js) as over the knees of who sits, every other column of it more. */
function bent(m, P) {
  const g = m.geometry, sk = m.skeleton, J = g.attributes.skinIndex, S = g.attributes.skinWeight, n = P.length / 3, B = P.slice(); if (!sk || !J || !S) return B; const R = sk.bones, at = new Map(R.map((b, i) => [b, i])), rest = sk.boneInverses.map(M => _m.copy(M).invert() && new THREE.Vector3().setFromMatrixPosition(_m)), D = [];
  const get = i => { if (D[i]) return D[i]; const up = at.get(R[i].parent), M = new THREE.Matrix4(); D[i] = M; if (R[i].name === 'vuelo') { const k = i - sk.vuelo.from, s = k & 2 ? 1 : 0.45, r = rest[i], h = Math.hypot(r.x, r.z) || 1, x = r.x / h, z = r.z / h; M.makeTranslation(x * 0.4 * s, 0.35 * s, z * 0.4 * s); return k & 1 ? M : M.multiply(new THREE.Matrix4().makeTranslation(r)).multiply(new THREE.Matrix4().makeRotationAxis(_a.set(-z, 0, x), 1.4 * s)).multiply(new THREE.Matrix4().makeTranslation(-r.x, -r.y, -r.z)); } if (up !== undefined && up !== i) M.copy(get(up)); _v.copy(rest[i]).sub(up !== undefined ? rest[up] : rest[i]); if (_v.lengthSq() < 1e-8) return M; _a.set(-_v.z, _v.x * 0.3, _v.x + 0.01).cross(_v); if (_a.lengthSq() < 1e-10) _a.set(1, 0, 0); _q.setFromAxisAngle(_a.normalize(), /Calf/.test(R[i].name) ? 2.1 : /Thigh/.test(R[i].name) ? 1.5 : 0.75); return M.multiply(new THREE.Matrix4().makeTranslation(rest[i])).multiply(new THREE.Matrix4().makeRotationFromQuaternion(_q)).multiply(new THREE.Matrix4().makeTranslation(-rest[i].x, -rest[i].y, -rest[i].z)); };
  const C = ['getX', 'getY', 'getZ', 'getW']; for (let i = 0; i < n; i++) { let x = 0, y = 0, z = 0, s = 0; const a = P[i * 3], b = P[i * 3 + 1], c = P[i * 3 + 2]; for (const f of C) { const w = S[f](i); if (!(w > 0)) continue; const j = J[f](i); if (!R[j]) continue; const e = get(j).elements; s += w; x += w * (e[0] * a + e[4] * b + e[8] * c + e[12]); y += w * (e[1] * a + e[5] * b + e[9] * c + e[13]); z += w * (e[2] * a + e[6] * b + e[10] * c + e[14]); } if (s > 0) { B[i * 3] = x / s; B[i * 3 + 1] = y / s; B[i * 3 + 2] = z / s; } } return B;
}
// ------------------------------------------------------------------ those made beforehand
// The file: how many; for each its number (two) and where it begins; then, for each, how many lists, and of each list the step, how many corners, how many bytes, and the triangles as meshoptimizer packs them.
const MARK = 2, _f = new Float64Array(1), _i = new Int32Array(_f.buffer); let table = null, FILE = null, bring = null;
/** Brings the file. Without it the worker makes them. */
export const traePocos = () => bring ??= (async () => { if (globalThis.__pocos || !globalThis.DecompressionStream) return; const r = await fetch(new URL('../assets/pocos.bin', import.meta.url)); if (!r.ok) throw new Error(r.status); let b = await r.arrayBuffer(); if (new Uint8Array(b, 0, 1)[0] === 0x1f && new Uint8Array(b, 1, 1)[0] === 0x8b) b = await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); await MeshoptDecoder.ready;
  const n = new DataView(b).getUint32(0, true), K = new Uint32Array(b, 4, n * 3); FILE = b; table = new Map(Array.from({ length: n }, (_, i) => [K[i * 3] + '.' + K[i * 3 + 1], K[i * 3 + 2]])); })().catch(e => console.log('pocos: worked out here,', String(e?.message ?? e))).finally(() => { bring = true; });
/** The number of a shape: all its triangles, and where 100 of its corners are, to four millimetres: two garments nearer than that share their lists, and a phone that rounds the last figure another way still finds them. */
export function marca(g, o, n) {
  let a = 0x811c9dc5 ^ MARK, b = 0x1b873593; const add = x => { a = Math.imul(a ^ x, 0x01000193); b = Math.imul((b ^ x) + 0x9e3779b9 | 0, 0x5bd1e995); b ^= b >>> 15; }, I = g.index.array, p = g.attributes.position, q = Math.max(1, Math.floor(n / 100)); add(p.count); add(n); for (let i = o; i < o + n; i++) add(I[i]);
  for (let i = o; i < o + n; i += q) for (const f of ['getX', 'getY', 'getZ']) { _f[0] = Math.round(p[f](I[i]) * 250); add(_i[0]); add(_i[1]); } return (a >>> 0) + '.' + (b >>> 0);
}
function baked(key, k) {
  const o0 = table?.get(key); if (o0 === undefined) return null; const D = new DataView(FILE), L = STEPS.map(() => null); let o = o0; const m = D.getUint8(o++); for (let i = 0; i < m; i++) { const s = D.getUint8(o), c = D.getUint32(o + 1, true), y = D.getUint32(o + 5, true); o += 9; const out = new Uint8Array(c * k); if (c) MeshoptDecoder.decodeIndexBuffer(out, c, k, new Uint8Array(FILE, o, y)); L[s] = k === 2 ? new Uint16Array(out.buffer) : new Uint32Array(out.buffer); o += y; } return L;
}

// one shape may be worn by several, and several shapes may share one list of triangles (js/sombra.js): the list is what is known by
const ASKED = new WeakSet(), READY = new WeakMap(); let news = 0;
function ask(m, h) { const g = m.geometry, ix = g.index; if (!ix || ASKED.has(ix)) return; ASKED.add(ix); if (Array.isArray(m.material) || ix.count < 120) return; ix.pide = true; cuenta.asked++; cuenta.first ||= performance.now(); QUEUE.push({ m, g, ix, h }); }
function pump() {
  if (!QUEUE.length || bring !== true) return void traePocos(); if (table) { let t = performance.now(); for (let i = 0; i < QUEUE.length && performance.now() - t < 1.5; i++) { const { g, ix, key } = QUEUE[i]; if (key || !there(ix) || !there(g.attributes.position)) continue; const [o, n] = whole(g), K = QUEUE[i].key = marca(g, o, n), L = baked(K, ix.array.BYTES_PER_ELEMENT); if (!L) { cuenta.missed.push(`${QUEUE[i].m.name} ${n / 3}`); continue; } QUEUE.splice(i--, 1); cuenta.known++; add(ix, o, n, L); } if (QUEUE.some(q => !q.key && there(q.ix) && there(q.g.attributes.position))) return; }
  if (!QUEUE.length || WAIT.size > 1 || !worker()) return; let b = 0; for (let i = 1; i < QUEUE.length; i++) if ((QUEUE[i].h.lejania ?? 99) < (QUEUE[b].h.lejania ?? 99)) b = i; const { m, g, ix } = QUEUE.splice(b, 1)[0], a = g.attributes;
  if (!there(ix) || !there(a.position) || !there(a.normal)) { ix.pide = false; cuenta.empty++; return pump(); }   // the card has them and the page does not
  const [o, n] = whole(g), P = plain(a.position, 3), job = { id: ++id, P, B: bent(m, P), N: plain(a.normal, 3), U: a.uv && there(a.uv) ? plain(a.uv, 2) : null, Z: a.prenda && there(a.prenda) ? Uint8Array.from({ length: a.prenda.count }, (_, i) => a.prenda.array[i * 4 + 2] >> 4) : null, I: Uint32Array.from(ix.array.subarray(o, o + n)), steps: STEPS, locks: m.name === 'hair', skin: /^(head|body|gorro)$/.test(m.name) }; WAIT.set(job.id, { ix, o, n, name: m.name, key: globalThis.__pocos ? marca(g, o, n) : null }); cuenta.from += n / 3; W.postMessage(job, [job.P.buffer, job.B.buffer, job.N.buffer, job.I.buffer, ...(job.U ? [job.U.buffer] : [])]); pump();
}
const whole = g => g.userData.lods?.[0] ?? [0, g.index.lejos?.[0][0] ?? g.index.count];
function done({ id, L, ms }) { const w = WAIT.get(id); WAIT.delete(id); pump(); if (!w) return; cuenta.made++; cuenta.ms += ms; cuenta.last = performance.now(); globalThis.__pocos?.(w.key, w.name, L); add(w.ix, w.o, w.n, L); }
/** The lists go behind the old one, in an index of their own. */
function add(old, o, n, L) {
  old.pide = false; const more = L.reduce((s, a) => s + (a?.length ?? 0), 0); if (!more) return;
  const A = new old.array.constructor(old.count + more), ix = new THREE.BufferAttribute(A, 1), M = [[o, n, 0]]; A.set(old.array.subarray(0, old.count)); let at = old.count; L.forEach((l, i) => { if (!l) return; A.set(l, at); M.push([at, l.length, STEPS[i]]); at += l.length; }); ix.pocos = M; ASKED.add(ix); READY.set(old, ix); news++;
}
/** Is a shape still waiting for its lists? (js/gentio.js cooks it afterwards) */
export function espera(g) { if (!pocos()) return false; const r = READY.get(g.index); if (r) g.index = r; return !!g.index.pide || !ASKED.has(g.index); }
/** The lists of a shape for js/gentio.js, or null. */
export const listas = g => pocos() ? g.index?.pocos ?? null : null;

// ------------------------------------------------------------------ how many triangles each gets
const HOOKED = new WeakSet();
function look(m, h) {
  if (Array.isArray(m.material) && m.name === 'hair') m.material = m.material[0];   // the soft ends of the locks are a second order over the same triangles, and see-through
  const r = READY.get(m.geometry.index); if (r) m.geometry.index = r; else ask(m, h); if (HOOKED.has(m)) return; HOOKED.add(m); const a = m.onBeforeRender, b = m.onBeforeShadow;
  m.onBeforeRender = function (r, sc, cam, g, mat, gr) { a.call(this, r, sc, cam, g, mat, gr); range(g, trazo(h, m)); }; m.onBeforeShadow = function (r, o, cam, sc, g, mat, gr) { b.call(this, r, o, cam, sc, g, mat, gr); range(g, Math.max(trazo(h, m), 0.018)); };
}
function range(g, e) { const L = g.index?.pocos; if (!L || !pocos()) return; let k = 0; while (k < L.length - 1 && L[k + 1][2] <= e) k++; g.setDrawRange(L[k][0], L[k][1]); }
const count = (g, e) => { const L = g.index?.pocos; if (!L) return g.userData.lods?.at(-1)?.[1] ?? g.index?.count ?? 0; let k = 0; while (k < L.length - 1 && L[k + 1][2] <= e) k++; return L[k][1]; };
/** The step at which all that somebody wears fits in so many triangles. */
function step(h, sum) { const S = h.hung ? h.skins : h.body.children; if (h.noticia === news && h.para === h.grado) return h.trazo; h.noticia = news; h.para = h.grado; let e, left = 0; const most = MOST[h.grado]; for (e of STEPS) { let n = 0; for (const m of S) if (m.isSkinnedMesh && m.visible) n += count(m.geometry, e / care(m, h.grado)); if (n <= sum * 3 || e >= most) { left = sum * 3 - n; break; } }
  // what is left over goes to some of the pieces, a step finer: the face first, then what covers most
  const M = h.mas ??= new Set(), was = STEPS[STEPS.indexOf(e) - 1]; M.clear(); if (was && left > 0) for (const m of S.filter(m => m.isSkinnedMesh && m.visible).sort((a, b) => care(b, h.grado) - care(a, h.grado) || b.geometry.index.count - a.geometry.index.count)) { const c = care(m, h.grado), d = count(m.geometry, was / c) - count(m.geometry, e / c); if (d > 0 && d <= left) { left -= d; M.add(m); } }
  return e; }
let turn = 0, seen = 0; const YO = {};
/** Before the picture: how far away each is and so how fine. T: js/turnos.js, with the camera as it stands. */
export function afina(list, T) {
  const all = ++turn % 20 === 0 || seen !== news; seen = news; const eng = T.eng, pl = eng.player, cp = eng.gfx.camera.matrixWorld.elements, one = (h, p, tall, star) => { const d = Math.hypot(p.x - cp[12], p.y + tall * 0.5 - cp[13], p.z - cp[14]) * 1.07 / T.k, g = h.grado; h.lejania = star ? 0 : d; if (p === pl?.vis) { YO.vis = p; YO.height = tall; YO.char = pl.char; h.aparte = !T.on || d < 10 && T.sees(YO) ? 0 : 1 / 12; }   /* Espe out of the picture or far down it */   // as through the lens of play: a long one brings them near
    h.grado = star ? 'ella' : d < (g === 'junto' ? BY * 1.1 : BY) ? 'junto' : d < (g === 'cerca' || g === 'junto' ? NEAR * 1.1 : NEAR) ? 'cerca' : d < (g === 'fondo' ? FAR : FAR * 1.1) ? 'lejos' : 'fondo'; if (all || !h.pocos) { h.pocos = true; for (const m of h.hung ? h.skins : h.body.children) if (m.isSkinnedMesh) look(m, h); } h.trazo = step(h, SUMS[h.grado]); };
  if (pl?.char?.huesos) one(pl.char.huesos, pl.vis, pl.char.height ?? 1.7, true); for (const a of list) { const h = a.char?.huesos; if (h && !a.hidden && (a.inView || !h.pocos)) one(h, a.vis, a.height, T.shot && (a.talk || a === eng.gfx.subject)); } pump();
}
/** For the baker (tools/pocos.mjs): asks for all that somebody wears, and gives the queue a push. */
export const pide = h => { for (const m of h.hung ? h.skins : h.body.children) if (m.isSkinnedMesh) look(m, h); }, empuja = pump;
