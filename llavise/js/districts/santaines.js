// Santa Inés, Below, on the real plan of Calle Doña María Coronel (assets/map/santaines.json; tools/map says how it is made). The convent church
// and its organ, whose pipes run out through the walls and under every street. The church, cloister and crypt are hand-built and keep the coordinates
// they were written in; it is the map that is turned a quarter and moved, so that they stand on the convent's own ground, the block west of the street:
//   Calle San Felipe (south, from the door of the Baños) -> Calle Doña María Coronel, which runs along x in front of the church -> nave (door z = 15) -> loft with the organ (z = -13.8, y = 4.5)
//   east side:  chapel z 6 -> sala de los plomos (weights);  chapel z 0 -> pasillo, stairs -> sala del fuelle (wind, y = 2.38)
//   west side:  chapel z 6 -> sala de los tubos (a dark walk between pipes, watched);  chapel z -6 -> claustro -> sala de la voz (the sealed valve)
//   under the nave: the crypt (y = -12) and, by an iron door, a stair to the buried river (y = -15)
// Most of it is roofed, so named places, pickups and loose things are given their height and never look for the ground from above.
import * as THREE from 'three';
import { vault, stall, clutter } from './lib.js';
import { gasta, letrerillo, lienzo, marco } from '../rotulo.js';
import { rng } from '../core.js';
import { both, fine } from '../fino.js';
import { cajon } from '../cantos.js';
import { loadMap, buildReal, framed, closeStreet } from './real.js';

const RAD = Math.PI / 180, V = (x, y, z) => new THREE.Vector3(x, y, z), COLD = 0xfff1d0;
export const WIND_Y = 2.38, CR = -12, RIO = -15.04;
/** The loose weights of the sala de los plomos, in arrobas. The bellows wants exactly 13. */
export const PLOMOS = [2, 4, 6, 7], JUSTO = 13;

// ---------- the real plan, seen from the church: the end of Calle San Felipe comes to (0, 27), straight across the street from its door ----------
const OX = 22.4, OZ = -3.5, at = (x, z) => [OZ - z, x + OX];
const PLAY = [[-8, -41.5, 7.2, 36.5], [4.5, -6.5, 41, 8]];                                  // map metres: the street, Calle San Felipe
function plan(map) {
  const ring = r => r.map(p => at(p[0], p[1])), hit = (a, b) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1], cells = [], fit = (x, z, m = 1) => PLAY.some(r => x > r[0] - m && x < r[2] + m && z > r[1] - m && z < r[3] + m);
  for (const c of map.cells) for (const r of PLAY) if (hit(c, r)) { const a = at(Math.max(c[0], r[0]), Math.min(c[3], r[3])), b = at(Math.min(c[2], r[2]), Math.max(c[1], r[1])); cells.push([a[0], a[1], b[0], b[1]]); }
  const fronts = map.fronts.filter(([, x, z]) => fit(x, z)).map(([k, x, z, w, yaw, ...o]) => [k, ...at(x, z), w, yaw - 90, ...o])
    .filter(([k, x, z]) => k !== 'end' && !(z < 20 && x > -14.6 && x < 13.6) && !(x < -26.6 && x > -34.5 && z < 24));      // the church and its wall; the nuns' larder
  const buildings = map.buildings.map(b => ({ ...b, p: ring(b.p) })).filter(b => { const x = b.p.map(p => p[0]), z = b.p.map(p => p[1]), q = [Math.min(...x), Math.min(...z), Math.max(...x), Math.max(...z)]; return hit(q, [-36, 27, 38, 68]) && q[1] > 16; });
  return { ...map, rot: map.rot - 90, at: at(...map.at), floor: map.floor.map(ring), cells, fronts, buildings, streets: [], signs: map.signs.filter(([, x, z]) => fit(x, z, 0)).map(([n, x, z, yaw]) => [n, ...at(x, z), yaw - 90]) };
}
/** The builder in the frame where the local place (lx, lz) lies at (x, z), turned by rot. */
const stand = (w, lx, lz, x, z, rot) => { const c = Math.cos(rot * RAD), q = Math.sin(rot * RAD); return framed(w, x - lx * c - lz * q, z + lx * q - lz * c, rot); };

// ---------- small tools ----------
const partOf = (kids, colliders = [], lights = []) => { const g = new THREE.Group(); for (const k of kids) g.add(k); g.userData = { colliders, lights, anchors: {} }; return g; };
/** Change the lamps of a part: k multiplies, cold turns them into the Office's, 0 puts them out. */
function tune(part, k, cold = false) { const l = part.userData.lights ?? []; if (!k) l.length = 0; for (const q of l) { q.intensity = (q.intensity ?? 1) * k; if (cold) q.color = COLD; } return part; }
/** Drop the triangles of a part whose three corners all satisfy test(x, y, z, material). */
function carve(part, test) {
  const v = V(); both(part, part => { part.updateMatrixWorld(true); part.traverse(o => {
    if (!o.isMesh || o.userData.dynamic) return; const g = o.geometry, p = g.attributes.position, ix = g.index ? [...g.index.array] : [...Array(p.count).keys()], hit = new Uint8Array(p.count), out = [];
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); hit[i] = test(v.x, v.y, v.z, o.material) ? 1 : 0; }
    for (let i = 0; i < ix.length; i += 3) if (!(hit[ix[i]] && hit[ix[i + 1]] && hit[ix[i + 2]])) out.push(ix[i], ix[i + 1], ix[i + 2]);
    if (out.length !== ix.length) g.setIndex(out);
  }); });
}
/** A slope along a flight of steps for the nav mesh alone: Recast takes steps this steep for ledges. It climbs towards -Z. */
const slope = (w, x, z, rotDeg, wd, H, len, y = 0, up = 0.03) => { const a = Math.atan2(H - 0.08, len); w.navBoxes.push({ size: [wd, 0.3, Math.hypot(H, len) + 0.05], pos: [x, y + 0.08 + (H - 0.08) / 2 - 0.15 / Math.cos(a) + up, z], quat: new THREE.Quaternion().setFromEuler(new THREE.Euler(a, rotDeg * RAD, 0, 'YXZ')) }); };
/** One moving child taken out of a pipe room (its wheel, its wax seal), as a part of its own. */
function borrow(w, kind, name, as, scale = 1) { const c = w.eng.U2.pipeRoom({ kind }).getObjectByName(name); c.removeFromParent(); c.position.set(0, 0, 0); c.rotation.set(0, 0, 0); c.scale.setScalar(scale); c.name = as; return partOf([c]); }
/** A wall from a to b with openings [{ c: metres from a, w, h }], base at y. */
function wall(w, ax, az, bx, bz, h, { y = 0, t = 0.3, mat = 'cal', dado = null, gaps = [] } = {}) {
  const L = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / L, uz = (bz - az) / L, rot = Math.atan2(-uz, ux) / RAD, run = (p, q, y0, y1) => { if (q - p < 0.02 || y1 - y0 < 0.02) return; const m = (p + q) / 2; w.box(mat, [q - p, y1 - y0, t], [ax + ux * m, y + (y0 + y1) / 2, az + uz * m], rot); if (dado && y0 === 0) { w.box(dado, [q - p, 1.3, t + 0.05], [ax + ux * m, y + 0.65, az + uz * m], rot, { collide: false }); w.box('piedra', [q - p, 0.08, t + 0.1], [ax + ux * m, y + 1.34, az + uz * m], rot, { collide: false }); } };
  let x = 0; for (const g of [...gaps].sort((p, q) => p.c - q.c)) { run(x, g.c - g.w / 2, 0, h); run(g.c - g.w / 2, g.c + g.w / 2, g.h, h); x = g.c + g.w / 2;
    for (const s of [-1, 1]) { const m = g.c + s * (g.w / 2 + 0.11); if (!g.bare) w.box('piedra', [0.22, g.h + 0.22, t + 0.1], [ax + ux * m, y + (g.h + 0.22) / 2, az + uz * m], rot, { collide: false }); } if (!g.bare) w.box('piedra', [g.w + 0.44, 0.24, t + 0.12], [ax + ux * g.c, y + g.h + 0.12, az + uz * g.c], rot, { collide: false }); }
  run(x, L, 0, h);
}
/** A round vault over a rectangle, running along z, springing at y; ribs every `every` metres. */
function barrel(w, x0, z0, x1, z1, y, { mat = 'piedraHumeda', rib = 'piedra', every = 2.6 } = {}) {
  const r = (x1 - x0) / 2, cx = (x0 + x1) / 2, L = z1 - z0, n = 18, P = [], N = [], U = [], I = [];
  for (let i = 0; i <= n; i++) for (let j = 0; j < 2; j++) { const a = Math.PI * i / n, c = Math.cos(a), s = Math.sin(a); P.push(c * r, s * r, j ? L / 2 : -L / 2); N.push(-c, -s, 0); U.push(j * L, a * r); }
  for (let i = 0; i < n; i++) { const a = i * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I);
  { const a = V(P[0], P[1], P[2]), b = V(P[3], P[4], P[5]), c = V(P[6], P[7], P[8]); if (b.sub(a).cross(c.sub(a)).dot(V(-1, -0.2, 0)) < 0) for (let i = 0; i < I.length; i += 3) { const t = I[i]; I[i] = I[i + 1]; I[i + 1] = t; } g.setIndex(I); }
  const kids = [new THREE.Mesh(g, w.M[mat])], s = new THREE.Shape(); s.absarc(0, 0, r + 0.05, 0, Math.PI, false); s.absarc(0, 0, r - 0.22, Math.PI, 0, true); const rg = new THREE.ExtrudeGeometry(s, { depth: 0.36, bevelEnabled: false, curveSegments: 14 });
  for (let z = -L / 2; z < L / 2 + 0.1; z += L / Math.round(L / every)) kids.push(new THREE.Mesh(rg.clone().translate(0, 0, z - 0.18), w.M[rib]));
  w.add(partOf(kids), cx, (z0 + z1) / 2, 0, y); w.blocker([x1 - x0, 0.3, L], [cx, y + r + 0.2, (z0 + z1) / 2], 0, { nav: false });
}
/** A short plate of text painted on something, in the hand mano (js/rotulo.js). */
const PLACAS = new Map();   // the same words on the same plate are painted once
function label(text, sx, sy, { bg = '#d8cba6', fg = '#2a1a10', px = 128, mano = 'romana', marca = true, ...o } = {}) {
  const key = [text, sx.toFixed(2), sy, bg, fg, px, mano].join('|'); let t = PLACAS.get(key); if (!t) {
  const c = lienzo(Math.round(px * sx / sy), px, (x, W, H) => { if (bg) { x.fillStyle = bg; x.fillRect(0, 0, W, H); gasta(x, 'nube', 0.22, 160, rng(text.length), 'source-atop', '#5a4020'); if (marca) marco(x, px * 0.06, px * 0.06, W - px * 0.12, H - px * 0.12, px * 0.035, fg, { semilla: text }); }
  const m = marca ? 0.17 : 0.1; const a = marca ? Math.max(W * 0.05, H * 0.15) : W * 0.03; letrerillo(x, a, px * m, W - 2 * a, px * (1 - 2 * m), text, { mano, col: fg, gasto: mano === 'plantilla' ? 'sello' : 'madera', k: 0.5, alto: 0.72, ...o }); });
  t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; PLACAS.set(key, t); } return new THREE.Mesh(new THREE.PlaneGeometry(sx, sy), new THREE.MeshStandardMaterial({ map: t, roughness: 0.8 }));
}
const tag = (w, text, sx, sy, x, y, z, rot, o) => { const m = label(text, sx, sy, o); m.position.set(x, y, z); m.rotation.y = rot * RAD; w.root.add(m); return m; };
/** The Office's lantern on its pole: white, cold, and it looks at you. */
let coldMat = null;
function farola(w, x, z, y = 0, { k = 1, range = 8, h = 2.3, collide = true } = {}) {
  coldMat ??= new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xf4f7ff, emissiveIntensity: 2.2, roughness: 0.4 }); w.box('hierro', [0.5, 0.05, 0.5], [x, y + 0.03, z], 45, { collide: false }); w.box('madera', [0.06, h, 0.06], [x, y + h / 2, z], 0, { collide: false }); w.box(coldMat, [0.2, 0.3, 0.2], [x, y + h + 0.17, z], 0, { collide: false, shadow: false }); w.box('hierro', [0.26, 0.05, 0.26], [x, y + h + 0.34, z], 0, { collide: false }); w.box('hierro', [0.26, 0.04, 0.26], [x, y + h, z], 0, { collide: false });
  for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) w.box('hierro', [0.025, 0.32, 0.025], [x + a * 0.11, y + h + 0.17, z + b * 0.11], 0, { collide: false }); if (collide) w.blocker([0.3, 2, 0.3], [x, y + 1, z]); return w.lamp([x, y + h + 0.1, z], { color: COLD, intensity: k, range });
}
/** Two tall leaves for the church door, plank and iron, behind the pointed arch. */
function portal(w) {
  const M = w.M, leaf = (name, s) => { const g = new THREE.Group(), add = (m, sx, sy, sz, x, y, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), m); b.position.set(x, y, z); b.userData.dynamic = true; g.add(b); }; for (let i = 0; i < 5; i++) add(M.madera, 0.275, 4.56, 0.09, s * (0.145 + i * 0.283), 2.3, 0); for (const y of [0.5, 2.0, 3.5]) { add(M.hierro, 1.36, 0.11, 0.13, s * 0.71, y, 0); for (let i = 0; i < 5; i++) add(M.bronce, 0.07, 0.07, 0.17, s * (0.145 + i * 0.283), y + 0.22, 0); } add(M.bronce, 0.05, 0.3, 0.2, s * 1.25, 1.2, 0); g.position.set(-s * 1.43, 0, 0); g.name = name; g.userData.dynamic = true; return g; };
  const p = partOf([leaf('leafL', 1), leaf('leafR', -1)]); p.userData.anchors = { lock: [0.1, 1.2, 0.25] }; return p;
}

export default {
  id: 'santaines', name: 'Santa Inés de Abajo', music: 'abajo', room: 0.75,
  async build(w) {
    const map = plan(await loadMap('santaines')), { K, U, P, M } = w, U2 = w.eng.U2, H = w.handles = {};
    w.mood('below'); w.surface = 'step_stone';
    { const nav = w.nav ?? w.eng.nav, bake = nav.build; nav.build = function (boxes, o) { delete nav.build; return bake.call(nav, boxes, { ...o, ch: 0.1, climb: 0.45 }); }; }   // finer heights for the nav mesh: the loft stair is steep
    const pt = (n, x, z, y = 0, yaw = 0) => w.point(n, x, z, y, yaw), duende = (x, z, y = 0, n = 1) => w.pickup('duende', x, z, y, { n }), orange = (x, z, y = 0) => w.pickup('orange', x, z, y), fa = (x, z, rot, y = 2.7) => w.add(tune(P.farol({ kind: 'wall' }), 0.8), x, z, rot, y);
    const loc = (h, x, y, z) => V(x, y, z).applyMatrix4(h.matrix);

    // ===== the street and the square =====
    vault(w, -38, -42, 41, 70, { y: 24, grates: 7, seed: 12 });
    buildReal(w, map, { lit: 0.38, ends: false, trees: false, gutter: null, hero: [[0, 27, 11], [-16, 22, 8]], detail: 560, full: 1100, styles: ['santacruz', 'santacruz', 'triana'] });
    H.map = map; { const [ax, az] = at(0.75, -38.4), [bx, bz] = at(2.7, 33); closeStreet(w, ax, az, 11.6, -90, 7, 0.3); closeStreet(w, bx, bz, 5, 90, 9, 0.3); }      // Doña María Coronel goes on behind its gates, to Gerona and to San Pedro
    w.ground('adoquin', -14.4, 15.4, 14.2, 18.4, 0.0); for (const x of [-7.3, 7.3]) w.blocker([1.6, 7, 0.5], [x, 3.5, 15.6], 0, { nav: false }); for (const [x, z] of [[-13.85, 17], [13.85, 16.8]]) { w.box('albero', [0.5, 7.2, 3], [x, 3.6, z]); w.box('teja', [0.8, 0.12, 3.2], [x, 7.26, z], 0, { collide: false }); }
    // where they come from: the door of the Baños, at the far end of Calle San Felipe
    const B = stand(w, 0, 61.4, ...at(40, 5), -24.05); wall(B, -1.6, 61.4, 1.6, 61.4, 7, { mat: 'piedraHumeda', t: 0.5, gaps: [{ c: 1.6, w: 1.7, h: 2.8 }] }); B.door('banos', K.door({ w: 1.7, h: 2.8, t: 0.5, frame: 'piedra', kind: 'iron' }), 0, 61.4, 180, { locked: true, script: true }); B.blocker([3.4, 7, 0.4], [0, 3.5, 61.7]);
    // the convent wall either side of the church, with the torno
    for (const s of [-1, 1]) { wall(w, s < 0 ? -13.6 : 7.7, 15.75, s < 0 ? -7.7 : 13.6, 15.75, 7.2, { mat: 'albero', t: 0.5 }); w.box('ladrillo', [6, 0.3, 0.66], [s * 10.6, 7.3, 15.75], 0, { collide: false }); w.box('teja', [6, 0.12, 0.9], [s * 10.6, 7.5, 15.75], 0, { collide: false }); }
    const tz = 16.02; w.box('piedra', [1.5, 0.16, 0.3], [10.2, 0.82, tz + 0.06], 0, { collide: false }); w.box('piedra', [1.5, 0.2, 0.2], [10.2, 2.0, tz], 0, { collide: false }); for (const s of [-1, 1]) w.box('piedra', [0.2, 1.3, 0.2], [10.2 + s * 0.65, 1.42, tz], 0, { collide: false }); w.box('negro', [1.1, 1.1, 0.04], [10.2, 1.42, tz - 0.0], 0, { collide: false });
    { const g = new THREE.Group(), cy = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 1.05, 20, 1, false, 0.5, Math.PI * 2 - 1.0), M.madera), sh = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.04, 20), M.maderaClara), top = sh.clone(); top.position.y = 0.5; sh.position.y = -0.02; g.add(cy, sh, top); g.name = 'torno'; g.userData.dynamic = true; g.traverse(o => o.userData.dynamic = true); const h = w.add(partOf([g]), 10.2, 15.86, 0, 1.42); H.torno = h.dyn('torno'); }
    tag(w, 'AVE MARÍA PURÍSIMA\nLlamar una vez. Con una basta.', 1.3, 0.4, 10.2, 2.42, tz + 0.1, 0, { bg: '#e9e2cf', fg: '#1d3a6a' }); w.add(P.farol({ kind: 'wall' }), 8.6, 16.02, 0, 3.0); w.sign('Calle Doña María Coronel', -9.6, 3.1, 16.06, 0); w.sign('Convento de Santa Inés', 11.9, 3.1, 16.06, 0);
    // the Office's post at the church door: nobody at the desk
    w.add(tune(U2.checkpoint(), 0.8, true), -5.4, 19.4, 0); tag(w, 'VUELVO EN DIEZ MINUTOS\nSevilla, a 9 de julio de 1834', 1.0, 0.34, -7.7, 1.02, 20.29, 14, { mano: 'bastarda' });
    w.point('paqui', 15.6, 26.4, 0, 178); { const s = stall(w, 'perdidos', 15.6, 25.6, 178, 4), k = s.anchor('keeper'); if (k) pt('paqui', k.x, k.z, 0, 178); }
    w.add(P.farol({ kind: 'post2' }), -8.8, 25.2, 0); w.add(P.farol({ kind: 'post' }), 5.2, 21.2, 0); w.add(P.farol({ kind: 'post' }), 22, 20, 0); w.add(P.farol({ kind: 'post' }), -23.6, 22.2, 0); w.add(U.fountain({ kind: 'patio' }), -16, 23, 0);
    [[9.2, 24.8], [-11.4, 25], [20.4, 25.4], [28, 20.2]].forEach(([x, z], i) => w.add(P.naranjo({ seed: 105 + i, h: 4.2 + (i % 3) * 0.35 }), x, z, i * 77));
    w.add(P.mesa({}), -4.6, 25.4); w.add(P.silla({ seed: 3 }), -5.4, 25.2, 80); w.add(P.silla({ seed: 5 }), -3.8, 25.7, -100); w.add(P.silla({ seed: 6 }), 11.6, 17.4, -20); w.add(P.maceta({ kind: 'floor', seed: 3 }), 7.9, 16.6); w.add(P.maceta({ kind: 'floor', seed: 6 }), 12.6, 16.6); clutter(w, -20.4, 25.4, { n: 3, seed: 4, kinds: ['caja', 'barril', 'cesta'], r: 0.8 }); clutter(w, 31.6, 24.6, { n: 3, seed: 6, kinds: ['caja', 'cesta'], r: 0.8 });
    w.shaft([-4, 23, 24]); w.shaft([-2, 23, 44]); w.shaft([-22, 23, -14], { r: 1.6 }); w.shaft([25, 23, 22.5]); w.sign('Calle Doña María Coronel', 3.4, 3.1, 27.0, 180);
    // the convent's sweet store, down the street: a door in the nuns' own wall
    const D = stand(w, 28.6, 27, ...at(-0.12, 27.05), 100.6); D.ground('adoquin', 28.2, 23.4, 33, 30.6, -0.002); wall(D, 28.8, 22.9, 28.8, 31.1, 6, { mat: 'albero', t: 0.4, gaps: [{ c: 4.1, w: 1.3, h: 2.5 }] }); D.door('dulces', K.door({ w: 1.3, h: 2.5, t: 0.4, kind: 'plank' }), 28.6, 27, -90, { locked: true, pins: 3, kind: 'bronce', title: 'La despensa de las monjas', duende: 4 });
    wall(D, 28.95, 25, 32.6, 25, 3.4, { mat: 'cal' }); wall(D, 28.95, 29, 32.6, 29, 3.4, { mat: 'cal' }); wall(D, 32.4, 25, 32.4, 29, 3.4, { mat: 'cal' }); D.box('madera', [3.6, 0.2, 4.4], [30.75, 3.4, 27]); D.lamp([30.6, 2.6, 27], { intensity: 0.8, range: 6 }); D.add(P.vela({ n: 4 }), 31.8, 28.4, 0); D.dyn(P.cesta({ seed: 5 }), 31.6, 25.8, 0, 0); D.dyn(P.caja({ seed: 7 }), 30.2, 28.3, 20, 0); D.dyn(P.caja({ seed: 8 }), 31.0, 28.2, 80, 0); D.pickup('duende', 31.4, 27, 0, { n: 2 }); w.pickup('tile', 32.4, 19, 0, { codex: 'tile_coronel', n: 3 });
    w.folk(5, -12, 19, 18, 25, {}); duende(-11.6, 18.2); duende(11.4, 26.2); duende(...at(28, 0)); orange(-6.6, 24); orange(4.6, 24.6); orange(-10.2, 23.8);

    // left of the church door, from where everybody who goes in is seen: the woman who brings the nuns their errands, and three whom she tells about
    pt('demandadera', -3.5, 16.55, 0, 28); pt('demEspe', -2.15, 17.0, 0, 250); pt('demCam', -3.9, 18.7, 1.55); pt('demMira', -3.2, 16.6, 1.1); pt('demBCam', 0.3, 19.0, 1.6); w.lamp([-3.0, 2.5, 17.5], { intensity: 0.5, range: 5 });
    pt('marques', 3.7, 20.0, 0, -120); pt('cruces', 2.4, 22.4, 0, -160); pt('abrigo', 5.4, 18.2, 0, -100); pt('demMarques', 3.7, 20.0, 1.25); pt('demCruces', 2.4, 22.4, 1.25); pt('demAbrigo', 5.4, 18.2, 1.2);
    w.add(P.caja({ seed: 12 }), -4.45, 16.4, 8); { const c = P.cesta({ seed: 9 }), g = new THREE.Mesh(new THREE.SphereGeometry(0.262, 16, 8, 0, 6.3, 0, 1.75), M.cal); g.scale.y = 0.86; g.position.y = 0.2; c.add(g); w.add(c, -4.45, 16.4, 20, 0.5); }

    // ===== the nave =====
    const nave = U2.nave(), T6 = [[1, 6], [1, 0], [-1, 6], [-1, -6]];
    carve(nave, (x, y, z, m) => { const a = Math.abs(x); if (m === M.albero && a > 7.7) return true; if (m === M.almagra && a > 7.3 && T6.some(([s, c]) => s * x > 0 && Math.abs(z - c) < 2.4)) return true;   // the painted back of the chapel hid the doorway: the wall below is the one that is seen
      if (y < -0.06) return false; if (m === M.cal || a < 6.02 || a > 7.95 || y < 0.045 || y > 4.5) return false; return T6.some(([s, c]) => s * x > 0 && Math.abs(z - c) < 1.68); });
    nave.userData.colliders = nave.userData.colliders.filter(c => { const [x, y, z] = c.pos, [sx, sy, sz] = c.size; if (sy < 0.32 && y < 0 && sx > 11) return false; if (Math.abs(x) > 6.7 && sy > 1) return !T6.some(([s, q]) => s * x > 0 && Math.abs(z - q) < 0.4); return true; });
    for (const c of nave.userData.colliders) if (Math.abs(c.pos[0] - 4.07) < 0.03 && c.size[0] < 0.1) c.nav = false; slope(w, 4.75, -6.08, 0, 2.2, 4.47, 5.44, 0, 0.2);
    tune(nave, 0.62); const nv = H.nave = w.add(nave, 0, 0, 0); H.slab = nv.dyn('slab');
    w.box('piedra', [0.5, 0.236, 1.9], [-6.25, 0.118, -5.9]); slope(w, -6.45, -5.9, -90, 2.1, 0.5, 0.95, 0, 0.06);   // a step from the presbytery down to the cloister door
    // the floor, with the crypt mouth left out of it and its steps
    const slab = (x0, z0, x1, z1) => w.blocker([x1 - x0, 0.3, z1 - z0], [(x0 + x1) / 2, -0.12, (z0 + z1) / 2]); slab(-6, 6.55, 6, 15.7); slab(-6, -15, 6, 5.45); slab(-6, 5.45, -0.8, 6.55); slab(0.8, 5.45, 6, 6.55);
    for (let i = 0; i < 7; i++) { const top = -0.25 - i * 0.27; w.blocker([0.24, 0.5, 1.1], [-0.8 + 0.115 + i * 0.23, top - 0.25, 6]); } for (const [sx, sz, x, z] of [[0.1, 1.2, 0.86, 6], [0.1, 1.2, -0.86, 6], [1.8, 0.1, 0, 5.4], [1.8, 0.1, 0, 6.6]]) w.blocker([sx, 2.3, sz], [x, -1.45, z], 0, { nav: false });
    w.door('iglesia', portal(w), 0, 14.86, 0, { locked: true, script: true, pins: 3, kind: 'bronce', title: 'El portón de Santa Inés', swing: 1.5, inward: false });
    for (const [s, zc] of T6) { w.box('almagra', [0.34, 6.2, 1.05], [s * 7.68, 3.1, zc - 1.225]); w.box('almagra', [0.34, 6.2, 1.05], [s * 7.68, 3.1, zc + 1.225]); w.box('almagra', [0.34, 3.7, 1.44], [s * 7.68, 4.35, zc]); }
    const chapelDoor = (id, s, z, o) => w.door(id, K.door({ w: 1.4, h: 2.5, t: 0.4, frame: 'piedra' }), s * 7.68, z, s > 0 ? -90 : 90, { script: true, ...o });
    chapelDoor('plomos', 1, 6, { locked: true, pins: 2, kind: 'hierro', title: 'La sala de los plomos' }); chapelDoor('fuelle', 1, 0, {}); chapelDoor('tubos', -1, 6, {}); chapelDoor('claustro', -1, -6, { locked: true, pins: 3, kind: 'bronce', title: 'La puerta del claustro' });
    for (const [t, s, z] of [['FLAUTADO', 1, 6], ['TROMPETA', 1, 0], ['NASARDOS', -1, 6], ['VOZ HUMANA', -1, -6]]) tag(w, t, 1.2, 0.26, s * 7.47, 3.0, z, -s * 90, { bg: '#c9b27a' });
    farola(w, -3.6, 12.6, 0, { k: 0.9 }); farola(w, 3.6, 12.6, 0, { k: 0.9 }); farola(w, -4.6, 0.2, 0, { k: 0.75 }); w.add(P.vela({ n: 7, seed: 2 }), 5.0, 9.4, -90); w.add(P.vela({ n: 6, seed: 4 }), -5.0, 9.2, 90); w.add(P.vela({ n: 6, seed: 6 }), 4.9, 3, -90); w.add(P.vela({ n: 5, seed: 7 }), -4.9, -3, 90);
    w.pickup('tile', -6.6, 12, 0.05, { codex: 'tile_becquer', n: 6 }); duende(6.5, 12.4, 0.05); duende(-6.5, -0.4, 0.05); duende(-3.4, -13, 0.55); orange(2.6, 14); 
    pt('nCam', 2.6, 13.4, 2.0); pt('nLook', 0, -12, 5.6); pt('puerta', 0, 17.6, 0, 180); pt('dentro', 0, 12.8, 0, 180); pt('altar', 0.4, -3.6, 0.03, 180); pt('pie', 4.7, -2.4, 0, 180); pt('cripta', 0, 7.5, 0, 180); pt('cripta2', -1.7, 7.0, 0, 120); pt('capE1', 6.4, 6, 0, 90); pt('capE2', 6.4, 0, 0, 90); pt('capW1', -6.4, 6, 0, -90); pt('capW2', -6.4, -6, 0, -90);

    // ===== the organ =====
    const org = H.organ = w.add(U2.organ({ w: 8.4, h: 7.6 }), 0, -13.85, 0, 4.5), seat = org.anchor('seat') ?? V(0, 5, -12.2); H.keys = org.dyn('keys');
    pt('maese', seat.x, seat.z, 4.5, 180); pt('lEspe', 1.35, seat.z + 0.75, 4.5, -135); pt('lMad', -1.3, seat.z + 1.0, 4.5, 140); pt('lTop', 4.4, -9.8, 4.5, -90); pt('lCam', -2.6, -9.5, 6.3); pt('lCam2', 2.7, -11.0, 6.0); pt('lCam3', 0.6, -9.4, 6.0); pt('tubos', 0.4, -12.9, 9.4);
    w.add(P.vela({ n: 5, seed: 8 }), -3.4, -12.3, 0, 4.5); w.add(P.vela({ n: 4, seed: 9 }), 3.6, -12.4, 0, 4.5); w.lamp([0, 6.6, -11.4], { intensity: 0.8, range: 7 });
    const sz = -12.86; w.box('maderaClara', [0.7, 0.86, 0.06], [2.5, 5.5, sz], 0, { collide: false }); w.box('bronce', [0.16, 0.22, 0.05], [2.72, 5.5, sz + 0.03], 0, { collide: false }); for (const y of [5.22, 5.78]) w.box('hierro', [0.62, 0.05, 0.04], [2.46, y, sz + 0.03], 0, { collide: false }); pt('secreto', 2.5, -12.1, 4.5, 180); pt('secretoLock', 2.72, sz + 0.1, 5.5); pt('sCam', 3.7, -11.1, 6.1); duende(-3.6, -10.2, 4.5);

    // ===== sala de los plomos: weights =====
    const passage = (x0, z0, x1, z1, h = 3.2, { y = 0, mat = 'cal' } = {}) => { w.ground('losa', x0 - 0.3, z0, x1 + 0.3, z1, y + 0.02); w.box('madera', [x1 - x0 + 0.3, 0.2, z1 - z0], [(x0 + x1) / 2, y + h + 0.1, (z0 + z1) / 2]); };
    passage(7.6, 4.6, 12, 7.4); wall(w, 7.5, 4.5, 12, 4.5, 3.4, { dado: 'azulejoA' }); wall(w, 7.5, 7.5, 12, 7.5, 3.4, { dado: 'azulejoA' }); wall(w, 12, 4.4, 12, 7.6, 3.4, { t: 0.24, gaps: [{ c: 1.6, w: 1.4, h: 2.5, bare: true }] }); fa(9.8, 4.66, 0, 2.5);
    const RP = 12.1 + 0.55 + 4, pw = U2.pipeRoom({ kind: 'weights' }), rename = (p, ...ns) => { for (const n of ns) { const c = p.getObjectByName(n); if (c) c.name = n.replace('bellows', 'fuelle'); } return p; }; tune(rename(pw, 'bellows', 'bellows2'), 0.8);
    const rp = H.plomos = w.add(pw, RP, 6, -90), plate = loc(rp, 0, 0.03, 0.7); H.fuelleP = rp.dyn('fuelle'); H.plate = plate;
    w.box('hierro', [1.96, 0.03, 1.96], [plate.x, 0.035, plate.z], 0, { collide: false }); w.box('bronce', [1.8, 0.03, 1.8], [plate.x, 0.045, plate.z], 0, { collide: false }); w.box('madera', [1.66, 0.03, 1.66], [plate.x, 0.055, plate.z], 0, { collide: false });
    H.pesas = PLOMOS.map((n, i) => { const [lx, lz] = [[-1.9, 2.7], [1.75, 2.9], [-2.2, -0.45], [2.2, -0.7]][i], s = [0.56, 0.64, 0.74, 0.8][i], hh = [0.5, 0.54, 0.6, 0.64][i], p = loc(rp, lx, 0.04, lz), g = new THREE.Group(), body = new THREE.Mesh(new THREE.BoxGeometry(s, hh - 0.06, s), M.hierro), rim = new THREE.Mesh(new THREE.BoxGeometry(s + 0.03, 0.05, s + 0.03), M.bronce), r2 = rim.clone(), ring = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.016, 6, 16), M.hierro); body.position.y = hh / 2; rim.position.y = 0.04; r2.position.y = hh - 0.04; ring.position.y = hh + 0.05; g.add(body, rim, r2, ring);
      for (let k = 0; k < 4; k++) { const q = label(String(n), 0.3, 0.3, { bg: '#cdb56c', tallado: { luz: 'rgba(255,240,190,.8)', hondo: 'rgba(40,26,6,.6)' } }); q.position.set(Math.sin(k * Math.PI / 2) * (s / 2 + 0.006), hh / 2, Math.cos(k * Math.PI / 2) * (s / 2 + 0.006)); q.rotation.y = k * Math.PI / 2; g.add(q); } const top = label(String(n), 0.3, 0.3, { bg: '#cdb56c', tallado: { luz: 'rgba(255,240,190,.8)', hondo: 'rgba(40,26,6,.6)' } }); top.rotation.x = -Math.PI / 2; top.rotation.z = -Math.PI / 2; top.position.set(0, hh + 0.002, s * 0.0); g.add(top); ring.visible = false;
      g.userData.body = { shape: 'box', size: [s, hh, s], mass: 7 + n * 0.7, friction: 0.08, restitution: 0.02 }; w.dyn(g, p.x, p.z, 0, 0.05, { kind: 'pesa' }); return { n, l: w.loose[w.loose.length - 1], home: V(p.x, 0.05 + hh / 2, p.z) }; });
    tag(w, 'EL FUELLE PIDE TRECE\nni más ni menos', 1.8, 0.5, ...loc(rp, 0, 3.0, -2.95).toArray(), -90, { mano: 'brocha' }); const seal = (h, name, x, y, z, rot, k = 0.62) => { const s = w.add(borrow(w, 'seal', 'seal', name, k), 0, 0, 0), p = h ? loc(h, x, y, z) : V(x, y, z), o = s.dyn(name); o.position.copy(p); o.rotation.y = rot * RAD; return o; };
    H.seals = [seal(rp, 'sello1', 0, 1.7, -2.72, -90)]; { const p = rp.anchor('wheel'); pt('pRueda', p.x - 0.9, p.z, 0, 90); H.ruedaP = p; } { const p = loc(rp, -3.0, 0, 3.2); pt('pPalanca', p.x, p.z, 0.03); w.box('madera', [0.1, 1.2, 0.1], [p.x, 0.6, p.z], 0, { collide: false }); w.box('bronce', [0.34, 0.08, 0.08], [p.x, 1.2, p.z], 0, { collide: false }); }
    { const c = loc(rp, 0, 0, 3); pt('pIn', c.x, c.z, 0.03, 90); const q = loc(rp, 2.9, 2.5, 3.3); pt('pCam', q.x, q.z, q.y); const m = loc(rp, 2.9, 0, 3.2); pt('pMad', m.x, m.z, 0.03, 90); } duende(...(p => [p.x, p.z])(loc(rp, 3.2, 0, 2.6)), 0.03);

    // ===== pasillo and sala del fuelle: wind =====
    passage(7.9, -2.2, 10.4, 1.4); const cw = { dado: 'azulejoB' }; w.box('losa', [2.9, 0.5, 6.0], [9.15, WIND_Y - 0.23, -9.35]); w.box('madera', [2.9, 0.2, 10.4], [9.15, WIND_Y + 3.4, -7.3]); w.box('cal', [2.9, 2.6, 0.2], [9.15, 4.5, -2.1], 0, { nav: false });
    wall(w, 7.86, 1.5, 7.86, -12.3, 6, { ...cw, gaps: [{ c: 1.5, w: 1.4, h: 2.5, bare: true }], t: 0.1 }); wall(w, 7.7, 1.5, 10.6, 1.5, 3.4, cw); wall(w, 7.7, -12.3, 10.6, -12.3, 6, cw);
    wall(w, 10.5, 1.5, 10.5, -7.7, 6, { ...cw, t: 0.2 }); wall(w, 10.5, -10.3, 10.5, -12.3, 6, { ...cw, t: 0.2 }); w.box('cal', [0.2, WIND_Y, 2.6], [10.5, WIND_Y / 2, -9]); wall(w, 10.5, -7.7, 10.5, -10.3, 3.62, { y: WIND_Y, t: 0.2, dado: 'azulejoB', gaps: [{ c: 1.3, w: 1.4, h: 2.5 }] });
    w.add(K.stairs({ w: 2.5, steps: 14, rise: 0.17, run: 0.3, mat: 'barro', sides: false }), 9.15, -4.3, 0); slope(w, 9.15, -4.3, 0, 2.5, WIND_Y, 4.2); fa(7.94, -7.4, 90, WIND_Y + 2.4); fa(10.38, -0.6, -90, 2.6);
    for (const [s, p] of [[[0.5, 0.5, 11], [8.2, 5.2, -6.4]], [[0.5, 4.0, 0.5], [8.2, 3.2, 1.05]]]) w.box('maderaClara', s, p, 0, { collide: false }); for (let i = 0; i < 6; i++) w.box('hierro', [0.54, 0.54, 0.07], [8.2, 5.2, 0.4 - i * 2], 0, { collide: false }); w.box('hierro', [1.5, 1.0, 0.1], [9.2, 1.25, 1.33], 0, { collide: false }); w.box('maderaClara', [2.2, 0.5, 0.4], [9.1, 2.1, 1.15], 0, { collide: false });
    { const h = w.add(borrow(w, 'wind', 'wheel', 'llave', 1.5), 9.55, 1.12, 180, 1.2); H.llave = h.dyn('llave'); H.seals.push(seal(null, 'sello2', 8.5, 1.3, 1.24, 180, 0.6)); pt('llave', 9.55, 0.5, 0.02, 0); w.box('piedra', [0.7, 0.05, 0.7], [9.55, 0.03, 0.5], 0, { collide: false }); }
    const pv = U2.pipeRoom({ kind: 'wind', w: 9, d: 9 }), RV = 10.65 + 0.55 + 4.5; tune(rename(pv, 'bellows'), 0.8); const rv = H.fuelle = w.add(pv, RV, -9, -90, WIND_Y); H.fuelleV = rv.dyn('fuelle'); H.palanca = rv.dyn('lever');
    { const l = rv.anchor('lever'); pt('vPalanca', l.x, l.z, WIND_Y + 0.03, 90); const i = loc(rv, 0, 0, 3.2); pt('vIn', i.x, i.z, WIND_Y + 0.03, 90); const c = loc(rv, 2.8, 2.7, 3.0); pt('vCam', 14.4, -9.6, 4.3); const m = loc(rv, 0.7, 0, -0.7); pt('vMad', m.x, m.z, WIND_Y + 0.03, 60); const d = loc(rv, 3.6, 0, 3.6); duende(d.x, d.z, WIND_Y); const o = loc(rv, -3.6, 0, 3.4); w.dyn(P.caja({ seed: 3 }), o.x, o.z, 10, WIND_Y + 0.04); const o2 = loc(rv, -3.0, 0, 3.7); w.dyn(P.barril(), o2.x, o2.z, 0, WIND_Y + 0.04); }
    pt('pasillo', 9.1, 0, 0.02, 0); pt('escalon', 9.15, -7.6, WIND_Y + 0.02, 180); duende(8.4, -11.8, WIND_Y);
    // the blind end of the passage: a grille with the organ's bellows breathing behind it, and the daughter of Maese Pérez cleaning it
    { const Y = WIND_Y + 1.42, look = { collide: false }, g = new THREE.Group(), rib = (m, h, y, d) => { const o = new THREE.Mesh(new THREE.BoxGeometry(0.1, h, d), m); o.position.set(0, y, 0); o.userData.dynamic = true; g.add(o); };
      w.box('negro', [0.02, 1.1, 1.3], [10.385, Y, -11.3], 0, look); for (let i = 0; i < 7; i++) { rib(M.madera, 0.035, 0.07 + i * 0.13, 1.12); if (i < 6) rib(M.tela, 0.09, 0.135 + i * 0.13, 1.0); } g.name = 'fuelleR'; g.userData.dynamic = true; H.fuelleR = w.add(partOf([g]), 10.32, -11.3, 0, Y - 0.48).dyn('fuelleR');
      for (const s of [-1, 1]) { w.box('piedra', [0.3, 1.36, 0.14], [10.27, Y, -11.3 + s * 0.69], 0, look); w.box('piedra', [0.34, 0.14, 1.52], [10.25, Y + s * 0.61, -11.3], 0, look); } for (let i = 0; i < 8; i++) w.box('hierro', [0.024, 1.1, 0.024], [10.17, Y, -11.3 - 0.54 + i * 0.154], 0, look); for (const y of [-0.28, 0.28]) w.box('hierro', [0.03, 0.03, 1.24], [10.17, Y + y, -11.3], 0, look);
      w.add(P.vela({ n: 3, seed: 3 }), 10.05, -10.3, 0, WIND_Y); w.lamp([9.3, WIND_Y + 2.0, -10.7], { intensity: 0.6, range: 4.5 }); w.lamp([10.0, Y + 0.1, -11.3], { intensity: 0.25, range: 1.6 });
      pt('novicia', 9.62, -11.2, WIND_Y + 0.02, 90); pt('novEspe', 8.75, -10.35, WIND_Y + 0.02, 135); pt('novCam', 8.25, -9.5, WIND_Y + 1.6); pt('novMira', 9.85, -11.2, WIND_Y + 1.25); }

    // ===== sala de los tubos: dark, and three lanterns that open and shut =====
    passage(-12, 4.6, -7.6, 7.4); wall(w, -12, 4.5, -7.5, 4.5, 3.4, { dado: 'azulejoA' }); wall(w, -12, 7.5, -7.5, 7.5, 3.4, { dado: 'azulejoA' }); wall(w, -12, 4.4, -12, 7.6, 3.4, { t: 0.24, gaps: [{ c: 1.6, w: 1.4, h: 2.5, bare: true }] }); fa(-9.8, 4.66, 0, 2.5);
    const pt2 = U2.pipeRoom({ kind: 'pipes', w: 11, d: 11 }); tune(pt2, 0); pt2.traverse(o => { if (o.isMesh && o.material === M.llama) o.visible = false; });
    const rt = H.tubos = w.add(pt2, -12.15 - 0.55 - 5.5, 6, 90); w.lamp(loc(rt, 0, 2.2, 5.0).toArray(), { color: 0x9db8ff, intensity: 0.35, range: 5 });
    const haz = m => { m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vHn, vHv; varying float vHy;').replace('#include <project_vertex>', '#include <project_vertex>\nvHn = normalMatrix * normal; vHv = -mvPosition.xyz; vHy = position.y;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vHn, vHv; varying float vHy;').replace('#include <opaque_fragment>', 'float hf = abs(dot(normalize(vHn), normalize(vHv))); diffuseColor.a *= hf * hf * mix(0.25, 1.0, smoothstep(-3.85, -0.1, vHy)) * smoothstep(0.4, 2.2, length(vHv));\n#include <opaque_fragment>'); }; return m; };   // light in dusty air: no hard edge, thinner as it falls, nothing right before the lens
    const charco = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), q = x.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, '#fff'); q.addColorStop(0.72, '#ddd'); q.addColorStop(0.9, '#777'); q.addColorStop(1, '#000'); x.fillStyle = q; x.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })();
    H.ojos = [[0, 1.1, 3.1], [0, -2.15, 3.1], [0.4, -4.85, 2.9]].map(([lx, lz, half]) => {
      const p = loc(rt, lx, 3.9, lz), g = new THREE.Group(), col = new THREE.Color(0.75, 0.8, 0.95), add = (geo, k) => { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: k, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false })); m.renderOrder = 4; g.add(m); return m; };
      const c = add(new THREE.CylinderGeometry(0.12, 1, 3.8, 24, 1, true).translate(0, -1.95, 0), 0.1), d = add(new THREE.CircleGeometry(1, 32).rotateX(-Math.PI / 2).translate(0, -3.82, 0), 0.32); haz(c.material); d.material.map = charco; for (const m of [c, d]) m.scale.set(lz < -4 ? 0.62 : 1.0, 1, half); g.position.copy(p); w.root.add(g);   // long along the walk (local x is world -z)
      w.box('hierro', [0.36, 0.06, 0.36], [p.x, p.y + 0.42, p.z], 0, { collide: false }); w.box('hierro', [0.02, 2.6, 0.02], [p.x, p.y + 1.7, p.z], 0, { collide: false }); const head = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.4, 0.26), new THREE.MeshStandardMaterial({ color: 0x222226, emissive: 0xf4f7ff, emissiveIntensity: 0, roughness: 0.5 })); head.position.copy(p).y += 0.2; w.root.add(head);
      const lamp = w.lamp([p.x, p.y - 1.2, p.z], { color: COLD, intensity: 0, range: 6 }); return { g, head, lamp, pos: p, half, on: false }; });
    { const q = (n, lx, lz, yaw = 0, y = 0.03) => { const p = loc(rt, lx, y, lz); pt(n, p.x, p.z, p.y, yaw); }; q('tIn', 0, 4.9, -90); q('t0', 4.75, 4.3, -90); q('t0b', 4.75, 1.2); q('t1', -4.75, 1.1); q('t1b', -4.75, -2.1); q('t2', 4.75, -2.1); q('t2b', 4.75, -4.85); q('tValvula', 0.6, -4.75, -90); q('tCam', -4.6, 1.4, 0, 2.6); q('tLook', 3, 1.0, 0, 0.8); q('tPal', -4.3, -4.85, -90); const s = loc(rt, 0.6, 1.5, -5.05); H.seals.push(seal(null, 'sello3', s.x, s.y, s.z, 90, 0.5)); const d = loc(rt, -4.9, 0, 4.9); duende(d.x, d.z, 0.03); const d2 = loc(rt, -4.9, 0, -4.9); duende(d2.x, d2.z, 0.03, 2); }

    // ===== the cloister: x -34..-11, z -26..-2 =====
    passage(-11, -7.4, -7.6, -4.6); wall(w, -11, -7.5, -7.5, -7.5, 3.4, { dado: 'azulejoC' }); wall(w, -11, -4.5, -7.5, -4.5, 3.4, { dado: 'azulejoC' });
    const X0 = -34, X1 = -11, Z0 = -26, Z1 = -2, cx = -22.5, cz = -14, g = 3.3, gx0 = X0 + g, gx1 = X1 - g, gz0 = Z0 + g, gz1 = Z1 - g; w.ground('losa', X0 - 0.3, Z0 - 0.3, X1 + 0.3, gz0 + 0.3); w.ground('losa', X0 - 0.3, gz1 - 0.3, X1 + 0.3, Z1 + 0.3); w.ground('losa', X0 - 0.3, gz0 + 0.3, gx0 + 0.3, gz1 - 0.3); w.ground('losa', gx1 - 0.3, gz0 + 0.3, X1 + 0.3, gz1 - 0.3); w.ground('tierra', gx0 + 0.3, gz0 + 0.3, gx1 - 0.3, gz1 - 0.3, -0.02);
    w.box('ladrillo', [1.5, 0.06, gz1 - gz0], [cx, 0.0, cz], 0, { collide: false }); w.box('ladrillo', [gx1 - gx0, 0.06, 1.5], [cx, 0.0, cz], 0, { collide: false });
    const cl = { dado: 'azulejoC', t: 0.3 }, ch = 6.4; wall(w, X0, Z0, X1, Z0, ch, { ...cl, gaps: [{ c: 11.5, w: 1.4, h: 2.5 }] }); wall(w, X1, Z1, X0, Z1, ch, cl); wall(w, X0, Z1, X0, Z0, ch, cl); wall(w, X1, Z0, X1, Z1, ch, { ...cl, gaps: [{ c: 20, w: 2.0, h: 2.7 }] });
    const ar = (x, z, rot, L) => w.add(U.arcade({ bays: 5, span: L / 5, h: 3.5, kind: 'round', mat: 'cal' }), x, z, rot); ar(cx, gz0, 0, gx1 - gx0); ar(cx, gz1, 180, gx1 - gx0); ar(gx0, cz, 90, gz1 - gz0); ar(gx1, cz, -90, gz1 - gz0);
    for (const [x, z] of [[gx0, gz0], [gx1, gz0], [gx0, gz1], [gx1, gz1]]) { w.box('ladrillo', [0.7, 4.4, 0.7], [x, 2.2, z]); w.box('piedra', [0.84, 0.3, 0.84], [x, 0.15, z], 0, { collide: false }); w.box('piedra', [0.92, 0.44, 0.92], [x, 1.98, z], 0, { collide: false }); }   // the impost where the arches of both walks come down
    const roof = (x, z, L, rot) => { const a = 0.24; w.box('madera', [L, 0.1, g + 0.9], [x, 4.92, z], rot, { tilt: [a, 0], nav: false }); w.box('teja', [L + 0.3, 0.1, g + 1.2], [x, 5.06, z], rot, { tilt: [a, 0], collide: false }); }; roof(cx, Z0 + g / 2 + 0.1, X1 - X0, 0); roof(cx, Z1 - g / 2 - 0.1, X1 - X0, 180); roof(X0 + g / 2 + 0.1, cz, Z1 - Z0, 90); roof(X1 - g / 2 - 0.1, cz, Z1 - Z0, -90);
    w.add(U.well(), cx, cz, 0); w.blocker([1.7, 0.85, 1.7], [cx, 0.42, cz]); for (const [x, z, s] of [[-27.2, -18.6, 1], [-17.8, -18.4, 2], [-27.4, -9.4, 3], [-17.6, -9.6, 4], [-27.6, -14.6, 6], [-19, -14.8, 8]]) w.add(P.naranjo({ seed: 60 + s, h: 4 + s * 0.12 }), x, z, s * 50, -0.02);
    for (const [x, z] of [[-26, -17], [-18.8, -17.4], [-26.4, -10.6], [-18.6, -8.6], [-28.6, -13.6], [-16.6, -12.2]]) orange(x, z, 0); for (const [x, z, s] of [[-29.8, -6.4, 4], [-15.2, -6.4, 7], [-29.8, -21.6, 9], [-15.2, -21.6, 11]]) w.add(P.maceta({ kind: 'floor', seed: s }), x, z);
    // the Office's lanterns: one by the voice room, the rest far round the walk. Between them, and under the trees, it is dark
    farola(w, -19.4, -25.2, 0, { k: 1.0, range: 7 }); farola(w, -33.2, -14, 0, { k: 0.9, range: 6.5 }); farola(w, -12, -19.6, 0, { k: 0.9, range: 6.5 }); farola(w, -26, -2.8, 0, { k: 0.9, range: 6.5 }); w.lamp([-9.4, 2.6, -6], { intensity: 0.6, range: 4 }); w.add(P.vela({ n: 3 }), -8.3, -4.9, 0);
    for (const [x, z] of [[-14.6, -14], [-30.4, -10.5]]) for (const y of [0, 1]) if (fine()) w.add(cajon(M, 1.0, 0.68, 0.9, 1 + y * 2), x, z, x * 3 + y * 11, 0.01 + y * 0.71); else w.box('madera', [1.0, 0.7, 0.9], [x, 0.36 + y * 0.71, z], x * 3 + y * 11);
    for (const [n, x, z] of [['cE0', -12.6, -6], ['cSE', -12.65, -3.7], ['cE', -12.65, -14], ['cNE', -12.65, -24.3], ['cN', -22.5, -24.2], ['cNW', -32.3, -24.3], ['cW', -32.3, -14], ['cSW', -32.3, -3.7], ['cS', -22.5, -3.7], ['cJardin', -20.6, -11.8]]) pt(n, x, z); pt('cIn', -9.6, -6, 0.02, -90); pt('cCam', -11.9, -5.2, 2.6); pt('cLook', -24, -18, 1.2); duende(-33.2, -3, 0); duende(-22.6, -11.2, 0); duende(-13.6, -25.4, 0);
    // in the far corner of the walk, doña María Coronel by her door: walnut, three plates, and no keyhole
    { const z0 = -23.7, look = { collide: false }, nogal = M.madera.clone(); nogal.color.multiplyScalar(0.62); nogal.name = 'nogal'; for (const s of [-1, 1]) w.box('piedra', [0.2, 1.95, 0.2], [-11.2, 0.97, z0 + s * 0.56], 0, look); w.box('piedra', [0.22, 0.24, 1.4], [-11.2, 2.05, z0], 0, look); w.box('piedra', [0.42, 0.1, 1.3], [-11.34, 0.05, z0], 0, look);
      for (let i = 0; i < 4; i++) w.box(nogal, [0.07, 1.84, 0.225], [-11.24, 1.0, z0 - 0.345 + i * 0.23], 0, look); for (const y of [0.55, 1.05, 1.55]) { w.box('hierro', [0.03, 0.15, 0.4], [-11.285, y, z0 + 0.2], 0, look); for (const k of [-0.15, 0.15]) w.box('bronce', [0.03, 0.035, 0.035], [-11.3, y, z0 + 0.2 + k], 45, look); }
      w.add(P.silla({ seed: 8 }), -11.72, -24.85, -72); w.add(P.vela({ n: 4, seed: 9 }), -11.5, -25.6, 30); w.lamp([-12.2, 2.0, -24.3], { intensity: 0.6, range: 5 });
      pt('coronel', -11.72, -24.85, 0, -72); pt('coroEspe', -13.0, -23.75, 0, 130); pt('coroCam', -14.5, -25.1, 1.45); pt('coroMira', -11.5, -24.25, 0.95); pt('coroBCam', -13.2, -23.0, 1.45); pt('coroPuerta', -11.2, z0, 1.05); }

    w.door('voz', K.door({ w: 1.4, h: 2.5, t: 0.4, frame: 'piedra', kind: 'iron' }), cx, Z0, 0, { script: true, locked: true, pins: 3, kind: 'plata', title: 'La sala de la voz', inward: false });

    // ===== sala de la voz: the sealed valve =====
    const ps = U2.pipeRoom({ kind: 'seal', w: 9, d: 9 }); rename(ps, 'bellows'); tune(ps, 0.7, true); const rs = H.voz = w.add(ps, cx, Z0 - 0.15 - 0.55 - 4.5, 0); H.seals.push(rs.dyn('seal')); H.ruedaS = rs.dyn('wheel');
    pt('sIn', cx, rs.z + 3.2, 0.03, 180); pt('sTask', cx, rs.z - 1.8, 0.03, 180); pt('sMad', cx - 1.5, rs.z - 0.3, 0.03, 160); pt('sOrt', cx, rs.z + 3.6, 0.03, 180); pt('sCam1', cx + 2.6, rs.z + 1.6, 2.2); pt('sSello', cx, rs.z - 3.2, 1.7); pt('sCam2', cx - 0.7, rs.z - 2.5, 1.7); pt('sCam3', cx + 0.6, rs.z - 1.4, 1.75); duende(cx + 3.2, rs.z + 3.8, 0.03);

    // ===== police order: a notice on each stop's door and white tape across it, to be torn once =====
    const cinta = (id, x, y, z, rot, wide) => { const g = new THREE.Group(); for (const [t, dy] of [[0.16, 0.25], [-0.13, -0.3]]) for (const f of [0, Math.PI]) { const m = label('SANTO OFICIO · NO PASAR · SANTO OFICIO', wide, 0.13, { bg: '#f1efe6', fg: '#173a2a', mano: 'plantilla', marca: false }); m.rotation.set(0, f, f ? -t : t); m.position.set(0, dy, f ? -0.008 : 0.008); g.add(m); } g.position.set(x, y, z); g.rotation.y = rot * RAD; w.root.add(g); (H.cintas ??= {})[id] = g; }, PR = 'PRECINTAO POR EL\nSANTO OFICIO\nReunión no autorizá', ed = { bg: '#efe8d2', fg: '#1b1b1b' };
    for (const [id, s, z] of [['plomos', 1, 6], ['fuelle', 1, 0], ['tubos', -1, 6], ['claustro', -1, -6]]) { cinta(id, s * 7.32, 1.35, z, -s * 90, 1.62); tag(w, PR, 0.56, 0.42, s * 7.48, 1.75, z + 1.02, -s * 90, ed); }
    tag(w, PR, 0.7, 0.52, cx + 1.25, 1.7, Z0 + 0.19, 0, ed); { const o = U2.cordon?.({ len: 4 }); if (o) w.add(o, -9.6, 17.6, 0); const b = U2.buzon?.(); if (b) w.add(b, -11.6, 16.5, 0); const f = U2.patrolChair?.(); if (f) w.add(f, -10.4, 21.6, 60); }
    { const o = U2.wanted?.({ stage: 3 }); if (o) w.add(o, 2.35, 15.7, 0, 1.7); else tag(w, 'SE BUSCA\nCERRAJERA', 0.7, 0.9, 2.3, 1.7, 15.68, 0, { ...ed, mano: 'bodega' }); pt('cartel', 2.35, 17.2, 0, 180); pt('cartelP', 2.35, 15.8, 1.7); pt('carCam', 3.3, 17.5, 1.75); }
    // the alarm of the Office's lanterns, red and white by turns, for when they come: outside the door and against the high windows
    H.alarma = [[-0.6, 3.2, 16.6], [0.6, 3.2, 16.6], [-5.2, 8.6, 9], [5.2, 8.6, 9], [5.2, 8.6, -3], [-5.2, 8.6, -3]].map((p, i) => w.lamp(p, { color: i % 2 ? COLD : 0xff2a18, intensity: 0, range: 14 }));

    // ===== the crypt of the Llavisés: x -4.6..4.6, z -4..13, under the nave =====
    w.ground('losa', -5, -4.4, 5, 16.6, CR); const cm = { y: CR, mat: 'piedraHumeda', t: 0.4 }; wall(w, -4.8, -4.2, -4.8, 13, 3.2, cm); wall(w, 4.8, 13, 4.8, -4.2, 3.2, cm); wall(w, -4.8, -4.2, 4.8, -4.2, 8, { ...cm, gaps: [{ c: 1.9, w: 1.4, h: 2.5 }] }); wall(w, 4.8, 13, -4.8, 13, 8, { ...cm, gaps: [{ c: 4.8, w: 2.0, h: 2.8 }] });
    barrel(w, -4.6, -4, 4.6, 12.8, CR + 3.1); wall(w, -1.1, 13, -1.1, 18, 6.5, cm); wall(w, 1.1, 18, 1.1, 13, 6.5, cm); w.add(K.stairs({ w: 1.9, steps: 14, rise: 0.22, run: 0.26, mat: 'piedraHumeda', sides: false }), 0, 15.6, 180, CR); w.box('piedraHumeda', [2.4, 0.4, 5], [0, CR + 6.4, 15.6], 0, { nav: false }); w.box('piedraHumeda', [2.4, 6.5, 0.4], [0, CR + 3.2, 17.7]);
    const PUERTAS = ['CARNE', 'CARMONA', 'OSARIO', 'SOL', 'JEREZ', 'ARENAL', 'TRIANA', 'SAN JUAN', 'BARQUETA', 'CÓRDOBA', 'CARBÓN', 'MACARENA']; H.nichos = PUERTAS.map((n, i) => { const s = i % 2 ? 1 : -1, z = 10.6 - Math.floor(i / 2) * 2.62, h = w.add(U.niche({ w: 1.5, h: 1.9, mat: 'piedra' }), s * 4.2, z, -s * 90, CR), p = h.anchor('seat'); tag(w, n, 1.1, 0.24, s * 3.68, CR + 0.36, z, -s * 90, { bg: '#b9b2a0' });
      w.box('madera', [0.42, 0.5, 0.62], [p.x - s * 0.05, p.y + 0.26, p.z], 0, { collide: false }); w.box('bronce', [0.44, 0.05, 0.64], [p.x - s * 0.05, p.y + 0.52, p.z], 0, { collide: false }); w.box('bronce', [0.03, 0.14, 0.1], [p.x - s * 0.27, p.y + 0.28, p.z], 0, { collide: false }); if (i % 3 === 0) w.add(P.vela({ n: 3, seed: i }), p.x + s * 0.05, p.z + 0.5, 0, p.y); const q = pt('n' + i, s * 3.2, z, CR, s * 90); return { n, pos: V(p.x - s * 0.3, p.y + 0.3, p.z), at: q, s }; });
    w.add(U.niche({ w: 1.6, h: 2.2, mat: 'piedra' }), 1.4, -3.75, 0, CR); tag(w, 'PUERTA REAL', 1.2, 0.24, 1.4, CR + 0.36, -3.24, 0, { bg: '#b9b2a0' }); w.lamp([1.4, CR + 2.6, -2.9], { color: 0x9db8ff, intensity: 0.7, range: 5 }); pt('nReal', 1.4, -2.2, CR, 180); pt('nRealL', 1.4, -3.7, CR + 1.6);
    for (const [x, z] of [[0, 9.4], [0, 4.2], [0, -1]]) w.add(P.farol({ kind: 'hanging' }), x, z, 0, CR + 4.6); w.box('piedra', [0.72, 0.5, 0.72], [0, CR + 0.25, 3.2], 0); w.box('piedra', [0.9, 0.16, 0.9], [0, CR + 0.08, 3.2], 0, { collide: false }); w.box('piedra', [0.88, 0.14, 0.88], [0, CR + 0.45, 3.2], 0, { collide: false });
    { // the horn: spun bronze with a rolled lip and two rings, thin, open above
      const o = [[0.2, 0], [0.225, 0.015], [0.215, 0.05], [0.165, 0.075], [0.16, 0.14], [0.178, 0.152], [0.178, 0.178], [0.163, 0.19], [0.175, 0.34], [0.205, 0.52], [0.25, 0.68], [0.268, 0.69], [0.27, 0.715], [0.262, 0.725], [0.31, 0.84], [0.385, 0.95], [0.425, 0.985], [0.437, 1.0], [0.432, 1.014], [0.415, 1.014], [0.37, 0.965], [0.3, 0.85], [0.24, 0.68], [0.195, 0.52], [0.165, 0.34], [0.15, 0.16], [0.0, 0.15]];
      const c = new THREE.Mesh(new THREE.LatheGeometry(o.map(p => new THREE.Vector2(...p)), fine() ? 48 : 20), M.bronce); c.position.set(0, CR + 0.52, 3.2); c.castShadow = c.receiveShadow = true; w.root.add(c); } w.blocker([0.7, 1.6, 0.7], [0, CR + 0.8, 3.2]); pt('bocina', 0, 4.4, CR, 180); pt('bocinaP', 0, 3.2, CR + 1.3);
    pt('crIn', 0, 12.2, CR, 180); pt('crMad', 1.0, 11.6, CR, 180); pt('crUp', 0, 13.2, CR, 0); pt('crCam', 3.0, 11.6, CR + 2.6); pt('crLook', -0.6, -3, CR + 1.6); duende(-3.4, -3.0, CR); duende(3.4, -3.2, CR);
    w.door('rio', K.door({ w: 1.4, h: 2.5, t: 0.4, frame: 'piedra', kind: 'iron' }), -2.9, -4.2, 0, { y: CR, script: true, locked: true, pins: 4, kind: 'bronce', title: 'La puerta del río' }); pt('rioP', -2.9, -3.2, CR, 180);

    // ===== down to the buried river =====
    w.ground('piedraHumeda', -4.1, -5.2, -1.7, -4.0, CR); w.add(K.stairs({ w: 2.2, steps: 16, rise: 0.19, run: 0.32, mat: 'piedraHumeda', sides: false }), -2.9, -7.7, 180, RIO); slope(w, -2.9, -7.7, 180, 2.2, 3.04, 5.12, RIO, 0.12); const cr = { y: RIO, mat: 'piedraHumeda', t: 0.4 }; wall(w, -4.2, -11, -4.2, -4.3, 7.6, cr); wall(w, -1.6, -4.3, -1.6, -11, 7.6, cr); w.box('piedraHumeda', [3, 0.4, 7], [-2.9, CR + 4.2, -7.6], 0, { nav: false }); w.lamp([-2.9, CR + 1.6, -8.2], { color: 0x9db8ff, intensity: 0.8, range: 7 });
    w.ground('adoquin', -13, -15.2, 9, -10.2, RIO); w.box('piedra', [22, 0.3, 0.6], [-2, RIO - 0.12, -15.1], 0, { collide: false }); w.ground('tierra', -13, -29, 9, -15.2, RIO - 1.7); w.blocker([22, 1.2, 0.2], [-2, RIO + 0.5, -15.3], 0, { nav: false }); w.water(-13, -29, 9, -15.25, RIO - 0.5, { reflect: true });
    wall(w, -13, -10.9, -4.2, -10.9, 7.6, cr); wall(w, -1.6, -10.9, 9, -10.9, 7.6, cr); wall(w, -13, -29, -13, -10.6, 9, cr); wall(w, 9, -10.6, 9, -29, 9, cr); wall(w, 9, -29, -13, -29, 9, cr); w.box('piedraHumeda', [3, 4, 0.4], [-2.9, RIO + 5.2, -10.9], 0, { nav: false }); w.box('piedraHumeda', [22.4, 0.4, 18.6], [-2, RIO + 7.4, -19.8], 0, { nav: false });
    for (let i = 0; i < 4; i++) w.add(U.arch({ span: 5, h: 5.6, depth: 0.9, kind: 'round', mat: 'piedra' }), -10.3 + i * 5.6, -20.5, 0, RIO - 1.6); w.lamp([-9, RIO + 4, -18], { color: 0x9db8ff, intensity: 1.5, range: 13 }); w.lamp([5, RIO + 4, -22], { color: 0x9db8ff, intensity: 1.2, range: 12 }); w.add(P.farol({ kind: 'post' }), -6.8, -11.9, 0, RIO); w.dyn(P.barril(), -8.6, -11.8, 0, RIO); w.dyn(P.caja({ seed: 2 }), 1.6, -11.8, 30, RIO); w.sign('A Triana', -4.9, RIO + 2.2, -11.13, 180);
    pt('rio', -2.9, -12.6, RIO, 180); pt('rioFin', -8.8, -13.2, RIO, -90); pt('rioCam', -6.2, -14.6, RIO + 1.8); pt('rioLook', -2.9, -11, RIO + 1.4); pt('rioCam2', 3.2, -12.4, RIO + 1.9); pt('rioMad', -4.3, -12.8, RIO, 180);

    // officers at the door; the street; the ones who have been waiting for the Mass
    pt('oA', -0.7, 13.4, 0.03, 180); pt('oB', 0.8, 13.6, 0.03, 180); pt('oC', 0, 14.2, 0.03, 180);
    B.point('start', 0, 58.4, 0, 180); B.point('sMadeja', 0.65, 59.7, 0, 180); B.point('gig0', -0.45, 60.2, 0, 180); pt('gig1', -3.4, 22.6, 0, 150); pt('plaza', 0, 27.4, 0, 180); pt('plaCam', 0.8, 26.9, 1.8); pt('plaLook', 0, 15, 5.2); pt('torno', 10.2, 17.3, 0, 180); pt('tornoP', 10.2, 16.2, 1.45); pt('torCam', 8.2, 18.6, 1.8); pt('madTorno', 11.4, 17.9, 0, 200); pt('fuera', 1.0, 18.8, 0, 180); B.point('calleCam', 0.75, 54.4, 1.5);
    pt('gente1', -2.6, 9.7, 0.03, 180); pt('gente2', 2.9, 8.1, 0.03, 180); pt('gente3', -3.2, 4.0, 0.03, 180); pt('gente4', -1.75, 11.2, 0.03, 160);
  },
};
