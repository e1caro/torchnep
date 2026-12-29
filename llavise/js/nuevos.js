// What people put on who got a head of their own late (tools/rostros/gente.py): the grandmother of chapter 12. js/people.js lends its tools and gets the dresses back, one for each kind of its cast.
// Metres; K is the Kit of js/people.js. The clothes themselves are sewn (js/ropa.js); here is what lies on them and what is worn on the head.
import * as THREE from 'three';

const { sin, cos, PI, abs, min, max, sqrt, hypot, atan2, floor } = Math, TAU = PI * 2, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const mix = (a, b, t) => a + (b - a) * t, smooth = (a, b, x) => { x = min(1, max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };

/** Bodies that serve somebody in another colour, by head: [cloth, height below which it is another, that other colour]. The shader of js/piel.js keeps the light and dark of their picture. */
const TINTES = { abuela: [0x4a3222] }, DYED = new Map();
export function tinte(head) {
  const T = TINTES[head]; if (!T) return null; let u = DYED.get(head); if (u) return u; const c = h => new THREE.Color(h), a = c(T[0]), b = c(T[2] ?? T[0]);
  DYED.set(head, u = { uTinte: { value: new THREE.Vector4(a.r, a.g, a.b, 1) }, uTinteB: { value: new THREE.Vector4(b.r, b.g, b.b, T[1] ?? -9) } }); return u;
}

/** The skin of a taut cloth over a cloud of points, seen from a point within: far(d) says how far it reaches in the direction d. The hull has no corners: the planes that hold it are weighed together. */
function taut(P, C) {
  const N = 700, n = [], h = []; for (let i = 0; i < N; i++) { const y = 1 - (i + 0.5) * 2 / N, r = sqrt(1 - y * y), a = i * 2.399963, d = [sin(a) * r, y, cos(a) * r]; let m = 0; for (let k = 0; k < P.length; k += 3) { const q = (P[k] - C.x) * d[0] + (P[k + 1] - C.y) * d[1] + (P[k + 2] - C.z) * d[2]; if (q > m) m = q; } if (m > 0.01) { n.push(d); h.push(m); } }
  return d => { let s = 0, top = 0; const Q = []; for (let i = 0; i < n.length; i++) { const q = (n[i][0] * d.x + n[i][1] * d.y + n[i][2] * d.z) / h[i]; if (q > 0) { Q.push(q); if (q > top) top = q; } } for (const q of Q) if (q > top * 0.8) s += (q / top) ** 60; return 1 / (top * s ** (1 / 60)) * (1 + 0.017 * Math.log(max(1, s))); };
}

/** A headscarf: a square folded in a triangle, its long side round the face, the corners knotted under the chin and the point on the back.
 *  t runs along the long side from one corner to the other, w from there to the edge that lies on the neck and the shoulders. o: c, t (cell of the atlas), rep, back (m the edge stays behind the hairline), room (m over the hair). */
function panuelo(K, H, o = {}) {
  const { D, sph } = H, I = K.rostro, head = K.headGeo.position, eye = I ? (I.ojos[0][1] + I.ojos[1][1]) / 2 : K.hc.y, front = I ? (I.ojos[0][2] + I.ojos[1][2]) / 2 : K.hc.z + 0.08, E = V(0, eye, front), P = [], M = { t: 'plain', r: 0.9, ...o }, room = o.room ?? 0.0045;
  let chin = 9, cz = 0; for (let i = 0; i < head.count; i++) { const x = head.getX(i), y = head.getY(i), z = head.getZ(i); if (abs(x) < 0.006 && z > front - 0.01 && y > eye - 0.135 && y < chin) { chin = y; cz = z; } } if (chin > 8) { chin = eye - 0.108; cz = front; }
  const C = V(0, eye + 0.012, front - 0.092), take = g => { for (let i = 0; i < g.count; i++) { const x = g.getX(i), y = g.getY(i), z = g.getZ(i); if (y > chin - 0.012 && !(z > front - 0.012 && y > chin + 0.02 && y < eye + 0.05)) P.push(x, y, z); } }; take(head); if (K.hairGeo) take(K.hairGeo.position);
  const nape = K.rig.wp[K.rig.id.Neck].y; for (let a = PI * 0.62; a < PI * 1.39; a += 0.1) for (let y = nape - 0.05; y < nape + 0.02; y += 0.012) { const r = min(0.088, K.R(a, y) + 0.004); P.push(sin(a) * r, y, cos(a) * r); }       // behind, the coat holds it off the neck
  const far = taut(P, C), knot = V(0, chin - 0.020, cz - 0.022), T = o.back ?? 0, _a = V(), _b = V(), _c = V(), _d = V();
  // where the long side runs, as a direction from the middle of the head: th 0 over the forehead, +-1 at the knot
  const rim = (th, v) => { const a = th * PI * 0.94, s = sin(a), c = cos(a), up = max(0, c), dn = max(0, -c), x = s * 0.082 * (1 - 0.25 * dn), y = c > 0 ? c * (0.056 + T) : c * 0.140, z = 0.102 - T - 0.055 * abs(s) ** 1.6 - 0.036 * dn; return v.set(x, y, z).normalize(); };
  const hold = (th, v) => { const s = Math.sign(th) * min(1, abs(th) * 1.25), a = s * PI / 2; return v.set(sin(a) * 1.0, 0.62 * cos(a) + 0.02, -0.85 + 0.35 * abs(s)).normalize(); };
  const edge = (th, v) => { const q = abs(th); return v.set(Math.sign(th) * mix(0, 0.62, smooth(0, 0.75, q)), mix(-0.92, -1.1, q), mix(-0.86, 0.10, smooth(0.1, 1, q))).normalize(); };
  const at = (t, w) => { const th = t * 2 - 1, q = abs(th), sd = th < 0 ? -1 : 1; rim(th, _a); hold(th, _b); edge(th, _c); const u = (1 - w) * (1 - w), m = 2 * w * (1 - w) * 1.35, e = w * w; _d.set(0, 0, 0).addScaledVector(_a, u).addScaledVector(_b, m).addScaledVector(_c, e).normalize();
    const g = smooth(0.35, 0.97, q), low = smooth(0.62, 1, w) * (1 - g), k = sin(w * TAU * 3.4 + 1.3 * sin(th * 5) + sd * 0.7), k2 = sin(w * TAU * 6.3 + 2 + th * 7), f = room + g * (0.0042 * (k * 0.5 + 0.5) ** 1.5 + 0.0012 * k2) * smooth(0, 0.1, w) + low * 0.0045 * (0.5 + 0.5 * sin(th * 16 + 0.8 * sin(th * 9))) + 0.0016 * smooth(0.2, 0.5, w) * sin(th * 11 + w * 9) * (1 - g);
    const p = _d.clone().multiplyScalar(far(_d) + f).add(C); { const h = hypot(p.x, p.z), R = K.R(atan2(p.x, p.z), p.y) + 0.006 + low * 0.004, k = smooth(nape + 0.03, nape - 0.02, p.y) * smooth(0.95, 0.6, q); if (R > h && h < 0.128 && k) { const m = 1 + (min(R, 0.128) / h - 1) * k; p.x *= m; p.z *= m; } }      // over the collar and the back it lies on the coat
    const pull = smooth(0.9, 1, q); if (pull) p.lerp(V(knot.x + sd * 0.010, knot.y + 0.006 - 0.012 * w, knot.z - 0.004 - 0.010 * w), pull); return p; };
  const nu = D.hi ? 132 : 44, nv = D.hi ? 52 : 18, G = [], N = [], b0 = K.pos.length / 3, id = (i, j) => j * (nu + 1) + i, rows = nv + 2, dress = [], hN = V(), S = K.rig.wp[K.rig.id.Head].y;
  for (let j = 0; j <= rows; j++) for (let i = 0; i <= nu; i++) { const jj = j - 1; G.push(at(0.5 + 0.5 * (i / nu * 2 - 1), max(0, jj) / (rows - 1))); N.push(V()); }
  for (let j = 0; j < rows; j++) for (let i = 0; i < nu; i++) { const a = id(i, j), b = id(i + 1, j), c = id(i, j + 1), d = id(i + 1, j + 1); if (!j) continue; for (const [x, y, z] of [[a, c, d], [a, d, b]]) { hN.subVectors(G[y], G[x]).cross(_a.subVectors(G[z], G[x])); N[x].add(hN); N[y].add(hN); N[z].add(hN); } }
  let turn = 1; { const m = id(nu >> 1, rows >> 1); if (N[m].dot(_a.subVectors(G[m], C)) < 0) turn = -1; } for (const n of N) n.multiplyScalar(turn).normalize();
  for (let i = 0; i <= nu; i++) { const a = id(i, 0), b = id(i, 1), c = id(i, 2); N[a].copy(N[b]).negate(); G[a].copy(G[b]).lerp(G[c], 0.9).addScaledVector(N[b], -0.0024); N[b].addScaledVector(_a.subVectors(G[b], G[c]).normalize(), 0.8).normalize(); }        // the long side is turned under
  const Lu = 0.62, Lv = 0.36, [ru, rv] = o.rep ?? [7, 4], tri = x => { x = ((x % 2) + 2) % 2; return x > 1 ? 2 - x : x; }, B = p => { const k = smooth(nape - 0.03, S + 0.035, p.y), f = p.z > C.z + 0.03 ? smooth(chin - 0.05, chin - 0.01, p.y) : k; return [['Head', f], ['Spine2', (1 - f) * (p.z < C.z ? 0.8 : 0.2)], ['Neck', (1 - f) * (p.z < C.z ? 0.2 : 0.8)]]; };
  G.forEach((p, k) => { const i = k % (nu + 1), j = max(0, floor(k / (nu + 1)) - 1), w = j / (rows - 1), shade = 1 - 0.16 * smooth(0.45, 0.97, abs(i / nu * 2 - 1)) * (0.5 - 0.5 * sin(w * TAU * 3.4 + 1.3 * sin((i / nu * 2 - 1) * 5) + ((i / nu * 2 - 1) < 0 ? -0.7 : 0.7))); K.vert(p, N[k], tri(i / nu * ru), tri(w * rv), { ...M, g: (M.g ?? 1) * shade }, B(p)); });
  for (let j = 0; j < rows; j++) for (let i = 0; i < nu; i++) { const a = b0 + id(i, j), b = a + 1, c = a + nu + 1, d = c + 1; if (turn > 0) K.ix.push(a, c, d, a, d, b); else K.ix.push(a, d, c, a, b, d); }
  // the knot and its two ends
  const kb = 'Neck'; K.add(sph(0.0115, 18, 14), { ...M, g: 0.92, b: kb, at: [knot.x, knot.y, knot.z + 0.004], s: [1.05, 1.1, 0.85], rot: [0.2, 0, 0.3], fx: (p, n) => { p.addScaledVector(n, 0.0011 * sin(p.x * 900 + p.y * 500)); } });
  for (const s of [1, -1]) { const L = s > 0 ? 0.082 : 0.070, w = K.swing(kb, [knot.x + s * 0.004, knot.y - 0.004, knot.z + 0.006], L, { out: [0, 0, 1], lim: 0.7, dir: [s * 0.42, -1, 0.05] }), F = (u, v) => { const W = mix(0.0055, 0.023, v ** 0.8) * (v > 0.72 ? 1 - 0.9 * ((v - 0.72) / 0.28) * (u < 0.5 === s > 0 ? 1 : 0.25) : 1), x = s * (0.003 + 0.036 * v) + (u - 0.5) * 2 * W, y = -0.003 - L * v * (1 - 0.08 * cos((u - 0.5) * 3)), q = K.zTop ? K.zAt(x, knot.y + y, false, 0.013).p.z : 0; return V(knot.x + x, knot.y + y, max(q, knot.z + 0.008 - 0.018 * v) + 0.0042 * sin(u * 8.5 + s) * smooth(0, 0.5, v)); };
    for (const e of [1, -1]) K.grid(10, 14, (u, v) => { const p = F(e > 0 ? u : 1 - u, v), n = F(min(1, (e > 0 ? u : 1 - u) + 0.03), v).sub(F(max(0, (e > 0 ? u : 1 - u) - 0.03), v)).cross(F(u, min(1, v + 0.03)).sub(F(u, max(0, v - 0.03)))).normalize(); if (n.z < 0) n.negate(); p.addScaledVector(n, e * 0.0005); return { at: p.toArray(), n: n.multiplyScalar(e).toArray(), g: e > 0 ? 1 : 0.72 }; }, { ...M, b: w, rep: [1, 1] }); }
}

/** js/people.js lends what is in H: { D, W, lathe, tor, sph, cyl, tube, box, rbox, disc, spectacles }. */
export const vestidos = H => ({
  // La abuela, Esperanza Bravo's: a brown coat of the Corte Inglés of 1988, a dotted headscarf, glasses as thick as the bottom of a glass
  abuela(K) { const { W, tor } = H, y = v => K.y(v); panuelo(K, H, { c: 0xffffff, t: 'lunares', rep: [6, 4] }); H.spectacles(K, 0x5a3218, null, { s: 1.16 }); void W; void tor; void y; },
});
