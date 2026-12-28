// Santa Cruz the next morning (chapter 2 only): what the daylight adds to js/districts/santacruz.js.
// The municipal tow truck, the three covers that are doorbells, the hole under the fourth, a corral de vecinos that
// is only open by day, awnings, washing, breakfast tables.
import * as THREE from 'three';
import { plaza, wallRun } from './lib.js';
import { escribe, lienzo } from '../rotulo.js';

const { PI, sin, cos, atan2 } = Math;
const own = m => { m.userData.own = true; return m; };
const V = (x, y, z) => new THREE.Vector3(x, y, z);

/** Nine in the morning in summer: the sun already high over the roofs, warm on the walls, blue in the shade. */
export const MORNING = { top: 0x1c56b4, horizon: 0xc9d3e0, fog: 0xf0dcc0, fogDensity: 0.0042, hemi: 1.7, hemiSky: 0xdfe4f0, hemiGround: 0xf0b468, key: 0xffdcae, keyI: 12, keyDir: [0.75, 0.7, 0.42], exposure: 1.2, bloomThreshold: 1.05, sat: 1.14, contrast: 1.08, envI: 0.9, env: [0xc6d4ea, 0xe0a860, 0xffffff], shadowTint: 0xeeeaff, highTint: 0xfff4e0, vignette: 0.2 };

function canvasTex(w, h, draw) { const c = lienzo(w, h, draw), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }

/** A side profile (points [z, y]) extruded across x, with soft edges. */
function profile(pts, width, bevel = 0.03) {
  const s = new THREE.Shape(); pts.forEach(([z, y], i) => i ? s.lineTo(z, y) : s.moveTo(z, y)); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: width - bevel * 2, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3, steps: 1 }); g.translate(0, 0, -(width - bevel * 2) / 2); g.rotateY(-PI / 2); return g;
}

/** A small tow truck, the kind that fits in the old quarter. Forward is +Z. Returns { root, moto, hook, wheels, beacon, rig(point) }. */
export function makeGrua(w) {
  const S = (color, o = {}) => own(new THREE.MeshStandardMaterial({ color, roughness: 0.42, metalness: 0.1, ...o }));
  const white = S(0xe9e7df), blue = S(0x1f4f8f), black = S(0x17181a, { roughness: 0.75 }), steel = S(0x8d9298, { metalness: 0.75, roughness: 0.38 }), glass = S(0x10181e, { roughness: 0.08, metalness: 0.5 }), yellow = S(0xd9a21c, { roughness: 0.5 }), rubber = S(0x1b1a19, { roughness: 0.95 });
  const lampW = S(0xf4f1e4, { roughness: 0.15, emissive: 0x554f3c }), lampR = S(0x9a1712, { roughness: 0.2 }), amber = S(0xff9a1c, { emissive: 0xff7a00, emissiveIntensity: 1.2, roughness: 0.3 });
  const root = new THREE.Group(), put = (g, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = o.receiveShadow = true; root.add(o); return o; };
  const box = (a, b, c) => new THREE.BoxGeometry(a, b, c), cyl = (r, h, n = 20) => new THREE.CylinderGeometry(r, r, h, n);
  // cab
  put(profile([[0.52, 0.42], [1.42, 0.42], [1.42, 0.6], [2.0, 0.6], [2.06, 0.74], [2.02, 1.02], [1.86, 1.16], [1.4, 1.88], [1.28, 1.93], [0.62, 1.93], [0.52, 1.84]], 1.46, 0.045), white);
  put(profile([[0.62, 0.5], [2.03, 0.62], [2.05, 0.8], [0.62, 0.72]], 1.475, 0.01), blue);
  const tilt = atan2(1.86 - 1.4, 1.88 - 1.16); put(box(1.26, 0.72, 0.02), glass, 0, 1.55, 1.69, -tilt);
  for (const s of [-1, 1]) {
    put(profile([[0.7, 1.2], [1.68, 1.2], [1.33, 1.78], [0.7, 1.78]], 0.02, 0), glass, s * 0.728); put(box(0.006, 1.32, 0.012), black, s * 0.737, 1.12, 0.64); put(box(0.006, 0.7, 0.012), black, s * 0.737, 0.85, 1.5); put(box(0.02, 0.03, 0.14), black, s * 0.742, 1.08, 0.78);
    put(box(0.17, 0.24, 0.05), black, s * 0.87, 1.36, 1.56); put(box(0.14, 0.03, 0.03), black, s * 0.78, 1.3, 1.57); put(cyl(0.1, 0.05, 24), lampW, s * 0.52, 0.88, 2.07, PI / 2); put(box(0.13, 0.06, 0.04), amber, s * 0.54, 0.7, 2.085);
    put(box(0.1, 0.16, 0.04), lampR, s * 0.62, 0.56, -2.24);
  }
  put(box(0.66, 0.16, 0.03), black, 0, 0.88, 2.075); put(box(1.5, 0.17, 0.12), black, 0, 0.5, 2.06); put(box(0.42, 0.1, 0.01), white, 0, 0.5, 2.125);
  // chassis, bed and its hazard rails
  put(box(0.9, 0.16, 3.6), black, 0, 0.42, -0.4); put(box(1.5, 0.07, 2.66), steel, 0, 0.655, -0.88);
  const haz = own(new THREE.MeshStandardMaterial({ roughness: 0.6, map: canvasTex(256, 16, (c, W, H) => { c.fillStyle = '#d7a51f'; c.fillRect(0, 0, W, H); c.fillStyle = '#1a1a1a'; for (let x = -16; x < W; x += 32) { c.beginPath(); c.moveTo(x, H); c.lineTo(x + 16, H); c.lineTo(x + 32, 0); c.lineTo(x + 16, 0); c.fill(); } }) }));
  for (const s of [-1, 1]) put(box(0.05, 0.13, 2.66), haz, s * 0.75, 0.72, -0.88); put(box(1.5, 0.12, 0.05), haz, 0, 0.63, -2.22);
  // headboard, beacon, jib
  put(box(1.42, 0.05, 0.05), steel, 0, 1.98, 0.4); for (const s of [-1, 1]) put(box(0.05, 1.34, 0.05), steel, s * 0.68, 1.33, 0.4); for (let i = 0; i < 4; i++) put(box(1.36, 0.02, 0.02), steel, 0, 0.95 + i * 0.25, 0.4);
  const beacon = put(cyl(0.075, 0.12), amber, 0, 2.07, 0.95); put(cyl(0.085, 0.03), black, 0, 2.0, 0.95);
  put(box(0.13, 1.7, 0.13), yellow, 0.3, 1.5, 0.24); put(box(0.1, 0.12, 1.75), yellow, 0.3, 2.5, -0.5, 0.25); put(cyl(0.035, 0.9), steel, 0.3, 1.98, -0.05, -0.75);
  const tip = V(0.3, 2.5 + sin(0.25) * 0.83, -0.5 - cos(0.25) * 0.83);
  const cable = put(cyl(0.008, 1, 6), black); cable.castShadow = false; const hook = put(cyl(0.03, 0.09), steel);
  // wheels
  const wheels = []; for (const z of [1.18, -1.42]) { for (const s of [-1, 1]) { const g = new THREE.Group(), t = new THREE.Mesh(cyl(0.3, 0.2, 28), rubber), h = new THREE.Mesh(cyl(0.17, 0.215, 18), steel); for (const m of [t, h]) { m.rotation.z = PI / 2; m.castShadow = true; g.add(m); } for (let i = 0; i < 5; i++) { const b = new THREE.Mesh(box(0.225, 0.035, 0.035), black); b.position.set(0, sin(i * 1.257) * 0.1, cos(i * 1.257) * 0.1); g.add(b); } g.position.set(s * 0.65, 0.3, z); root.add(g); wheels.push(g); } put(cyl(0.05, 1.2), black, 0, 0.3, z, 0, 0, PI / 2); }
  // lettering on the doors
  const sign = own(new THREE.MeshStandardMaterial({ roughness: 0.5, transparent: true, map: canvasTex(512, 128, (c, W) => { escribe(c, 'GRÚA', W / 2, 66, 46, { mano: 'bodega', col: '#17355f', gasto: 'chapa', k: 0.4, sombra: { x: 6, y: 6, col: '#c79a2e' } }); escribe(c, 'SERVICIO MUNICIPAL', W / 2, 112, 26, { mano: 'palo', col: '#17355f', max: W - 30, gasto: 'chapa', k: 0.25, semilla: 3 }); }) }));
  for (const s of [-1, 1]) put(new THREE.PlaneGeometry(0.74, 0.185), sign, s * 0.743, 0.95, 1.06, 0, s * PI / 2).castShadow = false;
  // Espe's moto rides on the bed (in the truck's own space)
  const moto = w.P.moto({}); moto.traverse(n => { if (n.isMesh) n.castShadow = n.receiveShadow = true; }); root.add(moto);
  const g = { root, moto, beacon, wheels, tip, cable, hook, amber, BED: V(0, 0.695, -0.95) };
  /** Hang the hook at a point (truck space), or stow it. */
  g.rig = p => { const a = p ?? V(0.3, 1.75, tip.z); hook.position.copy(a); const d = tip.clone().sub(a), L = d.length(); cable.position.copy(a).addScaledVector(d, 0.5); cable.scale.y = L; cable.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); };
  g.rig(null); w.root.add(root); return g;
}

/** The mouth of the way down: a well of dark with the first rungs in it, drawn on a disc, and the city's cover that moves. */
function makeHole(w, x, z) {
  const g = new THREE.Group(), r = 0.42, tex = canvasTex(256, 256, (c, W) => {
    const k = W / 2; c.fillStyle = '#020306'; c.fillRect(0, 0, W, W); c.save(); c.beginPath(); c.arc(k, k, k, 0, 7); c.clip();
    for (let i = 0; i < 9; i++) { const t = i / 9, R = k * (1 - t * 0.42), l = Math.round(58 * (1 - t) ** 2.2); c.strokeStyle = `rgb(${l},${l * 0.9 | 0},${l * 0.78 | 0})`; c.lineWidth = k * 0.05; c.beginPath(); c.arc(k, k + t * 26, R, 0, 7); c.stroke(); }
    c.fillStyle = 'rgba(2,3,6,.9)'; c.beginPath(); c.arc(k, k + 22, k * 0.6, 0, 7); c.fill(); const gl = c.createRadialGradient(k, k + 26, 2, k, k + 26, k * 0.5); gl.addColorStop(0, 'rgba(70,110,190,.34)'); gl.addColorStop(1, 'rgba(20,40,90,0)'); c.fillStyle = gl; c.fillRect(0, 0, W, W);
    for (let i = 0; i < 3; i++) { c.strokeStyle = ['#6b655a', '#3f3c37', '#201f1e'][i]; c.lineWidth = 8 - i * 2; const y = 30 + i * 26, hw = 40 - i * 6; c.beginPath(); c.moveTo(k - hw, y - 8); c.lineTo(k - hw, y); c.lineTo(k + hw, y); c.lineTo(k + hw, y - 8); c.stroke(); } c.restore(); });
  const hole = new THREE.Mesh(new THREE.CircleGeometry(r + 0.01, 40), own(new THREE.MeshBasicMaterial({ map: tex, fog: false }))); hole.rotation.x = -PI / 2; hole.position.y = 0.016; hole.visible = false; g.add(hole);
  const rim = new THREE.Mesh(new THREE.RingGeometry(r, r + 0.07, 40), w.M.hierro); rim.rotation.x = -PI / 2; rim.position.y = 0.02; rim.receiveShadow = true; g.add(rim);
  const lid = w.P.tapaNo8do({ r }); lid.traverse(n => { if (n.isMesh) n.castShadow = n.receiveShadow = true; }); lid.position.y = 0.022; g.add(lid);
  g.position.set(x, 0, z); w.root.add(g); return { root: g, hole, lid };
}

/** El Tieso's own doormat, for the way down. */
function makeFelpudo(w, x, z, yaw) {
  const tex = canvasTex(512, 300, (c, W, Hh) => { c.fillStyle = '#8a6a3c'; c.fillRect(0, 0, W, Hh); for (let i = 0; i < 9000; i++) { const l = 60 + Math.random() * 90; c.fillStyle = `rgba(${l + 50 | 0},${l + 14 | 0},${l * 0.55 | 0},.5)`; c.fillRect(Math.random() * W, Math.random() * Hh, 2, 5); } c.strokeStyle = '#3a2413'; c.lineWidth = 12; c.strokeRect(20, 20, W - 40, Hh - 40); escribe(c, 'BIENVENÍO', W / 2, Hh / 2 + 32, 62, { mano: 'plantilla', col: '#2b190c', max: W - 76, gasto: 'tela' }); });
  const m = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.025, 0.42), own(new THREE.MeshStandardMaterial({ map: tex, roughness: 1 }))); m.position.set(x, 0.02, z); m.rotation.y = yaw; m.castShadow = m.receiveShadow = true; m.visible = false; w.root.add(m); return m;
}

/** A zinc watering can, to put in a hand. */
export function makeRegadera() {
  const g = new THREE.Group(), z = own(new THREE.MeshStandardMaterial({ color: 0x8e979c, metalness: 0.7, roughness: 0.42 })), add = (geo, x, y, zz, rx = 0) => { const m = new THREE.Mesh(geo, z); m.position.set(x, y, zz); m.rotation.x = rx; m.castShadow = true; g.add(m); };
  add(new THREE.CylinderGeometry(0.085, 0.095, 0.2, 20), 0, -0.16, 0.06); add(new THREE.CylinderGeometry(0.012, 0.018, 0.3, 10), 0, -0.1, 0.25, 1.0); add(new THREE.CylinderGeometry(0.045, 0.014, 0.05, 14), 0, -0.01, 0.385, 1.0); add(new THREE.TorusGeometry(0.075, 0.008, 6, 18, PI), 0, -0.07, 0.05); return g;
}

/** The corral de vecinos off Plaza de los Venerables, open by day, with a locked store room in it. w is the frame it was drawn in. */
export function buildCorral(w) {
  const P = w.P, K = w.K;
  const corral = plaza(w, 20.4, 0, 6, 6, { sides: { w: { mouth: 0 }, s: null }, seed: 23, trees: 1, lit: 0, floors: 2, mat: 'barro' });
  wallRun(w, 14.4, 6.2, 17.9, 6.2, { h: 3.2, t: 0.4, zocalo: 'almagra' }); wallRun(w, 19.2, 6.2, 26.4, 6.2, { h: 3.2, t: 0.4, zocalo: 'almagra' }); w.box('cal', [1.3, 0.7, 0.4], [18.55, 2.85, 6.2]);
  w.door('trastero', K.door({ w: 1.3, h: 2.5, kind: 'plank' }), 18.55, 6.2, 180, { locked: true, pins: 3, kind: 'hierro', title: 'El trastero del corral', duende: 4 });
  w.ground('barro', 16.6, 6, 20.5, 9.4); w.box('cal', [0.3, 3.2, 3.2], [16.7, 1.6, 7.9]); w.box('cal', [0.3, 3.2, 3.2], [20.4, 1.6, 7.9]); w.box('cal', [4, 3.2, 0.3], [18.55, 1.6, 9.4]); w.box('madera', [4.1, 0.16, 3.4], [18.55, 3.24, 7.9]);
  w.lamp([18.55, 2.6, 8], { intensity: 0.7, range: 6 }); w.pickup('tile', 19.4, 8.5, 0, { codex: 'tile_juderia', n: 3 }); w.add(P.caja({ seed: 4 }), 17.4, 8.7, 12); w.add(P.barril({}), 17.4, 7.3, 0); w.add(P.cantaro({ kind: 'tinaja' }), 19.7, 7.2, 0);
  w.add(w.U.well(), 21.6, -1.6, 0); w.add(P.tendedero({ len: 5, seed: 3 }), 22.5, 3.1, 0, 2.5); w.add(P.mesa({}), 17.4, -3.2, 0); w.add(P.silla({ seed: 6 }), 16.6, -3.2, 90); w.add(P.silla({ seed: 7 }), 18.3, -3.2, -90);
  for (const [x, z, s] of [[15.2, 5.2, 1], [16.4, 5.5, 4], [20.6, 5.5, 6], [25.7, 5.3, 2], [25.6, -5.2, 3], [15.2, -5.2, 5]]) w.add(P.maceta({ kind: 'floor', seed: s }), x, z, s * 40); w.add(P.buganvilla({ w: 4, h: 2.4 }), 23, 5.95, 180, 3.2);
  w.pickup('duende', 25.2, -4.2); w.pickup('duende', 25.2, 4.4); w.point('corral', 20.4, 0); w.point('vecina', 16.62, -3.2, null, 90); w.point('vecino', 18.28, -3.2, null, -90);
  return corral;
}

/** What the morning adds. F: the frames of santacruz.js (each scene in the coordinates it was written in). */
export function buildMorning(w, F) {
  const P = w.P, { B, E, K } = F;
  // the wall is only a wall this morning
  w.add(w.U.cityWall({ len: 7.8, h: 8, towers: 0 }), -45, -55.1, 0);
  const corral = buildCorral(K);

  // the three covers that are doorbells, and the fourth that opens
  for (const [n, x, z] of [['tapaA', -66.6, 14.6], ['tapaD', -9.3, -30.7], ['tapaC', -46.2, -48.6]]) { w.add(P.tapaNo8do({}), x, z, 0, 0.012); w.point(n, x, z); }
  const hole = makeHole(w, ...E.at(43, -50.2)); hole.root.rotation.y = Math.PI;

  // morning life: awnings over the streets, washing, a café opening
  w.add(P.toldoCalle({ len: 9, width: 3, y: 5.4, seed: 2 }), -45, 18.6, 90); w.add(P.toldoCalle({ len: 9, width: 2.6, y: 5.6, seed: 5 }), -1.5, -4, 0); w.add(P.toldoCalle({ len: 8, width: 2.8, y: 5.4, seed: 8 }), 1.4, 58, 0);
  w.add(P.tendedero({ len: 5, seed: 2 }), -12.3, -38.9, 0, 2.9); w.add(P.mesa({}), -13.6, 45.2, 0); w.add(P.silla({ seed: 11 }), -12.8, 45.4, -100); w.add(P.silla({ seed: 12 }), -14.4, 45, 80);
  // Encarna's pots and her sill with the plate on it
  for (const [z, s] of [[-51.9, 2], [-51.1, 5], [-48.7, 7]]) B.add(P.maceta({ kind: 'floor', seed: s }), 9.35, z, s * 30); B.box('piedra', [0.42, 0.75, 1.1], [9.55, 0.375, -47.3]);
  const plate = new THREE.Group(), c = own(new THREE.MeshStandardMaterial({ color: 0xf1ede2, roughness: 0.25 })), t = own(new THREE.MeshStandardMaterial({ color: 0xd9a540, roughness: 0.7 })), dish = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.08, 0.02, 28), c), tort = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.1, 0.035, 28), t);
  const [px, pz] = B.at(9.5, -47.3); tort.position.y = 0.026; dish.castShadow = tort.castShadow = true; plate.add(dish, tort); plate.position.set(px, 0.762, pz); w.root.add(plate);
  for (const [x, z] of [[3.4, 45], [-43.6, -42.4], [17, 98.6], [-8.6, -38.6]]) w.pickup('duende', x, z);

  // people who go about their morning. They keep off the truck's way.
  w.folk(5, -14, 38, -6, 46, { above: true }); w.folk(3, -13, 28, -8, 34, { above: true }); w.folk(3, -15, -37, -9, -31, { above: true }); w.folk(6, -1, 97, 16, 116, { above: true }); w.folk(2, -77, 19, -73, 21.6, { above: true });

  w.point('despertar', -45, -53.5, null, 0); w.point('camHilo', -44.1, -52.5, 1.05); w.point('muroV', -45, -53.8, 0.1); w.point('choque', 6.6, 17.2, null, 143); w.point('turista', 11.6, 8, null, -37); w.point('acomp', 12.3, 5, null, -37);
  w.point('gruista', -70.4, 15.7, null, 0); w.point('senora', -1.2, 25.4); w.point('senora2', 0.6, 19.6);
  // the truck's road: out of Venerables, along Calle Gloria, round the fountain of Doña Elvira, and away by the Callejón del Agua
  const road = new THREE.CatmullRomCurve3([[-70.9, 17.1], [-67.5, 17.3], [-62.5, 18], [-57, 18.5], [-47, 18.8], [-36, 18.5], [-31.8, 17.5], [-28, 16.7], [-20, 16.2], [-15.2, 17.4], [-11.2, 20.6], [-6, 22.4], [-0.5, 20.8], [5, 17.6], [8.6, 14.8], [10.6, 11.4], [11.6, 6], [13.2, -2], [14.9, -12], [15.1, -20]].map(([x, z]) => V(x, 0, z)), false, 'centripetal');
  for (const l of w.lamps) if (Math.hypot(l.pos.x + 67.5, l.pos.z - 3.6) > 3) l.intensity *= 0.06;     // the street lamps are out (not the one in the store room)
  const [fx, fz] = E.at(43.1, -49.35);
  return { grua: makeGrua(w), felpudo: makeFelpudo(w, fx, fz, Math.PI + 0.08), hole, plate, road, corral };
}
