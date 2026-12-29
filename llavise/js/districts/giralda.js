// La Giralda of Sevilla de Abajo: a tower that goes down. The Patio de los Naranjos of Below is on top (y 45); thirty-five
// ramps wind round a hollow core, 2 m of drop each, to a terrace (y -25) where the belfry stands. "Arriba" is at the bottom.
//
// Flight j (0..34) runs from landing j down to landing j + 1; Y(j) = 45 - 2j. Seen from above the way down goes clockwise:
// flight 0 is on the west side, then north, east, south. Part space is U2's: a flight climbs towards -Z with the core at -X.
// Three stretches, in the order the real tower was built: Roman stones at the head, the Almohad shaft, the belfry of 1568.
//
// What lies round its head is the real plan (assets/map/giralda.json), turned so that the tower's real footprint (14 m a side, by the
// north-east corner of the cathedral) stands on (0, 0) with its sides on the axes: +z is the real west, -x the real north. So, at y 45:
//   the Patio de los Naranjos (x -45..1, z 23..101), its fountain where it stands, the arcades on its north and east sides · the Nave del
//   Lagarto (z 8..23), the covered walk between the patio and the tower's door · the Puerta del Perdon (z 63) · Calle Alemanes with
//   the cathedral's steps, and the mouths of Hernando Colon, Alvarez Quintero, Argote de Molina and Placentines
import * as THREE from 'three';
import { stall, clutter, vault, alacena } from './lib.js';
import { loadMap, buildReal, closeStreet, firme } from './real.js';
import { Q, rng } from '../core.js';
import { both, Malla, cuboid } from '../fino.js';
import { tabla, maroma, clavo } from '../aperos.js';
import { cord, lathe } from '../menudos.js';
import { cabo } from '../objetos.js';
import { farolGeo, farolOficio } from '../forja.js';
import { lienzo, escribe } from '../rotulo.js';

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
  constructor(M) { this.M = M; this.n = 0; this.g = {}; this.col = []; this.lights = []; this.anchors = {}; this.kids = []; }
  put(mat, geo, m4) { let g = geo.index ? geo.toNonIndexed() : geo; if (m4) g.applyMatrix4(m4); const b = this.g[mat] ??= { p: [], n: [], t: [] }; for (const [k, a] of [['p', 'position'], ['n', 'normal'], ['t', 'uv']]) for (const q of g.attributes[a].array) b[k].push(q); return this; }
  quad(mat, a, b, c, d) { const n = b.clone().sub(a).cross(d.clone().sub(a)).normalize(), t = Math.abs(n.y) > 0.95 ? v(1, 0, 0) : v(n.z, 0, -n.x).normalize(), bt = n.clone().cross(t), q = this.g[mat] ??= { p: [], n: [], t: [] };
    for (const p of [a, b, c, a, c, d]) { q.p.push(p.x, p.y, p.z); q.n.push(n.x, n.y, n.z); q.t.push(p.dot(t), p.dot(bt)); } return this; }
  /** Box by centre. rx tilts it about X (for things that lie along a ramp). */
  box(mat, sx, sy, sz, x, y, z, { rx = 0, ry = 0, solid = false, nav = true } = {}) {
    const wood = /^madera/.test(mat), least = Math.min(sx, sy, sz), low = Q.detail === 2;
    if (wood || mat === 'hierro' || mat === 'bronce') { this.put(mat, wood ? tabla(sx, sy, sz, x * 3.1 + y * 1.7 + z * 2.3 + this.n++, Math.min(least * 0.12, low ? 0.005 : 0.009)) : cuboid(sx, sy, sz, Math.min(least * 0.16, 0.006)), new THREE.Matrix4().compose(v(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, 0, 'YXZ')), v(1, 1, 1))); if (solid) this.solid(sx, sy, sz, x, y, z, { rx, ry, nav }); return this; }   // sawn or forged: worn edges, and the grain along the piece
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
function faces(p, own) { for (const [x, s] of [[-W - T, -1], [W + T, 1]]) for (const [a, b] of own ? [[-0.4, 0], [H + 0.1, 4 * RISE - 0.4]] : [[-0.4, 4 * RISE - 0.4]]) { const e = s < 0 ? T : 0, q = [v(x, a + e * K, -e), v(x, a + RISE - e * K, -LEN + e), v(x, b + RISE - e * K, -LEN + e), v(x, b + e * K, -e)]; if (s < 0) q.reverse(); p.quad('ladrillo', ...q); }
  // the brick over the arcade is as solid as it looks: whoever leaps across the core does not go through it
  for (let i = 0; i < 4; i++) { const u0 = i * LEN / 4, u1 = u0 + LEN / 4, lo = own ? H + u1 * K : 5.8, hi = 4 * RISE - 0.4 + u0 * K; p.solid(T, hi - lo, LEN / 4, -W - T / 2, (hi + lo) / 2, -(u0 + u1) / 2, { nav: false }); } }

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
function lantern(p, x, y, z, kind = 'cold') { const [iron, glass] = farolGeo(y - 0.18, 0.15, 'cuelga', H), m = new THREE.Matrix4().makeTranslation(x, 0, z); p.put('hierro', iron.clone(), m); p.put(kind === 'cold' ? 'vidrioFrio' : 'vidrio', glass.clone(), m); }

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
  both(part, part => { for (const o of part.children) { if (!o.isMesh || !o.geometry.index) continue; const P = o.geometry.attributes.position, I = o.geometry.index.array, k = []; for (let i = 0; i < I.length; i += 3) { const m = f => (P[f](I[i]) + P[f](I[i + 1]) + P[f](I[i + 2])) / 3; if (!inb(m('getX'), m('getY'), m('getZ'))) k.push(I[i], I[i + 1], I[i + 2]); } o.geometry.setIndex(k); } });
}
/** The iron gate across a ramp: two leaves of bars. */
function reja(M) {
  const G = new THREE.Group(), frame = new Part(M); frame.box('hierro', WID, 0.12, 0.1, 0, 2.75, 0); frame.box('piedra', 0.2, 2.8, 0.3, -W + 0.1, 1.4, 0, { solid: true, nav: false }); frame.box('piedra', 0.2, 2.8, 0.3, W - 0.1, 1.4, 0, { solid: true, nav: false }); frame.anchors.lock = [0.12, 1.1, 0.1]; const f = frame.done('reja'); G.add(...f.children); G.userData = f.userData;
  for (const s of [-1, 1]) { const p = new Part(M), n = 9, l = 1.28; for (let i = 0; i <= n; i++) p.put('hierro', i % n ? lathe([[0.0005, -0.012], [0.017, 0.004], [0.017, 0.5], [0.024, 0.515], [0.028, 0.54], [0.024, 0.565], [0.017, 0.58], [0.0165, 1.78], [0.023, 1.795], [0.027, 1.82], [0.023, 1.845], [0.0165, 1.86], [0.016, 2.6]], Q.detail === 2 ? 6 : 14, { sub: Q.detail === 2 ? 1 : 2 }) : cuboid(0.042, 2.62, 0.042, 0.005).translate(0, 1.3, 0), new THREE.Matrix4().makeTranslation(-s * (i * l / n + 0.02), 0.06, 0)); for (const y of [0.12, 1.1, 1.3, 2.62]) p.box('hierro', l, 0.05, 0.05, -s * l / 2, y, 0); for (let i = 0; i < n; i++) p.box('hierro', 0.09, 0.09, 0.02, -s * ((i + 0.5) * l / n + 0.02), 1.2, 0); if (s > 0) p.box('bronce', 0.2, 0.3, 0.1, -l + 0.12, 1.2, 0); const g = p.done('leaf'); g.name = s < 0 ? 'leafL' : 'leafR'; g.userData = { dynamic: true }; g.position.set(s * (W - 0.21), 0, 0); G.add(g); }
  return G;
}
/** The plank stage the Office lowers bells on, hung by four ropes in the core. */
function andamio(M) {
  const p = new Part(M), low = Q.detail === 2, T = Math.PI * 2, r = k => ((Math.sin(k * 12.99 + 4.1) * 43758.5) % 1 + 1) % 1, coil = (x, y, z, R, h, n, k = 0.017) => p.put('cuerda', maroma(Array.from({ length: low ? n * 6 + 1 : n * 12 + 1 }, (_, i, N = low ? n * 6 : n * 12) => [x + Math.sin(i / N * n * T) * R, y + i / N * h, z + Math.cos(i / N * n * T) * R]), k, 0.05));
  for (let i = 0; i < 9; i++) { const c = i % 3 ? 'madera' : 'maderaClara', z = (i - 4) * 0.291, x = (r(i) - 0.5) * 0.09, y = -0.042 - 0.006 * r(i + 20); p.box(c, 7.86 + 0.07 * r(i + 9), 0.078, 0.268, x, y, z, { ry: 0.004 * (r(i + 5) - 0.5) }); for (const s of [-1, 1]) { p.put('hierro', cuboid(0.032, 0.084, 0.272, 0.003), new THREE.Matrix4().makeTranslation(s * 3.83 + x, y, z)); if (!low) for (const X of [0, s * 3.4]) for (const d of [-0.07, 0.07]) if (X || s > 0) p.put('hierro', clavo(0.011, 0.004), new THREE.Matrix4().makeRotationX(-Math.PI / 2).setPosition(X, y + 0.0385, z + d)); } }
  for (const x of [-3.2, 0, 3.2]) p.box('madera', 0.17, 0.15, 2.74, x, -0.162, 0);
  // four ropes from the bells down, each round the end of its beam and tied to itself; two more to hold on to
  for (const x of [-3.2, 3.2]) for (const z of [-1.24, 1.24]) { const s = Math.sign(z); p.put('cuerda', maroma([[x + 0.105, -0.05, z], [x + 0.1, -0.2, z], [x + 0.03, -0.262, z], [x - 0.05, -0.258, z], [x - 0.104, -0.18, z], [x - 0.1, -0.03, z], [x - 0.05, 0.12, z], [x, 0.26, z], [x, 0.6, z], [x, 1.4, z], [x, 2.8, z]], 0.022, 0.07)); p.put('cuerda', maroma([[x + 0.105, -0.05, z], [x + 0.09, 0.03, z], [x + 0.045, 0.14, z], [x + 0.012, 0.25, z + 0.02]], 0.022, 0.06)); p.put('cuerda', cord([[x, 2.78, z], [x, 30, z]], 0.022, low ? 5 : 8)); coil(x, 0.24, z, 0.036, 0.15, 4); coil(x, 0.89, z, 0.034, 0.1, 3, 0.014); if (!low) p.put('cuerda', maroma([[x + 0.03, 0.38, z + 0.02 * s], [x + 0.06, 0.33, z + 0.05 * s], [x + 0.065, 0.24, z + 0.06 * s], [x + 0.055, 0.15, z + 0.055 * s]], 0.015, 0.04)); }
  for (const z of [-1.24, 1.24]) p.put('cuerda', maroma([-3.2, -2.4, -1.2, 0, 1.2, 2.4, 3.2].map(x => [x, 0.94 - 0.11 * (1 - (x / 3.2) ** 2), z]), 0.017, 0.07));
  const g = p.done('andamio'); g.traverse(o => { if (o.isMesh) o.castShadow = false; }); return g; }
/** A bell of the parishes, wrapped by the Office and labelled. */
function wrapped(M, r = 0.4) {
  const p = new Part(M), low = Q.detail === 2, n = low ? 32 : 160, m = low ? 10 : 34, R = rng(Math.round(r * 97) + 3), g = new Malla((n + 1) * (m + 1)), C = [[0.45, 0.835, 0.03], [1.12, 0.69, 0.034]], ph = Array.from({ length: 8 }, () => R() * 7), P0 = [[1.13, 0], [1.05, 0.05], [0.93, 0.22], [0.84, 0.5], [0.76, 0.85], [0.71, 1.1], [0.66, 1.3], [0.5, 1.47], [0.27, 1.56], [0.12, 1.6], [0.02, 1.62]];
  const rad = v => { const y = v * 1.62; let i = 1; while (i < P0.length - 1 && P0[i][1] < y) i++; const [a, b] = P0[i - 1], [c, d] = P0[i], t = (y - b) / (d - b), k = t * t * (3 - 2 * t); return a + (c - a) * (0.5 * t + 0.5 * k); };
  // cloth over a bell: it hangs in folds from each cord, deep at the hem, and is drawn in where it is tied
  const at = (i, j) => { const a = i / n * Math.PI * 2, v = j / m, y = v * 1.62, q = C.map(c => Math.exp(-(((y - c[0]) / 0.07) ** 2))), tie = Math.max(...q), hem = Math.max(0, 1 - y / 0.42), mid = Math.min(1, Math.abs(y - (y > 0.8 ? 1.12 : 0.45)) * 3), f = 0.5 * Math.sin(9 * a + ph[0] + 1.3 * Math.sin(2 * a + ph[1])) + 0.32 * Math.sin(17 * a + ph[2] + 1.1 * Math.sin(3 * a + ph[3]) + y * 2) + 0.14 * Math.sin(26 * a + ph[4] - y * 3), sag = 0.018 * Math.sin(3 * a + ph[5]) * Math.sin(y * 5 + ph[6]);
    const k = rad(v) * (1 - 0.055 * tie) + f * (0.026 * mid + 0.066 * hem + 0.012 * tie) * (y > 1.45 ? Math.max(0.3, (1.62 - y) / 0.17) : 1) + sag; return [Math.cos(a) * k * r, (y + (j ? 0 : 0.012 + 0.012 * Math.sin(5 * a + ph[7]))) * r, Math.sin(a) * k * r]; };
  for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const A = at(i, j), B = at(i + 0.4, j), D = at(i, Math.min(m, j + 0.4)), E2 = at(i, Math.max(0, j - 0.4)), u = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], w = [D[0] - E2[0], D[1] - E2[1], D[2] - E2[2]]; let N = [w[1] * u[2] - w[2] * u[1], w[2] * u[0] - w[0] * u[2], w[0] * u[1] - w[1] * u[0]]; if (Math.hypot(...N) < 1e-9) N = [0, 1, 0]; g.v(...A, ...N, i / n * 6.28 * r, j / m * 1.7 * r); }
  g.grid(0, m + 1, n + 1, true); if (!M.loneta) { M.loneta = M.tela.clone(); M.loneta.name = 'loneta'; M.loneta.color.setRGB(0.12, 1.15, 1.35); } p.put('loneta', g.geometry());   // tarred canvas
  for (const [y, k] of C) { const L = Array.from({ length: n / 2 + 1 }, (_, i) => { const a = i / (n / 2) * Math.PI * 2; return [Math.cos(a) * r * (k + 0.012), r * (y + 0.012 * Math.sin(a * 2 + ph[1])), Math.sin(a) * r * (k + 0.012)]; }); for (const d of low ? [0] : [-0.011, 0.011]) p.put('cuerda', cabo(L.map(([a, b, c]) => [a, b + d, c]), low ? 0.013 : 0.0095, low ? { sides: 5 } : { sides: 8, step: 0.7 })); }
  if (!low) { const a = 0.35, X = Math.cos(a) * r * 0.85, Z = Math.sin(a) * r * 0.85, y = r * 0.45; p.put('cuerda', cabo([[X, y, Z], [X * 1.05, y - 0.05, Z * 1.05 + 0.02], [X * 1.1, y - 0.12, Z * 1.1 + 0.015], [X * 1.13, y - 0.2, Z * 1.13 + 0.03]], 0.008, { sides: 8, step: 0.7 })); p.put('cuerda', cabo([[X, y, Z], [X * 1.05, y - 0.04, Z * 1.05 - 0.03], [X * 1.1, y - 0.1, Z * 1.1 - 0.05], [X * 1.12, y - 0.15, Z * 1.12 - 0.05]], 0.008, { sides: 8, step: 0.7 })); }
  p.box('cal', 0.13, 0.09, 0.004, 0, r * 0.75, r * 0.86); for (const [k, h] of [[0.95, 0.3], [0.78, 1.0], [0.55, 1.4]]) for (let i = 0; i < 4; i++) p.solid(r * k * 1.9, r * h, r * k * 0.79, 0, r * h / 2, 0, { ry: i * Math.PI / 4 }); return p.done('wrapped');
}
/** The red pall over the Admiral's bier, 1.5 x 1.0 on top, hanging 0.3 on both sides, with a gold hem. */
function manto(M) {
  const low = Q.detail === 2, n = low ? 26 : 96, m = low ? 12 : 44, g = new Malla((n + 1) * (m + 1)), h = new Malla((n + 1) * 8), at = (i, j) => { const u = i / n, s = (j / m * 2 - 1) * 0.8, d = Math.max(0, Math.abs(s) - 0.475), t = d / 0.325, x = (u - 0.5) * 1.5, f = 0.6 * Math.sin(u * 23 + (s > 0 ? 1 : 4) + Math.sin(u * 7) * 1.4) + 0.4 * Math.sin(u * 51 + s); return [x * (1 + 0.012 * t * Math.sin(u * 9)), d ? -Math.max(0, d - 0.02) - 0.004 : 0.004 + 0.004 * Math.sin(u * 14 + s * 9) * Math.sin(s * 6 + 1), Math.sign(s) * (Math.min(Math.abs(s), 0.475) + Math.min(d, 0.03) + 0.026 * t * (1 + f))]; };
  const put = (G, i, j, u, v, up = 0) => { const A = at(i, j), B = at(i + 0.3, j), D = at(i, j + 0.3), a = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], b = [D[0] - A[0], D[1] - A[1], D[2] - A[2]], N = [b[1] * a[2] - b[2] * a[1], b[2] * a[0] - b[0] * a[2], b[0] * a[1] - b[1] * a[0]], l = Math.hypot(...N) || 1; G.v(...A.map((q, k) => q + N[k] / l * up), ...N, u, v); };
  for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) put(g, i, j, i / n * 1.5, j / m * 1.6); g.grid(0, m + 1, n + 1, true);
  for (const [a, b] of [[0, m * 0.036], [m * 0.964, m]]) { const o = h.nv; for (const j of [a, (a + b) / 2, b]) for (let i = 0; i <= n; i++) put(h, i, j, i / n * 1.5, j / m * 1.6, 0.0025); h.grid(o, 3, n + 1, true); }
  const o = new THREE.Group(), side = q => { const c = M[q].clone(); c.side = THREE.DoubleSide; c.name = q + 'Doble'; return c; }; for (const [G, q] of [[g, 'tela'], [h, 'oro']]) { const e = new THREE.Mesh(G.geometry(), side(q)); e.castShadow = e.receiveShadow = true; o.add(e); } return o;
}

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
  // the rock of the hollow behind them and its bottom: between the houses one saw nothing at all
  { const R = 91, lo = -78, hi = 43.2, n = 28, q = (i, y) => v(Math.cos(i / n * TAU) * R, y, Math.sin(i / n * TAU) * R); for (let i = 0; i < n; i++) p.quad('piedraHumeda', q(i, lo), q(i + 1, lo), q(i + 1, hi), q(i, hi)); p.quad('piedraHumeda', v(-R, lo + 2, R), v(R, lo + 2, R), v(R, lo + 2, -R), v(-R, lo + 2, -R)); }
  return p.done('city');
}

// ---------- the real plan ----------
/** The world builder, y0 metres higher. */
function raised(w, y0) {
  const f = Object.create(w), up = p => [p[0], p[1] + y0, p[2]]; f.alto = y0;
  f.add = (p, x = 0, z = 0, r = 0, y = 0) => w.add(p, x, z, r, y + y0); f.box = (m, s, p, r = 0, o) => w.box(m, s, up(p), r, o); f.blocker = (s, p, r = 0, o) => w.blocker(s, up(p), r, o);
  f.lamp = (p, o) => w.lamp(up(p), o); f.point = (n, x, z, y = 0, yaw = 0) => w.point(n, x, z, (y ?? 0) + y0, yaw); f.pickup = (k, x, z, y = 0, o) => w.pickup(k, x, z, (y ?? 0) + y0, o);
  f.dyn = (p, x, z, r = 0, y = 0, o) => w.dyn(p, x, z, r, (y ?? 0) + y0 + 0.3, o); f.door = (id, p, x, z, r = 0, o = {}) => w.door(id, p, x, z, r, { ...o, y: (o.y ?? 0) + y0 }); f.water = (a, b, c, d, y, o) => w.water(a, b, c, d, y + y0, o);
  return f;
}
/** A map file turned by deg and moved so that its (x, z) lies at (0, 0); toReal and fromReal go on working. cells become [x, z, sx, sz], to be laid turned by deg. */
function turned(map, x0, z0, deg) {
  const c = Math.cos(deg * RAD), s = Math.sin(deg * RAD), P = ([x, z]) => [(x - x0) * c + (z - z0) * s, -(x - x0) * s + (z - z0) * c], [ox, oz] = P(map.at);
  return { ...map, rot: map.rot + deg, at: [ox, oz], floor: map.floor.map(r => r.map(P)), cells: map.cells.map(([a, b, d, e]) => [...P([(a + d) / 2, (b + e) / 2]), d - a, e - b]), fronts: map.fronts.map(([k, x, z, W, yaw, ...r]) => [k, ...P([x, z]), W, yaw + deg, ...r]),
    signs: map.signs.map(([n, x, z, yaw]) => [n, ...P([x, z]), yaw + deg]), streets: map.streets.map(q => ({ ...q, p: q.p.map(P) })), buildings: map.buildings.map(b => ({ ...b, p: b.p.map(P) })) };
}
/** The part of a ring where x <= lim. */
const upTo = (ring, lim) => { const o = []; ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length], a = p[0] <= lim, b = q[0] <= lim; if (a) o.push(p); if (a !== b) { const t = (lim - p[0]) / (q[0] - p[0]); o.push([lim, p[1] + (q[1] - p[1]) * t]); } }); return o; };
// ---------- what the optional scenes of the patio need ----------
const chapa = (geo, mat) => { const o = new THREE.Mesh(geo, mat); o.castShadow = o.receiveShadow = true; return o; };
/** Several geometries as one mesh. */
function junta(geos, mat) { const P = [], N = [], I = []; let n = 0; for (const g of geos) { const p = g.attributes.position, q = g.attributes.normal, ix = g.index; for (let i = 0; i < p.count; i++) { P.push(p.getX(i), p.getY(i), p.getZ(i)); N.push(q.getX(i), q.getY(i), q.getZ(i)); } for (let i = 0; i < ix.count; i++) I.push(ix.getX(i) + n); n += p.count; } const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); b.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); b.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(n * 2), 2)); b.setIndex(I); return chapa(b, mat); }
/** The links of a chain that hangs from (x, 0, 0) down to -len. */
const eslabones = (len, x = 0, k = 1) => Array.from({ length: Math.ceil(len / (0.085 * k)) }, (_, i) => new THREE.TorusGeometry(0.036 * k, 0.0085 * k, 4, 8).scale(0.72, 1.35, 1).rotateY(i % 2 ? Math.PI / 2 : 0).translate(x, -0.05 * k - i * 0.085 * k, 0));
/** What hangs in the Nave del Lagarto, each thing from its own beam, so that it can swing: the tusk, the empty place, the giraffe's bit, the rod. */
function colgao(M, kind) {
  const g = new THREE.Group(), hueso = new THREE.MeshStandardMaterial({ color: 0xd9cba6, roughness: 0.45 }), L = 2.0; g.name = 'colgao_' + kind; g.userData.dynamic = true;
  if (kind === 'colmillo') { g.add(junta([...eslabones(L - 0.05, -0.5), ...eslabones(L - 0.05, 0.42)], M.hierro)); const c = new THREE.CatmullRomCurve3([[-0.95, 0.1], [-0.5, -0.12], [0, -0.18], [0.45, -0.08], [0.82, 0.2], [0.98, 0.5]].map(([x, y]) => new THREE.Vector3(x, y - L, 0))), t = new THREE.TubeGeometry(c, 36, 1, 14), p = t.attributes.position; for (let i = 0; i <= 36; i++) { const o = c.getPointAt(i / 36), r = 0.1 * Math.pow(1 - i / 37, 0.55); for (let j = 0; j <= 14; j++) { const n = i * 15 + j; p.setXYZ(n, o.x + (p.getX(n) - o.x) * r, o.y + (p.getY(n) - o.y) * r, o.z + (p.getZ(n) - o.z) * r); } } t.computeVertexNormals(); g.add(chapa(t, hueso)); for (const x of [-0.5, 0.42]) { const a = chapa(new THREE.TorusGeometry(0.105, 0.016, 6, 18), M.hierro); a.position.set(x, -L - 0.11, 0); a.rotation.y = Math.PI / 2; g.add(a); } }
  if (kind === 'hueco') g.add(junta([...eslabones(L + 0.15, -2), ...eslabones(L + 0.15, 2)], M.hierro), ...[-2, 2].map(x => { const a = chapa(new THREE.TorusGeometry(0.17, 0.022, 7, 22), M.hierro); a.position.set(x, -L - 0.36, 0); return a; }));
  if (kind === 'bocado') { g.add(junta([...eslabones(L - 0.3, -0.42), ...eslabones(L - 0.3, 0.42)], M.hierro)); for (const x of [-0.42, 0.42]) { const c = new THREE.CatmullRomCurve3([[0, 0.34], [0.05, 0.12], [0, 0], [-0.07, -0.22], [0.03, -0.5], [0.15, -0.6]].map(([z, y]) => new THREE.Vector3(x, y - L, z))); g.add(chapa(new THREE.TubeGeometry(c, 26, 0.03, 9), M.hierro)); for (const [y, r] of [[0.3, 0.085], [-0.62, 0.06]]) { const a = chapa(new THREE.TorusGeometry(r, 0.015, 6, 18), M.bronce); a.position.set(x, y - L, y < 0 ? 0.17 : 0); a.rotation.y = Math.PI / 2; g.add(a); } const b = chapa(new THREE.CylinderGeometry(0.075, 0.075, 0.03, 18), M.bronce); b.position.set(x + Math.sign(x) * 0.03, -L, 0); b.rotation.z = Math.PI / 2; g.add(b); } const m = new THREE.CatmullRomCurve3([[-0.42, 0], [-0.2, 0.01], [0, 0.15], [0.2, 0.01], [0.42, 0]].map(([x, y]) => new THREE.Vector3(x, y - L, 0))); g.add(chapa(new THREE.TubeGeometry(m, 26, 0.036, 10), M.hierro)); }
  if (kind === 'vara') { g.add(junta([...eslabones(L + 0.1, -0.5), ...eslabones(L + 0.1, 0.5)], M.hierro)); const v = chapa(new THREE.CylinderGeometry(0.022, 0.028, 1.9, 12), M.madera); v.position.y = -L - 0.12; v.rotation.z = Math.PI / 2 + 0.03; g.add(v); for (const [x, r] of [[-0.97, 0.05], [0.96, 0.04]]) { const b = chapa(new THREE.SphereGeometry(r, 14, 10), M.plata); b.position.set(x, -L - 0.12 - x * 0.03, 0); g.add(b); } }
  const o = new THREE.Group(); o.add(g); return o;
}
/** Hernando's shelf: four rows of spines, painted, that go on for as long as the wall does. */
function lomos(len, h) {
  const c = lienzo(1024, 768, g => { let a = 77; const r = () => (a = (a * 16807) % 2147483647) / 2147483647; g.fillStyle = '#120c08'; g.fillRect(0, 0, 1024, 768); const T = ['#6b2f22', '#7d5a35', '#a4814f', '#4a3323', '#2f4438', '#8b7650', '#5b2030', '#c4ae82', '#33394f', '#8f4a26'];
    for (let f = 0; f < 4; f++) { const y = f * 192 + 180; for (let x = 6; x < 1016;) { const w = 9 + r() * 20, hh = 112 + r() * 46; if (x + w > 1018) break; if (r() < 0.03) { x += w * 1.4; continue; } g.save(); g.translate(x, y); if (r() < 0.05) g.rotate(0.09); g.fillStyle = T[r() * T.length | 0]; g.fillRect(0, -hh, w - 1.5, hh); const l = g.createLinearGradient(0, 0, w, 0); l.addColorStop(0, 'rgba(0,0,0,.55)'); l.addColorStop(0.35, 'rgba(255,240,210,.16)'); l.addColorStop(1, 'rgba(0,0,0,.5)'); g.fillStyle = l; g.fillRect(0, -hh, w - 1.5, hh); g.fillStyle = 'rgba(224,184,96,.8)'; for (const q of [0.12, 0.3, 0.72, 0.9]) if (r() < 0.75) g.fillRect(1, -hh * q, w - 3.5, 1.6); if (w > 16 && r() < 0.6) { g.fillStyle = 'rgba(236,222,186,.9)'; g.fillRect(2, -hh * 0.62, w - 5, 17); g.fillStyle = 'rgba(40,24,12,.8)'; for (let i = 0; i < 3; i++) g.fillRect(4, -hh * 0.62 + 3 + i * 4.6, w - 10 - r() * 4, 1.5); } g.restore(); x += w; } g.fillStyle = '#5a3c22'; g.fillRect(0, y, 1024, 12); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, y + 9, 1024, 3); } }), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.repeat.set(len / 3, 1); t.anisotropy = 8;
  const o = new THREE.Group(); o.add(new THREE.Mesh(new THREE.PlaneGeometry(len, h), new THREE.MeshStandardMaterial({ map: t, roughness: 0.8 }))); return o;
}
const TOWER = [10.4, 2.73], TURN = 165.954, CUT = -40;

export default {
  id: 'giralda', name: 'La Giralda', music: 'giralda', room: 0.55,
  async build(w) {
    const { U, P } = w, U2 = w.eng.U2, M = w.M, H9 = {};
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
    for (const l of put(P.farol({ kind: 'hanging' }), 14, 2.6, 3.8, 0, 3.05).lights) l.intensity = 0.28; put(P.mesa({}), 14, 0.8, 4.6, 90); for (const l of put(P.vela({ n: 4, seed: 3 }), 14, 0.8, 4.5, 0, 0.76).lights) l.intensity = 0.25; { const a = R[14](3.4, 4.3), b = R[14](2.6, 2.6); w.point('hamete', a[0], a[2], a[1], ROT(14) + 200); w.point('store', b[0], b[2], b[1], ROT(14)); const c1 = R[14](0.7, 2.8), c2 = R[14](0.75, 5.7); w.point('carga1', c1[0], c1[2], c1[1]); w.point('carga2', c2[0], c2[2], c2[1]); }
    const cargas = ['carga1', 'carga2'].map(n => { const q = w.points[n], g = wrapped(M, 0.3); g.userData.colliders = []; const G = new THREE.Group(); G.add(...g.children); G.position.copy(q); w.root.add(G); return G; });
    // the optional locked cupboard, in the room off landing 19
    { const p = new Part(M), sx = z => -(W + T + z), al = 4.25 - W; for (const [a, b] of [[0, 1.15], [2.25, 3.6]]) p.box('cal', 0.75, 3.1, b - a, -(al + 0.4), 1.55, sx((a + b) / 2), { solid: true }); p.box('cal', 0.75, 1, 1.1, -(al + 0.4), 2.6, sx(1.7), { solid: true }); for (const y of [0.5, 1.1, 1.6]) p.box('madera', 0.5, 0.05, 1.1, -(al + 0.5), y, sx(1.7)); w.add(p.done('alacena'), at(19, 0, 0)[0], at(19, 0, 0)[2], ROT(19), Y(19));
      const q = R[19](1.7, 4.3), r = ROT(19); w.door('alacena', w.K.door({ w: 1.1, h: 2.1, kind: 'studded' }), q[0], q[2], r + 90, { y: q[1], locked: true, pins: 4, kind: 'plata', title: 'La alacena del aparejaor', duende: 8 }); }
    // the gate across flight 20
    { const q = on(20, 0.25); w.door('reja', reja(M), q[0], q[2], ROT(20) + 180, { y: q[1], locked: true, script: true, pins: 4, kind: 'bronce', title: 'La reja de la rampa veintiuna', swing: 1.45 }); }
    // the stage in the core
    const stage = andamio(M), box = { y: Y(14) - 1 - 0.0 }; stage.position.set(0, box.y, 0); w.root.add(stage);
    for (const y of [box.y, box.y - 4]) w.navBoxes.push({ size: [9.2, 0.2, 2.2], pos: [0, y - 0.1, 0], quat: new THREE.Quaternion() });   // where the stage hangs before and after the ride: people may cross it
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

    // ================= round the head of the tower: the real plan =================
    const gy = y0, G = raised(w, gy), pz0 = 8.3, dx = 2.2, whole = turned(await loadMap('giralda'), ...TOWER, TURN);
    // Calle Alemanes and the mouths of its side streets; the rest of the plan (the squares east of the cathedral) lies over the hollow and is left out
    const map = { ...whole, floor: [upTo(whole.floor[0], CUT)], cells: [], fronts: whole.fronts.filter(f => f[1] < CUT && !(f[0] === 'yard' && f[1] > -62)), signs: whole.signs.filter(q => q[1] < CUT), streets: whole.streets.filter(q => q.p.every(p => p[0] < CUT)), buildings: whole.buildings.filter(q => q.n !== 'Catedral de Sevilla' && q.p.every(p => p[0] < CUT - 6)) };
    buildReal(G, map, { lit: 0.3, detail: 340 }); for (const [x, z, sx, sz] of whole.cells) if (x < CUT) firme(G, sx, sz, x, z, TURN);
    closeStreet(G, CUT, -7.6, 14.8, -90, 5, 0.3); G.sign('Calle Alemanes', -73.78, 2.75, 24, 90); G.sign('Calle Alemanes', -73.9, 2.75, 72, 90);
    // one floor of rock under all of it, open round the tower
    w.box('piedraHumeda', [66, 1.1, 96], [-24.5, gy - 1.06, 55.9], 0, { collide: false }); w.box('piedraHumeda', [54, 2.4, 124], [-84, gy - 1.75, 46], 0, { collide: false }); w.box('piedraHumeda', [22, 2.4, 22], [-47, gy - 1.75, -5], 0, { collide: false });
    vault(G, -110, -32, 15, 112, { y: 21, seed: 19, grates: 7 }); w.box('piedraHumeda', [26, 0.6, 16], [0, gy + 13.2, 1], 0, { nav: false });

    // the cathedral on Calle Alemanes: its wall, and the steps with their Roman columns and chains
    const N = -55.5, wall = (mat, ax, az, bx, bz, h, t = 0.8) => { const L = Math.hypot(bx - ax, bz - az), r = Math.atan2(-(bz - az), bx - ax) / RAD; G.box(mat, [L + 0.1, h, t], [(ax + bx) / 2, h / 2, (az + bz) / 2], r); return r; };
    const CD = 63, sd = 5; wall('albero', N + 0.4, 6.5, N + 0.4, CD - sd, 11); wall('albero', N + 0.4, CD + sd, N + 0.4, 92, 11); wall('albero', N, 6.5, -8, 6.5, 11);
    for (let z = 10; z < 90; z += 7) if (Math.abs(z - CD) > 6) { G.box('ladrillo', [0.7, 11.6, 1.2], [N - 0.1, 5.8, z]); for (let k = 0; k < 3; k++) G.box('ladrillo', [0.6, 0.5, 2 - k * 0.6], [N + 0.4, 11.25 + k * 0.5, z + 3.5], 0, { collide: false }); }
    [[-60, 0.12], [-59.5, 0.24], [-59, 0.36]].forEach(([x, h]) => G.box('piedra', [N - x, h, 86], [(x + N) / 2, h / 2, 44.6])); G.box('piedra', [CUT - N, 0.16, 5.6], [(N + CUT) / 2, 0.08, 3.7]);
    for (let z = 4, i = 0; z < 88; z += 4.6, i++) { if (Math.abs(z - CD) < 3) continue; G.add(U.column({ h: 2.1, kind: 'roman', r: 0.2 }), -59.75, z, 0, 0.16); if (z + 4.6 < 88 && Math.abs(z + 4.6 - CD) >= 3) for (let k = 0; k < 6; k++) { const y = q => 1.6 - 0.62 * (1 - (q / 3 - 1) ** 2), a = y(k), b = y(k + 1), l = 4.6 / 6; G.box('hierro', [0.06, 0.07, Math.hypot(l, b - a)], [-59.75, (a + b) / 2 + 0.16, z + (k + 0.5) * l], 0, { collide: false, tilt: [-Math.atan2(b - a, l), 0] }); } }
    // the Puerta del Perdon: out of the patio to the street
    G.door('perdon', U2.churchDoor({ kind: 'perdon' }), N + 0.5, CD, -90, { open: true, inward: true, y: 0.02 }); G.ground('losa', N - 0.4, CD - 2.6, -44.8, CD + 2.6, 0.01); G.box('piedra', [3, 0.3, 4.4], [N - 1.2, 0.22, CD]);
    for (const s of [-1, 1]) { G.box('albero', [4, 7.6, 0.8], [-52.6, 3.8, CD + s * 2.9]); G.add(P.farol({ kind: 'wall' }), -53, CD + s * 2.48, s > 0 ? 180 : 0, 3); } G.box('madera', [5, 0.3, 6.6], [-52.6, 7.6, CD], 0, { nav: false }); G.sign('Puerta del Perdón', -44.35, 6.1, CD, 90, { w: 1.4, h: 0.44 });

    // ================= the Patio de los Naranjos =================
    const X0 = -45, X1 = 1.4, Z0 = 23, Z1 = 101, fx = -23.6, fz = 63.5; G.ground('losa', X0 - 6, pz0 - 0.4, 8.4, Z1 + 0.5);
    // the church's wall and the tower's door, its first courses made of Roman stones
    const W0 = (a, b, mat = 'ladrillo') => { w.box(mat, [b - a, 13, 0.8], [(a + b) / 2, gy + 6.5, pz0]); w.box('piedra', [b - a, 2.2, 0.95], [(a + b) / 2, gy + 1.1, pz0], 0, { collide: false }); }; W0(X0 - 6, dx - 0.95); W0(dx + 0.95, 8.6); w.box('ladrillo', [1.9, 10.3, 0.8], [dx, gy + 7.85, pz0]);
    w.door('torre', w.K.door({ w: 1.9, h: 2.7, kind: 'studded', frame: 'piedra' }), dx, pz0 + 0.12, 0, { y: gy, locked: true, script: true, pins: 3, kind: 'hierro', title: 'La puerta de la torre' }); w.add(U.arch({ span: 3, h: 4.6, kind: 'horseshoe', mat: 'albero' }), dx, pz0 + 0.55, 0, gy);
    w.add(P.placa({ text: 'Giralda de Abajo' }), dx + 2.6, pz0 + 0.45, 0, gy + 2.3);
    // the arcades: the east side in two rows with the Nave del Lagarto behind, the north side in one with the Puerta del Perdon in its middle
    const arc = (n, x, z, r) => G.add(U.arcade({ bays: n, span: 4.2, h: 5.6, kind: 'horseshoe', mat: 'ladrillo' }), x, z, r);
    arc(6, X0 + 12.6, Z0 - 0.3, 0); arc(5, X0 + 35.7, Z0 - 0.3, 0); arc(6, X0 + 12.6, 15.6, 0); arc(6, X0 + 37.8, 15.6, 0); arc(8, X0 - 0.3, Z0 + 18.8, 90); arc(8, X0 - 0.3, Z1 - 17.2, 90);
    G.add(U.arch({ span: 4.4, h: 7, depth: 0.7, kind: 'horseshoe', mat: 'ladrillo' }), X0 - 0.3, CD, 90);
    G.box('madera', [59.4, 0.3, 15.2], [X0 + 23.7, 6.75, 15.6], 0, { nav: false }); G.box('madera', [6.6, 0.3, Z1 - Z0], [X0 - 3.2, 6.75, (Z0 + Z1) / 2], 0, { nav: false }); for (let x = X0; x < 8; x += 2.6) G.box('madera', [0.24, 0.3, 14.6], [x, 6.5, 15.6], 0, { collide: false }); for (let z = Z0 + 2; z < Z1; z += 2.6) G.box('madera', [5.8, 0.3, 0.24], [X0 - 3.2, 6.5, z], 0, { collide: false });
    G.box('teja', [X1 - X0, 0.3, 3.4], [(X0 + X1) / 2, 7.1, Z0 - 1.4], 0, { tilt: [0.18, 0], nav: false, collide: false }); G.box('teja', [3.4, 0.3, Z1 - Z0], [X0 - 1.7, 7.1, (Z0 + Z1) / 2], 0, { tilt: [0, -0.18], nav: false, collide: false });
    wall('albero', X0 - 6, Z0 - 15, X0 - 6, CD - 2.6, 8); wall('albero', X0 - 6, CD + 2.6, X0 - 6, Z1, 8); wall('ladrillo', 8.4, pz0, 8.4, Z0, 8); wall('piedra', 8.6, Z0, X1, Z0, 15);
    // the cathedral on the south side (its real outline, with the great door nobody finished) and the Sagrario on the west
    const S = [[X1, Z0], [1.2, 37.3], [-2.1, 38], [-2.8, 39.9], [-5, 40.8], [-4.9, 43.1], [-2.7, 44.2], [-2.9, 55.8], [-5.1, 56.8], [-5.2, 59], [-3, 60], [-2.4, 61.8], [0.8, 62.7], [0.4, Z1]];
    for (let i = 1; i < S.length; i++) { wall('piedra', S[i - 1][0] + 0.4, S[i - 1][1], S[i][0] + 0.4, S[i][1], 15); G.box('piedra', [1.3, 1, 1.3], [S[i][0] + 0.3, 0.5, S[i][1]], 0, { nav: false }); G.box('piedra', [0.9, 16.5, 0.9], [S[i][0] + 0.4, 8.25, S[i][1]], 0, { nav: false }); }
    G.add(U.arch({ span: 5, h: 9, depth: 1, kind: 'pointed', mat: 'piedra' }), -3, 50, -90); G.add(U.arch({ span: 3.8, h: 7.4, depth: 0.8, kind: 'pointed', mat: 'albero' }), -3.1, 50, -90); G.box('madera', [0.2, 6.8, 3.6], [-3, 3.4, 50]); for (const y of [1, 2.4, 3.8]) G.box('hierro', [0.05, 0.12, 3.5], [-3.13, y, 50], 0, { collide: false });
    G.box('albero', [X1 - X0 + 7, 13, 0.8], [(X0 + X1) / 2 - 3, 6.5, Z1 + 0.4]); for (const x of [-40, -31, -16, -7]) G.box('piedra', [1.2, 12, 0.6], [x, 6, Z1 - 0.1], 0, { nav: false }); for (const x of [-35.5, -11.5]) { G.add(U.arch({ span: 3, h: 5.4, kind: 'round', mat: 'piedra' }), x, Z1 - 0.2, 180); G.box('cal', [3, 5, 0.1], [x, 2.5, Z1 - 0.05], 0, { collide: false }); } G.add(U.arch({ span: 4, h: 6.6, kind: 'round', mat: 'piedra' }), fx, Z1 - 0.2, 180); G.box('madera', [3.8, 5.6, 0.2], [fx, 2.8, Z1 - 0.05]);
    G.sign('Patio de los Naranjos', -29.2, 3.2, Z0 + 0.08, 0, { w: 1.5, h: 0.44 }); G.sign('Nave del Lagarto', -1.4, 3.1, pz0 + 0.5, 0, { w: 1.2, h: 0.4 });
    // what hangs from the beams, and the place of the crocodile between the tusk and the bit: he is out, on embassy
    H9.colg = {}; for (const [k, x] of [['colmillo', -11.7], ['hueco', -7.9], ['bocado', -3.9], ['vara', -1.6]]) { const o = H9.colg[k] = G.add(colgao(M, k), x, 12.3, 0, 6.5).dyn('colgao_' + k); w.swingers.push({ o, ph: x, amp: k === 'hueco' ? 0.008 : 0.03, kick: 0 }); }
    G.lamp([-8, 2.7, 13.2], { intensity: 0.5, range: 9 }); G.point('colgEspe', -7.6, 14.9, 0, 180); G.point('colgMira', -7.2, 12.3, 4.0); G.point('colgCam', -8.2, 19.6, 1.3); G.point('techo', -7.6, 14.2, 0); for (const [k, x, dx2] of [['colm', -11.7, 1.5], ['hueco', -7.9, 0.9], ['boca', -3.9, -1.3], ['vara', -1.6, -1.2]]) { k === 'hueco' ? G.point('huecoCam', -9.3, 19.2, 1.2) : G.point(k + 'Cam', x + dx2, 15.2, 2.1); G.point(k + 'Mira', x, 12.3, k === 'boca' ? 4.25 : 4.35); }
    // don Hernando's library along the church's wall: thirty metres of shelf, the last bay of it with books of its own and one place empty
    { const x0 = -44, x1 = -15, L = x1 - x0, h = 2.56, zf = 9.12, bay = 2.9, low = Q.detail === 2;
      if (low) { G.box('madera', [L - bay, h + 0.12, 0.3], [(x0 + x1 - bay) / 2, (h + 0.12) / 2, zf - 0.17]); G.add(lomos(L - bay, h), (x0 + x1 - bay) / 2, zf, 0, h / 2 + 0.06); G.box('madera', [L - bay + 0.08, 0.1, 0.44], [(x0 + x1 - bay) / 2, h + 0.17, zf - 0.12], 0, { nav: false }); for (let x = x0; x <= x1 - bay + 0.1; x += L / 10) G.box('madera', [0.09, h + 0.12, 0.38], [x, (h + 0.12) / 2, zf - 0.13], 0, { collide: false }); }
      for (let i = low ? 9 : 0; i < 10; i++) { G.add(P.estante({ w: bay, h: h + 0.12, d: 0.34, rows: 5, bays: 2, que: 'biblioteca', mat: 'madera', seed: i + 3, huecos: i === 9 ? [[2, 0.03, 0.16]] : [] }), x0 + (i + 0.5) * bay, zf - 0.14, 0); G.box('madera', [bay + 0.02, 0.1, 0.44], [x0 + (i + 0.5) * bay, h + 0.18, zf - 0.12], 0, { nav: false }); }
      G.box('cal', [0.05, 0.13, 0.004], [x1 - bay / 2 + 0.09, 1.21, zf - 0.02], 12, { collide: false });   // the card where a book is missing
      G.add(P.mesa({}), -13.7, 9.75, 90); G.add(P.vela({ n: 4, seed: 12 }), -13.75, 9.45, 0, 0.76); G.box('cal', [0.34, 0.05, 0.46], [-13.65, 0.79, 10.05], 14, { collide: false }); G.box('almagra', [0.3, 0.09, 0.4], [-13.75, 0.805, 9.05], -20, { collide: false }); G.lamp([-14.6, 1.75, 10.2], { intensity: 0.75, range: 7 });
      G.point('hernando', -16.4, 9.95, 0, 180); G.point('herEspe', -15.7, 11.3, 0, 200); G.point('herCam', -13.6, 11.8, 1.75); G.point('herMira', -17.3, 9.7, 1.35); }
    // trees in rows, with the little channels that water them; the fountain where it has always been
    const CX = [-40, -34.2, -28.6, -18.6, -13, -7.4], ch = (ax, az, bx, bz) => { G.box('piedra', [Math.max(0.26, bx - ax), 0.02, Math.max(0.26, bz - az)], [(ax + bx) / 2, 0.006, (az + bz) / 2], 0, { collide: false }); };
    for (const z of [29, 38, 47, 56, 71, 80, 89]) { ch(-42, z, -6.6, z); w.water(-42, z - 0.09, -6.6, z + 0.09, gy + 0.024); for (const x of CX) { if (x === CX[0] && z === 71 || x === CX[1] && z === 71) continue; G.box('barro', [1.3, 0.05, 1.3], [x, 0.012, z], 0, { collide: false }); G.add(P.naranjo({ seed: Math.abs(Math.round(x * 3 + z)), h: 4 + (Math.round(z) % 4) * 0.25, fruit: 7 }), x, z, x * 40 + z * 17); } } for (const x of [-37.1, -10.2]) ch(x, 29, x, 89);
    G.add(U.fountain({ kind: 'patio' }), fx, fz, 0);
    // the Admiral's things: the bier his four heralds have put down, his suitcase, and the lead box with what there is of him
    { const x = -14.75, z = 66.1; G.add(P.forma('andas', { solid: [2.2, 0.65, 0.86] }), x, z, 0); G.add(manto(M), x + 0.32, z, 0, 0.657);
      const plomo = new THREE.MeshStandardMaterial({ color: 0x6d7278, roughness: 0.55, metalness: 0.55 }), caja = new THREE.Group(), tapa = new THREE.Group(); caja.add(P.forma('cajaplomo', { as: { plata: plomo } })); { const q = P.forma('tapaplomo', { as: { plata: plomo } }); q.rotation.y = Math.PI; tapa.add(q); }
      const letras = lienzo(256, 128, g => { g.fillStyle = '#777c82'; g.fillRect(0, 0, 256, 128); escribe(g, 'D. DE LA A.', 128, 62, 34, { mano: 'romana', col: '#2c2f33' }); escribe(g, 'Per. Ate.', 128, 106, 28, { mano: 'romana', col: '#2c2f33' }); }), lt = new THREE.CanvasTexture(letras); lt.colorSpace = THREE.SRGBColorSpace; const fr = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.17), new THREE.MeshStandardMaterial({ map: lt, roughness: 0.6, metalness: 0.3 })); fr.position.set(0, 0.125, 0.1625); caja.add(fr); const polvo = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.035, 12), M.yeso); polvo.position.set(0.02, 0.035, 0); caja.add(polvo);
      tapa.name = 'tapa'; tapa.userData.dynamic = true; tapa.position.set(0, 0.24, -0.165); caja.add(tapa); H9.tapa = G.add(caja, -15.5, 66.1, -24, 0.65).dyn('tapa');
      G.add(P.forma('baul', { solid: [0.86, 0.44, 0.36] }), -17.35, 66.35, -28); G.lamp([-16.1, 2.3, 68.3], { intensity: 0.5, range: 6 });
      G.point('colon', -17.3, 66.45, 0, -28); G.point('colEspe', -16.3, 67.55, 0, 215); G.point('colCam', -18.6, 70.0, 1.55); G.point('colMira', -15.7, 65.9, 0.95); G.point('cajaCam', -15.78, 66.95, 1.9); G.point('heraCam', -16.9, 68.6, 1.7); G.point('heraMira', -13.2, 65.6, 1.15); G.point('cajaMira', -15.5, 66.1, 0.72); [[-12.1, 66.95, -110], [-11.9, 65.3, -70], [-13.7, 64.75, -20], [-15.7, 64.7, 10]].forEach(([a, b2, r], i) => G.point('heraldo' + i, a, b2, 0, r)); }
    for (const [x, z] of [[-31.4, 56], [-15.8, 56], [-31.4, 71], [-15.8, 71], [-23.6, 38], [-37, 42], [-23.6, 89]]) { G.add(P.farol({ kind: 'post2' }), x, z, 0); G.lamp([x, 3.1, z], { intensity: 1, range: 13 }); }
    for (const x of [-1.2, 5.6, -11, -24, -37]) G.add(P.farol({ kind: 'wall' }), x, pz0 + 0.5, 0, 3); for (const z of [34, 50, 78, 92]) G.add(P.farol({ kind: 'wall' }), X0 - 5.6, z, 90, 3); for (const [x, z] of [[0.95, 31], [-3.3, 46], [0.3, 80]]) G.add(P.farol({ kind: 'wall' }), x, z, -90, 3);
    for (const [x, z] of [[-73.6, 14], [-73.9, 44], [-73.7, 78]]) G.lamp([x + 1.2, 3.2, z], { intensity: 0.8, range: 11 }); clutter(G, -70.5, 50, { n: 4, kinds: ['caja', 'cesta', 'barril'], seed: 4 }); stall(G, 'fruta', -71.6, 30, 90);
    stall(G, 'perdidos', fx - 9.6, fz + 4.9, 90);
    G.point('start', fx + 1.2, fz + 11.9, 0, 180); G.point('fuente', fx + 1.8, fz + 2.9, 0, 180); w.point('quinto', dx - 1.7, pz0 + 2.4, gy, 20); w.point('torreFuera', dx, pz0 + 2.2, gy, 180); w.point('torreDentro', dx, pz0 - 1.6, gy, 180); G.point('paqui', fx - 10.7, fz + 4.9, 0, 90);
    w.folk(6, -40, 26, -8, 58, { y: gy, speed: 0.9 }); w.folk(5, -72, 12, -62, 80, { y: gy, speed: 0.9 });
    G.door('capilla', w.K.door({ w: 1.2, h: 2.3, kind: 'plank' }), X1 - 0.5, 30.5, -90, { locked: true, pins: 3, kind: 'bronce', title: 'El cuarto de los cubos', duende: 5, swing: -1.6 }); alacena(G, X1 - 0.5, 30.5, -90, { kind: 'cubos', wide: 1.15, h: 2.25, d: 0.33 });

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
    { const ex = 6.5; w.ramp('madera', 1.5, 8.5, 2.6, ex, bz + 10, 0, by); w.box('madera', [1.9, 0.2, 2.9], [ex - 0.1, by + 2.5, bz + 0.1]); for (const [x, z] of [[-0.8, 1.4], [0.7, 1.4], [-0.8, -1.2], [0.7, -1.2]]) w.box('madera', [0.12, 3.6, 0.12], [ex + x, by + 1.8, bz + z], 0, { nav: false }); w.box('madera', [0.08, 0.1, 2.7], [ex + 0.75, by + 3.5, bz + 0.1], 0, { collide: false }); w.blocker([0.15, 1.2, 2.9], [ex + 0.85, by + 3.1, bz + 0.1]); w.box('madera', [1.62, 0.1, 0.08], [ex - 0.05, by + 3.5, bz - 1.2], 0, { collide: false }); w.blocker([1.7, 1.2, 0.15], [ex - 0.05, by + 3.1, bz - 1.2]);
      w.box('madera', [0.1, 2.2, 0.1], [ex - 0.7, by + 1, bz + 4.4], 0, { nav: false }); w.box('madera', [0.1, 2.2, 0.1], [ex + 0.7, by + 1, bz + 4.4], 0, { nav: false }); w.point('andamio', ex, bz + 0.2, by + 2.6, -90); w.point('andamioPie', ex, bz + 10.6, by, 180); }
    // the windlass that holds the south bell down
    { const cz = bz + 12.5; w.add(U2.capstan(), -4.5, cz, 0, by); w.point('torno', -4.5, cz - 1.9, by, 0); for (const [x, y, z, q] of [[-1.62, 0, 9.22, 4], [-0.84, 0, 9.12, -9], [-1.26, 0.405, 9.17, 21]]) w.add(P.cajon({ w: 0.7, h: 0.4, d: 0.45, seed: 7 + q }), x, bz + z, q, by + y); }
    for (const [x, z] of [[-10, 14], [10, 14], [-11, 36], [11, 36]]) { w.blocker([0.09, 2.5, 0.09], [x, by + 1.25, z]); w.add(farolOficio(M, M.vidrioFrio, 2.37, 0.15), x, z, 0, by); w.lamp([x, by + 2.5, z], { color: COLD, intensity: 0.95, range: 10 }); }
    const crate = (x, z, s) => { w.add(P.caja({ seed: s }), x, z, s * 20, by); w.add(P.caja({ seed: s + 3 }), x + 0.62, z + 0.1, s * 33, by); w.add(P.caja({ seed: s + 5 }), x + 0.3, z, s * 12, by + 0.42); w.add(P.caja({ seed: s + 6 }), x + 0.3, z, s * 12, by + 0.84); }; crate(-9, 22, 2); crate(9.8, 27, 4); crate(-6.4, 33, 6); crate(4, 13, 8);
    for (const [n, x, z] of [['t1', -10, 12], ['t2', 10, 12], ['t3', 12.5, 24], ['t4', 11, 37], ['t5', -11, 37], ['t6', -12.5, 24], ['pie', -1.9, 9.8], ['terraza', 0, 15]]) w.point(n, x, z, by, z < bz ? 0 : 180);
    w.point('justa', 3.72, bz + 5.55, by, 176); w.point('rufina', 4.5, bz + 5.5, by, 188); w.lamp([3.8, by + 2.4, bz + 6.8], { intensity: 0.5, range: 5 });
    w.point('abajo', -1.9, 6, by, 0); w.point('vista', 12, 12, by + 3.2);

    // ================= everything outside =================
    w.add(city(w), 0, 0, 0, 0);
    for (let i = 0; i < 6; i++) w.lamp([Math.cos(i * 1.05) * 60, -40 + i * 11, Math.sin(i * 1.05) * 60], { intensity: 0.3, range: 14 });

    // the Office has been here: edicts on the landings, tape across the tower door, seals, and a barrier on the tenth landing
    const paper = (x, y, z, rot, s) => { const e = U2.wanted?.({ stage: 4, seed: s }); if (e) w.add(e, x, z, rot, y); };
    for (const j of [2, 5, 9, 13, 20, 27, 31, 33]) { const q = at(j, -1.08, -W + 0.03, 1.55); paper(q[0], q[1], q[2], ROT(j), j); }
    paper(-0.4, gy + 1.65, pz0 + 0.5, 0, 1); w.point('edicto', -0.4, pz0 + 1.6, gy, 180); paper(-4.2, by + 1.6, 7.98, 0, 4);
    let cinta = null; const tape = U2.cordon?.({ len: 3.4 }); if (tape) { tape.traverse(o => { delete o.userData.collider; }); cinta = w.add(tape, dx, pz0 + 1.5, 0, gy); }
    { const p = new Part(M); for (const x of [-1.32, 1.32]) { p.box('madera', 0.12, 1.1, 0.12, x, 0.55, 0); p.box('madera', 0.12, 0.1, 0.6, x, 0.05, 0); } for (let i = 0; i < 9; i++) p.put(i % 2 ? 'cal' : 'almagra', lathe([[i ? 0.0385 - i * 0.0012 : 0.0005, -0.157], [0.0385 - i * 0.0012, -0.156], [0.0373 - i * 0.0012, 0.156], [i < 8 ? 0.0373 - i * 0.0012 : 0.0005, 0.157]], Q.detail === 2 ? 9 : 24, { sub: 1 }), new THREE.Matrix4().makeRotationZ(0.128).setPosition(1.32 - i * 0.04, 1.2 + i * 0.31, 0.02)); const q = at(9, 0, 1.25); w.add(p.done('barrera'), q[0], q[2], ROT(9), q[1]); w.point('puesto', at(9, 0.2, 0)[0], at(9, 0.2, 0)[2], q[1], ROT(9) - 90); w.point('ruido', on(10, 5)[0], on(10, 5)[2], on(10, 5)[1], ROT(10)); const c = at(8, 0.3, 0.6, 1.9); w.point('camControl', c[0], c[2], c[1]); }
    { const q = at(6, -0.95, -1.0); w.add(P.cesta({ seed: 4 }), q[0], q[2], 20, q[1]); for (const [a, b, h] of [[0, 0, 0.3], [0.13, 0.08, 0.28], [-0.1, 0.1, 0.29]]) w.add(P.orange(), q[0] + a, q[2] + b, 0, q[1] + h - 0.08); w.point('cesta', q[0], q[2], q[1]); }
    w.point('borde', 4.6, 0, Y(14) - 1, -90); w.point('tabla', 2.2, 0, Y(14) - 1, -90); w.point('tablaM', 0.6, 0.6, Y(14) - 1, 90); w.point('mateo', -2.9, 0, Y(14) - 1, 90); w.point('bajo', -4.9, 0, Y(16) - 1, -90);
    // things to find
    let np = 0; const pk = (kind, p, o) => w.pickup(kind, p[0], p[2], p[1], { id: 'giralda:' + kind + np++, ...o }), O = 'orange', D = 'duende';
    for (const p of [[-21, gy, 52], [-28, gy, 46], [-17.6, gy, 66.5], [-26.6, gy, 72], [-66, gy, 40], [-10, gy, 33], on(6, 2), on(6, 7), on(7, 1), on(7, 1.8, 0.8), at(6, 0.9, 0.6), on(12, 5), on(20, 6), at(21, 0, 0), R[22](2, 2.4), on(26, 6), [-13, by, 30], [13, by, 18]]) pk(O, p);
    for (const p of [[-43.4, gy, 11.5], [-48.6, gy, 96], [-94, gy, 63], [-57.5, gy + 0.36, 82], R[3](2.4, 4.6), R[8](2.2, 3), at(11, 0.8, -0.8), R[10](2.6, 4.4), R[24](2.6, 4.4), at(29, 0.8, -0.8), R[30](1, 4.6), [15.5, by, 40.5], [-15.5, by, 9.5]]) pk(D, p);
    pk('tile', R[14](1.0, 7.0 - 0.9), { codex: 'tile_justa', n: 3 }); pk('tile', R[24](2.7, 2.6), { codex: 'tile_rampas', n: 5 });
    // lanterns the familiares carry: laid down here so the renderer has a light for each, moved by the chapter
    const carried = []; for (let i = 0; i < 4; i++) carried.push(w.lamp([0, -60 - i, 0], { color: COLD, intensity: 0, range: 8 }));

    w.zone('torre', -7.6, -7.6, 7.6, 7.6); w.zone('hueco', -4.1, -4.1, 4.1, 4.1);
    w.handles = { ...H9, map, cinta: () => cinta?.dyn?.('tape'), bel: B, stage, cargas, carried, R };
  },
};
