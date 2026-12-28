// Barrio de Santa Cruz, Above. Four small squares joined by alleys in a loop, a fifth by the cathedral,
// and behind a postigo in the Alcázar wall a courtyard that is on no map.
//   variant 'night' (chapter 1), 'morning' (chapter 2), 'day' (epilogue), 'title' (menu backdrop)
import { plaza, alleyFrom, wallRun, clutter } from './lib.js';
import { buildMorning, MORNING } from './santacruz_morning.js';

export default {
  id: 'santacruz', name: 'Barrio de Santa Cruz', music: 'arriba_noche', room: 0.25,
  build(w, variant) {
    const morning = variant === 'morning', day = morning || variant === 'day', K = w.K, U = w.U, P = w.P, U2 = w.eng.U2;
    if (morning) w.mood('dawn', MORNING); else w.mood(variant === 'day' ? 'day' : 'night'); w.surface = 'step_stone';
    const lit = day ? 0 : 0.35;

    // Squares A to E. An alley is 14 m wide over its houses, and starts MOUTH (3.2 m) outside the square it leaves.
    const L = 3.2;
    const A = plaza(w, 0, 0, 8, 8, { sides: { n: { mouth: 0 }, w: { mouth: 0 }, ...(morning ? { e: { mouth: 0 } } : {}) }, seed: 3, trees: 2, lit });                       // where Espe leaves the moto
    const B = plaza(w, 0, -46, 10, 10, { sides: { s: { mouth: 0 }, w: { mouth: -46 }, e: { mouth: -46 } }, seed: 5, trees: 6, fountain: true, lit });   // orange trees and a fountain
    const C = plaza(w, -45, -46, 8, 8, { sides: { e: { mouth: -46 }, s: { mouth: -45 }, n: null }, seed: 8, trees: 1, lit });      // the dead end under the Alcázar wall
    const D = plaza(w, -45, 0, 8, 8, { sides: { n: { mouth: -45 }, e: { mouth: 0 } }, seed: 11, trees: 2, lit });                  // Espe's own square
    const E = plaza(w, 43, -46, 8, 8, { sides: { w: { mouth: -46 }, n: null }, seed: 15, trees: 0, lit });                         // under the Giralda
    alleyFrom(w, A, 'n', 0, 36 - 8 - 2 * L, { seed: 4, lit });          // A north to B: z -11.2 .. -32.8
    alleyFrom(w, B, 'w', -46, 37 - 10 - 2 * L, { seed: 7, lit });       // B west to C: the Callejón del Agua, x -13.2 .. -33.8
    alleyFrom(w, C, 's', -45, 38 - 8 - 2 * L, { seed: 9, lit });        // C south to D: z -34.8 .. -11.2
    alleyFrom(w, D, 'e', 0, 37 - 8 - 2 * L, { seed: 12, lit });         // D east to A: x -33.8 .. -11.2
    alleyFrom(w, B, 'e', -46, 35 - 10 - 2 * L, { seed: 14, lit });      // B east to E: x 13.2 .. 31.8

    // the Alcázar wall across the north of C, with the postigo in it
    w.add(U.cityWall({ len: 4.6, h: 8, towers: 0 }), -51.2, -55.1, 0); w.add(U.cityWall({ len: 4.6, h: 8, towers: 0 }), -38.8, -55.1, 0);
    if (!morning) w.door('postigo', U.gate({ kind: 'postigo', opening: 1.7 }), -45, -55.1, 0, { locked: true, pins: 3, kind: 'hierro', script: true, inward: true, title: 'Una puerta que no está' });
    w.ground('piedra', -46.4, -56.0, -43.6, -54.3, 0.006);   // the threshold: the plaza's floor and the courtyard's do not meet under the wall, and she fell between them
    // the courtyard behind it, and in its far wall the first of the lost gates
    const pat = w.add(U.patio({ gateGap: 4.9, darkSide: -1 }), -45, -73.2, 0); const gp = pat.anchor('gate');
    w.door('carne', U.gate({ kind: 'real' }), gp.x, gp.z, 0, { locked: true, script: true, inward: true, swing: 1.4 });
    for (let i = 0; i < 8; i++) { const t = pat.anchor('tree' + i); if (t) w.add(P.naranjo({ seed: 30 + i, h: 4.4 }), t.x, t.z, i * 47, t.y); }
    wallRun(w, -58, -91.5, -32, -91.5, { h: 14, mat: 'albero' });

    // the cathedral side of E
    if (U2?.churchDoor) w.door('perdon', U2.churchDoor({ kind: 'perdon' }), 43, -54.4, 0, { locked: true, script: true, inward: true });
    else { wallRun(w, 35, -54.3, 51, -54.3, { h: 12, mat: 'piedra' }); w.add(U.arch({ span: 3.4, h: 6, kind: 'horseshoe', mat: 'piedra' }), 43, -53.9, 0); }
    if (U2?.churchDoor) { wallRun(w, 34.4, -54.4, 38.2, -54.4, { h: 8.6, t: 1, mat: 'albero' }); wallRun(w, 47.8, -54.4, 51.6, -54.4, { h: 8.6, t: 1, mat: 'albero' }); }   // the cathedral court's wall, either side of the door
    w.add(U.giralda({ h: 62 }), 58, -74, 0);
    if (!morning) w.add(P.tapaNo8do({}), 43, -50.2, 0, 0.012); w.point('cover', 43, -50.2); w.point('tieso', 40.2, -53.2, null, 20); w.point('perdon', 43, -51.5);

    // street furniture and life
    const moto = morning ? null : w.add(P.moto({}), 4.6, 3.4, -70); w.point('moto', 3.6, 3.9, null, 120);
    w.add(P.farol({ kind: 'post2' }), -4.5, -4.5, 0); w.add(P.farol({ kind: 'post' }), 6.5, -52, 0); w.add(P.farol({ kind: 'post' }), -6.5, -40, 0); w.add(P.farol({ kind: 'post' }), -40, -41.5, 0); w.add(P.farol({ kind: 'post2' }), -49.5, 4.5, 0); w.add(P.farol({ kind: 'post' }), 47.5, -41.5, 0);
    w.add(P.mesa({}), 5.2, -41, 0); w.add(P.silla({ seed: 1 }), 5.9, -40.7, 200); w.add(P.silla({ seed: 2 }), 4.5, -41.4, 40); w.add(P.mesa({}), -6.5, -51.2, 0); w.add(P.silla({ seed: 3 }), -7.2, -51.6, 60);
    w.add(P.maceta({ kind: 'floor', seed: 2 }), -51.4, -40, 0); w.add(P.maceta({ kind: 'floor', seed: 5 }), -39.2, -52.6, 0); w.add(P.buganvilla({ w: 4, h: 3 }), -39.5, -54, 0, 8);
    clutter(w, -51, -51, { n: 3, kinds: ['caja', 'cesta'], seed: 2 }); clutter(w, 6, 6, { n: 3, kinds: ['caja', 'barril'], seed: 5 }); clutter(w, -50.5, 6, { n: 2, kinds: ['caja', 'cantaro'], seed: 8 });
    for (const [x, z] of [[-2.5, -44], [3, -49.5], [-1, -52], [-43, -44], [1.2, 4], [-47, -2]]) w.pickup('orange', x, z);
    w.pickup('tile', -51.5, -51.6, null, { codex: 'tile_no8do', n: 0 }); w.pickup('duende', 6.5, -53.5); w.pickup('duende', -51, 6.2); w.pickup('duende', 49, -41);
    if (variant === 'day') { w.folk(14, -9, -55, 9, -37, { above: true }); w.folk(5, -52, -7, -38, 7, { above: true }); w.folk(6, 36, -53, 50, -39, { above: true }); w.folk(4, -7, -7, 7, 7, { above: true }); }
    else if (!morning) w.folk(2, -8, -54, 8, -38, { above: true, speed: 0.9 });

    // named places
    w.point('start', 2.4, 4.6, null, 200); w.point('title', 0.5, -16, null, 0); w.point('titleCam', 0.9, -9.5, 1.5); w.point('titleLook', 0, -34, 3.6);
    w.point('a1mid', 0, -22); w.point('plazaB', 0, -41); w.point('remedios', -8.2, -43.2, null, 100); w.point('neighbour', 8.6, -50, null, -90);
    w.point('a2mid', -24, -46); w.point('wall', -45, -53.2, null, 180); w.point('madeja', -43.4, -53.9, null, 160); w.point('plazaC', -45, -46);
    w.point('grinders', 2, -46, null, -90); w.point('grindersC', -38.5, -46, null, -90);
    w.point('inside', -45, -58.2, null, 180); w.point('hide', -53.3, -67, null, 90); w.point('hide2', -36.7, -67, null, -90); w.point('pool', -45, -69, null, 180);
    w.point('gate', gp.x, gp.z + 3.2, null, 180); w.point('gateLock', gp.x, gp.z + 1.4, 1.2);
    w.point('home', -52.3, -2, null, -90); w.point('plazaD', -45, 0); w.point('a3mid', -45, -23); w.point('a4mid', -22, 0); w.point('a5mid', 22, -46); w.point('plazaE', 43, -46);
    w.zone('patio', -56, -91, -34, -55.8); w.zone('dark', -56.5, -80, -51, -60);
    w.handles = { moto, pat, ...(morning ? buildMorning(w) : {}) };
  },
};
