// El Jueves, the market that is always Thursday: the Calle Feria as it is Below, under the vault of roots.
// From south to north: the long stair from a grate in the vault (z 58, 9.6 m up) down to the market street (z 32 to -4),
// the square with its raised gallery, las Gradas (z -4 to -44), and the Holy Office's checkpoint in the north mouth.
// West of it all runs a quiet way round: the street's west mouth, the Corral del Candao, an alley, and the Corral del Arco
// with the condemned arch to the Calle de la Muerte. East of the street, the Corral de los Relojes, a dead end with a locked store.
import * as THREE from 'three';
import { plaza, alleyFrom, houseRow, wallRun, vault, stall, clutter } from './lib.js';

const COLD = 0xfff1d0, AWAY = -1000;
/** The light of the market with its lamps lit, and once it has blown them out. */
export const MARKET = { fogDensity: 0.0135, hemi: 0.85, hemiSky: 0x5a5a8c, hemiGround: 0x6e451f }, BLOWN_OUT = { fogDensity: 0.019, hemi: 0.55, hemiSky: 0x34478c, hemiGround: 0x141a30 };

export default {
  id: 'jueves', name: 'El Jueves', music: 'jueves', room: 0.35,
  build(w, variant) {
    const { K, U, P } = w, U2 = w.eng.U2, lit = 0.45, style = 'feria';
    w.mood('below', MARKET); w.surface = 'step_stone';
    for (const m of [w.M.llama, w.M.vidrio]) if (m.userData.ei0) m.emissiveIntensity = m.userData.ei0;      // a raid may have left the flames low
    const pt = (name, x, z, yaw = 0, y = 0) => w.point(name, x, z, y, yaw);

    vault(w, -46, -58, 42, 60, { y: 22, seed: 7, grates: 5 });
    w.box('piedraHumeda', [88, 0.3, 118], [-2, -0.75, 1], 0, { collide: false });            // what shows between the roofs from the stair

    // ---------- the squares and the ways between them
    const S = plaza(w, 0, 14, 6.5, 18, { sides: { n: null, s: null, w: { mouth: 4 }, e: { mouth: 10 } }, seed: 21, lit, style, mat: 'adoquin' });     // the street
    const Q = plaza(w, 0, -24, 20, 20, { sides: { n: { mouth: 4 }, s: null, e: null, w: { mouth: -32 } }, seed: 23, lit, style, mat: 'losa', border: 'piedra' });   // the square
    const C = plaza(w, -32.4, 4, 6, 6, { sides: { e: { mouth: 4 }, n: { mouth: -32.4 } }, seed: 27, lit: 0.3, style, floors: 2, mat: 'adoquin' });    // Corral del Candao
    const R = plaza(w, -32.4, -32, 6, 6, { sides: { e: { mouth: -32 }, s: { mouth: -32.4 }, n: null }, seed: 31, lit: 0.12, style, floors: 2, mat: 'piedraHumeda', border: null });   // Corral del Arco
    const E = plaza(w, 28.9, 10, 6, 6, { sides: { w: { mouth: 10 }, e: null }, seed: 35, lit: 0.12, style, floors: 2, mat: 'adoquin' });              // Corral de los Relojes
    alleyFrom(w, S, 'w', 4, 13.5, { seed: 41, lit: 0.25 }); alleyFrom(w, C, 'n', -32.4, 17.6, { seed: 43, lit: 0.12 }); alleyFrom(w, S, 'e', 10, 10, { seed: 45, lit: 0.2 });
    alleyFrom(w, Q, 'n', 4, 9.5, { seed: 47, lit: 0 }); wallRun(w, -1, -57, 9, -57, { h: 9, mat: 'piedraHumeda' });
    houseRow(w, 20, -4, 9.7, -4, 180, { depth: 3.2, floors: 2, style, seed: 51, lit }); houseRow(w, -9.7, -4, -20, -4, 180, { depth: 3.2, floors: 2, style, seed: 53, lit });
    // roofs behind, for the view from the stair
    houseRow(w, -14, 14, -14, 32, 90, { depth: 6, floors: 2, style, seed: 57, lit: 0.5, lantern: false }); houseRow(w, 14, 32, 14, 18, -90, { depth: 6, floors: 2, style, seed: 59, lit: 0.5, lantern: false });

    // ---------- the stair: two flights on a causeway of old wall, and the flat roofs it comes down between
    const n = 24, rise = 0.2, run = 0.36, D = n * run, H = n * rise;
    w.add(K.stairs({ w: 5, steps: n, rise, run, mat: 'piedra' }), 0, 32.4 + D / 2, 180); w.box('piedraHumeda', [5.6, H, 3.2], [0, H / 2, 32.4 + D + 1.6], 0);
    const z2 = 32.4 + D + 3.2; w.box('piedraHumeda', [5.5, H, D], [0, H / 2, z2 + D / 2], 0); w.add(K.stairs({ w: 5, steps: n, rise, run, mat: 'piedra' }), 0, z2 + D / 2, 180, H);
    const zt = z2 + D; w.box('piedraHumeda', [7, 2 * H, 60 - zt], [0, H, (zt + 60) / 2], 0);
    for (const s of [-1, 1]) {
      w.box('ladrillo', [0.3, 0.95, 60 - zt], [s * 3.3, 2 * H + 0.475, (zt + 60) / 2]); w.box('piedra', [0.42, 0.1, 60 - zt], [s * 3.3, 2 * H + 1, (zt + 60) / 2]);
      w.box('ladrillo', [0.5, 1.05, 0.3], [s * 3, 2 * H + 0.5, zt + 0.15]);
      const wx = s * 8.4; w.box('ladrillo', [11.2, 3.1, 27.4], [wx, 1.55, 46.4], 0); w.box('barro', [11.2, 0.06, 27.4], [wx, 3.13, 46.4], 0);      // the flat roofs
      w.box('cal', [3.9, 0.7, 0.24], [s * 4.75, 3.45, 32.82]); w.box('teja', [3.9, 0.08, 0.36], [s * 4.75, 3.84, 32.82]); w.box('cal', [3.9, 3.1, 0.12], [s * 4.75, 1.55, 32.65]);
      w.box('almagra', [3.9, 0.9, 0.14], [s * 4.75, 0.45, 32.63], 0, { collide: false });
      w.add(P.tendedero({ len: 6, seed: 4 + s }), wx, 41, 90, 5.4); for (const q of [-3, 3]) w.box('madera', [0.08, 2.5, 0.08], [wx, 4.4, 41 + q]);
      w.add(P.maceta({ kind: 'floor', seed: 8 + s }), s * 4, 34, 0, 3.16); w.add(P.cantaro({ kind: 'tinaja', seed: 3 + s }), s * 6.6, 36.5, 40, 3.16);
      w.box('cal', [1, 2, 1], [s * 10.5, 4.1, 47]); w.box('teja', [1.3, 0.14, 1.3], [s * 10.5, 5.15, 47]);                                              // chimneys
      houseRow(w, s * 6.2, 53, s * 13.6, 53, 180, { depth: 5, floors: 2, style, seed: 61 + s, lit: 0.6, lantern: false });
    }
    // the iron ladder she comes down, and the open cover above
    for (const s of [-1, 1]) w.box('hierro', [0.06, 11.4, 0.06], [s * 0.26, 2 * H + 5.7, 59]); for (let y = 0.3; y < 11.3; y += 0.32) w.box('hierro', [0.5, 0.035, 0.035], [0, 2 * H + y, 59], 0, { collide: false });
    w.blocker([0.6, 6, 0.2], [0, 2 * H + 3, 59]); w.shaft([0, 20.8, 57.8], { r: 1.0 }); w.lamp([0, 17.5, 57.4], { color: 0x9db8ff, intensity: 1.2, range: 13 });
    for (const [x, y, z] of [[-3.3, 2 * H + 1.05, zt + 0.4], [3.3, 2 * H + 1.05, zt + 0.4], [-2.65, H + 0.8, 32.4 + D + 1.6], [2.65, H + 0.8, 32.4 + D + 0.35]]) lampOn(w, x, y, z);
    w.box('ladrillo', [0.3, 0.8, 2.6], [-2.65, H + 0.4, 32.4 + D + 1.6]); w.box('ladrillo', [0.3, 0.8, 0.7], [2.65, H + 0.4, 32.4 + D + 0.35]);       // the east side of the landing has a gap: the way onto the roofs

    // ---------- the market street: two rows of stalls, a passage behind each, cloths at their backs
    const ST = [ // kind, x, z, rot, name of the keeper's place
      ['fruta', -4, 27, 90, 'rocio'], ['telas', -4, 22.6, 90, 'angustias'], ['ceramica', -4, 18.2, 90, 'macarena'], ['ceramica', -4, 13.6, 90, 'quinto'], ['llaves', -4, 8.6, 90, 'candao'], ['fruta', -4, -0.6, 90],
      ['ceramica', 4, 27, -90], ['llaves', 4, 22.6, -90], ['antiguedades', 4, 18.2, -90, 'custodio'], ['telas', 4, 5.2, -90, 'peines'], ['afilador', 4, 0.4, -90, 'afilador'],
      ['perdidos', -13, -13.5, 90, 'paqui'], ['telas', -13, -18.6, 90], ['ceramica', -13, -23.6, 90], ['antiguedades', -13, -39.4, 90, 'juanma'], ['fruta', -7.5, -38, 0], ['llaves', -3.6, -38, 0],
      ['antiguedades', 8.2, -13, 180, 'astronomo'], ['telas', 4.2, -11.8, 180], ['ceramica', 9.6, -33, 90], ['fruta', 9.4, -17.4, 90], ['telas', 16, -7.6, 180],
      ['ceramica', -7.2, -10.6, -90], ['llaves', -6.9, -23.6, -90], ['antiguedades', -1.8, -17.2, 0], ['telas', 8.6, -29, -90], ['fruta', 0.6, -35.4, 0], ['ceramica', -16.6, -28, 0],
    ];
    w.handles = { stalls: [], eyes: [], posts: [] };
    ST.forEach(([kind, x, z, rot, who], i) => {
      const h = stall(w, kind, x, z, rot, i + 1), a = rot * Math.PI / 180, bx = x - Math.sin(a) * 0.84, bz = z - Math.cos(a) * 0.84; w.handles.stalls.push(h);
      if (kind !== 'afilador') w.box(i % 3 ? 'tela' : 'toldo', [2.36, 2.15, 0.03], [bx, 1.38, bz], rot);      // a cloth across the back: it hides the passage behind
      const k = h.anchor('keeper'), f = h.anchor('front'); if (who) { pt('k_' + who, k.x, k.z, rot); pt('f_' + who, f.x, f.z, rot + 180); } else pt('k' + i, k.x, k.z, rot);
    });
    w.add(P.toldoCalle({ len: 9, width: 12.6, y: 5.5, seed: 3 }), 0, 2.2, 0); w.add(P.toldoCalle({ len: 5, width: 12.6, y: 5.9, seed: 5 }), 0, 15, 0);
    for (const [z, y] of [[29, 4.9], [24.6, 5.1], [20.4, 4.8], [11.4, 5.1], [7.8, 4.7], [-2.6, 5]]) garland(w, -6.4, z, 6.4, z, y, 2);
    for (const [z, x, s] of [[25, 1.7, 1], [20.6, -1.6, 2], [14.6, 1.5, 3], [9.6, -1.7, 4]]) blanket(w, x, z, s);
    w.add(P.tendedero({ len: 5.6, seed: 9 }), -3.6, 11.4, 0, 6.6); w.add(P.tendedero({ len: 6, seed: 12 }), 3, 25.6, 0, 7);
    clutter(w, -5.6, 30.8, { n: 3, kinds: ['caja', 'cesta'], seed: 3, r: 0.5 }); clutter(w, 5.5, 30.4, { n: 3, kinds: ['barril', 'caja'], seed: 6, r: 0.6 }); clutter(w, 5.7, 14.2, { n: 3, kinds: ['cantaro', 'cesta'], seed: 9, r: 0.5 }); clutter(w, -5.7, 11, { n: 2, kinds: ['caja'], seed: 11, r: 0.4 });
    w.sign('Calle Feria', 6.44, 3.1, 29.5, -90); w.sign('Calle Feria', -6.44, 3.1, -2.6, 90);
    for (const [x, z] of [[-6.35, 25.5], [6.35, 20.5], [-6.35, 16], [6.35, 2.6], [-6.35, 0.6]]) w.add(P.farol({ kind: 'wall' }), x, z, x < 0 ? 90 : -90, 3.2);

    // where the street meets the square: two brick piers and the market's name on a cloth between them
    for (const s of [-1, 1]) { w.box('ladrillo', [1.25, 5.4, 1.25], [s * 7.1, 2.7, -4.62]); w.box('piedra', [1.5, 0.22, 1.5], [s * 7.1, 5.5, -4.62]); w.box('piedra', [1.42, 0.5, 1.42], [s * 7.1, 0.25, -4.62], 0, { collide: false }); lampOn(w, s * 7.1, 5.6, -4.62); }
    rope(w, [-6.5, 5.5, -4.62], [6.5, 5.5, -4.62]); lettering(w, 'EL JUEVES', 6.4, 1.15, 0, 4.8, -4.62);
    w.handles.barrels = [[-2.9, -5.6], [-2.2, -5.7], [2.4, -5.7], [3.1, -5.5]].map(([x, z], i) => { w.dyn(P.barril({}), x, z, i * 40, 0); return w.loose[w.loose.length - 1]; });
    for (const [x, z, y] of [[-2.55, -5.65, 0.88], [2.75, -5.6, 0.88]]) { w.dyn(P.caja({ seed: 4 }), x, z, 20, y); w.handles.barrels.push(w.loose[w.loose.length - 1]); }

    // ---------- the square
    w.add(U.fountain({ kind: 'patio' }), 0, -24, 0); w.add(P.farol({ kind: 'post2' }), -4.6, -19.4, 0); w.add(P.farol({ kind: 'post2' }), 4.6, -28.6, 0); w.add(P.farol({ kind: 'post' }), -8.6, -30, 0); w.add(P.farol({ kind: 'post' }), 8.4, -8, 0); w.add(P.farol({ kind: 'post' }), -16.8, -8, 0);
    for (const [x, z, s] of [[-6.4, -15.4, 1], [5.6, -19, 2], [-5.6, -29.4, 3], [6.6, -36.6, 4]]) { w.add(P.naranjo({ seed: 70 + s, h: 4.4 + s * 0.15 }), x, z, s * 70); }
    for (const [ax, az, bx, bz, y] of [[-20, -12, -8.6, -30, 4.4], [-20, -22, -4.6, -19.4, 4.4], [-4.6, -19.4, 8.4, -8, 4.2], [4.6, -28.6, 17, -33, 4.6], [-4.6, -19.4, 4.6, -28.6, 4.4], [-14, -4.2, -4.6, -19.4, 4.6]]) garland(w, ax, az, bx, bz, y, 2);
    blanket(w, 1.5, -13.6, 5); blanket(w, -3.6, -8.6, 8); blanket(w, 3.4, -21.4, 9); blanket(w, -11, -34.6, 10); blanket(w, 11.6, -30.6, 11); blanket(w, -9, -24.5, 6); blanket(w, -2.6, -32.6, 7);
    clutter(w, -18.6, -24.6, { n: 4, seed: 14 }); clutter(w, -17, -36, { n: 3, kinds: ['barril', 'caja'], seed: 15 }); clutter(w, 11.6, -39.6, { n: 4, kinds: ['caja', 'cesta', 'barril'], seed: 17 }); clutter(w, 6.6, -10.2, { n: 2, kinds: ['cantaro'], seed: 19, r: 0.5 });
    w.add(P.mesa({}), -10.4, -8.2, 0); w.add(P.silla({ seed: 1 }), -9.6, -8, 210); w.add(P.silla({ seed: 2 }), -11.2, -8.6, 40); w.add(P.candil({}), -10.4, -8.2, 30, 0.746); w.sign('Plaza del Jueves', -19.95, 3.2, -17, 90);

    // las Gradas: a raised terrace along the east side, a colonnade with a roof, houses behind
    const gy = 1.5, gx = 13.2; w.box('piedra', [7.6, gy, 26.7], [gx + 3.8, gy / 2, -24]); w.box('losa', [7.64, 0.05, 26.74], [gx + 3.8, gy + 0.0, -24], 0, { collide: false });
    w.add(K.stairs({ w: 5, steps: 8, rise: gy / 8, run: 0.36, mat: 'piedra' }), gx - 1.44, -24, -90); w.add(K.stairs({ w: 2.2, steps: 8, rise: gy / 8, run: 0.36, mat: 'piedra' }), 15.2, -10.65 + 1.44, 0);
    for (let i = 0; i < 6; i++) { const up = i > 0 && i < 5; w.add(K.house({ w: 6.68, d: 6, floors: 2, seed: 81 + i * 5, style, lit: 0.6, lantern: i % 2 === 1 }), 23.1, -4 - 6.667 * (i + 0.5), -90, up ? gy : 0); if (up) w.box('piedraHumeda', [5.8, gy, 6.6], [23.2, gy / 2, -4 - 6.667 * (i + 0.5)], 0, { nav: false }); }
    const ah = 4; w.add(U.arcade({ bays: 7, span: 3.6, h: ah, kind: 'round', mat: 'cal' }), 17, -24, -90, gy);
    w.box('madera', [3.5, 0.12, 25.4], [18.5, gy + ah + 0.86, -24], 0, { nav: false }); w.box('teja', [3.7, 0.12, 25.6], [18.45, gy + ah + 1.0, -24], 0, { nav: false }); for (let z = -36; z < -11.5; z += 1.2) w.box('madera', [3.3, 0.16, 0.14], [18.5, gy + ah + 0.74, z], 0, { collide: false });
    for (const z of [-31.2, -16.8]) w.add(P.farol({ kind: 'hanging' }), 18.4, z, 0, gy + ah + 0.6);
    for (const z of [-35.6, -29.6, -18.4, -13]) w.add(P.maceta({ kind: 'floor', seed: 20 - z }), gx + 0.6, z, 0, gy);
    // the Lagarto's office: a carpet, a table, his lamp
    w.box('almagra', [3, 0.03, 3.6], [18.3, gy + 0.03, -24], 0, { collide: false }); w.box('oro', [2.7, 0.032, 0.1], [18.3, gy + 0.031, -22.4], 0, { collide: false }); w.box('oro', [2.7, 0.032, 0.1], [18.3, gy + 0.031, -25.6], 0, { collide: false });
    w.add(P.mesa({ r: 0.5 }), 18.9, -22.7, 0, gy); w.add(P.candil({}), 18.9, -22.7, 60, gy + 0.746); w.add(P.cantaro({ kind: 'tinaja', seed: 6 }), 19.5, -26, 0, gy); w.add(P.cantaro({ kind: 'botijo', seed: 6 }), 19.3, -21.6, 0, gy); w.dyn(P.cesta({ seed: 5 }), 14.4, -21.2, 0, gy);
    for (const z of [-34.8, -20.4, -13.2]) w.handles.eyes.push(eye(w, 16.2, gy + ah - 0.35, z));      // the Office's three watching lanterns

    // ---------- the Holy Office's checkpoint in the north mouth
    if (U2?.checkpoint) for (const l of w.add(U2.checkpoint(), 4, -41.2, 0).lights) l.intensity *= 0.4; else { w.add(P.mesa({}), 2, -41, 0); w.box('madera', [3, 0.12, 0.12], [5, 1, -41.4]); w.box('madera', [0.12, 1, 0.12], [3.6, 0.5, -41.4]); w.box('madera', [0.12, 1, 0.12], [6.4, 0.5, -41.4]); }
    w.blocker([3.4, 1.2, 0.3], [4, 0.6, -41.3]); if (U2?.banner) { w.add(U2.banner({ h: 4.4 }), 8.4, -42.6, -14); w.add(U2.banner({ h: 4.4 }), -0.6, -42.8, 12); }
    if (!U2?.checkpoint) for (const x of [2.4, 6.3]) w.lamp([x, 2.6, -41.9], { color: COLD, intensity: 0.45, range: 8 });      // the checkpoint brings its own lanterns
    // the Office's letterbox for denunciations, at the corner where the street meets the square
    const bz = U2?.buzon?.(); if (bz) w.add(bz, -7.1, -5.6, 180); else { w.box('hierro', [0.42, 0.62, 0.24], [-7.1, 1.25, -5.38]); w.box('bronce', [0.3, 0.05, 0.03], [-7.1, 1.4, -5.51], 0, { collide: false }); w.sign('Denuncias', -7.1, 1.75, -5.27, 180); }
    pt('buzon', -7.1, -6.2, 0); pt('cartel', 24.4, 8.1, -90); w.lamp([4, 3.2, -50], { color: COLD, intensity: 0.9, range: 9 });
    w.box('madera', [2.6, 3, 0.12], [4, 1.5, -56.6]); w.box('hierro', [2.7, 0.12, 0.16], [4, 1, -56.6]); w.box('hierro', [2.7, 0.12, 0.16], [4, 2.2, -56.6]);

    // ---------- the corrals of the west side
    // Candao: the door he shut himself, a well, washing, and Madeja
    const side = (id, x, z, rot, o) => { w.add(K.wall({ w: 3.4, h: 3.4, t: 0.4, mat: 'ladrillo', coping: 'flat', openings: [{ x: 0, w: 1.7, h: 2.5 }] }), x, z, rot); w.door(id, K.door({ w: 1.7, h: 2.5, kind: o.k }), x, z, rot, o); };
    side('corral', -23.75, 4, 90, { k: 'studded', locked: true, pins: 3, kind: 'abajo', script: true, title: 'La puerta del Tío del Candao', inward: true });
    side('atajo', -32.4, -23.3, 0, { k: 'plank', script: true, inward: true });
    w.add(U.well({}), -33.6, 4.6, 0); w.add(P.tendedero({ len: 9, seed: 21 }), -32.4, 7.6, 0, 3.5); w.add(P.tendedero({ len: 8, seed: 24 }), -33, 1.4, 12, 4.2);
    w.add(P.naranjo({ seed: 91, h: 4 }), -29.4, 0.4, 0); w.add(P.silla({ seed: 5 }), -31.3, 6.3, 200); w.add(P.maceta({ kind: 'floor', seed: 41 }), -37.6, 9, 0); w.add(P.maceta({ kind: 'floor', seed: 42 }), -36.8, 9.3, 0); w.add(P.maceta({ kind: 'floor', seed: 43 }), -27.2, 9.2, 0); w.add(P.cantaro({ kind: 'lebrillo', seed: 5 }), -34.9, 6.1, 0);
    clutter(w, -37, -0.6, { n: 3, kinds: ['cantaro', 'cesta'], seed: 25 }); w.add(P.farol({ kind: 'wall' }), -38.35, 4, 90, 3.1); w.add(P.farol({ kind: 'post' }), -28.2, 8.2, 0);
    // the arch: a piece of the old wall with a postigo in it, and what is behind
    for (const s of [-1, 1]) w.add(U.cityWall({ len: 2.7, h: 7.5, towers: 0 }), -32.4 + s * 5.3, -39.1, 0);
    w.door('muerte', U.gate({ kind: 'postigo', opening: 1.9 }), -32.4, -39.1, 0, { locked: true, pins: 4, kind: 'abajo', script: true, inward: true, title: 'Un arco condenao' });
    w.ground('adoquin', -34.6, -41.8, -30.2, -37.9, 0); { const [x, z] = [-32.4, -41.2]; w.add(K.alley({ len: 15, seed: 63, lit: 0, arch: false }), x, z, 0); wallRun(w, x - 4, z - 15.2, x + 4, z - 15.2, { h: 9, mat: 'piedraHumeda' }); }
    w.lamp([-32.4, 3.4, -53], { color: 0x9db8ff, intensity: 0.9, range: 10 }); w.box('azulejoB', [0.62, 0.62, 0.05], [-32.4, 2.9, -56.1], 0, { collide: false }); w.box('marmol', [0.24, 0.26, 0.06], [-32.4, 2.92, -56.07], 0, { collide: false }); w.box('madera', [1.5, 2.3, 0.1], [-32.4, 1.15, -56.1]);
    w.add(P.cantaro({ kind: 'tinaja', seed: 9 }), -37.4, -27.2, 0); w.add(P.cantaro({ kind: 'tinaja', seed: 12 }), -36.5, -27, 50); clutter(w, -27.6, -36.6, { n: 3, kinds: ['caja', 'barril'], seed: 31, r: 0.7 }); clutter(w, -37.3, -36, { n: 3, kinds: ['caja'], seed: 33, r: 0.7 });
    w.add(P.farol({ kind: 'wall' }), -38.35, -32, 90, 3); w.sign('Corral del Arco', -26.45, 3.4, -28.6, -90); w.sign('Corral del Candao', -26.45, 3.4, 7.6, -90);

    // ---------- the dead end of the clocks, and the store in it
    w.add(K.wall({ w: 13, h: 4.6, t: 0.4, mat: 'cal', zocalo: 'almagra', openings: [{ x: 0, w: 1.7, h: 2.5 }] }), 35.1, 10, -90); w.door('trastero', K.door({ w: 1.7, h: 2.5, kind: 'plank' }), 35.1, 10, -90, { locked: true, pins: 3, kind: 'hierro', title: 'El trastero de los relojes', duende: 4, inward: true });
    w.ground('barro', 34.9, 7.4, 39.4, 12.6, 0.0); w.box('ladrillo', [0.3, 3.4, 5.4], [39.4, 1.7, 10]); w.box('ladrillo', [4.4, 3.4, 0.3], [37.3, 1.7, 7.3]); w.box('ladrillo', [4.4, 3.4, 0.3], [37.3, 1.7, 12.7]); w.box('madera', [4.5, 0.2, 5.7], [37.3, 3.5, 10], 0, { nav: false });
    w.add(P.candil({}), 38.8, 11.9, 0, 0.42); w.add(P.caja({ seed: 7 }), 38.8, 11.9, 10); w.add(P.barril({}), 38.7, 8.2, 0); w.add(P.vela({ n: 4, seed: 3 }), 38.2, 9.9, 0);
    w.add(P.farol({ kind: 'post' }), 24.6, 14.4, 0); w.add(P.mesa({}), 32.6, 6.6, 0); w.add(P.silla({ seed: 7 }), 31.8, 6.4, 90); clutter(w, 33, 14.2, { n: 4, kinds: ['caja', 'barril'], seed: 37, r: 0.9 }); clutter(w, 25, 6, { n: 2, kinds: ['cantaro', 'cesta'], seed: 38, r: 0.6 }); w.sign('Corral de los Relojes', 23.05, 3.4, 13.4, 90);

    // ---------- life and things to find
    w.folk(9, -2.8, -2, 2.8, 30); w.folk(12, -11, -36, 11, -7); w.folk(3, 13.8, -36, 16, -12, { y: gy });
    for (const [x, z, y] of [[-2.4, 28.4], [-5.8, 20.4], [5.8, 24.6], [-2, 6.2], [5.7, 7.6], [-5.9, 15.9], [14.2, -26.8, gy], [14.4, -20.2, gy], [14, -31.4, gy], [6.2, -20.4], [-6.8, -16.6], [-5.2, -30.4], [-29.9, 1.4], [-28.6, 1], [31.6, 13.6], [26, 13.4], [-31.6, -13]]) w.pickup('orange', x, z, y ?? 0);
    for (const [x, z, y, k] of [[5.9, 27.4], [-5.9, 23.4], [2.2, 42.6, H], [-9.6, -40.8], [19, -34, gy], [-17.6, -21], [11.4, -5.8], [-37.4, 8.2], [37.6, 11.2, 0.05, 2], [-28, -27.4]]) w.pickup('duende', x, z, y ?? 0, { n: k ?? 1 });
    w.pickup('tile', 8.6, 39, 3.16, { codex: 'tile_calle_feria', n: 4 }); w.pickup('tile', 32.8, 8.4, 0, { codex: 'tile_el_jueves', n: 7 });

    // ---------- the raid: posts the Office sets up, and lanterns that are carried. They wait out of the world until the chapter calls them
    for (const [x, z] of [[0, 17.5], [-1.4, 2.6], [1.5, -8], [-8.5, -21], [-12, -33.4], [-29.8, -29.6], [8, -26], [0.8, 29.5]]) w.handles.posts.push(post(w, x, z));
    w.handles.carried = Array.from({ length: 12 }, () => w.lamp([0, AWAY, 0], { color: COLD, intensity: 0.95, range: 8.5 }));
    w.lights = lightControl(w);

    // ---------- named places
    pt('start', 0, 57.2, 180, 2 * H); pt('mirador', 0, zt + 1.4, 180, 2 * H); pt('rellano', 0, 32.4 + D + 1.6, 180, H); pt('pie', 0, 31, 180); pt('portero', 2.9, 31.2, 200);
    pt('calle', 0, 12, 180); pt('plaza', 0, -9, 180); pt('fuente', 0, -20, 180); pt('gradas', gx + 1, -24, 90, gy); pt('lagarto', 18.7, -24.2, -90, gy); pt('giganta', 15, -15.8, -60, gy); pt('gigantaB', 16.6, -26, -90, gy); pt('trato', 16.1, -23.4, 90, gy);
    pt('hilo', -9.4, -26.2); pt('norte', 0.9, -20.7); pt('papeles', 14.6, -33.2, 0, gy);
    pt('puertaCorral', -22.2, 4, -90); pt('corral', -30.4, 3.2, -90); pt('madeja', -31.6, 8.9, 180); pt('atajoS', -32.4, -21.8, 180); pt('arcoPlaza', -29.6, -32, -90); pt('arcoMouth', -18.6, -32, 90); pt('arco', -32.4, -37, 180); pt('arcoCam', -30.2, -33.6, 0);
    pt('control', 4, -37.6, 180); pt('ortiz', 4.6, -40.3, 0); pt('benitez', 2.8, -40.2, 10); pt('controlM', 5.7, -36.9, 180); pt('controlG', 1.6, -35.8, 180);
    pt('callejonE', 15, 10, 90); pt('relojes', 31.4, 12.8, -90); pt('relojes2', 32.6, 13.4, -90); pt('cruce', 5.9, 10, -90); pt('boca', -6, 4, -90); pt('guardia', -6.2, 2.4, 80); pt('pared', -28.2, -36.2, 90); pt('arcoIn', -32.4, -27.6, 180);
    pt('dentro', -32.4, -43.2, 180); pt('dentroM', -31.7, -43.4, 0); pt('dentroG', -32.4, -48.4, 0); pt('fondo', -32.4, -53.5, 180);
    for (const [k, x, z] of [['p1', 0.6, 27], ['p2', -0.4, 11.5], ['p3', 0.8, 7.4], ['p4', 0, -2.2], ['p5', -8.4, 4], ['p6', -5.6, 1], ['q1', -9.5, -10], ['q2', -10, -28], ['q3', 2.5, -33], ['q4', 6.6, -14.6], ['q5', -16.5, -32], ['r1', -30.4, -28.4], ['r2', -34.6, -34.6], ['r3', -29.2, -34.8], ['a1', -32.4, -7], ['a2', -32.4, -20.6], ['x1', 19, 10], ['x2', 8.6, 10], ['x3', 25.4, 10]]) pt(k, x, z);
    w.zone('relojes', 22.8, 3.8, 35, 16.2); w.zone('relojesOscuro', 28.6, 11.2, 35, 16.2); w.zone('candao', -38.6, -2.2, -26.2, 10.2); w.zone('arcoP', -38.6, -38.4, -26.2, -25.8); w.zone('dentro', -34.6, -57, -30.2, -40.4);
  },
};

// ------------------------------------------------------------------ small pieces of this market
function mats(w) { return w._jm ??= { cold: new THREE.MeshStandardMaterial({ color: 0xfff6e4, emissive: COLD, emissiveIntensity: 5, roughness: 0.3 }) }; }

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
  const c = document.createElement('canvas'); c.width = 1024; c.height = Math.round(1024 * H / W); const g = c.getContext('2d'), h = c.height; g.fillStyle = '#d9c9a0'; g.fillRect(0, 0, 1024, h); g.fillStyle = '#8c2a1e'; g.fillRect(0, 0, 1024, h * 0.09); g.fillRect(0, h * 0.91, 1024, h * 0.09);
  for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(70,45,20,${Math.random() * 0.08})`; g.fillRect(Math.random() * 1024, Math.random() * h, 3 + Math.random() * 40, 2); }
  g.fillStyle = '#5a1a14'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `700 ${Math.round(h * 0.62)}px Texturina, Georgia, serif`; g.fillText(text, 512, h * 0.52);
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
  const mat = mats(w).cold.clone(), g = lanternMesh(w, mat, 1.25); g.position.set(x, y, z); w.root.add(g);
  const c = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1.15, 5), w.M.hierro); c.position.set(x, y + 1.0, z); w.root.add(c); w.box('hierro', [0.95, 0.05, 0.05], [x + 0.42, y + 1.56, z], 0, { collide: false });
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
