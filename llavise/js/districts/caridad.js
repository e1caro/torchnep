// The Hospital de la Santa Caridad of Sevilla de Abajo, on the eve, by candle light: the house that receives.
// It stands on its real ground (assets/map/caridad.json, made by tools/map/caridad.py): the northern half of the block between calle Temprado and calle Tomás de Ybarra.
// x runs into the block from calle Temprado, z along the street towards calle Santander. West to east:
//   the street, the front of the church with its five blue tile panels and the brick front of the hospital with its door        x < 0
//   the church of San Jorge     x 1.2..37.3, z 1.2..12.6   its feet on the street, the choir on arches, nave, dome, three steps, the great altarpiece
//   the sacristy behind the altar x 37.9..47.5, z 3..12.6
//   the double patio            x 7.5..22.4, z 14..45.15   two courts with a fountain each and a gallery between them; the street door is at (0, 37.5)
//   the ward                    x 23..60, z 20..31.4       two aisles on Tuscan columns
//   the hall of the stairs      x 22.9..36, z 13.2..19.4   between ward and church: Mañara's slab lies there, before the side door of the church
//   the rose garden             x 48.1..66, z 3..19.4      and under it, y -4, the pipe of the watering that goes to the Cathedral
// What was moved for the story: the slab (Above it lies at the church's street door) and the roses, which Above have a patio of their own farther in.
import * as THREE from 'three';
import { rng, Q } from '../core.js';
import { vault, houseRow, stall } from './lib.js';
import { Obra, picture, checker, PI, lerp } from './caridad_obra.js';
import { bier, slab, scales, WEIGHTS, chest, lectern, certificate, quill, inkwell, trapdoor, roses, live, flame } from './caridad_cosas.js';

const T = 0.6, CZ = 6.9;                               // the walls between rooms; the axis of the church
export const LIGHT = 0xffb45e, COLD = 0xe4ecff;
// How far each point of the altarpiece stands out (tools/caridad/relieve.py): 111 x 147 bytes, 2.6 m from the painted Calvary to the columns. A phone has the picture flat.
const RW = 111, RH = 147, RELIEF = Q.level === 'low' ? null : await fetch(new URL('../../assets/caridad/retablo.bin', import.meta.url)).then(r => r.ok ? r.arrayBuffer() : null).then(b => b && new Uint8Array(b), () => null);

export default {
  id: 'caridad', name: 'Hospital de la Santa Caridad', music: 'mendigos', room: 0.55,
  build(w) {
    const { K, P, M, U } = w, H = w.handles = { church: [], ward: [] }, deco = { collide: false }, box = (m, sx, sy, sz, x, y, z, r = 0, o) => w.box(m, [sx, sy, sz], [x, y, z], r, o);
    w.mood('below', { fogDensity: 0.011, hemi: 0.4, hemiSky: 0x5a4a58, hemiGround: 0x33200f, fog: 0x141428, keyI: 0.4 }); w.surface = 'step_stone';
    // A wall along x (at z = c) or along z (at x = c), from a to b, with openings [middle, width, height, sill = floor].
    const wall = (axis, c, a, b, y, h, gaps = [], { t = T, mat = 'cal', floor = 'losa', nav = true } = {}) => {
      const put = (p, q, y0, y1) => { if (q - p < 0.02 || y1 - y0 < 0.02) return; const L = q - p, m = (p + q) / 2; w.box(mat, axis === 'x' ? [L, y1 - y0, t] : [t, y1 - y0, L], axis === 'x' ? [m, (y0 + y1) / 2, c] : [c, (y0 + y1) / 2, m], 0, { nav }); };
      let p = a; for (const [m, gw, gh, sill = 0] of [...gaps].sort((q, r) => q[0] - r[0])) { put(p, m - gw / 2, y - 0.5, y + h); put(m - gw / 2, m + gw / 2, y + sill + gh, y + h); if (sill > 0) put(m - gw / 2, m + gw / 2, y - 0.5, y + sill); else w.box(floor, axis === 'x' ? [gw, 0.5, t] : [t, 0.5, gw], axis === 'x' ? [m, y - 0.25, c] : [c, y - 0.25, m]); p = m + gw / 2; } put(p, b, y - 0.5, y + h);
    };
    const fuego = new Obra(w, 0, 0), fuegoSala = new Obra(w, 0, 0);      // the flames: those of the church go out when the painted one does
    const candle = (list, x, y, z, o = {}) => { const q = { color: LIGHT, intensity: 0.8, range: 8, ...o }; if (list === H.church) q.intensity *= 0.62; const l = w.lamp([x, y, z], q); list?.push(l); return l; };      // in the church the gold has to shine, not the lime
    // Gilding that is still good: the old gold of the materials is meant for things out of the ground.
    const GILT = new THREE.MeshStandardMaterial({ name: 'dorao', color: 0xe2ae52, metalness: 0.72, roughness: 0.36, normalMap: M.oro.normalMap ?? null }); GILT.normalScale.setScalar(0.35);

    street(); front(); church(); patio(); ward(); hall(); sacristy(); garden(); pipe(); above(); points(); things();
    return;

    // ================================================================ calle Temprado
    function street() {
      w.ground('adoquin', -16.6, -14, 0.3, 62, 0); w.ground('losa', -1.7, -14, 0, 62, 0.02, { nav: false }); w.ground('losa', -16.6, -14, -15, 62, 0.02, { nav: false });
      houseRow(w, -16.6, -14, -16.6, 62, 90, { depth: 6, seed: 5, lit: 0.25, each: 8 }); houseRow(w, -16.6, -14, 0, -14, 0, { depth: 5, seed: 8, lit: 0.3 }); houseRow(w, 0, 62, -16.6, 62, 180, { depth: 5, seed: 9, lit: 0.3 }); for (const [x, z] of [[-16.8, 62.2], [0.2, 62.2], [-16.8, -14.2], [0.2, -14.2]]) w.box('cal', [0.7, 9, 0.7], [x, 4.5, z]);   // the corners where two rows meet
      houseRow(w, 0, 0, 0, -14, -90, { depth: 6, seed: 12, lit: 0.2 }); houseRow(w, 0, 62, 0, 50.3, -90, { depth: 6, seed: 13, lit: 0.2 });
      w.sign('Calle Temprado', -0.05, 3.1, 47.6, -90);
    }

    // ================================================================ the two fronts, looking west
    function front() {
      const o = new Obra(w, 0, 6.7), Y = 'albero', C = 'cal';
      wall('z', 0, -0.3, 13.4, 0, 12, [[CZ, 2.8, 4.4]], { t: 1.2 }); wall('z', 0, 13.4, 50.3, 0, 9.4, [[37.5, 2.5, 3.7], ...[17.5, 22, 26.5, 31].map(z => [z, 1.3, 2.3, 1.3]), ...[42, 46.5].map(z => [z, 1.3, 2.3, 1.3])], { mat: 'ladrillo', t: 1.2 });
      for (const z of [17.5, 22, 26.5, 31, 42, 46.5]) { w.add(K.window({ w: 1.3, h: 2.3, lit: z < 27, seed: z }), -0.6, z, -90, 1.3); w.add(K.window({ w: 1.2, h: 2.2, balcony: true, reja: false, lit: z === 31 || z === 46.5, seed: z + 1, pots: z !== 22 }), -0.6, z, -90, 5.6); }
      w.add(K.window({ w: 1.6, h: 2.5, balcony: true, reja: false, lit: true, seed: 4 }), -0.6, 37.5, -90, 5.5);
      // local frame: x along the street (towards +z), y up, z out into the street
      o.at(-0.6, 0, 6.7, -PI / 2, o => {
        const W = 6.85, E = (y, h, k = 1) => { o.run(Y, [[W, 0], [-W, 0]], [[0, 0], [0.06 * k, 0.02], [0.08 * k, h * 0.3], [0.16 * k, h * 0.42], [0.18 * k, h * 0.7], [0.3 * k, h * 0.86], [0.32 * k, h], [0, h]], { y }); };
        o.box('piedra', 0, 0, 0.06, W * 2, 0.9, 0.14, 'db'); E(5.7, 0.75); E(11.3, 0.8, 1.2);
        for (const x of [-6.35, -2.95, 2.95, 6.35]) { o.box(Y, x, 0.9, 0.05, 0.62, 4.8, 0.12, 'b'); o.box(C, x, 1.0, 0.1, 0.42, 4.5, 0.06, 'b'); o.box(Y, x, 6.45, 0.05, 0.56, 4.85, 0.1, 'b'); o.box(C, x, 6.6, 0.09, 0.36, 4.5, 0.05, 'b'); }
        // the great door between its two columns
        for (const s of [-1, 1]) { o.box('marmol', s * 1.98, 0, 0.42, 0.62, 1.15, 0.62, 'd'); o.column(s * 1.98, 0.42, 1.15, 3.75, 0.2, { solid: false }); o.solid(s * 1.98, 0, 0.42, 0.7, 5, 0.7);
          // a saint in his niche
          o.surf(C, 10, 1, (u, v) => { const a = PI * (1 - u); return [s * 4.65 + Math.cos(a) * 0.62, 1.7 + v * 2.2, 0.02 - Math.sin(a) * 0.5]; }, { su: 1.6, sv: 2.2, flip: true }).surf(Y, 10, 5, (u, v) => { const a = PI * (1 - u), b = v * PI / 2; return [s * 4.65 + Math.cos(a) * 0.62 * Math.cos(b), 3.9 + Math.sin(b) * 0.62, 0.02 - Math.sin(a) * 0.5 * Math.cos(b)]; }, { su: 1.6, sv: 1, flip: true });
          for (const q of [-1, 1]) o.box(Y, s * 4.65 + q * 0.76, 1.55, 0.07, 0.2, 2.5, 0.14, 'b'); o.box(Y, s * 4.65, 1.4, 0.16, 1.9, 0.2, 0.34, 'b'); o.box(Y, s * 4.65, 4.62, 0.12, 1.9, 0.22, 0.26, 'b'); }
        o.box('marmol', 0, 4.9, 0.36, 4.9, 0.42, 0.75); o.box('marmol', 0, 5.32, 0.36, 5.2, 0.14, 0.95); for (const s of [-1, 1]) o.box(Y, s * 1.55, 0, 0.05, 0.26, 4.4, 0.12, 'b'); o.box(Y, 0, 4.4, 0.05, 3.36, 0.3, 0.12, 'b');
        // the upper body: a window with its iron balcony between Santiago and San Jorge
        o.box('negro', 0, 6.95, 0.01, 1.5, 3, 0.02, 'b'); for (const x of [-0.37, 0.37]) o.box('madera', x, 6.95, 0.04, 0.68, 2.9, 0.05, 'b'); for (const s of [-1, 1]) { o.box(Y, s * 0.92, 6.8, 0.06, 0.32, 3.3, 0.14, 'b'); panel(o, s < 0 ? 'santiago' : 'sanjorge', s * 4.65, 6.95, 2.3, 3.4); }
        o.box(Y, 0, 10.1, 0.08, 2.5, 0.35, 0.22, 'b'); o.box('piedra', 0, 6.42, 0.45, 2.7, 0.14, 0.9); for (let i = 0; i <= 18; i++) o.box('hierro', -1.3 + i * 0.1444, 6.56, 0.86, 0.022, 0.95, 0.022, 'd'); o.box('hierro', 0, 7.5, 0.86, 2.68, 0.05, 0.05); for (const s of [-1, 1]) for (let i = 0; i < 5; i++) o.box('hierro', s * 1.3, 6.56, 0.1 + i * 0.17, 0.022, 0.95, 0.022, 'd');
      });
      // the attic: Charity between Faith and Hope, with its scrolls and its pediment
      box(C, 1, 6.2, 8.8, 0, 15.05, 6.7); o.at(-0.5, 0, 6.7, -PI / 2, o => {
        panel(o, 'caridad', 0, 12.45, 2.5, 3.9); panel(o, 'fe', -2.9, 12.5, 1.75, 3.0); panel(o, 'esperanza', 2.9, 12.5, 1.75, 3.0); for (const x of [-4.1, -1.75, 1.75, 4.1]) { o.box(Y, x, 12.1, 0.05, 0.42, 5.1, 0.12, 'b'); o.box(C, x, 12.25, 0.1, 0.26, 4.8, 0.05, 'b'); }
        o.run(Y, [[4.5, 0], [-4.5, 0]], [[0, 0], [0.1, 0.04], [0.12, 0.3], [0.34, 0.55], [0.36, 0.7], [0, 0.7]], { y: 17.3 });
        for (const s of [-1, 1]) { const P2 = i => { const t = i / 16; return [s * (4.4 + 2.3 * t), 12.1 + 4.3 * (1 - t) ** 2.2, 0]; }; for (let i = 0; i < 16; i++) { const a = P2(i), b = P2(i + 1), f = [a, b, [b[0], 12.1, 0], [a[0], 12.1, 0]]; if (s > 0) f.reverse(); o.quad(C, ...f.map(p => [p[0], p[1], -0.1])); o.quad(Y, ...(s > 0 ? [a, b, b, a] : [b, a, a, b]).map((p, k) => [p[0], p[1] + 0.05, k < 2 ? 0.12 : -0.9])); o.quad(Y, ...(s > 0 ? [[a[0], a[1] - 0.16, 0.12], [b[0], b[1] - 0.16, 0.12], [b[0], b[1] + 0.05, 0.12], [a[0], a[1] + 0.05, 0.12]] : [[b[0], b[1] - 0.16, 0.12], [a[0], a[1] - 0.16, 0.12], [a[0], a[1] + 0.05, 0.12], [b[0], b[1] + 0.05, 0.12]])); }
          o.surf(Y, 26, 1, (u, v) => { const a = -PI / 2 + u * PI * 3.4, r = 0.62 * (1 - u * 0.75); return [s * (6.2 + Math.cos(a) * r), 12.75 + Math.sin(a) * r, 0.16 - v * 0.9]; }, { su: 4, sv: 0.9, flip: s > 0 }); o.lathe('azulejoB', s * 6.4, 12.1, -0.5, [[0.3, 0], [0.34, 0.12], [0.2, 0.3], [0.14, 0.9], [0.24, 1.05], [0.3, 1.3], [0.2, 1.6], [0.0, 1.95]], 12); }
        for (const s of [-1, 1]) for (let i = 0; i < 10; i++) { const q = t => { const a = t * PI / 2; return [s * 4.3 * Math.cos(a), 18.0 + 1.55 * Math.sin(a)]; }, a = q(i / 12), b = q((i + 1) / 12), A = [a, b]; if (s < 0) A.reverse(); o.quad(Y, [A[0][0], A[0][1] - 0.3, 0.3], [A[0][0], A[0][1], 0.36], [A[1][0], A[1][1], 0.36], [A[1][0], A[1][1] - 0.3, 0.3]).quad(Y, [A[0][0], A[0][1], 0.36], [A[0][0], A[0][1], -0.5], [A[1][0], A[1][1], -0.5], [A[1][0], A[1][1], 0.36]).quad(C, [A[0][0], 18, 0.05], [A[0][0], A[0][1] - 0.2, 0.05], [A[1][0], A[1][1] - 0.2, 0.05], [A[1][0], 18, 0.05]); }
        o.box('hierro', 0, 19.5, 0, 0.07, 1.7, 0.07).box('hierro', 0, 20.6, 0, 0.8, 0.07, 0.07);
      });
      // the brick front: a stone foot, string courses, the door's frame, a cornice, the attic with two pinnacles
      o.at(-0.6, 0, 31.85, -PI / 2, o => { const L = 18.45; o.box('piedra', -4.3 - 3.2, 0, 0.05, 21.9, 0.8, 0.12, 'b').box('piedra', 13, 0, 0.05, 10.9, 0.8, 0.12, 'b'); for (const [y, k] of [[4.9, 0.6], [8.9, 1]]) o.run('almagra', [[L, 0], [-L, 0]], [[0, 0], [0.08 * k, 0.04], [0.1 * k, 0.2], [0.26 * k, 0.36], [0.28 * k, 0.5], [0, 0.5]], { y });
        const D = 5.65; for (const s of [-1, 1]) { o.box('piedra', D + s * 1.62, 0, 0.08, 0.6, 4.1, 0.2, 'b'); o.box('almagra', D + s * 1.62, 4.1, 0.1, 0.72, 0.2, 0.26, 'b'); } o.box('piedra', D, 3.7, 0.08, 2.64, 0.4, 0.2, 'b'); o.box('almagra', D, 4.3, 0.14, 4.3, 0.24, 0.34, 'b'); });
      o.put();
      w.door('calle', K.door({ w: 2.44, h: 3.66, kind: 'studded', t: 0.9, frame: 'piedra' }), 0, 37.5, -90, { script: true });
      w.door('iglesia', K.door({ w: 2.74, h: 4.36, kind: 'studded', t: 0.9, frame: 'piedra' }), 0, CZ, -90, { script: true, inward: true });
      for (const [z, y] of [[34.6, 3.1], [40.4, 3.1], [3.2, 3.4], [10.2, 3.4]]) w.add(P.farol({ kind: 'wall' }), -0.62, z, -90, y);
      const pl = P.placa({ text: 'Hospital de la Santa Caridad', w: 1.5, h: 0.5 }); w.add(pl, -0.66, 35, -90, 2.2);
    }
    function panel(o, name, x, y, W, h) { const m = picture('azulejo_' + name, { roughness: 0.25 }), a = W / 2, b = 0.12; o.quad(m, [x - a + b, y + b, 0.05], [x + a - b, y + b, 0.05], [x + a - b, y + h - b, 0.05], [x - a + b, y + h - b, 0.05], [[0, 0], [1, 0], [1, 1], [0, 1]]); for (const s of [-1, 1]) o.box('albero', x + s * (a - b / 2), y, 0.05, b, h, 0.12, 'b'); o.box('albero', x, y, 0.05, W - 2 * b, b, 0.12, 'b').box('albero', x, y + h - b, 0.05, W - 2 * b, b, 0.12, 'b').box('albero', x, y + h, 0.1, W + 0.24, 0.14, 0.24, 'b'); }

    // ================================================================ the church of San Jorge
    function church() {
      const X0 = 1.2, X1 = 37.3, A = 1.2, B = 12.6, C = 'cal', G = GILT, S = 7, R = (B - A) / 2, dm = checker();   // S: where the vault springs
      w.ground(dm, X0 - 0.7, A, 30.6, B, 0, { }); w.ground(dm, 30.6, A, X1, B, 0.48); for (let i = 0; i < 3; i++) w.box('marmol', [0.34, 0.16 * (i + 1), B - A], [30.6 - 0.34 * (2.5 - i), 0.08 * (i + 1), CZ]);
      wall('x', A - T / 2, X0 - 0.6, X1 + T, 0, 13.4, []); wall('x', B + T / 2, X0 - 0.6, X1 + T, 0, 13.4, [[27.2, 1.7, 3.1]]); wall('z', X1 + T / 2, A, B, 0.48, 13, [[11.85, 1.1, 2.3]]); box(C, 0.6, 9.2, B - A, 0.9, 9, CZ, 0, { nav: false });
      const o = new Obra(w, 11, CZ), c = new Obra(w, 26, CZ), q = new Obra(w, 34, CZ);
      // the choir over the feet of the church, on three arches
      box('madera', 6.3, 0.35, B - A, 4.35, 4.75, CZ, 0, { nav: false }); for (let i = 0; i < 8; i++) box('madera', 0.2, 0.22, B - A, 1.7 + i * 0.78, 4.48, CZ, 0, deco); wall('x', CZ, 0, 0, 0, 0);
      o.at(7.5, 0, 0, -PI / 2, o => o.arches(C, A, B, 0, 0.55, 2.95, 5.2, [3.1, CZ, 10.7].map((z, i) => [z, i === 1 ? 1.62 : 1.45]), { trim: G, tw: 0.12, seg: 16 })); for (const z of [4.92, 8.88]) o.column(7.5, z, 0, 2.95, 0.21); for (const z of [1.42, 12.38]) o.box(C, 7.5, 0, z, 0.55, 2.95, 0.44).solid(7.5, 0, z, 0.55, 3, 0.44);
      o.box(G, 7.5, 5.2, CZ, 0.75, 0.16, B - A); for (let i = 0; i < 44; i++) o.lathe('madera', 7.5, 5.36, A + 0.2 + i * 0.256, [[0.05, 0], [0.05, 0.06], [0.028, 0.14], [0.055, 0.34], [0.026, 0.56], [0.05, 0.7], [0.05, 0.76]], 6); o.box('madera', 7.5, 6.12, CZ, 0.16, 0.1, B - A); organ(o);
      // the nave: pilasters, a gilded entablature that breaks forward over them, three bays of barrel vault with lunettes
      const bays = [7.8, 12.5, 17.2, 21.8]; o.barrel('yeso', 1.2, 21.8, A, B, S, { seg: 24, n: 8 }); q.barrel('yeso', 30.6, X1, A, B, S, { seg: 24, n: 3 });
      for (const [b, x] of [...bays.map(x => [x < 21 ? o : c, x]), [c, 30.6], [q, 37.05]]) { b.rib(C, x, 0.85, A, B, S, 0.14, { seg: 24 }); b.rib(G, x - 0.36, 0.1, A, B, S, 0.19, { seg: 24 }).rib(G, x + 0.36, 0.1, A, B, S, 0.19, { seg: 24 });
        for (const s of [-1, 1]) { const z = s < 0 ? A : B; b.box(C, x, 0, z - s * 0.07, 0.85, 6.1, 0.14, 'd').box(G, x, 5.55, z - s * 0.11, 0.98, 0.5, 0.22).box('marmol', x, 0, z - s * 0.12, 1.0, 0.75, 0.24, 'd'); for (let i = 0; i < 3; i++) b.box(G, x - 0.24 + i * 0.24, 1.0, z - s * 0.145, 0.05, 4.4, 0.02, 'du'); }
        for (let i = 1; i < 12; i++) if (i !== 6) { const a = PI * i / 12, r = R - 0.16; b.st.push(b.m.clone()); b.m.multiply(new THREE.Matrix4().makeTranslation(x, S + Math.sin(a) * r, CZ - Math.cos(a) * r)).multiply(new THREE.Matrix4().makeRotationX(a - PI / 2)); rosette(b, 0.17); b.m = b.st.pop(); } }
      const prof = [[0, 0], [0.1, 0.03], [0.12, 0.28], [0.2, 0.32], [0.22, 0.5], [0.42, 0.72], [0.45, 0.9], [0, 0.9]];
      for (const [b, x0, x1] of [[o, 1.2, 21.8], [c, 21.8, 30.6], [q, 30.6, X1]]) { b.run(C, [[x1, A], [x0, A]].reverse().map(p => p), [], {}); b.run(C, [[x0, B], [x1, B]].map(p => [p[0], p[1]]).reverse(), [], {}); for (const [z, d] of [[A, 1], [B, -1]]) { const p = d > 0 ? [[x1, z], [x0, z]] : [[x0, z], [x1, z]]; b.run(C, p, prof.map(t => [t[0], t[1]]), { y: 6.1 }); b.run(G, p, [[0.125, 0.1], [0.14, 0.1], [0.14, 0.2], [0.125, 0.2]], { y: 6.1 }); b.run(G, p, [[0.43, 0.74], [0.47, 0.76], [0.47, 0.88], [0.43, 0.9]], { y: 6.1 }); } }
      // lunettes with a window to the roots of Below, over the cornice of each bay
      for (let i = 0; i < 3; i++) for (const s of [-1, 1]) { const x = (bays[i] + bays[i + 1]) / 2, z = s < 0 ? A : B; o.box(C, x, 7.35, z - s * 0.35, 1.9, 0.12, 0.7).quad('vidrio', ...(s < 0 ? [[x - 0.75, 7.5, z + 0.02], [x + 0.75, 7.5, z + 0.02], [x + 0.75, 9.1, z + 0.02], [x - 0.75, 9.1, z + 0.02]] : [[x + 0.75, 7.5, z - 0.02], [x - 0.75, 7.5, z - 0.02], [x - 0.75, 9.1, z - 0.02], [x + 0.75, 9.1, z - 0.02]])); }
      // the crossing: four arches, pendentives and the dome with its eight gilded ribs
      const DX = 26.2, r0 = 4.4, y0 = 12.75; for (const s of [-1, 1]) c.surf(C, 24, 1, (u, v) => { const a = PI * u, zz = s < 0 ? A : B; return [DX - Math.cos(a) * r0 * s * -1, 8.35 + Math.sin(a) * r0, zz - s * v * -0]; }, { su: 1, sv: 1 });
      const low = th => { const cx = Math.cos(th), sz = Math.sin(th), k = Math.min(r0 / Math.max(1e-6, Math.abs(cx)), R / Math.max(1e-6, Math.abs(sz))), x = cx * k, z = sz * k; return Math.abs(cx) * R > Math.abs(sz) * r0 ? [x, S + Math.sqrt(Math.max(0, R * R - z * z)), z] : [x, 8.35 + Math.sqrt(Math.max(0, r0 * r0 - x * x)), z]; };
      c.surf('yeso', 96, 5, (u, v) => { const th = u * 2 * PI, a = low(th), b = [Math.cos(th) * r0, y0 + 0.35, Math.sin(th) * r0], t = v, k = Math.sin(t * PI / 2); return [DX + lerp(a[0], b[0], k), lerp(a[1], b[1], 1 - Math.cos(t * PI / 2)), CZ + lerp(a[2], b[2], k)]; }, { su: 28, sv: 4, flip: false });
      const ring = Array.from({ length: 48 }, (_, i) => { const a = i / 48 * 2 * PI; return [DX + Math.cos(a) * r0, CZ + Math.sin(a) * r0]; }); c.run(G, ring, [[0, 0], [0.12, 0.04], [0.16, 0.25], [0.34, 0.42], [0.36, 0.55], [0, 0.55]], { closed: true, y: y0 + 0.3 });
      const yd = y0 + 0.85, dome = picture('cupula', { side: THREE.DoubleSide, roughness: 0.8, emissive: 'cupula', emissiveIntensity: 0.22 }); dome.map.wrapS = dome.emissiveMap.wrapS = THREE.RepeatWrapping; c.surf(dome, 64, 12, (u, v) => { const a = u * 2 * PI, b = v * PI * 0.45; return [DX + Math.cos(a) * r0 * Math.cos(b), yd + Math.sin(b) * r0, CZ + Math.sin(a) * r0 * Math.cos(b)]; }, { uv: (u, v) => [u * 8, v] });
      for (let k = 0; k < 8; k++) { const a = k / 8 * 2 * PI; c.surf(G, 2, 12, (u, v) => { const b = v * PI * 0.45, r = r0 - 0.08 - (u === 0.5 ? 0.05 : 0), e = (u - 0.5) * 0.09 * (1.2 - v * 0.7); return [DX + Math.cos(a + e) * r * Math.cos(b), yd + Math.sin(b) * r, CZ + Math.sin(a + e) * r * Math.cos(b)]; }, { su: 0.4, sv: 6 }); }
      c.lathe(C, DX, yd + r0 * 0.98, CZ, [[0.72, 0], [0.72, 1.5], [0.0, 1.9]].reverse().map(p => [p[0], p[1]]), 16);
      o.put(); c.put(); q.put();
      furnish();
    }
    function rosette(o, r) { for (let i = 0; i < 8; i++) { const a = i / 8 * 2 * PI, b = a + PI / 8, d = a - PI / 8; o.quad(GILT, [0, 0.05, 0], [Math.cos(d) * r * 0.6, 0.035, Math.sin(d) * r * 0.6], [Math.cos(a) * r, 0.01, Math.sin(a) * r], [Math.cos(b) * r * 0.6, 0.035, Math.sin(b) * r * 0.6]); } }
    function organ(o) { }

    // Everything that stands in the church.
    function furnish() {
      const L = H.church;
      // the two paintings, face to face under the choir
      const o = new Obra(w, 4.4, CZ); H.ictu = picture('ictu', { emissive: 'ictu_vela', roughness: 0.68 }); arched(o, H.ictu, 4.35, 1.55, 1.22, 1); arched(o, picture('finis', { emissive: 'finis', emissiveIntensity: 0.3, roughness: 0.74 }), 4.35, 1.55, 12.58, -1); o.put();
      // the pews, two files with the way between them
      for (let i = 0; i < 8; i++) for (const s of [-1, 1]) { const x = 9.6 + i * 1.45; if (s > 0 && i === 7) continue; pew(x, CZ + s * 2.75, 3.7); }
      // four empty frames where Murillo's canvases were
      const f = new Obra(w, 14.8, CZ); for (const [i, x] of [10.15, 14.85, 19.5].entries()) for (const s of [-1, 1]) { if (i === 2 && s > 0) continue; if (i === 1 && s < 0) continue; frame(f, x, 2.1, s < 0 ? A0 : B0, s, 2.3, 3.0); } f.put();
      // the altarpiece
      const r = new Obra(w, 36, CZ); const gilt = picture('retablo', { emissive: 'retablo_luz', roughness: 0.4, metalness: 0.35 });
      if (RELIEF) r.surf(gilt, RW - 1, RH - 1, (u, v) => { const a = u * (RW - 1), b = (1 - v) * (RH - 1), i = Math.min(RW - 2, a | 0), j = Math.min(RH - 2, b | 0), p = a - i, q = b - j, k = j * RW + i, z = lerp(lerp(RELIEF[k], RELIEF[k + 1], p), lerp(RELIEF[k + RW], RELIEF[k + RW + 1], p), q) / 255 * 2.6 - 1.3; return [37.0 - (z > 0 ? z * 0.9 : z * 0.2), 0.48 + v * 11.12, CZ - 4.2 + u * 8.4]; }, { uv: (u, v) => [u, v], flip: false });
      else r.quad(gilt, [36.9, 0.48, CZ - 4.2], [36.9, 0.48, CZ + 4.2], [36.9, 11.6, CZ + 4.2], [36.9, 11.6, CZ - 4.2], [[0, 0], [1, 0], [1, 1], [0, 1]]);
      r.box('almagra', 35.6, 0.48, CZ, 1.1, 1.0, 3.6, 'd').box('tela', 35.6, 1.48, CZ, 1.2, 0.04, 3.8).solid(35.6, 0.48, CZ, 1.1, 1.05, 3.6).solid(36.6, 0.48, CZ, 1.2, 8, 8.4); r.put();
      { const a = new Obra(w, 35.45, CZ); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const x = 35.45, z = CZ + s * (0.55 + i * 0.5), h = 0.02 + i * 0.07; a.lathe(GILT, x, 1.52, z, [[0, 0], [0.07, 0], [0.07, 0.015], [0.025, 0.05], [0.016, 0.1 + h * 0.5], [0.03, 0.13 + h * 0.5], [0.014, 0.16 + h * 0.5], [0.014, 0.22 + h], [0.042, 0.25 + h], [0.042, 0.26 + h], [0, 0.262 + h]], 10).lathe('yeso', x, 1.78 + h, z, [[0.015, 0], [0.0135, 0.2], [0, 0.206]], 8); flame(fuego, x, 1.98 + h, z, 1.05); candle(L, x, 2.05 + h, z, i === 1 ? { intensity: 1.1, range: 11 } : { intensity: 0.35, range: 5 }); } a.put(); }
      // big standing candlesticks: by the steps, along the way, under the choir
      for (const [x, z] of [[30, 3.2], [30, 10.6], [22.4, 3.0], [22.4, 10.8], [8.4, 2.0], [8.4, 11.8], [5.9, 2.0], [2.6, 2.0], [5.9, 11.8], [2.6, 11.8]]) hachero(x, z, x > 29 ? 0.48 : 0, L, x < 7 ? 0.7 : 0.9);
      for (const x of [12.5, 17.2]) for (const s of [-1, 1]) { const z = s < 0 ? A0 + 0.14 : B0 - 0.14, o = new Obra(w, x, z), d = -s; o.at(x, 2.15, z, s < 0 ? 0 : PI, o => { o.lathe(GILT, 0, 0, 0.0, [[0, -0.16], [0.07, -0.12], [0.09, 0], [0.07, 0.12], [0, 0.16]], 10); for (const q of [-1, 0, 1]) { const h = q ? 0.08 : 0.16; o.tube(GILT, [[0, -0.02, 0.04], [q * 0.1, -0.07, 0.14], [q * 0.19, -0.02, 0.21], [q * 0.2, h - 0.03, 0.22]], 0.012, 6).lathe(GILT, q * 0.2, h - 0.04, 0.22, [[0, 0], [0.036, 0.016], [0.04, 0.026], [0, 0.03]], 10).lathe('yeso', q * 0.2, h - 0.01, 0.22, [[0.014, 0], [0.013, 0.15], [0, 0.155]], 8); } }); o.put(); for (const q of [-1, 0, 1]) flame(fuego, x + q * 0.2, 2.292 + (q ? 0.08 : 0.16), z + d * 0.22, 1.05); candle(L, x, 2.6, z + d * 0.62, { glow: [x, 2.47, z + d * 0.23], intensity: 0.66, range: 8.5 }); }
      pulpit(); confessional(); sideAltars();
    }
    // The pulpit against the pilaster of the crossing, with its red cloth and its stair; the canopy over it.
    function pulpit() { const x = 21.75, z = 2.35, o = new Obra(w, x, z), oct = r => Array.from({ length: 8 }, (_, i) => { const a = -(i + 0.5) / 8 * 2 * PI; return [x + Math.cos(a) * r, z + Math.sin(a) * r]; }), y = 1.75;
      o.lathe('marmol', x, 0, z, [[0.34, 0], [0.34, 0.12], [0.2, 0.2], [0.13, 0.34], [0.12, 1.2], [0.2, 1.36], [0.5, 1.62], [0.66, 1.75]], 16).lathe('madera', x, y, z, [[0.66, 0], [0, 0.001]], 8, { a0: PI / 8, a1: 2 * PI + PI / 8 });
      o.run('madera', oct(0.66), [[0.05, 0], [0.05, 0.1], [0, 0.12], [0, 0.92], [0.07, 0.96], [0.07, 1.04], [-0.05, 1.04], [-0.05, 0]], { closed: true, y }); o.run(GILT, oct(0.665), [[0.012, 0.16], [0.012, 0.2]], { closed: true, y }).run(GILT, oct(0.665), [[0.012, 0.82], [0.012, 0.86]], { closed: true, y });
      const red = 0xa01822, cl = new Obra(w, x, z); cl.surf('almagra', 14, 10, (u, v) => { const a = PI * 0.5 - (u - 0.5) * 1.5, r = 0.75 + 0.018 * Math.sin(u * 40) * (1 - v); return [x + Math.cos(a) * r, y + 1.05 - (1 - v) * 0.72, z + Math.sin(a) * r]; }, { su: 1.1, sv: 0.7, flip: true }).surf(GILT, 14, 1, (u, v) => { const a = PI * 0.5 - (u - 0.5) * 1.5, r = 0.755 + 0.018 * Math.sin(u * 40); return [x + Math.cos(a) * r, y + 0.33 + v * 0.07, z + Math.sin(a) * r]; }, { su: 1.1, sv: 0.07, flip: true }); cl.put();
      o.run('madera', oct(0.85), [[0, 0], [0.06, 0.04], [0.06, 0.16], [0, 0.2], [-0.5, 0.42]], { closed: true, y: 4.05 }).lathe('madera', x, 4.06, z, [[0.0, 0], [0.86, 0.001]], 8, { a0: PI / 8, a1: 2 * PI + PI / 8 }).lathe(GILT, x, 4.45, z, [[0.36, 0], [0.2, 0.2], [0.08, 0.36], [0.12, 0.44], [0, 0.56]], 12).box('madera', x, y + 1.0, z - 0.95, 1.0, 1.35, 0.08);
      for (let i = 0; i < 8; i++) o.box('madera', x + 1.05 + (7 - i) * 0.24, 0.215 * i + 0.17, z - 0.5, 0.26, 0.05, 0.75).box('madera', x + 1.17 + (7 - i) * 0.24, 0.215 * i, z - 0.5, 0.03, 0.2, 0.72); o.tube('madera', [[x + 2.85, 0.95, z - 0.1], [x + 0.85, 2.75, z - 0.1]], 0.03, 6); for (let i = 0; i < 7; i++) o.box('madera', x + 1.1 + i * 0.27, 1.62 - i * 0.215, z - 0.1, 0.03, 0.9, 0.03); o.solid(x, 0, z, 0.9, 3, 0.9).solid(x + 1.9, 0, z - 0.5, 2.0, 1.9, 0.8); o.put(); }
    // The confessional nobody has looked into.
    function confessional() { const x = 19.45, z = 11.95, o = new Obra(w, x, z); o.box('madera', x, 0, z, 1.9, 0.16, 1.05).box('madera', x, 0.16, z + 0.45, 1.8, 2.2, 0.08); for (const s of [-1, 1]) o.box('madera', x + s * 0.87, 0.16, z, 0.08, 2.2, 0.95).box('madera', x + s * 0.36, 0.16, z + 0.05, 0.07, 2.2, 0.85); o.box('madera', x, 2.36, z, 2.05, 0.14, 1.15).box('madera', x, 2.5, z, 1.7, 0.1, 0.95).box('madera', x, 0.16, z - 0.36, 0.66, 0.85, 0.05); o.surf('madera', 14, 1, (u, v) => { const a = PI * u; return [x - Math.cos(a) * 0.8, 2.6 + Math.sin(a) * 0.36, z - 0.42 + v * 0.8]; }, { su: 2, sv: 0.8, flip: true }).surf('madera', 14, 1, (u, v) => { const a = PI * u; return [x - Math.cos(a) * 0.8 , 2.6 + Math.sin(a) * 0.36 * v, z - 0.42]; }, { su: 2, sv: 0.4, flip: true });
      o.surf('almagra', 10, 1, (u, v) => [x + (0.5 - u) * 0.62, 1.05 + v * 1.25, z - 0.3 + 0.03 * Math.sin(u * 26)], { su: 0.7, sv: 1.2 }); for (const s of [-1, 1]) { for (let i = 0; i < 4; i++) for (let j = 0; j < 6; j++) o.box(GILT, x + s * 0.62 - 0.15 + i * 0.1, 1.15 + j * 0.11, z - 0.42, 0.012, 0.1, 0.012).box(GILT, x + s * 0.62 - 0.1 + i * 0.075, 1.2 + j * 0.11, z - 0.42, 0.09, 0.012, 0.012); o.box('madera', x + s * 0.62, 0.16, z - 0.42, 0.44, 0.95, 0.05).box('madera', x + s * 0.62, 1.85, z - 0.42, 0.44, 0.5, 0.05); } o.solid(x, 0, z, 1.9, 2.6, 1.1); o.put(); w.sign('Vuelvo en un credo', x, 1.62, z - 0.43, 180, { w: 0.42, h: 0.16 }); }
    // Two small gilded altars facing each other across the crossing's near side: a niche between twisted columns.
    function sideAltars() { for (const [x, s] of [[27.6, -1], [23.9, 1]]) { const z = s < 0 ? A0 : B0, o = new Obra(w, x, z); o.at(x, 0, z, s < 0 ? 0 : PI, o => { o.box('almagra', 0, 0, 0.42, 1.9, 0.95, 0.75, 'd').box('marmol', 0, 0.95, 0.44, 2.05, 0.07, 0.85).box(GILT, 0, 1.02, 0.12, 2.0, 0.24, 0.24).box(GILT, 0, 1.26, 0.05, 2.2, 2.9, 0.1);
        for (const q of [-1, 1]) { const c = q * 0.82; o.surf(GILT, 10, 30, (u, v) => { const a = u * 2 * PI, t = v * 2 * PI * 3.2 * q, k = 0.028, r = 0.078 + 0.012 * Math.sin(v * 40); return [c + Math.cos(t) * k + Math.cos(a) * r, 1.5 + v * 1.85, 0.24 + Math.sin(t) * k - Math.sin(a) * r]; }, { su: 0.5, sv: 1.9 }); o.box(GILT, c, 1.26, 0.24, 0.26, 0.24, 0.26).box(GILT, c, 3.35, 0.24, 0.27, 0.16, 0.27); }
        o.box(GILT, 0, 3.51, 0.2, 2.15, 0.16, 0.36).box(GILT, 0, 3.67, 0.2, 2.3, 0.08, 0.44); o.surf(GILT, 14, 1, (u, v) => { const a = PI * u; return [-Math.cos(a) * 0.85, 3.75 + Math.sin(a) * 0.62 * v, 0.22]; }, { su: 1.7, sv: 0.6 }); o.surf(GILT, 14, 1, (u, v) => { const a = PI * u, r = 0.85 + 0.05; return [-Math.cos(a) * r, 3.75 + Math.sin(a) * 0.68, 0.1 + v * 0.26]; }, { su: 2.2, sv: 0.26 }); for (let i = 0; i < 9; i++) { const a = PI * (i + 0.5) / 9; o.box(GILT, -Math.cos(a) * 0.52, 3.72 + Math.sin(a) * 0.36, 0.25, 0.05, 0.05, 0.05); }
        o.surf('negro', 12, 6, (u, v) => { const a = PI * u, y = 1.45 + v * 1.9, k = v > 0.8 ? Math.sqrt(Math.max(0, 1 - ((v - 0.8) / 0.2) ** 2)) : 1; return [-Math.cos(a) * 0.5 * k, y, 0.105 + 0.004 * v]; }, { su: 1, sv: 1.9 }); o.quad(picture(s < 0 ? 'nicho1' : 'nicho2', { emissive: s < 0 ? 'nicho1' : 'nicho2', emissiveIntensity: 0.7, roughness: 0.5 }), [-0.5, 1.36, 0.112], [0.5, 1.36, 0.112], [0.5, 3.26, 0.112], [-0.5, 3.26, 0.112], [[0, 0], [1, 0], [1, 1], [0, 1]]); H['nicho' + (s < 0 ? 1 : 2)] = [x, 1.45, z - s * 0.3]; for (const q of [-1, 1]) for (const e of [0.55]) o.lathe(GILT, q * e, 1.02, 0.6, [[0.06, 0], [0.02, 0.05], [0.015, 0.22], [0.035, 0.26], [0, 0.27]], 8).lathe('yeso', q * e, 1.29, 0.6, [[0.013, 0], [0.012, 0.2], [0, 0.21]], 8); }); o.solid(x, 0, z - s * 0.45, 2.0, 2, 0.9); o.put(); for (const q of [-1, 1]) flame(fuego, x + q * 0.55, 1.497, z - s * 0.6, 1); candle(H.church, x, 1.72, z - s * 0.6, { glow: [x + 0.55, 1.53, z - s * 0.6], intensity: 0.55, range: 6 }); } }
    function hachero(x, z, y, list, k = 0.9) { const y0 = x > 30.6 ? y : 0, near = z < 3 ? 0.22 : z > 10.5 && z < 13 ? -0.22 : z > 13 ? 0.22 : 0, o = new Obra(w, x, z); o.lathe('bronce', x, y0, z, [[0.0, 0], [0.24, 0], [0.24, 0.04], [0.15, 0.1], [0.06, 0.16], [0.045, 0.3], [0.09, 0.38], [0.04, 0.46], [0.03, 0.8], [0.06, 0.86], [0.03, 0.94], [0.028, 1.22], [0.1, 1.3], [0.11, 1.33], [0.03, 1.34]], 12); o.lathe('yeso', x, y0 + 1.34, z, [[0.035, 0], [0.033, 0.5], [0, 0.51]], 10); o.solid(x, y0, z, 0.35, 1.6, 0.35); o.put(); flame(list ? fuego : fuegoSala, x, y0 + 1.846, z, 1.6); return candle(list, x, y0 + 1.96, z + near, { glow: [x, y0 + 1.9, z], intensity: k * 0.72, range: 8.5 }); }      // the light stands a little off the wall, or it burns a hole in it
    function arched(o, m, x, y, z, s) { const W = 1.12, h = 2.24, sp = y + h - W * 0.86, n = 14, X = u => x + (u - 0.5) * 2 * W * s, U = [], top = u => { const t = (u - 0.5) * 2; return sp + Math.sqrt(Math.max(0, 1 - t * t)) * W * 0.86; }, zz = z + s * 0.05;
      for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n, V2 = t => (top(t) - y) / h; o.quad(m, [X(a), y, zz], [X(b), y, zz], [X(b), top(b), zz], [X(a), top(a), zz], [[a, 0], [b, 0], [b, V2(b)], [a, V2(a)]]); }
      const path = [[-1, y], ...Array.from({ length: 17 }, (_, i) => { const t = -Math.cos(PI * i / 16); return [t, sp + Math.sin(PI * i / 16) * W * 0.86]; }), [1, y]].map(p => [x + p[0] * W * s, p[1]]); path.unshift([x - W * s, y]);
      const prof = [[0, 0.03], [0.02, 0.1], [0.08, 0.13], [0.15, 0.09], [0.19, 0.12], [0.24, 0]], P3 = [...path.slice(1)], N = P3.length; for (let i = 0; i < N; i++) { const a = P3[i], b = P3[(i + 1) % N], nn = k => { const p = P3[(k - 1 + N) % N], q = P3[(k + 1) % N], c = P3[k], n1 = [c[1] - p[1], -(c[0] - p[0])], n2 = [q[1] - c[1], -(q[0] - c[0])], l1 = Math.hypot(...n1) || 1, l2 = Math.hypot(...n2) || 1, e = [n1[0] / l1 + n2[0] / l2, n1[1] / l1 + n2[1] / l2], d = 1 + (n1[0] * n2[0] + n1[1] * n2[1]) / l1 / l2; return [-e[0] / Math.max(0.5, d) * s, -e[1] / Math.max(0.5, d) * s]; }, na = nn(i), nb = nn((i + 1) % N); if (Math.hypot(b[0] - a[0], b[1] - a[1]) < 1e-4) continue;
        for (let k = 1; k < prof.length; k++) { const [r0, d0] = prof[k - 1], [r1, d1] = prof[k], Q = (c, n, r, d) => [c[0] + n[0] * r, c[1] + n[1] * r, z + s * d]; o.quad(k === 2 || k === 4 ? GILT : 'madera', Q(a, na, r0, d0), Q(b, nb, r0, d0), Q(b, nb, r1, d1), Q(a, na, r1, d1)); } } }
    function frame(o, x, y, z, s, W, h) { const b = 0.26, a = W / 2; o.box(GILT, x, y, z - s * 0.07, W, b, 0.14).box(GILT, x, y + h - b, z - s * 0.07, W, b, 0.14); for (const q of [-1, 1]) o.box(GILT, x + q * (a - b / 2), y + b, z - s * 0.07, b, h - 2 * b, 0.14); }
    function pew(x, z, L) { const o = new Obra(w, x, z); o.box('madera', x, 0.42, z, 0.4, 0.05, L).box('madera', x - 0.22, 0.42, z, 0.05, 0.56, L).box('madera', x - 0.24, 0.96, z, 0.12, 0.05, L + 0.06).box('madera', x - 0.32, 0.2, z, 0.2, 0.05, L - 0.2); for (const s of [-1, 1]) o.box('madera', x - 0.02, 0, z + s * (L / 2 - 0.03), 0.5, 0.62, 0.07).box('madera', x - 0.22, 0.6, z + s * (L / 2 - 0.03), 0.12, 0.42, 0.07); o.solid(x, 0, z, 0.42, 0.47, L).solid(x - 0.25, 0, z, 0.14, 1.0, L); o.put(); }

    // ================================================================ the double patio
    function patio() {
      const X0 = 7.5, X1 = 22.4, h = 3.05, bl = 0.42, S = h + bl, top = 5.1, rA = 1.18, col = 0.19, cols = { ix: [10.8, 13.7, 16.6, 19.5, 22.4], n: [16.65, 19.55, 22.45, 25.35, 28.25], s: [30.9, 33.8, 36.7, 39.6, 42.5] };
      w.ground('losa', X0, 14, X1, 45.15, 0); const o = new Obra(w, 15, 22), q = new Obra(w, 15, 37);
      wall('z', X0 - T / 2, 13.4, 45.75, 0, 9, [[37.5, 2.6, 3.6]]); wall('x', 45.45, X0 - T, X1 + T, 0, 9, []); wall('x', 13.7, X0 - T, X1 + T, 0, 9, []); wall('z', X1 + T / 2, 14, 45.75, 0, 9.4, [[29.6, 1.7, 2.9]]);
      // the galleries: columns with their double block, arches with ochre mouldings
      const spans = a => a.slice(1).map((v, i) => [(a[i] + v) / 2, rA]);
      const along = (b, z, face) => b.arches('cal', 10.8 - 0.24, X1, z, 0.48, S, top, spans(cols.ix), { faces: 'fb' });
      along(o, 16.65); along(o, 28.25); along(q, 30.9); along(q, 42.5);
      for (const [b, L] of [[o, cols.n], [q, cols.s]]) b.at(10.8, 0, 0, -PI / 2, b => b.arches('cal', L[0] - 0.24, L[4] + 0.24, 0, 0.48, S, top, spans(L)));
      for (const [b, L] of [[o, [16.65, 28.25]], [q, [30.9, 42.5]]]) for (const z of L) for (const x of cols.ix.slice(0, 4)) b.column(x, z, 0, h, col, { block: bl, seg: 16 }); for (const [b, L] of [[o, cols.n], [q, cols.s]]) for (const z of L.slice(1, 4)) b.column(10.8, z, 0, h, col, { block: bl, seg: 16 });
      for (const [b, z] of [[o, 16.65], [o, 28.25], [q, 30.9], [q, 42.5]]) b.box('cal', 22.28, 0, z, 0.24, S, 0.5);
      // ceilings of beams over the galleries, and the upper floor
      const beams = (b, x0, z0, x1, z1, lx) => { w.box('maderaClara', [x1 - x0, 0.2, z1 - z0], [(x0 + x1) / 2, top + 0.1, (z0 + z1) / 2], 0, { nav: false }); const L = lx ? x1 - x0 : z1 - z0, n = Math.round(L / 0.62); for (let i = 0; i <= n; i++) { const e = i / n * L; lx ? b.box('madera', x0 + e, top - 0.17, (z0 + z1) / 2, 0.13, 0.17, z1 - z0, 'u') : b.box('madera', (x0 + x1) / 2, top - 0.17, z0 + e, x1 - x0, 0.17, 0.13, 'u'); } };
      beams(o, X0, 14, 10.8, 30, false); beams(q, X0, 30, 10.8, 45.15, false); beams(o, 10.8, 14, X1, 16.65, true); beams(o, 10.8, 28.25, X1, 30.9, true); beams(q, 10.8, 42.5, X1, 45.15, true);
      const up = (b, axis, c, a0, a1, side) => { const t = 0.48, m = (a0 + a1) / 2, L = a1 - a0; w.box('cal', axis === 'x' ? [L, 3.9, t] : [t, 3.9, L], axis === 'x' ? [m, top + 1.95, c] : [c, top + 1.95, m], 0, { nav: false }); };
      for (const z of [16.65, 28.25, 30.9, 42.5]) up(o, 'x', z, 10.8, X1); up(o, 'z', 10.8, 16.4, 28.5); up(q, 'z', 10.8, 30.65, 42.75);
      const bands = (b, x0, z0, x1, z1) => { const p = [[x0, z1], [x1, z1], [x1, z0], [x0, z0]]; b.run('albero', p, [[0, 0], [0.05, 0.02], [0.07, 0.12], [0.16, 0.2], [0.17, 0.3], [0, 0.3]], { closed: true, y: top - 0.05 }); b.run('albero', p, [[0, 0], [0.06, 0.03], [0.08, 0.2], [0.24, 0.36], [0.26, 0.5], [0, 0.5]], { closed: true, y: 8.5 }); b.run('teja', p, [[0, 0.5], [0.55, 0.42], [0.55, 0.5], [0, 0.72]], { closed: true, y: 8.5 }); };
      bands(o, 11.04, 16.89, 22.4, 28.01); bands(q, 11.04, 31.14, 22.4, 42.26);
      // the brown balconies upstairs, one over each arch
      const win = (x, z, r, s) => w.add(K.window({ w: 1.25, h: 2.3, balcony: true, reja: false, shutters: false, lit: s % 3 === 0, seed: s, pots: s % 4 === 1 }), x, z, r, 5.85); let s = 1;
      for (const x of [12.25, 15.15, 18.05, 20.95]) { win(x, 16.89, 0, s++); win(x, 28.01, 180, s++); win(x, 31.14, 0, s++); win(x, 42.26, 180, s++); } for (const z of [18.1, 21, 23.9, 26.8, 32.35, 35.25, 38.15, 41.05]) win(11.04, z, 90, s++);
      // the blind wall of the ward: tall barred windows, and the blue tile pictures brought from an older house
      for (const [z, n] of [[19.0, 'jose'], [22.45, 'moises'], [25.9, 'jonas'], [33.3, 'abraham'], [36.7, 'sanson'], [40.1, 'david']]) o.at(22.4, 0, z, -PI / 2, o => panel(o, n, 0, 1.15, 2.1, 2.9)); for (const z of [20.72, 24.18, 35, 38.4]) w.add(K.window({ w: 0.95, h: 2.4, lit: true, shutters: false, seed: z, pots: false }), 22.4, z, -90, 1.5);
      fountain(o, 16.6, 22.45, 'fe'); fountain(q, 16.6, 36.7, 'caridad'); o.put(); q.put();
      
      // the zaguán, from the street door to the first gallery
      w.ground('losa', 0.6, 34.4, X0, 40.6, 0); wall('x', 34.1, 0, X0 - 0.6, 0, 5.4, []); wall('x', 40.9, 0, X0 - 0.6, 0, 5.4, []); w.box('maderaClara', [7, 0.2, 6.8], [3.6, 5.0, 37.5], 0, { nav: false }); const z = new Obra(w, 3.6, 37.5); for (let i = 0; i < 11; i++) z.box('madera', 0.75 + i * 0.63, 4.68, 37.5, 0.15, 0.22, 6.2, 'u'); for (const e of [34.4, 40.6]) z.box('azulejoA', 3.75, 0, e + (e < 37 ? 0.02 : -0.02), 6.3, 1.45, 0.04, 'db').box('albero', 3.75, 1.45, e + (e < 37 ? 0.03 : -0.03), 6.3, 0.1, 0.06); z.put();
      const hang = (x, z, y, k = 0.8, r = 8) => { const g = P.farol({ kind: 'hanging' }); g.userData.lights = []; w.add(g, x, z, 0, y); return candle(H.ward, x, y - 0.75, z, { intensity: k, range: r }); };
      hang(3.6, 37.5, 4.7, 0.9); for (const [x, z] of [[9.15, 21], [9.15, 36.7], [9.15, 29.6], [15.15, 15.3], [16.6, 29.6], [20.9, 29.6], [15.15, 43.8], [20.95, 43.8], [20.95, 15.3]]) hang(x, z, 4.95, 0.7, 7.5);
      // the well with the sign of the street that is no longer there
      const PX = 13.1, PZ = 19.0;      // in the court, clear of the road of the bier
      const we = new Obra(w, PX, PZ); we.lathe('ladrillo', PX, 0, PZ, [[0.62, 0], [0.62, 0.12], [0.62, 0.12], [0.55, 0.14], [0.55, 0.78], [0.55, 0.78], [0.64, 0.8], [0.64, 0.92], [0.64, 0.92], [0.42, 0.92], [0.42, 0.92], [0.42, 0.1]], 20).lathe('negro', PX, 0.3, PZ, [[0.42, 0], [0, 0.01]], 16).solid(PX, 0, PZ, 1.12, 0.92, 1.12).solid(PX, 0, PZ, 1.12, 0.92, 1.12, PI / 4); we.tube('hierro', [[PX - 0.5, 0.9, PZ], [PX - 0.5, 2.0, PZ], [PX, 2.35, PZ], [PX + 0.5, 2.0, PZ], [PX + 0.5, 0.9, PZ]], 0.022).lathe('hierro', PX, 2.12, PZ, [[0.1, 0], [0.1, 0.06], [0, 0.06]], 10); we.put(); w.sign('Calle del Ataúd', 7.53, 2.55, 24.6, 90, { w: 0.8, h: 0.34 });
      for (const [x, z, k] of [[11.7, 17.6, 1], [19.4, 17.6, 2], [11.7, 27.3, 3], [19.4, 31.8, 4], [11.6, 31.8, 5], [21.6, 41.6, 6], [11.6, 41.6, 7], [7.84, 32.5, 8], [7.84, 18.2, 9]]) w.add(P.maceta({ kind: 'floor', seed: k }), x, z, k * 40);

    }
    function fountain(o, x, z, who) { const oct = r => Array.from({ length: 8 }, (_, i) => { const a = -(i + 0.5) / 8 * 2 * PI; return [x + Math.cos(a) * r, z + Math.sin(a) * r]; }); o.run('piedra', oct(1.55), [[0.18, 0], [0.18, 0.14], [0.02, 0.2], [-0.02, 0.5], [0.12, 0.62], [0.14, 0.76], [-0.16, 0.76], [-0.16, 0.1]], { closed: true }); o.lathe('piedraHumeda', x, 0.14, z, [[1.44, 0], [0, 0.001]], 8, { a0: PI / 8, a1: 2 * PI + PI / 8 }); w.water(x - 1.38, z - 1.38, x + 1.38, z + 1.38, 0.6, { round: true, flow: 0.25, ripple: 0.35 }).material.uniforms.skyCol.value.set(0x1c222c);
      for (let i = 0; i < 8; i++) { const a = i / 8 * 2 * PI; o.solid(x + Math.cos(a) * 1.42, 0, z + Math.sin(a) * 1.42, 0.3, 0.75, 1.3, -a); } o.lathe('piedra', x, 0, z, [[0.5, 0], [0.5, 0.3], [0.34, 0.42], [0.3, 0.95], [0.46, 1.1], [0.5, 1.2], [0.5, 1.2], [0, 1.2]], 8); H['pie_' + who] = [x, 1.2, z]; o.solid(x, 0, z, 0.9, 2.6, 0.9); }

    // ================================================================ the ward: twelve beds and a pot of soup
    function ward() {
      const X0 = 23, X1 = 60, A = 20, B = 31.4, M0 = 25.7, S = 3.55, n = 8, d = (X1 - X0) / n; w.ground('barro', X0, A, X1, B, 0); wall('x', A - T / 2, X0 - T, X1 + T, 0, 6.6, [[27.2, 1.7, 2.9]]); wall('x', B + T / 2, X0 - T, X1 + T, 0, 6.6, []); wall('z', X1 + T / 2, A, B, 0, 6.6, []);
      for (const [cx, i0, i1] of [[32, 0, 4], [51, 4, 8]]) { const o = new Obra(w, cx, M0); for (let i = i0; i < i1; i++) { const x = X0 + i * d; o.groin('cal', x + 0.2, x + d - 0.2, A, M0 - 0.2, S, 1.9, 8).groin('cal', x + 0.2, x + d - 0.2, M0 + 0.2, B, S, 1.9, 8); o.at(0, 0, 0, 0, o => o.arches('cal', x, x + d, M0, 0.4, S, S + 2.1, [[x + d / 2, d / 2 - 0.22]], { trim: 'ladrillo', tw: 0.16 }));
            if (i) { o.column(x, M0, 0, 3.25, 0.2, { block: 0.3, seg: 16 }); for (const [a, b] of [[A, M0], [M0, B]]) o.rib('ladrillo', x, 0.4, a + 0.02, b - 0.02, S, 0.12, { h: 1.92, seg: 14 }); for (const z of [A + 0.1, B - 0.1]) if (i === 1 && z < M0) o.box('cal', x, 3.2, z, 0.42, S - 3.2, 0.2).box('albero', x, 3.1, z - 0.02, 0.34, 0.1, 0.16).box('cal', x, 3.02, z - 0.04, 0.24, 0.08, 0.12); else o.box('cal', x, 0, z, 0.42, S, 0.2); } }      // over the door to the hall the vault rests on a corbel, not on a pilaster in the middle of the way
        for (const [z, s] of [[A, 1], [B, -1]]) { const a = X0 + i0 * d, b = X0 + i1 * d, g = s > 0 && i0 === 0 ? [[a, 26.35], [28.05, b]] : [[a, b]]; for (const [p, q] of g) o.box('azulejoC', (p + q) / 2, 0, z + s * 0.015, q - p, 1.35, 0.03, 'db').box('albero', (p + q) / 2, 1.35, z + s * 0.02, q - p, 0.09, 0.05); } o.put(); }
      w.box('cal', [X1 - X0, 0.3, B - A], [(X0 + X1) / 2, 5.95, (A + B) / 2], 0, { nav: false });
      H.beds = []; const bed = (x, z, s, seed) => { const o = new Obra(w, x, z), Z = t => z + s * t; o.box('hierro', x, 0.36, z, 0.92, 0.06, 1.95).box('tela', x, 0.42, z, 0.88, 0.16, 1.9).box('yeso', x, 0.57, Z(-0.72), 0.7, 0.13, 0.4); o.surf(['tela', 'almagra', 'albero', 'tela'][seed % 4], 10, 12, (u, v) => { const e = Math.max(0, Math.abs(u - 0.5) * 2 - 0.86) / 0.14, f = Math.max(0, v - 0.94) / 0.06; return [x + (u - 0.5) * (1.06), 0.61 + Math.sin(u * 9 + seed) * Math.sin(v * 7) * 0.012 - Math.max(e, f) * 0.3, Z(lerp(-0.45, 1.06, v))]; }, { su: 1, sv: 1.5, flip: s > 0 });
        for (const t of [-1, 1]) { const zz = Z(t * 0.98), hh = t < 0 ? 1.15 : 0.82; for (const q of [-1, 1]) o.lathe('hierro', x + q * 0.46, 0, zz, [[0.025, 0], [0.025, hh], [0.045, hh + 0.03], [0, hh + 0.08]], 8); o.box('hierro', x, hh - 0.05, zz, 0.92, 0.03, 0.03); for (let i = 1; i < 6; i++) o.box('hierro', x - 0.46 + i * 0.153, 0.38, zz, 0.018, hh - 0.42, 0.018, 'ud'); } o.solid(x, 0, z, 0.96, 0.62, 2.0); o.put(); H.beds.push([x, 0.62, z, s]); if (BUSY.includes(seed)) { const q = new Obra(w, x, z); q.surf(['tela', 'almagra', 'albero', 'tela'][seed % 4], 14, 12, (u, v) => { const a = (u - 0.5) * 2, k = (1 - Math.abs(a) ** 3), t = lerp(-0.12, 0.98, v), h = (0.2 + 0.07 * Math.exp(-(((t - 0.72) / 0.12) ** 2)) + 0.012 * Math.sin(u * 17 + v * 9)) * k * Math.min(1, v * 9 + 0.75) * Math.min(1, (1 - v) * 7); return [x + a * 0.47, 0.625 + h, Z(t)]; }, { su: 1, sv: 1.2, flip: s > 0 }); q.put(); } };
      let k = 0; for (let i = 0; i < 8; i++) for (const e of [0.27, 0.73]) { const x = X0 + (i + e) * d; if (!(x > 25.6 && x < 28.9) && x < 58) bed(x, A + 1.15, 1, k++); if (x > 25.5 && x < 58) bed(x, B - 1.15, -1, k++); }
      // the pot, on its iron stove; the shelf with a bowl that nobody has touched since 1834
      const o = new Obra(w, 33, M0); for (const [x, z] of [[34.6, M0]]) { o.box('madera', x, 0.72, z, 2.6, 0.07, 0.9); for (const a of [-1.15, 1.15]) for (const b of [-0.35, 0.35]) o.box('madera', x + a, 0, z + b, 0.09, 0.72, 0.09, 'ud'); o.solid(x, 0, z, 2.6, 0.8, 0.9); } o.lathe('hierro', 34.9, 0.79, M0, [[0.2, 0], [0.31, 0.06], [0.36, 0.2], [0.34, 0.4], [0.3, 0.46], [0.33, 0.5], [0.33, 0.52], [0.28, 0.52], [0.28, 0.4], [0, 0.4]], 20); o.box('madera', 23.14, 1.62, 26.9, 0.28, 0.05, 0.9).box('madera', 23.12, 1.42, 26.55, 0.05, 0.2, 0.05).box('madera', 23.12, 1.42, 27.25, 0.05, 0.2, 0.05); bowl(o, 23.18, 1.67, 26.9, true); for (let i = 0; i < 7; i++) bowl(o, 33.6 + (i % 4) * 0.19, 0.79, M0 - 0.25 + Math.floor(i / 4) * 0.22 + (i % 2) * 0.05); o.put(); H.olla = [34.9, 1.3, M0]; H.tazon = [23.18, 1.75, 26.9];
      for (const x of [27.6, 36.9, 46.1, 55.4]) for (const z of [22.8, 28.6]) { const g = P.farol({ kind: 'hanging' }); g.userData.lights = []; w.add(g, x + 2.3, z, 0, 5.2); candle(H.ward, x + 2.3, 4.45, z, { intensity: x < 50 ? 0.85 : 0.5, range: 8.5 }); }
      // the bench where the ones who arrive are sat down, and at the far end the linen cupboard
      { const b = new Obra(w, 34.6, 27.35); b.box('madera', 34.6, 0.41, 27.35, 2.4, 0.05, 0.36); for (const q of [-1, 1]) b.box('madera', 34.6 + q * 1.0, 0, 27.35, 0.06, 0.41, 0.32); b.box('madera', 34.6, 0.16, 27.35, 2.0, 0.05, 0.05).solid(34.6, 0, 27.35, 2.4, 0.46, 0.36); b.put(); }
      w.door('ropero', K.door({ w: 1.2, h: 2.2, kind: 'plank', frame: 'madera' }), 59.72, 22.6, -90, { locked: true, pins: 3, kind: 'hierro', title: 'El ropero de las mantas', duende: 6 });
    }
    function bowl(o, x, y, z, covered = false) { o.lathe('ceramica', x, y, z, [[0.035, 0], [0.04, 0.012], [0.075, 0.05], [0.085, 0.075], [0.08, 0.075], [0.066, 0.05], [0, 0.04]], 14); if (covered) o.surf('tela', 12, 12, (u, v) => { const a = (u - 0.5) * 0.3, b = (v - 0.5) * 0.3, r = Math.hypot(a, b); return [x + a, y + 0.082 - Math.max(0, r - 0.085) * 0.85 - Math.sin(u * 14) * 0.003, z + b]; }, { su: 0.3, sv: 0.3, flip: true }); }

    // ================================================================ the hall of the stairs, with the slab before the church
    function hall() {
      const X0 = 22.9, X1 = 36, A = 13.2, B = 19.4; w.ground('losa', X0, A, X1, B, 0); wall('z', X0 - 0.24, A, B, 0, 7.6, [], { t: 0.44 }); wall('z', X1 + T / 2, A - 0.6, B + 0.6, 0, 7.6, []); w.box('cal', [X1 - X0 + 1, 0.3, B - A + 1], [(X0 + X1) / 2, 7.75, (A + B) / 2], 0, { nav: false }); box('cal', X1 - X0 + 1, 1.4, 0.6, (X0 + X1) / 2, 7.2, B + 0.3, 0, { nav: false });
      const o = new Obra(w, 28, 16.3); o.groin('cal', X0, 30.2, A, B, 4.6, 3.0, 12).barrel('cal', 30.6, X1, A, B, 4.6, { seg: 16 }); for (const [p, q, z, s] of [[X0, 26.3, B, -1], [28.1, 30.2, B, -1], [X0, 26.2, A, 1], [28.2, 30.2, A, 1]]) o.box('azulejoA', (p + q) / 2, 0, z + s * 0.015, q - p, 1.5, 0.03, 'db').box('albero', (p + q) / 2, 1.5, z + s * 0.025, q - p, 0.1, 0.05); o.box('azulejoA', X0 + 0.015, 0, (A + B) / 2, 0.03, 1.5, B - A, 'db').box('albero', X0 + 0.025, 1.5, (A + B) / 2, 0.05, 0.1, B - A);
      // the great staircase behind its three openings on paired columns
      o.at(30.4, 0, 0, -PI / 2, o => { o.arches('cal', A, B, 0, 0.5, 3.4, 7.6, [[16.3, 1.35]], { tw: 0.2, seg: 18 }); }); for (const s of [-1, 1]) for (const e of [-0.2, 0.2]) o.column(30.4 + e, 16.3 + s * 1.62, 0.5, 2.9, 0.13, { seg: 14, solid: false }); for (const s of [-1, 1]) o.box('marmol', 30.4, 0, 16.3 + s * 1.62, 0.9, 0.5, 0.42).solid(30.4, 0, 16.3 + s * 1.62, 0.8, 3.4, 0.42).box('cal', 30.4, 0, 16.3 + s * 2.75, 0.5, 3.4, 0.7).solid(30.4, 0, 16.3 + s * 2.47, 0.5, 3.4, 1.26); o.put();
      const n = w.navBoxes.length; w.add(K.stairs({ w: 2.7, steps: 12, rise: 0.17, run: 0.32, mat: 'marmol', sides: false }), 32.7, 16.3, -90, 0); w.navBoxes.length = n; { const g = new Obra(w, 30.7, 16.3), X = 30.7; g.box('hierro', X, 0.12, 16.3, 0.035, 0.04, 2.6).box('hierro', X, 1.12, 16.3, 0.05, 0.05, 2.6); for (let i = 0; i <= 18; i++) g.tube('hierro', [[X, 0.06, 15.0 + i * 0.1444], [X, 1.3, 15.0 + i * 0.1444]], i % 9 ? 0.01 : 0.022, 6); g.box('bronce', X - 0.03, 0.66, 16.3, 0.03, 0.16, 0.12).solid(X, 0, 16.3, 0.08, 1.35, 2.7);
        for (const z of [14.86, 17.74]) { for (let i = 0; i < 4; i++) { const x = 31.28 + i * 0.96, y = 0.52 + i * 0.51; g.box('cal', x, 0, z, 0.96, y + 0.55, 0.16).box('marmol', x, y + 0.55, z, 0.98, 0.06, 0.24).solid(x, 0, z, 0.96, y + 0.6, 0.18); } } g.put(); }   // the gate of the stairs, locked: the rooms upstairs are the Brothers'
      w.box('marmol', [2.4, 0.2, B - A], [35, 1.95, 16.3], 0, { nav: false });
      const g = P.farol({ kind: 'hanging' }); g.userData.lights = []; w.add(g, 27.2, 17.2, 0, 6.6); H.hall = [candle(null, 27.2, 5.85, 17.2, { intensity: 0.8, range: 9 }), candle(null, 34.6, 3.6, 16.3, { intensity: 0.7, range: 7 })];
      hachero(25.6, 13.75, 0, null, 0.6); hachero(28.9, 13.75, 0, null, 0.6);
    }

    // ================================================================ the sacristy
    function sacristy() {
      const X0 = 37.9, X1 = 47.5, A = 3, B = 12.6, h = 4.6; w.ground(checker(), X0, A, X1, B, 0.48); wall('x', A - T / 2, X0 - T, X1 + T, 0.48, h, []); wall('x', B + T / 2, X0 - T, X1 + T, 0.48, h, []); wall('z', X1 + T / 2, A, B, 0.48, h, [[8.6, 1.3, 2.5]]); w.box('cal', [X1 - X0, 0.3, B - A], [(X0 + X1) / 2, 0.48 + h + 0.15, (A + B) / 2], 0, { nav: false });
      const o = new Obra(w, 42.7, 7.8); for (let i = 0; i < 9; i++) o.box('madera', 38.3 + i * 1.1, 4.82, 7.8, 0.2, 0.26, B - A, 'u'); for (const [z, s] of [[A, 1], [B, -1]]) o.box('azulejoA', 42.7, 0.48, z + s * 0.015, X1 - X0, 1.3, 0.03, 'db').box('albero', 42.7, 1.78, z + s * 0.025, X1 - X0, 0.09, 0.05);
      // the long chest of drawers for the vestments, under a dark picture
      o.box('madera', 42.7, 0.48, 3.45, 5.2, 1.0, 0.85).box('madera', 42.7, 1.48, 3.45, 5.4, 0.07, 0.95).solid(42.7, 0.48, 3.45, 5.3, 1.1, 0.9); for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { const x = 40.75 + i * 1.3, y = 0.56 + j * 0.3; o.box('madera', x, y, 3.89, 1.18, 0.25, 0.04, 'b'); for (const s of [-1, 1]) o.lathe('bronce', x + s * 0.32, y + 0.1, 3.93, [[0.03, 0], [0.03, 0.02], [0, 0.03]], 8); } o.put();
      w.add(P.vela({ n: 3 }), 40.6, 3.4, 0, 1.55); w.add(P.vela({ n: 3, seed: 2 }), 44.8, 3.4, 0, 1.55);
      w.door('sacristia', K.door({ w: 1.06, h: 2.26, kind: 'studded', t: T - 0.1, frame: 'marmol' }), X0 - T / 2, 11.85, 90, { y: 0.48, script: true });
      w.door('jardin', K.door({ w: 1.26, h: 2.46, kind: 'plank', t: T - 0.1 }), X1 + T / 2, 8.6, 90, { y: 0.48, script: true });
    }

    // ================================================================ the rose garden
    function garden() {
      const X0 = 48.1, X1 = 66, A = 3, B = 19.4, y = 0; w.ground('albero', X0, A, X1, B, y); for (let i = 0; i < 3; i++) w.box('piedra', [0.4, 0.16 * (3 - i), 2.2], [X0 + 0.2 + i * 0.4, 0.08 * (3 - i), 8.6]);
      wall('x', A - T / 2, X0 - T, X1 + T, 0, 6.4, []); wall('x', B + T / 2, 60, X1 + T, 0, 6.4, []); wall('z', X1 + T / 2, A - T, B + T, 0, 6.4, []); wall('z', X0 - T / 2, 12.6, B + T, 0, 6.4, []); w.ground('losa', X0, 7.6, X1, 9.6, 0.012, { nav: false }); w.ground('losa', 56.2, A, 58.2, B, 0.012, { nav: false });
      const beds = [[49.6, 4.3, 55.4, 6.9], [59, 4.3, 64.6, 6.9], [49.6, 10.4, 55.4, 18], [59, 10.4, 64.6, 18]]; const o = new Obra(w, 57, 11); let s = 3; for (const [a, b, c, d] of beds) { const p = [[a, b], [c, b], [c, d], [a, d]]; o.run('azulejoB', p, [[0.12, 0], [0.12, 0.46], [0.15, 0.48], [0.15, 0.52], [-0.12, 0.52], [-0.12, 0.3]], { closed: true }); w.box('tierra', [c - a - 0.1, 0.42, d - b - 0.1], [(a + c) / 2, 0.21, (b + d) / 2]);
        for (const q of [b, d]) w.blocker([c - a + 0.26, 0.52, 0.26], [(a + c) / 2, 0.26, q]); for (const q of [a, c]) w.blocker([0.26, 0.52, d - b + 0.26], [q, 0.26, (b + d) / 2]); }   // solid as it is drawn: a curb too high to step over and the earth inside it
      o.put(); for (const [x, z, k] of [[52.4, 14.4, 1], [62, 14.4, 2], [62, 5.4, 3]]) w.add(P.naranjo({ seed: k, h: 4.6, alcorque: false }), x, z, k * 50, 0.4);
      H.gard = []; for (const [x, z, r] of [[57.2, A, 0], [X1, 8.6, -90], [57.2, 19.4, 180]]) { const g = P.farol({ kind: 'wall' }); w.add(g, x, z, r, 2.9); }
    }

    // ================================================================ the pipe of the watering, under the roses
    function pipe() { const y = -4, z0 = 7.4, z1 = 9.8, X0 = 50, X1 = 74; w.box('piedraHumeda', [X1 - X0, 0.5, 1.0], [(X0 + X1) / 2, y - 0.25, 9.3]); w.box('piedraHumeda', [X1 - X0, 0.5, 1.4], [(X0 + X1) / 2, y - 0.6, 8.1]); for (const z of [z0 - 0.2, z1 + 0.2]) w.box('ladrillo', [X1 - X0, 2.5, 0.4], [(X0 + X1) / 2, y + 0.55, z]); for (const x of [X0 - 0.2, X1 + 0.2]) { w.box('ladrillo', [0.4, 2.2, 3], [x, y + 0.4, 8.6]); w.box('ladrillo', [0.4, 1.7, 3], [x, y + 2.35, 8.6]); } const o = new Obra(w, 62, 8.6); o.barrel('ladrillo', X0, X1, z0, z1, y + 1.7, { h: 1.3, seg: 12, n: 6 }); for (const [a, k] of [[1.15, 0.25], [1, 0.66], [0.8, 0.94], [0.5, 1.15]]) for (const s of [-1, 1]) w.tope(X0, y + 1.7 + k, 8.6 + s * a, X1, y + 3.4, 8.6 + s * 1.3); w.tope(X0, y + 2.92, z0, X1, y + 3.4, z1); o.put(); w.water(X0, z0, X1, 8.8, y - 0.12); }

    // ================================================================ roofs, dome, tower, and the roots over everything
    function above() {
      const o = new Obra(w, 15, 7), roofs = (x0, z0, x1, z1, y) => w.box('teja', [x1 - x0, 0.3, z1 - z0], [(x0 + x1) / 2, y + 0.15, (z0 + z1) / 2], 0, { nav: false, collide: false });
      roofs(0.6, 0.6, 21.7, 13.2, 13.4); roofs(30.7, 0.6, 37.9, 13.2, 13.4); roofs(21.7, 0.6, 30.7, 2.45, 13.4); roofs(21.7, 11.35, 30.7, 13.2, 13.4); roofs(7, 13.6, 10.8, 45.7, 9.1); roofs(10.8, 13.6, 22.6, 16.6, 9.1); roofs(10.8, 28.3, 22.6, 30.9, 9.1); roofs(10.8, 42.5, 22.6, 45.7, 9.1); roofs(0.6, 13.4, 7, 50.3, 9.4); roofs(22.4, 19.4, 60.6, 32, 9.4); w.box('cal', [0.6, 3, 12.6], [22.7, 8, 25.7], 0, { nav: false }); w.box('cal', [38, 3, 0.6], [41.6, 8, 31.7], 0, { nav: false });
      o.lathe('ladrillo', 26.2, 13.5, CZ, [[5.2, 0], [5.2, 2.2], [5.4, 2.3], [5.4, 2.5]], 8).lathe('azulejoB', 26.2, 16, CZ, [[5.2, 0], [4.9, 1.4], [4.1, 2.7], [2.7, 3.8], [1.1, 4.4], [0.9, 4.4]], 24).lathe('cal', 26.2, 20.3, CZ, [[0.9, 0], [0.9, 1.7], [1.1, 1.8], [0.7, 2.4], [0, 3.1]], 8);
      const X = 34, Z = -0.6; o.box('ladrillo', X, 13, 2.2, 3.4, 8, 3.4, 'd').box('albero', X, 20.6, 2.2, 3.8, 0.4, 3.8); for (const s of [-1, 1]) for (const [dx, dz, sx, sz] of [[0, 1.72, 1.2, 0.06], [1.72, 0, 0.06, 1.2]]) o.box('negro', X + s * dx, 17.2, 2.2 + s * dz, sx, 2.4, sz); o.box('azulejoA', X, 21, 2.2, 2.6, 1.4, 2.6).lathe('azulejoB', X, 22.4, 2.2, [[1.7, 0], [1.3, 1.2], [0.5, 2.6], [0.12, 3.4], [0.2, 3.6], [0, 3.9]], 8); o.put();
      vault(w, -24, -22, 82, 68, { y: 26, grates: 3, seed: 11 });
    }

    function points() {
      const p = (n, x, z, y = 0, yaw = 0) => w.point(n, x, z, y, yaw);
      // the way of the bier: the street door, then round the first patio by its galleries
      H.ruta = { entrada: [[2.2, 37.5], [9.15, 37.5]], vuelta: [[9.15, 15.4], [20.6, 15.4], [20.6, 29.6], [9.15, 29.6]] };
      p('andas', 3.2, 37.5, 0, 90); p('camCortejo', 12.7, 26.2, 1.75); p('cortejo', 9.3, 17.2, 1.0); p('salaPuerta', 21.4, 29.6, 0, 90); p('camSalaP', 14.6, 30.2, 1.9);
      p('sala', 24.4, 29.0, 0, 90); p('camSala', 24.0, 30.2, 2.5); p('salaFondo', 44, 25.2, 1.0); p('olla', 34.75, 24.75, 0, 0); p('asiento', 34.2, 27.3, 0, 180); p('asientoM', 35.1, 27.3, 0, 180); p('camSopa', 31.4, 28.6, 1.75); p('sopaMedio', 34.7, 25.9, 1.05); p('acomodador', 36.5, 27.5, 0, -115); p('eusebio', 32.2, 26.7, 0, 140); p('salaSalida', 27.2, 20.6, 0, 180);
      p('losa', 27.2, 14.75, 0, 180); p('losaPaso', 27.2, 16.9, 0, 180); p('manara', 28.55, 14.35, 0, -60); p('camLosa', 25.1, 17.6, 1.75); p('losaLetras', 27.2, 14.6, 0.05);
      p('puertaIglesia', 0.8, CZ, 1.7); p('camIglesia', 10.6, CZ + 0.5, 1.75); p('camLetras', 27.2, 15.85, 1.75); p('camCalle', -5, 10, 1.7); p('ortizF', -1.6, 7.4, 1.6); p('ictu', 4.35, 1.3, 2.7); p('camIctu', 6.0, 7.9, 1.75); p('nave', 26.6, 11.6, 0, -90);
      [[22.7, CZ], [8.5, CZ], [8.5, 1.72], [23.2, 4.4], [8.5, 12.1], [23.2, 10.2]].forEach(([x, z], i) => p('ronda' + (i + 1), x, z));
      p('coro', 6.1, 9.0, 0, 90); p('finis', 4.35, 12.5, 2.7); p('pintores', 5.4, 9.5, 0, 200); p('murillo', 3.5, 10.6, 0, 20); p('valdes', 5.35, 10.75, 0, -20); p('camPintores', 5.9, 7.6, 1.8); p('balanza', 2.75, 8.9, 0, 0); p('balanzaPie', 3.4, 8.2, 0, -45); p('camBalanza', 4.75, 7.5, 1.65); p('balanzaM', 2.75, 8.9, 1.5);
      p('altar', 34.2, CZ, 0.48, 90); p('camPuertaS', 32.6, 9.4, 1.9); p('puertaS', 37.4, 11.85, 1.7); p('sacristia', 38.9, 11.5, 0.48, 100);
      p('arca', 43, 12.2, 0.48, 180); p('arcaPie', 43, 11.25, 0.48, 0); p('camArca', 41.5, 10.2, 1.75); p('arcaF', 43, 11.85, 0.9); p('arcaMadeja', 41.6, 11.0, 0.48, 60); p('manaraS', 45.0, 10.4, 0.48, -110);
      p('libro', 41, 6.9, 0.48, 180); p('manaraL', 42.35, 6.4, 0.48, -115); p('madejaL', 39.7, 6.5, 0.48, 130); p('camPagina', 41, 6.75, 2.5); p('pagina', 41, 6.08, 1.56); p('camLibro', 43.25, 5.0, 2.0); p('camHueco', 41.1, 6.42, 1.98); p('hueco', 40.8, 6.1, 1.575);
      p('mesaFe', 45.4, 6.6, 0.48); p('manaraM', 45.4, 5.75, 0.48, 0); p('feEspe', 44.5, 7.75, 0.48, 150); p('feMadeja', 43.6, 7.0, 0.48, 100); p('feMurillo', 46.6, 7.4, 0.48, -125); p('feValdes', 46.75, 6.1, 0.48, -90); p('eusebioS', 42.9, 8.9, 0.48, 120); p('camFe', 43.4, 8.5, 1.95); p('papel', 45.3, 6.75, 1.26); p('camPapel', 45.34, 7.15, 1.86);
      p('jardin', 49.2, 8.6, 0, 90); p('camRosal', 48.8, 11.4, 2.3); p('rosal', 57.4, 13.4, 0.7); p('losaCano', 57.2, 13.1, 0); p('losaPie', 57.2, 11.7, 0, 0); p('manaraR', 58.5, 12.4, 0, -70); p('camLosaC', 54.9, 9.75, 1.95); p('madejaR', 56.4, 11.3, 0, 40);
      p('canoIn', 51.6, 9.3, -4, 90); p('canoMedio', 62, 9.3, -4, 90); p('canoFin', 72.6, 9.3, -4, 90); p('camCano', 66.5, 9.45, -2.75); p('paqui', 56.6, 27.2, 0, -90);
      w.zone('iglesia', 1.2, 1.2, 37.3, 12.6); w.zone('sacristia', 37.9, 3, 47.5, 12.6);
    }

    // ================================================================ what is carried, opened, read and trodden on
    function things() {
      const set = (g, at, y, rot = 0) => { const q = w.points[at]; return live(w, g, q.x, y, q.z, rot); };
      H.llamas = live(w, fuego.group('llamas'), 0, 0, 0); fuegoSala.put();
      H.andas = live(w, bier(w), 3.2, 0.82, 37.5, 90); H.andasLuz = [0, 1].map(() => w.lamp([3.2, 1.6, 37.5], { color: LIGHT, intensity: 0.26, range: 5.5 }));
      H.losa = live(w, slab(w), 27.2, 0.022, 14.6); for (const [a, b, c, d] of [[27.2, 13.46, 1.62, 0.09], [27.2, 15.74, 1.62, 0.09], [26.435, 14.6, 0.09, 2.36], [27.965, 14.6, 0.09, 2.36]]) box('marmol', c, 0.03, d, a, 0.015, b, 0, deco);
      // the scales, and what goes on them, forgotten along the pews
      H.balanza = set(scales(w), 'balanza', 0, 35); w.blocker([0.7, 1.4, 0.6], [w.points.balanza.x, 0.7, w.points.balanza.z], 35); H.pesos = {}; const seat = 0.472;
      for (const [k, i, s, t] of [['pan', 1, -1, 1.05], ['calavera', 6, -1, -1.1], ['misal', 5, 1, -1.2], ['candelabro', 3, 1, 1.0], ['zapatilla', 4, -1, 1.25], ['mitra', 2, 1, -1.1]]) { const x = 9.6 + i * 1.45 + 0.02, z = CZ + s * 2.75 + t; H.pesos[k] = { g: live(w, WEIGHTS[k].make(w), x, seat, z, 90 + 40 * s), at: [x, seat, z], rot: 90 + 40 * s, n: WEIGHTS[k].n, name: WEIGHTS[k].name }; w.point('peso_' + k, x - 0.55, z, 0, 90); }
      H.arca = set(chest(w), 'arca', 0.48, 180); { const g = P.farol({ kind: 'wall' }); for (const l of g.userData.lights) l.intensity *= 0.5; w.add(g, 43, 12.6, 180, 2.95); } H.atril = live(w, lectern(w), 41, 0.48, 6.1, 0); w.blocker([0.95, 1.3, 0.75], [41, 1.1, 6.1], 0);
      { const q = w.points.mesaFe; { const t = new Obra(w, q.x, q.z); t.box('madera', q.x, 1.2, q.z, 1.7, 0.055, 0.86).box('madera', q.x, 1.09, q.z, 1.54, 0.11, 0.7, 'ud').box('madera', q.x, 0.62, q.z, 1.5, 0.05, 0.05); for (const a of [-1, 1]) { t.box('madera', q.x + a * 0.72, 0.6, q.z, 0.05, 0.05, 0.6); for (const b of [-1, 1]) t.lathe('madera', q.x + a * 0.72, 0.48, q.z + b * 0.3, [[0.045, 0], [0.045, 0.1], [0.03, 0.13], [0.044, 0.2], [0.03, 0.28], [0.05, 0.42], [0.03, 0.54], [0.05, 0.58], [0.05, 0.64]], 10); } t.solid(q.x, 0.48, q.z, 1.7, 0.78, 0.86); t.put(); } H.fe = live(w, certificate(w), q.x - 0.06, 1.262, q.z + 0.06, 0); H.pluma = live(w, quill(w), q.x + 0.27, 1.3, q.z - 0.1, 30); live(w, inkwell(w), q.x + 0.27, 1.255, q.z - 0.1); w.add(P.vela({ n: 2, seed: 6 }), q.x - 0.36, q.z - 0.18, 0, 1.255); }
      // the garden: the stone over the pipe, a black hole under it with its ladder, and the roses
      H.tapa = live(w, trapdoor(w), 57.2, 0.045, 13.7, 180); box('negro', 0.96, 0.01, 0.96, 57.2, 0.018, 13.2, 0, deco); for (const x of [57.03, 57.37]) box('hierro', 0.03, 0.012, 0.9, x, 0.026, 13.2, 0, deco); for (let i = 0; i < 4; i++) box('hierro', 0.36, 0.012, 0.03, 57.2, 0.027, 12.85 + i * 0.22, 0, deco);
      const r = rng(31), L = (a, b, c, d, n, m) => { const o = []; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const x = lerp(a, b, n > 1 ? i / (n - 1) : 0.5) + (r() - 0.5) * 0.4, z = lerp(c, d, m > 1 ? j / (m - 1) : 0.5) + (r() - 0.5) * 0.4; if (![[52.4, 14.4], [62, 14.4], [62, 5.4]].some(q => Math.hypot(x - q[0], z - q[1]) < 0.8)) o.push([x, 0.4, z, 0.95 + r() * 0.6, (r() * 5) | 0]); } return o; };
      roses(w, [...L(50.3, 54.7, 5.0, 6.2, 4, 2), ...L(59.8, 63.9, 5.0, 6.2, 4, 2), ...L(50.3, 54.8, 11.2, 17.2, 4, 4), ...L(59.7, 63.9, 11.2, 17.2, 4, 4)]);
      w.add(P.candil(), 56.25, 13.75, 40, 0.012);   // the lantern Mañara left beside the stone
      H.carried = Array.from({ length: 6 }, (_, i) => w.lamp([-60 - i, -50, 60], { color: COLD, intensity: 0, range: 7 }));   // for the lanterns of the Office (ch08b.js)
      // the pipe: a lantern somebody left at each end
      for (const x of [54.5, 64, 72.2]) { w.add(P.candil(), x, 9.62, 0, -3.98); }
      // to pick up
      for (const [x, z, y] of [[13.7, 15.2, 0], [12.4, 21.5, 0], [20.8, 38.9, 0], [9, 43.9, 0], [47.6, 29.4, 0], [25.2, 18.8, 0], [52.2, 9.2, 0], [62.8, 9.2, 0]]) w.pickup('orange', x, z, y);
      for (const [x, z, y] of [[8.2, 14.7, 0], [21.6, 44.6, 0], [2, 39.8, 0], [57.6, 30.6, 0], [23.6, 14, 0], [1.8, 1.8, 0], [36.6, 3, 0.48], [38.5, 3.8, 0.48], [65.3, 18.7, 0]]) w.pickup('duende', x, z, y);
      w.pickup('tile', 13.1, 17.9, 0, { codex: 'tile_ataud', n: 3 }); w.pickup('tile', 57.2, 18.6, 0, { codex: 'tile_rosales', n: 3 });
      stall(w, 'perdidos', 58.1, 27.2, -90, 4);
      // white lime throws all the light back: indoors the lanterns burn low, so that the walls keep their colour
      for (const l of w.lamps) { const { x, y, z } = l.pos; if (x < 0 || y < 0) continue; l.intensity *= x > 37.9 && x < 47.6 && z < 12.7 ? (z > 5 && z < 8 ? 0.3 : 0.62) : x > 48 && z < 19.4 ? (y > 1.5 ? 0.6 : 1) : z > 19.8 && x > 22.9 ? 0.8 : z > 13 && x < 22.9 ? (x < 7 ? 0.42 : 0.75) : z > 13 ? 0.75 : x < 6.5 && z > 6.9 ? 0.8 : 1; }
    }
  },
};
const A0 = 1.2, B0 = 12.6, BUSY = [2, 3, 5, 7, 10, 14];
