// The Castillo de San Jorge of Sevilla de Abajo, seat of the Holy Office. Three floors:
//   y 0   the upper cells (Espe's), the long gallery, the tribunal, the King's chapel, the yard, the Registro, the room without a door
//   y -4  the dry drain, the confiscated goods, the lower passage, the deep cells and Mateo
//   y -6  the drowned postern on the buried river
// It stands on its real ground (castillo_plan.js): between the bridge, the river and the Callejon de la Inquisicion, under the market that covers it
// now, with Calle San Jorge at -z and the river at +z. This is the plan of chapter 7 (triana_plan.js) seen from the other side: turned half round,
// castle (x, z) = (-42.1 - X, -64.2 - Z). So the yard backs on the houses of Calle Castilla, the small door Espe opened in chapter 7 is in the wall at
// (29, -2.6), and the way down to the river is the Callejon's own flight of steps, which runs there Above too. FRAMES moves what was drawn elsewhere.
// Everything is under a roof except the yard and the Callejon, so every point and pickup here gives its height (a ray from above would find the roof).
import * as THREE from 'three';
import { vault, houseRow } from './lib.js';
import { buildReal, framed, closeStreet } from './real.js';
import { callejon } from './callejon.js';
import PLAN from './castillo_plan.js';
import { lienzo, escribe, letrerillo } from '../rotulo.js';
import { fine, half, Malla } from '../fino.js';
import { fardo } from '../cantos.js';

/** The seat of a waiting room bench: one shell of moulded plastic, seat and back in a piece, 9 mm thick. y 0.42 is the bar it is screwed to. */
function asiento(mat) {
  // from the front lip to the top of the back: [z, y, half width, how much its sides turn up]
  const L = [[0.245, 0.43, 0.2, 0], [0.24, 0.462, 0.222, 0.004], [0.2, 0.475, 0.236, 0.012], [0.08, 0.462, 0.242, 0.024], [-0.08, 0.452, 0.242, 0.03], [-0.17, 0.462, 0.24, 0.034], [-0.212, 0.5, 0.238, 0.034], [-0.234, 0.58, 0.238, 0.034], [-0.252, 0.72, 0.236, 0.032], [-0.268, 0.84, 0.226, 0.026], [-0.274, 0.89, 0.196, 0.02], [-0.276, 0.908, 0.13, 0.016]];
  const curve = new THREE.CatmullRomCurve3(L.map(p => new THREE.Vector3(p[0], p[1], p[2])), false, 'centripetal'), side = new THREE.CatmullRomCurve3(L.map((p, i) => new THREE.Vector3(i / 11, p[3], 0))), [n, m] = half() ? [15, 8] : [34, 16], g = new Malla(1400), A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), D = new THREE.Vector3();
  const at = (t, u, o) => { t = Math.min(1, Math.max(0, t)); const c = curve.getPoint(t), k = curve.getTangent(t), up = side.getPoint(t).y, e = Math.abs(u) ** 3.2 * up, l = Math.hypot(k.x, k.y) || 1; return o.set(u * c.z, c.y - k.x / l * e, c.x + k.y / l * e); };
  for (const back of [0, 1]) { const i0 = g.nv; g.room((n + 1) * (m + 1), 0);
    for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const t = i / n, u = j / m * 2 - 1; at(t, u, A); at(t + 0.004, u, B).sub(at(t - 0.004, u, D)); at(t, u + 0.02, C).sub(at(t, u - 0.02, D)); const N = C.cross(B).normalize(), rim = Math.abs(u) > 0.999 || i === 0 || i === n, k = back ? rim ? 0 : -0.009 : 0; g.v(A.x + N.x * k, A.y + N.y * k, A.z + N.z * k, back ? -N.x : N.x, back ? -N.y : N.y, back ? -N.z : N.z, A.x, t * 0.9); }
    g.grid(i0, n + 1, m + 1, !!back); }
  const G = new THREE.Group(), me = new THREE.Mesh(g.geometry(), mat); me.castShadow = me.receiveShadow = true; G.add(me); return G;
}
export const COLD = 0xe4ecff;
const T = 0.6;                                         // thickness of the walls between rooms

/** A wisp of straw: n stalks of about `len` m that leave the origin along +Y and open by `spread`; flat ones lie on the floor. */
export function paja(n, len, spread = 0.6, seed = 1, flat = 0) {
  let a = seed * 9301 + 49297; const r = () => (a = (a * 1664525 + 1013904223) % 4294967296) / 4294967296, V = [], C = [], c = new THREE.Color();
  for (let i = 0; i < n; i++) {
    const q = r() * 6.283, L = len * (0.6 + 0.6 * r()), w = 0.0035 + 0.003 * r(); c.setHSL(0.115 + 0.02 * r(), 0.45, 0.42 + 0.2 * r());
    const s = flat ? [Math.cos(q) * flat * Math.sqrt(r()), 0.006 + 0.03 * r(), Math.sin(q) * flat * Math.sqrt(r())] : [Math.cos(q) * 0.02, 0, Math.sin(q) * 0.02], k = r() * spread, t = r() * 6.283, d = flat ? [Math.cos(t), 0.12 * r(), Math.sin(t)] : [Math.sin(k) * Math.cos(q), Math.cos(k), Math.sin(k) * Math.sin(q)], e = s.map((v, j) => v + d[j] * L), o = [-d[2] * w, flat ? 0 : w, d[0] * w];
    V.push(s[0] - o[0], s[1] - o[1], s[2] - o[2], s[0] + o[0], s[1] + o[1], s[2] + o[2], e[0], e[1], e[2]); for (let j = 0; j < 3; j++) C.push(c.r, c.g, c.b);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.computeVertexNormals();
  const o = new THREE.Group(); o.add(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: THREE.DoubleSide }))); return o;
}

/** Olavide's plan of the lower floor, in chalk on the wall, to scale: 0.05 m to the metre. What he paces he draws. */
function planoTiza() {
  const W = 512, Hh = 384, k = 12.4, c = lienzo(W, Hh, g => {
    const X = x => 40 + (x + 36) * k, Y = z => 26 + (z - 24) * 8.6; let a = 7; const r = () => (a = (a * 16807) % 2147483647) / 2147483647 - 0.5; g.lineCap = 'round';
    const line = (x0, y0, x1, y1, w = 2.6) => { const n = Math.max(2, Math.hypot(x1 - x0, y1 - y0) / 7 | 0); for (let p = 0; p < 2; p++) for (let i = 0; i < n; i++) { g.strokeStyle = `rgba(240,240,230,${0.5 + r() * 0.5})`; g.lineWidth = w * (0.7 + r() * 0.5); g.beginPath(); g.moveTo(x0 + (x1 - x0) * i / n + r() * 1.6, y0 + (y1 - y0) * i / n + r() * 1.6); g.lineTo(x0 + (x1 - x0) * (i + 1) / n + r() * 1.6, y0 + (y1 - y0) * (i + 1) / n + r() * 1.6); g.stroke(); } };
    const rm = (x0, z0, x1, z1) => { line(X(x0), Y(z0), X(x1), Y(z0)); line(X(x1), Y(z0), X(x1), Y(z1)); line(X(x1), Y(z1), X(x0), Y(z1)); line(X(x0), Y(z1), X(x0), Y(z0)); };
    rm(-36, 34, -7.7, 37.6); rm(-22, 24, -12, 33.4); rm(-29.4, 25, -22.6, 29); rm(-10.3, 24, -7.7, 33.4); rm(-34.5, 51.1, -25.5, 58.7); for (let i = 0; i < 3; i++) { rm(-35, 38.6 + i * 4, -31.4, 42.2 + i * 4); rm(-28.6, 38.6 + i * 4, -25, 42.2 + i * 4); } rm(-16, 38.2, -12.4, 41); for (let i = 0; i < 7; i++) line(X(-10), Y(26 + i), X(-8), Y(26 + i), 1.6);
    for (let i = 1; i < 7; i++) line(X(-36 + i * 4.2), Y(35.2), X(-36 + i * 4.2), Y(36.4), 2);
    const t = (s, x, y, h, o = {}) => escribe(g, s, x, y, h, { mano: 'tiza', col: '#f1f0e6', ...o }); t('42 pasos', X(-22), Y(37), 15); t('EL PATIO', X(-2.4), Y(27), 15); t('el libro', X(-2.4), Y(30.4), 14); t('EL RÍO', X(-8), Y(55), 22); t('por aquí el agua', X(-9), Y(49), 14); t('ESCALA', X(-15), Y(44.2), 13); line(X(-20), Y(45.6), X(-10), Y(45.6), 3); for (let i = 0; i <= 2; i++) line(X(-20 + i * 5), Y(45), X(-20 + i * 5), Y(46.2), 2.4);
    line(X(-24), Y(53), X(-14), Y(53), 2.2); line(X(-14), Y(53), X(-15), Y(52.2), 2.2); line(X(-14), Y(53), X(-15), Y(53.8), 2.2); for (let i = 0; i < 5; i++) { const y = Y(57 + i * 0.9); for (let x = X(-22); x < X(6); x += 22) { line(x, y, x + 9, y - 3, 1.5); line(x + 9, y - 3, x + 18, y, 1.5); } }
  }), m = new THREE.CanvasTexture(c); m.colorSpace = THREE.SRGBColorSpace; m.anisotropy = 4;
  const o = new THREE.Group(); o.add(new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.8), new THREE.MeshStandardMaterial({ map: m, transparent: true, roughness: 1, polygonOffset: true, polygonOffsetFactor: -2 }))); return o;
}
/** A chalk line across the floor, with its number. */
function raya(n) {
  const c = lienzo(128, 96, g => { g.lineCap = 'round'; for (let i = 0; i < 26; i++) { g.strokeStyle = `rgba(240,240,230,${0.35 + (i * 37 % 60) / 100})`; g.lineWidth = 5; g.beginPath(); g.moveTo(8 + (i * 13 % 9), 80 + (i * 7 % 5)); g.lineTo(118 - (i * 11 % 14), 78 + (i * 5 % 6)); g.stroke(); } escribe(g, String(n), 64, 58, 40, { mano: 'tiza', col: '#f1f0e6' }); }), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.54), new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 1, polygonOffset: true, polygonOffsetFactor: -2 })), o = new THREE.Group(); m.rotation.x = -Math.PI / 2; o.add(m); return o;
}

export const FRAMES = w => ({
  P: framed(w, 7.8, 16, 0),            // the steps, the hall of the drowned postern and the culvert: the river end of the Callejon
  C: framed(w, 27.1, -54.6, 180),      // the mouth of the Callejon, in chapter 7's metres
});

export default {
  id: 'castillo', name: 'Castillo de San Jorge', music: 'inquisicion', room: 0.7,
  build(W) {
    let w = W;                                          // the frame being built in: every small builder below follows it
    const { K, P, M } = W, U2 = W.eng.U2, F = FRAMES(W), H = W.handles = { map: PLAN, F };
    w.mood('below', { fogDensity: 0.016, hemi: 0.5 }); w.surface = 'step_stone';

    // ---------- small builders ----------
    // A wall along x (axis 'x', at z = c) or along z (axis 'z', at x = c), from a to b, with openings [middle, width, height].
    const wall = (axis, c, a, b, y, h, gaps = [], { t = T, mat = 'piedra', floor = 'losa' } = {}) => {
      const put = (p, q, y0, y1) => { if (q - p < 0.02 || y1 - y0 < 0.02) return; const L = q - p, m = (p + q) / 2, s = axis === 'x' ? [L, y1 - y0, t] : [t, y1 - y0, L]; w.box(mat, s, axis === 'x' ? [m, (y0 + y1) / 2, c] : [c, (y0 + y1) / 2, m]); };
      let p = a; for (const [m, gw, gh, sill = 0] of [...gaps].sort((q, r) => q[0] - r[0])) {
        put(p, m - gw / 2, y - 0.5, y + h); put(m - gw / 2, m + gw / 2, y + gh, y + h); p = m + gw / 2;
        if (sill !== null) w.box(floor, axis === 'x' ? [gw, 0.5, t] : [t, 0.5, gw], axis === 'x' ? [m, y - 0.25, c] : [c, y - 0.25, m]);
      } put(p, b, y - 0.5, y + h);
    };
    // A room: floor, ceiling and the sides it is given (n s e w: lists of openings; a side left out is somebody else's wall).
    const room = (x0, z0, x1, z1, { y = 0, h = 5, floor = 'losa', mat = 'piedra', roof = true, n, s, e, w: ww, zoc = true } = {}) => {
      if (floor) w.ground(floor, x0, z0, x1, z1, y);
      if (roof) { w.box('ladrillo', [x1 - x0 + 2 * T, 0.3, z1 - z0 + 2 * T], [(x0 + x1) / 2, y + h + 0.15, (z0 + z1) / 2], 0, { nav: false });
        const lx = x1 - x0 >= z1 - z0, L = lx ? x1 - x0 : z1 - z0, k = Math.max(1, Math.round(L / 3.2)); for (let i = 0; i < k; i++) { const q = (i + 0.5) / k * L; w.box('madera', lx ? [0.26, 0.28, z1 - z0] : [x1 - x0, 0.28, 0.26], lx ? [x0 + q, y + h - 0.14, (z0 + z1) / 2] : [(x0 + x1) / 2, y + h - 0.14, z0 + q], 0, { collide: false }); } }
      const o = { mat, floor: floor ?? 'losa' };
      if (n) wall('x', z0 - T / 2, x0 - T, x1 + T, y, h, n, o); if (s) wall('x', z1 + T / 2, x0 - T, x1 + T, y, h, s, o);
      if (ww) wall('z', x0 - T / 2, z0, z1, y, h, ww, o); if (e) wall('z', x1 + T / 2, z0, z1, y, h, e, o);
    };
    // The Office's lantern on a wall: a square iron cage with four white panes. (x, z) is the wall face, rot the way it looks.
    const glass = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xdfe8ff, emissiveIntensity: 2.4, roughness: 0.4 });
    const lantern = (x, z, rot, y = 0, { k = 1, range = 9.5, hy = 2.9 } = {}) => {
      const g = new THREE.Group(), add = (m, sx, sy, sz, px, py, pz) => { const q = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), m); q.position.set(px, py, pz); g.add(q); };
      add(M.hierro, 0.16, 0.34, 0.03, 0, 0.12, 0.015); add(M.hierro, 0.035, 0.035, 0.42, 0, 0.26, 0.2); add(M.hierro, 0.03, 0.12, 0.03, 0, 0.2, 0.36);
      add(glass, 0.17, 0.3, 0.17, 0, -0.05, 0.36); add(M.hierro, 0.24, 0.04, 0.24, 0, 0.12, 0.36); add(M.hierro, 0.14, 0.07, 0.14, 0, 0.17, 0.36); add(M.hierro, 0.22, 0.035, 0.22, 0, -0.21, 0.36);
      for (const a of [-1, 1]) for (const b of [-1, 1]) add(M.hierro, 0.02, 0.32, 0.02, a * 0.09, -0.05, 0.36 + b * 0.09);
      g.userData = { lights: [{ pos: [0, -0.05, 0.5], color: COLD, intensity: k, range }] }; return w.add(g, x, z, rot, y + hy);
    };
    // A leaf of the cells as one of the world's doors, so that g.door and the lock game know it.
    const leafDoor = (id, h, name, lock, opts) => {
      const l = h.dyn(name); h.holder.updateMatrixWorld(true); const bb = new THREE.Box3().setFromObject(l), c = bb.getCenter(new THREE.Vector3()), s = bb.getSize(new THREE.Vector3());
      w.doors[id] = { id, h: { holder: { quaternion: new THREE.Quaternion() } }, leaves: [l], open: 0, target: opts.open ? 1 : 0, locked: !!opts.locked, opts, swing: opts.swing ?? 1.5, base: [l.rotation.y], kin: null, box: { size: [Math.max(0.14, s.x), s.y, Math.max(0.14, s.z)], c }, pos: c.clone(), lock: lock.clone() };
    };
    const box = (m, sx, sy, sz, x, y, z, r = 0, o) => w.box(m, [sx, sy, sz], [x, y, z], r, o), deco = { collide: false };
    // A clerk's desk: a 1950s typewriter on it, carbon paper, a stamp.
    const desk = (x, z, r = 0, y = 0) => { const a = r * Math.PI / 180, at = (dx, dz) => [x + dx * Math.cos(a) + dz * Math.sin(a), z - dx * Math.sin(a) + dz * Math.cos(a)], b = (m, sx, sy, sz, dx, dy, dz) => { const [px, pz] = at(dx, dz); box(m, sx, sy, sz, px, y + dy, pz, r, deco); };
      b('madera', 1.5, 0.05, 0.75, 0, 0.75, 0); b('madera', 0.4, 0.7, 0.68, -0.5, 0.37, 0); b('madera', 0.4, 0.7, 0.68, 0.5, 0.37, 0); b('madera', 0.6, 0.5, 0.03, 0, 0.5, 0.3);
      b('hierro', 0.36, 0.1, 0.34, 0, 0.83, 0); b('negro', 0.3, 0.09, 0.16, 0, 0.91, 0.06); b('negro', 0.42, 0.06, 0.06, 0, 0.96, 0.08); b('yeso', 0.22, 0.2, 0.01, 0, 1.06, 0.09); for (let i = 0; i < 3; i++) b('yeso', 0.3, 0.012, 0.025, 0, 0.885, -0.06 - i * 0.035);
      b('yeso', 0.23, 0.08, 0.31, 0.5, 0.82, 0.02); b('negro', 0.21, 0.006, 0.3, 0.53, 0.864, 0.02); b('madera', 0.05, 0.12, 0.05, -0.5, 0.84, 0); b('almagra', 0.12, 0.02, 0.08, -0.5, 0.78, 0.18); w.blocker([1.5, 0.85, 0.75], [x, y + 0.42, z], r); };
    // Steel filing cabinets of the 1960s, in a castle of 1171.
    const cabinets = (x, z, r, n = 3, y = 0, seed = 1) => { const a = r * Math.PI / 180; for (let i = 0; i < n; i++) { const d = (i - (n - 1) / 2) * 0.52, px = x + d * Math.cos(a), pz = z - d * Math.sin(a), hh = 1.35 + ((i * 7 + seed) % 3) * 0.02; box('hierro', 0.5, hh, 0.6, px, y + hh / 2, pz, r); for (let k = 0; k < 4; k++) { const fx = Math.sin(a) * 0.306, fz = Math.cos(a) * 0.306; box('negro', 0.46, 0.012, 0.02, px + fx, y + 0.05 + (k + 1) * 0.32, pz + fz, r, deco); box('plata', 0.13, 0.025, 0.03, px + fx, y + 0.24 + k * 0.32, pz + fz, r, deco); } if ((i + seed) % 2) box('yeso', 0.34, 0.16, 0.26, px, y + hh + 0.08, pz, r + 8, deco); } };
    // A wall of ledgers: shelves along local x, looking along +z.
    const ledgers = (x, z, r, len, h, y = 0, seed = 1) => { const a = r * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), put = (m, sx, sy, sz, dx, dy, dz) => box(m, sx, sy, sz, x + dx * c + dz * s, y + dy, z - dx * s + dz * c, r, deco), mats = ['madera', 'tierra', 'almagra', 'barro', 'negro', 'yeso', 'tronco'];
      put('madera', len, h, 0.04, 0, h / 2, -0.2); let q = seed * 13; const R = () => ((q = (q * 1103515245 + 12345) & 0x7fffffff) >> 8) % 1000 / 1000, n = Math.round(h / 0.52); for (let i = 0; i <= n; i++) put('maderaClara', len, 0.04, 0.42, 0, 0.06 + i * (h - 0.1) / n, 0);
      for (let i = 0; i <= Math.round(len / 1.5); i++) put('maderaClara', 0.05, h, 0.42, -len / 2 + 0.025 + i * (len - 0.05) / Math.round(len / 1.5), h / 2, 0);
      for (let i = 0; i < n; i++) { let u = -len / 2 + 0.08; while (u < len / 2 - 0.3) { const t = 0.16 + R() * 0.3, hh = 0.28 + R() * 0.12; if (R() > 0.1) put(mats[Math.floor(R() * mats.length)], t - 0.012, hh, 0.28 + R() * 0.05, u + t / 2, 0.09 + i * (h - 0.1) / n + hh / 2, 0.02); u += t; } }
      w.blocker([len, h, 0.45], [x, y + h / 2, z], r); };
    const pier = (x, z, y = 0, h = 5, s = 0.8) => { box('piedra', s, h, s, x, y + h / 2, z); box('piedra', s + 0.16, 0.45, s + 0.16, x, y + 0.22, z, 0, deco); box('piedra', s + 0.16, 0.25, s + 0.16, x, y + h - 0.4, z, 0, deco); };
    const sign = (t, x, y, z, r, ww = 1.1, hh = 0.34) => w.sign(t, x, y, z, r, { w: ww, h: hh });

    // ---------- the upper cells: x -4.8..4.8, z 23.25..36.75 ----------
    const A = H.cellsA = w.add(U2.cellBlock({ cells: 6 }), 0, 30, 0);
    for (let i = 0; i < 6; i++) leafDoor('celda' + i, A, 'door' + i, A.anchor('lock' + i), { script: true });
    room(-3, 36.75, 3, 40.6, { h: 3.6, s: [], e: [], w: [] }); wall('x', 36.5, -3.6, 3.6, 0, 3.6, [[0, 2.62, 3.6]], { t: 0.5 });   // the turnkeys' room, a dead end
    desk(-1.6, 38.6, 90); cabinets(2.6, 38.8, -90, 4); lantern(0, 40.6, 180, 0, { k: 0.5, hy: 2.3 }); sign('Objetos pinchantes', 0, 2.9, 40.58, 180);

    // ---------- the long gallery: x -30..9, z 19.25..23.25 ----------
    room(-30, 19.25, 9, 23.25, { n: [[0, 2.6, 3.6], [-12.5, 2.6, 3.4], [-25.7, 1.1, 2.2]], s: [[0, 2.62, 3.66], [-26.5, 1.1, 2.2], [-17, 7, 4], [-9, 2.4, 3.2], [7.2, 1.1, 2.2]], e: [], w: [] });
    for (const x of [-22.5, -17.5, -5, 4.6]) { pier(x, 19.6); if (x !== -17.5) pier(x, 22.9); }
    for (const [x, z, r] of [[-20, 19.25, 0], [-6.6, 23.25, 180], [2.4, 19.25, 0], [-28.6, 19.25, 0]]) lantern(x, z, r);
    // the front desk of the Jefatura, in a recess of the gallery, with its queue and its take-a-number machine
    room(-20.9, 23.85, -13.1, 27.7, { h: 4.4, s: [], e: [], w: [] });
    const fd = H.desk = w.add(U2.frontDesk({ w: 5 }), -17, 25.6, 180); for (const k of ['clerk', 'queue0', 'queue1', 'queue2', 'queue3', 'number']) { const q = fd.anchor(k); w.point('fd_' + k, q.x, q.z, 0, k === 'clerk' ? 180 : 0); }
    w.add(U2.badgeSign({ w: 1.6 }), -17, 23.2, 180, 4.15); lantern(-13.1, 25, -90, 0, { k: 0.3, hy: 3 });
    [[-21.3, 1], [-20.5, 2], [-19.1, 3], [-16.4, 4], [-15.6, 4], [-14.8, 4]].forEach(([x, st], i) => w.add(U2.wanted({ stage: st, seed: i + 1 }), x, 19.27, 0, 1.25 + (i % 2) * 0.05)); w.add(U2.buzon(), -11, 22.8, 180);
    // steel by the door: a rack of rapiers, and the halberds of the guard at the way out to the yard
    { const rack = (x, z) => { for (const y of [0.35, 1.0]) box('madera', 1.5, 0.07, 0.16, x, y, z, 0, deco); for (const s of [-0.75, 0.75]) box('madera', 0.07, 1.1, 0.18, x + s, 0.55, z, 0, deco);
        for (let i = 0; i < 6; i++) { const X = x - 0.55 + i * 0.22; box('negro', 0.035, 0.85, 0.03, X, 0.62, z, 0, deco); box('bronce', 0.18, 0.025, 0.025, X, 1.07, z, 0, deco); box('bronce', 0.02, 0.13, 0.06, X + 0.05, 1.13, z, 0, deco); box('hierro', 0.03, 0.17, 0.03, X, 1.16, z, 0, deco); } };
      const halberd = (x, z) => { box('madera', 0.045, 2.3, 0.045, x, 1.15, z, 0, deco); box('hierro', 0.035, 0.42, 0.02, x, 2.48, z, 0, deco); box('hierro', 0.24, 0.3, 0.02, x + 0.14, 2.2, z, 0, deco); box('hierro', 0.16, 0.06, 0.02, x - 0.1, 2.24, z, 0, deco); };
      rack(-19.6 + 6.9, 19.5); for (const i of [0, 1, 2]) halberd(-10.9 + i * 0.4, 19.45); }
    // the interview room: a table, two chairs, a desk lamp, and a confessional lattice with somebody behind it
    room(-29, 14.7, -22.6, 18.65, { h: 3, mat: 'cal', n: [], e: [], w: [] });
    w.door('entrevista', K.door({ w: 1.06, h: 2.16, kind: 'iron', t: T - 0.1 }), -25.7, 18.95, 180, { script: true, open: true, inward: true });
    box('hierro', 1.5, 0.06, 0.8, -25.7, 0.75, 16.5, 0, deco); for (const x of [-0.65, 0.65]) for (const z of [-0.32, 0.32]) box('hierro', 0.05, 0.75, 0.05, -25.7 + x, 0.37, 16.5 + z, 0, deco); w.blocker([1.5, 0.8, 0.8], [-25.7, 0.4, 16.5]);
    for (const [x, z, q] of [[-25.7, 17.35, 180], [-26.2, 15.6, 0], [-25.1, 15.55, 0]]) { const n = w.boxes.length, m = w.navBoxes.length; w.add(P.silla({ seed: 1 }), x, z, q); if (z > 17) { w.boxes.length = n; w.navBoxes.length = m; } }   // nothing solid where she sits
    box('negro', 0.16, 0.03, 0.16, -26.25, 0.8, 16.4, 0, deco); box('hierro', 0.025, 0.42, 0.025, -26.25, 1.0, 16.4, 0, deco); box('hierro', 0.3, 0.025, 0.025, -26.12, 1.21, 16.4, 0, deco); box('almagra', 0.14, 0.09, 0.14, -25.98, 1.17, 16.4, 0, deco); H.flexo = w.lamp([-25.95, 1.3, 16.45], { intensity: 0.5, range: 6 });
    box('negro', 0.03, 1.1, 1.9, -22.64, 1.75, 16.6, 0, deco); for (let i = -9; i <= 9; i++) box('madera', 0.03, 1.1, 0.025, -22.7, 1.75, 16.6 + i * 0.1, 0, deco); for (let i = 0; i <= 11; i++) box('madera', 0.03, 0.025, 1.9, -22.72, 1.2 + i * 0.1, 16.6, 0, deco); for (const z of [-1, 1]) box('madera', 0.08, 1.3, 0.1, -22.7, 1.75, 16.6 + z, 0, deco); for (const y of [1.12, 2.38]) box('madera', 0.08, 0.1, 2.1, -22.7, y, 16.6, 0, deco);
    { const g = new THREE.Group(), q = new THREE.Group(); q.name = 'puntos'; q.userData.dynamic = true; for (let i = 0; i < 15; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 6), glass), t = (i - 7) / 7; m.position.set(0, 0.42 - Math.abs(t) * 0.55, t * 0.42); q.add(m); } g.add(q); H.puntos = w.add(g, -22.735, 16.6, 0, 1.75).dyn('puntos'); H.puntos.visible = false; }
    for (let i = 0; i < 5; i++) { const x = 5.2 + i * 0.62; if (i === 3) continue; if (fine()) { w.add(asiento(w.M.naranja), x, 19.62, 0); for (const q of [-0.13, 0.13]) box('hierro', 0.03, 0.03, 0.3, x + q, 0.425, 19.62, 0, deco); } else { box('naranja', 0.5, 0.05, 0.46, x, 0.46, 19.62, 0, deco); box('naranja', 0.5, 0.42, 0.05, x, 0.72, 19.4, 0, deco); } } box('hierro', 3.1, 0.06, 0.1, 6.4, 0.38, 19.6, 0, deco);
    for (const x of [5.05, 7.75]) { box('hierro', 0.06, 0.36, 0.06, x, 0.19, 19.6, 0, deco); box('hierro', 0.07, 0.03, 0.46, x, 0.015, 19.6, 0, deco); } w.blocker([3.1, 0.5, 0.5], [6.4, 0.25, 19.6]);
    sign('Sala del Tribunal', -2.6, 2.9, 19.3, 0, 1.3, 0.36);
    w.add(U2.banner({ h: 3.6 }), -2.3, 19.9, 0);

    // the tribunal: the hall's front door is on the gallery. x -7..7, z -1.9..18.1
    const hall = H.hall = w.add(U2.castleHall({}), 0, 8.1, 0); H.velas = hall.lights.filter(l => l.color === 0xffb45e);
    w.add(K.door({ w: 1.5, h: 2.7, kind: 'studded', t: 0.3 }), 7.5, 3.0, -90); box('piedraHumeda', 0.4, 4, 2.6, 7.95, 2, 3.0);      // the judges' own door, at the side of the dais: shut
    for (const x of [-6, 6]) lantern(x * 1.155, 14.6, x < 0 ? 90 : -90, 0, { k: 0.5, hy: 3.4 });
    w.door('tribunal', K.door({ w: 2.3, h: 3.3, kind: 'studded', t: 0.4, frame: 'piedra' }), 0, 18.95, 180, { script: true, open: true, inward: true });

    // the seals room, locked: x 5.5..9, z 23.85..27.4
    room(5.5, 23.85, 9, 27.4, { h: 3, s: [], e: [], w: [] });
    w.door('lacres', K.door({ w: 1.06, h: 2.16, kind: 'iron', t: T - 0.1 }), 7.2, 23.55, 180, { locked: true, pins: 4, kind: 'plata', title: 'El cuarto de los lacres', needs: 'ganzuas', needsText: 'Sin ganzúas, con las uñas no.', duende: 5 });
    ledgers(7.25, 27.1, 180, 3.2, 2.5, 0, 9); w.add(P.vela({ n: 5 }), 8.6, 25.4, 0, 0.76); box('madera', 0.6, 0.75, 1.2, 8.65, 0.37, 25.4);

    // the Reflection Room, a drain in its floor: x -29..-24.5, z 23.85..28.5
    room(-29, 23.85, -24.5, 28.5, { h: 3.1, floor: 'tierra', mat: 'piedraHumeda', s: [], e: [], w: [] });
    w.door('reflexion', K.door({ w: 1.06, h: 2.16, kind: 'iron', t: T - 0.1 }), -26.5, 23.55, 0, { script: true, locked: true });
    lantern(-29, 25.6, 90, 0, { k: 0.75, hy: 2.3 }); sign('Reflexione', -26.7, 2.35, 28.46, 180, 1.2, 0.36);
    const rej = new THREE.Group(); rej.add(P.rejilla({ w: 1, d: 0.9 })); rej.name = 'rejilla'; rej.userData.dynamic = true; const rh = new THREE.Group(); rh.add(rej); H.rejilla = w.add(rh, -27.4, 26.9, 0, 0.03).dyn('rejilla'); box('negro', 0.92, 0.02, 0.82, -27.4, 0.012, 26.9, 0, deco);

    // ---------- the drain, the confiscated goods and the lower passage, y -4 ----------
    const L = -4;
    room(-29.4, 25, -22.6, 29, { y: L, h: 2.4, floor: 'tierra', mat: 'piedraHumeda', n: [], s: [], w: [] });
    w.add(P.candil({}), -24.2, 28.5, 0, L + 0.42); box('madera', 0.6, 0.42, 0.4, -24.2, L + 0.21, 28.5); w.lamp([-24.2, L + 0.75, 28.4], { intensity: 0.55, range: 5 }); w.lamp([-27.4, L + 2.2, 26.9], { intensity: 0.5, range: 5, color: 0x9db8ff });
    room(-22, 24, -12, 33.4, { y: L, h: 3.3, n: [], e: [], w: [[27, 1.6, 2]] });
    wall('x', 23.7, -22.6, -11.4, L, 3.3);
    ledgers(-17, 24.3, 0, 7, 2.6, L, 4); for (const [x, z, r] of [[-19.4, 30.6, 0], [-14.6, 29.4, 90]]) ledgers(x, z, r, 3.2, 2.1, L, x * -1 | 0);
    for (let i = 0; i < 7; i++) w.dyn(i % 3 ? P.caja({ seed: i + 2 }) : P.cesta({ seed: i, fruit: false }), -20.8 + (i % 4) * 0.75, 32.6 - (i > 3 ? 0.8 : 0), i * 31, L);
    for (let i = 0; i < 3; i++) w.dyn(P.barril({}), -12.7, 25.2 + i * 0.8, 0, L); w.dyn(P.cantaro({ kind: 'botijo' }), -13.6, 24.9, 0, L);
    w.add(P.moto({}), -13.7, 32, 60, L); w.add(P.silla({ seed: 1 }), -20.6, 25.4, 70, L);
    box('madera', 1.5, 0.85, 0.7, -17, L + 0.42, 27.4); H.llavero = w.add(P.llavero({ n: 13 }), -17.2, 27.4, 0, L + 1.42); w.add(P.candil({}), -16.5, 27.4, 20, L + 0.85); box('madera', 0.04, 0.75, 0.04, -17.2, L + 1.2, 27.25, 0, deco); box('madera', 0.04, 0.04, 0.3, -17.2, L + 1.5, 27.35, 0, deco);
    // the friar of straw they burnt for want of the real one: on a chest, with his back to the shelf, and what falls off him on the floor
    box('madera', 1.25, 0.4, 0.62, -19.3, L + 0.2, 29.98); box('maderaClara', 1.31, 0.07, 0.68, -19.3, L + 0.435, 29.98); for (const x of [-0.42, 0.42]) box('hierro', 0.05, 0.42, 0.64, -19.3 + x, L + 0.215, 29.98, 0, deco); w.add(paja(260, 0.2, 0, 5, 0.95), -19.3, 29.35, 0, L); w.add(paja(70, 0.16, 0, 9, 0.5), -18.2, 29.5, 0, L);
    box('madera', 0.04, 0.62, 0.04, -20.8, L + 2.75, 28.7, 0, deco); w.add(P.candil({}), -20.8, 28.7, 40, L + 2.3); w.lamp([-20.7, L + 2.35, 28.55], { intensity: 0.85, range: 6 });
    lantern(-17, 33.4, 180, L, { k: 0.55, range: 7.5, hy: 2.5 }); sign('Decomisos', -15.2, L + 2.3, 33.36, 180);
    w.door('decomisos', K.door({ w: 1.56, h: 2.26, kind: 'plank', t: T - 0.1 }), -17, 33.7, 180, { y: L, locked: true, pins: 3, kind: 'hierro', title: 'Decomisos, por dentro', needs: 'ganzuas', needsText: 'Las ganzúas están ahí mismo, encima de la mesa.' });

    room(-36, 34, -7.7, 37.6, { y: L, h: 3.6, n: [[-17, 1.6, 2.3], [-9, 2.6, 3.6]], s: [[-30, 2.62, 3.6], [-14.2, 2.4, 2.6], [-22.4, 1.8, 2.4]], e: [], w: [] });
    lantern(-26, 34, 0, L, { hy: 2.6 }); lantern(-12.2, 34, 0, L, { hy: 2.6, k: 0.9 }); lantern(-34.6, 37.6, 180, L, { hy: 2.6, k: 0.8 });
    // the passage, paced by don Pablo de Olavide: a line of chalk every seven steps, and at forty-two the plan of it all on the wall
    for (let i = 1; i < 7; i++) w.add(raya(i * 7), -36 + i * 4.2, 36.55, 180, L + 0.012); w.add(planoTiza(), -10.4, 37.585, 180, L + 1.75);
    room(-16, 38.2, -12.4, 41, { y: L, h: 2.9, s: [], e: [], w: [] }); cabinets(-14.2, 40.6, 180, 6, L, 2);   // dark: a filing room without a lamp
    room(-23.6, 38.2, -21.2, 40, { y: L, h: 2.6, s: [], e: [], w: [] });
    for (const x of [-28, -19.6]) { pier(x, 34.3, L, 3.6, 0.7); pier(x, 37.3, L, 3.6, 0.7); }

    // the deep cells (their turnkey's end is on the passage) and Mateo's chamber: z 37.6..51.1, then to 58.7
    const B = H.cellsB = w.add(U2.cellBlock({ cells: 6 }), -30, 44.35, 180, L);
    for (let i = 0; i < 6; i++) leafDoor('honda' + i, B, 'door' + i, B.anchor('lock' + i), { script: true, open: i === 3 });
    room(-34.5, 51.1, -25.5, 58.7, { y: L, h: 4.4, floor: 'tierra', mat: 'piedraHumeda', s: [], e: [], w: [] }); wall('x', 50.85, -35.1, -24.9, L, 4.4, [[-30, 2.62, 3.66]], { t: 0.5, mat: 'piedraHumeda' });
    for (const x of [-33.4, -26.6]) pier(x, 57.6, L, 4.4); lantern(-34.5, 54.6, 90, L, { k: 0.45, range: 8, hy: 2.8 }); box('piedra', 1.9, 0.3, 1.9, -30, L + 0.15, 56); sign('Muestra', -30, L + 3.1, 58.66, 180, 1, 0.34);
    w.water(-34.5, 57.2, -25.5, 58.7, L + 0.03, {});

    // the stairs up from the passage to the gallery: x -10.3..-7.7, z 23.85..34
    // a flight of steps; the nav mesh gets a slope in their place (Recast takes steps this steep for ledges)
    const flight = (x, z, wd, steps, rise, run, y) => { const n = w.navBoxes.length; w.add(K.stairs({ w: wd, steps, rise, run, sides: false }), x, z, 0, y); w.navBoxes.length = n;
      const H1 = steps * rise, len = steps * run, a = Math.atan2(H1 - 0.05, len); w.box('piedra', [wd, 0.12, Math.hypot(len, H1)], [x, y + H1 / 2 - 0.34, z], 0, { collide: false, edge: false, shadow: false, tilt: [a, 0] });      // under the treads: light came through between them
      const [X, Z] = w.at ? w.at(x, z) : [x, z]; w.navBoxes.push({ size: [wd, 0.3, Math.hypot(len, H1) + 0.1], pos: [X, y + H1 / 2 + 0.03 - 0.15 / Math.cos(a), Z], quat: new THREE.Quaternion().setFromEuler(new THREE.Euler(a, 0, 0)) }); };
    flight(-9, 30.8, 2.6, 20, 0.2, 0.32, L); box('losa', 2.6, 4.5, 3.75, -9, L / 2 - 0.25, 25.725);
    for (const x of [-10.6, -7.4]) box('piedra', T, 8.2, 10.15, x, -0.4, 28.925); box('piedra', 3.8, 4.1, T, -9, 1.65, 33.7); box('ladrillo', 3.8, 0.3, 10.2, -9, 3.6, 28.9, 0, { nav: false });
    lantern(-10.3, 25.2, 90, 0, { k: 0.45, range: 7, hy: 2.4 });

    // ---------- the west corridor and the King's chapel ----------
    room(-14, -6, -11, 18.65, { e: [], w: [[8, 2, 3]] }); for (const z of [14, 2.2]) lantern(-11, z, -90, 0, { k: 0.85 }); for (const z of [11, 4.8, -2.4]) { pier(-13.7, z, 0, 5, 0.7); pier(-11.3, z, 0, 5, 0.7); }
    cabinets(-13.65, 16.4, 90, 4, 0, 3); sign('Rey en depósito', -13.96, 3.3, 8, 90, 1.3, 0.36);
    room(-26, 2.5, -14.6, 13.5, { mat: 'piedra', n: [], s: [], w: [] });
    const N = H.nicho = w.add(U2.nicheKing(), -25.25, 8, 90); { const k = N.dyn('grille'); if (k) { N.holder.updateMatrixWorld(true); const bb = new THREE.Box3().setFromObject(k), c = bb.getCenter(new THREE.Vector3()), s = bb.getSize(new THREE.Vector3()); w.blocker([Math.max(s.x, 0.15), s.y, s.z], c.toArray(), 0, { nav: false }); } }
    for (const z of [4.6, 11.4]) { pier(-20, z); } for (const [x, z] of [[-18.6, 5], [-18.6, 11]]) { box('madera', 2.2, 0.06, 0.4, x, 0.46, z, 0, deco); for (const q of [-0.9, 0.9]) box('madera', 0.08, 0.44, 0.36, x + q, 0.22, z, 0, deco); w.blocker([2.2, 0.5, 0.4], [x, 0.25, z]); }
    sign('Prohibido rascar', -24.44, 1.5, 10.6, 90, 1, 0.34);

    // ---------- the yard: x -20..20, z -34..-6.6, open to the roots ----------
    const Y = { x0: -20, x1: 20, z0: -34, z1: -6.6 }; w.ground('adoquin', Y.x0, Y.z0, Y.x1, Y.z1, 0);
    wall('x', -6.3, -20.6, 20.6, 0, 14, [[-12.5, 2.4, 3.2]]); wall('x', -34.3, -20.6, 20.6, 0, 14, [[0, 2.5, 3.1]]);
    wall('z', -20.3, -34, -6.6, 0, 14, [[-27.6, 1.4, 2.4]]); wall('z', 20.3, -34, -6.6, 0, 14, [[-27, 1.6, 2.6], [-11, 1.8, 2.7]]);
    vault(w, Y.x0, Y.z0, Y.x1, Y.z1, { y: 16, grates: 2, walls: false, seed: 5 });
    for (const x of [-19.3, 19.3]) for (const z of [-33.3, -7.3]) { w.box('piedra', [2.6, 14.6, 2.6], [x, 7.3, z]); }
    for (let i = 0; i < 9; i++) { const x = -17.2 + i * 4.3; if (Math.abs(x) > 2.6) w.box('piedra', [0.9, 9.5, 0.7], [x, 4.75, -33.7]); if (Math.abs(x + 12.5) > 2.2) w.box('piedra', [0.9, 9.5, 0.7], [x, 4.75, -6.9]); }
    for (let i = 0; i < 20; i++) for (const z of [-34.3, -6.3]) w.box('piedra', [1.1, 0.9, 0.7], [-19 + i * 2, 14.4, z], 0, deco);
    const cp = H.barrera = w.add(U2.checkpoint(), 0, -29.6, 0); H.barrera.leaf = cp.dyn('barrier');
    for (const [x, z, r] of [[-17.2, -18, 90], [17.2, -20, -90]]) w.add(U2.banner({ h: 4.6 }), x, z, r); for (const x of [-4.8, 5.6]) w.add(U2.banner({ h: 4.2 }), x, -31.6, 0);
    lantern(-20, -14.5, 90, 0, { hy: 3.4, range: 10 }); lantern(20, -17.8, -90, 0, { hy: 3.4, range: 10 }); lantern(8.8, -34, 0, 0, { hy: 3.4, range: 10 }); lantern(2, -6.6, 180, 0, { hy: 3.4, range: 10 });
    // the vehicles: patrol chairs parked in a row, and the prisoners' cart
    for (let i = 0; i < 3; i++) w.add(U2.patrolChair(), 8.6 + i * 2.3, -28.4, 0); w.add(U2.furgon(), -14.6, -25.2, 100); w.add(U2.cordon({ len: 3 }), -9.4, -32.2, 0);
    // stacked forms on pallets, taller than a person: cover
    for (const [x, z, r, n] of [[-8.6, -13.2, 8, 3], [-2.4, -17.6, -5, 2], [-11.6, -21.8, 12, 3], [6.4, -14.2, -12, 3], [9.4, -20.8, 5, 2], [-6.4, -25.6, 0, 2], [14.2, -12.4, 30, 2]]) for (let i = 0; i < n; i++) { const a = r * Math.PI / 180, dx = (i - (n - 1) / 2) * 1.12, px = x + dx * Math.cos(a), pz = z - dx * Math.sin(a), hh = 1.75 + ((i * 5 + n) % 3) * 0.18; if (fine()) { w.add(fardo(w.M, 1.06, hh, 1.0, i + n), px, pz, r); continue; }
      box('madera', 1.06, 0.14, 1.0, px, 0.07, pz, r, deco); box('yeso', 0.98, hh - 0.14, 0.92, px, 0.14 + (hh - 0.14) / 2, pz, r); for (const q of [0.55, 1.1, 1.6]) box('cuerda', 1.0, 0.03, 0.94, px, q, pz, r, deco); }
    desk(-15.6, -30.8, 40); desk(16.4, -31, -30); for (let i = 0; i < 5; i++) w.dyn(P.caja({ seed: 20 + i }), 17.6 - (i % 3) * 0.7, -8.4 - (i > 2 ? 0.7 : 0), i * 40, 0);
    // the sealers' closet, dark: x -27..-20.6, z -30..-25.2
    room(-27, -30, -20.6, -25.2, { h: 3, n: [], s: [], w: [] }); ledgers(-26.6, -27.6, 90, 4.4, 2.5, 0, 6); sign('Negociado de Cédulas', -19.96, 2.8, -27.6, 90, 1.4, 0.36); cabinets(-23, -29.6, 0, 3, 0, 5);

    // ---------- the Registro: x -8..8, z -48..-34.6 ----------
    room(-8, -48, 8, -34.6, { h: 6, n: [], e: [], w: [] });
    w.door('registro', K.door({ w: 2.4, h: 3.0, kind: 'iron', t: T - 0.1, frame: 'piedra' }), 0, -34.3, 0, { script: true, locked: true, inward: true });
    H.libro = w.add(U2.registro(), 0, -43.6, 0); for (const s of [-1, 1]) { ledgers(s * 7.7, -41.2, -s * 90, 11.5, 5, 0, 3 + s); ledgers(s * 5.6, -47.6, 0, 3.8, 5, 0, 7 + s); }
    lantern(-3.9, -34.6, 180, 0, { hy: 3.6, k: 0.8 }); lantern(3.9, -34.6, 180, 0, { hy: 3.6, k: 0.8 });
    desk(4.9, -37.6, -90); box('madera', 0.9, 0.9, 1.6, -5.4, 0.45, -38.6); H.anillo = w.add(P.llavero({ n: 13 }), -5.4, -38.6, 90, 1.48); box('madera', 0.04, 0.7, 0.04, -5.55, 1.2, -38.6, 0, deco); box('madera', 0.22, 0.04, 0.04, -5.45, 1.52, -38.6, 0, deco); sign('Llaves: 9 de 13', -7.4, 2.4, -36, 90, 1.1, 0.34);

    // ---------- the room without a door: x 20.6..28.4, z -31..-23 ----------
    room(20.6, -31, 28.4, -23, { h: 4, n: [], s: [], e: [] }); lantern(28.4, -27, -90, 0, { k: 0.8, hy: 2.9, range: 9 });
    for (const [y] of [[0.5], [1.25], [2.1]]) for (const z of [-27.82, -26.18]) box('hierro', 0.1, 0.16, 0.05, 20.75, y, z, 0, deco);   // where the hinges were
    w.point('hueco', 21, -27, 0, -90);

    // ---------- down to the drowned postern ----------
    // through the thickness of the castle to the small door of chapter 7, from the inside
    room(20.6, -12.7, 25.4, -1.1, { h: 4, n: [], s: [], e: [[-2.6, 2.5, 3]] }); wall('z', 20.3, -6, -0.5, 0, 4); lantern(22.6, -12.7, 0, 0, { k: 0.8 }); lantern(22.6, -1.1, 180, 0, { k: 0.45, range: 7 }); pier(21.2, -7.4, 0, 4, 0.7); pier(24.8, -7.4, 0, 4, 0.7); sign('Salida: no hay', 25.36, 2.9, -8.9, -90, 1.2, 0.34);
    w.ground('losa', 25.2, -4.3, 29.3, -0.5, -0.02); w = F.C; callejon(w, { id: 'callejon', door: { script: true, inward: true }, shut: false, north: 9, turn: false }); w = W;
    // outside: Calle Castilla on its real line, taped off by the Office. Today's houses and market on the castle's own ground are left out: it stands there
    buildReal(W, { ...PLAN, fronts: PLAN.fronts.map(f => [...f.slice(0, 6), Math.min(f[6], 3), f[7]]), buildings: PLAN.buildings.filter(b => !b.p.some(q => q[0] < 29.4 && q[1] > -51)).map(b => ({ ...b, f: Math.min(b.f, 3) })) }, { lit: 0.15, detail: 420, full: 900, trees: false, styles: ['triana', 'triana', 'santacruz'], hero: [[36, -10, 12]], skip: f => f.kind === 'yard' && (f.x > 51 || f.z < -49) });
    closeStreet(W, 51.9, -11.8, 19.4, -90, 5, 0.3); closeStreet(W, 36.8, -50, 14.2, 0, 7, 0.3);
    vault(W, 29.4, -51, 53, 8, { y: 24, grates: 2, walls: false, seed: 9 }); { const q = -30; for (const x of [32.6, 38, 43.2]) w.add(U2.cordon({ len: 5.2, seed: x | 0 }), x, q, 0); w.blocker([14.4, 4, 0.3], [37, 2, q], 0, { nav: false }); }
    w.add(P.farol({ kind: 'post' }), 44.4, -13, 0); w.add(P.farol({ kind: 'post' }), 31.6, -24, 0); w.add(P.farol({ kind: 'post' }), 42, -38, 0); w.add(P.naranjo({ seed: 45, h: 4.8 }), 46.4, -15.2, 0); w.add(U2.patrolChair(), 34, -25.4, 80); w.add(U2.wanted({ stage: 4, seed: 9 }), 41.02, -0.5, -90, 1.4);
    w = F.P;
    const D = -6; flight(29.5, -4.05, 3, 30, 0.2, 0.31, D); box('losa', 3, 0.5, 1.5, 29.5, -0.25, -9.35);
    // the Callejon goes down between the castle and the backs of the houses, open to the roots
    for (const x of [27.7, 31.3]) box('piedraHumeda', T, 6.4, 10.2, x, -3.2, -4.2); box('albero', T, 15, 10.4, 27.7, 7.5, -4.2); box('cal', T, 8, 10.4, 31.3, 4, -4.2); box('almagra', 0.04, 1, 10.2, 30.98, 0.5, -4.2, 0, deco); box('barro', 1, 0.14, 10.4, 31.2, 8.05, -4.2, 0, deco); w.ground('losa', 28, 0.5, 31, 0.9, D);
    for (const [z, y, l] of [[-7, 1.5, true], [-4.4, 4.2, false], [-1.8, 1.2, false], [-6.4, 4.4, false], [-1.4, 4.2, true]]) w.add(K.window({ w: 0.9, h: 1.3, reja: true, lit: l, seed: 5 + (z * -3 | 0), trim: 'albero' }), 31, z, -90, y);
    for (let i = 0; i < 8; i++) box('barro', 0.03, 0.035, 10.2, 28.02, 1 + i * 1.6, -4.2, 0, deco); w.sign('Callejón de la Inquisición', 30.94, 2.9, -8.4, -90, { w: 1.1, h: 0.4 }); w.lamp([29.5, 3.4, -9.4], { intensity: 0.8, range: 8 });
    lantern(28, -3.6, 90, -3.2, { k: 0.6, range: 8 });
    const dh = 6.4; w.ground('losa', 17, 1.5, 37, 9, D); wall('x', 1.2, 16.4, 37.6, D, dh, [[29.5, 3, 3.2]], { mat: 'piedraHumeda' }); box('piedraHumeda', 4.2, 14.6, T, 29.5, 7.65, 1.2);
    w.ground('losa', 17, 9, 37, 9.7, D - 0.3); w.ground('piedraHumeda', 17, 9.7, 37, 19, D - 0.6);
    wall('z', 16.7, 1.5, 19, D - 0.6, dh + 0.6, [], { mat: 'piedraHumeda' }); wall('z', 37.3, 1.5, 19, D - 0.6, dh + 0.6, [], { mat: 'piedraHumeda' });
    wall('x', 19.3, 16.4, 37.6, D - 0.6, dh + 0.6, [[27, 5.55, 5.6]], { mat: 'piedraHumeda', floor: 'piedraHumeda' }); box('ladrillo', 21.2, 0.3, 18.7, 27, D + dh + 0.15, 10.2, 0, { nav: false });
    for (const x of [21, 33]) for (const z of [5, 12]) pier(x, z, D - 0.6, dh + 0.6, 1); w.water(17, 9.02, 37, 62, D - 0.12, { reflect: true });
    w.door('postigo', U2.sluice({ w: 4, h: 4 }), 27, 19.3, 180, { y: D - 0.6, script: true, lift: 3.4, speed: 1.1 }); for (const B2 of [w.boxes, w.navBoxes]) { const i = B2.findIndex(b => Math.abs(b.size[0] - 4) < 0.01 && Math.abs(b.size[2] - 0.2) < 0.01 && Math.abs(b.pos[2] - 35.3) < 0.01); if (i >= 0) B2.splice(i, 1); }   // the panel has its own moving box
    { const h = w.doors.postigo.h; H.rueda = h.dyn('crank'); const s = h.anchor('stand'); W.point('rueda', s.x, s.z, D - 0.6, 180); W.point('ruedaMano', h.anchor('wheel').x, h.anchor('wheel').z, h.anchor('wheel').y); }
    lantern(17, 6, 90, D, { k: 0.7 }); lantern(37, 7.5, -90, D, { k: 0.7 }); for (let i = 0; i < 4; i++) w.dyn(P.barril({}), 18 + (i % 2) * 0.8, 2.4 + (i > 1 ? 0.8 : 0), 0, D); w.add(P.rejilla({}), 24, 8, 0, D + 0.02);
    // the buried river beyond
    w.ground('piedraHumeda', 21, 19.6, 33, 36, D - 0.6); for (const x of [20.7, 33.3]) box('piedraHumeda', T, 9, 16.6, x, D + 3.4, 27.9); for (const s of [-1, 1]) box('piedraHumeda', 3.5, 9, T, 27 + s * 4.86, D + 3.4, 36.2); box('piedraHumeda', 6.4, 3.3, T, 27, D + 6.32, 36.2);
    w.box('piedraHumeda', [13.2, 0.4, 17], [27, D + 7.6, 27.9], 0, { nav: false }); w.lamp([27, D + 3, 32], { color: 0x9db8ff, intensity: 1.2, range: 11, halo: false });
    // the arch it leaves by, and the vault that goes on into the dark
    w.add(w.U.arch({ span: 5, h: 4.6, depth: 0.9, kind: 'round', mat: 'ladrillo', alfiz: false, columns: false }), 27, 36.2, 180, D - 0.6); for (const x of [23.9, 30.1]) box('ladrillo', 0.6, 5.4, 26, x, D + 2, 49.6); box('ladrillo', 6.8, 0.4, 26, 27, D + 4.3, 49.6, 0, { nav: false }); w.ground('piedraHumeda', 24, 36, 30, 62.6, D - 0.6); box('negro', 6.8, 5.4, 0.3, 27, D + 2, 62.6);
    for (const z of [42, 48, 54]) w.add(w.U.arch({ span: 5, h: 4.5, depth: 0.5, kind: 'round', mat: 'ladrillo', alfiz: false, columns: false }), 27, z, 180, D - 0.6); for (const [z, k] of [[45, 0.5], [51, 0.8], [58, 1.3]]) w.lamp([27, D + 2.4, z], { color: 0x9db8ff, intensity: k, range: 8, halo: false }); w.blocker([5.4, 5, 0.3], [27, D + 1.9, 38]);
    { const [X, Z] = w.at(27, 31); W.shaft([X, D + 7.3, Z]); }

    w = W;

    // lanterns the men carry: moved every frame by the chapter
    H.carried = Array.from({ length: 6 }, (_, i) => w.lamp([-60 - i, -50, 60], { color: COLD, intensity: 0, range: 7 }));

    // ---------- things to find ----------
    for (const [x, z, y] of [[-1.7, 37.6, 0], [-15.4, 28.2, L], [-20.2, 26, L], [-33.2, 35, L], [-13, 39.4, L], [-7, 20, 0], [-24, 4, 0], [-16.6, -9.4, 0], [-9.8, -15, 0], [3, -18.6, 0], [12.4, -9.4, 0], [-22.6, -26, 0], [23, -30, 0], [24.4, -11.6, 0]]) w.pickup('orange', x, z, y);
    w.pickup('tile', -22.4, 39.2, L, { codex: 'tile_mercado_triana', n: 3 }); w.pickup('tile', -25.4, -28.8, 0, { codex: 'tile_hombre_piedra', n: 5 });
    for (const [x, z, y] of [[2.2, 39.9, 0], [-13.4, 40, L], [-34.8, 36.8, L], [-25.4, 12.6, 0], [18.6, -8.2, 0], [-18.4, -31.6, 0], [6.6, -46.4, 0], [43.4, 18.8, D], [47.4, -4.4, 0]]) w.pickup('duende', x, z, y);
    w.pickup('duende', 6.2, 26, 0, { n: 3 });

    // ---------- named places ----------
    const c3 = A.anchor('cell3'), c2 = A.anchor('cell2'), c5 = A.anchor('cell5'), h3 = B.anchor('cell3'), pt = (n, x, z, y = 0, yaw = 0) => w.point(n, x, z, y, yaw);
    pt('start', 2.7, 28.9, 0, -90); pt('celda', c3.x, c3.z, 0, -90); pt('gaspar', -2.35, 28.5, 0, 90); pt('rosario', 2.6, 26.1, 0, 0); pt('boquete', 2.7, 27.5, 0.8); pt('cuchara', 2.1, 28.9, 0); pt('bisagras', 1.75, 27.95, 0.9); pt('camCelda', 4.2, 29.5, 2.1); pt('camPasillo', -0.9, 33, 2.1);
    pt('ronda1', 0, 34.6); pt('ronda2', 0, 24.6); pt('fueraCelda', 0, 28.4); pt('ortiz1', 0, 25.4, 0, 0); pt('benitez1', 0.7, 24.4, 0, 0);
    pt('mostrador', -17, 22.3, 0, 0); pt('retrato', -15.6, 20, 0, 0); pt('retratista', -15.6, 22.2, 0, 180); pt('ortizD', -18.6, 22.6, 0, 110); pt('benitezD', -18.9, 21.2, 0, 90); pt('camFicha', -12.4, 20, 2.3); pt('camRetrato', -16.5, 22.3, 1.75); pt('sitio', -13.9, 23.9, 0, 0); pt('puertaEnt', -25.7, 20.4, 0, 180); pt('dentroEnt', -25.7, 17.9, 0, 180); pt('sillaEspe', -25.7, 17.38, 0, 180); pt('ortizE', -26.4, 15.4, 0, 0); pt('benitezE', -24.7, 15.3, 0, 0); pt('camEnt', -28.6, 18.3, 2.2); pt('celosia', -22.7, 16.6, 1.85); pt('camCelosia', -25.6, 17.6, 1.6); pt('puertaSala', 0, 17.2, 0, 180);
    pt('dock', 0, 9.9, 0.16, 180); pt('lucero', 0, 2.55, 0.6, 0); pt('lucVela1', -1.7, 2.5, 0.6, 180); pt('lucVela2', 1.7, 2.5, 0.6, 180); pt('lucDock', -0.5, 7.6, 0, 0); pt('escribiente', -4.6, 4.6, 0, 90); pt('guardia1', 3.9, 5.2, 0, -40); pt('guardia2', -3.6, 6.8, 0, 60); pt('ortizSala', 2.2, 12.2, 0, 180); pt('amolaoSala', 2.7, 8.6, 0, -120); pt('chifloSala', 3.8, 9.4, 0, -120);
    pt('camSala', 2.6, 15.6, 2.7); pt('camDock', -2.6, 4.2, 2.0); pt('camLucero', 1.3, 10.4, 1.9); pt('camVela', 3.0, 5.6, 2.2); pt('camOferta', 0.95, 8.9, 1.75); pt('camEspe', -1.6, 7.3, 1.75);
    pt('reflexion', -26.4, 26, 0, 180); pt('ortizRef', -26.5, 22.3, 0, 0); pt('reja', -27.4, 26.1, 0); pt('camRef', -24.8, 28.1, 2.3);
    pt('desague', -27, 27, L, 90); pt('rosario2', -24.4, 27.6, L, -120); pt('decomisos', -20.4, 27, L, 90); pt('mesaGanzuas', -17, 28.3, L, 180); pt('trasDecomisos', -17, 35.4, L, 180);
    pt('estatua', -19.3, 29.72, L, 180); pt('estEspe', -18.75, 28.2, L, 0); pt('estCam', -17.2, 27.3, L + 1.65); pt('estMira', -19.3, 29.7, L + 0.95);
    pt('olavide', -10.8, 36.75, L, -90); pt('olaIni', -12.6, 36.75, L, 90); pt('olaEspe', -12.1, 35.7, L, 90); pt('olaCam', -13.9, 35.0, L + 1.6); pt('olaMira', -10.9, 36.9, L + 1.25); pt('olaBCam', -10.4, 35.05, L + 1.7); pt('olaPlano', -10.4, 37.58, L + 1.75);
    pt('pas1', -34.2, 35.8, L); pt('pas2', -24, 35.8, L); pt('pas3', -11, 35.8, L); pt('escAbajo', -9, 34.8, L); pt('escArriba', -9, 24.8, 0, 180);
    H.quiet = [w.lamp([-28.4, L + 2.5, 54], { intensity: 1, range: 6 })];   // light without a halo: the candles are out of the picture
    pt('honda', -30, 39.4, L, 0); pt('loli', B.anchor('lock3').x - 1.4, h3.z, L, 90); pt('loliFuera', -29.5, B.anchor('lock3').z, L); pt('mateo', -30, 56, L + 0.3, 180); pt('anteMateo', -30, 53.9, L, 0); pt('cadena', -30, 54.8, L + 0.5); pt('camMateo', -27.2, 52.4, L + 2.2);
    pt('gal1', -28, 21.2); pt('gal2', -13, 21.2); pt('gal3', 6, 21.2); pt('corr1', -12.5, 17); pt('corr2', -12.5, -4); pt('boca', -12.5, 8);
    const hd = N.anchor('head'), ask = N.anchor('ask'); pt('rey', hd.x, hd.z, hd.y, 90); H.quiet.push(w.lamp([hd.x + 1.7, hd.y + 1.3, hd.z + 0.9], { intensity: 0.6, range: 6 })); pt('anteRey', ask.x + 0.3, ask.z, 0, -90); pt('camRey', -20.6, 9.7, 2.5); pt('camRey2', -23.4, 6.9, 1.75); pt('capilla', -16.5, 8);
    pt('patio', -12.5, -8.4, 0, 180); pt('pat1', -16, -12); pt('pat2', -15, -28); pt('pat3', -4, -21.6); pt('pat4', 11, -17.4); pt('pat5', 3, -11); pt('pat6', 15.5, -29.4); pt('pat7', 16.6, -13.6); pt('pat8', -6, -10.4);
    pt('barrera', 0.2, -27.6, 0, 180); pt('benitezB', 0.4, -31.4, 0, 0); pt('anteRegistro', 0, -33, 0, 180); pt('registro', 0, -36.6, 0, 180); pt('llavesR', -4.4, -38.6, 0, -90); { const s = H.libro.anchor('stand'); pt('libro', s.x, s.z + 0.05, 0.35, 180); } pt('camLibro', 1.6, -40.6, 2.9); pt('camLibro2', 0.75, -42.4, 2.35); pt('libroMira', 0, -43.6, 1.55);
    pt('ortizM', 18.6, -27, 0, -90); pt('pared', 19.2, -30, 1.5); pt('ortizPared', 18.4, -30.2, 0, 150); pt('madeja', 24.6, -27, 0, -90); pt('anteMadeja', 22.9, -27, 0, 90); pt('camMadeja', 21.6, -24.4, 2.0); pt('camMadeja2', 26.8, -29.6, 1.8);
    pt('bocaPostigo', 22.2, -11, 0, 90); pt('mediaBajada', 27, -2.6, 0, 90); w = F.P; pt('escPost', 29.5, -9.9, 0, 0); pt('pieEsc', 29.5, 2.6, D, 0); pt('mateoP', 29.5, 0.7, D, 180); pt('salaPost', 27, 6, D, 0); pt('agua', 27, 12, D - 0.6, 0); pt('madejaP', 28.6, 15, D - 0.6, 180); pt('camPost', 34.5, 4, D + 3); pt('camPuerta', 24, 10, D + 2); pt('luceroP', 29.5, -1.8, -4.0, 0); pt('amolaoP', 29.5, -7.8, -0.5, 0); pt('camEsc', 28.7, 6.4, D + 1.9);
    pt('postA', 20, 8, D); pt('postB', 34.6, 8, D); pt('fueraPost', 27, 22, D - 0.6, 0); pt('rio', 27, 31, D - 0.6, 0); pt('camRio', 23, 34, D + 1.4);
    w = W; w.zone('cola', -20.9, 22.3, -13.1, 25.6); w.zone('patio', -20, -34, 20, -6.6);
  },
};
