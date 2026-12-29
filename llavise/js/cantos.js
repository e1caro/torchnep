// The boxes that a district puts down by hand (World.box: walls, piers, sills, beams, benches, crates) with their edges worn and, in ashlar, cut stone by stone.
// Only where an edge can be seen: where another box goes on in the same plane, or the floor covers it, it stays as it was. Far away the plain box is drawn.
import * as THREE from 'three';
import { Q } from './core.js';
import { fine, half, plainOf, dice, Malla, block, wear, girdle, impost, foot, broken } from './fino.js';

const SIDE = 4, _v = new THREE.Vector3(), ONE = new THREE.Vector3(1, 1, 1);
const FLOOR = /^(losa|adoquin|tierra|barro|albero|madera|maderaClara|marmol|piedra|piedraHumeda|ladrillo|azulejo.*)$/, WOOD = /^madera(Clara)?$/;
const CUT = /^(piedra|piedraHumeda|marmol|yeso|ladrillo|cal|almagra|albero)$/;
// a low slab that goes all round a taller shaft is its foot or its impost: 1, -1, and how far it stands out. L: what touches it
function round(o, L) {
  const [w, h, d] = o.size; if (h < 0.09 || h > 0.75 || Math.min(w, d) < 0.25 || Math.max(w, d) > 2.6 || !CUT.test(o.name) || o.m.elements[5] < 0.9999) return null;
  for (const q of L) {
    if (q.size[1] < h * 0.6 || Math.abs(q.quat.dot(o.quat)) < 0.99999 || !CUT.test(q.name)) continue; const e = (w - q.size[0]) / 2, c = (d - q.size[2]) / 2; if (e < 0.025 || c < 0.025 || e > 0.3 || c > 0.3 || Math.abs(e - c) > 0.05) continue;
    _v.set(q.pos[0] - o.pos[0], q.pos[1] - o.pos[1], q.pos[2] - o.pos[2]).applyQuaternion(o.inv); if (Math.abs(_v.x) > 0.03 || Math.abs(_v.z) > 0.03) continue; const under = -h / 2 - _v.y + q.size[1] / 2, over = _v.y + q.size[1] / 2 - h / 2;
    if (Math.max(under, over) < h * 0.55 || q.size[1] < h * 1.6 && Math.abs(Math.max(under, over) - q.size[1]) > 0.03 || _v.y - q.size[1] / 2 > h / 2 + 0.02 || _v.y + q.size[1] / 2 < -h / 2 - 0.02) continue; return { up: over > under && under < h, e: Math.min(e, c) };
  }
  return null;
}
/** list: [{ g, near, b, size, pos, quat, name }], g the plain box, near the evenly rounded one of js/objetos.js if it has one: it stays where nobody comes close. The worn one goes to those seen from near, the plain one to those seen from far. */
export function gasta(list) {   // rota: a number, the stone is broken, and that is its seed
  if (!fine() || !list.length) return 0; const G = new Map(), big = [], key = (i, j) => i * 4096 + j, gone = new Map(); let n = 0;
  const cells = (o, r, f) => { for (let i = Math.floor((o.lo[0] - r) / SIDE), i1 = Math.floor((o.hi[0] + r) / SIDE); i <= i1; i++) for (let j = Math.floor((o.lo[2] - r) / SIDE), j1 = Math.floor((o.hi[2] + r) / SIDE); j <= j1; j++) f(key(i, j)); };
  for (const o of list) { o.m = new THREE.Matrix4().compose(_v.set(...o.pos), o.quat, ONE); const a = o.m.elements, h = [0, 1, 2].map(i => (Math.abs(a[i]) * o.size[0] + Math.abs(a[i + 4]) * o.size[1] + Math.abs(a[i + 8]) * o.size[2]) / 2); o.inv = o.quat.clone().invert(); o.lo = o.pos.map((p, i) => p - h[i]); o.hi = o.pos.map((p, i) => p + h[i]);
    if (Math.max(h[0], h[2]) > 14) big.push(o); else cells(o, 0.05, k => (G.get(k) ?? G.set(k, []).get(k)).push(o)); }
  const about = (o, r, y0, y1) => { const S = new Set(), ok = q => q !== o && q.lo[0] < o.hi[0] + r && q.hi[0] > o.lo[0] - r && q.lo[2] < o.hi[2] + r && q.hi[2] > o.lo[2] - r && q.lo[1] < y1 && q.hi[1] > y0; cells(o, r, k => { for (const q of G.get(k) ?? []) if (ok(q)) S.add(q); }); for (const q of big) if (ok(q)) S.add(q); return [...S]; };
  for (const o of list) {
    const [w, h, d] = o.size, a = o.g.attributes; if (Math.min(w, h, d) < 0.018 || a.position.count !== 24) continue;
    // the grain of the wood follows the length of the piece, from far as from near
    if (WOOD.test(o.name)) { const lie = [d > h * 2, w > d * 1.4, w > h * 2], U = a.uv.array; for (let f = 0; f < 6; f++) if (lie[f >> 1]) for (let i = f * 4; i < f * 4 + 4; i++) { const u = U[i * 2]; U[i * 2] = U[i * 2 + 1]; U[i * 2 + 1] = -u; } }
    if (wear(o.name) < 0.004) continue;
    // how high it stands over the floor below it: 2 within reach, 1 above the head, 0 not worth it
    let up = o.lo[1]; for (const q of about(o, 1.6, o.lo[1] - 6.7, o.hi[1])) if (FLOOR.test(q.name) && q.hi[1] - q.lo[1] < 0.8 && Math.min(q.hi[0] - q.lo[0], q.hi[2] - q.lo[2]) > 1.2 && q.hi[1] < o.hi[1] - 0.02) up = Math.min(up, Math.max(0, o.lo[1] - q.hi[1]));
    const lod = half() ? up < 2.4 ? 1 : 0 : up < 3.05 ? 2 : up < 6.6 ? 1 : 0; if (!lod) continue; const L = about(o, 0.03, o.lo[1] - 0.03, o.hi[1] + 0.03), M = new Malla(96); M.e = o.m.elements;
    if (o.rota) broken(M, w, h, d, o.rota); const k = o.rota ? null : round(o, L); if (k) girdle({ _b: () => M }, o.name, 0, 0, w / 2 - k.e, d / 2 - k.e, (k.up ? foot : impost)(-h / 2, h, k.e));
    const inside = (x, y, z) => { _v.set(x, y, z).applyMatrix4(o.m); const X = _v.x, Y = _v.y, Z = _v.z; for (const q of L) { if (X < q.lo[0] || X > q.hi[0] || Y < q.lo[1] || Y > q.hi[1] || Z < q.lo[2] || Z > q.hi[2]) continue; _v.set(X - q.pos[0], Y - q.pos[1], Z - q.pos[2]).applyQuaternion(q.inv); if (Math.abs(_v.x) <= q.size[0] / 2 && Math.abs(_v.y) <= q.size[1] / 2 && Math.abs(_v.z) <= q.size[2] / 2) return true; } return false; };
    if (!k && !o.rota && block({ m: o.m, far: 0, asBox: true, near: () => lod, _b: () => M, cover: L.length ? inside : null }, o.name, -w / 2, -h / 2, -d / 2, w / 2, h / 2, d / 2) < 0) continue;
    const g = M.geometry(); g.mid = o.g.mid = [o.pos[0], o.pos[2]]; (gone.get(o.b) ?? gone.set(o.b, new Set()).get(o.b)).add(o.near || o.g); o.b.geos[1].push(g); if (!o.near) o.b.geos[2].push(o.g); n++;
  }
  for (const [b, S] of gone) for (const i of [0, 1]) b.geos[i] = b.geos[i].filter(g => !S.has(g)); return n;
}

const CAJON = new Map(), at = (x, y, z, ry = 0, rz = 0) => new THREE.Matrix4().makeRotationY(ry).multiply(new THREE.Matrix4().makeTranslation(x, y, z)).multiply(new THREE.Matrix4().makeRotationZ(rz));
// a board with sharp edges, its grain along its length (k = 0: all of one colour, the dark inside)
function raw(g, w, h, d, k = 1) {
  const b = new THREE.BoxGeometry(w, h, d), P = b.attributes.position, N = b.attributes.normal, i0 = g.nv, lie = [d > h * 2, w > d * 1.4, w > h * 2]; g.room(24, 36);
  for (let i = 0; i < 24; i++) { const f = i >> 3, x = P.getX(i), y = P.getY(i), z = P.getZ(i), u = (f ? x : z) * k + (1 - k) * 0.02, v = (f === 1 ? z : y) * k + (1 - k) * 0.02; g.v(x, y, z, N.getX(i), N.getY(i), N.getZ(i), lie[f] ? v : u, lie[f] ? -u : v); } for (const i of b.index.array) g.I[g.ni++] = i0 + i;
}
/** A shipping crate of w x h x d, board by board: planks with gaps, the frame nailed over them, a brace across each side and a lid with its battens. seed: which of three, and which wood. */
export function cajon(MT, w, h, d, seed = 0) {
  const v = seed % 3, two = seed % 2, key = v + ':' + Q.detail; let A = CAJON.get(key);
  if (!A) {
    const G = [new Malla(2048), new Malla(2048)], board = (g, m, sx, sy, sz) => { G[g].e = m.elements; if (half()) return raw(G[g], sx, sy, sz); block({ m, far: 0, near: () => 1, _b: () => G[g] }, 'madera', -sx / 2, -sy / 2, -sz / 2, sx / 2, sy / 2, sz / 2); }, W = 1.25, H = 1.075, n = 6, p = (H - 0.05) / n; let k = v * 31; const r = () => dice(++k, v, 0.7) - 0.5;
    G[1].e = at(0, H / 2, 0).elements; raw(G[1], W - 0.09, H - 0.05, W - 0.09, 0);   // the dark behind the gaps
    for (let s = 0; s < 4; s++) { const a = s * Math.PI / 2, D = W / 2 - 0.035;
      for (let i = 0; i < n; i++) board(0, at(r() * 0.008, 0.025 + p * (i + 0.5), D - 0.012 + r() * 0.006, a, r() * 0.008), W - 0.075, p - 0.012, 0.024);
      for (const q of [-1, 1]) { board(1, at(q * (W / 2 - 0.06), H / 2, D + 0.0125, a), 0.105, H, 0.025); board(1, at(0, H / 2 + q * (H / 2 - 0.055), D + 0.0125 + r() * 0.002, a), W - 0.23, 0.105, 0.025); }
      board(1, at(0, H / 2, D + 0.0125, a, ((s + v) % 2 ? 1 : -1) * Math.atan2(H - 0.24, W - 0.25)), Math.hypot(H - 0.24, W - 0.25) - 0.1, 0.1, 0.0235); }
    for (let i = 0; i < 7; i++) board(0, at(0, H - 0.004 + r() * 0.005, ((i - 3) * (W - 0.02)) / 7, r() * 0.008), W - 0.02, 0.022, W / 7 - 0.014); for (const q of [-1, 1]) board(1, at(0, H + 0.019, q * W * 0.34, r() * 0.02), 0.11, 0.022, 0.11);
    for (const q of [-1, 1]) board(1, at(q * W * 0.33, H + 0.019, 0, r() * 0.01), 0.1, 0.0225, W - 0.06);
    CAJON.set(key, A = G.map(g => g.geometry()));
  }
  const part = new THREE.Group(), far = new THREE.Group(), put = (o, g, m) => { const e = new THREE.Mesh(g, MT[m]); e.castShadow = e.receiveShadow = true; o.add(e); return e; }, mats = two ? ['madera', 'madera'] : ['maderaClara', 'madera'];
  A.forEach((g, i) => put(part, g, mats[i]).scale.set(w / 1.25, h / 1.075, d / 1.25)); put(far, new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0), mats[0]); part.name = far.name = 'cajon'; part.userData.colliders = [{ type: 'box', size: [w, h, d], pos: [0, h / 2, 0], rotY: 0 }]; plainOf.set(part, { made: new Set([part, ...part.children]), make: () => far }); return part;
}

const FARDO = new Map();
/** A pallet with bundles of files piled on it, w x h x d with the pallet: folders of uneven size, tied with string, laid crosswise from one level to the next. */
export function fardo(MT, w, h, d, seed = 0) {
  const n = Math.max(3, Math.round((h - 0.14) / 0.29)), key = n + ':' + seed % 3 + ':' + Q.detail; let A = FARDO.get(key);
  if (!A) {
    const G = [new Malla(2048), new Malla(2048), new Malla(1024)], W = 0.98, D = 0.92, t = 0.29, few = half(); let k = seed % 3 * 57 + n; const r = () => dice(++k, n, 0.3) - 0.5;
    // paper: the marks of the plaster drawn out along the sheets, so that the edge of a folder shows its leaves
    const leaf = (m, sx, sy, sz) => { const g = G[0], i0 = g.nv, u0 = r() * 3, v0 = r() * 3; g.e = m.elements; raw(g, sx, sy, sz); for (let i = i0; i < g.nv; i++) { g.U[i * 2] = u0 + g.U[i * 2] * (i - i0 >> 3 === 1 ? 0.03 : 1.6); g.U[i * 2 + 1] = v0 + g.U[i * 2 + 1] * 0.03; } };
    const bit = (g, m, sx, sy, sz) => { G[g].e = m.elements; raw(G[g], sx, sy, sz); };
    for (const z of [-1, 0, 1]) bit(1, at(0, 0.045, z * 0.43), 1.06, 0.09, 0.09); for (let i = 0; i < 6; i++) bit(1, at((i - 2.5) * 0.182 + r() * 0.01, 0.114, 0, r() * 0.02), 0.14, 0.024, 1.0);
    for (let l = 0; l < n; l++) { const turn = l % 2, a = turn ? 2 : 3, b = turn ? 3 : 2, sx = W / a, sz = D / b;
      for (let i = 0; i < a; i++) for (let j = 0; j < b; j++) {
        const x = (i + 0.5) * sx - W / 2 + r() * 0.012, z = (j + 0.5) * sz - D / 2 + r() * 0.012, ry = r() * 0.05, m = few ? 2 : 5, o = new THREE.Matrix4().makeTranslation(x, 0.126 + l * t, z).multiply(new THREE.Matrix4().makeRotationY(ry)); let y = 0; const cut = []; let sum = 0;
        for (let q = 0; q < m; q++) { cut.push(0.6 + dice(++k, l, 0.9)); sum += cut[q]; }
        for (const c of cut) { const e = c / sum * (t - 0.008); leaf(o.clone().multiply(at(r() * 0.014, y + e / 2, r() * 0.014, r() * 0.03)), sx - 0.022 - Math.abs(r()) * 0.012, e - 0.004, sz - 0.022 - Math.abs(r()) * 0.012); y += e; }
        if (!few || l % 2 === 0) for (const [ax, az] of [[1, 0], [0, 1]]) { const L = ax ? sx : sz; for (const s of [-1, 1]) bit(2, o.clone().multiply(at(ax * s * (L / 2 - 0.004), t / 2, az * s * (L / 2 - 0.004))), ax ? 0.007 : 0.009, t, ax ? 0.009 : 0.007); bit(2, o.clone().multiply(at(0, t - 0.003, 0)), ax ? L : 0.009, 0.007, ax ? 0.009 : L); } } }
    FARDO.set(key, A = G.map(g => g.geometry())); A.h = 0.126 + n * t;
  }
  const part = new THREE.Group(), far = new THREE.Group(), put = (o, g, m) => { const e = new THREE.Mesh(g, MT[m]); e.castShadow = e.receiveShadow = true; o.add(e); return e; };
  A.forEach((g, i) => put(part, g, ['yeso', 'madera', 'cuerda'][i]).scale.set(w / 1.06, h / A.h, d)); put(far, new THREE.BoxGeometry(w * 0.92, h - 0.14, d * 0.92).translate(0, 0.07 + h / 2, 0), 'yeso'); put(far, new THREE.BoxGeometry(w, 0.13, d).translate(0, 0.065, 0), 'madera');
  part.name = far.name = 'fardo'; part.userData.colliders = [{ type: 'box', size: [w * 0.98 / 1.06, h - 0.14, d * 0.92], pos: [0, 0.07 + h / 2, 0], rotY: 0 }]; plainOf.set(part, { made: new Set([part, ...part.children]), make: () => far }); return part;
}

/** A thing with something soft in it, sx x sy x sz about its middle: round edges of radius r, then f(p) pushes each point where it likes (sag, stitches, creases). */
function blando(sx, sy, sz, r, n, f) {
  const g = new THREE.BoxGeometry(sx, sy, sz, ...n), P = g.attributes.position, U = g.attributes.uv, N = g.attributes.normal, v = new THREE.Vector3(), c = new THREE.Vector3(), of = new Map(), sum = [];
  for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); const a = Math.abs(N.getX(i)) > 0.5, b = Math.abs(N.getY(i)) > 0.5; U.setXY(i, a ? v.z : v.x, b ? v.z : v.y); c.set(Math.max(-sx / 2 + r, Math.min(sx / 2 - r, v.x)), Math.max(-sy / 2 + r, Math.min(sy / 2 - r, v.y)), Math.max(-sz / 2 + r, Math.min(sz / 2 - r, v.z))); v.sub(c); if (v.lengthSq() > 0) v.setLength(r); v.add(c); f?.(v); P.setXYZ(i, v.x, v.y, v.z); }
  g.computeVertexNormals(); const at = []; for (let i = 0; i < P.count; i++) { const k = [P.getX(i), P.getY(i), P.getZ(i)].map(q => Math.round(q * 2000)).join(); let j = of.get(k); if (j === undefined) { of.set(k, j = sum.length); sum.push(new THREE.Vector3()); } at.push(j); sum[j].add(c.fromBufferAttribute(N, i)); }
  sum.forEach(q => q.normalize()); at.forEach((j, i) => N.setXYZ(i, sum[j].x, sum[j].y, sum[j].z)); return g;
}
/** A bed of l x d with its head at +X: turned posts, a straw mattress that has given way in the middle, a pillow and a blanket thrown over the foot. h: up to the top of the mattress. */
export function camastro(MT, l = 2.1, d = 1, h = 0.64) {
  const few = half(), wood = new Malla(2048), cloth = [], blanket = [], y0 = h - 0.2, plank = (x, y, z, sx, sy, sz) => { wood.e = at(x, y, z).elements; if (few) raw(wood, sx, sy, sz); else block({ m: at(x, y, z), far: 0, near: () => 1, _b: () => wood }, 'madera', -sx / 2, -sy / 2, -sz / 2, sx / 2, sy / 2, sz / 2); };
  for (const s of [-1, 1]) plank(0, y0 - 0.06, s * (d / 2 - 0.025), l - 0.1, 0.13, 0.04); for (const s of [-1, 1]) plank(s * (l / 2 - 0.03), y0 - 0.06, 0, 0.04, 0.13, d - 0.1); plank(0, y0 - 0.03, 0, l - 0.1, 0.03, d - 0.1);
  for (const y of [y0 + 0.2, y0 + 0.4]) plank(l / 2 - 0.03, y, 0, 0.032, 0.075, d - 0.1); for (let i = 0; i < 5; i++) plank(l / 2 - 0.03, y0 + 0.3, (i - 2) * (d - 0.12) / 5.4, 0.02, 0.14, 0.045);
  const post = H => new THREE.LatheGeometry([[0.001, 0], [0.022, 0], [0.028, 0.03], [0.019, 0.07], [0.033, 0.13], [0.036, 0.2], [0.036, H - 0.24], [0.026, H - 0.2], [0.034, H - 0.16], [0.03, H - 0.1], [0.016, H - 0.065], [0.03, H - 0.035], [0.024, H - 0.01], [0.001, H]].map(p => new THREE.Vector2(...p)), few ? 8 : 18), posts = []; for (const s of [-1, 1]) for (const z of [-1, 1]) posts.push(post(s > 0 ? y0 + 0.62 : y0 + 0.2).translate(s * (l / 2 - 0.03), 0, z * (d / 2 - 0.025)));
  const L = l - 0.14, D = d - 0.07, n = few ? 1 : 2, sink = (x, z) => 0.045 * Math.exp(-((x / 0.62) ** 2 + (z / 0.3) ** 2));
  cloth.push(blando(L, 0.2, D, 0.07, [14 * n, 4, 8 * n], p => { const e = (p.x * 3.1 + 0.4) * Math.PI, q = p.z * 2.9 * Math.PI; if (p.y > 0) p.y += 0.011 * Math.cos(e) * Math.cos(q) - sink(p.x, p.z); else p.y = Math.max(p.y, -0.095); }).translate(0, y0 + 0.085, 0));
  cloth.push(blando(0.36, 0.13, D * 0.74, 0.062, [7 * n, 4, 9 * n], p => { const u = p.x / 0.18, w = p.z / (D * 0.37), k = 1 - 0.32 * Math.abs(u * w) ** 1.5 - 0.22 * Math.max(Math.abs(u), Math.abs(w)) ** 4; p.y = p.y * k - 0.03 * Math.exp(-((u + 0.1) ** 2 * 3 + w * w * 4)) * (p.y > 0); p.x *= 1 + 0.06 * w * w; }).rotateZ(0.16).rotateY(0.05).translate(L / 2 - 0.23, y0 + 0.235, 0.02));
  // the blanket: across the bed it goes up one side, over, and down the other, with deeper folds the lower it hangs
  { const X0 = -L / 2 - 0.02, X1 = L * 0.12, hang = 0.27, R = 0.06, W2 = d / 2 + 0.012, top = y0 + 0.2, A = hang - R, B = R * Math.PI / 2, C = 2 * (W2 - R), S = 2 * A + 2 * B + C, I = few ? 16 : 40, J = few ? 14 : 36, g = new THREE.PlaneGeometry(1, 1, I, J), P = g.attributes.position, U = g.attributes.uv;
    for (let i = 0; i < P.count; i++) { const u = P.getX(i) + 0.5, s = (P.getY(i) + 0.5) * S, k = s < S / 2 ? -1 : 1, q = Math.min(s, S - s); let y, z, low = 0, x = X0 + u * (X1 - X0) + 0.05 * Math.sin(s * 3.1 + 1) * u; if (q < A) { y = top - R - (A - q); z = W2; low = (A - q) / A; } else if (q < A + B) { const a = (q - A) / R; y = top - R + R * Math.sin(a); z = W2 - R + R * Math.cos(a); } else { y = top; z = W2 - R - (q - A - B); }
      z *= -k; const on = q > A + B ? 1 : 0; if (on) y += 0.006 + 0.008 * Math.sin(x * 11 + z * 5) * Math.sin(z * 8 - x * 3) - sink(x, z) * 0.8 + 0.02 * Math.exp(-(((u - 0.97) / 0.03) ** 2)); else y += 0.006; z += -k * low * (0.022 + 0.016 * Math.sin(x * 21 + k) + 0.007 * Math.sin(x * 47)); y += low * 0.02 * Math.sin(x * 4 + k); P.setXYZ(i, x, y, z); U.setXY(i, x, s); }
    g.computeVertexNormals(); blanket.push(g); }
  const all = L2 => { let v = 0, m = 0; for (const q of L2) { v += q.attributes.position.count; m += q.index.count; } const p = new Float32Array(v * 3), no = new Float32Array(v * 3), uv = new Float32Array(v * 2), ix = new Uint32Array(m); let a = 0, b = 0; for (const q of L2) { p.set(q.attributes.position.array, a * 3); no.set(q.attributes.normal.array, a * 3); uv.set(q.attributes.uv.array, a * 2); for (const i of q.index.array) ix[b++] = i + a; a += q.attributes.position.count; } const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.BufferAttribute(p, 3)); o.setAttribute('normal', new THREE.BufferAttribute(no, 3)); o.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); o.setIndex(new THREE.BufferAttribute(ix, 1)); return o; };
  const part = new THREE.Group(); part.name = 'camastro'; for (const [g, m] of [[wood.geometry(), 'madera'], [all(posts), 'madera'], [all(cloth), 'tela'], [all(blanket), 'toldo']]) { const o = new THREE.Mesh(g, MT[m]); o.castShadow = o.receiveShadow = true; part.add(o); }
  part.userData.colliders = [{ type: 'box', size: [l, h, d], pos: [0, h / 2, 0], rotY: 0 }]; return part;
}
