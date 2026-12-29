// The still world of a phone (low). A street has a million triangles, and from any one place in it all but some thirty thousand are behind a wall, round a corner, or smaller than a point of the picture.
// Which ones those are is worked out beforehand (tools/llano.mjs): the ground where the camera can be is parted into spots of 4 m, and for each of them assets/llano/<place>.bin says which bunches of triangles are seen from it,
// of which of four measures: the fine shapes at hand, and further off ever plainer ones that stray no more than a point from them.
// The corners are not in the file: the game makes its pieces as always, and here those that are ever seen go to the card in one stretch. The list of triangles is a small one, written again when the camera comes to another spot,
// in order of material and of the way one looks, so a material is one order of a few stretches.
// If the pieces are not those the file was made from, or there is no file, the world is drawn as on the other levels and a line in the console says so. ?llano=0: without it.
import * as THREE from 'three';
import { MeshoptDecoder } from '../vendor/three-addons/libs/meshopt_decoder.module.js';
import { colours } from './juntos.js';
import { lista } from './lote.js';

const OFF = /[?&]llano=0/.test(location.search), SIDE = 3.4, HALF = 4, WAYS = 12, RINGS = [20, 30, 45], PARTS = 4 * HALF * HALF + WAYS * (RINGS.length + 1), F = new THREE.Frustum(), _m = new THREE.Matrix4(), _v = new THREE.Vector3();
/** Whether a material belongs here: what is seen through goes on as before, for it must be drawn from far to near. */
const ours = m => !m.transparent && m.visible !== false;
/** The squares round the camera, numbered from near to far: what is drawn first hides the rest, and a point that is hidden costs nothing. */
const SQUARE = new Uint8Array(4 * HALF * HALF); Array.from(SQUARE, (_, i) => i).sort((a, b) => far(a) - far(b)).forEach((q, n) => { SQUARE[q] = n; }); function far(i) { return Math.hypot((i / (2 * HALF) | 0) - HALF + 0.5, i % (2 * HALF) - HALF + 0.5); }
/** The pieces of the place. */
function pieces(w) { const L = []; for (const b of w.buckets.values()) if (ours(b.mat)) b.geos.forEach((G, step) => { for (const g of G) L.push({ g, step, mat: b.mat }); }); return L; }
/** What a piece is known by, whatever was made before it: its material, how fine it is, how many corners, and where the first, the middle and the last of them lie, to 2 cm. The same in tools/llano/guarda.py, mark(). */
const named = new Map(), cm = v => Math.floor(v * 50 + 0.5), mark = ({ g, step, mat }) => {
  let h = named.get(mat); if (h === undefined) { h = 2166136261; for (const c of mat.name || mat.type) h = Math.imul(h ^ c.codePointAt(0), 16777619); named.set(mat, h); }
  const n = g.attributes.position.count, a = g.attributes.position.array; for (const x of [step, n, g.index ? g.index.count : 0]) h = Math.imul(h ^ x, 16777619); for (const i of [0, n >> 1, n - 1]) for (let k = 0; k < 3; k++) h = Math.imul(h ^ cm(a[i * 3 + k]), 16777619); return h >>> 0; };
const ring = d => { let r = 0; while (r < RINGS.length && d > RINGS[r] ** 2) r++; return r; };
class Stretches { constructor(n) { this.at = new Int32Array(n); this.count = new Int32Array(n); this.n = this.sum = 0; } put(i, n) { const k = this.n; if (k && this.at[k - 1] + this.count[k - 1] * 4 === i * 4) this.count[k - 1] += n; else { this.at[k] = i * 4; this.count[k] = n; this.n++; } this.sum += n; } clear() { this.n = this.sum = 0; } }

export class Llano {
  /** The file of a place, or null. */
  static async load(place) {
    if (OFF) return null; try {
      const r = await fetch(`assets/llano/${place}.bin`); if (!r.ok) return null; const buf = new Uint8Array(await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()), n = new DataView(buf.buffer).getUint32(0, true), H = JSON.parse(new TextDecoder().decode(buf.subarray(4, 4 + n))); await MeshoptDecoder.ready; let at = 4 + n; const part = {}; for (const k in H.parts) { part[k] = buf.subarray(at, at + H.parts[k]); at += H.parts[k]; } return new Llano(place, H, part);
    } catch (e) { console.warn('llano', place, e); return null; }
  }
  constructor(place, H, part) { this.place = place; this.H = H; this.part = part; this.spot = -1; this.teams = []; this.lost = new Map(); }

  /** Takes the pieces it knows out of the hands of js/world.js, and leaves there those it does not (a shutter that came out with two corners more). False when too many are not the ones the file was made from. */
  take(w) {
    const L = pieces(w), H = this.H, N = H.pieces, at = new Int32Array(N), known = new Map(); named.clear(); L.forEach((x, i) => { const k = mark(x), q = known.get(k); if (q) q.push(i); else known.set(k, [i]); });
    const marks = new Uint32Array(this.part.marks.slice().buffer); let gone = 0; for (let i = 0; i < N; i++) { at[i] = known.get(marks[i])?.shift() ?? -1; if (at[i] < 0) gone++; }
    const fresh = new Set(), rm = this.part.rest; let hid = 0; for (let i = 0; i < rm.length;) { let d = 0, s = 1, c; do { c = rm[i++]; d += (c & 127) * s; s *= 128; } while (c > 127); known.get(hid += d)?.shift(); } for (const q of known.values()) for (const i of q) fresh.add(L[i].g);
    this.odd = [fresh.size, gone]; if (fresh.size + gone) { const bad = fresh.size + gone > H.units / 20; console[bad ? 'warn' : 'info'](`llano: assets/llano/${this.place}.bin was made from other pieces (${gone} are gone and ${fresh.size} are new, of ${H.units}): node tools/llano.mjs`); if (bad) return false; }
    const read = k => { const b = this.part[k]; let i = 0; return () => { let v = 0, s = 1, c; do { c = b[i++]; v += (c & 127) * s; s *= 128; } while (c > 127); return v; }; }, sig = v => v & 1 ? -(v + 1) / 2 : v / 2, K = H.kinds, M = H.measures;
    // the kinds: their corners, their bunches at each measure, their lists of triangles
    const nc = new Uint32Array(K + 1), kinds = read('kinds'); for (let k = 0; k < K; k++) nc[k + 1] = nc[k] + kinds(); const pick = new Uint32Array(nc[K]), pk = read('pick'); for (let k = 0; k < K; k++) { let v = 0; for (let i = nc[k]; i < nc[k + 1]; i++) pick[i] = v += sig(pk()); }
    const first = this.first = new Uint32Array(K * M + 1), start = [], sizes = read('sizes'); let nt = 0; for (let i = 0; i < K * M; i++) { first[i] = start.length; for (let n = sizes(); n > 0; n--) { start.push(nt); nt += sizes() * 3; } } first[K * M] = start.length; start.push(nt); this.start = new Uint32Array(start);
    const index = this.index = new Uint16Array(nt), src = this.part.index; let from = 0, to = 0; const piece = new Uint32Array(180000), all = new Uint32Array(nt); H.lists.forEach(n => { const c = Math.min(180000, nt - to); MeshoptDecoder.decodeIndexBuffer(new Uint8Array(piece.buffer, 0, c * 4), c, 4, src.subarray(from, from + n)); all.set(piece.subarray(0, c), to); from += n; to += c; });
    for (let k = 0; k < K; k++) { for (let i = this.start[first[k * M]], e = this.start[first[(k + 1) * M]]; i < e; i++) index[i] = all[i] - nc[k]; }
    // the pieces: their corners
    const rp = read('pieces'); let v = 0; const kind = this.kind = new Uint16Array(N); for (let i = 0; i < N; i++) kind[i] = rp(); const V = H.corners, P = this.P = new Float32Array(V * 3), Nn = new Int8Array(V * 4), U = new Float32Array(V * 2), C = new Uint8ClampedArray(V * 4).fill(255);   // clamped: some whites are whiter than white
    const own = this.own = new Uint32Array(N + 1), bun = this.bun = new Uint32Array(N + 1), box = this.box = new Float32Array(N * 6), mats = this.mats = new Map(); this.mat = new Uint16Array(N); this.twins = []; v = 0;
    for (let i = 0; i < N; i++) {
      if (at[i] < 0) { v += nc[kind[i] + 1] - nc[kind[i]]; bun[i + 1] = bun[i] + first[(kind[i] + 1) * M] - first[kind[i] * M]; box.fill(1e6, i * 6, i * 6 + 6); this.mat[i] = 0; continue; }   // nothing: all its corners in one place
      const { g, mat } = L[at[i]], k = kind[i], A = g.attributes, p = A.position.array, n = A.normal.array, u = A.uv.array, c = A.color?.array; own[i] = v; let x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9;
      for (let j = nc[k]; j < nc[k + 1]; j++, v++) { const s = pick[j] * 3, x = p[s], y = p[s + 1], z = p[s + 2], t = v * 3, q = v * 4; P[t] = x; P[t + 1] = y; P[t + 2] = z; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z; Nn[q] = Math.round(n[s] * 127); Nn[q + 1] = Math.round(n[s + 1] * 127); Nn[q + 2] = Math.round(n[s + 2] * 127); U[v * 2] = u[pick[j] * 2]; U[v * 2 + 1] = u[pick[j] * 2 + 1]; if (c) { C[q] = c[s] * 255; C[q + 1] = c[s + 1] * 255; C[q + 2] = c[s + 2] * 255; } }
      box.set([x0, y0, z0, x1, y1, z1], i * 6); bun[i + 1] = bun[i] + first[(k + 1) * M] - first[k * M]; let m = mats.get(mat); if (m === undefined) mats.set(mat, m = mats.size); this.mat[i] = m; if (g.twin) this.twins.push({ o: g.twin, i });
    }
    own[N] = v; if (v !== V || bun[N] !== H.bunches) { console.warn('llano: the file does not add up', v, V, bun[N], H.bunches); return false; }
    // the middle of every bunch, to know which way it lies
    const Q = this.mid = new Float32Array(H.bunches * 4), S = this.start; for (let i = 0; i < N; i++) { const o = own[i], f = first[kind[i] * M]; for (let b = bun[i]; b < bun[i + 1]; b++) { let a0 = 1e9, b0 = 1e9, c0 = 1e9, a1 = -1e9, b1 = -1e9, c1 = -1e9; for (let j = S[f + b - bun[i]], e = S[f + b - bun[i] + 1]; j < e; j++) { const t = (o + index[j]) * 3, x = P[t], y = P[t + 1], z = P[t + 2]; if (x < a0) a0 = x; if (x > a1) a1 = x; if (y < b0) b0 = y; if (y > b1) b1 = y; if (z < c0) c0 = z; if (z > c1) c1 = z; } Q[b * 4] = (a0 + a1) / 2; Q[b * 4 + 1] = (b0 + b1) / 2; Q[b * 4 + 2] = (c0 + c1) / 2; Q[b * 4 + 3] = Math.hypot(a1 - a0, b1 - b0, c1 - c0) / 2; } }
    this.of = new Uint16Array(H.bunches); for (let i = 0; i < N; i++) this.of.fill(i, bun[i], bun[i + 1]);
    // the spots: the bunches of each, as steps from one to the next in as few bytes as they need
    const R = H.spots, keys = read('keys'), turns = read('turns'), seen = read('seen'), on = new Uint8Array(H.bunches); this.where = new Map(); this.keys = []; const p3 = [0, 0, 0], eyes = this.part.eyes, Sp = H.spot; this.eyes = []; let bytes = new Uint8Array(R * 2400), e = 0; const T = this.at = new Uint32Array(R + 1);
    const raw = []; for (let s = 0; s < R; s++) raw.push([sig(keys()), sig(keys()), sig(keys())]); for (let s = 0; s < R; s++) { for (let a = 0; a < 3; a++) p3[a] += raw[s][a]; this.where.set(p3.join(), s); this.keys.push([...p3]); this.eyes.push(Array.from(eyes.subarray(s * 6, s * 6 + 6), (d, a) => p3[a % 3] * Sp + d / 10)); let b = -1; for (let n = turns(); n > 0; n--) { b += seen() + 1; on[b] ^= 1; } let last = -1; if (e + H.bunches * 2 > bytes.length) { const x = new Uint8Array(bytes.length * 1.5 + H.bunches * 2); x.set(bytes); bytes = x; } for (b = 0; b < on.length; b++) if (on[b]) { let d = b - last - 1; last = b; while (d > 127) { bytes[e++] = d & 127 | 128; d >>>= 7; } bytes[e++] = d; } T[s + 1] = e; }
    // the boxes of air seen from each spot: what changes from one to the next, as lengths of what is alike and what is not
    if (H.air) { const [nx, ny, nz] = H.air.n, nb = Math.ceil(nx * ny * nz / 8) * 8, rd = read('air'); let left = rd(), bit = 0; const B = new Uint8Array(nb / 8); this.airs = []; for (let s = 0; s < R; s++) { let i = 0; while (i < nb) { while (left === 0) { left = rd(); bit ^= 1; } const m = Math.min(left, nb - i); if (bit) for (let k = i; k < i + m; k++) B[k >> 3] ^= 1 << (k & 7); i += m; left -= m; } this.airs.push(B.slice()); } }
    this.seen = bytes.slice(0, e); this.data = { P, N: Nn, U, C }; this.part = null;
    for (const [key, b] of w.buckets) if (ours(b.mat)) { b.geos = b.geos.map(G => G.filter(g => fresh.has(g) || g.dispose())); if (!b.geos.some(G => G.length)) w.buckets.delete(key); }
    return true;
  }

  /** The materials it has, for the teams of js/fichas.js to be made with them in mind. */
  plan(cards) { const was = cards.plan; cards.plan = L => was.call(cards, [...[...this.mats.keys()].map(m => [m, !!colours(m), true, 0, 0, 99]), ...L]); }

  /** Its corners go to the card and its meshes into the place. */
  close(w) {
    const { P, N, U, C } = this.data, n = P.length / 3, card = new Uint16Array(n), g = this.geo = new THREE.BufferGeometry(), gone = function () { this.array = null; }, four = (a, t) => { const b = new THREE.InterleavedBuffer(a, 4); b.onUpload(gone); return new THREE.InterleavedBufferAttribute(b, 3, 0, t); }, plain = (a, k) => { const b = new THREE.BufferAttribute(a, k); b.onUpload(gone); return b; };
    this.lote = w.lote; this.root = w.root; const rows = this.rows = [...this.mats.keys()].map(m => { const r = this.lote?.cards?.of(m, !!colours(m), true) ?? null; return { m, r, team: this.team(r ? r.team.mat : m) }; }); for (let i = 0; i < this.H.pieces; i++) { const r = rows[this.mat[i]].r; if (r) card.fill(r.row, this.own[i], this.own[i + 1]); }
    g.setAttribute('position', plain(P, 3)); g.setAttribute('normal', four(N, true)); g.setAttribute('uv', plain(U, 2)); g.setAttribute('color', four(C, true)); g.setAttribute('ficha', plain(card, 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6); this.data = null;
    this.most = 0; let e = 0; const S = this.start, M = this.H.measures; for (let s = 0; s < this.H.spots; s++) { let t = 0; this.each(s, b => { const i = this.of[b], f = this.first[this.kind[i] * M] + b - this.bun[i]; t += S[f + 1] - S[f]; }); e = Math.max(e, t); } this.most = e; g.setIndex(new THREE.BufferAttribute(new Uint32Array(e), 1)); g.index.setUsage(THREE.DynamicDrawUsage); g.setDrawRange(0, 3);
    const L = this.lote; L.llano = this; const cull = L.cull, expel = L.expel; L.cull = (cam, o) => { if (!o?.plain) this.look(cam); cull.call(L, cam, o); }; L.expel = r => { const x = this.rows.find(x => x.r === r); if (x) { x.r = null; x.team = this.team(x.m); this.spot = -1; } expel.call(L, r); }; this.P = null;
  }
  team(mat) {
    let t = this.teams.find(t => t.mat === mat); if (t) return t; const L = new Stretches(PARTS + 4), m = new THREE.Mesh(this.geo, mat); t = { mat, L, m, k: this.teams.length, parts: [] }; this.teams.push(t); m.name = 'llano'; m.frustumCulled = false; m.matrixAutoUpdate = false; m.receiveShadow = true; m.raycast = () => {}; m.onBeforeRender = () => lista(L); m.onAfterRender = () => lista(null); this.root.add(m); return t;
  }
  each(s, f) { const a = this.seen; let i = this.at[s], b = -1; const e = this.at[s + 1]; while (i < e) { let v = 0, k = 0, c; do { c = a[i++]; v |= (c & 127) << k; k += 7; } while (c > 127); f(b += v + 1); } }

  /** The spot where the camera is: its own while it is not a hand out of it (a wall that only the next one sees can be there), or the nearest that was looked from. */
  near(x, y, z) {
    const S = this.H.spot, o = 0.06, k = this.spot >= 0 && this.keys[this.spot]; if (k && x > k[0] * S - o && x < (k[0] + 1) * S + o && y > k[1] * S - o && y < (k[1] + 1) * S + o && z > k[2] * S - o && z < (k[2] + 1) * S + o) return this.spot;
    if (!Number.isFinite(x + y + z)) return Math.max(0, this.spot);   // a camera that is nowhere for one picture
    const s = this.where.get([Math.floor(x / S), Math.floor(y / S), Math.floor(z / S)].join()); if (s !== undefined) return s; let best = -1, less = 1e9; for (let i = 0; i < this.keys.length; i++) { const q = this.keys[i], dx = Math.max(q[0] * S - x, 0, x - (q[0] + 1) * S), dy = Math.max(q[1] * S - y, 0, y - (q[1] + 1) * S), dz = Math.max(q[2] * S - z, 0, z - (q[2] + 1) * S), d = dx * dx + dy * dy + dz * dz; if (d < less) { less = d; best = i; } }
    if (less > 1 && this.lost.size < 400) { const k = [x, y, z].map(v => Math.round(v * 2) / 2), n = k.join(); if (!this.lost.has(n)) { this.lost.set(n, k); if (this.lost.size < 4) console.log('llano: nobody looked from here before', this.place, n); } }   // a camera of the story: tools/llano/ojos/<place>.json
    return best;
  }
  /** Whether anything within r of a point can be seen from where the camera is: not when walls hide the air all round it. Doors and whatever else can move hide nothing. */
  sees(x, y, z, r = 0.5) { return this.shows([x - r, y - r, z - r, x + r, y + r, z + r], x, y, z); }
  /** Whether a thing in this box (six numbers) is worth drawing for an eye at x, y, z: not when walls hide it, nor when it is some three points of the picture (a pot beyond 20 m, an orange beyond 13). */
  shows(q, x, y, z) {
    const r = Math.max(q[3] - q[0], q[4] - q[1], q[5] - q[2]) / 2, a = (q[0] + q[3]) / 2, b = (q[1] + q[4]) / 2, c = (q[2] + q[5]) / 2; if (r * r < ((a - x) ** 2 + (b - y) ** 2 + (c - z) ** 2) * 36e-6) return false;
    const B = this.airs?.[this.spot]; if (!B) return true; const { from: f, n, size: s } = this.H.air, u = v => Math.floor(v / s), a0 = u(q[0] - f[0]), a1 = u(q[3] - f[0]), b0 = u(q[1] - f[1]), b1 = u(q[4] - f[1]), c0 = u(q[2] - f[2]), c1 = u(q[5] - f[2]);
    if (a0 < 0 || b0 < 0 || c0 < 0 || a1 >= n[0] || b1 >= n[1] || c1 >= n[2]) return true; for (let c = c0; c <= c1; c++) for (let a = a0; a <= a1; a++) for (let b = b0; b <= b1; b++) { const k = (c * n[0] + a) * n[1] + b; if (B[k >> 3] >> (k & 7) & 1) return true; } return false;
  }
  /** Writes the list of the spot, if it is another, and picks what the camera has before it. */
  look(cam) {
    const e = cam.matrixWorld.elements, s = this.near(e[12], e[13], e[14]); if (s !== this.spot) this.write(s);
    F.setFromProjectionMatrix(_m.multiplyMatrices(cam.projectionMatrix, _m.copy(cam.matrixWorld).invert())); for (const t of this.teams) { t.L.clear(); for (const p of t.parts) if (F.intersectsBox(p.box)) t.L.put(p.i, p.n); t.m.visible = t.L.n > 0; }
  }
  write(s) {
    this.spot = s; const M = this.H.measures, { of, kind, bun, first, start, index, own, mid, rows, mat } = this, k = this.keys[s], S = this.H.spot, cx = (k[0] + 0.5) * S, cz = (k[2] + 0.5) * S, nT = this.teams.length, G = nT * PARTS, L = this.bs ??= [], g = this.gs ??= []; let n = 0; const size = new Uint32Array(G + 1);
    // what is near in squares, what is far by the way it lies and how far, all from near to far: a part of either is drawn or left out as a whole
    this.each(s, b => { const x = mid[b * 4] - cx, z = mid[b * 4 + 2] - cz, u = Math.floor(x / SIDE) + HALF, v = Math.floor(z / SIDE) + HALF, w = u >= 0 && v >= 0 && u < 2 * HALF && v < 2 * HALF ? SQUARE[u * 2 * HALF + v] : 4 * HALF * HALF + ring(x * x + z * z) * WAYS + Math.min(WAYS - 1, (Math.atan2(z, x) / Math.PI + 1) * WAYS / 2 | 0), i = of[b], f = first[kind[i] * M] + b - bun[i], q = rows[mat[i]].team.k * PARTS + w; L[n] = b; g[n++] = q; size[q + 1] += start[f + 1] - start[f]; });
    for (let q = 0; q < G; q++) size[q + 1] += size[q]; const at = size.slice(), I = this.geo.index.array, box = Array.from({ length: G }, () => null);
    for (let j = 0; j < n; j++) { const b = L[j], q = g[j], i = of[b], f = first[kind[i] * M] + b - bun[i], o = own[i]; let a = at[q]; for (let t = start[f], e = start[f + 1]; t < e; t++) I[a++] = index[t] + o; at[q] = a; const B = box[q] ??= new THREE.Box3(), r = mid[b * 4 + 3]; B.min.min(_v.set(mid[b * 4] - r, mid[b * 4 + 1] - r, mid[b * 4 + 2] - r)); B.max.max(_v.set(mid[b * 4] + r, mid[b * 4 + 1] + r, mid[b * 4 + 2] + r)); }
    for (const t of this.teams) { t.parts.length = 0; for (let q = t.k * PARTS; q < (t.k + 1) * PARTS; q++) if (box[q]) t.parts.push({ i: size[q], n: size[q + 1] - size[q], box: box[q] }); }
    const X = this.geo.index; X.clearUpdateRanges(); X.addUpdateRange(0, size[G]); X.needsUpdate = true; this.now = size[G] / 3;
    // a lantern swings by itself at hand; further off its shape in the block takes its place
    const E = this.eyes[s], B = this.box; for (const { o, i } of this.twins) { let d = 0; for (let a = 0; a < 3; a++) d += Math.max(B[i * 6 + a] - E[a + 3], 0, E[a] - B[i * 6 + 3 + a]) ** 2; (o.userData.by ??= new Map()).set(this, d < this.H.near ** 2); o.visible = [...o.userData.by.values()].some(Boolean); }
  }
}
