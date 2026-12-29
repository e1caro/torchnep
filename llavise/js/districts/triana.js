// Triana, Below, on its real plan (triana_plan.js). The plan is turned 33.5 degrees, so that the south side of Calle San Jorge lies on x at
// z = 3.2, and the river is at the top (-z). In the order it is walked:
//   the Seville quay (27, -150) -> the bridge of boats, on the line of the Puente de Isabel II, landing where it lands (27, -104) -> along the
//   castle's wall to the Plaza del Altozano (22, -15) -> Zahra's yard, first door of Calle San Jorge (-1.5, 3) -> San Jorge west, past the
//   cart -> Lucio's yard (-33, 17) -> the corral, where the Corral de San Jorge is (-50, 29) -> the kilns at the corner of Calle Antillano
//   Campos, where the Santa Ana works and their kilns are (-68, 28) -> Antillano Campos and Calle Castilla north, the shrine (-73, -38) ->
//   the mouth of the Callejon de la Inquisicion (-78, -63), hard against the castle.
// The castle takes the ground of the market and of the river walk, from the bridge to the Callejon. The one thing that is not to scale is the
// river: 150 m Above, 42 m here. Scenes keep the coordinates they were written in; FRAMES says where in the real quarter each one stands.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { boxGeo } from '../world.js';
import { houseRow, vault, stall, clutter } from './lib.js';
import { buildReal, framed, closeStreet } from './real.js';
import { callejon, CASTLE_H } from './callejon.js';
import { lienzo, rotula } from '../rotulo.js';
import PLAN from './triana_plan.js';
import { Q } from '../core.js';

/** The tile picture of the shrine: Justa and Rufina holding the tower, as whoever never met them painted them. */
function retablo() {
  const c = lienzo(192, 384, g => {
    const B = '#1f4f9c', O = '#c8862c', L = '#f3ecd8', P = '#e8c9a4', V = '#4f7d4a', M = '#7a3f7c'; g.fillStyle = L; g.fillRect(0, 0, 192, 384); g.lineJoin = g.lineCap = 'round';
    const sky = g.createLinearGradient(0, 20, 0, 260); sky.addColorStop(0, '#9cc0e4'); sky.addColorStop(1, '#f3ecd8'); g.fillStyle = sky; g.fillRect(14, 14, 164, 300); g.fillStyle = '#c9a86a'; g.fillRect(14, 292, 164, 30);
    const blob = (p, col, w = 2) => { g.beginPath(); p.forEach(([x, y, a, b], i) => i ? (a == null ? g.lineTo(x, y) : g.quadraticCurveTo(x, y, a, b)) : g.moveTo(x, y)); g.closePath(); g.fillStyle = col; g.fill(); g.strokeStyle = B; g.lineWidth = w; g.stroke(); };
    blob([[80, 292], [81, 112], [111, 112], [112, 292]], O); blob([[84, 112], [84, 84], [108, 84], [108, 112]], O); blob([[88, 84], [89, 62], [103, 62], [104, 84]], O); blob([[91, 62], [96, 44], [101, 62]], O); g.strokeStyle = B; g.lineWidth = 2; for (let y = 126; y < 280; y += 24) { g.strokeRect(86, y, 7, 14); g.strokeRect(99, y, 7, 14); } g.beginPath(); g.moveTo(96, 44); g.lineTo(96, 30); g.lineTo(104, 35); g.stroke();
    const saint = (x, s, robe, cloak, scared) => { const X = u => x + u * s;
      blob([[X(-20), 306], [X(-24), 230, X(-12), 176], [X(12), 176], [X(26), 230, X(22), 306]], robe); blob([[X(-22), 300], [X(-32), 220, X(-14), 172], [X(2), 178], [X(-12), 240, X(-6), 300]], cloak); blob([[X(8), 190], [X(26), 184], [X(38), 176], [X(38), 186], [X(26), 198], [X(10), 206]], P);
      g.beginPath(); g.arc(x, 152, 27, 0, 7); g.fillStyle = '#f2cf63'; g.fill(); g.strokeStyle = O; g.lineWidth = 2.5; g.stroke(); blob([[X(-17), 176], [X(-22), 128, x, 126], [X(22), 128, X(17), 176]], '#5a3a22'); g.beginPath(); g.ellipse(x, 154, 12.5, 16, 0, 0, 7); g.fillStyle = P; g.fill(); g.strokeStyle = B; g.lineWidth = 1.5; g.stroke();
      for (const k of [-5, 5]) { g.beginPath(); g.arc(x + k, 151, scared ? 3.6 : 1.7, 0, 7); g.fillStyle = scared ? '#fff' : B; g.fill(); g.stroke(); if (scared) { g.beginPath(); g.arc(x + k, 151, 1.3, 0, 7); g.fillStyle = B; g.fill(); } } g.beginPath(); if (scared) g.ellipse(x, 162, 2.6, 4, 0, 0, 7); else g.arc(x, 158, 4.5, 0.3, 2.8); g.stroke(); };
    saint(48, 1, V, M, true); saint(144, -1, M, O, false); for (const [x, y] of [[36, 312], [60, 316], [132, 316], [158, 312]]) { blob([[x - 6, y - 12], [x - 13, y, x - 6, y + 9], [x + 6, y + 9], [x + 13, y, x + 6, y - 12]], '#b9673a', 1.6); }
    rotula(g, 16, 326, 160, 46, [{ t: 'SS. JUSTA Y RUFINA', mano: 'romana', col: B }, { t: 'ALFARERAS', mano: 'romana', col: B }], {});
    g.strokeStyle = B; g.lineWidth = 7; g.strokeRect(8, 8, 176, 368); g.strokeStyle = O; g.lineWidth = 2; g.strokeRect(14, 14, 164, 356); g.strokeStyle = 'rgba(70,60,45,.55)'; g.lineWidth = 1.4; for (let x = 48; x < 192; x += 48) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 384); g.stroke(); } for (let y = 48; y < 384; y += 48) { g.beginPath(); g.moveTo(0, y); g.lineTo(192, y); g.stroke(); }
  }), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const m = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 1.36), new THREE.MeshStandardMaterial({ map: t, roughness: 0.55, color: 0xa8a8a8 })), o = new THREE.Group(); o.add(m); return o;
}

const COLD = 0xeaf0ff, WARM = 0xffb45e, FIRE = 0xff8a3c, RAD = Math.PI / 180;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
let coldGlass = null;

export const FRAMES = w => ({
  B: framed(w, 27, -97.6, 90),       // the bridge, both its ends and the Office's checkpoint: Puente de Isabel II
  A: framed(w, 21.4, -18, 90),       // the square: Plaza del Altozano
  Z: framed(w, 4.5, -10.4, 0),       // Zahra's yard: Calle San Jorge, by the Altozano
  L: framed(w, -71, 0, 180),         // Lucio's yard: Calle San Jorge, south side
  Q: framed(w, -30.9, 8, 90),        // the corral and the kilns behind it, through to Calle Antillano Campos
  N: framed(w, -125.8, -17.7, -90),    // the potters' shrine: Calle Castilla
  C: framed(w, -69.2, -9.6, 0),      // the postigo: the mouth of the Callejon de la Inquisicion
});

// ---------- live things made of kit pieces: one mesh per material ----------
class Merge {
  constructor(M) { this.M = M; this.by = new Map(); }
  put(mat, g, m4) {
    g = g.index ? g.toNonIndexed() : g.clone(); for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) g.deleteAttribute(k);
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    if (mat.vertexColors && !g.attributes.color) g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(1), 3)); if (!mat.vertexColors && g.attributes.color) g.deleteAttribute('color');
    g.morphAttributes = {}; g.clearGroups(); g.applyMatrix4(m4); if (!this.by.has(mat)) this.by.set(mat, []); this.by.get(mat).push(g); return this;
  }
  mesh(mat, g, pos, rot = [0, 0, 0], s = 1) { return this.put(this.M[mat], g, new THREE.Matrix4().compose(V(...pos), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot, 'YXZ')), V(s, s, s))); }
  box(mat, size, pos, rot) { return this.mesh(mat, boxGeo(...size), pos, rot); }
  /** Everything visible inside an object, standing at pos. */
  add(o, pos = [0, 0, 0], ry = 0, s = 1) {
    o.removeFromParent(); o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.updateMatrixWorld(true); const m = new THREE.Matrix4().compose(V(...pos), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), ry), V(s, s, s));
    o.traverse(n => { if (n.isMesh && !Array.isArray(n.material)) this.put(n.material, n.geometry, m.clone().multiply(n.matrixWorld)); }); return this;
  }
  group(name) { const g = new THREE.Group(); g.name = name; g.userData.dynamic = true; for (const [mat, l] of this.by) { const q = mergeGeometries(l, false); if (!q) { console.warn('triana: no merge', mat.name); continue; } const m = new THREE.Mesh(q, mat); m.userData.dynamic = true; g.add(m); } return g; }
}
/** A part whose only child moves. */
const live = (child, ud = {}) => { const g = new THREE.Group(); g.add(child); Object.assign(g.userData, ud); return g; };

// ---------- potters' marks, which only the candil shows ----------
const TEX = {};
function markTexture(kind) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.strokeStyle = x.fillStyle = '#fff'; x.lineCap = x.lineJoin = 'round'; x.lineWidth = 7;
  const ear = (cx, s) => { x.save(); x.translate(cx, 64); x.scale(s, 1); x.beginPath(); x.moveTo(-8, 38); x.bezierCurveTo(-26, 16, -30, -44, 2, -44); x.bezierCurveTo(32, -44, 28, -4, 14, 8); x.bezierCurveTo(6, 16, 12, 34, -8, 38); x.stroke(); x.lineWidth = 5; x.beginPath(); x.moveTo(-12, -8); x.bezierCurveTo(-10, -34, 14, -32, 12, -12); x.bezierCurveTo(10, 0, -4, 0, -2, 14); x.stroke(); x.restore(); };
  if (kind === 'oreja') ear(64, 1); else if (kind === 'orejas') { ear(34, -1); ear(94, 1); }
  else if (kind === 'pez') { x.beginPath(); x.ellipse(54, 64, 34, 19, 0, 0, 6.3); x.moveTo(88, 64); x.lineTo(114, 44); x.lineTo(114, 84); x.closePath(); x.stroke(); x.beginPath(); x.arc(38, 58, 4, 0, 6.3); x.fill(); }
  else { for (let i = 0; i < 4; i++) { x.beginPath(); x.moveTo(40 + i * 15, 66); x.lineTo(34 + i * 19, 24 + Math.abs(i - 1.5) * 6); x.stroke(); } x.beginPath(); x.moveTo(40, 66); x.lineTo(20, 52); x.stroke(); x.beginPath(); x.ellipse(63, 84, 27, 25, 0, 0, 6.3); x.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function mark(w, f, id, kind, x0, y, z0, rot0, s = 0.34) {
  const [x, z] = f.at(x0, z0), rot = rot0 + f.turn;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(s, s), new THREE.MeshBasicMaterial({ map: TEX[kind] ??= markTexture(kind), color: 0x59f0d4, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false }));
  m.position.set(x, y, z); m.rotation.y = rot * RAD; m.visible = false; m.renderOrder = 3; w.root.add(m); (w.secrets ??= []).push({ id, kind, mesh: m, pos: V(x, y, z), r: 5, k: 0 });
}

export default {
  id: 'triana', name: 'Triana', music: 'triana', room: 0.4,
  build(W) {
    const { K, U, P, M } = W, U2 = W.eng.U2, F = FRAMES(W); let seed = 300, w = W;       // w is the frame being built in; every small tool below follows it
    w.mood('below'); w.surface = 'step_stone';
    if (!coldGlass) { coldGlass = M.vidrio.clone(); coldGlass.color?.set(0xf4f7ff); coldGlass.emissive?.set(0xdfe9ff); }
    const H = w.handles = { map: PLAN, F, segs: [], jars: {}, ropa: [], tin: [], carried: [], cerco: [] };

    // ---------- small tools ----------
    const pt = (n, x, z, yaw = 0, y = 0) => w.point(n, x, z, y, yaw);
    const row = (ax, az, bx, bz, f, o = {}) => houseRow(w, ax, az, bx, bz, f, { depth: 4.5, each: 5.8, lantern: false, lit: 0.12, floors: 2, style: 'triana', seed: ++seed, ...o });
    const tune = (part, { cold = false, k = 1.1, range = 8 } = {}) => { for (const l of part.userData.lights ?? []) { l.color = cold ? COLD : WARM; l.intensity = k; l.range = range; } if (cold) part.traverse(o => { if (o.isMesh && o.material === M.vidrio) o.material = coldGlass; }); return part; };
    const wallLamp = (x, z, rot, o = {}) => w.add(tune(P.farol({ kind: 'wall' }), o), x, z, rot, o.y ?? 2.75);
    const put = (mat, size, pos, rot = 0, o = {}) => w.box(mat, size, pos, rot, { collide: false, ...o });
    /** A wall from a to b with gaps in it: openings [{ at: metres from a, w, h, y0 }]. */
    const muro = (ax, az, bx, bz, { openings = [], ...o } = {}) => { const L = Math.hypot(bx - ax, bz - az), rot = Math.atan2(-(bz - az), bx - ax) / RAD; w.add(K.wall({ w: L, h: 4.2, t: 0.4, mat: 'cal', zocalo: 'almagra', coping: 'teja', ...o, openings: openings.map(({ at, ...q }) => ({ x: at - L / 2, ...q })) }), (ax + bx) / 2, (az + bz) / 2, rot); };
    const paving = (mat, x0, z0, x1, z1) => put(mat, [Math.abs(x1 - x0), 0.03, Math.abs(z1 - z0)], [(x0 + x1) / 2, 0.006, (z0 + z1) / 2]);
    const shelf = (x, z, rot, o = {}) => { const h = w.add(U2.potShelf({ w: 4.4, rows: 4, seed: ++seed, ...o }), x, z, rot); return h; };
    const tinaja = (x, z, s = 0) => w.add(P.cantaro({ kind: 'tinaja', seed: ++seed }), x, z, s);
    /** A loose jar: knock it and it breaks and tells everybody. */
    const jarro = (x, z, y = null, kind = 'cantaro') => w.dyn(P.cantaro({ kind, seed: ++seed }), x, z, seed * 40, y, { kind: 'jar' });
    /** Two crates and jars on top, for elbows. */
    const torre = (x, z, rot = 0) => { w.dyn(P.caja({ seed: ++seed }), x, z, rot, null, { kind: 'caja' }); jarro(x - 0.13, z, 0.46); jarro(x + 0.15, z + 0.02, 0.46, 'botijo'); };
    /** Broken pots, trodden into the ground. */
    const cascotes = (x, z, n = 9, r = 1.1) => { w.add(P.forma('cascotes', { s: [r / 1.1, 1, r / 1.1] }), x, z, (seed * 57.3 + x * 40 + n * 31) % 360, 0.005); };
    /** A lean-to of tiles on posts against a wall: out is the way it opens (0 south, 90 east...). */
    const tejadillo = (cx, cz, len, out, d = 2.2) => { const a = out * RAD, fx = Math.sin(a), fz = Math.cos(a), px = Math.cos(a), pz = -Math.sin(a); w.box('teja', [len, 0.12, d + 0.3], [cx + fx * d / 2, 3.15, cz + fz * d / 2], out, { collide: false, tilt: [0.2, 0] }); for (let i = 0; i <= Math.round(len / 3.6); i++) { const t = -len / 2 + 0.1 + (len - 0.2) * i / Math.round(len / 3.6); w.box('madera', [0.14, 2.95, 0.14], [cx + px * t + fx * d, 1.47, cz + pz * t + fz * d], out, { nav: false }); } put('madera', [len, 0.16, 0.14], [cx + fx * d, 2.92, cz + fz * d], out); };
    const tile = (mat, x, y, z, rot, sw, sh) => { put('ladrillo', [sw + 0.2, sh + 0.2, 0.05], [x, y, z], rot); const a = rot * RAD; put(mat, [sw, sh, 0.05], [x + Math.sin(a) * 0.02, y, z + Math.cos(a) * 0.02], rot); };
    const ropa = (id, x, y, z, rot, len) => { const c = P.tendedero({ len, seed: ++seed }); c.name = 'ropa' + id; c.userData.dynamic = true; const h = w.add(live(c), x, z, rot, y); H.ropa.push({ o: h.dyn('ropa' + id), ph: H.ropa.length * 1.7, s: Math.abs(Math.sin((rot + (w.turn ?? 0)) * RAD)) > 0.5 ? Math.sign(Math.sin((rot + (w.turn ?? 0)) * RAD)) : 0 }); };

    /** The Office's own furniture. solid: you bump into it. */
    const office = (part, x, z, rot, y = 0, solid = false) => { if (!part) return null; if (!solid) part.userData.colliders = []; return w.add(part, x, z, rot, y); };

    // ---------- the real streets, the sky, the river ----------
    const river = f => f.kind === 'yard' && f.z < -84.9 && f.x > 20.5, EDGE = [];
    const { fronts } = buildReal(W, { ...PLAN, fronts: PLAN.fronts.map(f => [...f.slice(0, 6), Math.min(f[6], f[2] > -20 && f[2] < -10 ? 2 : 3), f[7]]), buildings: PLAN.buildings.filter(b => !b.p.every(([x, z]) => x > -73 && x < -59 && z < -57)).map(b => ({ ...b, f: Math.min(b.f, 3) })) }, { lit: 0.22, detail: 420, full: 1000, trees: false, styles: ['triana', 'triana', 'santacruz'], hero: [[-2, 3, 12], [-18, 3, 8], [-78, -34, 16], [14, -20, 12]],
      skip: f => { if (river(f)) { EDGE.push(f); return true; } return f.kind === 'wall' || f.x < -93 || (f.d === 0.5 && Math.abs(f.x) < 9 && f.z > 2 && f.z < 3) || (f.kind === 'yard' && f.x < 20 && f.z < -80) || (f.kind === 'house' && Math.abs(f.x + 72.2) < 0.9 && Math.abs(f.z + 37.7) < 2); } });
    /** A street's ceramic sign on the real front nearest to a spot. */
    const letrero = (n, x, z) => { let b = null, d = 9; for (const f of fronts) { const q = Math.hypot(f.x - x, f.z - z); if (f.kind === 'house' && f.w > 2.2 && q < d) { d = q; b = f; } } if (!b) return console.warn('triana: no wall for', n); const a = b.yaw * RAD, o = b.w / 2 - 0.7; W.sign(n, b.x + Math.sin(a) * 0.06 + Math.cos(a) * o, 2.95, b.z + Math.cos(a) * 0.06 - Math.sin(a) * o, b.yaw, { w: 1, h: 0.38 }); };
    for (const [n, x, z] of [['Plaza del Altozano', 12, -20], ['Plaza del Altozano', 58, -2.8], ['Calle San Jorge', 0, -12.5], ['Calle San Jorge', -62, 3.2], ['Calle San Jorge', -56, -14.5], ['Calle Antillano Campos', -78.2, 10], ['Calle Castilla', -72.6, -27], ['Calle Pureza', 66, -4], ['Calle San Jacinto', 17, 14], ['Calle Betis', 80, -68], ['Calle Betis', 69, -60]]) letrero(n, x, z);
    closeStreet(W, -94, -52.4, 19, 90, 5, 0.3);
    W.box('cal', [1.7, 6.4, 1], [7.5, 3.2, 2.9]); W.box('cal', [2.2, 6.4, 1], [-23.8, 3.2, 3.2]); W.box('cal', [1, 6.4, 1], [-41.9, 3.2, 3.45]); W.box('cal', [1, 5, 1.7], [-77.75, 2.5, 17.1]); W.box('piedra', [1.2, 1.1, 0.5], [17.7, 0.55, -103.3]);
    // below, houses are lower than their twins above: three floors at most, two under the castle
    vault(W, -96, -163, 99, 47, { y: 24, seed: 71, grates: 9 });
    W.water(-96, -162, 98, -84, -0.95, { reflect: true, flow: 1.4 }); W.ground('negro', -96, -162, 98, -84, -2.4, { nav: false });
    // the river bank: a wall down to the water and a parapet, open where the bridge lands
    for (const f of EDGE) { const a = f.yaw * RAD, n = Math.max(1, Math.round(f.w / 3)); for (let i = 0; i < n; i++) { const o = ((i + 0.5) / n - 0.5) * f.w, x = f.x + Math.cos(a) * o, z = f.z - Math.sin(a) * o; put('piedraHumeda', [f.w / n + 0.05, 2.6, 0.6], [x - Math.sin(a) * 0.3, -1.32, z - Math.cos(a) * 0.3], f.yaw);
      if (Math.abs(x - 27) < 9.2 && z < -95) continue; W.box('ladrillo', [f.w / n + 0.05, 0.95, 0.4], [x, 0.47, z], f.yaw); put('piedra', [f.w / n + 0.08, 0.12, 0.56], [x, 1, z], f.yaw); W.blocker([f.w / n + 0.05, 4, 0.3], [x, 2, z], f.yaw, { nav: false }); } }
    W.ground('losa', 15.6, -106, 20.4, -29.4, -0.004);

    w = F.B; w.ground('adoquin', 47.6, -9.6, 66, 9.6); w.ground('losa', -3, -9.6, 6, 9.4, -0.012); put('piedraHumeda', [0.6, 2.6, 194], [47.9, -1.32, -26]); put('piedraHumeda', [0.6, 2.6, 19], [5.75, -1.32, 0]);

    // ---------- the east quay ----------
    row(48, -9.4, 60, -9.4, 0); row(60, 9.4, 48, 9.4, 180); w.add(K.wall({ w: 19.4, h: 7, t: 0.5, mat: 'ladrillo', zocalo: 'piedra', coping: 'teja', openings: [{ x: 0, w: 1.9, h: 2.9, kind: 'arch' }] }), 60.2, 0, -90);
    w.add(K.door({ w: 1.9, h: 2.9, t: 0.5, arch: 'round', frame: 'piedra' }), 60.2, 0, -90); w.box('negro', [0.3, 3.4, 2.6], [61, 1.7, 0]); w.blocker([0.6, 3, 2], [60.2, 1.5, 0]);
    paving('losa', 47.6, -1.7, 60, 1.7); for (const s of [-1, 1]) { w.box('ladrillo', [0.4, 0.95, 7.4], [47.95, 0.47, s * 5.6]); put('piedra', [0.56, 0.12, 7.5], [47.95, 1, s * 5.6]); w.add(P.forma('pilon', { solid: [0.6, 1.5, 0.6] }), 47.95, s * 1.95, s * 90); w.lamp([47.95, 2.4, s * 1.95], { color: WARM, intensity: 0.8, range: 8 }); w.add(P.vela({ n: 3, seed: 4 + s }), 47.95, s * 1.95, 0, 1.5); }
    wallLamp(59.9, 3.2, -90, { k: 1 }); clutter(w, 57.4, -6.6, { n: 4, kinds: ['barril', 'caja'], seed: 3 }); w.add(P.naranjo({ seed: 31, h: 4.6 }), 55.4, 6.2, 0); w.add(P.campana({ r: 0.4 }), 57.8, 6.9, 40);
    row(47.4, -14.2, 47.4, -58, -90, { each: 7.4, lit: 0.4 }); row(47.4, 56, 47.4, 14.2, -90, { each: 7, lit: 0.4 });

    // ---------- the bridge of boats: eight moored hulls, each with its stretch of deck. The deck bobs; what carries feet does not ----------
    const quay = U2.quay({ len: 14 }), hull = quay.getObjectByName('boat'), X0 = 8.6, L = 5.2;
    w.box('madera', [8 * L, 0.3, 3.2], [6 + 4 * L, -0.17, 0], 0, { collide: false }); w.blocker([8 * L + 0.4, 0.3, 3.2], [6 + 4 * L, -0.15, 0]);
    for (let i = 0; i < 8; i++) {
      const m = new Merge(M), s = i % 2 ? 1 : -1; m.add(hull.clone(), [0, -0.86, 0], s * Math.PI / 2);
      for (const x of [-0.9, 0, 0.9]) m.box('madera', [0.24, 0.42, 3.3], [x, -0.33, 0]); for (const z of [-1.35, 1.35]) m.box('madera', [L, 0.16, 0.16], [0, -0.17, z]);
      for (let k = 0; k < 13; k++) m.box(k % 4 === 1 ? 'madera' : 'maderaClara', [L / 13 - 0.03, 0.07, 3.2 + ((k * 7) % 5) * 0.05], [-L / 2 + (k + 0.5) * L / 13, 0.0 + ((k * 3) % 4) * 0.006, ((k * 5) % 3 - 1) * 0.04]);
      for (const z of [-1.58, 1.58]) { if (i === 5 && z < 0) continue; for (const x of [-1.75, 0, 1.75]) m.mesh('madera', new THREE.CylinderGeometry(0.045, 0.06, 1.15, 7), [x, 0.55, z]); for (const y of [0.55, 1.02]) m.mesh('cuerda', new THREE.TubeGeometry(new THREE.CatmullRomCurve3([-2.6, -1.75, -0.9, 0, 0.9, 1.75, 2.6].map((x, q) => V(x, y - (q % 2 ? 0 : 0.09), z))), 18, 0.022, 5), [0, 0, 0]); }
      for (const z of [-1.0, 1.0]) m.mesh('hierro', new THREE.TorusGeometry(0.1, 0.022, 5, 12), [L / 2, -0.26, z], [0, Math.PI / 2, 0]);
      const h = w.add(live(m.group('seg')), X0 + i * L, 0, 0), g = h.dyn('seg'); H.segs.push(g);
      const l = w.lamp([X0 + i * L, 0.42, -s * 2.78], { color: WARM, intensity: i === 4 ? 0 : 0.75, range: 7.5, glow: [X0 + i * L, -0.08, -s * 2.78] }); if (i === 4) H.gapLamp = l;
    }
    for (const s of [-1, 1]) { if (s < 0) { w.blocker([25.8, 1.05, 0.14], [18.9, 0.52, -1.62], 0, { nav: false }); w.blocker([10.7, 1.05, 0.14], [42.35, 0.52, -1.62], 0, { nav: false }); } else w.blocker([8 * L, 1.05, 0.14], [6 + 4 * L, 0.52, 1.62], 0, { nav: false }); }
    // the Grumete's barge, moored to the bridge: his whole world, and the winch
    w.box('madera', [5, 0.3, 4.2], [34.5, -0.15, -3.7]); put('maderaClara', [4.9, 0.05, 4.1], [34.5, 0.01, -3.7]); put('madera', [5.4, 0.9, 4.6], [34.5, -0.75, -3.8]);
    for (const [sx, sz, x, z] of [[5, 0.12, 34.5, -5.75], [0.12, 4.1, 32.05, -3.7], [0.12, 4.1, 36.95, -3.7]]) { w.box('madera', [sx, 0.7, sz], [x, 0.35, z]); put('almagra', [sx + 0.04, 0.12, sz + 0.06], [x, 0.72, z]); }
    H.torno = w.add(U2.capstan(), 33.5, -4.3, 0); w.box('madera', [0.14, 3, 0.14], [36.6, 1.5, -5.4]); w.box('madera', [0.14, 3, 0.14], [36.6, 1.5, -2.2], 0, { nav: false }); put('tela', [0.7, 0.05, 2.5], [36.5, 1.0, -3.8]); put('tela', [0.75, 0.3, 2.3], [36.5, 1.08, -3.8]); w.blocker([0.7, 1.25, 2.4], [36.5, 0.62, -3.8], 0, { nav: false }); w.add(P.barril({}), 35.4, -5.3, 0); w.add(tune(P.farol({ kind: 'hanging' }), { k: 0.9, range: 7 }), 36.5, -2.3, 0, 2.95);
    put('madera', [0.1, 0.1, 3.3], [36.6, 2.95, -3.8]); w.add(P.cesta({ seed: 4 }), 35.9, -5.3, 0); ropa('G', 34.6, 2.6, -5.5, 0, 3.6);
    // moored boats and the castle's own lights out on the water
    for (const [x, z, r] of [[9.6, 22, 80], [44.6, -17, 100], [8.8, -22, 95], [20.5, 44, 60]]) { const b = new Merge(M).add(hull.clone(), [0, 0, 0], 0).group('bote'); b.userData.dynamic = false; b.traverse(o => { o.userData.dynamic = false; }); w.add(live(b), x, z, r, -1.05); }

    // ---------- the Castle of San Jorge ----------
    // Its walls stand on the outline of the market that is over it now, and out to the water: the bridge side, the river side, the back (seen over the houses of San Jorge)
    const CH = CASTLE_H; w = W; for (const z of [-86, -48.6]) w.add(U.cityWall({ len: 37.7, h: CH, towers: 3 }), 16.32, z, 90); for (const x of [-50, -5.4]) { w.add(U.cityWall({ len: 45, h: CH, towers: 2 }), x, -104, 180); put('piedraHumeda', [45, 2.8, 3.4], [x, -1.41, -104]); } w.add(U.cityWall({ len: 75, h: CH, towers: 3 }), -22.6, -29.4, 0);
    w = F.C; callejon(w, { door: { script: true, locked: true, inward: true, pins: 5, kind: 'plata', title: 'El postigo de San Jorge' } }); H.dentro = w.lamp([0.6, 2.4, -52], { color: COLD, intensity: 0, range: 7 });
    w = W; for (const z of [-98, -73.5, -55, -36]) { w.lamp([18.7, 9, z], { color: COLD, intensity: 0.9, range: 9 }); put('hierro', [1.2, 0.06, 0.06], [18.1, 9.15, z]); } for (const x of [-10, -40]) { w.lamp([x, 9, -106.6], { color: COLD, intensity: 0.8, range: 9 }); put('hierro', [0.06, 0.06, 1.2], [x, 9.15, -106]); }
    if (U2.banner) for (const z of [-91.6, -60, -42]) w.add(U2.banner({ h: 4 }), 18.3, z, 90);
    // the little chapel at the bridge's end, brick and tile: people call it the lighter
    { const cx = 20.4, cz = -86.2, cyl = (mat, r0, r1, h, y, n = 8) => { const g = new THREE.Group(), m = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, n), M[mat]); m.position.y = y + h / 2; m.rotation.y = Math.PI / 8; g.add(m); w.add(g, cx, cz, 0); };
      w.box('ladrillo', [3, 4.6, 3], [cx, 2.3, cz]); put('azulejoB', [3.06, 1, 3.06], [cx, 0.5, cz]); put('piedra', [3.4, 0.22, 3.4], [cx, 4.7, cz]); cyl('ladrillo', 1.15, 1.15, 3, 4.8); cyl('piedra', 1.35, 1.35, 0.16, 7.8); cyl('azulejoA', 0.42, 1.25, 1.1, 7.95); cyl('ladrillo', 0.42, 0.42, 1.2, 9.05); cyl('azulejoB', 0.02, 0.5, 0.8, 10.25); put('hierro', [0.05, 0.9, 0.05], [cx, 11.4, cz]); put('hierro', [0.4, 0.05, 0.05], [cx, 11.55, cz]);
      put('madera', [0.06, 2.3, 1.2], [cx + 1.52, 1.15, cz]); w.add(tune(P.vela({ n: 4, seed: 6 }), { k: 0.8, range: 7 }), cx + 1.9, cz + 1, 0, 0.02); w.sign('Capilla del Carmen', cx + 1.55, 3.1, cz, 90, { w: 1, h: 0.36 }); }

    // at the corner of the parapet, just off the bridge: the bollard on which Rodrigo de Triana keeps his eye in
    w = framed(W, 41.22, -101.85, -22.2); { const g = new THREE.Group(), c = (r0, r1, h, y) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, 18), M.hierro); o.position.y = y; g.add(o); }; c(0.25, 0.31, 0.1, 0.05); c(0.17, 0.22, 0.5, 0.34); c(0.29, 0.2, 0.12, 0.64); c(0.27, 0.29, 0.05, 0.72); w.add(g, 0, 0.78); w.blocker([0.6, 1.1, 0.6], [0, 0.55, 0.78]); const r = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.035, 6, 20), M.cuerda), q = new THREE.Group(); r.rotation.x = Math.PI / 2; q.add(r); for (const y of [0.32, 0.39, 0.46]) w.add(q.clone(), 0, 0.78, y * 90, y); }
    w.add(P.cesta({ seed: 17 }), 1.25, 0.85, 30); w.add(tune(P.farol({ kind: 'post' }), { k: 0.8 }), -2.3, 0.9, 0); pt('rodrigo', 0, 0.78, 180, 0.745); pt('rodPie', 0, 0.78, 0, 0.6); pt('rodEspe', -0.7, 2.25, 165); pt('rodCam', 1.7, 4.4, 0, 1.35); pt('rodMira', -0.25, 0.6, 0, 1.75);

    // ---------- Plaza del Altozano ----------
    w = F.B; for (const s of [-1, 1]) { w.box('ladrillo', [0.4, 0.95, 7.2], [5.7, 0.47, s * 5.4]); put('piedra', [0.56, 0.12, 7.2], [5.7, 1, s * 5.4]); w.add(P.forma('pilon', { solid: [0.6, 1.5, 0.6] }), 5.7, s * 1.95, s * 90); w.lamp([5.7, 2.4, s * 1.95], { color: WARM, intensity: 0.8, range: 8 }); w.add(P.vela({ n: 3, seed: 8 + s }), 5.7, s * 1.95, 0, 1.5); }
    // from the bridge to the square, between the castle's wall and the garden
    w = W; for (const [x, z] of [[31.5, -92], [24.2, -74], [31, -58], [24.2, -42], [31, -27]]) w.add(P.farol({ kind: 'post' }), x, z, 0); w.sign('Puente de Isabel II', 25.4, 1.05, -103.3, 0, { w: 1, h: 0.36 });
    paving('losa', 25.6, -98, 28.4, -20);
    for (const [ax, az, bx, bz] of [[34.6, -74, 33.2, -31], [36, -76.6, 52, -76.6], [54.6, -62, 54.4, -27]]) { const L = Math.hypot(bx - ax, bz - az), n = Math.round(L / 7), rot = Math.atan2(-(bz - az), bx - ax) / RAD; for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, x = ax + (bx - ax) * t, z = az + (bz - az) * t; w.box('ladrillo', [L / n - 1.5, 0.5, 0.5], [x, 0.25, z], rot); put('hoja', [L / n - 1.6, 0.55, 0.62], [x, 0.75, z], rot); } }
    [[38, -70, 1], [44, -72, 0], [50.5, -68, 1], [37.4, -50, 0], [50, -48, 1], [50.6, -34, 0], [43, -24, 1]].forEach(([x, z, k], i) => w.add(k ? P.naranjo({ seed: 60 + i, h: 4.6 + (i % 3) * 0.4 }) : P.palmera({ seed: 60 + i }), x, z, i * 50)); w.add(P.farol({ kind: 'post2' }), 48, -41, 0); w.add(P.farol({ kind: 'post' }), 40, -20, 0);
    // Calle Betis, the river side: for whoever wants to look back at the water
    w.add(P.farol({ kind: 'post' }), 63, -82, 0); w.add(P.farol({ kind: 'post' }), 80, -83, 0); w.add(P.farol({ kind: 'post2' }), 93, -77, 0); for (const [x, z, q] of [[72, -83.6, 170], [73.4, -83.4, 200], [86, -82.8, 185]]) w.add(P.silla({ seed: Math.round(x) }), x, z, q); w.add(P.mesa({}), 72.8, -82.4, 0); w.add(P.naranjo({ seed: 38, h: 4.6 }), 67, -78, 0); w.add(P.naranjo({ seed: 39, h: 4.4 }), 87.5, -78.5, 0); clutter(w, 95, -70, { n: 3, kinds: ['cesta', 'barril'], seed: 12 }); stall(w, 'ceramica', 45, -3.4, 180, 3); stall(w, 'fruta', 59, -5.6, 180, 5); w.add(P.farol({ kind: 'post' }), 62, -16, 0); w.add(P.farol({ kind: 'post' }), 27, 15, 0); w.add(P.naranjo({ seed: 37, h: 4.7 }), 22, 12, 0);
    w = F.A; stall(w, 'perdidos', 2.6, -6.4, 0, 6); w.point('paqui', 2.6, -7.1, 0, 0); w.add(P.farol({ kind: 'post2' }), -2.6, 4.6, 0);
    w.add(P.naranjo({ seed: 33, h: 4.8 }), -9, 6, 0); w.add(P.naranjo({ seed: 34, h: 4.5 }), 2.6, 6.4, 90); w.add(P.silla({ seed: 3 }), -3.4, -7.6, 10); w.add(P.silla({ seed: 6 }), -2.4, -7.7, -20); w.add(P.mesa({}), -2.9, -6.8, 0); clutter(w, 5.4, -4.6, { n: 3, kinds: ['cesta', 'caja'], seed: 9 });

    // ---------- the Office at the end of the bridge: a pole, a desk, a brazier, and a bad likeness ----------
    w = F.B; H.barrera = w.add(U2.checkpoint(), 3.6, 0.2, 90).dyn('barrier');
    for (const z of [-1.8, 3.65]) { w.box('madera', [1.9, 0.9, 0.12], [4.5, 0.45, z]); put(M.verdeCruz ? 'verdeCruz' : 'almagra', [1.94, 0.12, 0.14], [4.5, 0.92, z]); }
    w.box('madera', [0.08, 1.3, 0.9], [3.3, 1.55, -4.1], 0, { nav: false }); for (const z of [-4.5, -3.7]) put('madera', [0.08, 2.2, 0.08], [3.28, 1.1, z]); office(U2.wanted?.({ stage: 3 }), 3.36, -4.1, 90, 1.58);
    office(U2.patrolChair?.(), 0.4, 5.6, 100, 0, true); w = W; office(U2.buzon?.(), 3.4, -12, 0, 0, true);

    // ---------- 1. Zahra's yard: tiles cut into stars, and a family of jars ----------
    w = F.Z; w.ground('adoquin', -14.4, 13.3, 2.4, 28.2, 0.002);
    muro(-14.2, 13.6, 2.2, 13.6, { openings: [{ at: 8.2, w: 2.6, h: 3, kind: 'arch' }], h: 4.6 }); muro(2.2, 13.4, 2.2, 28, {}); muro(2.2, 28, -14.2, 28, {}); muro(-14.2, 28, -14.2, 13.4, {});
    paving('tierra', -14, 13.8, 2, 27.8); w.add(U2.kiln(), -11.2, 22.6, 90); shelf(1.6, 18.4, -90); shelf(1.6, 23.8, -90, { rows: 3 }); shelf(-2.4, 27.4, 180); tejadillo(1.98, 21, 11, -90);
    [['azulejoA', -11.6], ['azulejoB', -9.8], ['azulejoC', -2.2], ['azulejoA', -0.4]].forEach(([m, x]) => tile(m, x, 1.9, 13.82, 0, 1.3, 1.3)); tile('azulejoC', -13.98, 2, 17.2, 90, 1.6, 1.6);
    // the bench with the family on it, one place empty; and the ones who hang about loose
    w.box('madera', [3.6, 0.1, 0.5], [-4.4, 0.72, 22.4]); for (const x of [-6, -2.8]) w.box('madera', [0.12, 0.7, 0.42], [x, 0.35, 22.4]);
    const SC = [0.78, 0.9, 1.02, 1.14, 1.28].reverse(); SC.forEach((s, i) => { const c = P.cantaro({ kind: 'cantaro', seed: 40 + i }); c.scale.setScalar(s); c.name = 'esc' + i; c.userData.dynamic = true; const h = w.add(live(c), -5.8 + i * 0.7, 22.4, 0, 0.77); H.jars['esc' + i] = h.dyn('esc' + i); });
    [[-7.4, 17.2, 1.0, 41], [0.1, 25.8, 0.78, 47], [-9.2, 26.2, 0.56, 52]].forEach(([x, z, s, sd], i) => { w.add(P.cajon({ w: 0.5, h: 0.5, d: 0.5, seed: sd }), x, z, i * 23); const c = P.cantaro({ kind: 'cantaro', seed: sd }); c.scale.setScalar(s); c.name = 'suelta' + i; c.userData.dynamic = true; const h = w.add(live(c), x, z, 0, 0.5); H.jars['suelta' + i] = h.dyn('suelta' + i); w.point('suelta' + i, x, z, 0.6); });
    w.add(P.mesa({ r: 0.6 }), -1.4, 18.2, 0); [[0, 0], [0.22, 0.1], [-0.2, 0.16], [0.05, -0.24]].forEach(([a, b], i) => put(['azulejoA', 'azulejoB', 'azulejoC', 'ceramica'][i], [0.15, 0.03, 0.15], [-1.4 + a, 0.77, 18.2 + b], i * 27)); w.add(P.silla({ seed: 2 }), -2.2, 18.5, 60); w.add(tune(P.farol({ kind: 'wall' }), { k: 0.9 }), -6.9, 13.85, 0, 3.3); w.lamp([-1.4, 1.5, 18.2], { color: WARM, intensity: 0.5, range: 5 });
    tinaja(-13.3, 15); tinaja(-12.2, 14.7); tinaja(-13.5, 27.2); cascotes(-6.5, 25.6); clutter(w, -10.6, 15.6, { n: 3, r: 0.8, kinds: ['cesta', 'caja'], seed: 21 }); w.add(P.maceta({ kind: 'floor', seed: 5 }), -8.2, 14.6, 0); w.add(P.maceta({ kind: 'floor', seed: 8 }), -4, 14.5, 0);

    // ---------- Calle San Jorge: one lantern at the end that fills it, and a cart ----------
    w = W; paving('losa', -44, -0.5, 8, 0.5);
    for (const x of [-40.4, -46.4]) { [-10.9, -5.4, 0.2].forEach((z, i) => office(U2.cordon?.({ len: 5.4, seed: i + 1 }), x, z, 90)); w.blocker([0.3, 4, 17.6], [x, 2, -5.4], 0, { nav: false }); } office(U2.wanted?.({ stage: 3, seed: 4 }), -37.6, 2.97, 180, 1.6); if (U2.banner) w.add(U2.banner({ h: 3.2 }), -43.4, 2.5, 90);
    // the other half of the street is wider than a lane: the market of the potters, shut for the night, makes one of it
    [[-14.4, 'ceramica'], [-18.6, 'telas'], [-22.8, 'ceramica'], [-27, 'antiguedades'], [-31.2, 'ceramica'], [-35.4, 'fruta']].forEach(([x, k], i) => stall(w, k, x, -5 - (i % 2) * 0.35, 0, 20 + i)); for (const x of [-16.5, -20.7, -24.9, -29.1, -33.3, -37.7]) { w.add(P.cajon({ w: 1.3, h: 0.62, d: 0.9, seed: x }), x - 0.08, -5.4, x * 7 % 9); w.add(P.cajon({ w: 0.95, h: 0.48, d: 0.72, seed: x + 5 }), x + 0.1, -5.42, x * 7 % 9 + 7, 0.625); } for (const x of [-20.7, -29.1, -37.7]) { tinaja(x, -4.4); }
    for (const [x, z, s] of [[-8, -8.6, 41], [-26, -9.4, 42], [-60, -7, 43]]) w.add(P.naranjo({ seed: s, h: 4.6 }), x, z, s); w.add(P.farol({ kind: 'post' }), -4, -4.6, 0); wallLamp(-58, 3.3, 180, { k: 0.9 }); w.add(P.farol({ kind: 'post' }), -73.6, -8.6, 0);
    wallLamp(-20.4, 2.62, 180, { cold: true, k: 1.1, range: 9 }); wallLamp(-27.6, -13.2, 0, { cold: true, k: 1.1, range: 9 }); wallLamp(-33.6, 2.98, 180, { cold: true, k: 1.1, range: 9 }); w.lamp([-41.8, 2.4, 1.6], { color: COLD, intensity: 1.5, range: 11 });
    w.add(P.maceta({ kind: 'floor', seed: 6 }), -19, 2.1, 0); w.add(P.maceta({ kind: 'floor', seed: 9 }), -29.4, 2.6, 0); tinaja(-24, 2.1); tinaja(-23.1, 2.05); w.add(P.silla({ seed: 9 }), -17.6, 2, 160); cascotes(-31.5, 0.6, 8); cascotes(-22, -1.2, 7);
    const carro = (name) => { // a handcart with its load of jars: bed at 0.62, handles to +x, 2.2 long and 1.5 wide
      const m = new Merge(M), fino = Q.detail > 1; if (fino) m.add(P.carreta()); else { m.box('madera', [2.1, 0.08, 1.1], [0, 0.66, 0]); for (const z of [-0.52, 0.52]) { m.box('madera', [3.3, 0.09, 0.09], [0.5, 0.58, z]); m.box('maderaClara', [2.0, 0.34, 0.05], [0, 0.9, z]); } for (const x of [-1.0, 1.0]) m.box('maderaClara', [0.05, 0.34, 1.05], [x, 0.9, 0]); for (const z of [-0.4, 0.4]) m.box('madera', [0.08, 0.6, 0.08], [0.95, 0.3, z]);
      m.mesh('hierro', new THREE.CylinderGeometry(0.03, 0.03, 1.5, 8), [-0.25, 0.46, 0], [Math.PI / 2, 0, 0]); }
      let q = 0; for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) m.add(P.cantaro({ kind: 'cantaro', seed: 60 + q++ }), [-0.74 + i * 0.49, 0.7, -0.33 + j * 0.33], q * 1.3, 1.12); for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) m.add(P.cantaro({ kind: 'cantaro', seed: 80 + q++ }), [-0.5 + i * 0.49, 1.16, -0.17 + j * 0.34], q, 1.05);
      const g = m.group(name), rueda = s => { const r = new Merge(M); if (fino) r.add(P.rueda({ r: 0.473 })); else { r.mesh('madera', new THREE.TorusGeometry(0.42, 0.04, 6, 22), [0, 0, 0]); r.mesh('hierro', new THREE.TorusGeometry(0.455, 0.018, 5, 22), [0, 0, 0]); r.mesh('madera', new THREE.CylinderGeometry(0.09, 0.09, 0.16, 10), [0, 0, 0], [Math.PI / 2, 0, 0]); for (let i = 0; i < 6; i++) r.box('maderaClara', [0.04, 0.8, 0.035], [0, 0, 0], [0, 0, i * Math.PI / 6]); } const o = r.group('rodaja'); o.position.set(-0.25, 0.46, s * 0.68); g.add(o); return o; };
      g.userData.ruedas = [rueda(-1), rueda(1)]; g.userData.moves = true; return g;
    };
    H.carro = w.add(live(carro('carro')), 0, 0, 0).dyn('carro'); H.carro.position.set(-15.6, 0, 0);

    // ---------- 2. Lucio's yard: amphorae by the thousand, in rows, in the dark ----------
    w = F.L; w.ground('adoquin', -46.4, -30.4, -29.4, -2.9, 0.002);
    muro(-46.2, -3.2, -29.6, -3.2, { openings: [{ at: 10.7, w: 2.3, h: 3, kind: 'arch' }], mat: 'albero', h: 4.6 }); muro(-46, -30.2, -46, -3, { h: 4.6 }); muro(-29.5, -30.2, -46.2, -30.2, { h: 4.6 }); muro(-29.7, -3, -29.7, -30.2, { openings: [{ at: 21, w: 1.7, h: 2.6 }], h: 6.4 });
    w.door('corral', K.door({ w: 1.7, h: 2.6 }), -29.7, -24, 90, { script: true, locked: true });
    paving('tierra', -45.8, -30, -29.9, -3.4); w.add(U2.kiln(), -41.6, -27.6, 0);
    for (const [x, z] of [[-43.4, -8.4], [-38.8, -8.4], [-40.6, -12.8], [-36, -12.8], [-43.5, -17], [-38.9, -17], [-32.6, -17], [-40.8, -21.2], [-36.2, -21.2]]) shelf(x, z, x % 2 > -1 ? 0 : 180);
    tejadillo(-29.95, -12, 12, -90, 2); wallLamp(-34.2, -29.98, 0, { k: 0.8, range: 7 }); w.add(tune(P.vela({ n: 3, seed: 12 }), { k: 0.6, range: 5.5 }), -32.3, -5.1, 0, 0.75); w.add(P.mesa({}), -32.3, -5.1, 0); w.add(P.silla({ seed: 5 }), -33.2, -5.6, 150);
    const pie = (id, kind, x, z, rot) => { const a = rot * RAD; w.add(P.cajon({ w: 0.55, h: 0.6, d: 0.55, seed: x + z }), x, z); const c = P.cantaro({ kind: 'cantaro', seed: ++seed }); c.scale.setScalar(1.45); c.name = id; c.userData.dynamic = true; H.jars[id] = w.add(live(c), x, z, rot, 0.6).dyn(id); w.point(id, x, z, 0.8, rot); mark(W, w, id, kind, x + Math.sin(a) * 0.3, 0.98, z + Math.cos(a) * 0.3, rot); };
    pie('j0', 'pez', -45.3, -5.3, 90); pie('j1', 'oreja', -30.5, -9.4, -90); pie('j2', 'mano', -45.3, -14.8, 90); pie('j3', 'oreja', -30.5, -14.4, -90); pie('j4', 'orejas', -32.4, -21.4, 0); pie('j5', 'oreja', -45.3, -19.6, 90); pie('j6', 'mano', -36.8, -29.4, 0);
    torre(-41, -9.7); torre(-34.5, -11.4, 20); torre(-43, -14.2, 40); torre(-35.6, -18.3, 10); torre(-43.8, -22.8, 30); jarro(-38.2, -14.2); jarro(-37.9, -10.2); jarro(-41.4, -18.8); jarro(-33.4, -23.2); jarro(-31, -11.2); jarro(-44.6, -11);
    tinaja(-31, -28.9); tinaja(-31.9, -29.3); tinaja(-45, -8.9); cascotes(-33.6, -8.4); cascotes(-39.6, -23.6); cascotes(-44.4, -17.6, 6);

    // ---------- the corral de vecinos ----------
    const C0 = -29.5, C1 = -12.4, D0 = -27.2, D1 = -10.4; w = F.Q; w.ground('adoquin', C0 - 0.4, -47.7, C1 + 0.2, D1 + 0.3, 0.002); w.ground('adoquin', -12.6, -47.7, -9.9, D0, 0.002);
    muro(-22.1, D1, C0 - 0.2, D1, { h: 6.4, zocalo: 'azulejoC' }); put('azulejoC', [1.5, 1, 0.05], [-13.2, 0.5, D1 - 0.22]); put('azulejoC', [5, 1, 0.05], [-19.5, 0.5, D1 - 0.22]);      // the rest of this side is Lucio's wall, with the door in it
    muro(C0 - 0.2, D1, C0 - 0.2, D0, { h: 6.4, zocalo: 'azulejoC' }); muro(C1, D0, C1, D1, { h: 6.4, zocalo: 'azulejoC' }); w.add(K.wall({ w: C1 - C0, h: 6.4, t: 0.4, mat: 'cal', zocalo: 'azulejoC', openings: [{ x: -17 - (C0 + C1) / 2, w: 1.7, h: 2.6 }] }), (C0 + C1) / 2, D0, 0);
    w.door('horno', K.door({ w: 1.7, h: 2.6 }), -17, D0, 0, { script: true, locked: true });
    paving('losa', C0, D0, C1, D1); put('ladrillo', [C1 - C0 - 4.6, 0.03, D1 - D0 - 4.6], [(C0 + C1) / 2, 0.02, (D0 + D1) / 2]); w.add(U.well(), -20.9, -18.8, 0);
    const G = 1.9, gx0 = C0 + G, gx1 = C1 - G, gz0 = D0 + G, gz1 = D1 - G, gal = (x, z, sx, sz) => { w.box('madera', [sx, 0.16, sz], [x, 3.02, z], 0, { nav: false }); };
    gal((C0 + C1) / 2, D0 + G / 2, C1 - C0, G); gal((C0 + C1) / 2, D1 - G / 2, C1 - C0, G); gal(C0 + G / 2, (D0 + D1) / 2, G, D1 - D0 - 2 * G); gal(C1 - G / 2, (D0 + D1) / 2, G, D1 - D0 - 2 * G);
    const rail = (ax, az, bx, bz) => { const Lr = Math.hypot(bx - ax, bz - az), n = Math.round(Lr / 3.1), rot = Math.atan2(-(bz - az), bx - ax) / RAD, cx = (ax + bx) / 2, cz = (az + bz) / 2; for (let i = 0; i <= n; i++) { const x = ax + (bx - ax) * i / n, z = az + (bz - az) * i / n; w.box('madera', [0.17, 5.7, 0.17], [x, 2.85, z], 0, { nav: false }); put('madera', [0.5, 0.1, 0.5], [x, 2.88, z]); } put('almagra', [Lr, 0.09, 0.09], [cx, 3.98, cz], rot); put('almagra', [Lr, 0.06, 0.06], [cx, 3.24, cz], rot); const nb = Math.round(Lr / 0.24); for (let i = 1; i < nb; i++) put('almagra', [0.035, 0.74, 0.035], [ax + (bx - ax) * i / nb, 3.6, az + (bz - az) * i / nb]); };
    rail(gx0, gz0, gx1, gz0); rail(gx1, gz0, gx1, gz1); rail(gx1, gz1, gx0, gz1); rail(gx0, gz1, gx0, gz0);
    for (const [x, z, sx, sz, t] of [[(C0 + C1) / 2, D0 + G / 2, C1 - C0 + 0.4, G + 0.7, [0.2, 0]], [(C0 + C1) / 2, D1 - G / 2, C1 - C0 + 0.4, G + 0.7, [-0.2, 0]], [C0 + G / 2, (D0 + D1) / 2, G + 0.7, D1 - D0 - 2.4, [0, -0.2]], [C1 - G / 2, (D0 + D1) / 2, G + 0.7, D1 - D0 - 2.4, [0, 0.2]]]) put('teja', [sx, 0.12, sz], [x, 5.85, z], 0, { tilt: t });
    let num = 1; const puerta = (x, z, rot, y = 0) => { const a = rot * RAD, fx = Math.sin(a), fz = Math.cos(a); put('almagra', [1.24, 2.3, 0.1], [x + fx * 0.02, y + 1.15, z + fz * 0.02], rot); put('madera', [1.0, 2.14, 0.12], [x + fx * 0.04, y + 1.07, z + fz * 0.04], rot); w.sign(String(num++), x + fx * 0.06, y + 2.55, z + fz * 0.06, rot, { w: 0.24, h: 0.24 }); }, vent = (x, z, rot, y, lit) => w.add(K.window({ w: 0.9, h: 1.3, reja: false, lit, seed: ++seed, trim: 'almagra' }), x, z, rot, y);
    for (const y of [0, 3.1]) { puerta(-26.2, D0 + 0.2, 0, y); vent(-23.6, D0 + 0.2, 0, y + 0.9, y > 0); puerta(-21, D0 + 0.2, 0, y); if (y) puerta(-15, D1 - 0.2, 180, y); vent(-18.6, D1 - 0.2, 180, y + 0.9, y < 1); puerta(-21, D1 - 0.2, 180, y); vent(C1 - 0.2, -22.6, -90, y + 0.9, y > 0); puerta(C1 - 0.2, -18.6, -90, y); vent(C1 - 0.2, -15.2, -90, y + 0.9, false); if (y) puerta(C0 + 0.2, -17, 90, y); }
    ropa('1', -20.9, 4.6, -22.3, 90, 5.2); ropa('2', -24.6, 4.4, -16.4, 90, 6.4); ropa('3', -17.6, 4.7, -17.6, 90, 6.8); ropa('4', -15.6, 4.2, -21.2, 90, 5.2);
    for (const [x, z, s] of [[gx0 + 0.5, gz0 + 0.5, 3], [gx1 - 0.5, gz0 + 0.5, 6], [gx1 - 0.5, gz1 - 0.5, 9], [-22.6, -18.4, 12], [-19.4, -18.2, 4]]) w.add(P.maceta({ kind: 'floor', seed: s }), x, z, 0); for (const x of [-25.4, -22.4, -19.4]) w.add(P.maceta({ kind: 'wall', seed: Math.round(-x) }), x, D1 - 0.22, 180, 1.7);
    w.add(tune(P.farol({ kind: 'hanging' }), { k: 1, range: 8 }), -26, gz1 + 0.6, 0, 2.94); w.add(tune(P.farol({ kind: 'hanging' }), { k: 1, range: 8 }), -17, gz0 - 0.7, 0, 2.94); w.add(tune(P.farol({ kind: 'hanging' }), { k: 0.9, range: 7 }), gx1 + 0.8, -15, 0, 2.94);
    w.add(P.silla({ seed: 7 }), -23.6, -13.7, 170); w.add(P.silla({ seed: 10 }), -18.4, -14.2, 200); w.add(P.mesa({}), -21.4, -13.4, 0); w.add(P.cantaro({ kind: 'botijo', seed: 3 }), -21.4, -13.4, 40, 0.75); w.box('cuerda', [0.62, 0.42, 0.24], [-24.7, 0.21, -13.2], 20); put('hierro', [0.2, 0.05, 0.05], [-24.7, 0.45, -13.2], 20);
    // the shut room of the corral
    w.box('cal', [0.3, 3, 3.2], [-26.9, 1.5, -12.1]); w.add(K.wall({ w: 2.7, h: 3, t: 0.3, mat: 'cal', coping: 'none', openings: [{ x: 0, w: 1.1, h: 2.1 }] }), -28.2, -13.6, 180);
    w.door('cuarto', K.door({ w: 1.1, h: 2.1, kind: 'plank', t: 0.3 }), -28.2, -13.6, 180, { locked: true, pins: 3, kind: 'bronce', title: 'El cuarto del que se fue a Alemania', duende: 6, inward: false });
    w.box('madera', [0.6, 0.7, 1.4], [-29, 0.35, -11.6]); put('tela', [0.62, 0.1, 1.42], [-29, 0.74, -11.6]); w.box('cuerda', [0.7, 0.45, 0.28], [-27.5, 0.22, -11], 10); w.add(tune(P.vela({ n: 1, seed: 3 }), { k: 0.4, range: 4 }), -27.4, -11, 0, 0.45);

    // ---------- 3. the kilns of the Lañas ----------
    const N1 = -47.4; muro(-10, N1, -10, D0 + 0.2, { h: 5 }); muro(-29.7, N1, -10, N1, { openings: [{ at: 3.7, w: 1.7, h: 2.6 }], h: 5, mat: 'albero' }); muro(-29.7, D0, -29.7, N1, { h: 5 });
    w.door('salida', K.door({ w: 1.7, h: 2.6, kind: 'iron' }), -26, N1, 0, { script: true, locked: true });
    paving('tierra', -29.5, N1 + 0.2, -10.2, D0 - 0.2); w.add(U2.kiln(), -19.6, -44.9, 0); w.add(U2.kiln(), -12.6, -31.6, -90); w.add(tune(P.farol({ kind: 'wall' }), { k: 0.7, range: 7 }), -23.4, N1 + 0.22, 0, 2.75);
    shelf(-26.6, -31.2, 0); shelf(-21.6, -31.2, 180); shelf(-18.8, -36, 90); shelf(-24.2, -37, -90); shelf(-27.4, -41, 0, { w: 3.6 }); shelf(-15, -38.4, 0); shelf(-13.4, -42.6, 180, { w: 3.6 }); shelf(-22.9, -42.4, 90, { w: 3 });
    const CAND = [[-28.8, -28.6], [-28.8, -36], [-21.4, -38.4], [-28.6, -44.8], [-16.6, -41.4], [-11, -36.8], [-11, -45.6], [-15.4, -46.2], [-23.6, -46.4], [-17.3, -34.2]];
    CAND.forEach(([x, z], i) => { const c = P.cantaro({ kind: 'tinaja', seed: ++seed }); for (const o of [...(c.userData.colliders ?? [])]) o.nav = false; c.traverse(o => { if (o.isMesh) o.userData.dynamic = true; }); const g = new THREE.Group(); while (c.children.length) g.add(c.children[0]); g.name = 't' + i; g.userData.dynamic = true; const h = w.add(live(g), x, z, i * 50); H.tin.push(h.dyn('t' + i)); w.point('t' + i, x, z, 0.7); });
    torre(-24.4, -29.6, 10); torre(-20.6, -34.4, 40); torre(-26, -35.2, 70); torre(-22, -40.6, 15); torre(-16.4, -43.8, 30); torre(-13.2, -40.4, 0); jarro(-19.2, -29.2); jarro(-26.4, -39.2); jarro(-17.4, -39.6); jarro(-25.8, -43.4); jarro(-14.4, -36.6); jarro(-22.6, -34); cascotes(-20, -40.2); cascotes(-26.6, -37); cascotes(-14.6, -44.6, 7);
    // the heap of wasters, and the workbench where he mends
    for (let i = 0; i < 9; i++) w.add(P.cantaro({ kind: ['cantaro', 'lebrillo', 'botijo'][i % 3], seed: 200 + i }), -15.4 + (i % 4) * 0.42, -28.4 - (i % 3) * 0.3, i * 70, i > 5 ? 0.3 : 0);

    // ---------- Calle Castilla and the Callejón de la Inquisición ----------
    w = F.C;
    // the rest of the Callejon, down to the river between two walls: taped off
    w.add(K.alley({ len: 30, width: 2.4, seed: 17, lit: 0.1 }), -10.2, -61.6, -11); office(U2.cordon?.({ len: 2.8, seed: 3 }), -10.2, -60.9, 0); w.blocker([3.4, 4, 0.4], [-10.2, 2, -61.2]); w.lamp([-6.6, 3.2, -80], { color: 0x9db8ff, intensity: 0.8, range: 9 });
    // Calle Antillano Campos and Calle Castilla
    w = W; wallLamp(-82.2, 24, 90, { k: 0.8 }); wallLamp(-85.2, -20, 90, { k: 0.8 }); w.add(P.farol({ kind: 'post' }), -86, -52, 0); w.add(P.naranjo({ seed: 45, h: 4.8 }), -88.5, -49, 0); for (const [x, z] of [[-77.6, 14.2], [-81.6, 28.6], [-73.6, -20.4], [-85, -14]]) tinaja(x, z); clutter(w, -90.6, -58.4, { n: 4, kinds: ['caja', 'barril'], seed: 13 });
    w = F.N; w.box('cal', [5.95, 8, 0.5], [-20, 4, -53.85]); put('almagra', [5.95, 1, 0.05], [-20, 0.5, -53.58]); put('albero', [6, 0.18, 0.7], [-20, 8, -53.8]);
    // the shrine of the potters' saints, where the Niño sits
    w.box('ladrillo', [1.9, 1.0, 0.5], [-20, 0.5, -53.35]); w.add(U.arch({ span: 1.3, h: 1.9, depth: 0.4, kind: 'round', mat: 'ladrillo', columns: false }), -20, -53.35, 0, 1); put('azulejoB', [1.3, 1.9, 0.1], [-20, 1.95, -53.44]); put('ceramica', [0.74, 1.42, 0.05], [-20, 1.83, -53.375]); w.add(retablo(), -20, -53.34, 0, 1.83); w.add(tune(P.vela({ n: 5, seed: 31 }), { k: 0.5, range: 6 }), -20, -53.2, 0, 1.0); w.add(P.cantaro({ kind: 'cantaro', seed: 14 }), -19.3, -52.9, 0); w.add(P.cantaro({ kind: 'cantaro', seed: 15 }), -20.8, -52.9, 0);
    // beside it, the two sisters in person, unloading: what they sell is jugs
    { const ox = -15.4, oz = -52.55; w.box('maderaClara', [1.9, 0.08, 1.0], [ox, 0.66, oz]); for (const s of [-1, 1]) { put('madera', [1.95, 0.22, 0.05], [ox, 0.78, oz + s * 0.5]); w.box('madera', [0.07, 0.62, 0.07], [ox + s * 0.8, 0.31, oz + 0.3]); put('madera', [0.8, 0.06, 0.06], [ox + 1.3, 0.72, oz + s * 0.42]); }
      const rueda = new THREE.Group(), aro = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.035, 6, 20), M.madera); rueda.add(aro); for (let i = 0; i < 4; i++) { const r = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.64, 0.03), M.madera); r.rotation.z = i * Math.PI / 4; rueda.add(r); } w.add(rueda, ox - 0.1, oz + 0.56, 0, 0.36); w.add(rueda.clone(), ox - 0.1, oz - 0.56, 0, 0.36);
      [[-0.7, 0.2], [-0.35, -0.2], [0.02, 0.22], [0.4, -0.16], [0.72, 0.2]].forEach(([x, z], i) => w.add(P.cantaro({ kind: i % 3 === 1 ? 'cantaro' : 'botijo', seed: 21 + i }), ox + x, oz + z, i * 70, 0.7)); for (const [x, z, i] of [[-17.4, -52.7, 1], [-17.75, -52.35, 2], [-13.3, -52.8, 3]]) w.add(P.cantaro({ kind: 'botijo', seed: 30 + i }), x, z, i * 60); w.lamp([ox, 2.6, oz + 1.0], { color: WARM, intensity: 0.7, range: 6 });
      pt('justa', -16.65, -51.75, 20); pt('rufina', -14.35, -51.6, -20); pt('sanEspe', -15.9, -50.25, 165); pt('sanCam', -12.6, -48.9, 0, 1.6); pt('sanMira', -16.2, -52.1, 0, 1.1); pt('sanBCam', -20.35, -51.35, 0, 1.8); pt('sanTeja', -20, -53.34, 0, 1.75); }
    wallLamp(-27.4, -53.58, 0, { k: 0.8, range: 7 }); w = F.C; ropa('5', -8.4, 4.4, -56.4, 90, 6.2); ropa('6', -11, 4.7, -50.6, 90, 5.6); for (const [x, z] of [[-8.4, -53.2], [-11, -53.5], [-11, -47.7], [-8.4, -59.7]]) w.box('madera', [0.12, 4.9, 0.12], [x, 2.45, z], 0, { nav: false });
    w.ramp('maderaClara', 1.5, 2.6, 0.85, -7.4, -51.0, 180); w.box('madera', [1.6, 0.85, 0.9], [-7.4, 0.42, -48.0]); H.carro2 = w.add(live(carro('carro2')), 0, 0, 0).dyn('carro2'); H.carro2.rotation.order = 'YXZ'; H.carro2.position.set(-7.4, 0.52, -49.5); H.carro2.rotation.set(0, Math.PI / 2, -0.316);
    { const k = w.phys.addKinematic([2.2, 1.2, 1.36], V(0, -60, 0), null), p = V(), q = new THREE.Quaternion(); H.carro2.userData.asienta = () => { H.carro2.updateWorldMatrix(true, false); H.carro2.getWorldQuaternion(q); p.set(0, 0.76, 0).applyMatrix4(H.carro2.matrixWorld); if (!H.carro2.visible) p.y = -60; w.phys.setKinematic(k, p, q); }; H.carro2.userData.asienta(); }   // solid where it stands; the chapter calls it again when it has rolled
    H.cuna = w.add(live(new Merge(M).box('madera', [0.5, 0.2, 0.24], [0, 0.1, 0]).group('cuna')), -7.1, -50.3, 0, 0.23).dyn('cuna');
    tinaja(-3.9, -58.9); tinaja(-4.9, -59.4); tinaja(-12.9, -59.4); clutter(w, -12.6, -48.8, { n: 3, kinds: ['caja', 'barril'], seed: 41 }); cascotes(-9, -55, 7);

    if (U2.furgon) { H.furgon = U2.furgon(); H.furgon.visible = false; const g = new THREE.Group(), [x, z] = F.C.at(0, 0); g.position.set(x, 0, z); g.add(H.furgon); W.root.add(g); }      // the chapter rolls it in the scene's own metres

    // ---------- lanterns that move, and the ones that come on at the end ----------
    for (let i = 0; i < 8; i++) H.carried.push(W.lamp([20 + i, -30, 20], { color: COLD, intensity: 0, range: 5.5 }));
    w = F.C; for (const [x, z] of [[-10.4, -55], [-10.6, -49.4], [-8.6, -58.2], [-5.4, -58.4], [-12.6, -52]]) H.cerco.push(w.lamp([x, 1.9, z], { color: COLD, intensity: 0, range: 9 }));

    // ---------- things to find ----------
    const some = (f, k, list) => { for (const [x, z] of list) f.pickup(k, x, z, 0); };
    some(F.B, 'orange', [[54.4, 6.9]]); some(F.A, 'orange', [[-8.4, 5.4], [3.1, 5.6], [-10.2, 6.6]]); some(F.L, 'orange', [[-34, -7], [-31.2, -12.6], [-44.9, -7.2]]); some(F.Q, 'orange', [[-22.4, -17.2], [-19, -20.4], [-14.2, -13.2], [-24, -28.6], [-28.7, -33], [-12, -39.6]]);
    some(F.B, 'duende', [[58.6, -7.8], [35.6, -4.6]]); some(W, 'duende', [[92.5, -81.6]]); some(F.Z, 'duende', [[-13, 26.2]]); some(F.L, 'duende', [[-44.6, -29.2]]); some(F.Q, 'duende', [[-13.4, -26], [-10.8, -29]]); some(F.N, 'duende', [[-28.8, -52.4]]); some(F.C, 'duende', [[-12.8, -57.6]]);
    F.Z.pickup('tile', -11.9, 20.2, 1.75, { codex: 'tile_ceramica', n: 6 }); F.Q.pickup('tile', -28.2, -11.6, 0, { codex: 'tile_barcas', n: 3 });

    // ---------- named places ----------
    w = F.B;
    pt('start', 57, 0.2, -90); pt('startM', 58, -0.9, -90); pt('startG', 58.2, 1.4, -90); pt('camStart', 52.4, 2.6, 0, 1.9); pt('puente', 45.6, 0, -90); pt('hueco', 33.2, 0, -90); pt('grumete', 34.7, -2.5, 20); pt('torno', 33.5, -2.9, 180); pt('huecoM', 35.6, 0.7, -90); pt('huecoG', 38, 0, -90); pt('medio', 22, 0, -90);
    pt('plaza', 2.6, 0.4, -90); pt('plazaG', -0.4, -2.6, -90); w = F.A; pt('altozano', -3, 0.6, -90); pt('camCastillo', -4.6, 1.9, 0, 1.8); W.point('lookCastillo', 13, -58, 12); w = F.Z; pt('zahraIn', -6, 15.4, 0); pt('zahra', -3.4, 18.9, -60); pt('banco', -4.4, 21.2, 0); pt('madZ', -7.6, 19.4, 90);
    w = W; pt('carroIn', -13.2, 0.3, -90); pt('carroFin', -36.4, 0, -90); pt('puerta2', -35.4, -2.4, 180); pt('guardia', -42.4, 1.6, 90); pt('camCalle', -12.8, -1.8, 0, 1.7);
    w = F.L; pt('lucio', -33.8, -6.3, -60); pt('lucioIn', -35.4, -5.6, 90); pt('madL', -36.6, -5.4, 90); pt('camLucio', -36.4, -7.2, 0, 1.6);
    pt('b1', -44.4, -10.6); pt('b2', -31.6, -10.6); pt('b3', -31.6, -14.8); pt('b4', -44, -14.8); pt('f1', -44, -19.1); pt('f2', -34, -19.1); pt('f3', -34, -23.6); pt('f4', -44, -23.6);
    pt('corralO', -31, -24, 90); w = F.Q; pt('corralIn', -16.2, -13.4, 180); pt('corralC', -22.8, -20.6, 20); pt('corralM', -23.4, -21.8, 40); pt('gigantaC', -24.8, -19.4, 60); pt('ursula', -20.6, -15.2, -160); pt('aleman', -23.4, -14.6, 160); pt('lanasC', -17.2, -24, -150); pt('camC', -17.4, -14.4, 0, 2.1);
    pt('horno', -17, -28.6, 180); pt('hornoIn', -17, -29.6, 180); pt('lanasH', -15.6, -30.2, -120); pt('m1', -26.4, -29.3); pt('m2', -21.4, -33.7); pt('m3', -21.4, -36.4); pt('n1', -26, -43); pt('n2', -26, -39); pt('n3', -21.2, -40.2); pt('n4', -16.6, -40.2); pt('o1', -12, -40.5); pt('o2', -12, -44.8); pt('o3', -16.2, -44.9);
    pt('salida', -26, -46.2, 180); pt('castilla', -26, -49.3, 180); w = F.N; pt('nino', -18.6, -52.5, -30); pt('ninoIn', -19.2, -50.7, 180); pt('ninoM', -20.8, -50.9, 160); w = F.C; pt('callejon', -13, -50.7, 90);
    pt('postigo', -4.4, -52, 90); pt('gigantaP', -6.2, -55.6, -90); pt('gigantaA', -8.6, -57.6, -90); pt('madP', -4.8, -53.3, 90); pt('madP2', -5, -53.4, -90); pt('espeP', -5.8, -51.1, -80); pt('ortizP', -7.5, -53.0, 80); pt('ortizL', -6.4, -52.8, 60); pt('benitezP', -9.4, -52.2, 90); pt('camP', -9.8, -50.2, 0, 1.75); pt('camV', -3.8, -57.8, 0, 1.5); pt('camG', -12.6, -56.6, 0, 1.5); pt('dentroC', -1, -52, 90);
    pt('fA', -10.4, -54.8, 100); pt('fB', -10.6, -49.8, 80); pt('fC', -8.8, -58.4, 40); pt('fD', -5.2, -58.4, 0); pt('fE', -12.4, -52.2, 90);
    w = F.B; pt('guardiaC', 3.35, 2.75, 90); pt('guardia2', 2.9, -2.1, 80); pt('mostrador', 5.0, 2.3, -90); pt('espeC', 5.0, 1.5, -60); pt('madC', 5.0, 0.2, -70); pt('cartel', 3.9, -4.1, -90, 1.2); pt('tras', 0.6, 0.2, -90); pt('gigaC', 1.2, -1.6, 90); w = F.A; pt('camGig', -6.6, 2.4, 0, 1.7);
    w = F.Z; pt('multaP', -8.6, 21.2, -90); pt('zahraM', -7.4, 20.4, -120); pt('camMulta', -5.6, 16.4, 0, 1.7); w = F.C; pt('cunaPt', -7.2, -50.3, 0, 0.5); pt('fF', -13, -50.6, 90); pt('camF', -10.6, -54.6, 0, 1.9);
    W.zone('rio', -96, -145, 98, -84); F.B.zone('puente', 5.4, -6, 48, 1.8); W.CAND = CAND;
  },
};
