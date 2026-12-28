// El Jueves, the market that is always Thursday, on the real plan of Calle Feria (assets/map/jueves.json; tools/map says how it is made).
//   Calle Feria (x about 2, z 32 to -12), the market street, with the long stair from a grate in the vault coming down in the middle of it (z 58 to 32)
//   the crossing of Feria and Peris Mencheta before the church of Omnium Sanctorum: the square. The church's forecourt, fenced off Above, is open here: las Gradas
//   Calle Feria north of the crossing: the Holy Office's checkpoint (z -44)
//   the quiet way round: the Corral del Candao, inside the block between Feria and Guadiana, out by its back door to Calle Guadiana, north to Peris Mencheta,
//   and the blind pocket where Peris Mencheta widens (x -36, z -45), shut by a piece of the old wall with the condemned arch to the Calle de la Muerte
// Not on any plan: what is inside the blocks (the Corral del Candao; the passage and Corral de los Relojes between Feria and Palacios Malaver) and the stair.
import * as THREE from 'three';
import { alley, wallRun, vault, stall, clutter } from './lib.js';
import { escribe, lienzo } from '../rotulo.js';
import { loadMap, buildReal, framed, closeStreet } from './real.js';

const COLD = 0xfff1d0, AWAY = -1000;
/** The light of the market with its lamps lit, and once it has blown them out. */
export const MARKET = { fogDensity: 0.0135, hemi: 0.85, hemiSky: 0x5a5a8c, hemiGround: 0x6e451f }, BLOWN_OUT = { fogDensity: 0.019, hemi: 0.55, hemiSky: 0x34478c, hemiGround: 0x141a30 };

/** The scenes keep the coordinates they were laid out in; each frame says where on the real plan its scene stands. */
export const FRAMES = w => ({
  F: framed(w, 1.77, 0, 1.6),          // the market street: Calle Feria leans 1.6 degrees and is 10.4 m wide here
  T: framed(w, 3, 0, 0),               // the stair, in the middle of the same street farther south
  G: framed(w, 1.5, -4.85, 8.3),       // las Gradas, along the front of Omnium Sanctorum
  A: framed(w, -3.8, -10.9, 0),        // the condemned arch, across the pocket of Peris Mencheta
  C: framed(w, 18.9, 0, 0),            // the Corral del Candao
  R: framed(w, 0.8, 0, 0),             // the Corral de los Relojes
});

// ---------- the part of the plan that is played: [x0, z0, x1, z1]
const PLAY = [[-5, -5, 12, 60], [-46, -51, 24, -5], [-2, -60, 10, -51], [-31.5, -5, -21.5, 16.5]];
const INSIDE = [[-22, -8, -5, 16], [9, -3, 41, 22], [-44, -69, -29.5, -50]];      // blocks with something built in them: their own houses go
const hit = (a, b) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];

/** The map as this level wants it: only what is played, with ways cut into the blocks and the corrals' own fronts added. */
function plan(map) {
  const cells = []; for (const c of map.cells) for (const r of PLAY) if (hit(c, r)) cells.push([Math.max(c[0], r[0]), Math.max(c[1], r[1]), Math.min(c[2], r[2]), Math.min(c[3], r[3])]);
  const within = (x, z, m = 1.5) => PLAY.some(r => x > r[0] - m && x < r[2] + m && z > r[1] - m && z < r[3] + m);
  const fronts = map.fronts.filter(([k, x, z, , yaw]) => within(x, z) && !(k === 'end' && z > 0)
    && !(k === 'yard' && x > 7.5 && x < 18 && z < -20)                                      // the fence of the church's forecourt
    && !(x > 8 && z < -45 && z > -46) && !(x > 19 && x < 20.4 && z < -17)                   // and what the terrace covers
    && !(x < -37 && z < -49) && !(x < -45) && !(x > -31 && x < -29 && z < -52)              // behind the arch and the gate
    && !(x > -5 && x < 0 && z > -5 && z < 13) && !(x > 6 && x < 8 && z > 4 && z < 17) && !(x > -24 && x < -22 && z > -3 && z < 10));      // refilled below, with a way in
  const add = (x, z, w, yaw, d, seed, fl = 2) => fronts.push(['house', x, z, w, yaw, d, fl, seed]);
  const line = (x0, k, z0, a, b, yaw, d, seed) => add(x0 + k * ((a + b) / 2 - z0), (a + b) / 2, b - a, yaw, d, seed);
  line(-3.35, 0.0299, 3.72, -5.8, 2.35, 91.7, 2.8, 6247); line(-3.35, 0.0299, 3.72, 5.65, 13.24, 91.7, 2.8, 1534);
  line(7.36, 0.0245, 14.23, 3.97, 8.35, -88.6, 3.1, 9748); line(7.36, 0.0245, 14.23, 11.65, 17.48, -88.6, 3.1, 8070);
  line(-23.42, -0.063, 6.74, -3.05, 2.35, -93.6, 2.4, 8052); line(-23.42, -0.063, 6.74, 5.65, 10, -93.6, 2.4, 3856);
  for (const [x, yaw, d] of [[-8.2, -90, 2], [-18.8, 90, 1.8]]) { add(x, 0.18, 4.34, yaw, d, 2700 + yaw); add(x, 7.82, 4.34, yaw, d, 2741 + yaw); }      // the Corral del Candao
  for (const x of [-16.15, -10.85]) { add(x, -2, 5.3, 0, 5, 2760 - x * 7 | 0); add(x, 10, 5.3, 180, 5, 2790 - x * 7 | 0); }
  add(23.7, 6.18, 4.34, 90, 3.1, 3501); add(23.7, 13.82, 4.34, 90, 3.1, 3502); for (const x of [26.7, 32.7]) { add(x, 4, 6, 0, 5, 3510 + x | 0); add(x, 16, 6, 180, 5, 3520 + x | 0); }      // Corral de los Relojes
  add(0.5, -47, 2.9, 0, 3.2, 4711); add(6.65, -47, 2.8, 0, 3.2, 4721);                      // either side of the checkpoint's arch
  const box = p => [Math.min(...p.map(q => q[0])), Math.min(...p.map(q => q[1])), Math.max(...p.map(q => q[0])), Math.max(...p.map(q => q[1]))];
  const buildings = map.buildings.filter(b => { const q = box(b.p); return q[0] > -60 && q[2] < 60 && q[1] > -84 && q[3] < 76 && hit(q, [-46, -68, 42, 59]) && !INSIDE.some(r => hit(q, r)); });
  return { ...map, cells, fronts, buildings, streets: [], signs: map.signs.filter(([, x, z]) => within(x, z, 0)) };
}

/** Where the lane behind the condemned arch comes out: the lagoon of the Alameda at night, and the two of stone on their columns. Only seen, from the end of the chapter. */
function laguna(w, [x, z]) {
  const G = new THREE.Group(), stone = w.M.piedra.clone(), put = (geo, m, px, py, pz) => { const q = new THREE.Mesh(geo, m); q.position.set(x + px, py, z + pz); G.add(q); return q; };
  w.box('piedra', [5, 0.3, 0.6], [x, 0, z - 0.2], 0, { nav: false }); for (const s of [-1, 1]) w.box('cal', [4, 7, 7], [x + s * (s > 0 ? 3.8 : 4.3), 2.9, z - 3.4], 0, { nav: false });      // the last houses, with their feet in the water
  stone.emissive = new THREE.Color(0x3a4a78); stone.emissiveIntensity = 0.55; w.water(x - 45, z - 110, x + 45, z - 0.4, -0.55, { ripple: 0.5 });
  for (const s of [-1, 1]) {
    const cx = s * 3.4, cz = -42; put(new THREE.BoxGeometry(2.4, 2.6, 2.4), stone, cx, 0.2, cz); const c = w.U.column({ h: 9, r: 0.52, kind: 'roman', mat: 'piedra' }); c.position.set(x + cx, 1.5, z + cz); G.add(c);
    // a man of stone, small and far: cloak, shoulders, head, and what he holds
    put(new THREE.CylinderGeometry(0.42, 0.62, 1.5, 9), stone, cx, 11.6, cz); put(new THREE.SphereGeometry(0.46, 10, 8), stone, cx, 12.35, cz).scale.set(1.15, 0.7, 0.75); put(new THREE.SphereGeometry(0.24, 10, 8), stone, cx, 12.95, cz); const arm = put(new THREE.CylinderGeometry(0.1, 0.16, 1.5, 7), stone, cx + s * 0.62, 11.7, cz + 0.1); arm.rotation.z = s * (s < 0 ? 0.25 : -0.9);
    w.shaft([x + cx, 40, z + cz], { r: 5, h: 40, color: 0x2c3c66 });
  }
  w.root.add(G);
}

export default {
  id: 'jueves', name: 'El Jueves', music: 'jueves', room: 0.35,
  async build(w, variant) {
    const { K, U, P } = w, U2 = w.eng.U2, map = plan(await loadMap('jueves')), { F, T, G, A, C, R } = FRAMES(w);
    w.mood('below', MARKET); w.surface = 'step_stone';
    for (const m of [w.M.llama, w.M.vidrio]) if (m.userData.ei0) m.emissiveIntensity = m.userData.ei0;      // a raid may have left the flames low
    const pt = (name, x, z, yaw = 0, y = 0, f = w) => f.point(name, x, z, y, yaw), sign = (f, n, x, y, z, rot) => { const [a, b] = f.at(x, z); w.sign(n, a, y, b, rot + f.turn); };

    vault(w, -47, -69, 43, 60, { y: 22, seed: 7, grates: 5, walls: false });
    for (const [ax, az, bx, bz] of [[-48, -69, -40.6, -69], [-31.8, -69, 44, -69], [43, -70, 43, 61], [44, 60, -48, 60], [-47, 61, -47, -70]]) { const L = Math.hypot(bx - ax, bz - az); w.box('piedraHumeda', [L, 26, 1.5], [(ax + bx) / 2, 12, (az + bz) / 2], Math.atan2(-(bz - az), bx - ax) * 180 / Math.PI, { nav: false }); }      // open where the lane comes out at the lagoon
    w.box('piedraHumeda', [90, 0.3, 129], [-2, -0.75, -4.5], 0, { collide: false });            // what shows between the roofs from the stair

    // ---------- the real streets. Lanterns and lit windows only where the market is: the way round and the clocks are left dark
    let cur = null, nth = 0; const lively = f => (f.x > -5 && f.x < 9 && f.z > -46) || (f.x > -28 && f.z < -14 && f.z > -38 && f.kind === 'house');
    const real = Object.create(w, { K: { value: { ...K, house: o => { const on = lively(cur), far = cur.z > 36 || cur.z < -48; return K.house({ ...o, style: 'feria', lit: on ? 0.45 : cur.z < -48 ? 0 : 0.14, lantern: on && !far && o.lantern && ++nth % 2 === 0, budget: far ? 480 : o.budget }); } } } });
    for (const k of ['add', 'box', 'blocker', 'sign']) real[k] = (...a) => w[k](...a);
    buildReal(real, map, { lit: 0.45, ends: false, trees: false, gutter: null, hero: [[2, 8, 9], [2, 26, 9], [-9, -25, 8]], detail: 620, full: 1100, skip: f => { cur = f; return false; } });
    ways(w, map);
    closeStreet(w, 22, -12.36, 7.3, -90, 5, 0.3); closeStreet(w, -26.6, 14.5, 7.1, 180, 8, 0); closeStreet(w, -43.65, -46.1, 6.3, 73.7, 11, 0);      // Peris Mencheta east, Guadiana south, Peris Mencheta north-west with Calle Molino
    poly(w, 'losa', [[-3.8, -12], [-4, -18.5], [-2.2, -29.9], [-0.9, -46.9], [8, -46.9], [16, -45.6], [20, -18.3], [20.2, -15.9], [10.4, -12.5], [7.5, -13.1], [7, -12]], 0.012);
    poly(w, 'piedraHumeda', [[-44.5, -43.2], [-42.6, -49.6], [-29.6, -49.6], [-28.9, -45], [-28, -36.6], [-29.5, -31.6]], 0.012);
    w.blocker([13.6, 0.5, 29.8], [14.2, -0.25, -30.7]);                                         // the forecourt's floor
    const arch = (x, z, yaw, seed) => w.add(K.arquillo({ span: 3.32, h: 3.3, depth: 1.3, seed, lit: false }), x, z, yaw);
    arch(-4.45, 4, 90, 41); arch(8.35, 10, -90, 45); arch(-22.1, 4, -90, 43); arch(-7.4, 4, -90, 27); arch(-19.6, 4, 90, 28); arch(22.6, 10, 90, 35); arch(3.6, -48.1, 0, 47);
    alley(w, 10.5, 10, 'e', 10, { seed: 45, lit: 0.2 });
    wallRun(w, -1.6, -58.4, 9.4, -58.4, { h: 9, mat: 'piedraHumeda' }); wallRun(w, 7.8, -45.7, 17, -45.7, { h: 7, t: 0.4, mat: 'ladrillo' });

    // ---------- the stair: two flights on a causeway of old wall, down the middle of Calle Feria, and the flat roofs of the sheds on either side
    const n = 24, rise = 0.2, run = 0.36, D = n * run, H = n * rise;
    T.add(K.stairs({ w: 5, steps: n, rise, run, mat: 'piedra' }), 0, 32.4 + D / 2, 180); T.box('piedraHumeda', [5.6, H, 3.2], [0, H / 2, 32.4 + D + 1.6], 0);
    const z2 = 32.4 + D + 3.2; T.box('piedraHumeda', [5.5, H, D], [0, H / 2, z2 + D / 2], 0); T.add(K.stairs({ w: 5, steps: n, rise, run, mat: 'piedra' }), 0, z2 + D / 2, 180, H);
    const zt = z2 + D; T.box('piedraHumeda', [7, 2 * H, 60 - zt], [0, H, (zt + 60) / 2], 0);
    for (const s of [-1, 1]) {
      T.box('ladrillo', [0.3, 0.95, 60 - zt], [s * 3.3, 2 * H + 0.475, (zt + 60) / 2]); T.box('piedra', [0.42, 0.1, 60 - zt], [s * 3.3, 2 * H + 1, (zt + 60) / 2]);
      T.box('ladrillo', [0.5, 1.05, 0.3], [s * 3, 2 * H + 0.5, zt + 0.15]);
      const wx = s * 4.35; T.box('ladrillo', [3.2, 3.1, 27.4], [wx, 1.55, 46.4], 0); T.box('barro', [3.2, 0.06, 27.4], [wx, 3.13, 46.4], 0);      // the flat roofs
      T.box('cal', [3.2, 0.5, 0.24], [wx, 3.35, 32.82]); T.box('teja', [3.2, 0.08, 0.36], [wx, 3.64, 32.82]); T.box('cal', [3.2, 3.1, 0.12], [wx, 1.55, 32.65]);
      T.box('almagra', [3.2, 0.9, 0.14], [wx, 0.45, 32.63], 0, { collide: false });
      T.add(P.maceta({ kind: 'floor', seed: 8 + s }), s * 3.6, 34, 0, 3.16); T.add(P.cantaro({ kind: 'tinaja', seed: 3 + s }), s * 4.4, 36.2, 40, 3.16);
    }
    for (const [z, y] of [[39, 7.4], [47, 9.2]]) { const g = rope(T, [-5, y, z], [5, y, z], 0.4); T.add(P.tendedero({ len: 5, seed: z }), 0, z + 0.6, 0, y - 0.1); void g; }      // washing across the street, over the stair
    // the iron ladder she comes down, and the open cover above
    for (const s of [-1, 1]) T.box('hierro', [0.06, 11.4, 0.06], [s * 0.26, 2 * H + 5.7, 59]); for (let y = 0.3; y < 11.3; y += 0.32) T.box('hierro', [0.5, 0.035, 0.035], [0, 2 * H + y, 59], 0, { collide: false });
    T.blocker([0.6, 6, 0.2], [0, 2 * H + 3, 59]); w.shaft([3, 20.8, 57.8], { r: 1.0 }); T.lamp([0, 17.5, 57.4], { color: 0x9db8ff, intensity: 1.2, range: 13 });
    for (const [x, y, z] of [[-3.3, 2 * H + 1.05, zt + 0.4], [3.3, 2 * H + 1.05, zt + 0.4], [-2.65, H + 0.8, 32.4 + D + 1.6], [2.65, H + 0.8, 32.4 + D + 0.35]]) lampOn(T, x, y, z);
    T.box('ladrillo', [0.3, 0.8, 2.6], [-2.65, H + 0.4, 32.4 + D + 1.6]); T.box('ladrillo', [0.3, 0.8, 0.7], [2.65, H + 0.4, 32.4 + D + 0.35]);       // the east side of the landing has a gap: the way onto the roofs

    // ---------- the market: two rows of stalls down Calle Feria with a passage behind each and cloths at their backs, and more round the crossing
    const ST = [ // frame, kind, x, z, rot, name of the keeper's place
      [F, 'fruta', -3.1, 27, 90, 'rocio'], [F, 'telas', -3.1, 22.6, 90, 'angustias'], [F, 'ceramica', -3.1, 18.2, 90, 'macarena'], [F, 'ceramica', -3.1, 13.6, 90, 'quinto'], [F, 'llaves', -3.1, 8.6, 90, 'candao'], [F, 'fruta', -3.1, -0.6, 90],
      [F, 'ceramica', 3.1, 27, -90], [F, 'llaves', 3.1, 22.6, -90], [F, 'antiguedades', 3.1, 18.2, -90, 'custodio'], [F, 'telas', 3.1, 5.2, -90, 'peines'], [F, 'afilador', 3.1, 0.4, -90, 'afilador'],
      [w, 'perdidos', -10.7, -22.2, 166.3, 'paqui'], [w, 'telas', -15.2, -23.3, 166.3], [w, 'ceramica', -13.6, -31.1, -14.3], [w, 'antiguedades', -8.6, -29.8, -14.3, 'juanma'], [F, 'fruta', 3.1, -4.6, -90], [G, 'llaves', 12.1, -34.2, -90],
      [w, 'antiguedades', 10.6, -14.1, 162.6, 'astronomo'], [w, 'telas', 16.6, -12.2, 162.6], [G, 'ceramica', 12.1, -31, -90], [G, 'fruta', 12.1, -17.2, -90], [w, 'telas', -4.2, -28.7, -14.3],
      [F, 'ceramica', -3.1, -5.4, 90], [w, 'llaves', -19.4, -24.3, 166.3], [w, 'antiguedades', 0, -35.4, 86], [w, 'telas', 0.3, -39.6, 86], [G, 'fruta', 12.1, -13.9, -90], [w, 'ceramica', -18.6, -32.4, -14.3],
    ];
    w.handles = { stalls: [], eyes: [], posts: [], map };
    ST.forEach(([f, kind, x, z, rot, who], i) => {
      const h = stall(f, kind, x, z, rot, i + 1), a = rot * Math.PI / 180, bx = x - Math.sin(a) * 0.84, bz = z - Math.cos(a) * 0.84, yaw = rot + (f.turn ?? 0); w.handles.stalls.push(h);
      if (kind !== 'afilador') f.box(i % 3 ? 'tela' : 'toldo', [2.36, 2.15, 0.03], [bx, 1.38, bz], rot);      // a cloth across the back: it hides the passage behind
      const k = h.anchor('keeper'), q = h.anchor('front'); if (who) { pt('k_' + who, k.x, k.z, yaw); pt('f_' + who, q.x, q.z, yaw + 180); } else pt('k' + i, k.x, k.z, yaw);
    });
    F.add(P.toldoCalle({ len: 9, width: 10.3, y: 5.5, seed: 3 }), 0, 2.2, 0); F.add(P.toldoCalle({ len: 5, width: 10.3, y: 5.9, seed: 5 }), 0, 15, 0);
    for (const [z, y] of [[29, 4.9], [24.6, 5.1], [20.4, 4.8], [11.4, 5.1], [7.8, 4.7], [-2.6, 5], [-7.4, 4.8]]) garland(F, -5.15, z, 5.15, z, y, 2);
    for (const [z, x, s] of [[25, 1.3, 1], [20.6, -1.3, 2], [14.6, 1.3, 3], [9.6, -1.3, 4], [-3.4, -1, 8]]) blanket(F, x, z, s);
    F.add(P.tendedero({ len: 5.6, seed: 9 }), -2.2, 11.4, 0, 6.6); F.add(P.tendedero({ len: 6, seed: 12 }), 2, 25.6, 0, 7);
    clutter(F, -4.4, 30.8, { n: 3, kinds: ['caja', 'cesta'], seed: 3, r: 0.4 }); clutter(F, 4.5, 30.4, { n: 3, kinds: ['barril', 'caja'], seed: 6, r: 0.4 }); clutter(F, 4.6, 14.2, { n: 3, kinds: ['cantaro', 'cesta'], seed: 9, r: 0.4 }); clutter(F, -4.7, 11, { n: 2, kinds: ['caja'], seed: 11, r: 0.3 });
    sign(F, 'Calle Feria', 5.14, 3.1, 29.5, -90); sign(F, 'Calle Feria', -5.17, 3.1, -8.6, 90); w.sign('Calle Peris Mencheta', -7.4, 3.1, -19.72, 166.3); w.sign('Calle Peris Mencheta', -31.6, 3.1, -33.05, 141); w.sign('Calle Feria', -1.2, 3.1, -42, 86);
    for (const [x, z] of [[-5.1, 25.5], [5.1, 20.5], [-5.1, 16], [5.15, 2.6], [-5.15, 0.6]]) F.add(P.farol({ kind: 'wall' }), x, z, x < 0 ? 90 : -90, 3.2);

    // where the street meets the crossing: two brick piers and the market's name on a cloth between them
    for (const s of [-1, 1]) { F.box('ladrillo', [1.15, 5.4, 1.15], [s * 4.6, 2.7, -11.6]); F.box('piedra', [1.4, 0.22, 1.4], [s * 4.6, 5.5, -11.6]); F.box('piedra', [1.32, 0.5, 1.32], [s * 4.6, 0.25, -11.6], 0, { collide: false }); lampOn(F, s * 4.6, 5.6, -11.6); }
    rope(F, [-4, 5.5, -11.6], [4, 5.5, -11.6]); { const [x, z] = F.at(0, -11.6); lettering(w, 'EL JUEVES', 6.4, 1.15, x, 4.8, z); }
    w.handles.barrels = [[-2.7, -12.6], [-2, -12.7], [2.1, -12.7], [2.8, -12.5]].map(([x, z], i) => { F.dyn(P.barril({}), x, z, i * 40, 0); return w.loose[w.loose.length - 1]; });
    for (const [x, z, y] of [[-2.35, -12.65, 0.88], [2.45, -12.6, 0.88]]) { F.dyn(P.caja({ seed: 4 }), x, z, 20, y); w.handles.barrels.push(w.loose[w.loose.length - 1]); }

    // ---------- the square: the crossing of Feria and Peris Mencheta
    w.add(U.fountain({ kind: 'patio' }), 2.6, -21.8, 0); for (const [k, x, z] of [['post2', -2.7, -21], ['post2', 6.3, -30.4], ['post', -12, -26.9], ['post', 8.2, -16.6], ['post', -20.6, -28.4]]) w.add(P.farol({ kind: k }), x, z, 0);
    for (const [x, z, s] of [[-6.6, -25.6, 1], [8.8, -22.8, 2], [3.2, -32.6, 3], [6.9, -38.4, 4]]) w.add(P.naranjo({ seed: 70 + s, h: 4.4 + s * 0.15 }), x, z, s * 70);
    for (const [ax, az, bx, bz, y] of [[-15.5, -21.6, -12, -26.9, 4.4], [-12, -26.9, -2.7, -21, 4.4], [-2.7, -21, 8.2, -16.6, 4.2], [6.3, -30.4, -2.1, -31.5, 4.6], [-2.7, -21, 6.3, -30.4, 4.4], [8.2, -16.6, 14, -11.4, 4.4]]) garland(w, ax, az, bx, bz, y, 2);
    blanket(w, 1.2, -15.8, 5); blanket(w, 5.8, -25.8, 9); blanket(w, -16.4, -28, 10); blanket(w, -8.6, -26.2, 6); blanket(w, 2, -37, 7); blanket(w, 14.4, -15, 11);
    clutter(w, -23.4, -25.6, { n: 3, seed: 14 }); clutter(w, -23.6, -33.6, { n: 3, kinds: ['barril', 'caja'], seed: 15, r: 0.8 }); clutter(w, 19.6, -14.4, { n: 4, kinds: ['caja', 'cesta', 'barril'], seed: 17, r: 0.8 }); clutter(w, 7.8, -14.6, { n: 2, kinds: ['cantaro'], seed: 19, r: 0.4 });
    w.add(P.mesa({}), 0.1, -43.6, 0); w.add(P.silla({ seed: 1 }), 0.9, -43.2, 210); w.add(P.silla({ seed: 2 }), -0.2, -42.6, 170); w.add(P.candil({}), 0.1, -43.6, 30, 0.746);

    // las Gradas: a raised terrace along the front of the church, a colonnade with a roof, the parish door behind it
    const gy = 1.5, gx = 13.2; G.box('piedra', [7.6, gy, 26.7], [gx + 3.8, gy / 2, -24]); G.box('losa', [7.64, 0.05, 26.74], [gx + 3.8, gy + 0.0, -24], 0, { collide: false });
    G.add(K.stairs({ w: 5, steps: 8, rise: gy / 8, run: 0.36, mat: 'piedra' }), gx - 1.44, -24, -90); G.add(K.stairs({ w: 2.2, steps: 8, rise: gy / 8, run: 0.36, mat: 'piedra' }), 15.2, -10.65 + 1.44, 0);
    church(w, G, gy);
    const ah = 4; G.add(U.arcade({ bays: 7, span: 3.6, h: ah, kind: 'round', mat: 'cal' }), 17, -24, -90, gy);
    G.box('madera', [3.5, 0.12, 25.4], [18.5, gy + ah + 0.86, -24], 0, { nav: false }); G.box('teja', [3.7, 0.12, 25.6], [18.45, gy + ah + 1.0, -24], 0, { nav: false }); for (let z = -36; z < -11.5; z += 1.2) G.box('madera', [3.3, 0.16, 0.14], [18.5, gy + ah + 0.74, z], 0, { collide: false });
    for (const z of [-31.2, -16.8]) G.add(P.farol({ kind: 'hanging' }), 18.4, z, 0, gy + ah + 0.6);
    for (const z of [-35.6, -29.6, -18.4, -13]) G.add(P.maceta({ kind: 'floor', seed: 20 - z }), gx + 0.6, z, 0, gy);
    // the Lagarto's office: a carpet, a table, his lamp
    G.box('almagra', [3, 0.03, 3.6], [18.3, gy + 0.03, -24], 0, { collide: false }); G.box('oro', [2.7, 0.032, 0.1], [18.3, gy + 0.031, -22.4], 0, { collide: false }); G.box('oro', [2.7, 0.032, 0.1], [18.3, gy + 0.031, -25.6], 0, { collide: false });
    G.add(P.mesa({ r: 0.5 }), 18.9, -22.7, 0, gy); G.add(P.candil({}), 18.9, -22.7, 60, gy + 0.746); G.add(P.cantaro({ kind: 'tinaja', seed: 6 }), 19.5, -26, 0, gy); G.add(P.cantaro({ kind: 'botijo', seed: 6 }), 19.3, -21.6, 0, gy); G.dyn(P.cesta({ seed: 5 }), 14.4, -21.2, 0, gy);
    for (const z of [-34.8, -20.4, -13.2]) w.handles.eyes.push(eye(G, 16.2, gy + ah - 0.35, z));      // the Office's three watching lanterns

    // ---------- the Holy Office's checkpoint, where Calle Feria leaves the crossing
    const N = framed(w, -0.4, -3.1, 0);
    if (U2?.checkpoint) for (const l of N.add(U2.checkpoint(), 4, -41.2, 0).lights) l.intensity *= 0.4; else { N.add(P.mesa({}), 2, -41, 0); N.box('madera', [3, 0.12, 0.12], [5, 1, -41.4]); N.box('madera', [0.12, 1, 0.12], [3.6, 0.5, -41.4]); N.box('madera', [0.12, 1, 0.12], [6.4, 0.5, -41.4]); }
    N.blocker([3.4, 1.2, 0.3], [4, 0.6, -41.3]); w.blocker([3.6, 3, 0.4], [3.6, 1.5, -47.2]); if (U2?.banner) { N.add(U2.banner({ h: 4.4 }), 7.6, -42.6, -14); N.add(U2.banner({ h: 4.4 }), 0.6, -42.8, 12); }
    if (!U2?.checkpoint) for (const x of [2.4, 6.3]) N.lamp([x, 2.6, -41.9], { color: COLD, intensity: 0.45, range: 8 });      // the checkpoint brings its own lanterns
    // the Office's letterbox for denunciations, at the corner where the street meets the square
    const bz = U2?.buzon?.(); if (bz) F.add(bz, -4.6, -12.55, 180); else { F.box('hierro', [0.42, 0.62, 0.24], [-4.6, 1.25, -12.3]); sign(F, 'Denuncias', -4.6, 1.75, -12.2, 180); }
    F.point('buzon', -4.6, -13.2, 0, 0); pt('cartel', 25.2, 8.1, -90); w.lamp([3.6, 3.2, -53], { color: COLD, intensity: 0.9, range: 9 });
    w.box('madera', [2.6, 3, 0.12], [3.6, 1.5, -58]); w.box('hierro', [2.7, 0.12, 0.16], [3.6, 1, -58]); w.box('hierro', [2.7, 0.12, 0.16], [3.6, 2.2, -58]);

    // ---------- the way round
    // Candao: the door he shut himself, a well, washing, and Madeja
    const side = (id, x, z, rot, o) => { w.add(K.wall({ w: 3.4, h: 3.4, t: 0.4, mat: 'ladrillo', coping: 'flat', openings: [{ x: 0, w: 1.7, h: 2.5 }] }), x, z, rot); w.door(id, K.door({ w: 1.7, h: 2.5, kind: o.k }), x, z, rot, o); };
    side('corral', -6.2, 4, 90, { k: 'studded', locked: true, pins: 3, kind: 'abajo', script: true, title: 'La puerta del Tío del Candao', inward: true });
    side('atajo', -20.8, 4, 90, { k: 'plank', script: true, inward: true });
    C.add(U.well({}), -34.4, 7, 0); C.add(P.tendedero({ len: 9, seed: 21 }), -32.4, 7.6, 0, 3.5); C.add(P.tendedero({ len: 8, seed: 24 }), -33, 1.4, 12, 4.2);
    C.add(P.naranjo({ seed: 91, h: 4 }), -29.4, 0.4, 0); C.add(P.silla({ seed: 5 }), -31.3, 6.3, 200); C.add(P.maceta({ kind: 'floor', seed: 41 }), -37, 9.2, 0); C.add(P.maceta({ kind: 'floor', seed: 42 }), -36.2, 9.4, 0); C.add(P.maceta({ kind: 'floor', seed: 43 }), -27.8, 9.2, 0); C.add(P.cantaro({ kind: 'lebrillo', seed: 5 }), -36.6, 7.2, 0);
    clutter(C, -36.4, -0.6, { n: 3, kinds: ['cantaro', 'cesta'], seed: 25, r: 0.8 }); C.add(P.farol({ kind: 'wall' }), -37.65, 0.6, 90, 3.1); C.add(P.farol({ kind: 'post' }), -28.2, 8.2, 0);
    w.sign('Corral del Candao', -18.72, 3.4, 7.8, 90);
    // Calle Guadiana: nobody's street at this hour
    clutter(w, -29, 9.5, { n: 3, kinds: ['caja', 'barril'], seed: 51, r: 0.7 }); clutter(w, -23.6, -9.6, { n: 3, kinds: ['caja', 'cesta'], seed: 52, r: 0.6 }); w.add(P.maceta({ kind: 'floor', seed: 53 }), -29.4, -6, 0); w.add(P.maceta({ kind: 'floor', seed: 54 }), -29.3, 1.4, 0); w.add(P.tendedero({ len: 6, seed: 55 }), -26.6, -3, 0, 5.6); w.add(P.tendedero({ len: 6, seed: 56 }), -26.4, -15, 0, 5.2); w.add(P.farol({ kind: 'wall' }), -30.6, -13.4, 86, 3.2);
    // the city's granary (el pósito), shut since 1521: a brick gate built against the front of a house, and three people before it
    w.add(K.wall({ w: 2.9, h: 3.5, t: 0.34, mat: 'ladrillo', coping: 'flat', openings: [{ x: 0, w: 1.7, h: 2.5 }] }), -29.62, -28.6, 90); w.door('posito', K.door({ w: 1.7, h: 2.5, kind: 'studded' }), -29.62, -28.6, 90, { locked: true, script: true, pins: 3, kind: 'hierro', title: 'El pósito', swing: 1.95 });
    w.sign('Pósito del pan', -29.43, 2.98, -28.6, 90, { w: 1.5, h: 0.34 }); w.lamp([-28.1, 2.9, -26.3], { color: 0xffb45e, intensity: 0.75, range: 8 }); w.add(P.farol({ kind: 'wall' }), -29.75, -26.3, 90, 2.9);
    // the arch: a piece of the old wall with a postigo in it, and what is behind
    for (const s of [-1, 1]) A.add(U.cityWall({ len: 2.7, h: 7.5, towers: 0 }), -32.4 + s * 5.3, -39.1, 0);
    A.door('muerte', U.gate({ kind: 'postigo', opening: 1.9 }), -32.4, -39.1, 0, { locked: true, pins: 4, kind: 'abajo', script: true, inward: true, title: 'Un arco condenao' });
    A.ground('adoquin', -34.6, -41.8, -30.2, -37.9, 0.016); { const [x, z] = [-32.4, -41.2]; A.add(K.alley({ len: 15, seed: 63, lit: 0, arch: false }), x, z, 0); laguna(w, [x - 3.8, z - 26.1]); }
    for (const e of [-1, 1]) A.box('cal', [0.4, 6.5, 2.2], [-32.4 + e * 2.25, 3.25, -41.2]);
    A.lamp([-32.4, 3.4, -50], { color: 0x9db8ff, intensity: 0.8, range: 10 });
    A.add(P.cantaro({ kind: 'tinaja', seed: 9 }), -27.2, -29.5, 0); A.add(P.cantaro({ kind: 'tinaja', seed: 12 }), -27.1, -30.6, 50); clutter(A, -27.6, -36.4, { n: 3, kinds: ['caja', 'barril'], seed: 31, r: 0.7 }); clutter(A, -37.3, -36, { n: 3, kinds: ['caja'], seed: 33, r: 0.7 });
    A.add(P.farol({ kind: 'wall' }), -36.6, -38, 0, 3);

    // ---------- the dead end of the clocks, and the store in it
    R.add(K.wall({ w: 13, h: 4.6, t: 0.4, mat: 'cal', zocalo: 'almagra', openings: [{ x: 0, w: 1.7, h: 2.5 }] }), 35.1, 10, -90); R.door('trastero', K.door({ w: 1.7, h: 2.5, kind: 'plank' }), 35.1, 10, -90, { locked: true, pins: 3, kind: 'hierro', title: 'El trastero de los relojes', duende: 4, inward: true });
    R.ground('barro', 34.9, 7.4, 39.4, 12.6, 0.0); R.box('ladrillo', [0.3, 3.4, 5.4], [39.4, 1.7, 10]); R.box('ladrillo', [4.4, 3.4, 0.3], [37.3, 1.7, 7.3]); R.box('ladrillo', [4.4, 3.4, 0.3], [37.3, 1.7, 12.7]); R.box('madera', [4.5, 0.2, 5.7], [37.3, 3.5, 10], 0, { nav: false });
    R.add(P.candil({}), 38.8, 11.9, 0, 0.42); R.add(P.caja({ seed: 7 }), 38.8, 11.9, 10); R.add(P.barril({}), 38.7, 8.2, 0); R.add(P.vela({ n: 4, seed: 3 }), 38.2, 9.9, 0);
    R.add(P.farol({ kind: 'post' }), 24.6, 14.4, 0); R.add(P.mesa({}), 32.6, 6.6, 0); R.add(P.silla({ seed: 7 }), 31.8, 6.4, 90); clutter(R, 33, 14.2, { n: 4, kinds: ['caja', 'barril'], seed: 37, r: 0.9 }); clutter(R, 25, 6, { n: 2, kinds: ['cantaro', 'cesta'], seed: 38, r: 0.6 }); w.sign('Corral de los Relojes', 23.8, 3.4, 13.4, 90);

    // ---------- life and things to find
    F.folk(9, -2, -9, 2, 30); w.folk(6, -2, -41, 8, -14); w.folk(5, -20, -29.5, -6, -24); G.folk(3, 13.8, -36, 16, -12, { y: gy });
    for (const [f, x, z, y] of [[F, -2, 28.4], [F, -4.75, 20.4], [F, 4.75, 24.6], [F, -1.8, 6.2], [F, 4.7, 7.4], [F, -4.75, 15.9], [G, 14.2, -26.8, gy], [G, 14.4, -20.2, gy], [G, 14, -31.4, gy], [w, 8.6, -24], [w, -7.4, -24.8], [w, 3.8, -33.6], [C, -29.9, 1.4], [C, -28.6, 1], [R, 31.6, 13.6], [R, 26, 13.4], [w, -28.4, -13]]) f.pickup('orange', x, z, y ?? 0);
    for (const [f, x, z, y, k] of [[F, 4.75, 27.4], [F, -4.75, 23.4], [T, 2.2, 42.6, H], [w, 0, -45.6], [G, 19, -34, gy], [w, -22.4, -23.6], [w, 5.9, -10.4], [C, -36.6, -1.2], [R, 37.6, 11.2, 0.05, 2], [w, -28.6, 11.6]]) f.pickup('duende', x, z, y ?? 0, { n: k ?? 1 });
    T.pickup('tile', 4.3, 40.5, 3.16, { codex: 'tile_calle_feria', n: 4 }); R.pickup('tile', 32.8, 8.4, 0, { codex: 'tile_el_jueves', n: 7 });

    // ---------- the raid: posts the Office sets up, and lanterns that are carried. They wait out of the world until the chapter calls them
    for (const [x, z] of [F.at(0, 17.5), F.at(-1.2, 2.6), F.at(1.3, -8), [-8, -25.2], [-17, -29.2], A.at(-29.8, -29.6), [5.6, -28.4], F.at(0.8, 29.5)]) w.handles.posts.push(post(w, x, z));
    w.handles.carried = Array.from({ length: 12 }, () => w.lamp([0, AWAY, 0], { color: COLD, intensity: 0.95, range: 8.5 }));
    w.lights = lightControl(w);

    // ---------- named places
    pt('start', 0, 57.2, 180, 2 * H, T); pt('mirador', 0, zt + 1.4, 180, 2 * H, T); pt('rellano', 0, 32.4 + D + 1.6, 180, H, T); pt('pie', 2.7, 31, 180); pt('portero', 5.6, 31.2, 200);
    pt('calle', 0, 12, 180, 0, F); pt('plaza', 1.9, -14.4, 180); pt('fuente', 2.6, -17.9, 180); pt('gradas', gx + 1, -24, 90, gy, G); pt('lagarto', 18.7, -24.2, -90, gy, G); pt('lagartoM', 16, -25.1, 90, gy, G); pt('cesto', 14.4, -21.2, 0, gy, G); pt('giganta', 15, -15.8, -60, gy, G); pt('gigantaB', 16.6, -26, -90, gy, G); pt('trato', 16.1, -23.4, 90, gy, G);
    pt('hilo', -13, -25.4); pt('norte', 5.3, -20.2); pt('papeles', 14.6, -33.2, 0, gy, G);
    pt('puertaCorral', -4.6, 4, -90); pt('corral', -30.4, 3.2, -90, 0, C); pt('madeja', -31.6, 8.9, 180, 0, C); pt('atajoS', -19.6, 4, -90); pt('arcoPlaza', -29.6, -32, -90, 0, A); pt('arcoMouth', -23.6, -31.4, 90); pt('arco', -32.4, -37, 180, 0, A); pt('arcoCam', -30.2, -33.6, 0, 0, A);
    pt('control', 4, -37.6, 180, 0, N); pt('ortiz', 4.6, -40.3, 0, 0, N); pt('benitez', 2.8, -40.2, 10, 0, N); pt('controlM', 5.7, -36.9, 180, 0, N); pt('controlG', 1.8, -35.8, 180, 0, N);
    pt('callejonE', 15.8, 10, 90); pt('relojes', 31.4, 12.8, -90, 0, R); pt('relojes2', 32.6, 13.4, -90, 0, R); pt('cruce', 4.7, 10, -90, 0, F); pt('boca', -4.7, 4, -90, 0, F); pt('guardia', -4.6, 2, 80, 0, F); pt('pared', -28.2, -36.2, 90, 0, A); pt('arcoIn', -28.4, -26.9, 200, 0, A);
    pt('dentro', -32.4, -43.2, 180, 0, A); pt('dentroM', -31.7, -43.4, 0, 0, A); pt('dentroG', -32.4, -48.4, 0, 0, A); pt('fondo', -32.4, -53.5, 180, 0, A);
    for (const [k, x, z, f = w] of [['p1', 0.4, 27, F], ['p2', -0.3, 11.5, F], ['p3', 0.6, 7.4, F], ['p4', 0, -6.2, F], ['p5', -4.6, 4], ['p6', -4.4, 1, F], ['q1', -8.2, -23.9], ['q2', -17.4, -26.4], ['q3', 3.4, -38.6], ['q4', 5, -15.8], ['q5', -22, -30.2], ['r1', -30.4, -28.4, A], ['r2', -34.6, -34.6, A], ['r3', -29.2, -34.8, A], ['a1', -26.8, -8], ['a2', -26.2, -23], ['x1', 19.8, 10], ['x2', 9.4, 10], ['x3', 26.2, 10]]) pt(k, x, z, 0, 0, f);
    R.zone('relojes', 22.8, 3.8, 35, 16.2); R.zone('relojesOscuro', 28.6, 11.2, 35, 16.2); w.zone('candao', -18.8, -2.2, -8, 10.2); w.zone('arcoP', -44, -49, -28, -34); A.zone('dentro', -34.6, -57, -30.2, -40.4);
  },
};

/** A flat piece of paving over the street's, drawn only. pts: [[x, z], ...] */
function poly(w, mat, pts, y) {
  const s = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], -p[1]))), g = new THREE.ShapeGeometry(s); g.rotateX(-Math.PI / 2); const o = new THREE.Group(); o.add(new THREE.Mesh(g, w.M[mat])); w.add(o, 0, 0, 0, y);
}

/** Floors of what is inside the blocks. */
function ways(w) {
  w.ground('adoquin', -23.6, 2.2, -18.6, 5.8); w.ground('adoquin', -8.6, 2.2, -3.1, 5.8); w.ground('adoquin', -19, -2.3, -8.3, 10.3, 0.002); w.box('losa', [10.6, 0.03, 0.8], [-13.5, 0.012, -1.6], 0, { collide: false }); w.box('losa', [10.6, 0.03, 0.8], [-13.5, 0.012, 9.6], 0, { collide: false });
  w.ground('adoquin', 7.1, 7.8, 10.7, 12.2); w.ground('adoquin', 20.3, 8.2, 24, 11.8); w.ground('adoquin', 22.8, 3.3, 36, 16.7, 0.002);
}

/** The front of Omnium Sanctorum as it is Below: brick, stone buttresses, three round windows, the parish door on the terrace and the tower at its north end. */
function church(w, G, gy) {
  const { P } = w, U2 = w.eng.U2, x = 20.55, top = 11.4;
  for (const [a, b] of [[-38.7, -27.4], [-20.6, -9.9]]) G.box('ladrillo', [0.9, top, b - a], [x, top / 2, (a + b) / 2]);
  G.box('ladrillo', [0.9, top + 1.2 - gy - 6.9, 6.9], [x + 0.05, (top + 1.2 + gy + 6.9) / 2, -24]); G.box('piedra', [1.1, 0.3, 7.3], [x, top + 1.3, -24], 0, { collide: false }); for (const z of [-32.5, -15.5]) G.box('piedra', [1.1, 0.3, 10.4], [x, top + 0.1, z], 0, { collide: false });
  for (const z of [-37.2, -27.9, -20.1, -10.8]) { G.box('piedra', [1.5, top - 1, 0.9], [x - 0.1, (top - 1) / 2, z], 0, { nav: false }); G.box('piedra', [1.1, 0.7, 0.9], [x - 0.05, top - 0.7, z], 0, { collide: false }); }
  if (U2?.churchDoor) G.add(U2.churchDoor({ kind: 'parroquia' }), x + 0.1, -24, -90, gy); else G.add(w.U.arch({ span: 2.4, h: 4, kind: 'pointed', mat: 'piedra' }), x - 0.5, -24, -90, gy);
  G.blocker([0.5, 6, 7], [x - 0.1, gy + 3, -24], 0, { nav: false });
  for (const [z, r] of [[-32.5, 1.05], [-15.5, 1.05]]) { const g = new THREE.Group(), y = 9.2, t = new THREE.Mesh(new THREE.TorusGeometry(r, 0.16, 6, 20), w.M.piedra), d = new THREE.Mesh(new THREE.CircleGeometry(r, 20), w.M.vidrio); d.position.z = 0.02; g.add(t, d); for (let i = 0; i < 4; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(2 * r, 0.09, 0.07), w.M.piedra); b.rotation.z = i * Math.PI / 4; b.position.z = 0.04; g.add(b); } G.add(g, x - 0.47, z, -90, y); }
  // the tower
  const tx = 23.6, tz = -40.2; G.box('ladrillo', [5, 16.5, 5], [tx, 8.25, tz], 0, { nav: false }); for (const y of [6.2, 11.4, 16.5]) G.box('piedra', [5.3, 0.3, 5.3], [tx, y, tz], 0, { collide: false });
  for (const [ox, oz] of [[-1.7, -1.7], [1.7, -1.7], [-1.7, 1.7], [1.7, 1.7]]) G.box('piedra', [0.5, 1.1, 0.5], [tx + ox * 1.25, 17.1, tz + oz * 1.25], 0, { collide: false });
  for (const y of [7.4, 12.4]) for (const s of [-1, 1]) { G.box('negro', [0.06, 2.4, 0.9], [tx - 2.5, y + 1.3, tz + s * 0.75], 0, { collide: false }); G.box('piedra', [0.12, 2.6, 0.16], [tx - 2.5, y + 1.3, tz + s * 0.75 + 0.5], 0, { collide: false }); G.box('piedra', [0.12, 2.6, 0.16], [tx - 2.5, y + 1.3, tz + s * 0.75 - 0.5], 0, { collide: false }); }
  const [sx, sz] = G.at(x - 0.5, -19.2); w.sign('Omnium Sanctorum', sx, gy + 2.6, sz, -90 + G.turn);
}

// ------------------------------------------------------------------ small pieces of this market
function mats(w) { return w.handles._jm ??= { cold: new THREE.MeshStandardMaterial({ color: 0xfff6e4, emissive: COLD, emissiveIntensity: 5, roughness: 0.3 }) }; }

/** A short lantern standing on something (a pier, a parapet). */
function lampOn(w, x, y, z) {
  const f = 'hierro', o = { collide: false }; w.box(f, [0.3, 0.05, 0.3], [x, y + 0.03, z], 0, o); w.box('llama', [0.15, 0.3, 0.15], [x, y + 0.22, z], 0, { ...o, shadow: false }); w.box(f, [0.34, 0.05, 0.34], [x, y + 0.42, z], 0, o); w.box(f, [0.18, 0.09, 0.18], [x, y + 0.48, z], 0, o);
  for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) w.box(f, [0.025, 0.36, 0.025], [x + a * 0.12, y + 0.23, z + b * 0.12], 0, o);
  w.lamp([x, y + 0.4, z], { intensity: 0.8, range: 8 });
}

/** A rope that sags between two points. */
function rope(w, a, b, sag = 0) {
  const n = sag ? 6 : 1, at = t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t];
  for (let i = 0; i < n; i++) { const p = at(i / n), q = at((i + 1) / n), dx = q[0] - p[0], dy = q[1] - p[1], dz = q[2] - p[2], h = Math.hypot(dx, dz), L = Math.hypot(h, dy); w.box('cuerda', [0.022, 0.022, L], [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2], Math.atan2(dx, dz) * 180 / Math.PI, { collide: false, tilt: [-Math.atan2(dy, h), 0], shadow: false }); }
  return at;
}

/** A rope across the street with n lanterns on it. */
function garland(w, ax, az, bx, bz, y, n) { const at = rope(w, [ax, y, az], [bx, y, bz], 0.45); for (let i = 0; i < n; i++) { const p = at((i + 1) / (n + 1)); for (const l of w.add(w.P.farol({ kind: 'hanging' }), p[0], p[2], 20 * i, p[1]).lights) { l.intensity *= 0.55; l.range = Math.min(l.range, 8); } } }

/** Goods on a cloth on the ground, as the real Jueves is set out. */
function blanket(w, x, z, s) {
  const P = w.P, r = k => ((Math.sin(s * 37.7 + k * 12.99) * 43758.5) % 1 + 1) % 1; w.box(s % 2 ? 'almagra' : 'tela', [1.9, 0.024, 1.3], [x, 0.03, z], r(0) * 16 - 8, { collide: false });
  const it = [() => P.cantaro({ kind: 'botijo', seed: s }), () => P.cesta({ seed: s, fruit: false }), () => P.cantaro({ kind: 'lebrillo', seed: s + 1 }), () => P.candil({}), () => P.vela({ n: 3, seed: s })];
  for (let i = 0; i < 4; i++) w.add(it[(s + i) % 5](), x - 0.68 + i * 0.45, z - 0.3 + r(i + 1) * 0.6, r(i + 5) * 360, 0.04);
  w.box(s % 2 ? 'madera' : 'ceramica', [0.3, 0.06, 0.22], [x + 0.3, 0.07, z + 0.42], 30 * r(9), { collide: false }); w.box('maderaClara', [0.26, 0.05, 0.2], [x + 0.3, 0.125, z + 0.42], 50 * r(8), { collide: false });
}

/** Painted cloth with lettering, hung from a rope; readable from both sides. */
function lettering(w, text, W, H, x, y, z) {
  const c = lienzo(1024, Math.round(1024 * H / W), (g, W1, h) => { g.fillStyle = '#d9c9a0'; g.fillRect(0, 0, 1024, h); g.fillStyle = '#8c2a1e'; g.fillRect(0, 0, 1024, h * 0.09); g.fillRect(0, h * 0.91, 1024, h * 0.09);
  for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(70,45,20,${Math.random() * 0.08})`; g.fillRect(Math.random() * 1024, Math.random() * h, 3 + Math.random() * 40, 2); }
  const q = escribe(g, text, 512, h * 0.76, h * 0.5, { mano: 'bodega', col: '#7a1f16', esp: 10, max: 760, sombra: { x: 8, y: 8, col: '#c98f2c' }, gasto: 'tela', k: 0.8, corre: 0.25 }); for (const s of [-1, 1]) for (const [d, z] of [[0, 0.42], [66, 0.26]]) escribe(g, '✦', 512 + s * (q / 2 + 60 + d), h * (0.5 + z / 2), h * z, { col: '#7a1f16', gasto: 'tela' }); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.95 });
  for (const s of [0, Math.PI]) { const geo = new THREE.PlaneGeometry(W, H, 16, 2), p = geo.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 1.7 * (s ? -1 : 1)) * 0.07 * (s ? -1 : 1) + 0.006); geo.computeVertexNormals(); const q = new THREE.Mesh(geo, m); q.position.set(x, y, z); q.rotation.y = s; q.castShadow = !s; q.receiveShadow = true; w.root.add(q); }
}

function lanternMesh(w, mat, k = 1) {
  const G = new THREE.Group(), f = w.M.hierro, b = (m, s, p) => { const q = new THREE.Mesh(new THREE.BoxGeometry(...s), m); q.position.set(...p); G.add(q); };
  b(mat, [0.2, 0.32, 0.2], [0, 0, 0]); b(f, [0.28, 0.04, 0.28], [0, -0.18, 0]); b(f, [0.3, 0.05, 0.3], [0, 0.18, 0]); b(f, [0.18, 0.08, 0.18], [0, 0.24, 0]); for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) b(f, [0.025, 0.34, 0.025], [x * 0.115, 0, z * 0.115]);
  b(f, [0.03, 0.14, 0.03], [0, 0.33, 0]); b(f, [0.1, 0.03, 0.03], [0, 0.36, 0]); G.scale.setScalar(k); return G;
}

/** One of the Office's watching lanterns: hangs on a chain from a bracket, can be put out. */
function eye(w, x, y, z) {
  const mat = mats(w).cold.clone(), g = lanternMesh(w, mat, 1.25), [gx, gz] = w.at(x, z); g.position.set(gx, y, gz); w.root.add(g);
  const c = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1.15, 5), w.M.hierro); c.position.set(gx, y + 1.0, gz); w.root.add(c); w.box('hierro', [0.95, 0.05, 0.05], [x + 0.42, y + 1.56, z], 0, { collide: false });
  return { mat, g, pos: g.position, lamp: w.lamp([x, y, z], { color: COLD, intensity: 0.9, range: 9 }), out: false };
}

/** A lantern on a pole that the Office plants in the street during the raid. */
function post(w, x, z) {
  const g = new THREE.Group(), f = w.M.hierro, pole = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.035, 2.5, 7), f); pole.position.y = 1.25; g.add(pole);
  for (let i = 0; i < 3; i++) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.75, 5), f), a = i * 2.094; l.position.set(Math.sin(a) * 0.22, 0.28, Math.cos(a) * 0.22); l.rotation.set(-Math.cos(a) * 0.7, 0, Math.sin(a) * 0.7); g.add(l); }
  const mat = mats(w).cold.clone(), l = lanternMesh(w, mat, 1.1); l.position.y = 2.7; g.add(l); g.position.set(x, AWAY, z); w.root.add(g);
  return { g, mat, x, z, pos: new THREE.Vector3(x, 2.7, z), lamp: w.lamp([x, AWAY, z], { color: COLD, intensity: 0.95, range: 9 }), out: false, up: false };
}

/** Lamps that go out, come on and move: keeps the light the player is seen by, the glow and the pool on the ground together. */
function lightControl(w) {
  const gfx = w.eng.gfx, M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), P = new THREE.Vector3(), clamp = THREE.MathUtils.clamp; let sets = null;
  const all = () => sets ??= { glow: gfx.world.children.filter(o => o.isPoints && o.geometry.attributes.size), pool: gfx.world.children.filter(o => o.isInstancedMesh && o.instanceColor && o.material?.map === gfx.poolTex) };
  const sync = (l, ground = 0) => {
    const i = w.lamps.indexOf(l); if (i < 0) return; const { glow, pool } = all();
    for (const g of glow) { const a = g.geometry.attributes.position; if (i < a.count) { a.setXYZ(i, l.pos.x, l.pos.y, l.pos.z); a.needsUpdate = true; } }
    for (const p of pool) if (i < p.count) { const h = Math.max(0.5, l.pos.y - ground), r = clamp(h * 2.6, 2.5, 11) * (0.8 + 0.4 * l.intensity); M4.compose(P.set(l.pos.x, ground + 0.03, l.pos.z), Q, S.set(r, 1, r)); p.setMatrixAt(i, M4); p.instanceMatrix.needsUpdate = true; p.setColorAt(i, new THREE.Color(l.color).multiplyScalar(0.55 * clamp(3.5 / h, 0.25, 1.2) * l.intensity)); p.instanceColor.needsUpdate = true; }
    for (const p of gfx.pool) if (p.userData.lamp === i) p.position.copy(l.pos);
  };
  const c = {
    /** World.finalize sets the lamps twice when a district has shafts, and the first set of glows and pools stays in the scene: drop it. */
    dedupe() { const { glow, pool } = all(); for (const o of [...glow.slice(0, -1), ...pool.slice(0, -1)]) { gfx.world.remove(o); o.geometry.dispose(); } sets = { glow: glow.slice(-1), pool: pool.slice(-1) }; },
    /** Move a lamp to a place. */
    move(l, x, y, z, ground = 0) { l.pos.set(x, y, z); sync(l, ground); },
    off(l) { if (l.pos.y > AWAY + 100) { l.was = l.pos.clone(); l.pos.y = AWAY; sync(l, AWAY); } },
    on(l) { if (l.was) { l.pos.copy(l.was); l.was = null; sync(l, l.ground ?? 0); } },
    /** Put out one of the Office's lanterns. */
    douse(e) { if (e.out) return; e.out = true; e.mat.emissiveIntensity = 0.02; e.mat.color.set(0x2a2622); c.off(e.lamp); },
    /** The market blows out its lamps: every warm light but those for which keep(lamp) holds. */
    dark(keep = () => false) { for (const l of w.lamps) if (!l.shaft && ![COLD, 0x9db8ff, 0x3fd6c2].includes(l.color) && !keep(l)) c.off(l); for (const f of [w.M.llama, w.M.vidrio]) { f.userData.ei0 ??= f.emissiveIntensity; f.emissiveIntensity = 0.1; } },
    /** Set up one of the raid's lantern posts. */
    plant(p) { if (p.up) return; p.up = true; p.g.position.y = 0; c.move(p.lamp, p.x, 2.7, p.z); },
  };
  return c;
}
