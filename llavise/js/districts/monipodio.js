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
import { makeSuelo, dropTex } from './monipodio_suelo.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), RAD = Math.PI / 180, { sin, cos, hypot, atan2, max, min, abs, PI, floor } = Math, TAU = PI * 2;
export const PATIO = { x0: 12.6, z0: 18.8, x1: 24.4, z1: 29.8 }, WET = { x0: 14.3, z0: 20.5, x1: 22.7, z1: 28.1 }, MID = [18.5, 24.3], WELL = [8.4, 43.9], UP = 3.2, AZ = 3.5, DEEP = -8.2, RC = 6.3;
const WARM = 0xffb45e, COLD = 0xfff1d0;

export default {
  id: 'monipodio', name: 'El patio de Monipodio', music: 'mendigos', room: 0.25,
  async build(w, variant, game) {
    const { K, U, P, M } = w, gfx = w.gfx, H = w.handles = { variant }, map = await loadMap('monipodio'), R = rng(1613);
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
    w.add(K.wall({ w: 12.2, h: 6.5, t: 0.4, ...Z, coping: 'flat', openings: [{ x: 15.35 - cx, w: 1.5, h: 2.2, kind: 'arch' }, { x: 20.2 - cx, w: 1.7, h: 2.2, kind: 'arch' }, { x: 23.55 - cx, w: 1.05, h: 2.05, kind: 'gap' }] }), cx, z0 - 0.2, 0);
    w.add(K.wall({ w: 11.4, h: 6.6, t: 0.4, ...Z, coping: 'none' }), x1 + 0.2, cz, -90);
    w.box('cal', [2.1, UP, 0.3], [x0 + 0.95 - 0.1, UP / 2, z1 + 1.45]); w.add(K.wall({ w: 12.2, h: 7, t: 0.4, ...Z, coping: 'flat' }), cx, z1 + 1.6, 180);                          // south, behind the stair
    w.box('cal', [0.3, UP, 1.4], [x0 + 0.05, UP / 2, z1 + 0.7]);
    w.box('cal', [3.0, UP, 0.3], [x1 - 1.5, UP / 2, z1 + 0.15]); put('almagra', [3.0, 0.95, 0.36], [x1 - 1.5, 0.475, z1 + 0.15]);

    const post = (x, z, y = 0, h = 2.76) => { if (!y) put('piedra', [0.27, 0.2, 0.27], [x, 0.1, z]); w.box('madera', [0.15, h, 0.15], [x, y + h / 2, z], 0, { nav: !y }); put('madera', [0.2, 0.1, 0.2], [x, y + (y ? 0.05 : 0.25), z]); };
    const zap = (x, z, ax, y = 2.76) => { put('madera', ax ? [0.86, 0.13, 0.16] : [0.16, 0.13, 0.86], [x, y - 0.065, z]); put('madera', ax ? [0.5, 0.1, 0.15] : [0.15, 0.1, 0.5], [x, y - 0.175, z]); };
    const px = [0, 1, 2, 3].map(i => WET.x0 + i * (WET.x1 - WET.x0) / 3), pz = [0, 1, 2, 3].map(i => WET.z0 + i * (WET.z1 - WET.z0) / 3), g0 = 0.09;
    for (const x of px) for (const z of [WET.z0 - g0, WET.z1 + g0]) { const X = x === px[0] ? x - g0 : x === px[3] ? x + g0 : x; post(X, z); zap(X, z, 1); } for (const z of [pz[1], pz[2]]) for (const x of [WET.x0 - g0, WET.x1 + g0]) { post(x, z); zap(x, z, 0); }
    // beams, joists, boards; the deck above
    const wx = WET.x1 - WET.x0 + 0.5, wz = WET.z1 - WET.z0 + 0.5; for (const z of [WET.z0 - g0, WET.z1 + g0]) put('madera', [wx, 0.2, 0.17], [cx, 2.86, z]); for (const x of [WET.x0 - g0, WET.x1 + g0]) put('madera', [0.17, 0.2, wz], [x, 2.86, ZD]);
    const deck = (a, b, c, d) => { put('maderaClara', [c - a, 0.05, d - b], [(a + c) / 2, 3.09, (b + d) / 2]); w.box('barro', [c - a, 0.09, d - b], [(a + c) / 2, UP - 0.045, (b + d) / 2]); };
    deck(x0 - 0.4, z0, WET.x0 - 0.02, z1 + 0.1); deck(WET.x1 + 0.02, z0, x1, z1); deck(WET.x0 - 0.02, WET.z1 + 0.02, WET.x1 + 0.02, z1 + 0.1); put('maderaClara', [wx - 0.4, 0.05, 1.7], [cx, 3.09, z0 + 0.85]);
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
    w.door('postigo', K.door({ w: 1.05, h: 2.05, kind: 'plank', t: 0.4, frame: 'almagra' }), 23.55, z0 - 0.2, 0, { script: true, swing: -1.6 });

    // ---------- up: the stair, the roofs ----------
    w.add(K.stairs({ w: 1.12, steps: 18, rise: UP / 18, run: 0.29, mat: 'barro', sides: true }), 17.35, z1 + 0.72, -90); w.box('barro', [1.6, 0.12, 1.3], [20.75, UP - 0.06, z1 + 0.72]); w.box('cal', [0.25, 4.1, 1.3], [21.65, 2.05, z1 + 0.72]); w.box('cal', [1.4, 2.9, 1.2], [20.7, 1.45, z1 + 0.74]);
    // 1: the flat roof over the passage
    w.box('barro', [10.4, 0.3, 12.3], [7.4, AZ - 0.15, front]); w.box('cal', [10.2, 1.05, 0.3], [7.5, AZ + 0.5, 17.5]); w.box('cal', [5.6, 6.8, 4.2], [9.8, 3.4, 15.4], 0, { nav: false }); put('cal', [0.1, 0.35, 11.2], [x0 - 0.42, UP + 0.13, ZD]);
    w.box('cal', [0.35, 6.2, 1.2], [x0 - 0.2, 3.1, 18.2]);
    // 2: tiles
    const T = K.roof({ w: 10.7, d: 6.5, pitch: 0.32 }); T.userData.colliders = []; w.add(T, 7.35, 33, 0, AZ - 0.02); const sl = atan2(1.04, 3.25); for (const s of [1, -1]) w.addBox([10.4, 0.3, hypot(3.25, 1.04)], [7.4, AZ + 0.52 - 0.15 + 0.03, 33 + s * 1.62], 0, [s * sl, 0, 0]);
    const chim = (x, z, y, h, W = 0.75) => { w.box('cal', [W, h, W], [x, y + h / 2, z]); put('ladrillo', [W + 0.12, 0.1, W + 0.12], [x, y + h, z]); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) put('ladrillo', [0.13, 0.26, 0.13], [x + a * (W / 2 - 0.07), y + h + 0.18, z + b * (W / 2 - 0.07)]); put('teja', [W + 0.16, 0.07, W + 0.16], [x, y + h + 0.34, z]); };
    chim(7.45, 33, AZ + 0.6, 1.9, 0.9); w.box('cal', [1.9, 3.4, 6.4], [11.65, AZ + 1.7, 33]); w.box('cal', [0.5, 1.15, 0.5], [6.75, AZ + 1.35, 33]);
    // 3: flat again, and down to the yard
    w.box('barro', [12.4, 0.3, 4.4], [8.4, AZ - 0.15, 38.3]); w.box('cal', [8.6, 0.85, 0.25], [8.3, AZ + 0.42, 40.42]); w.box('cal', [0.25, 0.85, 0.3], [12.75, AZ + 0.42, 40.42]); w.box('cal', [12.4, AZ - 0.3, 0.3], [8.4, (AZ - 0.3) / 2, 40.35]);
    w.add(K.stairs({ w: 1.1, steps: 20, rise: AZ / 20, run: 0.29, mat: 'barro', sides: true }), 13.6, 43.4, 0);
    // the yard
    w.ground('tierra', 3.9, 40.4, 14.6, 47.3, 0); w.box('cal', [0.3, 6.6, 7], [3.9, 3.3, 43.85]); put('almagra', [0.34, 0.9, 7], [3.92, 0.45, 43.85]); w.box('cal', [10.8, 6.8, 0.3], [9.2, 3.4, 47.3]); put('albero', [10.8, 0.9, 0.36], [9.2, 0.45, 47.28]); put('almagra', [9, 0.9, 0.06], [8.6, 0.45, 40.53]);
    houseRow(w, 14.45, 36.2, 14.45, 47.4, -90, { depth: 6, floors: 3, seed: 91, lit: 0.45, each: 5.6, style: 'triana', lantern: false });
    for (const [x, y, s, l] of [[6, 1.2, 3, 0], [10.6, 4.1, 4, 1], [6.4, 4.1, 6, 0]]) w.add(K.window({ w: 0.9, h: 1.4, lit: !!l, seed: s }), x, 47.15, 180, y);
    // masses round it, so that from the roofs it is a block
    const mass = (a, b, c, d, h, m = 'cal') => { w.box(m, [c - a, h, d - b], [(a + c) / 2, h / 2, (b + d) / 2], 0, { nav: false }); put('barro', [c - a - 0.5, 0.05, d - b - 0.5], [(a + c) / 2, h + 0.03, (b + d) / 2]); for (const [q, s] of [[[c - a, 0.6, 0.25], [(a + c) / 2, h + 0.3, b + 0.12]], [[c - a, 0.6, 0.25], [(a + c) / 2, h + 0.3, d - 0.12]], [[0.25, 0.6, d - b], [a + 0.12, h + 0.3, (b + d) / 2]], [[0.25, 0.6, d - b], [c - 0.12, h + 0.3, (b + d) / 2]]]) put(m, q, s); };
    mass(x1 + 0.4, 16, 30, 36, 7.4); mass(x0 + 0.2, z1 + 1.8, x1 + 0.4, 36.2, 7); mass(13.0, 13.6, 24.9, 14.2, 6.4); mass(20.4, 36.2, 30, 48, 8.2);
    w.blocker([0.6, 9, 16], [30.3, 4.5, 14], 0, { nav: false });

    // ---------- the river: the bank of Betis and the far side ----------
    const EZ = -8.5, YW = -1.15; H.rio = w.water(-30, -66, 48, EZ - 0.35, YW, { reflect: true, flow: 0.8, ripple: 0.35 }); w.ground('negro', -30, -66, 48, EZ - 0.3, -2.6, { nav: false });
    put('piedraHumeda', [78, 2.7, 0.7], [9, -1.35, EZ - 0.3]); w.ground('losa', -16.5, EZ - 0.6, 34.5, -6.6, -0.002);
    for (const [a, b] of [[-16.5, 21.6], [25.6, 34.5]]) { w.box('ladrillo', [b - a, 0.9, 0.4], [(a + b) / 2, 0.45, EZ - 0.35]); put('piedra', [b - a + 0.05, 0.11, 0.54], [(a + b) / 2, 0.95, EZ - 0.35]); w.blocker([b - a, 4, 0.3], [(a + b) / 2, 2, EZ - 0.4], 0, { nav: false }); }
    H.quayGate = null; closeStreet(w, -16.4, 0.2, 17.6, 90, 5, 0.25); closeStreet(w, 34.4, -1, 15.6, -90, 6, 0.25);
    houseRow(w, -30, -66, 48, -66, 0, { depth: 5, floors: 3, seed: 61, lit: 0.55, each: 8, lantern: false }); if (w.eng.U2?.torreOro) { const t = w.eng.U2.torreOro(); t.userData.colliders = []; t.userData.lights = []; t.scale.setScalar(0.8); const o = new THREE.Group(); o.userData = { ...t.userData, colliders: [], lights: [], anchors: {} }; o.add(t); w.add(o, 28, -58, 20, -1); }

    // ---------- light: one lamp of oil, one taper ----------
    const lamp = (x, y, z, k, r, c = WARM) => w.lamp([x, y, z], { color: c, intensity: k, range: r });
    w.add(P.farol({ kind: 'hanging' }), WET.x1 + g0 - 0.02, ZD, 0, 3.72);                     // from the beam in front of the bench
    w.add(P.farol({ kind: 'wall' }), 2.0, 22.9, -90, 2.5);                                    // the one lit door of the street
    w.shaft([19.6, 20.5, 25.4], { r: 1.5 }); w.shaft([9.2, 20.5, 38.4], { r: 1.2 });

    // ---------- the wet floor ----------
    const S = H.suelo = await makeSuelo(w, { rect: PATIO, wet: WET, y: 0.012, room: [x0, 0, z0, x1, 6.4, z1 + 1.4] });
    H.river = gfx.reflect; H.patioMirror = gfx.reflect ? { ...gfx.reflect, mesh: S.mesh, y: 0.012 } : null;
    H.espejo = where => { if (!H.river) return; const p = where === 'patio'; gfx.reflect = p ? H.patioMirror : H.river; S.on(p); H.where = where; };
    // people walk round the wet part, never over it: it is a hole in the nav mesh, not a wall
    w.navBoxes.push({ size: [WET.x1 - WET.x0 + 0.02, 2.5, WET.z1 - WET.z0 + 0.02], pos: [cx, 1.25, ZD], quat: new THREE.Quaternion() });
    camara(w, H);
    poblar(w, H, R);

    // ---------- places ----------
    const pt = (n, x, z, y = null, r = 0) => w.point(n, x, z, y, r);
    pt('start', 0.3, 46.2, 0, 180); pt('madejaStart', 1.2, 47.4, 0, 180); pt('boca', 0.3, 48.4, 0, 180); pt('puerta_m', 0.7, ZD, 0, 90); pt('mirilla', 2.0, ZD, 1.15, 90); pt('tileTroya', 1.2, 10.4, 0, -90);
    pt('zaguan', 9.6, ZD, 0, 90); pt('orilla', 13.3, 25.5, 0, 90); pt('entra', 12.9, ZD, 0, 90); pt('mesaExamen', 20.0, 19.62, 0, 180); pt('estampa', 17.75, 19.4, 0, 180); pt('banco', 23.75, ZD, 0.45, -90); pt('bancoS', 23.35, ZD, 0, 90); pt('rincon_c', 23.0, 28.6, 0, 135); pt('escaleraM', 13.9, 30.4, 0, 90); pt('arribaM', 20.7, 28.9, UP, 180);
    pt('bajaM', 13.4, 19.75, 0, 90); pt('postigo_m', 23.55, 19.5, 0, 180); pt('camBanco', 13.4, ZD + 0.1, 1.45, 90); pt('tejado1', 9.2, 28.9, AZ, 0); pt('tejado2', 9.3, 35.7, AZ, 0); pt('tejado3', 10.4, 39.4, AZ, 0); pt('bajadaP', 13.6, 47.0, 0, -90); pt('pozo', WELL[0] + 1.6, WELL[1] - 0.6, 0, -110); pt('barca', 23.6, -7.7, 0, 180); pt('paqui', -6.6, 38.4, 0, 90);
  },
};

function camara(w, H) {}
function poblar(w, H, R) {}
