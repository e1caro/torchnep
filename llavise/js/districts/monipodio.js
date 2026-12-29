// The house of Monipodio in the Triana of Below, on its real plan (assets/map/monipodio.json). The map of today has a building with that
// name, «Corral La Casa de Monipodio», with a courtyard, in the block of Calle Troya, Calle Betis and Calle Fortaleza: ours stands on it.
// Metres, no turn: z 0 is the corner of Troya and Betis (where the tile of the book is Above), the river at -z, x to the east.
//   calle Troya        x -1.5 .. 2, z 8 .. 56: from the manhole (0.3, 47) down to the river
//   the front          x 2, z 17.6 .. 29.9; the door is at z 24.3 (monipodio), its peephole at the height of a child
//   the passage        x 2.4 .. 12.6, z 23.4 .. 25.2, dark: the courtyard shines at the end of it
//   THE COURTYARD      x 12.6 .. 24.4, z 18.8 .. 29.8. Galleries of 1.7 m on wooden posts all round it (the paper path); in the middle WET:
//                      8.4 x 7.6 m of herringbone brick just scrubbed (monipodio_suelo.js), with a pot of basil in the middle of it
//                      east: the bench, in front of the way in. north: the print of the Virgin between the two mouths of the low room.
//                      north-east: the postigo, and the passage to the water. south-east: the corner of the man with the papers.
//                      south-west: the jar, and the stair up
//   the low room       x 13.2 .. 21.8, z 14.2 .. 18.4: two fencing swords and two cork shields on four nails, a chest with no lid, mats
//   the roofs          up the stair (x 14.7 .. 20, z 29.8 .. 31) to the gallery at y 3.2, then:
//                      1  the flat roof over the passage, z 17.6 .. 29.9, y 3.5      2  tiles, z 29.9 .. 36.1, ridge at z 33, between a chimney
//                      and a wall: the third ridge tile from the left sings          3  flat, z 36.1 .. 40.5; and down a stair to
//   the yard           x 4 .. 14.4, z 40.5 .. 47.2, with the dry well at WELL
//   the council        under the well: a round dry chamber, floor at y -8.2, radius 6.3
//   the boat           (23.6, -10), at the foot of the postigo's passage
// w.handles: suelo (the floor), espejo(where) gives the one mirror to 'patio' or 'rio', beans, tick(dt) ... The chapter calls tick for ever.
import * as THREE from 'three';
import { vault, stall, houseRow, wallRun } from './lib.js';
import { loadMap, buildReal, closeStreet } from './real.js';
import { boxGeo } from '../world.js';
import { rng, Q } from '../core.js';
import { makeSuelo } from './monipodio_suelo.js';
import { cosas } from './monipodio_cosas.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), RAD = Math.PI / 180, { sin, cos, hypot, atan2, max, min, abs, PI, floor } = Math, TAU = PI * 2;
export const PATIO = { x0: 12.6, z0: 18.8, x1: 24.4, z1: 29.8 }, WET = { x0: 14.3, z0: 20.5, x1: 22.7, z1: 28.1 }, MID = [18.5, 24.3], WELL = [8.4, 43.9], UP = 3.2, AZ = 3.5, DEEP = -8.2, RC = 6.3;
const WARM = 0xffb45e, COLD = 0xfff1d0;

export default {
  id: 'monipodio', name: 'El patio de Monipodio', music: 'mendigos', room: 0.25,
  async build(w, variant, game) {
    // (of the plan's buildings, those of today by the water are left out: they would stand in the river, and the boat went through one)
    const { K, U, P, M } = w, gfx = w.gfx, H = w.handles = { variant }, plan = await loadMap('monipodio'), map = { ...plan, buildings: plan.buildings.filter(b => b.p.every(p => p[1] > -8)) }, R = rng(1613); R.r = R.range; R.i = n => floor(R() * n);
    w.mood('below', { fogDensity: 0.016 }); w.surface = 'step_stone';
    const put = (m, s, p, r = 0, o) => w.box(m, s, p, r, { collide: false, ...o }), raw = (g, m, x = 0, z = 0, r = 0, y = 0) => { const o = new THREE.Group(); o.add(new THREE.Mesh(g, typeof m === 'string' ? M[m] : m)); return w.add(o, x, z, r, y); };

    // ---------- the real streets ----------
    const river = f => f.kind === 'yard' && f.z < -7, own = f => f.kind === 'yard' && f.x > 7 && f.z > 5 && f.z < 8;
    const { fronts } = buildReal(w, map, { lit: 0.2, detail: 520, full: 1200, trees: false, signs: false, styles: ['triana', 'triana', 'santacruz'], hero: [[-1.4, 24, 7], [0, 46, 8]], skip: f => river(f) || own(f) || (f.kind === 'yard' && f.x < -15) });
    H.fronts = fronts; vault(w, -30, -84, 48, 74, { y: 22, seed: 23, grates: 6 });
    for (const [n, x, z, r] of [['Calle Troya', -1.72, 12.4, 93.3], ['Calle Pureza', -4.2, 40.2, -172.7], ['Calle Fortaleza', 5.0, 48.5, -5.8]]) w.sign(n, x, 2.9, z, r);
    // the corner house, Betis, and the passage of the postigo between two of its houses
    w.add(K.house({ w: 5, d: 8.1, floors: 2, seed: 412, style: 'triana', lit: 0.3, budget: 1200 }), 4.5, 13.55, 180);
    for (const [z, y, s] of [[12.2, 1.1, 3], [15.4, 1.1, 5], [12.2, 4.3, 7], [15.4, 4.3, 9]]) w.add(K.window({ w: 0.95, h: 1.6, lit: s === 7, seed: s }), 2.0, z, -90, y);
    put('albero', [0.06, 0.9, 8.1], [1.98, 0.45, 13.55]);
    houseRow(w, 22.4, 7.0, 7.0, 7.0, 180, { depth: 7, floors: 2, seed: 31, lit: 0.3, each: 5.2, style: 'triana' }); houseRow(w, 34, 6.9, 24.7, 6.9, 180, { depth: 9, floors: 3, seed: 37, lit: 0.25, each: 4.7, style: 'triana' });
    w.box('cal', [0.5, 6.4, 2.6], [6.95, 3.2, 8.3]);

    // ---------- the front of the house ----------
    const ZD = 24.3, front = 23.75;     // the wall's own middle
    w.add(K.wall({ w: 12.3, h: 4.35, t: 0.4, mat: 'cal', zocalo: 'almagra', zocaloH: 0.95, coping: 'teja', openings: [{ x: ZD - front, w: 1.15, h: 2.05, kind: 'gap' }, { x: 28.2 - front, y0: 1.5, w: 0.62, h: 0.8, kind: 'gap' }] }), 2.2, front, -90);
    w.door('monipodio', K.door({ w: 1.15, h: 2.05, kind: 'plank', t: 0.4, frame: 'almagra' }), 2.2, ZD, -90, { script: true, title: 'La puerta de Monipodio', swing: -1.6 });
    w.box('piedra', [0.5, 0.13, 1.6], [1.78, 0.065, ZD]);
    put('negro', [0.1, 0.8, 0.62], [2.3, 1.9, 28.2]); for (let i = 0; i < 4; i++) put('hierro', [0.02, 0.8, 0.02], [2.03, 1.9, 27.97 + i * 0.155]);
    // the gable of the tiled roof, the wall of the third, and the house in front of the yard
    w.add(K.wall({ w: 6.2, h: AZ + 0.02, t: 0.4, mat: 'cal', zocalo: 'albero', zocaloH: 0.95, coping: 'none' }), 2.2, 33, -90); { const g = new THREE.BufferGeometry(), a = 3.1, y = 1.02, P0 = []; for (const [x, s] of [[-0.2, 1], [0.2, -1]]) { const t = [[x, 0, -a], [x, 0, a], [x, y, 0]]; P0.push(...(s > 0 ? t : [t[1], t[0], t[2]]).flat()); } g.setAttribute('position', new THREE.Float32BufferAttribute(P0, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(P0.flatMap((v, i) => i % 3 ? [] : [P0[i + 2], P0[i + 1]]), 2)); g.computeVertexNormals(); raw(g, 'cal', 2.2, 33, 0, AZ); }
    w.add(K.window({ w: 0.9, h: 1.3, seed: 12, lit: false }), 2.0, 34, -90, 1.2);
    w.add(K.wall({ w: 4.5, h: 4.3, t: 0.4, mat: 'cal', zocalo: 'almagra', zocaloH: 0.95, coping: 'teja' }), 2.2, 38.3, -90);
    w.add(K.house({ w: 6.7, d: 2, floors: 2, seed: 77, style: 'triana', lit: 0.3, budget: 1100, door: true }), 3.0, 43.85, -90);

    // ---------- the passage ----------
    w.ground('barro', 2.0, 23.4, 12.8, 25.2, 0.002); for (const [z, s] of [[23.25, 0], [25.35, 1]]) { w.box('cal', [10.2, UP, 0.3], [7.5, UP / 2, z]); put('almagra', [10.2, 0.95, 0.34], [7.5, 0.475, z]); }
    put('maderaClara', [10.2, 0.06, 1.9], [7.5, 2.86, ZD]); for (let i = 0; i < 12; i++) put('madera', [0.1, 0.14, 1.9], [2.9 + i * 0.86, 2.78, ZD]);

    // ---------- the courtyard: its walls, its posts ----------
    const { x0, z0, x1, z1 } = PATIO, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    w.ground('ladrillo', x0 - 0.2, z0 - 0.2, x1 + 0.2, z1 + 1.4, 0);
    const Z = { zocalo: 'almagra', zocaloH: 0.95, mat: 'cal' };
    w.add(K.wall({ w: 11.4, h: UP, t: 0.4, ...Z, coping: 'none', openings: [{ x: ZD - ZD, w: 1.8, h: 2.5, kind: 'arch' }, { x: 4.6, w: 0.95, h: 1.95, kind: 'gap' }] }), x0 - 0.2, ZD, 90);     // west: local x = 24.3 - z
    w.door('bodega', K.door({ w: 0.95, h: 1.95, kind: 'plank', t: 0.4, frame: 'almagra' }), x0 - 0.2, ZD - 4.6, 90, { script: true });
    w.add(K.wall({ w: 12.2, h: 6.5, t: 0.4, ...Z, coping: 'flat', openings: [{ x: 15.35 - cx, w: 1.5, h: 2.2, kind: 'arch' }, { x: 20.2 - cx, w: 1.7, h: 2.2, kind: 'arch' }, { x: 23.55 - cx, w: 1.3, h: 2.05, kind: 'gap' }] }), cx, z0 - 0.2, 0);
    w.add(K.wall({ w: 11.4, h: 6.6, t: 0.4, ...Z, coping: 'none' }), x1 + 0.2, cz, -90);
    w.box('cal', [2.1, UP, 0.3], [x0 + 0.95 - 0.1, UP / 2, z1 + 1.45]); w.add(K.wall({ w: 12.2, h: 7, t: 0.4, ...Z, coping: 'flat' }), cx, z1 + 1.6, 180);                          // south, behind the stair
    w.box('cal', [0.3, UP, 1.4], [x0 + 0.05, UP / 2, z1 + 0.7]);
    w.box('cal', [3.0, UP, 0.3], [x1 - 1.5, UP / 2, z1 + 0.15]); put('almagra', [3.0, 0.95, 0.36], [x1 - 1.5, 0.475, z1 + 0.15]);

    const post = (x, z, y = 0, h = 2.76) => { if (!y) put('piedra', [0.27, 0.2, 0.27], [x, 0.1, z]); w.box('madera', [0.15, h, 0.15], [x, y + h / 2, z], 0, { nav: false }); put('madera', [0.2, 0.1, 0.2], [x, y + (y ? 0.05 : 0.25), z]); };
    const zap = (x, z, ax, y = 2.76) => { put('madera', ax ? [0.86, 0.13, 0.16] : [0.16, 0.13, 0.86], [x, y - 0.065, z]); put('madera', ax ? [0.5, 0.1, 0.15] : [0.15, 0.1, 0.5], [x, y - 0.175, z]); };
    const px = [0, 1, 2, 3].map(i => WET.x0 + i * (WET.x1 - WET.x0) / 3), pz = [0, 1, 2, 3].map(i => WET.z0 + i * (WET.z1 - WET.z0) / 3), g0 = 0.09;
    for (const x of px) for (const z of [WET.z0 - g0, WET.z1 + g0]) { const X = x === px[0] ? x - g0 : x === px[3] ? x + g0 : x; post(X, z); zap(X, z, 1); } for (const z of [pz[1], pz[2]]) for (const x of [WET.x0 - g0, WET.x1 + g0]) { post(x, z); zap(x, z, 0); }
    // beams, joists, boards; the deck above
    const wx = WET.x1 - WET.x0 + 0.5, wz = WET.z1 - WET.z0 + 0.5; for (const z of [WET.z0 - g0, WET.z1 + g0]) put('madera', [wx, 0.2, 0.17], [cx, 2.86, z]); for (const x of [WET.x0 - g0, WET.x1 + g0]) put('madera', [0.17, 0.2, wz], [x, 2.86, ZD]);
    const deck = (a, b, c, d) => { put('maderaClara', [c - a, 0.05, d - b], [(a + c) / 2, 3.09, (b + d) / 2]); w.box('barro', [c - a, 0.09, d - b], [(a + c) / 2, UP - 0.045, (b + d) / 2]); };
    deck(x0 - 0.4, z0, WET.x0 - 0.02, z1 + 0.1); deck(WET.x1 + 0.02, z0, x1, z1); deck(WET.x0 - 0.02, WET.z1 + 0.02, WET.x1 + 0.02, z1 - 0.12); put('maderaClara', [wx - 0.4, 0.05, 1.7], [cx, 3.09, z0 + 0.85]);
    for (let z = z0 + 0.3; z < z1; z += 0.56) for (const [a, b] of [[x0, WET.x0], [WET.x1, x1]]) put('madera', [b - a, 0.11, 0.09], [(a + b) / 2, 3.01, z]); for (let x = WET.x0 + 0.28; x < WET.x1; x += 0.56) for (const [a, b] of [[z0, WET.z0], [WET.z1, z1]]) put('madera', [0.09, 0.11, b - a], [x, 3.01, (a + b) / 2]);
    // rails of the gallery above
    const rail = (ax, az, bx, bz, y = UP) => { const L = hypot(bx - ax, bz - az), r = atan2(-(bz - az), bx - ax) / RAD, n = Math.round(L / 0.135); for (const [h, s] of [[0.93, 0.07], [0.12, 0.05]]) put('madera', [L, s, s], [(ax + bx) / 2, y + h, (az + bz) / 2], r); for (let i = 0; i <= n; i++) { const t = i / n; put('madera', i % 9 ? [0.026, 0.8, 0.026] : [0.07, 1, 0.07], [ax + (bx - ax) * t, y + 0.5, az + (bz - az) * t], r); } w.blocker([L, 1.15, 0.12], [(ax + bx) / 2, y + 0.57, (az + bz) / 2], r); };
    rail(WET.x0 - g0, WET.z0 - 1.5, WET.x0 - g0, WET.z1 + g0); rail(WET.x0 - g0, WET.z1 + g0, WET.x1 + g0, WET.z1 + g0); rail(WET.x1 + g0, WET.z1 + g0, WET.x1 + g0, z0 + 0.1); rail(WET.x1 + g0, z0 + 0.1, x1, z0 + 0.1);
    // the east gallery has a second floor of posts and a roof; the north has only a skirt of tiles
    for (const z of [WET.z0 - g0, pz[1], pz[2], WET.z1 + g0]) { post(WET.x1 + g0, z, UP, 2.2); zap(WET.x1 + g0, z, 0, UP + 2.2); } put('madera', [0.17, 0.2, 11], [WET.x1 + g0, UP + 2.3, cz]);
    const tejado = (W, D, pitch, x, z, r, y) => { const t = K.roof({ w: W, d: D, pitch }); t.userData.colliders = []; w.add(t, x, z, r, y); }; tejado(11.4, 4.2, 0.36, x1 + 0.1, cz, 90, UP + 2.42); tejado(8.7, 4.1, 0.3, 18.6, z0 - 0.1, 0, 3.02);
    for (const [z, s, l] of [[21.4, 3, 0], [24.3, 4, 1], [27.2, 5, 0]]) w.add(K.window({ w: 0.85, h: 1.95, reja: false, lit: !!l, seed: s, trim: 'almagra' }), x1, z, -90, UP + 0.02);
    for (const [x, s, l] of [[14.6, 6, 0], [18.4, 7, 1], [22, 8, 0]]) w.add(K.window({ w: 0.9, h: 1.2, lit: !!l, seed: s }), x, z0, 0, 4.35);
    for (const [x, s, l] of [[14.4, 9, 0], [22.9, 2, 1]]) w.add(K.window({ w: 0.9, h: 1.3, lit: !!l, seed: s }), x, z1 + 1.4, 180, 4.1);

    // ---------- the low room ----------
    w.ground('barro', 13.0, 14.0, 22.0, 18.8, 0.004); w.box('cal', [9.4, 3.1, 0.3], [17.5, 1.55, 14.05]); for (const x of [13.05, 21.95]) w.box('cal', [0.3, 3.1, 4.6], [x, 1.55, 16.3]); put('maderaClara', [9, 0.06, 4.6], [17.5, 2.98, 16.3]); for (let i = 0; i < 10; i++) put('madera', [0.12, 0.15, 4.5], [13.6 + i * 0.87, 2.88, 16.3]); put('almagra', [8.8, 0.9, 0.04], [17.5, 0.45, 14.22]);
    // the passage of the postigo, to the river
    w.ground('adoquin', 22.4, 5.5, 24.8, 18.8, -0.004); w.box('cal', [0.3, 4.6, 11.6], [22.45, 2.3, 12.8]); w.box('cal', [0.3, 4.6, 11.6], [24.65, 2.3, 12.8]); put('almagra', [0.36, 0.95, 11.6], [22.45, 0.47, 12.8]); put('almagra', [0.36, 0.95, 11.6], [24.65, 0.47, 12.8]); w.add(K.arquillo({ span: 1.92, h: 2.9, depth: 1.2, seed: 4, lit: false }), 23.55, 8.2, 0);
    w.door('postigo', K.door({ w: 1.3, h: 2.05, kind: 'plank', t: 0.4, frame: 'almagra' }), 23.55, z0 - 0.2, 0, { script: true, swing: 1.6 });

    // ---------- up: the stair, the roofs ----------
    w.add(K.stairs({ w: 1.54, steps: 18, rise: UP / 18, run: 0.29, mat: 'barro', sides: true }), 17.35, z1 + 0.64, -90); w.box('barro', [1.6, 0.12, 1.5], [20.75, UP - 0.06, z1 + 0.62]); w.box('cal', [0.25, 4.1, 1.3], [21.65, 2.05, z1 + 0.72]); w.box('cal', [1.7, UP - 0.12, 1.72], [20.75, UP / 2 - 0.06, z1 + 0.518]);
    { const zs = z1 - 0.36, S = new THREE.Shape([[14.54, 0], [19.96, 0], [19.96, 0.95], [15.6, 0.95], [14.76, 0.45], [14.54, 0.42]].map(q => new THREE.Vector2(...q))), g = new THREE.ShapeGeometry(S); g.rotateY(PI); g.scale(-1, 1, 1); { const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) [ix[i], ix[i + 1]] = [ix[i + 1], ix[i]]; } raw(g, 'almagra', 0, zs); put('almagra', [1.67, 0.95, 0.42], [20.79, 0.475, zs + 0.21]); put('albero', [4.36, 0.055, 0.05], [17.78, 0.975, zs + 0.015]); put('albero', [1.7, 0.055, 0.44], [20.8, 0.975, zs + 0.21]); }      // the red foot of the wall goes on under the stair
    // 1: the flat roof over the passage
    w.box('barro', [10.4, 0.3, 12.3], [7.4, AZ - 0.15, front]); w.box('cal', [10.2, 1.05, 0.3], [7.5, AZ + 0.5, 17.5]); w.box('cal', [5.6, 6.8, 4.2], [9.8, 3.4, 15.4], 0, { nav: false }); for (const [x, y, s] of [[8.4, 5.1, 21], [11.1, 5.1, 22]]) w.add(K.window({ w: 0.9, h: 1.1, lit: s === 21, seed: s }), x, 13.3, 180, y - 0.5); put('barro', [5.9, 0.12, 4.5], [9.8, 6.84, 15.4]); put('cal', [0.1, 0.35, 11.2], [x0 - 0.42, UP + 0.13, ZD]);
    w.box('cal', [0.35, 6.2, 1.2], [x0 - 0.2, 3.1, 18.2]);
    // 2: tiles
    const T = K.roof({ w: 10.7, d: 6.5, pitch: 0.32 }); T.userData.colliders = []; w.add(T, 7.35, 33, 0, AZ - 0.02); const sl = atan2(1.04, 3.25); for (const s of [1, -1]) w.addBox([10.4, 0.3, hypot(3.25, 1.04)], [7.4, AZ + 0.52 - 0.15 + 0.03, 33 + s * 1.62], 0, [s * sl, 0, 0]);
    const chim = (x, z, y, h, W = 0.75) => { w.box('cal', [W, h, W], [x, y + h / 2, z]); put('ladrillo', [W + 0.12, 0.1, W + 0.12], [x, y + h, z]); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) put('ladrillo', [0.13, 0.26, 0.13], [x + a * (W / 2 - 0.07), y + h + 0.18, z + b * (W / 2 - 0.07)]); put('teja', [W + 0.16, 0.07, W + 0.16], [x, y + h + 0.34, z]); };
    chim(7.45, 33, AZ + 0.6, 1.9, 0.9); w.box('cal', [1.9, 3.4, 6.4], [11.65, AZ + 1.7, 33]); w.box('cal', [0.5, 1.15, 0.5], [6.75, AZ + 1.35, 33]);
    // 3: flat again, and down to the yard
    w.box('barro', [12.4, 0.3, 4.4], [8.4, AZ - 0.15, 38.3]); w.box('cal', [8.6, 0.85, 0.25], [8.3, AZ + 0.42, 40.42]); w.box('cal', [0.25, 0.85, 0.3], [12.75, AZ + 0.42, 40.42]); w.box('cal', [12.4, AZ - 0.3, 0.3], [8.4, (AZ - 0.3) / 2, 40.35]);
    w.add(K.stairs({ w: 1.5, steps: 20, rise: AZ / 20, run: 0.29, mat: 'barro', sides: true }), 13.65, 43.4, 0);
    // the yard
    w.ground('tierra', 3.9, 40.4, 14.6, 47.3, 0); w.box('cal', [0.3, 6.6, 7], [3.9, 3.3, 43.85]); put('almagra', [0.34, 0.9, 7], [3.92, 0.45, 43.85]); w.box('cal', [10.8, 6.8, 0.3], [9.2, 3.4, 47.3]); put('albero', [10.8, 0.9, 0.36], [9.2, 0.45, 47.28]); put('almagra', [9, 0.9, 0.06], [8.6, 0.45, 40.53]);
    for (const [x, y, s, l] of [[6, 1.2, 3, 0], [10.6, 4.1, 4, 1], [6.4, 4.1, 6, 0]]) w.add(K.window({ w: 0.9, h: 1.4, lit: !!l, seed: s }), x, 47.15, 180, y);
    w.box('cal', [0.5, 0.76, 1.5], [12.4, 3.31, 30.62], 0, { nav: false }); w.box('cal', [1.4, 7, 2.2], [34.75, 3.5, 7.95], 0, { nav: false }); w.box('cal', [1.0, 6.4, 2.6], [-16.62, 3.2, 9.75], 0, { nav: false });      // three corners through which the night was seen
    // masses round it, so that from the roofs it is a block
    const mass = (a, b, c, d, h, m = 'cal') => { w.box(m, [c - a, h, d - b], [(a + c) / 2, h / 2, (b + d) / 2], 0, { nav: false }); put('barro', [c - a - 0.5, 0.05, d - b - 0.5], [(a + c) / 2, h + 0.03, (b + d) / 2]); for (const [q, s] of [[[c - a, 0.6, 0.25], [(a + c) / 2, h + 0.3, b + 0.12]], [[c - a, 0.6, 0.25], [(a + c) / 2, h + 0.3, d - 0.12]], [[0.25, 0.6, d - b], [a + 0.12, h + 0.3, (b + d) / 2]], [[0.25, 0.6, d - b], [c - 0.12, h + 0.3, (b + d) / 2]]]) put(m, q, s); };
    mass(x1 + 0.4, 16, 30, 36, 7.4); for (const [x, s] of [[26.2, 23], [28.5, 24]]) w.add(K.window({ w: 0.9, h: 1.2, lit: s === 24, seed: s }), x, 16, 180, 5.2); mass(x0 + 0.2, z1 + 1.8, x1 + 0.4, 36.2, 7); mass(13.0, 13.6, 22.3, 14.2, 6.4); mass(20.4, 36.2, 30, 48, 8.2);
    // the neighbour's side over the stair to the well: nothing on it that juts out where people go down
    mass(14.45, 36.2, 20.4, 47.4, 9.4); put('albero', [0.1, 0.95, 11.2], [14.42, 0.475, 41.8]); put('almagra', [0.12, 0.06, 11.2], [14.42, 0.98, 41.8]); for (const [z, y, l, q] of [[38.0, 4.4, 0, 0], [41.3, 6.6, 1, 1], [44.6, 6.6, 0, 1], [38.0, 7.0, 0, 1], [45.6, 4.0, 1, 0]]) w.add(K.window({ w: 0.9, h: 1.3, reja: !!q, lit: !!l, seed: 90 + floor(z) }), 14.45, z, -90, y);
    w.blocker([0.6, 9, 15], [30.3, 4.5, 14.6], 0, { nav: false });

    // ---------- the river: the bank of Betis and the far side ----------
    const EZ = -8.5, YW = -1.15; H.rio = w.water(-30, -66, 48, EZ - 0.35, YW, { reflect: true, flow: 0.8, ripple: 0.35 }); w.ground('negro', -30, -66, 48, EZ - 0.3, -2.6, { nav: false });
    put('piedraHumeda', [78, 2.7, 0.7], [9, -1.35, EZ - 0.3]); put('piedraHumeda', [78, 2.7, 0.7], [9, -1.3, -65.9]); for (const x of [-29.9, 47.9]) put('piedraHumeda', [0.7, 2.7, 57], [x, -1.3, -37.4]);      // its other bank and its two ends
    w.ground('losa', -16.5, EZ - 0.6, 34.5, -6.6, -0.002);
    for (const [a, b] of [[-16.5, 21.6], [25.6, 34.5]]) { w.box('ladrillo', [b - a, 0.9, 0.4], [(a + b) / 2, 0.45, EZ - 0.35]); put('piedra', [b - a + 0.05, 0.11, 0.54], [(a + b) / 2, 0.95, EZ - 0.35]); w.blocker([b - a, 4, 0.3], [(a + b) / 2, 2, EZ - 0.4], 0, { nav: false }); }
    H.quayGate = null; closeStreet(w, -16.4, 0.2, 17.6, 90, 5, 0.25); closeStreet(w, 34.4, -1, 15.6, -90, 6, 0.25);
    houseRow(w, -30, -66, 48, -66, 0, { depth: 5, floors: 3, seed: 61, lit: 0.55, each: 8, lantern: false }); if (w.eng.U2?.torreOro) { const t = w.eng.U2.torreOro(); t.userData.colliders = []; t.userData.lights = []; t.scale.setScalar(0.8); const o = new THREE.Group(); o.userData = { ...t.userData, colliders: [], lights: [], anchors: {} }; o.add(t); w.add(o, 28, -58, 20, -1); }

    // ---------- light: one lamp of oil, one taper ----------
    const lamp = (x, y, z, k, r, c = WARM) => w.lamp([x, y, z], { color: c, intensity: k, range: r });
    w.add(P.farol({ kind: 'hanging' }), WET.x1 + g0 - 0.02, ZD, 0, 3.72);                     // from the beam in front of the bench
    w.add(P.farol({ kind: 'wall' }), 2.0, ZD - 0.02, -90, 2.62);                                // the one lit door of the street
    w.shaft([19.6, 20.5, 25.4], { r: 1.5 }); w.shaft([9.2, 20.5, 38.4], { r: 1.2 });

    // ---------- the wet floor ----------
    const S = H.suelo = await makeSuelo(w, { rect: PATIO, wet: WET, y: 0.012, room: [x0, 0, z0, x1, 6.4, z1 + 1.4] });
    H.river = gfx.reflect; H.patioMirror = S.mirror;
    H.espejo = where => { if (!H.river) return; const p = where === 'patio'; gfx.reflect = p ? H.patioMirror : H.river; S.on(p); H.where = where; if (!p && where !== 'rio') gfx.reflect = null; };
    // people walk round the wet part, never over it: it is a hole in the nav mesh, not a wall
    w.navBoxes.push({ size: [WET.x1 - WET.x0 - 0.3, 2.5, WET.z1 - WET.z0 - 0.3], pos: [cx, 1.25, ZD], quat: new THREE.Quaternion() });
    H.cosas = await cosas(w); camara(w, H); poblar(w, H, R);

    // ---------- places ----------
    const pt = (n, x, z, y = null, r = 0) => w.point(n, x, z, y, r);
    pt('start', 0.3, 46.2, 0, 180); pt('madejaStart', 1.2, 47.4, 0, 180); pt('boca', 0.3, 48.4, 0, 180); pt('puerta_m', 0.7, ZD, 0, 90); pt('mirilla', 2.0, ZD, 1.15, 90); pt('tileTroya', 1.2, 10.4, 0, -90);
    pt('zaguan', 9.6, ZD, 0, 90); pt('orilla', 13.3, 25.5, 0, 90); pt('entra', 12.9, ZD, 0, 90); pt('mesaExamen', 18.95, 19.95, 0, 180); pt('estampa', 17.75, 19.4, 0, 180); pt('banco', 23.75, ZD, 0.45, -90); pt('bancoS', 23.35, ZD, 0, 90); pt('rincon_c', 23.0, 28.6, 0, 135); pt('escaleraM', 13.9, 30.4, 0, 90); pt('arribaM', 20.7, 28.9, UP, 180);
    pt('bajaM', 13.4, 19.75, 0, 90); pt('postigo_m', 23.55, 19.5, 0, 180); pt('camBanco', 13.4, ZD + 0.1, 1.45, 90); pt('tejado1', 9.2, 28.9, AZ, 0); pt('tejado2', 9.3, 35.7, AZ, 0); pt('tejado3', 10.4, 39.4, AZ, 0); pt('bajadaP', 13.6, 47.0, 0, -90); pt('pozo', WELL[0] + 1.6, WELL[1] - 0.6, 0, -110); pt('barca', 23.6, -7.7, 0, 180);
  },
};

// ---------- under the well: a round dry room, with folding chairs ----------
function camara(w, H) {
  const [X, Z] = WELL, { M, P, K } = w, C = H.cosas, put = (m, s, p, r = 0, o) => w.box(m, s, p, r, { collide: false, ...o }), Y = DEEP, low = Q.level === 'low', SG = low ? 32 : 56;
  /** A turned wall seen from inside: rows of [radius, height], bricks in metres. */
  const giro = (mat, R, seg = SG) => { const g = new THREE.LatheGeometry(R.map(([r, y]) => new THREE.Vector2(r, y)), seg), u = g.attributes.uv, p = g.attributes.position, n = g.attributes.normal, ix = g.index.array; let L = 0; const v = R.map((q, i) => (i ? L += hypot(q[0] - R[i - 1][0], q[1] - R[i - 1][1]) : 0)), rm = max(...R.map(q => q[0])); for (let i = 0; i <= seg; i++) for (let j = 0; j < R.length; j++) u.setXY(i * R.length + j, i / seg * TAU * rm, v[j]); for (let i = 0; i < ix.length; i += 3) [ix[i + 1], ix[i + 2]] = [ix[i + 2], ix[i + 1]]; for (let i = 0; i < n.count; i++) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i)); return w.add(new THREE.Group().add(new THREE.Mesh(g, M[mat])), X, Z, 0, Y); };
  giro('piedraHumeda', [[RC, 0], [RC, 1.02]]); giro('piedra', [[RC, 1.02], [RC - 0.1, 1.04], [RC - 0.12, 1.12], [RC - 0.02, 1.2], [RC + 0.03, 1.2]]); giro('ladrillo', [[RC, 1.2], [RC, 3.45]]);
  giro('piedra', [[RC, 3.45], [RC - 0.16, 3.5], [RC - 0.2, 3.62], [RC - 0.08, 3.72]]); giro('ladrillo', [[RC - 0.08, 3.72], [5.9, 4.35], [5.2, 4.95], [4.2, 5.42], [3.0, 5.72], [1.8, 5.86], [0.86, 5.92]]); giro('piedra', [[0.86, 5.92], [0.72, 5.86], [0.62, 5.92], [0.62, 6.1]], 24); giro('piedraHumeda', [[0.62, 6.1], [0.62, 7.7]], 24);
  { const m = new THREE.Mesh(new THREE.CircleGeometry(0.62, 24).rotateX(PI / 2), new THREE.MeshBasicMaterial({ color: 0x8fb4ff, fog: false })); m.material.userData.own = true; m.position.set(X, Y + 7.66, Z); w.root.add(m); H.boca = m; }
  // the floor: brick on edge in rings round a stone
  { const g = new THREE.CircleGeometry(RC, SG).rotateX(-PI / 2), p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i), -p.getZ(i)); w.add(new THREE.Group().add(new THREE.Mesh(g, M.losa)), X, Z, 0, Y); w.addBox([RC * 2, 0.5, RC * 2], [X, Y - 0.25, Z]); }
  for (let i = 0; i < 20; i++) { const a = i / 20 * TAU; w.blocker([2.1, 5, 0.5], [X + sin(a) * (RC + 0.12), Y + 2.5, Z + cos(a) * (RC + 0.12)], a / RAD); }
  // twelve piers, and in the bays blind arches with the marks of who sat there: numbers scratched in fives
  const N = 12, ox = new THREE.Vector3(); for (let i = 0; i < N; i++) { const a = (i + 0.5) / N * TAU, r = RC - 0.14; w.add(new THREE.Group().add(new THREE.Mesh(boxGeo(0.46, 2.3, 0.34), M.piedra)), X + sin(a) * r, Z + cos(a) * r, a / RAD + 180, Y + 2.3); put('piedra', [0.56, 0.12, 0.44], [X + sin(a) * r, Y + 1.13, Z + cos(a) * r], a / RAD); put('piedra', [0.6, 0.14, 0.46], [X + sin(a) * r, Y + 3.42, Z + cos(a) * r], a / RAD);
    // ribs of the dome
    if (!low || i % 2) { const pts = [[RC - 0.16, 3.7], [5.78, 4.32], [5.1, 4.88], [4.12, 5.34], [2.95, 5.64], [1.75, 5.78], [0.84, 5.84]].map(([q, y]) => new THREE.Vector3(sin(a) * q, y, cos(a) * q)), t = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 14, 0.11, 5); w.add(new THREE.Group().add(new THREE.Mesh(t, M.piedra)), X, Z, 0, Y); } }
  // the way in and out: north, three steps up into the dark
  const zn = Z - RC; put('negro', [1.5, 2.5, 0.1], [X, Y + 1.25, zn + 0.1]); for (const s of [-1, 1]) put('piedra', [0.3, 2.5, 0.4], [X + s * 0.88, Y + 1.25, zn + 0.16]); w.add(K.arquillo ? new THREE.Group().add(new THREE.Mesh(new THREE.TorusGeometry(0.88, 0.17, 6, 14, PI), M.piedra)) : null, X, zn + 0.18, 0, Y + 2.45); { const g = new THREE.CircleGeometry(0.8, 16, 0, PI), m = new THREE.Mesh(g, M.negro); w.add(new THREE.Group().add(m), X, zn + 0.17, 0, Y + 2.45); }
  for (let i = 0; i < 2; i++) put('piedraHumeda', [1.44, 0.17 * (i + 1), 0.3], [X, Y + 0.085 * (i + 1), zn + 0.5 - i * 0.26]);
  // in the middle the jar, on a mill stone, with a candle in its mouth
  { const g = new THREE.Group(); g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.66, 0.26, 28), M.piedra)); w.add(g, X, Z, 0, Y + 0.13); w.addBox([1.0, 0.8, 1.0], [X, Y + 0.4, Z]); }
  C.put('cantaroRoto', X, Y + 0.26, Z, 200, { k: 1.5 });
  { const g = new THREE.Group(), c = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.03, 0.3, 10), M.yeso), f = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.075, 7), M.llama); c.position.y = 0.1; f.position.y = 0.29; g.add(c, f); w.add(g, X, Z, 0, Y + 0.26 + 0.54); } H.vela = w.lamp([X, Y + 1.5, Z], { color: 0xffb060, intensity: 2.0, range: 12 });
  // chairs: two rings open at the north; at the south, he who presides
  const T = [0xe8e0cc, 0x7fa7b8, 0xb8c79a, 0xd8b06a, 0xc98a74]; H.sillas = []; let k = 0;
  const silla = (a, r, o = {}) => { const x = X + sin(a) * r, z = Z + cos(a) * r, yaw = a / RAD + 180 + (o.turn ?? ((k * 37) % 13 - 6)); C.put('silla', x, Y, z, yaw, { tint: T[(k * 3 + 1) % 5] }); H.sillas.push({ x, z, yaw, r }); k++; w.addBox([0.42, 0.9, 0.42], [x, Y + 0.45, z], yaw * RAD); };
  for (const s of [-1, 1]) { for (let i = 0; i < 5; i++) silla(s * (38 + i * 24.5) * RAD, 3.15); for (let i = 0; i < 7; i++) silla(s * (27 + i * 20.5) * RAD, 4.62); }
  for (const [a, t] of [[172, 14], [176, 28]]) C.put('silla', X + sin(a * RAD) * 5.7 * 0.98 + 1.5, Y + 0.02, Z + cos(a * RAD) * 5.7, 90, { lean: [t, 0], tint: 0xb8c79a });      // two that were left folded against the wall
  // what they brought, along the wall
  for (const [a, f] of [[62, () => P.caja({ seed: 4 })], [112, () => P.cesta({ fruit: false, seed: 3 })], [236, () => P.barril()], [250, () => P.cantaro({ kind: 'botijo', seed: 5 })], [298, () => P.caja({ seed: 9 })]]) { const p = f(); p.userData = { ...p.userData, colliders: [] }; w.add(p, X + sin(a * RAD) * 5.72, Z + cos(a * RAD) * 5.72, a, Y); }
  w.shaft([X, Y + 7.6, Z - 0.02], { r: 0.75, h: 7.4 }); w.pickup('tile', X - 3.0, Z + 4.9, Y, { codex: 'tile_tagarete', n: 5 }); w.pickup('duende', X + 3.8, Z - 4.5, Y); w.pickup('duende', X + 3.9, Z + 4.4, Y);
  const pt = (n, x, z, y, r) => w.point(n, X + x, Z + z, Y + y, r); pt('fondo', 0, -4.6, 0, 0); pt('fondoM', 1.25, -4.9, 0, 0); pt('cantaro', 0, 0.3, 0.86, 0); pt('camCabildo', 1.5, -5.4, 2.65, 0); pt('presi', 0, 4.35, 0, 180); pt('salida', 0, -5.6, 0, 180); pt('habla', 0, -1.7, 0, 0); pt('hablaM', 1.15, -2.3, 0, -15); pt('vota', -0.2, -1.05, 0, 0);
}

// ---------- everything that is put in it ----------
function poblar(w, H, R) {
  const { M, P, U, K } = w, C = H.cosas, gfx = w.gfx, low = Q.level === 'low', put = (m, s, p, r = 0, o) => w.box(m, s, p, r, { collide: false, ...o }), lamp = (x, y, z, k, r, c = WARM) => w.lamp([x, y, z], { color: c, intensity: k, range: r }), { x0, z0, x1, z1 } = PATIO, ZD = 24.3, N = (p, o = {}) => { p.userData = { ...p.userData, colliders: [], ...o }; return p; }, vela = o => N(P.vela(o), { lights: [] });
  // --- the paper path: newspapers all the way round, two abreast, and into the passage
  const L = [], sh = (x, z, r) => L.push({ x: x + R.r(-0.05, 0.05), z: z + R.r(-0.05, 0.05), r: r + R.r(-0.22, 0.22) + (R() < 0.5 ? PI : 0), cell: R.i(4), y: 0.013 + (L.length % 5) * 0.0018 }), px = [WET.x0 - 0.37, WET.x0 - 0.9], dz = 0.53;
  for (let z = WET.z0 - 0.4; z < WET.z1 + 0.5; z += dz) { sh(WET.x0 - 0.33, z, PI / 2); if (R() < 0.86) sh(WET.x0 - 0.93, z + 0.2, PI / 2); sh(WET.x1 + 0.33, z + 0.1, PI / 2); if (R() < 0.8) sh(WET.x1 + 0.92, z, PI / 2); }
  for (let x = WET.x0 + 0.2; x < WET.x1; x += dz) { sh(x, WET.z0 - 0.33, 0); if (R() < 0.84) sh(x + 0.2, WET.z0 - 0.94, 0); sh(x + 0.1, WET.z1 + 0.33, 0); if (R() < 0.84) sh(x, WET.z1 + 0.93, 0); }
  for (let x = 9.9; x < x0 + 0.4; x += 0.6) { sh(x, ZD + 0.28, PI / 2); if (R() < 0.7) sh(x + 0.2, ZD - 0.3, PI / 2); } for (const z of [19.6, 19.1]) sh(23.6, z, 0);
  C.papeles(L, WET);
  // --- the middle: the pot of basil, alone on the shining floor
  C.put('maceta', MID[0], 0.014, MID[1], 30, { k: 1.25, solid: [0.4, 0.4, 0.4] }); albahaca(w, MID[0], 0.31, MID[1], 0.27, R);
  // --- east: the bench under the lamp, and the book on it
  C.put('banco', 23.72, 0.012, ZD, -90, { solid: [1.5, 0.46, 0.36], nav: false }); w.navBoxes.push({ size: [0.36, 0.6, 1.6], pos: [24.22, 0.3, ZD], quat: new THREE.Quaternion() }); H.libro = C.free('libro'); H.libro.position.set(23.72, 0.47, ZD - 0.42); H.libro.rotation.y = -PI / 2 + 0.12; w.root.add(H.libro);
  // --- north: the print of the Virgin between the two mouths, her alms and her holy water, and Pipota's taper
  const vx = 17.55, wz = z0 + 0.02; { const g = C.hoja(4, 0.5, 0.697, 2, 0.002, 1).rotateX(PI / 2), G = new THREE.Group(); G.add(new THREE.Mesh(g, C.papel)); w.add(G, vx, wz + 0.012, 0, 1.72); for (const [a, b, x, y] of [[0.6, 0.05, 0, 0.375], [0.6, 0.05, 0, -0.375], [0.05, 0.8, 0.278, 0], [0.05, 0.8, -0.278, 0]]) put('madera', [a, b, 0.045], [vx + x, 1.72 + y, wz + 0.02]); }
  put('madera', [0.86, 0.04, 0.2], [vx, 1.12, wz + 0.1]); for (const s of [-1, 1]) put('madera', [0.04, 0.14, 0.14], [vx + s * 0.34, 1.04, wz + 0.07]); C.put('esportilla', vx - 0.62, 1.42, wz, 0); C.put('almofia', vx + 0.66, 1.02, wz + 0.19, 0, { k: 0.95 }); put('piedra', [0.3, 0.07, 0.2], [vx + 0.66, 1.0, wz + 0.1]);
  w.add(vela({ n: 3, seed: 2 }), vx - 0.05, wz + 0.1, 0, 1.14); H.cirio = lamp(vx, 1.55, wz + 0.95, 0.6, 6, 0xffa850); { const g = C.hoja(5, 0.42, 0.585, 2, 0.004, 3).rotateX(PI / 2), G = new THREE.Group(); G.add(new THREE.Mesh(g, C.papel)); G.rotation.z = 0.03; w.add(new THREE.Group().add(G), x0 + 0.02, 22.1, 90, 1.62); }
  // --- south-west: the jar with a small jar on it
  C.put('cantaroRoto', 12.95, 0.012, 27.5, 40, { solid: [0.4, 0.75, 0.4], nav: false }); C.put('jarrillo', 12.95, 0.40, 27.5, -60); w.add(N(P.cantaro({ kind: 'botijo', seed: 4 })), 12.98, 28.15, 20, 0.012); C.put('esterar', 13.0, 0.012, 21.4, 90); w.addBox([0.3, 0.3, 0.9], [13.0, 0.15, 21.4]);
  // the pail of the one who mops, by the edge
  H.cubo = C.free('cubo'); H.cubo.position.set(14.02, 0.012, 26.3); H.cubo.rotation.y = 0.7; w.root.add(H.cubo); { const m = new THREE.Mesh(new THREE.CircleGeometry(0.148, 20).rotateX(-PI / 2), new THREE.MeshStandardMaterial({ color: 0x6b5a4c, roughness: 0.06, metalness: 0.1 })); m.material.userData.own = true; m.position.y = 0.235; H.cubo.add(m); }
  // --- the corner of the man with the papers: a chair, a crate for a table, a stub of candle
  w.add(N(P.silla({ seed: 1 })), 23.55, 28.95, -135, 0.012); w.add(P.caja({ seed: 6 }), 24.0, 28.1, 8, 0.012); { const G = new THREE.Group(); for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(C.hoja(3, 0.2, 0.28, 1, 0.003, i, 1), C.papel); m.position.set(-0.08 + i * 0.03, 0.003 * i, i * 0.03); m.rotation.y = i * 0.5; G.add(m); } w.add(G, 24.0, 28.1, 0, 0.42); } w.add(vela({ n: 1, seed: 5 }), 24.13, 27.98, 0, 0.42); H.velaC = lamp(23.3, 1.3, 27.85, 0.45, 4.6, 0xffa850);
  // --- the barrel where one is examined
  w.add(P.barril(), 19.55 - 0.6, z0 + 0.42, 0, 0.012); H.mesa = [18.95, 0.9, z0 + 0.42];
  // --- the low room: swords and shields on four nails, the chest, mats
  const lz = 14.24; for (const [x, a] of [[14.75, 7], [15.55, -6]]) C.put('espada', x, 1.98, lz, 0, { lean: [3, a] }); for (const x of [14.35, 16.05]) C.put('broquel', x, 1.62, lz, 0, { k: 1.05 }); for (const x of [14.35, 14.75, 15.55, 16.05]) put('hierro', [0.02, 0.02, 0.07], [x, x === 14.35 || x === 16.05 ? 1.84 : 2.0, lz]);
  C.put('arca', 20.3, 0.01, 14.72, 0, { solid: [1.2, 0.56, 0.6] }); C.put('estera', 15.0, 0.01, 15.6, 4); C.put('estera', 17.5, 0.01, 15.3, -86); C.put('estera', 19.2, 0.01, 16.9, 8); C.put('esterar', 21.45, 0.01, 16.2, 84); C.put('esterar', 21.4, 0.22, 16.3, 97); for (const [s, x] of [['camisa', 20.1], ['pano', 20.6]]) { const m = C.free(s, s === 'pano' ? 0x9a4a3c : 0xd8cfb8); m.rotation.x = -PI / 2 + 0.25; m.position.set(x, 0.42, 14.5); m.scale.setScalar(0.5); w.root.add(m); }
  w.add(vela({ n: 3, seed: 8 }), 17.3, lz + 0.06, 0, 1.3); put('madera', [0.4, 0.04, 0.16], [17.3, 1.28, lz + 0.06]); lamp(17.0, 1.9, 15.3, 0.6, 6.4, 0xffa850);
  // --- pots along the walls of the courtyard and up the stair, as in every courtyard of this city
  for (const [x, z, r, s] of [[12.62, 21.0, 90, 3], [12.62, 26.4, 90, 8], [24.38, 22.2, -90, 5], [24.38, 26.3, -90, 6], [16.5, z1 - 0.17, 180, 2], [18.6, z1 - 0.17, 180, 7], [20.9, z0 + 0.02 + 2.4, 0, 9]].slice(0, 6)) for (const y of [1.55, 2.15]) if ((s + y * 20) % 3 | 0) w.add(P.maceta({ kind: 'wall', seed: s + y }), x, z, r, y);
  for (const [x, z, s] of [[24.05, 21.5, 2], [13.0, 29.2, 5], [22.0, 29.45, 4]]) w.add(P.maceta({ kind: 'floor', seed: s }), x, z, 0, 0.012); w.add(P.maceta({ kind: 'row', seed: 6 }), WET.x1 + 0.05, 22.6, 90, UP + 1.0); w.add(P.maceta({ kind: 'row', seed: 9 }), 17.0, WET.z1 + 0.08, 0, UP + 1.0);
  // --- the washing: two lines from wall to wall and a short one, over the wet floor
  const W1 = 0xf2ece0, W2 = 0xe6dcc6, AZUL = 0x8fa6b8, ROJO = 0xa8443a, OCRE = 0xcaa25e; H.ropa = [
    C.tender([16.3, 5.15, z0 + 0.05], [16.3, 5.0, z1 + 1.35], 0.34, [['sabana', W1, 0.16], ['camisa', W2, 0.16], ['calzon', W1, 0.12], ['media', ROJO, 0.07], ['media', ROJO, 0.14], ['pano', AZUL, 0.12], ['camisa', W1]], 2.2),
    C.tender([20.3, 4.95, z0 + 0.05], [20.3, 5.1, z1 + 1.35], 0.36, [['calzon', W2, 0.14], ['sabanab', W1, 0.16], ['media', 0x4a5a52, 0.06], ['media', 0x4a5a52, 0.12], ['camisa', OCRE, 0.16], ['sabana', W2, 0.12], ['pano', W1]], 2.5),
    C.tender([x0 - 0.3, 5.5, 27.1], [WET.x1 + 0.06, 5.35, 22.4], 0.3, [['pano', ROJO, 0.1], ['pano', W1, 0.1], ['camisa', W1, 0.2], ['media', W2, 0.06], ['media', W2, 1.3], ['pano', OCRE, 0.1], ['calzon', W1]], 2.0)];
  put('madera', [0.1, 2.5, 0.1], [x0 - 0.32, 4.4, 27.1]);
  // --- the street: the wet step, crates, pots; the manhole they come out of
  mojado(w, 0.95, 24.35, 2.3, 3.0, 5); mojado(w, 0.2, 21.4, 1.1, 2.6, 9); w.add(P.tapaNo8do(), 0.3, 47.6, 12, 0.006); w.add(P.maceta({ kind: 'floor', seed: 3 }), 1.72, 26.1, 0); w.add(P.maceta({ kind: 'floor', seed: 8 }), 1.72, 22.2, 0); w.add(P.maceta({ kind: 'wall', seed: 4 }), 2.0, 26.9, -90, 1.7); w.add(P.maceta({ kind: 'wall', seed: 7 }), 2.0, 21.5, -90, 1.9);
  for (const [p, x, z, r] of [[P.caja({ seed: 3 }), 1.68, 31.2, 0], [P.caja({ seed: 5 }), 1.66, 31.85, 90], [P.barril(), 1.62, 35.6, 0], [P.cantaro({ kind: 'tinaja', seed: 2 }), -1.0, 34.0, 0], [P.cantaro({ kind: 'cantaro', seed: 7 }), -1.05, 33.1, 40], [P.caja({ seed: 8 }), -1.1, 19.0, 0]]) w.add(p, x, z, r);
  C.put('esterar', 1.62, 0, 18.4, 0, { lean: [0, 0] }); C.put('fregona', 1.86, 1.2, 25.35, 0, { lean: [-3, 5] });
  mirilla(w, H);
  { const s = stall(w, 'perdidos', 0.35, 52.6, 180), k = s.anchor('keeper'); w.point('paqui', k.x, k.z, null, 180); }
  w.pickup('tile', 1.35, 10.2, 0, { codex: 'tile_troya', n: 2 });
  for (const [x, z, y] of [[-1.0, 28.6, 0], [1.3, 14.6, 0], [0.4, 5.2, 0], [13.7, 17.9, 0.02], [13.3, 21.6, UP], [3.4, 18.4, AZ], [3.2, 39.6, AZ], [5.0, 46.2, 0]]) w.pickup('duende', x, z, y);
  for (const [x, z, y] of [[4.2, 28.8, AZ], [11.6, 19.6, AZ], [12.4, 37.0, AZ]]) w.pickup('orange', x, z, y);
  // --- the yard and its well; the roofs
  const well = U.well(); w.add(well, WELL[0], WELL[1], 20); w.add(P.maceta({ kind: 'floor', seed: 11 }), 5.0, 41.4, 0); w.add(P.barril(), 4.6, 44.6, 0); w.add(P.tendedero?.({ len: 4.4, seed: 3 }) ?? new THREE.Group(), 9.4, 41.6, 0); w.add(P.caja({ seed: 12 }), 11.9, 46.6, 14); lamp(8.4, 3.4, 47.0, 0.55, 6.5);
  { const f = P.farol({ kind: 'wall' }); f.userData.lights = []; w.add(f, 8.4, 47.15, 180, 3.6); }
  for (const [x, z, y, s] of [[3.2, 28.9, AZ, 4], [11.9, 24.8, AZ, 6], [4.0, 39.8, AZ, 7]]) w.add(P.maceta({ kind: 'floor', seed: s }), x, z, 0, y); w.add(N(P.silla({ seed: 3 })), 4.4, 20.2, 130, AZ); C.put('estera', 5.4, AZ, 21.4, 30); w.add(P.cantaro({ kind: 'botijo', seed: 9 }), 4.7, 21.0, 0, AZ);
  // the ridge: a row of tiles over the tiled roof; the third from the left (seen from the north) is loose
  H.tejas = []; for (let i = 0; i < 7; i++) { const g = new THREE.CylinderGeometry(0.105, 0.125, 0.44, 9, 1, true, -PI / 2, PI).rotateZ(PI / 2).rotateX(PI / 2 * 0), o = new THREE.Mesh(g, M.teja); o.material.side === THREE.DoubleSide; const h = new THREE.Group(); h.add(o); h.position.set(8.12 + i * 0.4, AZ + 1.0, 33); h.rotation.z = (R() - 0.5) * 0.05; h.traverse(q => { if (q.isMesh) q.castShadow = q.receiveShadow = true; }); w.root.add(h); H.tejas.push(h); }
  // --- the boat of the cousin
  if (w.eng.U2?.quay) { const q = w.eng.U2.quay({ len: 6 }), b = q.getObjectByName('boat'); if (b) { b.removeFromParent(); b.userData = {}; b.position.set(0, 0, 0); b.rotation.set(0, 0, 0); b.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; } }); const g = H.barca = new THREE.Group(); g.add(b); g.position.set(23.6, -1.15, -10.3); w.root.add(g); } } put('piedraHumeda', [2.2, 0.5, 0.9], [23.6, -0.62, -9.2]); w.add(P.farol({ kind: 'post' }), 26.6, -7.5, 0);

  // ---------- what goes on by itself ----------
  const seen = { pools: null }, C0 = new THREE.Color(0), inP = l => l.pos.x > x0 - 1 && l.pos.x < x1 + 0.4 && l.pos.z > z0 - 0.4 && l.pos.z < z1 + 1.4 && l.pos.y < 7, base = { ...gfx.mood }, zone = { k: -1, want: 0, sub: -1 }; let t = 0;
  H.zona = { patio: { hemi: base.hemi * 0.62, keyI: base.keyI * 0.42 }, pozo: { hemi: base.hemi * 0.5, keyI: 0.02 } };
  H.tick = dt => { t += dt; C.time.value += dt; H.suelo.tick(dt); H.suelo.U.time.value += dt;
    // the discs of light that the engine lays under each lamp are for dry stone: here the floor itself shines
    if (gfx.pools && gfx.pools !== seen.pools) { seen.pools = gfx.pools; gfx.lamps.forEach((l, i) => { if (inP(l) || l.pos.y < -3) gfx.pools.setColorAt(i, C0); }); gfx.pools.instanceColor.needsUpdate = true; }
    // flames
    H.cirio.intensity = 0.6 + 0.05 * sin(t * 9.1) * sin(t * 5.3); H.vela.intensity = 2.0 + 0.15 * sin(t * 8.3) * sin(t * 3.7);
    // darker inside than in the street, so that the lamp and the taper are what one sees by
    const p = w.eng.gfx.camera.position, sub = p.y < -1.5 ? 1 : 0, inside = sub || (p.x > 2.4 && p.x < x1 + 0.2 && p.z > 14 && p.z < z1 + 1.4 && p.y < 7 && !(p.x < x0 && p.y > UP)) ? 1 : 0; zone.want = inside; const d = zone.want - (zone.k < 0 ? zone.want : zone.k); const k = zone.k < 0 ? zone.want : zone.k + Math.sign(d) * min(abs(d), dt * 1.6);
    if (k !== zone.k || sub !== zone.sub) { const T = sub ? H.zona.pozo : H.zona.patio, q = sub ? 1 : k; zone.k = k; zone.sub = sub; if (gfx.moodName === 'below') { gfx.mood.hemi = base.hemi + (T.hemi - base.hemi) * q; gfx.mood.keyI = base.keyI + (T.keyI - base.keyI) * q; gfx.applyMood(); } }
    if (H.barca) { H.barca.position.y = -1.15 + 0.03 * sin(t * 0.9); H.barca.rotation.z = 0.02 * sin(t * 0.7); }
  };
}
/** Where the mop water has run out under the door: the stones are dark and shine. */
function mojado(w, x, z, W, D, seed) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const k = c.getContext('2d'), R = rng(seed), im = k.createImageData(128, 128); const w1 = [1, 2, 3, 5, 8].map(n => [n, R() * 6.3, 0.16 / n ** 0.8]);
  for (let j = 0; j < 128; j++) for (let i = 0; i < 128; i++) { const u = (i - 63.5) / 60, v = (j - 63.5) / 60, a = atan2(v, u), e = 0.8 + w1.reduce((s, [n, p, h]) => s + h * sin(n * a + p), 0), d = (e - hypot(u, v)) / 0.17, t = max(0, min(1, d)); im.data[(j * 128 + i) * 4 + 3] = 255 * t * t * (3 - 2 * t); } k.putImageData(im, 0, 0);
  const t = new THREE.CanvasTexture(c), m = new THREE.MeshStandardMaterial({ name: 'mojado', color: 0x07090c, alphaMap: null, map: null, roughness: 0.1, metalness: 0, transparent: true, opacity: 0.62, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); m.map = t; t.colorSpace = THREE.SRGBColorSpace; m.color.set(0xffffff); m.userData.own = true;
  for (let i = 0; i < im.data.length; i += 4) { im.data[i] = 12; im.data[i + 1] = 13; im.data[i + 2] = 17; } k.putImageData(im, 0, 0);
  const o = new THREE.Mesh(new THREE.PlaneGeometry(W, D).rotateX(-PI / 2), m); o.position.set(x, 0.012, z); o.receiveShadow = true; o.name = 'charco'; w.root.add(o); return o;
}
/** A bush of basil: a tight ball of small leaves. */
function albahaca(w, x, y, z, r, R) {
  const m = w.M.hojas; if (!m) return; const G = [], n = Q.level === 'low' ? 46 : 90, g0 = PI * (3 - Math.sqrt(5)), q = new THREE.Quaternion(), f = V(0, 0, 1), d = V();
  for (let i = 0; i < n; i++) { const u = 1 - (i + 0.5) / n * 1.45, s = Math.sqrt(max(0, 1 - u * u)), a = i * g0; d.set(sin(a) * s, u, cos(a) * s); const g = new THREE.PlaneGeometry(r * 0.62, r * 0.62), U = g.attributes.uv, c = i % 3 ? 0 : 1, W = 0.25; for (let k = 0; k < 4; k++) U.setXY(k, (c % 4 + 0.03 + U.getX(k) * 0.94) * W, 1 - (Math.floor(c / 4) + 0.03 + (1 - U.getY(k)) * 0.94) * W); q.setFromUnitVectors(f, d); g.applyQuaternion(q); g.rotateY(0); g.translate(x + d.x * r * 0.86, y + r * 0.42 + d.y * r * 0.86, z + d.z * r * 0.86); const nn = g.attributes.normal; for (let k = 0; k < 4; k++) nn.setXYZ(k, d.x, d.y * 0.8 + 0.25, d.z); G.push(g); }
  const o = new THREE.Group(); for (const g of G) o.add(new THREE.Mesh(g, m)); w.add(o, 0, 0);
}

/** The peephole on the leaf of the door, with an eye in it. H.ojo.tick(dt, at) makes it look; .llora (0..1) wets it; .abre (0..1) is the lid. */
function mirilla(w, H) {
  const leaf = w.doors.monipodio.leaves[0], C = H.cosas, own = m => { m.userData.own = true; return m; }, G = new THREE.Group(); leaf.updateWorldMatrix(true, true); const bb = new THREE.Box3().setFromObject(leaf), x = bb.min.x;
  const marco = C.free('mirilla', null, true); marco.scale.set(0.98, 0.98, 1.8); const hueco = new THREE.Mesh(new THREE.PlaneGeometry(0.19, 0.125), own(new THREE.MeshBasicMaterial({ color: 0x030202 }))); hueco.position.z = 0.002;
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 128; const c = cv.getContext('2d'); c.fillStyle = '#e9e2d6'; c.fillRect(0, 0, 256, 128); c.strokeStyle = 'rgba(170,60,50,.35)'; for (let i = 0; i < 26; i++) { c.lineWidth = 0.6 + (i % 3) * 0.4; c.beginPath(); const y = 20 + (i * 37) % 90, s = i % 2 ? 1 : -1, x0 = 64 + s * 46; c.moveTo(x0, y); c.quadraticCurveTo(x0 - s * 9, y + 5, x0 - s * 20, y - 3 + (i % 5) * 2); c.stroke(); }
  const ir = c.createRadialGradient(64, 64, 4, 64, 64, 19); ir.addColorStop(0, '#1d5a52'); ir.addColorStop(0.55, '#3f9a88'); ir.addColorStop(0.9, '#1c4a46'); ir.addColorStop(1, '#0c2422'); c.fillStyle = ir; c.beginPath(); c.arc(64, 64, 19, 0, 7); c.fill(); c.strokeStyle = 'rgba(190,240,225,.4)'; c.lineWidth = 1; for (let i = 0; i < 22; i++) { const a = i / 22 * TAU; c.beginPath(); c.moveTo(64 + cos(a) * 9, 64 + sin(a) * 9); c.lineTo(64 + cos(a) * 17, 64 + sin(a) * 17); c.stroke(); } c.fillStyle = '#050505'; c.beginPath(); c.arc(64, 64, 8, 0, 7); c.fill();
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; const PIEL = 0x9c7058, piel = own(new THREE.MeshStandardMaterial({ color: PIEL, roughness: 0.55, side: THREE.DoubleSide, emissive: 0x1c4a44, emissiveIntensity: 0.12 })), bola = new THREE.Mesh(new THREE.SphereGeometry(0.026, 28, 18), own(new THREE.MeshStandardMaterial({ map: t, roughness: 0.12, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.16 })));
  // the piece of face round the eye, painted: the brow, the side of the nose, and the dark of the passage where the face goes away from the hole
  const fc = document.createElement('canvas'); fc.width = 384; fc.height = 256; const f = fc.getContext('2d'), rn = rng(41); { const px = (x, y, r, s) => { const g = f.createRadialGradient(x, y, 0, x, y, r); for (const [o, c] of s) g.addColorStop(o, c); f.fillStyle = g; f.fillRect(0, 0, 384, 256); };
    f.fillStyle = '#9c7058'; f.fillRect(0, 0, 384, 256); px(330, 150, 120, [[0, 'rgba(196,148,120,.9)'], [0.6, 'rgba(170,120,96,.4)'], [1, 'rgba(170,120,96,0)']]); px(262, 120, 62, [[0, 'rgba(74,40,34,.75)'], [1, 'rgba(74,40,34,0)']]); px(192, 134, 92, [[0, 'rgba(70,38,34,.95)'], [0.55, 'rgba(92,54,44,.75)'], [1, 'rgba(120,80,62,0)']]); px(150, 226, 90, [[0, 'rgba(190,130,108,.55)'], [1, 'rgba(190,130,108,0)']]);
    for (let i = 0; i < 260; i++) { const u = rn(), x = 82 + u * 200, y = 62 - Math.sin(u * 2.6) * 26 + rn.range(-9, 9) * (1 - u * 0.4), a = -0.5 + u * 0.75; f.strokeStyle = `rgba(22,14,11,${0.35 + rn() * 0.5})`; f.lineWidth = 1 + rn() * 1.6; f.beginPath(); f.moveTo(x, y); f.lineTo(x - Math.cos(a) * 17, y + Math.sin(a) * 9 + 3); f.stroke(); }
    for (let i = 0; i < 700; i++) { f.fillStyle = `rgba(${rn() < 0.5 ? '40,20,16' : '220,170,140'},${rn() * 0.09})`; f.fillRect(rn() * 384, rn() * 256, 1.5, 1.5); }
    for (const [x, y, l] of [[70, 40, 30], [120, 190, 22], [292, 200, 26], [40, 150, 20], [236, 30, 16]]) { const g = f.createLinearGradient(x, y, x, y + l); g.addColorStop(0, 'rgba(214,240,235,0)'); g.addColorStop(0.8, 'rgba(214,240,235,.35)'); g.addColorStop(1, 'rgba(240,255,250,.7)'); f.strokeStyle = g; f.lineWidth = 2.6; f.lineCap = 'round'; f.beginPath(); f.moveTo(x, y); f.lineTo(x + 2, y + l); f.stroke(); }      // he is always wet
    px(200, 128, 215, [[0, 'rgba(2,3,4,0)'], [0.5, 'rgba(2,3,4,.12)'], [0.8, 'rgba(2,3,4,.72)'], [1, 'rgba(2,3,4,1)']]); }
  const ft = new THREE.CanvasTexture(fc); ft.colorSpace = THREE.SRGBColorSpace; const cara = new THREE.Mesh(new THREE.PlaneGeometry(0.19, 0.125), own(new THREE.MeshStandardMaterial({ map: ft, roughness: 0.42 }))); cara.position.z = 0.0035;
  const cap = () => { const g = new THREE.Group(), m = new THREE.Mesh(new THREE.SphereGeometry(0.0284, 24, 10, 0, TAU, 0, PI / 2), piel), l = new THREE.Mesh(new THREE.TorusGeometry(0.0283, 0.0011, 5, 22, PI).rotateX(PI / 2), own(new THREE.MeshStandardMaterial({ color: 0x1c100d, roughness: 0.8 }))); g.add(m, l); return g; }, ojo = new THREE.Group(), lid = cap(), lidB = cap(); lidB.children[1].scale.setScalar(0.995);
  const lagr = new THREE.Mesh(new THREE.SphereGeometry(0.0052, 10, 8), own(new THREE.MeshPhysicalMaterial({ color: 0xdff4ff, roughness: 0.02, transparent: true, opacity: 0.75 }))); lagr.scale.y = 1.5; lagr.visible = false;
  ojo.add(bola, lid, lidB, lagr); ojo.position.set(0, -0.003, -0.007); hueco.position.z = 0.001; G.add(hueco, cara, ojo, marco); G.position.set(x - 0.002, 1.17, 24.3); G.rotation.y = -PI / 2; w.root.add(G); G.updateWorldMatrix(true, true); leaf.attach(G); G.traverse(o => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = true; } });
  const q = V(), T0 = { t: 0, blink: 2 }, O = H.ojo = { g: ojo, abre: 1, llora: 0, tick(dt, at) { T0.t += dt; T0.blink -= dt; if (T0.blink < -0.16) T0.blink = 1.6 + Math.random() * 3; const k = T0.blink < 0 ? 1 - sin(min(1, -T0.blink / 0.16) * PI) : 1, a = O.abre * k; q.copy(at); G.worldToLocal(q); const yaw = Math.atan2(q.x, max(0.2, q.z)), pit = Math.atan2(-q.y, hypot(q.x, q.z)); bola.rotation.set(max(-0.5, min(0.5, pit)), max(-0.6, min(0.6, yaw)), 0, 'YXZ'); lid.rotation.x = 0.3 - 0.86 * a + max(-0.15, min(0.2, pit * 0.5)); lidB.rotation.x = PI + 0.3 + 0.42 * a; bola.material.roughness = 0.12 - 0.09 * O.llora; bola.material.emissiveIntensity = 0.14 + 0.16 * O.llora; lagr.visible = O.llora > 0.4; lagr.position.set(0.004, -0.019 - 0.05 * max(0, O.llora - 0.5), 0.019 - 0.012 * max(0, O.llora - 0.5)); } };
}
