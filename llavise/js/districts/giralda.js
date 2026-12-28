// La Giralda of Sevilla de Abajo: a tower that goes down. The Patio de los Naranjos of Below is on top (y 45); thirty-five
// ramps wind round a hollow core, 2 m of drop each, to a terrace (y -25) where the belfry stands. "Arriba" is at the bottom.
//
// Flight j (0..34) runs from landing j down to landing j + 1; Y(j) = 45 - 2j. Seen from above the way down goes clockwise:
// flight 0 is on the west side, then north, east, south. Part space is U2's: a flight climbs towards -Z with the core at -X.
// Three stretches, in the order the real tower was built: Roman stones at the head, the Almohad shaft, the belfry of 1568.
import * as THREE from 'three';
import { stall, clutter, wallRun } from './lib.js';
import { rng } from '../core.js';

export const TOP = 45, RISE = 2, LEN = 9, WID = 3, FLIGHTS = 35;
export const Y = j => TOP - RISE * j;
const W = WID / 2, C = LEN / 2 + W, K = RISE / LEN, S = Math.hypot(RISE, LEN), PITCH = Math.atan2(RISE, LEN), T = 0.4, H = 3.5, RAD = Math.PI / 180;
const COLD = 0xeaf0ff, v = (x, y, z) => new THREE.Vector3(x, y, z);
export const ROT = j => [180, 90, 0, -90][((j % 4) + 4) % 4];
const SIDE = [[-C, 0], [0, -C], [C, 0], [0, C]];
/** A point of landing j given in its own frame (+Z looks down flight j, -X looks up flight j - 1). */
export const at = (j, lx, lz, dy = 0) => { const a = ROT(j) * RAD, [sx, sz] = SIDE[((j % 4) + 4) % 4], cx = sx - Math.sin(a) * C, cz = sz - Math.cos(a) * C; return [cx + lx * Math.cos(a) + lz * Math.sin(a), Y(j) + dy, cz - lx * Math.sin(a) + lz * Math.cos(a)]; };
/** A point of flight j: s metres down it from landing j, across towards the core (-) or the outer wall (+). */
export const on = (j, s, across = 0) => { const p = at(j, across, W + s); p[1] = Y(j) - s * K; return p; };

// ---------- a small geometry collector for the pieces the kits do not have ----------
class Part {
  constructor(M) { this.M = M; this.g = {}; this.col = []; this.lights = []; this.anchors = {}; this.kids = []; }
  put(mat, geo, m4) { let g = geo.index ? geo.toNonIndexed() : geo; if (m4) g.applyMatrix4(m4); const b = this.g[mat] ??= { p: [], n: [], t: [] }; for (const [k, a] of [['p', 'position'], ['n', 'normal'], ['t', 'uv']]) for (const q of g.attributes[a].array) b[k].push(q); return this; }
  quad(mat, a, b, c, d) { const n = b.clone().sub(a).cross(d.clone().sub(a)).normalize(), t = Math.abs(n.y) > 0.95 ? v(1, 0, 0) : v(n.z, 0, -n.x).normalize(), bt = n.clone().cross(t), q = this.g[mat] ??= { p: [], n: [], t: [] };
    for (const p of [a, b, c, a, c, d]) { q.p.push(p.x, p.y, p.z); q.n.push(n.x, n.y, n.z); q.t.push(p.dot(t), p.dot(bt)); } return this; }
  /** Box by centre. rx tilts it about X (for things that lie along a ramp). */
  box(mat, sx, sy, sz, x, y, z, { rx = 0, ry = 0, solid = false, nav = true } = {}) {
    const g = new THREE.BoxGeometry(sx, sy, sz), u = g.attributes.uv, n = g.attributes.normal, p = g.attributes.position;
    for (let i = 0; i < u.count; i++) { if (Math.abs(n.getX(i)) > 0.5) u.setXY(i, p.getZ(i), p.getY(i)); else if (Math.abs(n.getY(i)) > 0.5) u.setXY(i, p.getX(i), p.getZ(i)); else u.setXY(i, p.getX(i), p.getY(i)); }
    this.put(mat, g, new THREE.Matrix4().compose(v(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, 0, 'YXZ')), v(1, 1, 1)));
    if (solid) this.solid(sx, sy, sz, x, y, z, { rx, ry, nav }); return this; }
  solid(sx, sy, sz, x, y, z, { rx = 0, ry = 0, nav = true } = {}) { this.col.push({ type: 'box', size: [sx, sy, sz], pos: [x, y, z], rotY: ry, rot: rx ? [rx, 0, 0] : undefined, nav }); return this; }
  /** A wall cut from an outline with holes. o is its corner; along: 'z' runs it towards -Z and thickens towards +X, 'x' runs it towards -X and thickens towards -Z. */
  wall(mat, pts, holes, o, along = 'z', depth = T) {
    const s = new THREE.Shape(pts.map(p => new THREE.Vector2(...p))); for (const h of holes) s.holes.push(new THREE.Path(h.map(p => new THREE.Vector2(...p))));
    const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false }), m = new THREE.Matrix4();
    if (along === 'z') m.makeBasis(v(0, 0, -1), v(0, 1, 0), v(1, 0, 0)); else m.makeBasis(v(-1, 0, 0), v(0, 1, 0), v(0, 0, -1)); m.setPosition(...o); this.put(mat, g, m); return m; }
  /** Alternating brick and lime voussoirs round an arch, on both faces of a wall made by wall(). */
  ring(m, x, y, r, depth = T, n = 11, t = 0.2) { for (let i = 0; i < n; i++) for (const f of [0, 1]) { const a = Math.PI * i / n, b = Math.PI * (i + 1) / n, z = f ? depth + 0.015 : -0.015, P = (q, R) => v(x + Math.cos(q) * R, y + Math.sin(q) * R, z).applyMatrix4(m), c = [P(a, r), P(a, r + t), P(b, r + t), P(b, r)]; if (!f) c.reverse(); this.quad(i % 2 ? 'cal' : 'almagra', ...c); } }
  lamp(x, y, z, o = {}) { this.lights.push({ pos: [x, y, z], color: 0xffb45e, intensity: 0.8, range: 7, ...o }); }
  done(name) { const G = new THREE.Group(); G.name = name; for (const mat in this.g) { const q = this.g[mat], b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(q.p, 3)); b.setAttribute('normal', new THREE.Float32BufferAttribute(q.n, 3)); b.setAttribute('uv', new THREE.Float32BufferAttribute(q.t, 2)); const m = new THREE.Mesh(b, this.M[mat]); m.name = name + '_' + mat; G.add(m); }
    for (const k of this.kids) G.add(k); Object.assign(G.userData, { colliders: this.col, lights: this.lights, anchors: this.anchors }); return G; }
}
/** Outline of an arched opening: from u0 to u1, its sill following slope k from height s, springing at y. */
const arch = (u0, u1, s0, s1, y, seg = 12) => { const r = (u1 - u0) / 2, c = (u0 + u1) / 2, o = [[u0, s0], [u1, s1]]; for (let i = 0; i <= seg; i++) { const a = Math.PI * i / seg; o.push([c + Math.cos(a) * r, y + Math.sin(a) * r]); } return o; };

// ---------- ramps ----------
/** The two faces of the tower beside flight j that its own walls do not make: into the core and to the outside, between this turn and the one above. */
function faces(p, own) { for (const [x, s] of [[-W - T, -1], [W + T, 1]]) for (const [a, b] of own ? [[-0.4, 0], [H + 0.1, 4 * RISE - 0.4]] : [[-0.4, 4 * RISE - 0.4]]) { const e = s < 0 ? T : 0, q = [v(x, a + e * K, -e), v(x, a + RISE - e * K, -LEN + e), v(x, b + RISE - e * K, -LEN + e), v(x, b + e * K, -e)]; if (s < 0) q.reverse(); p.quad('ladrillo', ...q); } }

/** A ramp of our own: timber ceiling, and an arcade looking into the core. mid 'gap' leaves the middle bay open to the floor; 'broken' has lost its middle. */
function openFlight(M, { mid = null, broken = false, lamp = null } = {}) {
  const p = new Part(M), y = u => u * K, tilt = { rx: PITCH }, seg = broken ? [[0, 2.3], [6.9, 9]] : [[0, 9]];
  for (const [a, b] of seg) { const c = (a + b) / 2, l = (b - a) * S / LEN; p.box('ladrillo', WID, 0.3, l, 0, y(c) - 0.15 * Math.cos(PITCH), -c - 0.15 * Math.sin(PITCH), { ...tilt, solid: true });
    for (let u = a + 0.4; u < b; u += 0.75) p.box('piedra', WID - 0.3, 0.05, 0.1, 0, y(u) + 0.01, -u, tilt); }
  // outer wall, ceiling
  p.wall('ladrillo', [[0, -0.1], [LEN, RISE - 0.1], [LEN, RISE + H + 0.1], [0, H + 0.1]], [], [W, 0, 0]); p.solid(T, H + RISE + 1, LEN, W + T / 2, (H + RISE) / 2, -LEN / 2);
  p.quad('madera', v(-W, H, 0), v(W, H, 0), v(W, H + RISE, -LEN), v(-W, H + RISE, -LEN)); p.solid(WID, 0.2, S, 0, H + 0.1 + RISE / 2, -LEN / 2, { rx: PITCH, nav: false });
  for (let u = 0.5; u < LEN; u += 1.0) p.box('madera', WID, 0.24, 0.18, 0, y(u) + H - 0.12, -u, tilt);
  p.box('piedra', 0.12, 0.3, S, W - 0.06, RISE / 2 + 0.15, -LEN / 2, tilt);
  // the arcade on the core
  const bays = [[0.55, 2.95], [3.3, 5.7], [6.05, 8.45]], holes = bays.map(([a, b], i) => { const s = (i === 1 && mid === 'gap') || broken ? -0.02 : 1.02; return arch(a, b, y(a) + s, y(b) + s, y((a + b) / 2) + 1.85); });
  const m = p.wall('ladrillo', [[0, -0.1], [LEN, RISE - 0.1], [LEN, RISE + H + 0.1], [0, H + 0.1]], holes, [-W - T, 0, 0]);
  bays.forEach(([a, b]) => p.ring(m, (a + b) / 2, y((a + b) / 2) + 1.85, 1.2));
  for (const u of [0.27, 3.12, 5.88, 8.72]) p.solid(T, H + 0.4, u === 0.27 || u === 8.72 ? 0.56 : 0.35, -W - T / 2, y(u) + H / 2, -u);
  const rail = broken ? [] : mid === 'gap' ? [[0, 3.3], [5.7, 9]] : [[0, 9]];
  for (const [a, b] of rail) { const c = (a + b) / 2, l = (b - a) * S / LEN; p.solid(T, 1.05, l, -W - T / 2, y(c) + 0.52, -c, tilt); p.box('piedra', T + 0.12, 0.09, l, -W - T / 2, y(c) + 1.05, -c, tilt); }
  if (mid === 'gap') p.solid(T + 0.1, 0.3, 2.5, -W - T / 2, y(4.5) - 0.15, -4.5, tilt);
  if (broken) { const r = rng(4); for (const [u, n] of [[1.9, 7], [7.3, 7]]) for (let i = 0; i < n; i++) { const s = r.range(0.14, 0.4); p.box('ladrillo', s, s * 0.6, s * 0.8, r.range(-1.3, 1.3), y(u) + s * 0.25, -u + r.range(-0.5, 0.5), { ry: r() * 3, rx: r() * 0.6 }); }
    for (const x of [-0.8, 0.5]) p.box('madera', 0.16, 0.16, 1.9, x, y(2.6) - 0.35, -2.7, { rx: -0.5 }); }
  if (lamp) p.lamp(W - 0.45, y(4.5) + 2.1, -4.5, lamp);
  faces(p, true); return p.done('openFlight');
}
/** U2's ramp with its lantern out (the Office put them out) and its two outer faces. */
function closedFlight(w, { warm = false, h = 4 * RISE } = {}) {
  const part = w.eng.U2.rampFlight({ w: WID, len: LEN, rise: RISE }), p = new Part(w.M); faces(p, false); part.add(p.done('face'));
  if (!warm) { part.traverse(o => { if (o.isMesh && o.name.endsWith('_vidrio')) o.material = w.M.negro; }); part.userData.lights = part.userData.lights.filter(l => l.color === 0x9db8ff).map(l => ({ ...l, intensity: 0.22, range: 4 })); }
  return part;
}

// ---------- landings ----------
/** sides: right (+X) and far (-Z), each 'wall' | 'door' (into a room built with room()) | 'mirador' (a wide arch over the city, with a parapet). */
function openLanding(w, { right = 'wall', far = 'wall', lamp = 'cold' } = {}) {
  const p = new Part(w.M), out = [[0, -0.1], [WID, -0.1], [WID, H + 0.1], [0, H + 0.1]];
  p.box('ladrillo', WID, 0.3, WID, 0, -0.15, 0, { solid: true }); for (const s of [-1, 1]) { p.box('piedra', WID - 0.5, 0.02, 0.1, 0, 0.005, s * 1.2); p.box('piedra', 0.1, 0.02, WID - 0.5, s * 1.2, 0.005, 0); }
  p.quad('ladrillo', v(-W, H, W), v(W, H, W), v(W, H, -W), v(-W, H, -W)); p.solid(WID, 0.2, WID, 0, H + 0.12, 0, { nav: false }); for (const s of [-0.75, 0.75]) { p.box('madera', WID, 0.2, 0.2, 0, H - 0.1, s); p.box('madera', 0.2, 0.26, WID, s, H - 0.13, 0); }
  for (const [kind, along, o] of [[right, 'z', [W, 0, W]], [far, 'x', [W, 0, -W]]]) {
    const dc = along === 'z' ? 2.1 : 0.9, holes = kind === 'door' ? [arch(dc - 0.75, dc + 0.75, -0.02, -0.02, 1.75)] : kind === 'mirador' ? [arch(0.4, 2.6, 0.98, 0.98, 1.95, 16)] : [], m = p.wall('ladrillo', out, holes, o, along);
    if (kind === 'door') p.ring(m, dc, 1.75, 0.75, T, 9, 0.2); if (kind === 'mirador') p.ring(m, 1.5, 1.95, 1.1, T, 15, 0.24);
    const solid = (a, b, y0, y1) => { const c = (a + b) / 2; if (along === 'z') p.solid(T, y1 - y0, b - a, W + T / 2, (y0 + y1) / 2, W - c); else p.solid(b - a, y1 - y0, T, W - c, (y0 + y1) / 2, -W - T / 2); };
    if (kind === 'wall') solid(0, WID, 0, H); else if (kind === 'door') { solid(0, dc - 0.75, 0, H); solid(dc + 0.75, WID, 0, H); solid(dc - 0.75, dc + 0.75, 2.55, H); } else { solid(0, WID, 0, 1.03); solid(0, 0.4, 1, H); solid(2.6, WID, 1, H); if (along === 'z') p.box('piedra', T + 0.16, 0.1, 2.3, W + T / 2, 1.0, 0); else p.box('piedra', 2.3, 0.1, T + 0.16, 0, 1.0, -W - T / 2); }
  }
  p.box('ladrillo', T, H + 0.1, T, -W - T / 2, H / 2, W + T / 2, { solid: true }); p.box('ladrillo', T, H + 0.1, T, W + T / 2, H / 2, -W - T / 2, { solid: true });
  corner(p, true); if (lamp) { p.lamp(W - 0.4, 2.0, W - 0.4, { color: lamp === 'cold' ? COLD : 0xffb45e, intensity: 0.55, range: 6 }); lantern(p, W - 0.4, 2.0, W - 0.4, lamp); }
  return p.done('openLanding');
}
/** The tower's outside at a corner, above (and, for U2's landings, beside) the landing. */
function corner(p, own) { const o = W + T, a = own ? H + 0.1 : -0.4, b = 4 * RISE - 0.4; for (const [lo, hi] of own ? [[-0.4, -0.1], [a, b]] : [[a, b]]) { p.quad('ladrillo', v(o, lo, W), v(o, lo, -o), v(o, hi, -o), v(o, hi, W)); p.quad('ladrillo', v(o, lo, -o), v(-W, lo, -o), v(-W, hi, -o), v(o, hi, -o)); p.box('piedra', T + 0.1, 0.22, WID + T + 0.1, o - T / 2 + 0.06, b - 0.2, -T / 2); p.box('piedra', WID + T + 0.1, 0.22, T + 0.1, T / 2, b - 0.2, -o + T / 2 - 0.06); }
  if (!own) p.quad('ladrillo', v(-W - T, 0, W + T), v(-W, 0, W + T), v(-W, 0.1, W + T), v(-W - T, 0.1, W + T)); }
/** A small hanging lantern: iron and glass. */
function lantern(p, x, y, z, kind = 'cold') { p.box('hierro', 0.2, 0.03, 0.2, x, y - 0.2, z); p.box('hierro', 0.22, 0.04, 0.22, x, y + 0.17, z); p.box('hierro', 0.12, 0.08, 0.12, x, y + 0.22, z); p.box('hierro', 0.015, H - y - 0.2, 0.015, x, (H + y + 0.2) / 2, z); for (const a of [-1, 1]) for (const b of [-1, 1]) p.box('hierro', 0.015, 0.36, 0.015, x + a * 0.09, y - 0.01, z + b * 0.09); p.box(kind === 'cold' ? 'vidrioFrio' : 'vidrio', 0.15, 0.32, 0.15, x, y - 0.02, z); }

/** A room hung outside the tower beside landing j. side 'right' or 'far'. Its hidden end runs back along the ramp's wall, out of sight of the door. */
function room(w, j, side, { d = 3.6, l = 5.2, mat = 'cal' } = {}) {
  const p = new Part(w.M), x0 = W + T, t = 0.3, a = -W, b = a + l, zc = (a + b) / 2, xc = x0 + d / 2, h = 3.1;
  // built for the right side: the door is near z = -0.6, the room runs to +Z. The far side is the same room mirrored about the diagonal.
  const B = (mt, sx, sy, sz, x, y, z, k = {}) => side === 'right' ? p.box(mt, sx, sy, sz, x, y, z, k) : p.box(mt, sz, sy, sx, -z, y, -x, k);
  B('losa', d + t + T, 0.3, l + 2 * t, xc + t / 2 - T / 2, -0.152, zc, { solid: true }); B('madera', d + t, 0.2, l + 2 * t, xc + t / 2, h + 0.1, zc, { solid: true, nav: false });
  B(mat, t, h, l + 2 * t, x0 + d + t / 2, h / 2, zc, { solid: true }); B(mat, d, h, t, xc, h / 2, a - t / 2, { solid: true }); B(mat, d, h, t, xc, h / 2, b + t / 2, { solid: true });
  B('piedra', d + t + 0.2, 0.16, l + 2 * t + 0.2, xc + t / 2, h + 0.26, zc); for (const z of [a + 0.5, zc, b - 0.5]) { B('piedra', d * 0.7, 0.35, 0.3, x0 + d * 0.35, -0.47, z); B('piedra', d * 0.35, 0.35, 0.3, x0 + d * 0.17, -0.8, z); }
  for (let z = a + 0.6; z < b; z += 1.1) B('madera', d, 0.16, 0.16, xc, h - 0.08, z);
  w.add(p.done('room'), at(j, 0, 0)[0], at(j, 0, 0)[2], ROT(j), Y(j));
  return (x, z) => side === 'right' ? at(j, x0 + x, a + z) : at(j, -(a + z), -(x0 + x));      // room coordinates: x in from the door wall, z along from the door end
}

// ---------- helpers on finished parts ----------
/** Take a bite out of a finished part: triangles and colliders whose middle is inside the box go. */
function bite(part, lo, hi) {
  const inb = (x, y, z) => x > lo[0] && x < hi[0] && y > lo[1] && y < hi[1] && z > lo[2] && z < hi[2]; part.userData.colliders = part.userData.colliders.filter(c => !inb(...c.pos));
  for (const o of part.children) { if (!o.isMesh || !o.geometry.index) continue; const P = o.geometry.attributes.position, I = o.geometry.index.array, k = []; for (let i = 0; i < I.length; i += 3) { const m = f => (P[f](I[i]) + P[f](I[i + 1]) + P[f](I[i + 2])) / 3; if (!inb(m('getX'), m('getY'), m('getZ'))) k.push(I[i], I[i + 1], I[i + 2]); } o.geometry.setIndex(k); }
}
/** The iron gate across a ramp: two leaves of bars. */
function reja(M) {
  const G = new THREE.Group(), frame = new Part(M); frame.box('hierro', WID, 0.12, 0.1, 0, 2.75, 0); frame.box('piedra', 0.2, 2.8, 0.3, -W + 0.1, 1.4, 0, { solid: true, nav: false }); frame.box('piedra', 0.2, 2.8, 0.3, W - 0.1, 1.4, 0, { solid: true, nav: false }); frame.anchors.lock = [0.12, 1.1, 0.1]; const f = frame.done('reja'); G.add(...f.children); G.userData = f.userData;
  for (const s of [-1, 1]) { const p = new Part(M), n = 9, l = 1.28; for (let i = 0; i <= n; i++) p.box('hierro', 0.035, 2.6, 0.035, -s * (i * l / n + 0.02), 1.36, 0); for (const y of [0.12, 1.1, 1.3, 2.62]) p.box('hierro', l, 0.05, 0.05, -s * l / 2, y, 0); for (let i = 0; i < n; i++) p.box('hierro', 0.09, 0.09, 0.02, -s * ((i + 0.5) * l / n + 0.02), 1.2, 0); if (s > 0) p.box('bronce', 0.2, 0.3, 0.1, -l + 0.12, 1.2, 0); const g = p.done('leaf'); g.name = s < 0 ? 'leafL' : 'leafR'; g.userData = { dynamic: true }; g.position.set(s * (W - 0.21), 0, 0); G.add(g); }
  return G;
}
/** The plank stage the Office lowers bells on, hung by four ropes in the core. */
function andamio(M) { const p = new Part(M); for (let i = 0; i < 9; i++) p.box(i % 3 ? 'madera' : 'maderaClara', 7.9, 0.09, 0.27, 0, -0.045, (i - 4) * 0.29); for (const x of [-3.4, 0, 3.4]) p.box('madera', 0.18, 0.16, 2.7, x, -0.17, 0); for (const x of [-3.2, 3.2]) for (const z of [-1.2, 1.2]) p.box('cuerda', 0.05, 30, 0.05, x, 15, z); for (const z of [-1.24, 1.24]) p.box('cuerda', 6.4, 0.04, 0.04, 0, 0.95, z); const g = p.done('andamio'); g.traverse(o => { if (o.isMesh) o.castShadow = false; }); return g; }
/** A bell of the parishes, wrapped by the Office and labelled. */
function wrapped(M, r = 0.4) { const p = new Part(M), rows = [[1.05, 0], [1.02, 0.12], [0.8, 0.5], [0.72, 1.0], [0.6, 1.35], [0.25, 1.55], [0, 1.58]].map(([a, b]) => new THREE.Vector2(a * r, b * r)); p.put('negro', new THREE.LatheGeometry(rows, 14)); for (const y of [0.45, 1.1]) p.put('cuerda', new THREE.TorusGeometry(r * (y < 1 ? 0.84 : 0.71), 0.018, 5, 14), new THREE.Matrix4().makeRotationX(Math.PI / 2).setPosition(0, y * r, 0)); p.box('cal', 0.12, 0.09, 0.01, 0, r * 0.75, r * 0.82); p.solid(r * 1.6, r * 1.5, r * 1.6, 0, r * 0.75, 0); return p.done('wrapped'); }

/** The city of Below round the shaft: terraces of houses on the far walls of the hollow, with their lit windows. */
function city(w) {
  const p = new Part(w.M), r = rng(91), TAU = Math.PI * 2;
  for (let ring = 0; ring < 9; ring++) {
    const y0 = -58 + ring * 11 + r.range(-2, 2), R = 74 - Math.abs(ring - 4) * 2.2, n = 22;
    for (let i = 0; i < n; i++) {
      const a = (i + r()) / n * TAU, h = r.range(5, 10), ww = r.range(6, 11), d = 6, R1 = R + r.range(-7, 5), x = Math.cos(a) * R1, z = Math.sin(a) * R1, ry = Math.atan2(-x, -z), y = y0 + r.range(-2.5, 2.5), f = v(Math.sin(ry), 0, Math.cos(ry)), s = v(f.z, 0, -f.x), c = v(x, y, z);
      p.box(r.pick(['cal', 'albero', 'almagra', 'cal', 'piedra']), ww, h, d, x, y + h / 2, z, { ry }); p.box('piedraHumeda', ww + 3, 3.5, d + 6, x, y - 1.75, z, { ry }); if (r() < 0.6) p.box('teja', ww + 0.6, 0.5, d + 0.6, x, y + h + 0.2, z, { ry });
      for (let k = 0; k < 6; k++) if (r() < 0.42) { const u = (k % 3 - 1) * ww * 0.3, q = 1.6 + Math.floor(k / 3) * 2.6, o = c.clone().addScaledVector(f, d / 2 + 0.05).addScaledVector(s, u).setY(y + q), A = (du, dv) => o.clone().addScaledVector(s, du * 0.42).setY(o.y + dv * 0.7); p.quad(r() < 0.12 ? 'vidrioFrio' : 'llama', A(-1, -1), A(1, -1), A(1, 1), A(-1, 1)); }
      if (r() < 0.09) { p.box('ladrillo', 3, 15, 3, x, y + 7, z, { ry }); p.box('azulejoB', 2, 3, 2, x, y + 16, z, { ry }); }
    }
  }
  for (const [a, y] of [[0.5, -20], [2.3, 4], [3.9, -34], [5.3, -8]]) p.box('piedraHumeda', 60, 1.4, 4, Math.cos(a) * 66, y, Math.sin(a) * 66, { ry: a + 1.1 });
  return p.done('city');
}

export default {
  id: 'giralda', name: 'La Giralda', music: 'giralda', room: 0.55,
  build(w) {
    const { U, P } = w, U2 = w.eng.U2, M = w.M;
    w.mood('below', { fogDensity: 0.013 }); w.surface = 'step_stone';
    if (!M.vidrioFrio) { M.vidrioFrio = M.vidrio.clone(); M.vidrioFrio.name = 'vidrioFrio'; M.vidrioFrio.emissive = new THREE.Color(COLD); if (M.vidrioFrio.color) M.vidrioFrio.color.set(0xf4f8ff); }

    // ================= the shaft =================
    const OPEN = { 2: {}, 7: {}, 8: {}, 10: {}, 13: {}, 14: { mid: 'gap' }, 15: { broken: true }, 16: { mid: 'gap' }, 21: {}, 25: {}, 29: {}, 32: {} }, WARM = new Set([0, 1, 11, 12, 17, 18, 19, 26, 33, 34]);
    for (let j = 0; j < FLIGHTS; j++) { const [x, y, z] = on(j, LEN); w.add(OPEN[j] ? openFlight(M, { ...OPEN[j], lamp: [14, 16].includes(j) ? { intensity: 0.7, range: 7 } : null }) : closedFlight(w, { warm: WARM.has(j) }), x, z, ROT(j), y);
      w.point('f' + j, ...[0, 2].map(i => on(j, LEN / 2)[i]), on(j, LEN / 2)[1], ROT(j)); }
    const LAND = { 0: {}, 1: { far: 'mirador', lamp: 'warm' }, 3: { far: 'door' }, 6: { right: 'mirador' }, 8: { right: 'door' }, 10: { right: 'door' }, 14: { right: 'door', lamp: 'warm' }, 15: {}, 16: { lamp: null }, 18: { right: 'mirador', lamp: 'warm' }, 19: { far: 'door', lamp: 'warm' }, 22: { right: 'door' }, 24: { right: 'door' }, 26: { far: 'mirador', lamp: 'warm' }, 30: { right: 'door' }, 34: { far: 'mirador' }, 35: {} };
    for (let j = 0; j <= FLIGHTS; j++) {
      const [x, y, z] = at(j, 0, 0); let part = null;
      if (LAND[j]) part = openLanding(w, LAND[j]);
      else { part = U2.rampLanding({ w: WID }); const p = new Part(M); corner(p, false); part.add(p.done('corner')); for (const l of part.userData.lights) Object.assign(l, { color: COLD, intensity: Math.min(l.intensity ?? 1, 0.55) }); part.traverse(o => { if (o.isMesh && o.name.endsWith('_vidrio')) o.material = M.vidrioFrio; }); }
      w.add(part, x, z, ROT(j), y); w.point('l' + j, x, z, y, ROT(j));
    }
    // rooms that hang outside the shaft: places to stand in the dark
    const R = {}; for (const [j, side, o] of [[3, 'far', {}], [8, 'right', {}], [10, 'right', {}], [14, 'right', { d: 5.4, l: 7.5, mat: 'ladrillo' }], [19, 'far', {}], [22, 'right', {}], [24, 'right', {}], [30, 'right', {}]]) { const r = R[j] = room(w, j, side, o); const a = r(1.7, 4.2), b = r(1.6, 1); w.point('r' + j, a[0], a[2], a[1], ROT(j)); w.point('r' + j + 'in', b[0], b[2], b[1], ROT(j)); }
    const put = (part, j, x, z, rot = 0, y = 0) => { const q = R[j](x, z); return w.add(part, q[0], q[2], ROT(j) + rot, q[1] + y); };
    for (const [j, x, z] of [[3, 3, 1], [8, 3, 4.6], [10, 2.9, 0.7], [22, 3, 4.6], [24, 3, 0.8], [30, 3, 4.6]]) { put(P.caja({ seed: j }), j, x, z, j * 31); put(P.caja({ seed: j + 1 }), j, x - 0.15, z, j * 57, 0.42); }
    put(P.cantaro({ kind: 'tinaja', seed: 3 }), 22, 3, 0.7); put(P.barril({ seed: 2 }), 8, 3, 0.7); put(P.silla({ seed: 5 }), 30, 2.9, 1, 200);
    // the store of wrapped bells
    for (const [x, z, r] of [[4.6, 1.2, 0.62], [4.7, 2.8, 0.5], [4.5, 4.3, 0.7], [3.1, 6.7, 0.46], [1.8, 6.8, 0.38], [0.8, 6.7, 0.44], [4.6, 6.4, 0.6], [3.4, 5.6, 0.3]]) put(wrapped(M, r), 14, x, z, x * 80);
    for (const l of put(P.farol({ kind: 'hanging' }), 14, 2.6, 3.8, 0, 3.05).lights) l.intensity = 0.28; put(P.mesa({}), 14, 0.8, 4.6, 90); for (const l of put(P.vela({ n: 4, seed: 3 }), 14, 0.8, 4.5, 0, 0.76).lights) l.intensity = 0.25; { const a = R[14](1.9, 4.6), b = R[14](2.6, 2.6); w.point('hamete', a[0], a[2], a[1], ROT(14) + 200); w.point('store', b[0], b[2], b[1], ROT(14)); const c1 = R[14](0.7, 2.8), c2 = R[14](0.75, 5.7); w.point('carga1', c1[0], c1[2], c1[1]); w.point('carga2', c2[0], c2[2], c2[1]); }
    const cargas = ['carga1', 'carga2'].map(n => { const q = w.points[n], g = wrapped(M, 0.3); g.userData.colliders = []; const G = new THREE.Group(); G.add(...g.children); G.position.copy(q); w.root.add(G); return G; });
    // the optional locked cupboard, in the room off landing 19
    { const p = new Part(M), sx = z => -(W + T + z), al = 4.25 - W; for (const [a, b] of [[0, 1.15], [2.25, 3.6]]) p.box('cal', 0.75, 3.1, b - a, -(al + 0.4), 1.55, sx((a + b) / 2), { solid: true }); p.box('cal', 0.75, 1, 1.1, -(al + 0.4), 2.6, sx(1.7), { solid: true }); for (const y of [0.5, 1.1, 1.6]) p.box('madera', 0.5, 0.05, 1.1, -(al + 0.5), y, sx(1.7)); w.add(p.done('alacena'), at(19, 0, 0)[0], at(19, 0, 0)[2], ROT(19), Y(19));
      const q = R[19](1.7, 4.3), r = ROT(19); w.door('alacena', w.K.door({ w: 1.1, h: 2.1, kind: 'studded' }), q[0], q[2], r + 90, { y: q[1], locked: true, pins: 4, kind: 'plata', title: 'La alacena del aparejaor', duende: 8 }); }
    // the gate across flight 20
    { const q = on(20, 0.25); w.door('reja', reja(M), q[0], q[2], ROT(20) + 180, { y: q[1], locked: true, script: true, pins: 4, kind: 'bronce', title: 'La reja de la rampa veintiuna', swing: 1.45 }); }
    // the stage in the core
    const stage = andamio(M), box = { y: Y(14) - 1 - 0.0 }; stage.position.set(0, box.y, 0); w.root.add(stage);
    for (const y of [Y(6) + 3, Y(28)]) { w.box('madera', [8.4, 0.3, 0.3], [0, y, -3.2], 0, { collide: false }); w.box('madera', [0.3, 0.3, 8.4], [3.2, y - 0.3, 0], 0, { collide: false }); }
    w.box('madera', [8.6, 0.35, 0.35], [0, TOP + 0.6, 0], 0, { collide: false }); w.box('piedraHumeda', [8.6, 0.4, 8.6], [0, Y(35) - 0.2, 0], 0); w.box('piedra', [9, 0.4, 9], [0, TOP + 5.2, 0], 0, { nav: false });
    w.lamp([0, Y(35) + 3, 0], { color: 0x9db8ff, intensity: 0.6, range: 9 });

    // ================= the head of the tower: a gallery at y 45 along the south side, open to the core =================
    const y0 = TOP, x0 = -4.5, x1 = 7.5; w.ground('losa', x0, 4.5, x1, 7.9, y0);
    w.box('ladrillo', [x1 - x0, 1.05, T], [(x0 + x1) / 2, y0 + 0.52, 4.3]); w.box('piedra', [x1 - x0, 0.1, T + 0.12], [(x0 + x1) / 2, y0 + 1.08, 4.3], 0, { collide: false });
    for (const x of [-4.3, -1.5, 1.4, 4.3]) w.add(U.column({ h: 3.2, kind: 'roman' }), x, 4.3, 0, y0 + 1.1);
    w.box('piedra', [T, 4.6, 3.8], [x1 + 0.2, y0 + 2.3, 6.1]); w.box('madera', [16.6, 0.3, 4.2], [0, y0 + 4.5, 6.2], 0, { nav: false }); w.box('piedra', [12.8, 5, 0.4], [1.9, y0 + 2.2, -4.4], 0, { nav: false }); w.box('piedra', [0.4, 5, 9], [-4.4, y0 + 2.2, 0], 0, { nav: false }); w.box('piedra', [0.4, 5, 9], [4.4, y0 + 2.2, 0], 0, { nav: false });
    w.box('piedra', [3, 5, 0.4], [6, y0 + 2.2, 4.3], 0, { nav: false });
    w.add(P.farol({ kind: 'wall' }), 5.5, 7.86, 180, y0 + 2.5); w.point('brocal', 0.4, 5.4, y0, 180); w.point('galeria', 0, 6.1, y0, -90);

    // ================= the Patio de los Naranjos =================
    const pz0 = 8.3, pz1 = 40, px = 17, gy = y0; w.ground('losa', -px - 0.5, pz0 - 0.4, px + 0.5, pz1 + 0.5, gy); w.box('piedraHumeda', [2 * px + 12, 1.1, pz1 - pz0 + 8], [0, gy - 1.06, (pz0 + pz1) / 2 + 3.6], 0, { collide: false });
    // north: the wall of the church and the tower's door, its first courses made of Roman stones
    const dx = 2.2, W0 = (a, b, mat = 'ladrillo') => { w.box(mat, [b - a, 13, 0.8], [(a + b) / 2, gy + 6.5, pz0]); w.box('piedra', [b - a, 2.2, 0.95], [(a + b) / 2, gy + 1.1, pz0], 0, { collide: false }); }; W0(-px - 1, dx - 0.95); W0(dx + 0.95, px + 1); w.box('ladrillo', [1.9, 10.3, 0.8], [dx, gy + 7.85, pz0]);
    w.door('torre', w.K.door({ w: 1.9, h: 2.7, kind: 'studded', frame: 'piedra' }), dx, pz0 + 0.12, 0, { y: gy, locked: true, script: true, pins: 3, kind: 'hierro', title: 'La puerta de la torre' }); w.add(U.arch({ span: 3, h: 4.6, kind: 'horseshoe', mat: 'albero' }), dx, pz0 + 0.55, 0, gy);
    for (const x of [-13, -8, -3, 8, 13]) { w.box('piedra', [1.1, 9, 0.9], [x, gy + 4.5, pz0 + 0.6]); w.box('piedra', [0.7, 2.6, 0.7], [x, gy + 10.2, pz0 + 0.6], 0, { collide: false }); }
    w.add(P.placa({ text: 'Giralda de Abajo' }), dx + 2.6, pz0 + 0.45, 0, gy + 2.3);
    // east and west: horseshoe arcades with a dark walk behind; south: the way they came in, shut
    for (const s of [-1, 1]) { for (const c of [15.2, 28.4]) w.add(U.arcade({ bays: 4, span: 2.8, h: 4.4, kind: 'horseshoe' }), s * (px - 2.6), c + 2.4, -s * 90, gy); w.box('albero', [0.8, 11, pz1 - pz0 + 2], [s * (px + 0.4), gy + 5.5, (pz0 + pz1) / 2]); w.box('teja', [3.4, 0.3, pz1 - pz0], [s * (px - 1.3), gy + 5.4, (pz0 + pz1) / 2], 0, { tilt: [0, s * 0.18], nav: false }); }
    w.box('albero', [2 * px + 2, 11, 0.8], [0, gy + 5.5, pz1 + 0.4]); w.add(U.arch({ span: 3.6, h: 5.6, kind: 'horseshoe', mat: 'piedra' }), 0, pz1 - 0.15, 180, gy); w.box('madera', [3.6, 5, 0.2], [0, gy + 2.5, pz1 - 0.05]);
    w.add(U.rootsCeiling({ w: 48, d: 46, y: 15, seed: 19, grates: 4 }), 0, 24, 0, gy); w.box('piedraHumeda', [44, 0.6, 14], [0, gy + 13.2, 2], 0, { nav: false });
    // trees in rows, with the little channels that water them; the fountain in the middle
    for (const z of [15, 21, 30, 36]) { w.box('piedra', [24, 0.02, 0.26], [0, gy + 0.006, z], 0, { collide: false }); w.water(-12, z - 0.09, 12, z + 0.09, gy + 0.024); for (const x of [-10, -5, 5, 10]) { if (x === -10 && z === 30) continue; w.box('barro', [1.3, 0.05, 1.3], [x, gy + 0.012, z], 0, { collide: false }); w.add(P.naranjo({ seed: Math.abs(x * 3 + z), h: 4 + (z % 4) * 0.25 }), x, z, x * 40 + z * 17, gy); } }
    w.add(U.fountain({ kind: 'patio' }), 0, 25.5, 0, gy);
    for (const [x, z] of [[-7.5, 18], [7.5, 18], [-7.5, 33], [7.5, 33]]) { w.add(P.farol({ kind: 'post2' }), x, z, 0, gy); w.lamp([x, gy + 3.1, z], { intensity: 1, range: 13 }); }
    for (const [x, s] of [[-1.2, 1], [5.6, 1]]) w.add(P.farol({ kind: 'wall' }), x, pz0 + 0.5, 0, gy + 3); for (const z of [14, 26, 37]) for (const s of [-1, 1]) w.add(P.farol({ kind: 'wall' }), s * px, z, -s * 90, gy + 3);
    stall(w, 'perdidos', -9.6, 30.4, 90);
    w.point('start', 1.2, 37.4, gy, 180); w.point('fuente', 1.8, 28.4, gy, 180); w.point('quinto', dx - 1.7, pz0 + 2.4, gy, 20); w.point('torreFuera', dx, pz0 + 2.2, gy, 180); w.point('torreDentro', dx, pz0 - 1.6, gy, 180); w.point('paqui', -10.7, 30.4, gy, 90);
    w.folk(5, -8, 12, 8, 37, { y: gy, speed: 0.9 });
    w.door('capilla', w.K.door({ w: 1.2, h: 2.3, kind: 'plank' }), px - 0.15, 36.2, -90, { y: gy, locked: true, pins: 3, kind: 'bronce', title: 'El cuarto de los cubos', duende: 5 });

    // ================= the terrace at the foot, and the belfry =================
    const by = Y(35), bz = 25, tx = 17, tz0 = 8.3, tz1 = 42;
    w.ground('losa', -4.5 - WID, 4.5, 4.5, 7.5, by); w.box('piedra', [12.4, 0.3, 3.4], [-1.5, by + 3.7, 6], 0, { nav: false }); w.box('ladrillo', [9.4, 3.8, 0.4], [-0.2, by + 1.8, 4.3], 0); w.box('ladrillo', [0.4, 3.8, 3.8], [-7.7, by + 1.8, 6], 0);
    { const W1 = (a, b) => w.box('ladrillo', [b - a, 3.9, 0.5], [(a + b) / 2, by + 1.85, 7.7]); W1(-7.9, -2.9); W1(-0.9, 4.5); w.add(U.arch({ span: 2, h: 3.4, kind: 'horseshoe', mat: 'albero' }), -1.9, 7.8, 0, by); w.box('ladrillo', [2, 0.6, 0.5], [-1.9, by + 3.5, 7.7], 0); }
    w.add(P.farol({ kind: 'wall' }), -5.5, 7.42, 180, by + 2.5);
    w.ground('losa', -tx, 7.4, tx, tz1, by); w.box('piedraHumeda', [2 * tx + 1.5, 2.5, tz1 - 7 + 1], [0, by - 1.8, (7 + tz1) / 2 + 0.3], 0, { collide: false }); w.box('piedraHumeda', [2 * tx - 8, 6, tz1 - 16], [0, by - 6, (7 + tz1) / 2], 0, { collide: false });
    const rail = (ax, az, bx, bz2) => { const L = Math.hypot(bx - ax, bz2 - az), r = Math.atan2(-(bz2 - az), bx - ax) / RAD, cx = (ax + bx) / 2, cz = (az + bz2) / 2; w.box('piedra', [L, 0.2, 0.5], [cx, by + 0.1, cz], r); w.box('marmol', [L, 0.14, 0.4], [cx, by + 1.05, cz], r, { collide: false }); w.blocker([L, 1.15, 0.4], [cx, by + 0.57, cz], r); const n = Math.round(L / 0.55); for (let i = 0; i <= n; i++) { const t = i / n, big = i % 8 === 0; w.box(big ? 'piedra' : 'marmol', big ? [0.4, 1.25, 0.4] : [0.13, 0.85, 0.13], [ax + (bx - ax) * t, by + (big ? 0.62 : 0.6), az + (bz2 - az) * t], r, { collide: false }); } };
    rail(-tx, 7.4, -tx, tz1); rail(tx, tz1, tx, 7.4); rail(-tx, tz1, tx, tz1); rail(-tx, 7.8, -7.9, 7.8); rail(7.9, 7.8, tx, 7.8);
    const bel = U2.belfry(); bite(bel, [-1.55, 0.02, -5.3], [1.55, 1.15, -4.4]); bite(bel, [-1.55, 0.02, 4.4], [1.55, 1.15, 5.3]); const B = w.add(bel, 0, bz, 0, by + 0.02);
    w.point('pivot', 0, bz, by + 1.03, 0); w.point('frente', 0, bz - 2.6, by + 0.05, 0); w.point('frenteM', 1.6, bz - 2.3, by + 0.05, 0); w.point('hatch', 2.6, bz - 2.6, by + 0.05, 0);
    for (let k = 0; k < 4; k++) { const a = B.anchor('rope' + k); w.point('rope' + k, a.x * 1 - Math.sign(a.x) * (Math.abs(a.x) > 2 ? 0.5 : 0), bz + (a.z - bz) - Math.sign(a.z - bz) * (Math.abs(a.z - bz) > 2 ? 0.5 : 0), by + 0.05, 0); }
    // the scaffold to the east bell: a long plank ramp and a stage
    { const ex = 6.5; w.ramp('madera', 1.5, 8.5, 2.6, ex, bz + 10, 0, by); w.box('madera', [1.9, 0.2, 2.9], [ex - 0.1, by + 2.5, bz + 0.1]); for (const [x, z] of [[-0.8, 1.4], [0.7, 1.4], [-0.8, -1.2], [0.7, -1.2]]) w.box('madera', [0.12, 3.6, 0.12], [ex + x, by + 1.8, bz + z], 0, { nav: false }); w.box('madera', [0.08, 0.1, 2.7], [ex + 0.75, by + 3.5, bz + 0.1], 0, { collide: false }); w.blocker([0.15, 1.2, 2.9], [ex + 0.85, by + 3.1, bz + 0.1]); w.blocker([1.9, 1.2, 0.15], [ex, by + 3.1, bz - 1.35]);
      w.box('madera', [0.1, 2.2, 0.1], [ex - 0.7, by + 1, bz + 4.4], 0, { nav: false }); w.box('madera', [0.1, 2.2, 0.1], [ex + 0.7, by + 1, bz + 4.4], 0, { nav: false }); w.point('andamio', ex, bz + 0.2, by + 2.6, -90); w.point('andamioPie', ex, bz + 10.6, by, 180); }
    // the windlass that holds the south bell down
    { const cz = bz + 12.5; w.add(U2.capstan(), -4.5, cz, 0, by); w.point('torno', -4.5, cz - 1.9, by, 0); for (let i = 0; i < 3; i++) w.box('tela', [0.7, 0.4, 0.45], [-1.6 + i * 0.5, by + 0.2 + (i % 2) * 0.3, bz + 9.2], i * 25, { nav: false }); }
    for (const [x, z] of [[-10, 14], [10, 14], [-11, 36], [11, 36]]) { w.box('hierro', [0.09, 2.5, 0.09], [x, by + 1.25, z], 0); const p = new Part(M); lantern(p, 0, 0, 0); w.add(p.done('l'), x, z, 0, by + 2.55); w.lamp([x, by + 2.5, z], { color: COLD, intensity: 0.95, range: 10 }); }
    const crate = (x, z, s) => { w.add(P.caja({ seed: s }), x, z, s * 20, by); w.add(P.caja({ seed: s + 3 }), x + 0.62, z + 0.1, s * 33, by); w.add(P.caja({ seed: s + 5 }), x + 0.3, z, s * 12, by + 0.42); w.add(P.caja({ seed: s + 6 }), x + 0.3, z, s * 12, by + 0.84); }; crate(-9, 22, 2); crate(9.8, 27, 4); crate(-6.4, 33, 6); crate(4, 13, 8);
    for (const [n, x, z] of [['t1', -10, 12], ['t2', 10, 12], ['t3', 12.5, 24], ['t4', 11, 37], ['t5', -11, 37], ['t6', -12.5, 24], ['pie', -1.9, 9.8], ['terraza', 0, 15]]) w.point(n, x, z, by, z < bz ? 0 : 180);
    w.point('abajo', -1.9, 6, by, 0); w.point('vista', 12, 12, by + 3.2);

    // ================= everything outside =================
    w.add(city(w), 0, 0, 0, 0);
    for (let i = 0; i < 6; i++) w.lamp([Math.cos(i * 1.05) * 60, -40 + i * 11, Math.sin(i * 1.05) * 60], { intensity: 0.3, range: 14 });

    // the Office has been here: edicts on the landings, tape across the tower door, seals, and a barrier on the tenth landing
    const paper = (x, y, z, rot, s) => { const e = U2.wanted?.({ stage: 4, seed: s }); if (e) w.add(e, x, z, rot, y); };
    for (const j of [2, 5, 9, 13, 20, 27, 31, 33]) { const q = at(j, -1.08, -W + 0.03, 1.55); paper(q[0], q[1], q[2], ROT(j), j); }
    paper(-0.4, gy + 1.65, pz0 + 0.5, 0, 1); w.point('edicto', -0.4, pz0 + 1.6, gy, 180); paper(-4.2, by + 1.6, 7.98, 0, 4);
    let cinta = null; const tape = U2.cordon?.({ len: 3.4 }); if (tape) { tape.traverse(o => { delete o.userData.collider; }); cinta = w.add(tape, dx, pz0 + 1.5, 0, gy); }
    { const p = new Part(M); for (const x of [-1.32, 1.32]) { p.box('madera', 0.12, 1.1, 0.12, x, 0.55, 0); p.box('madera', 0.12, 0.1, 0.6, x, 0.05, 0); } for (let i = 0; i < 9; i++) p.box(i % 2 ? 'cal' : 'almagra', 0.08, 0.32, 0.08, 1.32 - i * 0.04, 1.2 + i * 0.31, 0.02, {}); const q = at(9, 0, 1.25); w.add(p.done('barrera'), q[0], q[2], ROT(9), q[1]); w.point('puesto', at(9, 0.2, 0)[0], at(9, 0.2, 0)[2], q[1], ROT(9) - 90); w.point('ruido', on(10, 5)[0], on(10, 5)[2], on(10, 5)[1], ROT(10)); const c = at(8, 0.3, 0.6, 1.9); w.point('camControl', c[0], c[2], c[1]); }
    { const q = at(6, -0.95, -1.0); w.add(P.cesta({ seed: 4 }), q[0], q[2], 20, q[1]); for (const [a, b, h] of [[0, 0, 0.3], [0.13, 0.08, 0.28], [-0.1, 0.1, 0.29]]) w.add(P.orange(), q[0] + a, q[2] + b, 0, q[1] + h - 0.08); w.point('cesta', q[0], q[2], q[1]); }
    w.point('borde', 4.6, 0, Y(14) - 1, -90); w.point('tabla', 2.2, 0, Y(14) - 1, -90); w.point('tablaM', 0.6, 0.6, Y(14) - 1, 90); w.point('mateo', -2.9, 0, Y(14) - 1, 90); w.point('bajo', -4.9, 0, Y(16) - 1, -90);
    // things to find
    let np = 0; const pk = (kind, p, o) => w.pickup(kind, p[0], p[2], p[1], { id: 'giralda:' + kind + np++, ...o }), O = 'orange', D = 'duende';
    for (const p of [[3, gy, 17], [-4, gy, 19.5], [6, gy, 28.5], [-3, gy, 34], on(6, 2), on(6, 7), on(7, 1), on(7, 1.8, 0.8), at(6, 0.9, 0.6), on(12, 5), on(20, 6), at(21, 0, 0), R[22](2, 2.4), on(26, 6), [-13, by, 30], [13, by, 18]]) pk(O, p);
    for (const p of [[-15.4, gy, 12], [15.3, gy, 24], R[3](2.4, 4.6), R[8](2.2, 3), at(11, 0.8, -0.8), R[10](2.6, 4.4), R[24](2.6, 4.4), at(29, 0.8, -0.8), R[30](1, 4.6), [15.5, by, 40.5], [-15.5, by, 9.5]]) pk(D, p);
    pk('tile', R[14](1.0, 7.0 - 0.9), { codex: 'tile_justa', n: 3 }); pk('tile', R[24](2.7, 2.6), { codex: 'tile_rampas', n: 5 });
    // lanterns the familiares carry: laid down here so the renderer has a light for each, moved by the chapter
    const carried = []; for (let i = 0; i < 4; i++) carried.push(w.lamp([0, -60 - i, 0], { color: COLD, intensity: 0, range: 8 }));

    w.zone('torre', -7.6, -7.6, 7.6, 7.6); w.zone('hueco', -4.1, -4.1, 4.1, 4.1);
    w.handles = { cinta: () => cinta?.dyn?.('tape'), bel: B, stage, cargas, carried, R };
  },
};
