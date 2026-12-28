// La Puerta Real of Below: the greatest of the thirteen lost gates, at the end of a processional way. Midnight of the eve.
//   South (z 40) to north (z -48): the way between dark houses, the ranks of the Office with their cold lanterns, a flight of steps
//   the whole width of the place, the esplanade and the gate in its wall. West: a terrace where Maese Pérez's organ grows out of the
//   rock. Behind the gate (z < -50), only seen if it opens: a street of Seville, tonight. The vault has one crack, and it shows sky.
import * as THREE from 'three';
import { houseRow, vault, stall, clutter } from './lib.js';
import { rng } from '../core.js';

const COLD = 0xeaf0ff, UP = 1.2, TERR = 2.4;                 // heights of the esplanade and of the organ's terrace
const VX0 = -38, VX1 = 38, VZ0 = -50, VZ1 = 44, VY = 27;     // the vault

// ---------- parts of our own ----------
/** The Office's lantern on a pole. big: a standing lamp with a hood, for putting light on somebody. */
function oficio(w, m, big = false) {
  const g = new THREE.Group(), H = w.M.hierro, h = big ? 3.3 : 2.7, s = big ? 0.34 : 0.2, add = (geo, mat, y, rx = 0) => { const o = new THREE.Mesh(geo, mat); o.position.y = y; o.rotation.y = rx; g.add(o); return o; };
  add(new THREE.CylinderGeometry(0.028, 0.04, h - 0.3, 7), H, (h - 0.3) / 2); add(new THREE.CylinderGeometry(0.1, 0.3, 0.12, 8), H, 0.06); add(new THREE.CylinderGeometry(s * 0.75, s * 0.5, 0.06, 4), H, h - 0.32, Math.PI / 4);
  add(new THREE.CylinderGeometry(s * 0.72, s * 0.56, s * 2.1, 4), m, h - 0.29 + s * 1.05, Math.PI / 4); add(new THREE.ConeGeometry(s * 0.98, s * 2.4, 4), H, h - 0.29 + s * 3.3, Math.PI / 4);
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2, o = new THREE.Mesh(new THREE.BoxGeometry(0.025, s * 2.1, 0.025), H); o.position.set(Math.sin(a + Math.PI / 4) * s * 0.66, h - 0.29 + s * 1.05, Math.cos(a + Math.PI / 4) * s * 0.66); g.add(o); }
  g.userData = { colliders: [{ size: [0.3, h, 0.3], pos: [0, h / 2, 0], nav: true }], lights: [{ pos: [0, h - 0.1, 0], color: COLD, intensity: big ? 1.5 : 0.75, range: big ? 11 : 7 }] };
  return g;
}
/** An iron tripod with a bowl of embers; the flames are a child that can be hidden. */
function brasero(w) {
  const g = new THREE.Group(), H = w.M.hierro, bowl = new THREE.Mesh(new THREE.LatheGeometry([[0.02, 0.72], [0.3, 0.8], [0.48, 1.02], [0.52, 1.05], [0.5, 1.08], [0.44, 1.02], [0.02, 0.96]].map(p => new THREE.Vector2(...p)), 16), H); g.add(bowl);
  for (let i = 0; i < 3; i++) { const a = i * 2.094, o = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.035, 1.06, 6), H); o.position.set(Math.sin(a) * 0.36, 0.5, Math.cos(a) * 0.36); o.rotation.set(Math.cos(a) * -0.22, 0, Math.sin(a) * 0.22); g.add(o); }
  const fl = new THREE.Group(); fl.name = 'llamas'; fl.userData.dynamic = true; const r = rng(5);
  for (let i = 0; i < 9; i++) { const q = i ? 0.24 : 0, a = i * 0.785, h = 0.34 + r() * 0.3, o = new THREE.Mesh(new THREE.LatheGeometry([[0.001, 0], [0.09, h * 0.22], [0.06, h * 0.6], [0.001, h]].map(p => new THREE.Vector2(...p)), 7), w.M.llama); o.position.set(Math.sin(a) * q, 1, Math.cos(a) * q); o.userData.dynamic = true; fl.add(o); }
  g.add(fl); g.userData = { colliders: [{ size: [0.9, 1.05, 0.9], pos: [0, 0.52, 0] }], lights: [{ pos: [0, 1.6, 0], color: 0xff9a4a, intensity: 1.5, range: 11 }], anchors: { use: [0, 0, 0.95] } };
  return g;
}
/** One tin pipe standing on y 0: foot, body, mouth, lip. */
function pipe(tin, dark, gilt, r, h) {
  const g = new THREE.Group(), foot = Math.min(1.1, 0.25 + r * 2.4), add = (geo, m, y, z = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(0, y, z); g.add(o); };
  add(new THREE.LatheGeometry([[r * 0.25, 0], [r, foot], [r, h], [r * 0.88, h], [r * 0.86, h - 0.5]].map(p => new THREE.Vector2(...p)), 11), tin, 0); add(new THREE.CircleGeometry(r * 0.88, 11).rotateX(-Math.PI / 2), dark, h - 0.45);
  add(new THREE.PlaneGeometry(r * 1.1, r * 0.5), dark, foot + r * 0.25, r * 1.01); add(new THREE.CircleGeometry(r * 0.56, 8, 0, Math.PI), gilt, foot + r * 0.5, r * 1.02); return g;
}
/** The clock in the niche over the gate: Seville's hour, stopped. minuteHand is a moving child. */
function reloj(w) {
  const g = new THREE.Group(), add = (geo, m, x, y, z, rz = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.z = rz; g.add(o); return o; };
  add(new THREE.CylinderGeometry(0.98, 0.98, 0.16, 32).rotateX(Math.PI / 2), w.M.bronce, 0, 0, 0); const face = new THREE.MeshStandardMaterial({ color: 0xefe6cc, emissive: 0xffe2a8, emissiveIntensity: 0.55, roughness: 0.6 }); face.userData.own = true; add(new THREE.CircleGeometry(0.88, 32), face, 0, 0, 0.085);
  for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; add(new THREE.BoxGeometry(i % 3 ? 0.035 : 0.06, i % 3 ? 0.12 : 0.19, 0.012), w.M.negro, Math.sin(a) * 0.74, Math.cos(a) * 0.74, 0.092, -a); }
  for (const [name, len, th] of [['horaria', 0.46, 0.075], ['minutera', 0.7, 0.05]]) { const c = new THREE.Group(); c.name = name; c.userData.dynamic = true; const m = new THREE.Mesh(new THREE.BoxGeometry(th, len, 0.015).translate(0, len * 0.42, 0), w.M.negro); m.userData.dynamic = true; c.add(m); c.position.set(0, 0, name === 'horaria' ? 0.104 : 0.122); c.rotation.z = name === 'horaria' ? 0.01 : Math.PI / 30; g.add(c); }
  return g;
}
/** The crack: a ragged strip under the vault, painted with a real night. */
function grieta(w) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 1024; const x = c.getContext('2d'), r = rng(31), gr = x.createLinearGradient(0, 0, 0, 1024); gr.addColorStop(0, '#0a1034'); gr.addColorStop(0.5, '#16245c'); gr.addColorStop(1, '#0b1440'); x.fillStyle = gr; x.fillRect(0, 0, 256, 1024);
  for (let i = 0; i < 260; i++) { const s = r() < 0.1 ? 2.4 : 0.7 + r() * 0.9; x.globalAlpha = 0.4 + r() * 0.6; x.fillStyle = r() < 0.2 ? '#ffe6c0' : '#eef3ff'; x.beginPath(); x.arc(r() * 256, r() * 1024, s, 0, 7); x.fill(); }
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; const m = new THREE.MeshBasicMaterial({ map, fog: false, side: THREE.DoubleSide }); m.color.setScalar(1.25); m.userData.own = true;
  const W = VX1 - VX0 + 8, D = VZ1 - VZ0 + 8, cz = (VZ0 + VZ1) / 2, sky = (px, pz) => { const q = Math.min(1.4, (2 * px / W) ** 2 + (2 * (pz - cz) / D) ** 2); return VY + 2.2 - 4.5 * q - 1.5; };
  const N = 44, pos = [], uv = [], ix = []; for (let i = 0; i <= N; i++) { const t = i / N, z = 26 - t * 70, mid = Math.sin(t * 5.2) * 2.6 + (r() - 0.5) * 1.5, wd = (0.25 + 2.1 * Math.sin(Math.PI * Math.min(1, t * 1.02)) ** 0.8) * (0.65 + r() * 0.7); for (const s of [-1, 1]) { const px = mid + s * wd * (0.8 + r() * 0.4); pos.push(px, sky(px, z), z); uv.push(0.5 + s * wd * 0.12, t * 2.4 % 1000); } if (i < N) { const k = i * 2; ix.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } }
  map.wrapT = THREE.RepeatWrapping; const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(ix); const o = new THREE.Mesh(geo, m); o.frustumCulled = false; w.root.add(o); return o;
}

export default {
  id: 'puertareal', name: 'La Puerta Real', music: 'final', room: 0.55,
  build(w) {
    const { K, U, P, M } = w, U2 = w.eng.U2, H = w.handles = { ranks: [], city: [], braseros: [], focos: [] };
    w.mood('below', { fogDensity: 0.013, hemi: 0.75, keyI: 0.7 }); w.surface = 'step_stone';
    // glass of our own, so that this place can go dark or light up without touching any other
    const frio = H.frio = new THREE.MeshStandardMaterial({ name: 'frioPR', color: 0xfff6e4, emissive: 0xe6eeff, emissiveIntensity: 5, roughness: 0.2 }), calido = H.calido = M.vidrio.clone(); calido.emissiveIntensity = 0.06; for (const m of [frio, calido]) m.userData = { own: true };
    const glass = part => { part.traverse(o => { if (o.isMesh) o.material = o.material === M.vidrio ? calido : o.material.name === 'luzFria' ? frio : o.material; }); return part; };

    // ---------- the ground, three levels ----------
    w.ground('adoquin', VX0, -22, VX1, VZ1, 0); w.ground('losa', -21, VZ0, VX1, -24.8, UP);
    for (let i = 0; i < 8; i++) w.box('piedra', [59, 0.15 * (i + 1), 0.42], [8.5, 0.075 * (i + 1), -21.8 - 0.4 * i]);
    w.box('losa', [5.2, 0.05, 56], [0, 0.012, 6.5], 0, { collide: false }); for (const s of [-1, 1]) w.box('marmol', [0.28, 0.06, 56], [s * 2.75, 0.014, 6.5], 0, { collide: false });
    w.box('marmol', [0.28, 0.06, 20], [-2.75, UP + 0.012, -35], 0, { collide: false }); w.box('marmol', [0.28, 0.06, 20], [2.75, UP + 0.012, -35], 0, { collide: false });
    w.box('piedraHumeda', [17, TERR + 0.5, 38], [-29.5, (TERR - 0.5) / 2, -31]);                                             // the terrace, x -38..-21, z -50..-12
    w.box('losa', [16.9, 0.04, 37.9], [-29.5, TERR + 0.005, -31], 0, { collide: false });
    for (let i = 0; i < 12; i++) w.box('piedra', [6, 0.2 * (i + 1), 0.42], [-26, 0.1 * (i + 1), -7.4 - 0.4 * i]);             // up to it from the yard
    for (let i = 0; i < 6; i++) w.box('piedra', [0.42, 0.2 * (i + 1), 5], [-18.8 - 0.4 * i, UP + 0.1 * (i + 1), -33]);        // and from the esplanade
    for (const [x, z, sx, sz] of [[-21.2, -20.9, 0.4, 19.2], [-21.2, -42, 0.4, 13], [-33.5, -12.2, 9, 0.4], [-22, -12.2, 2, 0.4]]) { w.box('piedra', [sx, 0.85, sz], [x, TERR + 0.425, z]); w.box('marmol', [sx + 0.14, 0.1, sz + 0.14], [x, TERR + 0.9, z], 0, { collide: false }); }

    // ---------- the wall and the gate ----------
    const g = w.door('real', glass(U.gate({ kind: 'real', w: 22, h: 18, opening: 6.4 })), 0, -48, 0, { y: UP, locked: true, script: true, inward: true, swing: 1.35, speed: 0.55, sfx: 'stone_move' });
    H.gateLamps = g.h.lights; for (const l of g.h.lights) l.intensity = 0;
    for (const s of [-1, 1]) w.add(U.cityWall({ len: 27.4, h: 15, towers: 2 }), s * 24.6, -48.6, 0, s < 0 ? 0 : 0);
    const n = g.h.anchor('niche'); H.reloj = w.add(reloj(w), n.x, n.z + 0.25, 0, n.y + 1.12); H.relojAt = new THREE.Vector3(n.x, n.y + 1.12, n.z + 0.3); w.lamp([n.x, n.y + 1.1, n.z + 1.6], { intensity: 0.35, range: 5, color: 0xffe2a8 });
    for (const s of [-1, 1]) w.box('piedraHumeda', [34, 34, 1.6], [s * 21.2, 15, -51]); w.box('piedraHumeda', [8.6, 23, 1.6], [0, 20.5, -51]);   // the rock over and behind it, with the way through
    for (const [x0, z0, x1, z1] of [[VX1, VZ0, VX1, VZ1], [VX0, VZ1, VX1, VZ1], [VX0, VZ0, VX0, VZ1]]) w.box('piedraHumeda', [x0 === x1 ? 1.5 : 78, VY + 5, x0 === x1 ? VZ1 - VZ0 + 2 : 1.5], [(x0 + x1) / 2, VY / 2, (z0 + z1) / 2], 0, { nav: false });
    vault(w, VX0, VZ0, VX1, VZ1, { y: VY, grates: 2, seed: 12, walls: false }); grieta(w);

    // ---------- the processional way ----------
    w.add(U.herculesColumns({ h: 13, gap: 13 }), 0, 24, 0);
    for (const z of [18, 8, -2, -12]) for (const s of [-1, 1]) w.add(U2.banner({ h: 5.4 }), s * 7.2, z, s * -90);
    for (const [x, z] of [[-9, -46], [9, -45.4], [18, -44.5]]) w.add(U2.banner({ h: 6 }), x, z, 0, UP);
    for (let i = 0; i < 7; i++) for (const s of [-1, 1]) H.ranks.push(w.add(oficio(w, frio), s * 5.6, 14 - i * 5, 0).lights[0]);
    for (const [x, z] of [[-6.4, -29], [6.4, -29], [-6.4, -37], [16, -36], [16, -42]]) H.ranks.push(w.add(oficio(w, frio), x, z, 0, UP).lights[0]);
    for (const s of [-1, 1]) H.ranks.push(w.add(oficio(w, frio, true), s * 5.4, -45.2, 0, UP).lights[0]);   // two tall ones at the gate itself
    const cp = w.add(glass(U2.checkpoint()), 6.6, 19.5, 180); for (const l of cp.lights) (l.color === 0xffb45e || l.color === 0xff8a3a ? H.city : H.ranks).push(l);
    for (const [i, x, z] of [[0, -9.4, -42.6], [1, -9.4, -27.6], [2, 9.4, -27.6], [3, 12.2, -43.4]]) { const b = w.add(brasero(w), x, z, 0, UP); H.braseros.push({ h: b, l: b.lights[0], f: b.dyn('llamas'), k: 1.5 }); w.point('brasa' + i, x, z + 1.05, UP, 180); w.interact('brasa' + i, [x, UP, z + 0.2], { label: 'Encender el brasero', r: 2.3, enabled: false }); }

    // the captive King, waiting to be carried in
    const lit = w.add(glass(U2.litter()), 7.2, -38.6, -28, UP); H.litera = lit; for (const l of lit.lights) H.ranks.push(l); const hd = lit.anchor('head'); w.points.rey = Object.assign(hd.clone(), { yaw: -28 * Math.PI / 180 });

    // ---------- the organ ----------
    const org = U2.organ({ w: 9.4, h: 11.5 }), tin = {}; org.traverse(o => { if (o.isMesh) tin[o.material.name] = o.material; }); const T = tin.estano ?? M.plata, G = tin.oro ?? M.oro;
    const oh = w.add(org, -33.2, -27, 90, TERR); H.organ = oh; const seat = oh.anchor('seat'), keys = oh.anchor('keys');
    const r = rng(44); for (let row = 0; row < 4; row++) for (let i = 0; i < 40 - row * 3; i++) {                         // the cliff: rank behind rank, each higher, the longest over the middle
      const z = -13.4 - (i + 0.5 + r() * 0.3) * (35.4 / (40 - row * 3)), x = -34.1 - row * 0.95 + r() * 0.25, d = Math.abs(z + 27) / 15; if (row < 3 && Math.abs(z + 27) < 5) continue;
      const h = Math.max(1.6, (5.2 + row * 4.2) * (1.12 - 0.55 * Math.min(1, d) ** 1.4) + Math.sin(i * 1.3) * 0.7), rad = 0.15 + row * 0.055 + 0.05 * r();
      w.add(pipe(T, M.negro, G, rad, h), x, z, 90 + (r() - 0.5) * 14, TERR + (row > 1 ? 0.3 : 0));
    }
    for (let i = 0; i < 16; i++) { const z = -13 - i * 2.35, h = 1.2 + r() * 2.2; w.box('piedraHumeda', [2.2 + r() * 1.6, h, 2.7], [-36.4 + r() * 0.6, TERR + h / 2 - 0.2, z], r() * 50, { tilt: [r() * 0.3 - 0.15, r() * 0.3 - 0.15], collide: false }); }   // the rock it grows out of
    w.blocker([5.2, 6, 15.5], [-35.4, TERR + 3, -42.2]); w.blocker([5.2, 6, 9.6], [-35.4, TERR + 3, -17]);
    H.organLamps = [w.lamp([-28.6, TERR + 2.6, -23.4], { intensity: 0, range: 12 }), w.lamp([-28.6, TERR + 2.6, -30.6], { intensity: 0, range: 12 }), w.lamp([-32.5, TERR + 9, -19], { intensity: 0, range: 14 }), w.lamp([-32.5, TERR + 9, -36], { intensity: 0, range: 14 })];
    for (const z of [-22.6, -31.4]) w.add(P.vela({ n: 9, seed: z | 0 }), -29.6, z, 90, TERR);
    // the three lamps the Office puts on it
    for (const [i, x, z, y] of [[0, -32.6, -2.6, 0], [1, -15.4, -17.4, 0], [2, -24.4, -40.6, TERR]]) { const h = w.add(oficio(w, frio, true), x, z, 0, y); H.focos.push({ l: h.lights[0], k: h.lights[0].intensity, h }); w.point('foco' + i, x + (i ? 1 : 0), z + (i ? 0 : 1), y); w.interact('foco' + i, [x, y, z], { label: 'Apagar el farol', r: 2.1, enabled: false }); }
    // a yard to creep through: what fell off the wall in 1862, and what nobody came for
    for (const [x, z, sx, h, sz, a] of [[-20, 1.5, 4.4, 1.7, 1.1, 14], [-28.5, 3.6, 3.6, 1.5, 1.2, -20], [-24.2, -2.8, 2.8, 1.6, 1, 6], [-17.4, -7.6, 3.4, 1.7, 1.1, -8], [-34.8, 5.4, 2.4, 1.6, 1.4, 30], [-12.4, -13.2, 2.6, 1.6, 1.1, 18]]) { w.box('albero', [sx, h, sz], [x, h / 2 - 0.05, z], a); w.box('ladrillo', [sx * 0.7, 0.25, sz * 0.9], [x + 0.2, h + 0.05, z], a + 4, { collide: false }); }
    for (const [x, z, sx, a] of [[-26.6, -20.4, 2.6, 0], [-27.6, -37.4, 2.8, 90], [-23.6, -30, 1.6, 0]]) w.box('piedra', [sx, 1.5, 0.9], [x, TERR + 0.75, z], a);
    clutter(w, -22.5, 6, { n: 4, kinds: ['caja', 'barril'], seed: 3 }); clutter(w, -13.5, 3, { n: 3, kinds: ['caja', 'cesta'], seed: 6 }); clutter(w, 22, 2, { n: 4, kinds: ['caja', 'cantaro', 'cesta'], seed: 9 });

    // ---------- the city, with its lamps out ----------
    const o = { lit: 0, lantern: false }; houseRow(w, -32, 40, -32, 12, 90, { ...o, seed: 5 }); houseRow(w, 32, -16, 32, 40, -90, { ...o, seed: 8 }); houseRow(w, 32, 40, 3.2, 40, 180, { ...o, seed: 11, depth: 3.6 }); houseRow(w, -3.2, 40, -32, 40, 180, { ...o, seed: 14, depth: 3.6 });
    w.add(K.arquillo({ span: 5.8, h: 4.4, depth: 1.4, seed: 4, lit: false }), 0, 40.8, 180); w.box('negro', [6.6, 7, 0.4], [0, 3.5, 42.2]);
    for (const [x, z, k] of [[-12, 30, 'post2'], [12, 30, 'post2'], [-14, 16, 'post'], [15, 14, 'post2'], [-12, 0, 'post'], [15, -1, 'post2'], [15, -16, 'post'], [-25, 22, 'post'], [26, 22, 'post'], [27, -30, 'post2'], [30, -42, 'post2'], [-10.4, 37, 'post'], [9, 37, 'post']]) { const h = w.add(glass(P.farol({ kind: k })), x, z, 0, z < -25 ? UP : 0); for (const l of h.lights) { l.k = l.intensity; l.intensity = 0; H.city.push(l); } }
    for (const [k, x, z, a, s] of [['perdidos', 13.6, 25, -90, 3], ['fruta', -14, 24.5, 90, 4], ['antiguedades', 19, 8, -90, 5], ['llaves', 23, -9, -90, 6], ['ceramica', -18, 33, 90, 7]]) { const h = w.add(glass(P.puesto({ kind: k, seed: s })), x, z, a); for (const l of h.lights) { l.k = l.intensity; l.intensity = 0; H.city.push(l); } }
    w.add(P.toldoCalle?.({ len: 12, width: 9, y: 5.2 }), 24, 30, 0);
    for (const [x, z, a] of [[16.4, 20.5, 200], [17.3, 21, 160], [-16.6, 20, 40], [-10, 12.4, 90], [11.4, 10.6, -90]]) w.add(P.silla({ seed: x | 0 }), x, z, a);
    const halo = w.lamp([0, UP + 2.1, -39.2], { color: COLD, intensity: 0.8, range: 8 }); if (halo) halo.halo = true;   // Lucero's own light: the chapter carries it about with him
    H.velas = []; for (const [x, z] of [[-9.4, 26], [10.6, 27.5], [-13, 9], [20.5, 14]]) { const h = w.add(P.vela({ n: 6, seed: z | 0 }), x, z, 0); for (const l of h.lights) l.k = l.intensity *= 0.55; }

    // ---------- behind the gate: tonight ----------
    w.ground('losa', -3.6, -53, 3.6, -46, UP); w.ground('adoquin', -9.5, -98, 9.5, -52.4, UP);
    for (const s of [-1, 1]) w.blocker([6.2, 8, 1.4], [s * 6.6, UP + 4, -52.5]);
    houseRow(w, -8, -53, -8, -95, 90, { seed: 21, lit: 0.45, floors: 3, style: 'santacruz' }); houseRow(w, 8, -95, 8, -53, -90, { seed: 25, lit: 0.45, floors: 3, style: 'santacruz' }); houseRow(w, -9, -95, 9, -95, 0, { seed: 29, lit: 0.5, floors: 2 });
    H.arriba = []; for (const [x, z] of [[-5.6, -59], [5.6, -66], [-5.6, -75], [5.6, -86]]) for (const l of w.add(P.farol({ kind: 'post2' }), x, z, 0, UP).lights) { l.k = l.intensity; H.arriba.push(l); }
    w.add(U.giralda({ h: 58 }), 5, -118, 0); w.add(P.moto({}), -5.9, -64, 80, UP); w.add(P.tapaNo8do({}), 1.4, -62, 0, UP + 0.014); w.add(P.naranjo({ seed: 71, h: 4.4 }), 5.4, -76, 0, UP); w.add(P.naranjo({ seed: 72, h: 4.8 }), -5.4, -84, 0, UP);

    // ---------- things to find ----------
    w.pickup('tile', -36, -10, null, { codex: 'tile_goles', n: 2 }); w.pickup('tile', 29.5, -46, UP, { codex: 'tile_felipe', n: 5 });
    for (const [x, z, y] of [[-29.5, 34, null], [28.8, 34, null], [28, -13, null], [-13.5, -20, null], [19.5, -45, UP], [-22.6, -47.4, TERR], [-35.6, 1, null], [25, 12, null]]) w.pickup('duende', x, z, y);
    for (const [x, z] of [[-13, 27], [12.2, 23.4], [-21.8, 4.4], [-26, 2], [-18.6, -4.6], [22, -6]]) w.pickup('orange', x, z);

    // ---------- people who drift, and named places ----------
    w.folk(6, -27, 8, -9, 34, { speed: 0.7 }); w.folk(6, 9, -8, 27, 34, { speed: 0.7 });
    const pt = (n, x, z, y, yaw = 0) => w.point(n, x, z, y, yaw);
    pt('start', 0, 35, 0, 180); pt('madejaStart', 1.5, 35.8, 0, 180); pt('camEntrada', 3.4, 38.4, 3.1); pt('camVia', -1.6, 30, 2.6);
    pt('cabecera', 0, 18, 0, 180); pt('viaMedia', 0, 0, 0, 180); pt('gradas', 0, -20, 0, 180); pt('alto', 0, -30, UP, 180); pt('candado', 0, -45.9, UP, 180); pt('candadoM', 1.7, -45.4, UP, 200);
    pt('lucero', 0, -39, UP, 0); pt('luceroB', -4.6, -41.4, UP, 60); pt('frente', 0, -35.4, UP, 180); pt('frenteM', 1.6, -34.8, UP, 180); pt('ortiz', 3.4, 17.6, 0, -120); pt('benitez', 4.6, 16.2, 0, -100);
    pt('tieso', -10.8, 21, 0, 110); pt('remedios', -12.2, 18.4, 0, 90); pt('nino', -11.4, 15.6, 0, 90); pt('seno', -9.6, 28.6, 0, 100); pt('paqui', 11.2, 23, 0, -110); pt('lagarto', 10.6, 13.4, 0, -90); pt('giganta', 13.4, 5, 0, -90); pt('mateo', -13.4, 4.4, 0, 100);
    pt('rocio', -11.6, 25.4, 0, 100); pt('custodio', 16.6, 9.4, 0, -100); pt('angustias', 11.8, 17.6, 0, -90);
    // where they stand once they have come up the steps
    pt('gTieso', -4.8, -31, UP, 60); pt('gRemedios', -7.6, -40, UP, 60); pt('gNino', 5.2, -31.4, UP, -50); pt('gSeno', 3.6, -33.6, UP, 200); pt('gPaqui', -4, -34, UP, 170); pt('gLagarto', 11, -40.8, UP, -40); pt('gGiganta', -11.4, -30.8, UP, -90); pt('gMateo', 3.6, -26.6, UP, 180); pt('gOrtiz', 4.4, -41.8, UP, -60);
    pt('gRocio', -12.6, -37, UP, 40); pt('gCustodio', 15.2, -31.6, UP, -60); pt('gBenitez', 6.8, -33.4, UP, -60);
    pt('orgPie', -12.5, 6.4, 0, -110); pt('orgYard', -26, -5.4, 0, 180); pt('orgAlto', -26, -14.6, TERR, 180); pt('teclado', -28.4, -24.8, TERR, -110); pt('orgLink', -17.4, -33, UP, -90);
    w.points.maese = Object.assign(new THREE.Vector3(seat.x, TERR, seat.z), { yaw: -Math.PI / 2 }); w.points.teclas = keys.clone();
    pt('p1a', -31, 0.6, 0); pt('p1b', -19, -1.6, 0); pt('p2a', -13.6, -9.4, 0); pt('p2b', -13.4, -18.6, 0); pt('p3a', -25, -16.6, TERR); pt('p3b', -24.4, -35.6, TERR);
    pt('umbral', 0, -52.6, UP, 180); pt('calle', 0, -60, UP, 180); pt('calleFin', 0, -84, UP, 180); pt('pareja', 1.4, -82, UP, 0);
  },
};
