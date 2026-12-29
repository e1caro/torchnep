// Los Baños: the flooded vaults under the Alcázar of Below. South to north and back round to the east:
//   zaguán (dry) -> sala primera (a U.cistern) -> rotonda (a pool under a star-pierced dome) -> aljibe (a forest of piers)
//   -> galería de los cántaros (dry) -> sala del candil (the Vieja's window above the water, her house up a stair)
//   -> covachas (dark cells, marks that only the candil shows) -> sala larga -> antesala -> sala última -> escalera de la Giganta.
// On the plan of Seville (assets/map/banos.json, moved 2.9 m north: map z = level z + 2.9) the way in is the real street, and the halls lie
// under the streets they are signed with:
//   Calle Baños at the corner of Calle Jesús de la Vera-Cruz, with the round end of Calle Juan Carrero Rodríguez (z 50..85, paved at y 2.52)
//   the door of the Baños de la Reina Mora, where the map has them (z 50), and the stair down to the zaguán
//   sala primera and rotonda = Calle Baños, from Calle Miguel Cid (z 26) up to Calle San Vicente (z -30)
//   galería de los cántaros = Calle García Ramos · covachas = the crossing of Baños and San Vicente · sala larga = Calle San Vicente
//   the Giganta's stair comes up at Calle Miguel Cid again (z 26). Aljibe, levante and the last hall are under the blocks between.
// Everything past that door is roofed, so named places, pickups and loose things are given their height and never look for the ground from above.
import * as THREE from 'three';
import { stall } from './lib.js';
import { loadMap, buildReal, closeStreet } from './real.js';
import { fine } from '../fino.js';
import { cajon, camastro } from '../cantos.js';

const RAD = Math.PI / 180, DEPTH = 1, WATER = -0.22;
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// ---------- masonry ----------
// height of a pointed (or, with rise = a, round) arch over half-span a at t = -1..1
const profile = (a, rise) => { const R = (rise * rise + a * a) / (2 * a), k = R - a; return t => Math.sqrt(Math.max(0, R * R - (Math.abs(t) * a + k) ** 2)); };
const partOf = (list, colliders = []) => { const g = new THREE.Group(); for (const [geo, mat] of list) g.add(new THREE.Mesh(geo, mat)); g.userData = { colliders, lights: [], anchors: {} }; return g; };

/** A wall from a to b. holes: [{ c: metres from a, w, y0 = 0, sp: height of the springing, rise, flat }]. Seen from both sides. */
function masonry(w, ax, az, bx, bz, h, { t = 0.6, mat = 'piedraHumeda', trim = 'piedra', holes = [], band = null, y = 0 } = {}) {
  const L = Math.hypot(bx - ax, bz - az), s = new THREE.Shape(), col = [], list = [], O = holes.map(o => ({ y0: 0, rise: o.flat ? 0 : o.w * 0.62, ...o })).sort((p, q) => p.c - q.c);
  const head = (o, g = 0) => { const a = o.w / 2 + g, f = o.flat ? null : profile(a, o.rise + g), n = o.flat ? 1 : 9, out = []; for (let i = -n; i <= n; i++) if (!o.flat || i) out.push([o.c + i / n * a, o.sp + (o.flat ? g : f(i / n))]); return out; };
  s.moveTo(0, 0);
  for (const o of O) if (o.y0 <= 0) { s.lineTo(o.c - o.w / 2, 0); for (const p of head(o)) s.lineTo(...p); s.lineTo(o.c + o.w / 2, 0); }
  s.lineTo(L, 0); s.lineTo(L, h); s.lineTo(0, h); s.closePath();
  for (const o of O) if (o.y0 > 0) { const p = new THREE.Path(); p.moveTo(o.c - o.w / 2, o.y0); for (const q of head(o)) p.lineTo(...q); p.lineTo(o.c + o.w / 2, o.y0); p.closePath(); s.holes.push(p); }
  const g = new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: false }); g.translate(-L / 2, 0, -t / 2); list.push([g, w.M[mat]]);
  for (const o of O) {   // dressed stone round each opening
    const r = new THREE.Shape(), inn = head(o), out = head(o, 0.24), y0 = o.y0; r.moveTo(o.c - o.w / 2 - 0.24, y0); for (const p of out) r.lineTo(...p); r.lineTo(o.c + o.w / 2 + 0.24, y0); r.lineTo(o.c + o.w / 2, y0); for (const p of inn.reverse()) r.lineTo(...p); r.lineTo(o.c - o.w / 2, y0); r.closePath();
    const e = new THREE.ExtrudeGeometry(r, { depth: t + 0.14, bevelEnabled: false }); e.translate(-L / 2, 0, -t / 2 - 0.07); list.push([e, w.M[trim]]);
  }
  // colliders: piers between the openings, what is above them and what is below
  let x = 0; const put = (x0, x1, y0, y1) => { if (x1 - x0 > 0.02 && y1 - y0 > 0.02) col.push({ type: 'box', size: [x1 - x0, y1 - y0, t], pos: [(x0 + x1) / 2 - L / 2, (y0 + y1) / 2, 0], rotY: 0 }); };
  for (const o of O) { put(x, o.c - o.w / 2, 0, h); put(o.c - o.w / 2, o.c + o.w / 2, o.sp + o.rise, h); put(o.c - o.w / 2, o.c + o.w / 2, 0, o.y0); x = o.c + o.w / 2; } put(x, L, 0, h);
  const rot = Math.atan2(-(bz - az), bx - ax) / RAD; w.add(partOf(list, col), (ax + bx) / 2, (az + bz) / 2, rot, y);
  if (band) { let p = 0; const ux = (bx - ax) / L, uz = (bz - az) / L, seg = (q0, q1) => { if (q1 - q0 < 0.1) return; const m = (q0 + q1) / 2; w.box(band.mat, [q1 - q0, band.h, t + 0.07], [ax + ux * m, y + band.h / 2, az + uz * m], rot, { collide: false }); w.box('piedra', [q1 - q0, 0.09, t + 0.16], [ax + ux * m, y + band.h + 0.045, az + uz * m], rot, { collide: false }); };
    for (const o of O) if (o.y0 < band.h) { seg(p, o.c - o.w / 2 - 0.24); p = o.c + o.w / 2 + 0.24; } seg(p, L); }
}

/** Groined vaults over a rectangle, nx by nz of them, springing at sp and rising `rise`. Piers stand at the inner crossings unless pier is null. */
function groin(w, x0, z0, x1, z1, { nx, nz, sp, rise, mat = 'piedraHumeda', rib = 'piedra', pier = 'pier', pierR = 0.22, foot = null, skip = null, noPier = null, y = 0 }) {
  const a = (x1 - x0) / nx / 2, c = (z1 - z0) / nz / 2, f = profile(a, rise), N = 8, ts = []; for (let i = -N; i <= N; i++) ts.push(Math.sin(i / N * Math.PI / 2));
  const P = [], Nn = [], U = [], arc = [0]; for (let i = 1; i < ts.length; i++) arc[i] = arc[i - 1] + Math.hypot((ts[i] - ts[i - 1]) * a, f(ts[i]) - f(ts[i - 1]));
  const push = q => { P.push(q.p.x, q.p.y, q.p.z); Nn.push(q.n.x, q.n.y, q.n.z); U.push(...q.u); };
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    const cx = x0 + (i * 2 + 1) * a, cz = z0 + (j * 2 + 1) * c; if (skip?.(i, j)) continue;
    // four webs, each ruled along its own direction from the diagonal to the edge
    for (const along of [0, 1]) for (const s of [-1, 1]) {
      const at = (t, v) => along ? V(cx + s * v * a, sp + f(t), cz + t * c) : V(cx + t * a, sp + f(t), cz + s * v * c);
      const nor = t => { const u0 = Math.max(-1, t - 0.02), u1 = Math.min(1, t + 0.02), d = (f(u1) - f(u0)) / ((u1 - u0) * (along ? c : a)); return (along ? V(0, -1, d) : V(d, -1, 0)).normalize(); };
      for (let k = 0; k < ts.length - 1; k++) {
        const t0 = ts[k], t1 = ts[k + 1], q = [[t0, Math.abs(t0), arc[k]], [t1, Math.abs(t1), arc[k + 1]], [t1, 1, arc[k + 1]], [t0, 1, arc[k]]].map(([t, v, u]) => ({ p: at(t, v), n: nor(t), u: [u, v * (along ? a : c)] }));
        for (const tri of [[0, 1, 2], [0, 2, 3]]) { const [A, B, C] = tri.map(m => q[m].p), g = B.clone().sub(A).cross(C.clone().sub(A)); if (g.lengthSq() < 1e-9) continue; const o = g.dot(q[tri[0]].n) < 0 ? [tri[0], tri[2], tri[1]] : tri; for (const m of o) push(q[m]); }
      }
    }
  }
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(Nn, 3)); G.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  const list = [[G, w.M[mat]]];
  const ribGeo = half => { const s = new THREE.Shape(), out = ts.map(t => [t * half, f(t) + 0.08]), inn = ts.map(t => [t * (half - 0.2), Math.max(0, f(t) - 0.24)]).reverse(); s.moveTo(...out[0]); for (const p of [...out.slice(1), ...inn]) s.lineTo(...p); s.closePath(); return new THREE.ExtrudeGeometry(s, { depth: 0.42, bevelEnabled: false }).translate(0, 0, -0.21); };
  const ra = ribGeo(a), rc = ribGeo(c).rotateY(Math.PI / 2);
  for (let i = 0; i < nx; i++) for (let j = 0; j <= nz; j++) list.push([ra.clone().translate(x0 + (i * 2 + 1) * a, sp, z0 + j * 2 * c), w.M[rib]]);
  for (let j = 0; j < nz; j++) for (let i = 0; i <= nx; i++) list.push([rc.clone().translate(x0 + i * 2 * a, sp, z0 + (j * 2 + 1) * c), w.M[rib]]);
  w.add(partOf(list), 0, 0, 0, y);
  w.blocker([x1 - x0, 0.4, z1 - z0], [(x0 + x1) / 2, y + sp + rise + 0.25, (z0 + z1) / 2], 0, { nav: false });   // the camera stays under the vault
  if (pier) for (let i = 1; i < nx; i++) for (let j = 1; j < nz; j++) { if (noPier?.(i, j)) continue; const px = x0 + i * 2 * a, pz = z0 + j * 2 * c, y0 = foot?.(px, pz) ?? 0; w.add(w.U.column({ h: sp + 0.05 - y0, r: pierR, kind: pier, mat: pier === 'pier' ? rib : 'marmol' }), px, pz, 0, y + y0); }
  // corbels where the ribs come down on the walls
  for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) if (i === 0 || j === 0 || i === nx || j === nz) { const px = x0 + i * 2 * a, pz = z0 + j * 2 * c; w.box(rib, [0.62, 0.3, 0.62], [px, y + sp - 0.12, pz], 0, { collide: false }); w.box(rib, [0.46, 0.24, 0.46], [px, y + sp - 0.38, pz], 0, { collide: false }); }
}

/** Paving over a rectangle with sunk pools in it. Each pool: { x0, z0, x1, z1, steps: 'nsew' }. */
function deck(w, mat, X0, Z0, X1, Z1, pools = []) {
  const zs = [...new Set([Z0, Z1, ...pools.flatMap(p => [p.z0, p.z1])])].sort((a, b) => a - b);
  for (let i = 0; i < zs.length - 1; i++) { const a = zs[i], b = zs[i + 1], m = (a + b) / 2; let x = X0; const cut = pools.filter(p => p.z0 < m && p.z1 > m).sort((p, q) => p.x0 - q.x0);
    const slab = (p, q) => { if (q - p > 0.01) w.box(mat, [q - p, DEPTH + 0.4, b - a], [(p + q) / 2, -(DEPTH + 0.4) / 2, m]); };
    for (const p of cut) { slab(x, p.x0); x = p.x1; } slab(x, X1); }
  for (const p of pools) { const W = p.x1 - p.x0, D = p.z1 - p.z0, cx = (p.x0 + p.x1) / 2, cz = (p.z0 + p.z1) / 2;
    w.box('piedraHumeda', [W, 0.4, D], [cx, -DEPTH - 0.2, cz]);
    for (const [sx, sz, px, pz] of [[W + 0.6, 0.34, cx, p.z0 - 0.13], [W + 0.6, 0.34, cx, p.z1 + 0.13], [0.34, D + 0.6, p.x0 - 0.13, cz], [0.34, D + 0.6, p.x1 + 0.13, cz]]) w.box('piedra', [sx, 0.2, sz], [px, -0.06, pz], 0, { collide: false });
    poolSteps(w, p); w.water(p.x0, p.z0, p.x1, p.z1, WATER, { reflect: true }); }
}
function poolSteps(w, p) {
  const W = p.x1 - p.x0, D = p.z1 - p.z0, cx = (p.x0 + p.x1) / 2, cz = (p.z0 + p.z1) / 2;
  for (const s of p.steps ?? '') for (let k = 1; k <= 3; k++) { const h = DEPTH - 0.25 * k, o = (k - 0.5) * 0.42, cy = -DEPTH + h / 2;
    if (s === 'n') w.box('piedra', [W, h, 0.42], [cx, cy, p.z0 + o]); if (s === 's') w.box('piedra', [W, h, 0.42], [cx, cy, p.z1 - o]);
    if (s === 'w') w.box('piedra', [0.42, h, D], [p.x0 + o, cy, cz]); if (s === 'e') w.box('piedra', [0.42, h, D], [p.x1 - o, cy, cz]); }
}

/** A U.cistern with steps down into the water at both ends. Returns its handle and its pool. */
function hall(w, x, z, rot, { bays, width = 10, h = 6.8 }) {
  const c = w.add(w.U.cistern({ bays, w: width, bayLen: 5, h, ends: 'both' }), x, z, rot), Zp = bays * 2.5 - 2.4, Xp = width / 2 - 1.95, side = Math.abs(rot) === 90;
  const p = side ? { x0: x - Zp, x1: x + Zp, z0: z - Xp, z1: z + Xp, steps: 'we' } : { x0: x - Xp, x1: x + Xp, z0: z - Zp, z1: z + Zp, steps: 'ns' }; poolSteps(w, p); return Object.assign(c, { pool: p });
}

/** A sluice (its moving panel is a solid the door code moves; the still copy in the part would block the way for good). */
function sluiceGate(w, id, part, x, z, rot, opts = {}) { part.userData.colliders = part.userData.colliders.filter(c => c.name !== 'panel'); return w.door(id, part, x, z, rot, { speed: 2.2, sfx: 'stone_move', ...opts }); }

/** A flight of K.stairs, with a slope laid along its steps for the nav mesh alone (Recast takes steps this steep for ledges). */
function flight(w, x, z, rotDeg, o, y = 0) {
  w.add(w.K.stairs({ mat: 'piedra', sides: false, ...o }), x, z, rotDeg, y); const H = o.steps * o.rise, len = o.steps * o.run, a = Math.atan2(H - 0.08, len);
  w.navBoxes.push({ size: [o.w, 0.3, Math.hypot(H, len) + 0.1], pos: [x, y + 0.08 + (H - 0.08) / 2 - 0.15 / Math.cos(a) + 0.03, z], quat: new THREE.Quaternion().setFromEuler(new THREE.Euler(a, rotDeg * RAD, 0, 'YXZ')) });
}

/** Fallen stones: a heap nobody climbs. */
function rubble(w, x, z, rx, rz, seed = 1, h = 1.5) {
  let s = seed * 7919; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 16; i++) { const a = r() * 6.283, d = Math.sqrt(r()), k = 0.35 + r() * 0.55, y = (1 - d) * h * r(); w.box(r() < 0.6 ? 'piedraHumeda' : 'piedra', [k * 1.3, k, k * 0.9], [x + Math.cos(a) * d * (rx - k / 2), y + k * 0.35, z + Math.sin(a) * d * (rz - k / 2)], r() * 90, { tilt: [r() * 0.7 - 0.35, r() * 0.7 - 0.35], collide: false, rota: seed + i * 0.37 }); }
  for (let i = 0; i < 22; i++) { const a = r() * 6.283, d = 0.75 + r() * 0.5, k = 0.05 + r() * 0.13; w.box(r() < 0.5 ? 'piedraHumeda' : 'piedra', [k * 1.4, k, k], [x + Math.cos(a) * d * rx, k * 0.4, z + Math.sin(a) * d * rz], r() * 90, { tilt: [r() - 0.5, r() - 0.5], collide: false, rota: seed + i * 0.61 }); }   // and the splinters round it
  w.blocker([rx * 2, 2.4, rz * 2], [x, 1.2, z]);
}

// ---------- what only the candil shows ----------
function markTexture(kind) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.strokeStyle = x.fillStyle = '#fff'; x.lineCap = x.lineJoin = 'round'; x.lineWidth = 11; x.shadowColor = '#fff'; x.shadowBlur = 12;
  if (kind === 'flecha') { x.beginPath(); x.moveTo(40, 176); x.lineTo(206, 176); x.moveTo(164, 134); x.lineTo(210, 176); x.lineTo(164, 218); x.stroke(); x.lineWidth = 8; x.beginPath(); for (let i = 0; i < 3; i++) { x.moveTo(72 + i * 38, 112); x.bezierCurveTo(56 + i * 38, 30, 128 + i * 38, 30, 110 + i * 38, 112); } x.stroke(); }          // a skein and an arrow
  else if (kind === 'madeja') { x.lineWidth = 9; for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { x.beginPath(); x.ellipse(128, 128 + s * 46, 40 + i * 13, 26 + i * 11, 0, 0, 6.3); x.stroke(); } x.beginPath(); x.moveTo(78, 128); x.lineTo(178, 128); x.stroke(); }
  else if (kind === 'puerta') { x.lineWidth = 6; x.beginPath(); x.moveTo(62, 250); x.lineTo(62, 110); x.quadraticCurveTo(66, 40, 128, 12); x.quadraticCurveTo(190, 40, 194, 110); x.lineTo(194, 250); x.stroke(); x.beginPath(); x.arc(166, 150, 7, 0, 6.3); x.fill(); x.fillRect(163, 152, 6, 20); }
  else if (kind === 'rey') { x.lineWidth = 7; x.beginPath(); x.moveTo(84, 92); x.lineTo(84, 48); x.lineTo(106, 72); x.lineTo(128, 40); x.lineTo(150, 72); x.lineTo(172, 48); x.lineTo(172, 92); x.closePath(); x.stroke(); x.beginPath(); x.moveTo(88, 100); x.bezierCurveTo(80, 170, 96, 214, 128, 226); x.bezierCurveTo(160, 214, 176, 170, 168, 100); x.moveTo(104, 132); x.lineTo(118, 132); x.moveTo(140, 132); x.lineTo(154, 132); x.moveTo(128, 138); x.lineTo(122, 168); x.lineTo(132, 168); x.moveTo(112, 192); x.lineTo(146, 192); x.stroke(); }
  else { x.lineWidth = 8; x.beginPath(); x.moveTo(60, 60); x.lineTo(196, 196); x.moveTo(196, 60); x.lineTo(60, 196); x.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const TEX = {};
/** A mark on a wall at (x, y, z), facing rotDeg; flip points the arrow the other way. It is not there until the candil burns near it. */
function secret(w, id, kind, x, y, z, rotDeg, { sx = 0.9, sy = sx, flip = false, r = 7 } = {}) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(sx, sy), new THREE.MeshBasicMaterial({ map: TEX[kind] ??= markTexture(kind), color: 0x59f0d4, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false }));
  m.position.set(x, y, z); m.rotation.y = rotDeg * RAD; if (flip) m.scale.x = -1; m.visible = false; m.renderOrder = 3; w.root.add(m); (w.secrets ??= []).push({ id, mesh: m, pos: V(x, y, z), r, k: 0 });
}

/** A shallow dome on a square of half-side a, springing at y, with star-shaped lights cut in it as in the old baths. */
function dome(w, x, y, z, a) {
  const R2 = 2 * a * a, n = 14, g = new THREE.PlaneGeometry(2 * a, 2 * a, n, n).rotateX(Math.PI / 2), p = g.attributes.position, nor = g.attributes.normal, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) { const px = p.getX(i), pz = p.getZ(i), h = Math.sqrt(Math.max(0, R2 - px * px - pz * pz)); p.setY(i, h); const v = V(-px, -h, -pz).normalize(); nor.setXYZ(i, v.x, v.y, v.z); uv.setXY(i, px, pz); }
  const star = new THREE.Shape(); for (let i = 0; i < 16; i++) { const r = i % 2 ? 0.105 : 0.19, t = i / 16 * Math.PI * 2; i ? star.lineTo(Math.cos(t) * r, Math.sin(t) * r) : star.moveTo(r, 0); }
  const sg = new THREE.ShapeGeometry(star), list = [[g, w.M.yeso]], light = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 1.9, 2.6), side: THREE.DoubleSide, fog: false }); light.name = 'lucernas';
  const put = (r, t) => { const px = Math.cos(t) * r, pz = Math.sin(t) * r, h = Math.sqrt(R2 - px * px - pz * pz), s = sg.clone(), m = new THREE.Object3D(); m.position.set(px * 0.985, h * 0.985, pz * 0.985); m.lookAt(0, 0, 0); m.updateMatrix(); s.applyMatrix4(m.matrix); list.push([s, light]); };
  put(0.001, 0); for (let i = 0; i < 6; i++) put(1.15, i / 6 * 6.283); for (let i = 0; i < 10; i++) put(2.2, i / 10 * 6.283 + 0.3);
  w.add(partOf(list), x, z, 0, y); w.blocker([2 * a, 0.4, 2 * a], [x, y + 4.4, z], 0, { nav: false });
}

// ---------- the street above the door, from the plan ----------
const MZ = -2.9, UP = 2.52;       // level z = map z + MZ; the street is paved at y UP
/** The world builder raised by dy (and moved by dz): what buildReal lays at y 0 comes out up there. */
function raised(w, dz, dy) {
  const f = Object.create(w), at = p => [p[0], p[1] + dy, p[2] + dz]; f.alto = dy; f.at = (x, z) => [x, z + dz];
  f.add = (p, x = 0, z = 0, r = 0, y = 0) => w.add(p, x, z + dz, r, y + dy); f.box = (m, s, p, r = 0, o) => w.box(m, s, at(p), r, o); f.blocker = (s, p, r = 0, o) => w.blocker(s, at(p), r, o);
  f.sign = (t, x, y, z, r = 0, o) => w.sign(t, x, y + dy, z + dz, r, o); f.dyn = (p, x, z, r = 0, y = 0, o) => w.dyn(p, x, z + dz, r, y + dy, o); f.pickup = (k, x, z, y = 0, o) => w.pickup(k, x, z + dz, y + dy, o); f.lamp = (p, o) => w.lamp(at(p), o); f.point = (n, x, z, yaw = 0) => w.point(n, x, z + dz, dy, yaw);
  return f;
}
/** A polygon cut to the rectangle x0..x1, z0..z1. */
function clip(ring, x0, z0, x1, z1) {
  for (const [k, v, s] of [[0, x0, 1], [0, x1, -1], [1, z0, 1], [1, z1, -1]]) { const out = []; ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length], a = (p[k] - v) * s, b = (q[k] - v) * s; if (a >= 0) out.push(p); if (a * b < 0) { const t = a / (a - b); out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); } }); ring = out; }
  return ring;
}
function street(w, map) {
  const { K, P } = w, S = raised(w, MZ, UP), X0 = -13.4, Z0 = 53, X1 = 23, Z1 = 88.2, cells = [];
  for (const [a, b, c, d] of map.cells) { const q = [Math.max(a, X0 - 1), Math.max(b, Z0), Math.min(c, X1 + 1), Math.min(d, Z1)]; if (q[2] > q[0] && q[3] > q[1]) cells.push(q); }
  const fronts = map.fronts.filter(([k, x, z]) => x > -13.4 && x < X1 && z > Z0 && !(k === 'house' && x < -2 && z > 56 && z < 57)).map(f => f[1] < 23 && f[1] > 21.5 && f[0] === 'house' ? [...f] : f);
  buildReal(S, { ...map, at: [0, 0], floor: [clip(map.floor[0], X0, Z0, X1, Z1)], cells, fronts, buildings: [], streets: [], signs: [] }, { lit: 0.35, hero: [[0, 60, 12]], signs: false, gutter: null, trees: false });
  closeStreet(S, X0, 79.8, 11, 90, 5, 0.3); closeStreet(S, X1, 82.9, 3.6, -90, 7, 0.3);
  // the little round end of Juan Carrero Rodríguez is cut where the baths begin
  S.box('cal', [6.4, 4, 0.4], [20, 2, Z0 + 0.1]); S.box('almagra', [6.4, 1, 0.46], [20, 0.5, Z0 + 0.1], 0, { collide: false }); S.blocker([6.4, 9, 0.4], [20, 4.5, Z0 + 0.1]);
  // the front of the baths, across the street
  masonry(w, -2.6, 50.5, 6.9, 50.5, 11, { t: 0.4, mat: 'cal', trim: 'albero', holes: [{ c: 2.6, w: 1.5, y0: UP, sp: 4.95, flat: true }] });
  for (const [x, l] of [[-1.72, 1.5], [3.9, 5.7]]) { S.box('azulejoB', [l, 1.2, 0.06], [x, 0.6, 53.63], 0, { collide: false }); S.box('albero', [l, 0.12, 0.12], [x, 1.26, 53.64], 0, { collide: false }); }
  S.box('albero', [9.7, 0.3, 0.7], [2.15, 4.6, 53.5], 0, { collide: false }); S.box('albero', [9.7, 0.35, 0.8], [2.15, 8.4, 53.5], 0, { collide: false }); S.add(K.window({ lit: true, seed: 5 }), 4.2, 53.62, 0, 1.6); for (const x of [0, 4.2]) S.add(K.window({ lit: x > 0, seed: 7 + x }), x, 53.62, 0, 5.3);
  S.sign('Baños de la Reina Mora', 0, 3.3, 53.66, 0, { w: 1.5, h: 0.5 }); S.sign('Calle Baños', -1.98, 2.75, 60.6, 90); S.sign('Calle Jesús de la Vera-Cruz', -4.4, 2.75, 77.8, 0, { w: 1.1, h: 0.4 }); S.sign('Calle Teodosio', 4.6, 2.75, 84.6, 180); S.sign('Calle Juan Carrero Rodríguez', 3.7, 2.75, 56.74, 180, { w: 1.1, h: 0.4 });
  S.add(P.farol({ kind: 'wall' }), -1.55, 53.62, 0, 2.7); S.add(P.farol({ kind: 'post' }), -3.6, 83.2, 0); S.add(P.farol({ kind: 'post' }), 18.6, 60, 0); S.add(P.naranjo({ seed: 44, h: 4.4 }), 19.6, 56.6, 30);
  S.add(P.maceta({ kind: 'floor', seed: 3 }), 1.4, 54.1); S.add(P.maceta({ kind: 'floor', seed: 6 }), 5.9, 54.2); S.pickup('duende', 20.6, 58.6); S.pickup('orange', 18.4, 57.2);
  // the vault of roots over it, and dark stone all round
  w.add(w.U.rootsCeiling({ w: 52, d: 50, y: 18, seed: 23, grates: 2 }), 5, 68, 0); w.shaft([5, 17.4, 68], { r: 0.9 });
  for (const [sx, sy, sz, x, y, z] of [[1.4, 22, 46, -21, 11, 68], [1.4, 22, 46, 30, 11, 68], [52, 22, 1.4, 5, 11, 91], [19, 22, 1, -11.5, 11, 45.2], [28, 22, 1, 16, 11, 45.2], [4.2, 15, 1, 0, 14, 45.2]]) w.box('piedraHumeda', [sx, sy, sz], [x, y, z], 0, { nav: false });
  S.point('start', 0.1, 79.4, 180); S.point('boca', 0, 55.4, 180);
}

export default {
  id: 'banos', name: 'Los Baños', music: 'banos', room: 1,
  async build(w) {
    const map = await loadMap('banos');
    const { K, U, P, M } = w, U2 = w.eng.U2;
    w.mood('cistern', { hemi: 1.5, hemiSky: 0x3f6480, fogDensity: 0.015, envI: 0.65 }); w.surface = 'step_stone';
    const fa = (x, z, rot, y = 2.7) => w.add(P.farol({ kind: 'wall' }), x, z, rot, y), hang = (x, y, z) => w.add(P.farol({ kind: 'hanging' }), x, z, 0, y);
    const cold = (x, y, z, o = {}) => { w.shaft([x, y, z], { r: o.r ?? 1.1 }); w.lamp([x, y - 1.2, z], { color: 0x9db8ff, intensity: o.i ?? 1.5, range: o.range ?? 11 }); };
    const duende = (x, z, y = 0) => w.pickup('duende', x, z, y), orange = (x, z) => w.pickup('orange', x, z, 0), pt = (n, x, z, yaw = 0, y = 0) => w.point(n, x, z, y, yaw);
    const jar = (x, z, seed, kind = 'cantaro') => w.dyn(P.cantaro({ kind, seed }), x, z, x * 53 + z * 31, 0, { kind: 'jar' });

    street(w, map);

    // ===== Zaguán: dry, brick and lime, the last of the street. x -7..7, z 29.9..43
    deck(w, 'losa', -7.6, 29.2, 7.6, 43.6);
    const dado = { mat: 'ladrillo', band: { mat: 'azulejoA', h: 1.1 } }, q = { mat: 'ladrillo' };
    masonry(w, -7.6, 29.6, 7.6, 29.6, 5.2, { ...dado, holes: [{ c: 7.6, w: 2.4, sp: 1.9 }] }); masonry(w, -7.6, 43.3, 7.6, 43.3, 5.2, { ...dado, holes: [{ c: 7.6, w: 2.4, sp: 2.2 }] }); w.ground('losa', -1.4, 43.4, 1.4, 45, -0.004);      // and on to the first step
    masonry(w, -7.3, 29.3, -7.3, 43.6, 5.2, dado); masonry(w, 7.3, 29.3, 7.3, 43.6, 5.2, dado);
    groin(w, -7, 29.9, 7, 43, { nx: 3, nz: 3, sp: 2.7, rise: 2.0, mat: 'ladrillo', pier: 'nasrid', pierR: 0.17 });
    // the stair they came down, and its door
    flight(w, 0, 46, 180, { w: 2.4, steps: 14, rise: 0.18, run: 0.32 }); w.ground('losa', -1.5, 48.2, 1.5, 50.4, 2.52);
    masonry(w, -1.5, 43.5, -1.5, 50, 6, q); masonry(w, 1.5, 50, 1.5, 43.5, 6, q); w.box('ladrillo', [3.6, 0.4, 7], [0, 5.9, 46.8]); masonry(w, -1.8, 50, 1.8, 50, 6, { ...q, holes: [{ c: 1.8, w: 1.4, y0: UP, sp: UP + 2.4, flat: true }] });
    w.door('calle', K.door({ w: 1.4, h: 2.4, kind: 'studded', frame: 'piedra' }), 0, 49.65, 180, { y: 2.52, locked: true, script: true }); w.lamp([0, 4.9, 48.4], { intensity: 0.7, range: 6 });
    hang(0, 4.6, 36.5); fa(-7, 33, 90); fa(7, 40.5, -90);
    const shop = stall(w, 'perdidos', 4.9, 34.6, -90), kp = shop.anchor('keeper') ?? V(6, 0, 34.6); pt('paqui', kp.x, kp.z, -90);
    w.add(P.maceta({ kind: 'floor', seed: 3 }), -6.2, 42.2); w.add(P.maceta({ kind: 'floor', seed: 8 }), 6.2, 42.2); w.sign('Baños de Doña María', -2.6, 2.1, 29.98, 0);
    // the streets these halls lie under
    w.sign('Calle Baños', 2.7, 2.5, 2.04, 180); w.sign('Calle García Ramos', -42.97, 2.0, -31, 90, { w: 0.9, h: 0.34 }); w.sign('Calle San Vicente', 18.38, 2.0, -27, -90, { w: 0.9, h: 0.34 }); w.sign('Calle San Vicente', 51.24, 2.5, -27.2, 90, { w: 0.9, h: 0.34 }); w.sign('Calle Miguel Cid', 53.4, 7.2, 25.96, 180, { w: 0.9, h: 0.34 });
    w.dyn(P.caja({ seed: 4 }), -5.9, 31.2, 12, 0); w.dyn(P.barril(), -6.2, 32.3, 0, 0); w.dyn(P.cesta({ seed: 2 }), -5.2, 31.0, 0, 0); duende(-6.2, 37.5);

    // ===== Sala primera: x ±5, z 3.5..28.5. The west walk has fallen in: quiet is the way by the east, short is straight through the water
    const h1 = hall(w, 0, 16, 0, { bays: 5 });
    rubble(w, -4.1, 13.6, 0.95, 1.3, 3); fa(5, 26.2, -90); fa(-5, 6.2, 90);
    jar(4.55, 19.6, 4); jar(4.5, 10.8, 5); jar(3.55, 10.5, 6, 'botijo'); duende(-4.1, 17.2); duende(0, 16, -1); orange(4.2, 25.4);

    // ===== La rotonda: x ±9, z -15.9..2.1, a pool under a dome pierced with stars
    const Rz = -6.9, rp = { x0: -4.4, x1: 4.4, z0: Rz - 4.4, z1: Rz + 4.4, steps: 'nsew' }, rot = { mat: 'albero', band: { mat: 'azulejoB', h: 1.5 } }, Rh = 7.6;
    deck(w, 'losa', -9.6, -16.5, 9.6, 2.75, [rp]);
    masonry(w, -9.6, 2.4, 9.6, 2.4, Rh, { ...rot, holes: [{ c: 9.6, w: 2.4, sp: 1.9 }] }); masonry(w, -9.6, -16.2, 9.6, -16.2, Rh, rot);
    masonry(w, -9.3, 2.7, -9.3, -16.5, Rh, { ...rot, holes: [{ c: 9.6, w: 2.4, sp: 2.2 }] }); masonry(w, 9.3, 2.7, 9.3, -16.5, Rh, { ...rot, holes: [{ c: 9.6, w: 2.4, sp: 1.9 }] });
    groin(w, -9, -15.9, 9, 2.1, { nx: 3, nz: 3, sp: 4.2, rise: 3, mat: 'yeso', rib: 'albero', pier: 'nasrid', pierR: 0.24, skip: (i, j) => i === 1 && j === 1, foot: () => -DEPTH });
    dome(w, 0, 4.2, Rz, 3); for (const [x, z] of [[0, Rz], [1.7, Rz - 1.4], [-1.8, Rz + 1.2]]) w.shaft([x, 7.9, z], { r: 0.55 }); w.lamp([0, 6.4, Rz], { color: 0x9db8ff, intensity: 2.2, range: 12 });
    w.add(U.fountain({ kind: 'wall' }), 0, -15.45, 0); w.lamp([0, 3.4, -14.6], { intensity: 0.8, range: 6 }); fa(9, -1.6, -90); fa(9, -12.4, -90); w.add(P.vela({ n: 6, seed: 2 }), -8.4, -14.8, 40);
    w.add(P.maceta({ kind: 'floor', seed: 12 }), -8.2, 1.3); w.add(P.maceta({ kind: 'floor', seed: 28 }), 8.2, 1.3); duende(7.8, -14.8); duende(0, Rz, -1); orange(-7.6, -0.6);
    sluiceGate(w, 'aljibe', P.compuerta({ w: 2.5, h: 2.9 }), -8.55, Rz, 90, { locked: true, pins: 3, kind: 'bronce', title: 'El candao de la compuerta', lift: 2.75, label: 'Forzar el candao' });

    // ===== Galería de levante (optional): dry, brick, a locked store at its end. x 9.6..30, z -12..-1.8
    deck(w, 'barro', 9.0, -12.6, 36, -1.2);
    masonry(w, 9.3, -12.3, 36, -12.3, 5.4, q); masonry(w, 36, -1.5, 9.3, -1.5, 5.4, q); masonry(w, 30.3, -12.6, 30.3, -1.2, 5.4, { ...q, holes: [{ c: 5.7, w: 1.3, sp: 2.5, flat: true }] }); masonry(w, 35.7, -12.6, 35.7, -1.2, 5.4, q);
    groin(w, 9.6, -12, 30, -1.8, { nx: 4, nz: 2, sp: 2.9, rise: 2.0, mat: 'ladrillo', pier: 'nasrid', pierR: 0.17 }); groin(w, 30.6, -12, 35.4, -1.8, { nx: 1, nz: 2, sp: 2.9, rise: 2.0, mat: 'ladrillo', pier: null });
    w.door('almacen', K.door({ w: 1.3, h: 2.5, kind: 'studded', frame: 'piedra', t: 0.6 }), 30.3, -6.9, -90, { locked: true, pins: 4, kind: 'plata', title: 'El almacén de los bañeros', duende: 5 });
    hang(14.7, 4.7, -4.3); fa(24, -12, 0); cold(27.4, 4.8, -4.4, { i: 1.1 }); w.lamp([33, 2.7, -6.9], { intensity: 0.9, range: 7 });
    w.add(P.mesa({}), 12, -10.4); w.add(P.silla({ seed: 4 }), 12.8, -10.2, 200); w.add(P.silla({ seed: 6 }), 11.4, -9.6, 20); w.add(P.piedraAfilar({}), 13.8, -11.1, 30); w.add(P.vela({ n: 3 }), 12, -10.4, 0, 0.746);
    for (const [x, z, s] of [[18, -2.7, 1], [19, -2.5, 2], [18.5, -3.4, 3], [28.8, -11, 4]]) w.dyn(P.barril(), x, z, s * 70, 0);
    w.pickup('tile', 29.0, -2.9, 0, { codex: 'tile_crucero', n: 5 }); duende(20.2, -10.8); duende(34.9, -5.2); duende(34.2, -3); w.pickup('duende', 31.3, -4.4, 0, { n: 3 }); orange(16, -11); orange(17, -10.6);
    for (const [k, x, z] of [['tinaja', 32, -11.2], ['tinaja', 33.2, -11.3], ['tinaja', 34.5, -11.1], ['lebrillo', 31.6, -2.6]]) w.add(P.cantaro({ kind: k, seed: x | 0 }), x, z, x * 33);

    // in the pool by its east steps, doña María de Padilla: her candles, her clothes folded on the rim
    w.add(P.vela({ n: 4, seed: 5 }), 4.85, -8.5, 20); w.add(P.vela({ n: 2, seed: 8 }), 4.95, -5.2, 70); w.lamp([4.3, 1.5, -7.9], { intensity: 0.55, range: 5 }); w.box('tela', [0.42, 0.09, 0.34], [5.1, 0.05, -9.2], 12, { collide: false }); w.box('cal', [0.36, 0.06, 0.3], [5.1, 0.125, -9.2], 4, { collide: false });
    pt('padilla', 4.9, -6.9, -90); pt('padAgua', 2.75, -6.9, 62, -1.34); pt('padEspe', 5.35, -6.1, -105); pt('padCam', 6.6, -10.2, 0, 1.5); pt('padMira', 3.4, -6.7, 0, 0.25);
    // in the locked store, Itimad treading the mud that was made for her: kerb, mud, and the spices that went into it
    { const mud = M.tierra.clone(); mud.color.set(0x7a4e30); mud.roughness = 0.28; mud.name = 'barro_itimad'; const X = 33.15, Z = -9.35, a = 1.55, b = 1.05; w.box(mud, [2 * a, 0.26, 2 * b], [X, 0.13, Z], 0, { collide: false }); for (const s of [-1, 1]) { w.box('ladrillo', [2 * a + 0.36, 0.34, 0.18], [X, 0.17, Z + s * (b + 0.09)]); w.box('ladrillo', [0.18, 0.34, 2 * b], [X + s * (a + 0.09), 0.17, Z]); w.box('piedra', [2 * a + 0.4, 0.05, 0.24], [X, 0.36, Z + s * (b + 0.09)], 0, { collide: false }); }
      for (const [x, z, r] of [[0.62, 0.36, 0.2], [-0.55, 0.5, 0.17], [-0.9, -0.42, 0.22], [0.75, -0.5, 0.18]]) { const o = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 8), mud); o.scale.y = 0.34; const q = new THREE.Group(); q.add(o); w.add(q, X + x, Z + z, 0, 0.26); }
      [['almagra', 31.15, -10.7, 0.22], ['tierra', 31.1, -9.9, 0.2], ['albero', 31.2, -11.35, 0.2]].forEach(([m, x, z, r], i) => { w.add(P.cesta({ seed: 5 + i }), x, z, i * 50); const q = new THREE.Group(), o = new THREE.Mesh(new THREE.ConeGeometry(r * 0.8, r * 1.1, 14), M[m]); q.add(o); w.add(q, x, z, 0, 0.36); });
      w.add(P.vela({ n: 5, seed: 6 }), 35.1, -7.7, 60); w.add(P.vela({ n: 3, seed: 4 }), 31.35, -8.3, 10); w.lamp([32.2, 1.9, -7.6], { intensity: 0.7, range: 6 });
      pt('itimad', 32.7, -7.85, 180); pt('itiBarro', 33.25, -9.25, -25, -0.18); pt('itiEspe', 32.35, -7.2, 155); pt('itiCam', 34.7, -5.6, 0, 1.55); pt('itiMira', 32.95, -8.9, 0, 0.85); }

    // ===== El aljibe: a forest of piers over two pools. x -42.6..-9.6, z -17.9..4.1. The dry way is round the edge and over the causeway
    const a1 = { x0: -24.4, x1: -13, z0: -15.7, z1: 1.9, steps: 'we' }, a2 = { x0: -39, x1: -27.8, z0: -15.7, z1: 1.9, steps: 'we' }, inPool = (p, x, z) => x > p.x0 && x < p.x1 && z > p.z0 && z < p.z1;
    deck(w, 'piedraHumeda', -43.2, -18.6, -9.0, 4.7, [a1, a2]);
    masonry(w, -43.2, 4.4, -9.0, 4.4, 6); masonry(w, -43.2, -18.2, -9.0, -18.2, 6, { holes: [{ c: 3.35, w: 2.2, sp: 2.1 }] }); masonry(w, -42.9, 4.7, -42.9, -18.5, 6); masonry(w, -9.33, -16, -9.33, -18.5, 6); masonry(w, -9.33, 4.7, -9.33, 2, 6);
    groin(w, -42.6, -17.9, -9.6, 4.1, { nx: 6, nz: 5, sp: 3.6, rise: 2.0, mat: 'ladrillo', pierR: 0.24, foot: (x, z) => inPool(a1, x, z) || inPool(a2, x, z) ? -DEPTH : 0 });
    cold(-18, 5.5, -11.4, { i: 1.2, range: 9 }); cold(-33, 5.5, -2.5, { i: 1.2, range: 9 }); cold(-23.2, 5.5, 2.2, { i: 0.9, range: 7, r: 0.8 }); for (const [x, z] of [[-26.1, -14], [-40.4, -12], [-12.6, -11.5], [-40.4, 1]]) w.lamp([x, 3.3, z], { color: 0x9db8ff, intensity: 0.45, range: 10 }); w.add(P.vela({ n: 4, seed: 5 }), -41.6, -13, 90); w.add(P.vela({ n: 3, seed: 9 }), -10.4, 2.9, 20);
    for (const [x, z] of [[-19.4, -17.2], [-19.0, -16.4], [-32.6, 3.3], [-32.2, 2.6], [-41.9, -6]]) jar(x, z, 60 + x | 0);
    for (const [x, z, r] of [[-26.9, -12.2, 0], [-25.3, -1.9, 20], [-11.2, -14.6, 0], [-41.4, 2.8, 0]]) for (const y of [0, 1]) if (fine()) w.add(cajon(w.M, 1.1, 0.93, 1.0, 1 + y * 2), x, z, r + y * 9, y * 0.96); else w.box('madera', [1.1, 0.95, 1.0], [x, 0.48 + y * 0.96, z], r + y * 9);   // stacked chests to hide behind
    orange(-12, 3.2); orange(-11.4, -16.8); orange(-25, -16.6); orange(-41.6, 0.6); duende(-33, -7, -1); duende(-14.2, 3.2);

    // ===== Galería de los cántaros: dry and narrow, jars everywhere. x -43..-36.7, z -42.5..-18.5
    deck(w, 'barro', -43.6, -43.1, -36.0, -17.95); masonry(w, -43.3, -17.9, -43.3, -43.1, 5, q); masonry(w, -43.6, -42.8, -36.1, -42.8, 5, q);
    masonry(w, -36.4, -50.6, -36.4, -17.9, 10.5, { holes: [{ c: 12.6, w: 2.4, sp: 2.1 }] });
    groin(w, -43, -42.5, -36.7, -18.5, { nx: 2, nz: 6, sp: 2.7, rise: 1.5, mat: 'ladrillo', pierR: 0.17, noPier: (i, j) => j === 1 });
    fa(-43, -24.5, 90, 2.3); fa(-43, -38, 90, 2.3); let jr = 5; const JR = () => (jr = (jr * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 15; i++) { const s = i % 2 ? -1 : 1; jar(-39.85 + s * (0.75 + JR() * 1.9), -23 - i * 1.05, 60 + i, JR() < 0.7 ? 'cantaro' : 'botijo'); }
    for (const [i, z] of [-22, -26, -30, -34, -41.6].entries()) w.add(P.cantaro({ kind: 'tinaja', seed: i + 3 }), i % 2 ? -42.4 : -37.3, z, z * 20); orange(-42, -20); orange(-37.6, -20.4); orange(-37.5, -19.6); duende(-42.2, -41.6);

    // ===== Sala del candil: x -36.1..-13.1, z -50..-26, tall. The Vieja's house front closes its east side
    const hp = { x0: -32, x1: -15.5, z0: -46.8, z1: -29.2, steps: 'we' }, F = 3.42;
    deck(w, 'piedraHumeda', -36.7, -50.6, -12.5, -25.4, [hp]); masonry(w, -36.7, -50.3, -3.6, -50.3, 10.5); masonry(w, -36.7, -25.7, -12.2, -25.7, 10.5);
    groin(w, -36.1, -50, -13.1, -26, { nx: 4, nz: 3, sp: 6.2, rise: 3.4, pierR: 0.3, foot: (x, z) => inPool(hp, x, z) ? -DEPTH : 0 });
    // the Office was here first: white tape round the steps where it happened, its posters by the way in, its letterbox (when those pieces exist)
    const office = (name, opts, x, z, rot, y = 0) => { const p = U2?.[name]?.(opts); if (!p) return null; (p.userData ??= {}).colliders = []; return w.add(p, x, z, rot, y); };
    const tape = office('cordon', { len: 4 }, -34.1, -44.6, 0), poster = office('wanted', { stage: 2 }, 4.2, 29.98, 0, 1.6); office('buzon', {}, 2.4, 42.85, 180);
    // the front: stone to the first floor, whitewash above, a door, the window, a tiled eave
    masonry(w, -12.8, -50.6, -12.8, -25.4, F); w.box('piedra', [0.8, 0.16, 25], [-12.85, F - 0.1, -38], 0, { collide: false });
    masonry(w, -12.8, -50.6, -12.8, -25.4, 7.2, { mat: 'cal', trim: 'almagra', y: F, holes: [{ c: 8.4, w: 1.2, sp: 2.2, flat: true }, { c: 12.6, w: 2.4, y0: 0.85, sp: 1.9, rise: 0.7 }] });
    w.add(K.window({ lit: true, seed: 3 }), -13.1, -32.2, -90, F + 0.9); w.add(K.window({ lit: true, reja: false, trim: 'almagra', seed: 6 }), -13.1, -47, -90, F + 0.9); w.add(P.buganvilla({ w: 3.4, h: 2.6 }), -13.1, -29, -90, F + 2.7);
    w.box('teja', [1.1, 0.12, 13], [-13.45, F + 3.25, -39.4], 0, { collide: false, tilt: [0, 0.35] }); w.box('madera', [0.7, 0.12, 13], [-13.35, F + 3.02, -39.4], 0, { collide: false });
    for (const [i, z] of [-39.7, -36.3].entries()) w.add(P.maceta({ kind: 'wall', seed: i + 3 }), -13.1, z, -90, F + 0.5); w.sign('Calle del Candilejo', -13.12, F + 2.62, -43.9, -90);
    w.box('piedra', [0.5, 0.14, 2.9], [-13.05, F + 0.78, -38], 0, { collide: false }); for (const z of [-39.0, -37.0]) w.add(P.candil(), -13.1, z, -90, F + 0.85);
    // her stair, up along the front, with an iron rail
    flight(w, -14.2, -46.04, 180, { w: 2.1, steps: 19, rise: 0.18, run: 0.32 }); w.box('piedra', [2.25, 0.4, 2.3], [-14.15, F - 0.2, -41.87]); w.box('piedra', [2.25, F, 0.35], [-14.15, F / 2, -40.9]);
    for (let k = 0; k < 19; k++) w.box('piedra', [2.08, k * 0.18 + 0.12, 0.32], [-14.2, (k * 0.18 + 0.12) / 2, -49.08 + (k + 0.5) * 0.32], 0, { collide: false });   // solid under the steps
    const bar = (sx, sy, sz, x, y, z, tilt = null) => w.box('hierro', [sx, sy, sz], [x, y, z], 0, { collide: false, tilt });
    for (let i = 0; i <= 8; i++) { const z = -48.95 + i * 0.99, y = Math.min(F, Math.max(0, (z + 49.08) / 6.08 * F)); bar(0.05, 0.95, 0.05, -15.22, y + 0.48, z); } bar(0.06, 0.06, 6.98, -15.22, F / 2 + 0.95, -46.04, [-Math.atan2(F, 6.08), 0]); bar(0.06, 0.06, 2.2, -15.22, F + 0.95, -41.9); bar(2.2, 0.06, 0.06, -14.15, F + 0.95, -40.75);
    w.blocker([0.12, 1.1, 2.5], [-15.22, F + 0.55, -42.1], 0, { nav: false }); w.blocker([2.2, 1.1, 0.12], [-14.15, F + 0.55, -40.75], 0, { nav: false });
    cold(-27.5, 9.4, -42, { i: 1.8, range: 15, r: 1.5 }); cold(-21.7, 9.4, -30, { i: 1.4, range: 13, r: 1.2 }); fa(-36.1, -41, 90); w.add(P.vela({ n: 5, seed: 3 }), -13.5, -49.6, 30); w.lamp([-14.6, F + 2.2, -38], { intensity: 2, range: 13 });
    for (const [x, z] of [[-34.8, -48.8], [-33.9, -49.2], [-24, -27.4], [-23.2, -27.1]]) jar(x, z, 50 + x | 0); duende(-34.8, -27.2); duende(-23.7, -38, -1); orange(-34.5, -28.6);

    // her room: x -12.5..-4.5, z -44..-33, floor at F
    w.box('barro', [8.6, 0.4, 11.6], [-8.4, F - 0.2, -38.5]); const lime = { mat: 'cal', trim: 'cal', y: F };
    masonry(w, -12.6, -44.3, -4.2, -44.3, 3.4, lime); masonry(w, -4.2, -32.7, -12.6, -32.7, 3.4, lime); masonry(w, -4.2, -44.6, -4.2, -32.4, 3.4, { ...lime, holes: [{ c: 6.6, w: 1.3, sp: 2.35, flat: true }] });
    for (const z of [-43.98, -33.02]) w.box('almagra', [8.4, 0.9, 0.04], [-8.4, F + 0.45, z], 0, { collide: false }); w.box('madera', [8.6, 0.16, 11.6], [-8.4, F + 3.35, -38.5]); for (let i = 0; i < 8; i++) w.box('maderaClara', [8.2, 0.2, 0.18], [-8.4, F + 3.18, -43.2 + i * 1.35], 0, { collide: false });
    w.add(P.mesa({}), -9.6, -35.4, 0, F); w.add(P.silla({ seed: 2 }), -10.6, -35.2, 80, F); w.add(P.silla({ seed: 5 }), -8.7, -36.0, -120, F); w.add(P.candil(), -9.6, -35.4, 40, F + 0.746); w.add(camastro(w.M), -5.6, -42.9, 0, F);
    for (const y of [1.5, 1.05]) w.box('madera', [3.4, 0.07, 0.34], [-8.6, F + y, -43.75], 0, { collide: false }); for (let i = 0; i < 6; i++) if (i % 2) w.add(P.candil(), -9.9 + i * 0.52, -43.72, i * 9, F + 1.53); else w.add(P.cantaro({ kind: 'botijo', seed: i + 1 }), -9.9 + i * 0.52, -43.75, i * 50, F + 1.085);
    w.add(P.vela({ n: 7, seed: 4 }), -11.9, -34.0, 0, F); w.add(P.vela({ n: 5, seed: 8 }), -5.2, -33.5, 0, F); w.add(P.maceta({ kind: 'floor', seed: 9 }), -11.9, -36.0, 0, F); w.lamp([-8.6, F + 2.6, -38.4], { intensity: 0.8, range: 8 }); w.lamp([-11.6, F + 2.3, -38.9], { intensity: 1.3, range: 7 }); w.box('tela', [2.6, 0.03, 3.4], [-8.6, F + 0.015, -38.6], 0, { collide: false });
    // the door that is not shown: behind a skin of whitewash
    w.door('oculta', K.door({ w: 1.3, h: 2.35, kind: 'plank', frame: 'piedra', t: 0.6 }), -4.2, -38, -90, { y: F, locked: true, script: true, inward: true, swing: 1.6 });
    const skin = new THREE.Mesh(new THREE.BoxGeometry(0.34, 3.2, 3.0), M.cal); skin.position.set(-4.56, F + 1.6, -38); skin.receiveShadow = true; w.root.add(skin);
    secret(w, 'puerta', 'puerta', -4.76, F + 1.4, -38, -90, { sx: 2.3, sy: 2.8, r: 6 }); secret(w, 'rey', 'rey', -9.6, F + 2.2, -33.03, 180, { sx: 1.3, r: 6 }); secret(w, 'flechaCasa', 'flecha', -4.52, F + 1.75, -41.4, -90, { r: 6 });

    // ===== Las covachas: low dark cells. The marks say which way. Rows z: N -50..-42.6, middle -42..-34, S -33.4..-26
    deck(w, 'tierra', -3.9, -50.6, 19.0, -25.4); const cv = (x0, z0, x1, z1) => groin(w, x0, z0, x1, z1, { nx: 1, nz: 1, sp: 2.4, rise: 1.6, mat: 'ladrillo', rib: 'ladrillo', pier: null });
    // down from her room
    w.box('piedra', [1.7, F, 6.8], [-3.05, F / 2, -38]); flight(w, 0.65, -38, 90, { w: 3, steps: 19, rise: 0.18, run: 0.3 }); for (const s of [-1, 1]) w.box('piedra', [8.6, F, 1.9], [0.2, F / 2, -38 + s * 2.45]);
    masonry(w, -4.2, -41.7, 5, -41.7, 7.5, q); masonry(w, 5, -34.3, -4.2, -34.3, 7.5, q); masonry(w, 4.7, -34, 4.7, -42, 7.5, { ...q, holes: [{ c: 4, w: 1.9, sp: 1.8 }] }); w.box('ladrillo', [9.4, 0.4, 8], [0.4, 7.4, -38]);
    const op = c => ({ c, w: 1.9, sp: 1.8 });
    masonry(w, 4.4, -42.3, 19, -42.3, 5, { ...q, holes: [op(3.8)] }); masonry(w, 4.4, -33.7, 19, -33.7, 5, { ...q, holes: [op(3.8)] }); masonry(w, -2.6, -33.7, 4.4, -33.7, 5, q);
    masonry(w, 11.7, -42.6, 11.7, -33.4, 5, { ...q, holes: [op(4.6)] }); masonry(w, 11.7, -33.4, 11.7, -25.4, 5, { ...q, holes: [op(3.7)] }); masonry(w, 11.7, -50.6, 11.7, -42.3, 5, q); masonry(w, 4.7, -50.6, 4.7, -42.3, 5, q); masonry(w, 4.7, -33.4, 4.7, -25.4, 5, { ...q, holes: [op(3.7)] });
    masonry(w, 18.7, -42.6, 18.7, -33.4, 5, q); masonry(w, 18.7, -33.4, 18.7, -25.4, 5, { ...q, holes: [{ c: 3.7, w: 2.4, sp: 1.9 }] }); masonry(w, 4.4, -50.3, 12, -50.3, 5, q); masonry(w, -2.6, -25.7, 19, -25.7, 5, q); masonry(w, -2.3, -34, -2.3, -25.4, 5, q);
    cv(5, -42, 11.4, -34); cv(5, -50, 11.4, -42.6); cv(12, -42, 18.4, -34); cv(5, -33.4, 11.4, -26); cv(12, -33.4, 18.4, -26); cv(-2, -33.4, 4.4, -26);
    // middle cell: the way is south, through the opening at x 8.2. South cell: the way is east. The skein marks the last door and the hidden azulejo
    secret(w, 'm1', 'flecha', 6.3, 1.7, -34.02, 180, { flip: true, r: 8 }); secret(w, 'x1', 'cruz', 10.3, 1.7, -41.98, 0, { sx: 0.7 }); secret(w, 'x2', 'cruz', 11.38, 1.7, -36.1, -90, { sx: 0.7 });
    secret(w, 'm2', 'flecha', 11.38, 1.7, -31.9, -90, { r: 8 }); secret(w, 'm4', 'madeja', 5.02, 1.7, -31.6, 90, { sx: 0.8 }); secret(w, 'm3', 'madeja', 18.38, 2.0, -32.4, -90, { sx: 1.0 }); secret(w, 'm5', 'madeja', -1.98, 1.9, -29.7, 90, { sx: 1.1 });
    w.lamp([15.2, 2.9, -29.7], { color: 0x9db8ff, intensity: 0.5, range: 6 }); w.lamp([3.6, 5.6, -38], { color: 0x9db8ff, intensity: 0.4, range: 7 });
    for (const [x, z] of [[14, -40.4], [15.2, -39.2], [16.6, -40.8], [15.8, -37.4], [14.2, -35.6], [6.6, -47], [9.8, -48.6]]) jar(x, z, x * 7 | 0);
    duende(17.4, -38); duende(8.2, -49); w.pickup('tile', -0.6, -28.4, 0, { codex: 'tile_rodillas', n: 8, id: 'tile:candil' }); rubble(w, 16.9, -35.3, 1.1, 1.0, 5, 1.9);

    // ===== Sala larga: x 19.8..49.8, z -34.7..-24.7. Stones have come down: over the walks and back through the water
    const h3 = hall(w, 34.8, -29.7, 90, { bays: 6 }), sluice = (W, H) => U2?.sluice ? U2.sluice({ w: W, h: H }) : P.compuerta({ w: W, h: H });
    rubble(w, 30.0, -33.75, 1.2, 0.95, 7); rubble(w, 39.6, -25.65, 1.2, 0.95, 9); fa(47.5, -34.7, 0); fa(22.5, -24.7, 180);
    sluiceGate(w, 's1', sluice(2.5, 2.9), 20.45, -29.7, 90, { open: true, script: true, lift: 2.6 });
    // ===== Antesala: x 51.2..61.2, z -35..-24.7
    deck(w, 'piedraHumeda', 50.5, -35.6, 61.8, -24.0); masonry(w, 50.9, -35.6, 50.9, -24.1, 7, { holes: [{ c: 5.9, w: 2.4, sp: 1.9 }] }); masonry(w, 50.6, -35.3, 61.8, -35.3, 7); masonry(w, 61.5, -35.6, 61.5, -24.1, 7); masonry(w, 50.6, -24.4, 61.8, -24.4, 7, { holes: [{ c: 5.6, w: 2.4, sp: 1.9 }] });
    groin(w, 51.2, -35, 61.2, -24.7, { nx: 2, nz: 2, sp: 4, rise: 2.6, pierR: 0.26, noPier: () => true }); fa(61.2, -32, -90); fa(51.2, -26.3, 90); fa(58.6, -24.7, 180); cold(58.6, 6.2, -32.4, { i: 1 }); w.add(P.barril(), 60.2, -26, 0); w.dyn(P.caja({ seed: 7 }), 59.2, -25.9, 10, 0); duende(60, -34);
    // ===== Sala última: x 51.2..61.2, z -23.3..1.7
    const h4 = hall(w, 56.2, -10.8, 0, { bays: 5 });
    sluiceGate(w, 's2', sluice(2.5, 2.9), 56.2, -22.55, 0, { locked: true, script: true, lift: 2.6 }); rubble(w, 60.3, -12.2, 0.95, 1.2, 11); rubble(w, 52.1, -7, 0.95, 1.2, 13); fa(51.2, -0.4, 90); fa(61.2, -20.8, -90);
    // ===== Escalera de la Giganta: x 51.2..61.2, z 3.1..26, up to the great sluice
    const T = 4.32; deck(w, 'piedraHumeda', 50.5, 2.4, 61.8, 26.6); masonry(w, 50.6, 2.8, 61.8, 2.8, 13, { holes: [{ c: 5.6, w: 2.4, sp: 1.9 }] }); masonry(w, 50.9, 2.5, 50.9, 26.6, 13); masonry(w, 61.5, 2.5, 61.5, 26.6, 13); masonry(w, 50.6, 26.3, 61.8, 26.3, 13, { holes: [{ c: 8.6, w: 1.6, y0: 4.32, sp: 6.1 }] });
    groin(w, 51.2, 3.1, 61.2, 26, { nx: 1, nz: 2, sp: 8.6, rise: 3.6, pier: null }); flight(w, 56.2, 10.4, 180, { w: 10, steps: 24, rise: 0.18, run: 0.32 }); w.box('piedra', [10, T, 11.8], [56.2, T / 2, 20.1]);
    sluiceGate(w, 'giganta', sluice(4, 4), 56.2, 18.6, 180, { y: T, open: true, script: true, lift: 3.4 }); for (const s of [-1, 1]) w.box('piedraHumeda', [2.3, 9, 1.0], [56.2 + s * 3.9, T + 4.5, 18.6]);
    w.add(P.farol({ kind: 'post2' }), 52.6, 15.6, 0, T); w.add(P.farol({ kind: 'post2' }), 59.8, 15.6, 0, T); cold(56.2, 12, 9, { i: 1.6, range: 14, r: 1.6 }); hang(56.2, T + 5.2, 21.5); w.lamp([56.2, T + 3.4, 21.5], { intensity: 0.5, range: 12 }); w.lamp([53.5, 3, 5.5], { intensity: 0.8, range: 7 });

    // the way out: a door in the city wall where the pipes of the Caños de Carmona come in, and beyond it the wall walk, in the open
    { const X = 59.2, look = { collide: false }, pipe = (r, L, mat = 'plata') => { const g = new THREE.Group(), o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, L, 14), M.hierro); o.material = lead; o.rotation.x = Math.PI / 2; g.add(o); return g; }, lead = M.hierro.clone(); lead.color.set(0xc4ccd2); lead.metalness = 0.2; lead.roughness = 0.62; lead.name = 'plomo';
      w.box('piedra', [3.2, 0.5, 6.4], [X, T - 0.25, 29.2]); for (const s of [-1, 1]) w.box('piedraHumeda', [0.5, 3.4, 2.2], [X + s * 1.35, T + 1.7, 27.6]); w.box('piedraHumeda', [3.2, 0.5, 2.2], [X, T + 3.6, 27.6], 0, look);
      for (const s of [-1, 1]) { w.box('piedra', [0.45, 1.0, 4], [X + s * 1.6, T + 0.5, 30.6]); for (let i = 0; i < 3; i++) w.box('piedra', [0.45, 0.75, 0.8], [X + s * 1.6, T + 1.35, 29.3 + i * 1.3], 0, look); } w.box('piedra', [3.4, 1.0, 0.45], [X, T + 0.5, 32.4]); for (let i = 0; i < 3; i++) w.box('piedra', [0.7, 0.75, 0.45], [X - 1.1 + i * 1.1, T + 1.35, 32.4], 0, look);
      // under the wall walk: the foot of the tower, and the orchard with its low houses, asleep outside the wall
      { const out = { nav: false, edge: false }, Y0 = 0; w.box('piedra', [3.6, T - 0.5, 6.7], [X, (T - 0.5) / 2, 29.3], 0, out); for (const [a, b, c, d] of [[31.2, 26.7, 104, 92], [61.9, -12, 104, 26.7], [31.2, 6, 50.5, 26.7]]) w.ground('tierra', a, b, c, d, Y0, out); for (const [a, d, x, z] of [[0.5, 104, 104, 40], [0.5, 84, 31.5, 50], [73, 0.5, 67.7, 92], [42.6, 0.5, 82.9, -12]]) { w.box('cal', [a, 4.4, d], [x, 2.2, z], 0, out); w.box('teja', [a + 0.3, 0.12, d + 0.3], [x, 4.46, z], 0, { ...look, edge: false }); }
        const casa = (x, z, a, d, h, rot) => { const s = Math.sin(rot * RAD), c = Math.cos(rot * RAD), k = Math.atan2(1.3, d / 2 + 0.4), L = Math.hypot(1.3, d / 2 + 0.4); w.box('cal', [a, h, d], [x, h / 2, z], rot, out); w.box('cal', [a - 0.2, 1.1, d * 0.45], [x, h + 0.4, z], rot, { ...look, edge: false }); for (const q of [-1, 1]) w.box('teja', [a + 0.5, 0.14, L], [x + s * q * (d / 4 + 0.1), h + 0.62, z + c * q * (d / 4 + 0.1)], rot, { ...look, edge: false, tilt: [q * k, 0] }); w.box('negro', [0.7, 1, 0.06], [x - s * (d / 2 + 0.02) + c * a * 0.2, 1.7, z - c * (d / 2 + 0.02) - s * a * 0.2], rot, { ...look, edge: false }); };
        casa(66.5, 37, 8, 5, 2.9, 24); casa(74.5, 42.5, 6.5, 5, 3.3, 8); casa(52.5, 42, 9, 5.2, 3, -14); casa(61, 50, 10, 5.4, 3.2, 4); casa(45.5, 33.5, 6, 5, 2.8, 70); casa(82, 33, 8, 5.4, 3, -62);
        for (const [x, z, s] of [[64.4, 30.6, 51], [70.2, 31.4, 52], [55.6, 35.4, 53], [66.6, 43.8, 54], [49.8, 36.6, 55]]) w.add(P.naranjo({ seed: s, h: 4 + s % 3 * 0.3, alcorque: false }), x, z, s * 40, Y0); w.box('cal', [16, 1.7, 0.4], [68, 0.85, 34], 24, out); w.lamp([61, 3.4, 45.4], { intensity: 0.5, range: 9 }); }
      w.lamp([X, T + 2.3, 30.2], { color: 0x9db8ff, intensity: 1.1, range: 8 }); fa(61.2, 25.0, -90, T + 2.3);
      w.add(pipe(0.12, 7), 61.0, 22.8, 0, T + 1.52); w.add(pipe(0.12, 6), X + 0.98, 29.4, 0, T + 0.3); w.add(pipe(0.07, 7), 61.08, 22.8, 0, T + 1.12); for (const z of [19.9, 21.6, 23.9, 25.6]) { w.box('hierro', [0.32, 0.62, 0.06], [61.06, T + 1.34, z], 0, look); w.box('bronce', [0.27, 0.27, 0.1], [61.0, T + 1.52, z + 0.55], 0, look); }
      { const g = new THREE.Group(), o = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.018, 6, 20), M.bronce); o.rotation.y = Math.PI / 2; g.add(o); w.add(g, 60.8, 22.55, 0, T + 1.52); }   // a stopcock
      pt('canero', 60.62, 23.35, 180, T); pt('canosCam', 56.3, 20.6, 0, T + 1.75); pt('canosMira', 59.9, 24.4, 0, T + 1.3); pt('canosEspe', 58.75, 22.75, 80, T); pt('canosMad', 58.35, 23.75, 95, T); pt('canosArco', X, 25.6, 0, T); pt('canosSal', X, 30.4, 0, T); pt('canosBCam', 57.4, 21.7, 0, T + 1.7); pt('canosFin', X, 29, 0, T + 1.35); }

    // ===== the water that comes: sheets the chapter raises, asleep until then
    const sheet = (x0, z0, x1, z1) => { const mesh = w.water(x0, z0, x1, z1, -30, { ripple: 0.9, flow: 3 }), e = w.waters[w.waters.length - 1]; mesh.visible = false; return { mesh, e, y: -30, rate: 0, max: 9 }; };
    const floods = { sala: sheet(-36.1, -50, -13.1, -26), covachas: sheet(-3.9, -50, 18.7, -26), larga: sheet(18.7, -35, 61.2, -24.4), ultima: sheet(51.2, -24.1, 61.2, 14.4) };
    // one mirror for every pool: they all lie at the same height, so the first sheet's reflection serves them all
    const R = w.gfx.reflect; if (R) for (const s of w.gfx.waters) { if (s === R.mesh) continue; const u = s.material.uniforms; u.tRefl.value = R.rt.texture; u.useRefl.value = 1; u.reflMatrix = R.mesh.material.uniforms.reflMatrix; }

    // ===== named places
    pt('dentro', 0, 41.6, 180); pt('zaguan', 0, 35.6, 180); pt('cola1', -3.4, 31.4, 180); pt('cola2', -3.7, 33, 180); pt('h1in', 0, 27.4, 180); pt('h1mid', 0, 16, 180); pt('h1out', 0, 4.5, 180); pt('h1cam', -3.9, 27.8, 0, 2.3); pt('h1look', 0.8, 6, 0, 1.4);
    pt('rS', 0, 0.9, 180); pt('rSCam', 0, 0.9, 0, 1.6); pt('rHide', -7.2, 0.4, 150); pt('rNE', 6.7, -13.6, -90); pt('rNW', -6.7, -13.6, 0); pt('rE', 7.4, Rz, -90); pt('rW', -7.0, Rz, -90); pt('qIn', 12.6, Rz, -90); pt('qMesa', 14.2, -8.6, -90);
    pt('aIn', -11, Rz, -90); pt('aNE', -11.2, -16.8); pt('aN', -26.1, -16.8, 180); pt('aNW', -40.9, -16.6, 180); pt('aSW', -40.9, 1.2, 90); pt('aS', -26.1, 3); pt('aSE', -11.4, 3); pt('aMid', -27.25, Rz); pt('aW', -41, Rz); pt('aOut', -39.85, -19.6, 180);
    pt('gIn', -39.85, -20.2, 180); pt('gInCam', -37.9, -19.1, 0, 2.2); pt('gMid', -41.4, -29); pt('gFar', -41.2, -40.6, 90); pt('gChiflo', -38.4, -36.2, 0); pt('gEnd', -37.9, -38, 90); pt('gLure', -41.8, -26);
    pt('hIn', -34.6, -38, 90); pt('hStair', -14.4, -49.3, 0); pt('hTop', -13.9, -42.1, 90, F); pt('hCam', -34.8, -36.6, 0, 1.75); pt('hLook', -13.1, -38, 0, F + 1.4); pt('hGrind', -34.4, -39.5, 90); pt('hGrind2', -34.2, -36.7, 90);
    pt('vDoor', -11.3, -42.1, 90, F); pt('vieja', -11.4, -38.2, 80, F); pt('vEspe', -9.6, -38.7, -80, F); pt('vMadeja', -9.4, -37.2, -100, F); pt('vWall', -6.1, -38, 90, F); pt('vRey', -9.4, -34.6, 0, F); pt('vCam', -6.2, -41.6, 0, F + 1.9); pt('vCam2', -7.6, -34.0, 0, F + 1.7);
    pt('cTop', -3.0, -38, 90, F); pt('c1', 6.6, -38, 90); pt('c2', 8.2, -29.7, 90); pt('c3', 15.4, -29.7, 90);
    const wheel = (id, fx, fz) => { const s = w.doors[id].h.anchor('stand') ?? V(fx, 0, fz); pt(id + 'wheel', s.x, s.z); }; wheel('s1', 21.8, -28.2); wheel('s2', 57.6, -21.2);
    pt('l1', 23.3, -29.7, 90); pt('lMid', 34.8, -29.7, 90); pt('l2', 48.6, -29.7, 90); pt('antesala', 56.2, -29.7, 0); pt('s2lock', 56.2, -23.9, 0); pt('u1', 56.2, -20.2, 0); pt('uMid', 56.2, -10.8); pt('u2', 56.2, 0.6, 0);
    pt('eFoot', 56.2, 5.2, 0); pt('eTop', 56.2, 15.4, 0, T); pt('gigante', 54.6, 17.2, 180, T); pt('gigante2', 53.4, 21.2, 100, T); pt('eIn', 56.2, 21.4, 180, T); pt('eEnd', 57.2, 22.6, 200, T); pt('eCam', 59.4, 24.8, 0, T + 2.2); pt('eCam2', 53.2, 12.2, 0, 4.6);
    w.zone('sala1', -5.2, 3.2, 5.2, 28.8); w.zone('rotonda', -9, -16, 9, 2.2); w.zone('aljibe', -42.7, -18, -9.6, 4.2); w.zone('ultima', 51, -24, 61.4, 2.4);
    w.handles = { map, tape: !!tape, poster: !!poster, floods, skin, F, T, h1, h3, h4 };
  },
};
