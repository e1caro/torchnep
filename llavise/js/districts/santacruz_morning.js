// Santa Cruz the next morning (chapter 2 only): what the daylight adds to js/districts/santacruz.js.
// The municipal tow truck, the three covers that are doorbells, the hole under the fourth, a corral de vecinos that
// is only open by day, awnings, washing, breakfast tables.
import * as THREE from 'three';
import { plaza, wallRun } from './lib.js';
import { escribe, lienzo } from '../rotulo.js';
import { makeGrua } from '../grua.js';

const { PI, sin, cos, atan2 } = Math;
const own = m => { m.userData.own = true; return m; };
const V = (x, y, z) => new THREE.Vector3(x, y, z);

/** Nine in the morning in summer: the sun already high over the roofs, warm on the walls, blue in the shade. */
export const MORNING = { top: 0x1c56b4, horizon: 0xc9d3e0, fog: 0xf0dcc0, fogDensity: 0.0042, hemi: 1.7, hemiSky: 0xdfe4f0, hemiGround: 0xf0b468, key: 0xffdcae, keyI: 12, keyDir: [0.75, 0.7, 0.42], exposure: 1.2, bloomThreshold: 1.05, sat: 1.14, contrast: 1.08, envI: 0.9, env: [0xc6d4ea, 0xe0a860, 0xffffff], shadowTint: 0xeeeaff, highTint: 0xfff4e0, vignette: 0.2 };

function canvasTex(w, h, draw) { const c = lienzo(w, h, draw), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }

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
