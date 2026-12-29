// Barrio de Santa Cruz, Above, on its real plan (assets/map/santacruz.json; tools/map says how it is made). The level is turned
// 150 degrees so that the Alcázar wall along the Callejón del Agua lies on x, with the gardens behind it at -z.
//   Plaza de los Venerables, where the moto is · Calle Gloria · Plaza de Doña Elvira, orange trees and the fountain · Callejón del
//   Agua · Calles Susona, Pimienta and Justino de Neve · Calle Rodrigo Caro · Plaza de la Alianza
// Not on any plan: the courtyard behind the postigo in the wall, and the cathedral's Puerta del Perdón, which the story brings 200 m
// nearer, to the end of Plaza de la Alianza (the Giralda stands where it is seen from there, nearer and smaller than it is).
//   variant 'night' (chapter 1), 'morning' (chapter 2), 'day' (epilogue), 'title' (menu backdrop)
import { wallRun, clutter } from './lib.js';
import { loadMap, buildReal, framed } from './real.js';
import { buildMorning, MORNING } from './santacruz_morning.js';

/** The scenes keep the coordinates they were written in; each frame says where in the real quarter its scene stands. */
export const FRAMES = w => ({
  A: framed(w, -69.5, 16.1, -90),      // the moto's square: Plaza de los Venerables
  B: framed(w, -7.5, -14, 180),        // the orange trees and Encarna's door: Plaza de Doña Elvira, west side
  D: framed(w, 36.1, -32.9, 0),        // Espe's own door: where Calle Susona meets the Pasaje del Agua
  E: framed(w, 54.3, 66.3, 180),       // under the Giralda: Plaza de la Alianza
  K: framed(w, -75.5, 22.1, 90),       // the corral de vecinos, off Venerables
});

export default {
  id: 'santacruz', name: 'Barrio de Santa Cruz', music: 'arriba_noche', room: 0.25,
  async build(w, variant) {
    const morning = variant === 'morning', day = morning || variant === 'day', K = w.K, U = w.U, P = w.P, U2 = w.eng.U2;
    const map = await loadMap('santacruz'), F = FRAMES(w), { A, B, D, E } = F;
    if (morning) w.mood('dawn', MORNING); else w.mood(variant === 'day' ? 'day' : 'night'); w.surface = 'step_stone';
    const lit = day ? 0 : 0.35;
    buildReal(w, map, { lit, hero: [[-69, 17, 13], [-14, 34, 15], [4, 30, 12], [-12, -34, 10], [-45, -48, 9], [8, 108, 13], [-1.5, 4, 14]],
      doors: [[-16.95, -36.2], [-17.4, 36.6], [-17.5, 32.9, false]] });      // Espe's door, Encarna's, and Encarna's window

    // the postigo in the Alcázar wall, at the end of Calle Pimienta
    if (!morning) w.door('postigo', U.gate({ kind: 'postigo', opening: 1.7 }), -45, -55.1, 0, { locked: true, pins: 3, kind: 'hierro', script: true, inward: true, title: 'Una puerta que no está' });
    w.ground('piedra', -46.4, -56.0, -43.6, -54.3, 0.006);   // the threshold: the street's floor and the courtyard's do not meet under the wall, and she fell between them
    // the courtyard behind it, and in its far wall the first of the lost gates
    const pat = w.add(U.patio({ gateGap: 4.9, darkSide: -1 }), -45, -73.2, 0); const gp = pat.anchor('gate');
    w.door('carne', U.gate({ kind: 'real' }), gp.x, gp.z, 0, { locked: true, script: true, inward: true, swing: 1.4 });
    for (let i = 0; i < 8; i++) { const t = pat.anchor('tree' + i); if (t) w.add(P.naranjo({ seed: 30 + i, h: 4.4 }), t.x, t.z, i * 47, t.y); }
    wallRun(w, -58, -91.5, -32, -91.5, { h: 14, mat: 'albero' }); w.ground('piedra', -49.5, -91.4, -40.5, -89.4, -0.015);      // and paving behind the leaves

    // the cathedral's side of Plaza de la Alianza
    if (U2?.churchDoor) { E.door('perdon', U2.churchDoor({ kind: 'perdon' }), 43, -54.8, 0, { locked: true, script: true, inward: true }); E.add(U.cityWall({ len: 15.4, h: 8.6, towers: 0 }), 30.4, -55.3, 0); E.add(U.cityWall({ len: 12.8, h: 8.6, towers: 0 }), 54.3, -55.3, 0); }
    else { wallRun(E, 23, -54.3, 60.5, -54.3, { h: 12, mat: 'piedra' }); E.add(U.arch({ span: 3.4, h: 6, kind: 'horseshoe', mat: 'piedra' }), 43, -53.9, 0); }
    w.add(U.giralda({ h: 62 }), 31, 147, 150);
    if (!morning) E.add(P.tapaNo8do({}), 43, -50.2, 0, 0.012); E.point('cover', 43, -50.2); E.point('tieso', 40.2, -53.2, null, 20); E.point('perdon', 43, -51.5);

    // squares: the fountains stand where the map has them
    w.add(U.fountain({ kind: 'patio' }), -5.3, 32, 0); w.add(U.fountain({ kind: 'patio' }), 6.3, 107.8, 0);
    [[-12, 26.5], [0.6, 26], [-12.2, 39.5], [-0.8, 38], [-10.5, 45], [-3.6, 44.5]].forEach(([x, z], i) => w.add(P.naranjo({ seed: 25 + i, h: 4.3 + (i % 3) * 0.4 }), x, z, i * 61));
    [[-77.5, 14, 4.6], [-62, 21.8, 4.2]].forEach(([x, z, h], i) => w.add(P.naranjo({ seed: 15 + i, h }), x, z, i * 90)); w.add(P.naranjo({ seed: 57, h: 4.4 }), -9.6, -37.8, 40); w.add(P.naranjo({ seed: 71, h: 4.8 }), -1.5, 98.5, 10); w.add(P.naranjo({ seed: 72, h: 4.6 }), 14.8, 101, 120);
    // the corral de vecinos has its gate shut unless it is morning
    if (!morning) { w.add(K.wall({ w: 3.5, h: 3.6, t: 0.4, zocalo: 'almagra', openings: [{ x: 0, w: 1.6, y0: 0, h: 2.6, kind: 'gap' }] }), -75.5, 10.7, 0); w.add(K.door({ w: 1.6, h: 2.6, kind: 'studded' }), -75.5, 10.7, 0); w.blocker([3.6, 8, 0.5], [-75.5, 4, 10.7]); }

    // street furniture and life
    w.box('losa', [1.6, 0.02, 1.6], [34, -0.03, 120.9], 0, { collide: false, edge: false, shadow: false });      // the crack between two corners behind the scooter: the paving goes on in it
    const moto = morning ? null : A.add(P.moto({}), 4.6, 3.4, -70); A.point('moto', 3.6, 3.9, null, 120);
    A.add(P.farol({ kind: 'post2' }), -4.5, -6.6, 0); w.add(P.farol({ kind: 'post' }), -13.6, 22.4, 0); w.add(P.farol({ kind: 'post' }), -2.6, 46.6, 0); w.add(P.farol({ kind: 'post' }), 3.6, 34.2, 0); w.add(P.farol({ kind: 'post' }), -47, -42.6, 0); w.add(P.farol({ kind: 'post2' }), -13.8, -38.6, 0); w.add(P.farol({ kind: 'post' }), 1.4, 116.6, 0); w.add(P.farol({ kind: 'post' }), 14.6, 92.5, 0); w.add(P.farol({ kind: 'post' }), 14.6, -13, 0);
    w.add(P.mesa({}), -14.4, 43.4, 0); w.add(P.silla({ seed: 1 }), -13.7, 43.7, 200); w.add(P.silla({ seed: 2 }), -15.1, 43, 40); w.add(P.mesa({}), 2.4, 40.6, 0); w.add(P.silla({ seed: 3 }), 1.6, 40.2, 60);
    w.add(P.maceta({ kind: 'floor', seed: 2 }), -47.6, -48.6, 0); w.add(P.maceta({ kind: 'floor', seed: 5 }), -42, -52.6, 0); w.add(P.buganvilla({ w: 4, h: 3 }), -45, -41.9, 180, 4.2);
    clutter(w, -47, -44.2, { n: 3, r: 0.7, kinds: ['caja', 'cesta'], seed: 2 }); clutter(w, -77.5, 21.4, { n: 3, r: 0.8, kinds: ['caja', 'barril'], seed: 5 }); clutter(w, -9.2, -32, { n: 2, r: 0.5, kinds: ['caja', 'cantaro'], seed: 8 });
    for (const [x, z] of [[-9, 25.6], [-1.6, 35.5], [-13, 41], [-43, -44], [-73.2, 14.4], [-11.6, -31.5]]) w.pickup('orange', x, z);
    w.pickup('tile', 3.2, -53.8, null, { codex: 'tile_no8do', n: 0 }); w.pickup('duende', -16.4, 50); w.pickup('duende', 13.2, -37.5); w.pickup('duende', 30.5, 117.5);
    if (variant === 'day') { w.folk(14, -14, 21, 2, 46, { above: true }); w.folk(5, -46, -47, -43, -44, { above: true }); w.folk(6, -1, 97, 16, 116, { above: true }); w.folk(4, -77, 13, -66, 21, { above: true }); }
    else if (!morning) w.folk(2, -13, 24, 1, 45, { above: true, speed: 0.9 });

    // named places
    A.point('start', 2.4, 4.6, null, 200); w.point('title', -1.75, 4.2, null, 0); w.point('titleCam', -1.25, 10.6, 1.5); w.point('titleLook', -1.6, -14, 3.6);
    w.point('a1mid', -44, 18.7); w.point('plazaB', -7.5, 26); w.point('remedios', 4.9, 27.6, null, -102); B.point('neighbour', 8.6, -50, null, -90);
    w.point('a2mid', -36.1, -18); w.point('wall', -45, -53.2, null, 180); w.point('madeja', -43.4, -53.9, null, 160); w.point('plazaC', -45, -46);
    w.point('grinders', -2, -49.6, null, -90); w.point('grindersC', -38.5, -48.2, null, -90);
    w.point('inside', -45, -58.2, null, 180); w.point('hide', -53.3, -67, null, 90); w.point('hide2', -36.7, -67, null, -90); w.point('pool', -43, -69, null, 180);
    w.point('gate', gp.x, gp.z + 3.2, null, 180); w.point('gateLock', gp.x, gp.z + 1.4, 1.2);
    D.point('home', -52.3, -3.3, null, -90); w.point('plazaD', -11.8, -33); w.point('a3mid', -62.2, -20); w.point('a4mid', -24, -28.2); w.point('a5mid', 1.3, 58); w.point('plazaE', 9, 101);
    w.zone('patio', -56, -91, -34, -55.8); w.zone('dark', -56.5, -80, -51, -60);
    if (variant === 'day') for (const l of w.lamps) l.intensity *= 0.05;      // the street lamps are out
    w.handles = { moto, pat, map, ...(morning ? buildMorning(w, F) : {}) };
  },
};
