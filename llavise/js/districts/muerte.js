// La Calle de la Muerte, Below: the west of the Barrio de Santa Cruz on its real plan (assets/map/muerte.json), turned so that the
// Patio de Banderas lies square with its far wall to the north. Walked in this order (metres, x east, z south, in the level's frame):
//   Plaza de la Alianza (100, -88), under the market's back door -> Calle Rodrigo Caro (90, -70 .. 98, -32), with a dark lane behind the
//   houses on its left (x 107) -> Plaza de Doña Elvira (102, -12) with its fountain and a shut chapel -> Calle Susona, once Calle de la
//   Muerte (96, 5 .. 48): the checkpoint. Round it go the Callejón del Agua and the garden (80, 5 .. 44), or Calle Pimienta (129, 8 .. 48),
//   roofed over here and used as a drain -> the little square half way down Calle Susona (100, 52): her house, under the very door that is
//   Espe's Above -> Pasaje del Agua, Callejón del Agua and Calle Judería (100, 64 .. 65, -14), with a corral and the passage of the Apeadero
//   (33, 45 .. -18) as the way round -> the Patio de Banderas, and at its head the Puerta de Carmona (47, -53).
// On no plan: the dark lane, her room, the corral, the gate and what is behind it.
// Stealth reads off the lamps, so every lamp here is placed by hand: houses and arches come without their own.
import * as THREE from 'three';
import { houseRow, wallRun, vault, stall, clutter, cancela } from './lib.js';
import { loadMap, buildReal, framed, closeStreet, firme } from './real.js';
import { rng } from '../core.js';

const COLD = 0xeaf0ff, WARM = 0xffb45e, RAD = Math.PI / 180, TURN = -37.16, AT = [101.27, -5.8];
let coldGlass = null;

/** A map file turned by deg about its origin and moved to (ox, oz); toReal and fromReal go on working. cells become [x, z, sx, sz], to be laid turned by deg. */
function turned(map, ox, oz, deg) {
  const c = Math.cos(deg * RAD), s = Math.sin(deg * RAD), P = ([x, z]) => [ox + x * c + z * s, oz - x * s + z * c];
  return { ...map, rot: map.rot + deg, at: P(map.at), floor: map.floor.map(r => r.map(P)), cells: map.cells.map(([a, b, d, e]) => [...P([(a + d) / 2, (b + e) / 2]), d - a, e - b]), fronts: map.fronts.map(([k, x, z, W, yaw, ...r]) => [k, ...P([x, z]), W, yaw + deg, ...r]),
    signs: map.signs.map(([n, x, z, yaw]) => [n, ...P([x, z]), yaw + deg]), streets: map.streets.map(q => ({ ...q, p: q.p.map(P) })), buildings: map.buildings.map(b => ({ ...b, p: b.p.map(P) })) };
}
/** Leave a gap of 2 * half metres round (x, z) in the façades that stand there: they are cut, not dropped. */
function gap(fronts, x, z, half) {
  return fronts.flatMap(f => { const [k, fx, fz, W, yaw] = f, c = Math.cos(yaw * RAD), s = Math.sin(yaw * RAD), u = (x - fx) * c - (z - fz) * s, v = (x - fx) * s + (z - fz) * c; if (Math.abs(v) > 1.2 || Math.abs(u) > W / 2 + half) return [f];
    const o = []; for (const [a, b] of [[-W / 2, u - half], [u + half, W / 2]]) if (b - a > 0.3) { const m = (a + b) / 2; o.push([k, fx + m * c, fz - m * s, b - a, yaw, ...f.slice(5)]); } return o; });
}
const inPoly = (r, x, z) => { let q = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [a, b] = r[i], [c, d] = r[j]; if ((b > z) !== (d > z) && x < (c - a) * (z - b) / (d - b) + a) q = !q; } return q; };

export default {
  id: 'muerte', name: 'Calle de la Muerte', music: 'abajo', room: 0.45,
  async build(w) {
    const { K, U, P, M } = w, U2 = w.eng.U2, D = 4.5, S = 'piedraHumeda'; let seed = 20, F = w;      // F: the frame a piece is being laid in
    const plan = turned(await loadMap('muerte'), ...AT, TURN);
    w.mood('below'); w.surface = 'step_stone';
    if (!coldGlass) { coldGlass = M.vidrio.clone(); coldGlass.color?.set(0xf4f7ff); coldGlass.emissive?.set(0xdfe9ff); }

    // ---------- small tools ----------
    const row = (ax, az, bx, bz, f, o = {}) => houseRow(F, ax, az, bx, bz, f, { depth: D, each: 5.6, lantern: false, lit: 0.05, seed: ++seed, ...o });
    /** Take the light out of a part: its lamps go, its glass turns black. */
    const dark = (part) => { part.userData.lights = []; part.traverse(o => { if (o.isMesh && o.material === M.vidrio) o.material = M.negro; }); return part; };
    /** Give a part's lamps a colour, a strength and a reach. */
    const tune = (part, { cold = false, k = 1.25, range = 8 } = {}) => { for (const l of part.userData.lights ?? []) { l.color = cold ? COLD : WARM; l.intensity = k; l.range = range; } if (cold) part.traverse(o => { if (o.isMesh && o.material === M.vidrio) o.material = coldGlass; }); return part; };
    const wallLamp = (x, z, rot, o = {}) => F.add(tune(P.farol({ kind: 'wall' }), o), x, z, rot, o.y ?? 2.75).lights;
    const arquillo = (x, z, rot, span, o = {}) => F.add(dark(K.arquillo({ span, h: 3.7, depth: 1.3, seed: ++seed, lit: false, trim: 'albero', ...o })), x, z, rot);
    const tapia = (cx, cz, rot, len, h = 3.3) => F.add(K.tapia({ w: len, h, seed: ++seed }), cx, cz, rot);
    /** Things to crouch behind that nobody can knock away: solid to feet and to eyes. */
    const pile = (x, z, rot = 0, n = 3) => { const a = rot * Math.PI / 180, R = rng(97 + seed), k = n > 2 ? [4, 3] : [2, 3]; for (const [j, o] of [[0, -0.31], [1, 0.31]]) { let y = 0; for (let i = 0; i < k[j]; i++) { const c = P.caja({ seed: seed + i * 2 + j }), h = c.userData.body.size[1], q = o + R.range(-0.03, 0.03); F.add(c, x + Math.cos(a) * q, z - Math.sin(a) * q, rot + R.range(-7, 7), y); y += h; } F.blocker([0.6, y, 0.45], [x + Math.cos(a) * o, y / 2, z - Math.sin(a) * o], rot); } };
    const flags = (x0, z0, x1, z1) => F.box('losa', [Math.abs(x1 - x0), 0.03, Math.abs(z1 - z0)], [(x0 + x1) / 2, 0.008, (z0 + z1) / 2], 0, { collide: false });
    const gutter = (x0, z0, x1, z1) => F.box('piedraHumeda', [Math.abs(x1 - x0), 0.03, Math.abs(z1 - z0)], [(x0 + x1) / 2, 0.01, (z0 + z1) / 2], 0, { collide: false });
    const put = (mat, size, pos, rot = 0, o = {}) => F.box(mat, size, pos, rot, { collide: false, ...o });   // something to look at, not to bump into

    /** A paved way between two walls that no plan has. */
    const way = (x0, z0, x1, z1) => F.ground('adoquin', x0, z0, x1, z1, 0.002);

    // ---------- the real streets ----------
    // the story's own rooms and lanes: no house may stand in them
    const VOID = [[105.6, -75, 108.8, -38], [92, -63.7, 106, -60.3], [105.6, -41.2, 117.4, -37.8], [114, -41, 117.4, -31], [106.4, 50.8, 113.8, 61.4], [40, 48.5, 56, 65.4], [35, 44.8, 51, 48.8], [69, -44.6, 75.4, -40.4]];
    const PLAY = [[92.3, -104, 116.2, -95], [80, -95.6, 116.2, -31], [83, -34, 133.4, 53], [83, 53, 119.4, 80], [54, -30, 100, 75], [52, 20, 54, 37], [24.4, -53, 70, -11], [25, -20, 37, 55.5]], inside = (R, x, z) => R.some(r => x > r[0] && x < r[2] && z > r[1] && z < r[3]);
    let fronts = plan.fronts.filter(f => inside(PLAY, f[1], f[2]) && !(f[0] === 'end' && f[2] < -53) && !(f[2] < -98 && f[1] > 102.4));
    for (const g of [[107.2, -74.6, 1.5], [91.8, -62, 1.5], [115.6, -31.6, 1.4], [106.2, 55.8, 4.9], [56, 62.5, 1.55], [34.4, 46.8, 1.5], [68.8, -42.5, 1.6], [91.7, -16.4, 1.35]]) fronts = gap(fronts, ...g);
    // a house gives up its depth rather than stand in somebody's lane
    for (const f of fronts) { const s = Math.sin(f[4] * RAD), c = Math.cos(f[4] * RAD); let d = f[5]; const hit = d => { for (let t = 0.3; t <= d; t += 0.35) for (let u = -0.48; u <= 0.49; u += 0.16) if (inside(VOID, f[1] - s * t + c * u * f[3], f[2] - c * t - s * u * f[3])) return true; return false; }; while (d > 0.5 && hit(d)) d -= 0.5; f[5] = Math.max(0.5, d); }
    // two passages have no house fronts, only walls: the roofed-over Calle Pimienta and the Apeadero
    const blind = ([, x, z]) => inside([[124, 9.6, 133, 46.4], [26, -16, 36.6, 55]], x, z);
    for (const [, x, z, W, yaw] of fronts.filter(blind)) { const s = Math.sin(yaw * RAD), c = Math.cos(yaw * RAD), up = x > 100, h = up ? 3.6 : 6.4; w.box(up ? 'piedraHumeda' : 'cal', [W + 0.1, h, 0.5], [x - s * 0.25, h / 2, z - c * 0.25], yaw); if (!up) { w.box('almagra', [W + 0.1, 1, 0.06], [x + s * 0.02, 0.5, z + c * 0.02], yaw, { collide: false }); w.box('teja', [W + 0.1, 0.16, 0.8], [x - s * 0.2, h + 0.06, z - c * 0.2], yaw, { collide: false }); } }
    fronts = fronts.filter(f => !blind(f));
    const clear = b => !VOID.some(([a, z0, c, z1]) => { for (let x = a; x <= c; x += (c - a) / 6) for (let z = z0; z <= z1; z += (z1 - z0) / 6) if (inPoly(b.p, x, z)) return true; return false; });
    const PIT = framed(w, 96.1, -91.4, 95), PITW = 4.7, PITD = 1.25; plan.floor.push([[-PITW, -PITD], [PITW, -PITD], [PITW, PITD], [-PITW, PITD]].map(q => PIT.at(...q)));      // a hole in the paving for the three columns
    const near = p => inside([[20, -56, 138, 79], [78, -110, 124, -30]], ...p);
    const map = { ...plan, cells: [], fronts, buildings: plan.buildings.filter(b => b.p.every(near) && clear(b)), streets: plan.streets.filter(q => q.p.some(p => inside(PLAY, ...p))), signs: plan.signs.filter(q => inside(PLAY, q[1], q[2])).map(q => q[0] === 'Calle Susona' ? ['Calle de la Muerte', ...q.slice(1)] : q) };
    const unlit = Object.create(w); unlit.add = (p, ...a) => w.add(dark(p), ...a);
    buildReal(unlit, map, { lit: 0.05, detail: 300, gutter: 'piedraHumeda', hero: [[100, 53, 9], [88, -66, 12], [96, 20, 9], [60, -6, 12]] });
    for (const [x, z, sx, sz] of plan.cells) if (inside(PLAY, x, z) || inside([[60, -53, 70, -11]], x, z)) firme(w, sx, sz, x, z, TURN, 'adoquin', plan.floor.at(-1));
    firme(w, 44, 24, 47, -41.4);
    vault(w, 14, -112, 140, 80, { y: 22, seed: 159, grates: 7 });
    // where the level stops, a street goes on behind a shut gate
    closeStreet(unlit, 92.5, -101.6, 6, 90, 31, 0); closeStreet(unlit, 115.9, -82.9, 4.6, -90, 32, 0); closeStreet(unlit, 133, 4.6, 5, -90, 33, 0); closeStreet(unlit, 119, 70.5, 3.6, -90, 34, 0); closeStreet(unlit, 124.6, 53.4, 3.6, 176, 36, 0); closeStreet(unlit, 25.1, -22.3, 7.4, 90, 35, 0);

    // ---------- Plaza de la Alianza, under the back door of the market ----------
    F = framed(w, 107, -32.6, 180);       // this scene was written with its door at (0, 68), looking north
    row(5.6, 68, 2.6, 68, 180); row(-2.6, 68, -7, 68, 180);
    F.add(K.wall({ w: 5.4, h: 6.6, t: 0.5, mat: 'ladrillo', coping: 'teja', openings: [{ x: 0, w: 1.7, h: 2.8 }] }), 0, 68.25, 180);
    F.door('mercado', K.door({ w: 1.7, h: 2.8, t: 0.5, frame: 'piedra' }), 0, 68.25, 180, { script: true, locked: true });
    F.box('negro', [2.4, 3.4, 0.3], [0, 1.7, 69.4]); wallLamp(-3.6, 67.95, 180, { k: 1, range: 8 });
    F.point('start', 0.3, 65.6, 0, 180); F.point('madejaStart', -0.9, 64.9, 0, 180); F.point('camLlegada', -2.6, 60.4, 1.55, 0);
    F = w;
    stall(w, 'perdidos', 111.4, -91.4, -100, 4); w.point('paqui', 112.1, -91.3, 0, -100); wallLamp(88.1, -92, 85, { k: 0.8, range: 7 }); wallLamp(109.8, -79.2, -100, { k: 0.9, range: 8 });
    w.add(U.fountain({ kind: 'patio' }), 100.9, -89.2, 0); w.add(P.naranjo({ seed: 41, h: 4.6 }), 91.4, -86.4, 30); w.add(P.naranjo({ seed: 42, h: 4.9 }), 106.4, -82, 70); w.add(P.naranjo({ seed: 43, h: 4.4 }), 93.8, -81.6, 10); clutter(w, 110.6, -96, { n: 3, kinds: ['caja', 'cesta'], seed: 3 }); clutter(w, 98.4, -77, { n: 2, kinds: ['barril', 'cantaro'], seed: 6 });

    // the columns of Calle Mármoles in their pit: six stood in a row; three do, one broke when a king had it moved, two left for the Alameda and their holes are here
    { const f = PIT, Y = -1.15, W = PITW, D = PITD, look = { collide: false };
      f.box('tierra', [2 * W, 0.2, 2 * D], [0, Y - 0.1, 0], 0, look); for (const s of [-1, 1]) { f.box('ladrillo', [2 * W + 0.6, 1.2, 0.3], [0, Y / 2, s * (D + 0.14)], 0, look); f.box('ladrillo', [0.3, 1.2, 2 * D], [s * (W + 0.14), Y / 2, 0], 0, look); f.box('piedra', [2 * W + 0.9, 0.16, 0.45], [0, 0.03, s * (D + 0.2)], 0, look); f.box('piedra', [0.45, 0.16, 2 * D - 0.05], [s * (W + 0.2), 0.03, 0], 0, look); }
      ['col', 'hole', 'col', 'stump', 'col', 'hole'].forEach((k, i) => { const x = (i - 2.5) * 1.5;
        if (k === 'col') f.add(U.column({ kind: 'roman', h: 6.6, r: 0.36 }), x, 0, 0, Y); else f.box('piedra', [1.12, 0.12, 1.12], [x, Y + 0.05, 0], 0, look);
        if (k === 'hole') f.box('negro', [0.66, 0.02, 0.66], [x, Y + 0.115, 0], 0, look);
        if (k === 'stump') { f.add(P.tambor({ r: 0.36, h: 0.66, seed: 4 }), x, 0, 40, Y + 0.09); const l = new THREE.Group(), t = P.tambor({ r: 0.35, h: 1.3, seed: 9, roto: 0.07 }); t.rotation.set(Math.PI / 2, 0, 0); l.add(t); l.name = 'caido'; f.add(l, x - 0.55, 0.78, 104, Y + 0.35); } });
      for (const [L, x, z, r] of [[2 * W + 0.8, 0, D + 0.2, 0], [2 * W + 0.8, 0, -D - 0.2, 0], [2 * D + 0.4, W + 0.2, 0, 90], [2 * D + 0.4, -W - 0.2, 0, 90]]) { f.add(P.baranda({ L }), x, z, r, 0.11); f.blocker([L + 0.1, 1.3, 0.16], [x, 0.65, z], r); }
      for (const [x, k] of [[-2.2, 0.8], [2.3, 0.8]]) { f.box('hierro', [0.3, 0.14, 0.2], [x, Y + 0.08, D - 0.3], 0, look); f.box('vidrio', [0.24, 0.02, 0.14], [x, Y + 0.16, D - 0.3], 0, look); const l = f.lamp([x, Y + 0.55, D - 0.25], { color: WARM, intensity: k, range: 9 }); l.ground = Y; }
      const card = f.at(1.9, D + 0.235); w.sign('Calle Mármoles', card[0], 0.72, card[1], 95, { w: 0.62, h: 0.26 });
      f.point('marmoles', 0.6, D + 0.5, 0, 180); f.point('marmolesEspe', 0.75, D + 1.35, 0, 180);
      f.point('marmolesACam', 5.4, 5.6, 1.25); f.point('marmolesTop', -0.4, 0, 2.7); f.point('marmolesBCam', 0.75, 0.95, -0.7); f.point('marmolesCap', -0.75, -0.05, 4.4); f.point('marmolesCCam', 0, -2, 1.5); f.point('marmolesDCam', -2.7, 2, 1.9); f.point('marmolesHoyo', 0.5, 0, -0.9); }

    // ---------- Calle Rodrigo Caro, lit down its east side ----------
    wallLamp(93.55, -71.4, -102); wallLamp(90.75, -58.6, -102); wallLamp(100.55, -40, -101, { k: 0.9, range: 7 }); wallLamp(96.6, -54.35, -16, { cold: true, k: 1.4 });
    pile(88.1, -73.4, 100, 3); pile(84.4, -60.8, 90, 2); pile(88.4, -53.6, 10, 2); w.add(P.barril({}), 86.6, -68.2, 0); w.blocker([0.6, 0.9, 0.6], [86.6, 0.45, -68.2]); w.sign('Calle Rodrigo Caro', 87.35, 2.6, -78.2, 80, { w: 0.9, h: 0.36 });
    { const f = framed(w, 90.6, -77, 166.5), pt = (n, x, z, y = 0, yaw = 0) => f.point(n, x, z - 54, y, yaw);      // the scene of Ortiz's men, at the head of the street
      pt('bocaA', -0.6, 55.4, 0, 180); pt('bocaMad', -1.7, 56.2, 0, 180); pt('ortizA', 0.6, 41); pt('ortizA1', 1.7, 42.6, 0, 200); pt('ortizA2', -0.6, 42.8, 0, 160); pt('camOrtiz', -0.9, 49.6, 1.75); pt('camRegla', -0.7, 53.7, 1.6); }
    w.point('ortizFuera', 99.4, -38, 0, 0); w.point('llamar', 91.4, -65.2, 0);
    w.point('a1', 91.2, -72.6, 0); w.point('a2', 94.4, -52.4, 0); w.point('a1b', 90.2, -74, 0); w.point('a2b', 92.6, -53, 0); w.point('aGuard', 100.4, -51.1, 0, -115); w.point('finA', 98.9, -28.6, 0, 0);
    // its dark lane, on no plan: in from the square or under the tape, out through a locked door at the back of Plaza de Doña Elvira
    way(105.8, -75, 108.6, -38); way(91.6, -63.5, 106, -60.5); way(105.8, -41, 117.2, -38); way(114.2, -38.4, 117.2, -30.6);
    arquillo(107.2, -75.1, 0, 2.86, { h: 3.1 }); row(105.8, -63.5, 105.8, -74, 90, { depth: 2.6 }); row(105.8, -41, 105.8, -60.5, 90, { depth: 1.6 }); row(108.6, -74, 108.6, -52, -90, { depth: 3.4 }); tapia(108.78, -46.5, -90, 11); w.add(P.naranjo({ seed: 44, h: 5.2 }), 111, -45, 0); w.add(P.naranjo({ seed: 45, h: 4.8 }), 111.4, -49, 0);
    row(92.6, -63.5, 105.8, -63.5, 0, { depth: 2.6 }); row(105.8, -60.5, 92, -60.5, 180, { depth: 2.6 }); row(108.6, -41, 117.4, -41, 0, { depth: 3 }); row(114.2, -38, 105.6, -38, 180, { depth: 3 }); wallRun(w, 105.6, -41.2, 105.6, -37.8, { h: 5, zocalo: 'almagra' }); row(117.2, -41, 117.2, -31, -90, { depth: 3 }); row(114.2, -32, 114.2, -38, 90, { depth: 1.6 });
    w.add(K.wall({ w: 3.04, h: 4.2, t: 0.4, mat: 'cal', openings: [{ x: 0, w: 1.3, h: 2.5 }] }), 115.7, -33.6, 0); w.door('atajoA', K.door({ w: 1.3, h: 2.5, kind: 'plank', t: 0.4 }), 115.7, -33.6, 0, { locked: true, pins: 2, kind: 'hierro', title: 'La puerta del callejón' });
    gutter(107, -74, 107.4, -39.6); w.add(tune(P.candil(), { k: 0.55, range: 5.5 }), 106.05, -56.4, 90, 1.7); put('ladrillo', [0.4, 0.06, 0.3], [106, 1.67, -56.4]); w.add(P.tendedero({ len: 2.6, seed: 3 }), 107.2, -67, 0, 4.4); w.add(P.tendedero({ len: 2.6, seed: 6 }), 107.2, -49, 0, 4.1); pile(106.5, -70, 90, 1);
    w.add(P.maceta({ kind: 'floor', seed: 3 }), 98.2, -61, 0); w.add(P.cantaro({ kind: 'tinaja', seed: 2 }), 102, -63, 0); w.add(U2.cordon({ len: 1.8 }), 93.4, -61.6, 90);

    // ---------- Plaza de Doña Elvira, with the shut chapel (turn one): safe ----------
    F = framed(w, 108.6, -36.75, -13.2);     // the chapel was written at (0, 8), looking down the square
    F.add(K.wall({ w: 4.86, h: 7.4, t: 0.5, mat: 'ladrillo', zocalo: 'piedra', coping: 'teja' }), 0, 7.75, 0); F.box('ladrillo', [4.8, 7.4, 0.9], [0, 3.7, 7.1]);
    F.add(U.arch({ span: 2, h: 3.7, depth: 0.5, kind: 'pointed', mat: 'piedra' }), 0, 8.2, 0); F.box('madera', [2, 3.6, 0.12], [0, 1.8, 8.08]); for (const y of [0.9, 1.9]) put('hierro', [2, 0.1, 0.04], [0, y, 8.16]);
    put('maderaClara', [2.5, 0.2, 0.06], [0, 1.45, 8.5], 0, { tilt: [0, 0.42] }); put('maderaClara', [2.5, 0.2, 0.06], [0, 1.45, 8.57], 0, { tilt: [0, -0.42] });   // boarded up
    F.add(P.campana({ r: 0.42 }), -4.6, 9.6, 20); F.add(tune(P.vela({ n: 5, seed: 2 }), { k: 0.8, range: 7 }), 1.7, 8.75, 0); F.point('penas', -1.75, 9.1, 0, 20); F.sign('Capilla de la Buena Muerte', 0, 4.9, 8.02, 0, { w: 1.3, h: 0.5 });
    const poster = U2.wanted({ stage: 2 }), pq = F.at(1.95, 8.05); poster.position.set(pq[0], 1.65, pq[1]); poster.rotation.y = -13.2 * RAD; w.root.add(poster); F.point('cartel', 1.95, 9.0, 0, 180);
    F = w;
    w.add(U.fountain({ kind: 'patio' }), 102.6, -12.5, 0); w.point('fuente', 102.6, -12.5, 0);
    [[104.4, -17.6], [99.6, -7.6], [105.4, -7.4], [96, -14], [110.6, -21], [111, -10], [93, -3.6], [108.6, 0.4], [100.4, -22.6]].forEach(([x, z], i) => w.add(P.naranjo({ seed: 51 + i, h: 4.4 + (i % 3) * 0.3 }), x, z, i * 47));
    w.add(tune(P.farol({ kind: 'post' }), { k: 0.8, range: 9 }), 104.8, -19.6, 0); w.add(tune(P.farol({ kind: 'post' }), { k: 0.8, range: 9 }), 101.2, -5.2, 0); w.point('plaza1', 98.6, -21.6, 0, 0); w.point('bocaB', 97.2, 2, 0, 0);
    // between two houses, a door that was shut in 1492 and never opened with its own key again: swept, with the broom still there, and the slot of the mezuzah in the jamb
    F = framed(w, 91.7, -16.4, 71.44);
    F.add(K.wall({ w: 2.72, h: 4.5, t: 0.5, mat: 'cal', zocalo: 'albero', zocaloH: 0.9, coping: 'teja', openings: [{ x: 0, w: 0.95, h: 1.95 }] }), 0, -0.18, 0); const vieja = F.add(K.door({ w: 0.95, h: 1.95, kind: 'plank', frame: 'piedra', t: 0.5 }), 0, -0.18, 0); F.box('negro', [2.6, 4.3, 0.1], [0, 2.15, -0.75]);
    put('piedra', [1.5, 0.13, 0.5], [0, 0.065, 0.3]); put('negro', [0.035, 0.15, 0.02], [0.64, 1.5, 0.137], 0, { tilt: [0, 0.35] });
    { const e = new THREE.Group(), q = P.escoba({ seed: 2 }); q.rotation.set(-0.15, 0.1, 0.05); e.add(q); e.name = 'escoba'; F.add(e, -0.95, 0.3, 0); }
    F.add(P.maceta({ kind: 'floor', seed: 12 }), 1.12, 0.32, 40); wallLamp(-0.62, 0.08, 0, { k: 0.95, range: 7, y: 2.5 });
    F.point('sefardi', -0.55, 1.05, 0, 150); F.point('sefEspe', 1.35, 1.75, 0, 240); F.point('sefMad0', -1.75, 2.0, 0, 140); F.point('sefMad1', 0.42, 0.98, 0, 180); F.point('sefACam', 2.7, 4.3, 1.5); F.point('sefMira', -0.1, 0.6, 1.25); F.point('sefCerrCam', -0.3, 0.68, 1.27); { const l = vieja.anchor('lock'); w.point('sefCerradura', l.x, l.z, l.y, 71.44); }
    F = framed(w, 95.62, 4.76, 173.74);      // the tile of Calle Vida, at the very corner of the Calle de la Muerte, with a lamp that somebody keeps
    { const l = F.at(0, 0.02); w.sign('Vida', l[0], 1.72, l[1], 173.74, { w: 0.42, h: 0.3 }); } put('ladrillo', [0.26, 0.05, 0.16], [-0.42, 1.38, 0.08]); { const c = P.candil(); c.userData.lights = []; F.add(c, -0.42, 0.09, 0, 1.4); F.lamp([-0.5, 1.75, 0.85], { color: WARM, intensity: 0.42, range: 5 }); } F.point('vida', 0, 0.5, 0, 180); F.point('vidaEspe', 0.25, 1.35, 0, 190); F.point('vidaCam', -0.95, 1.9, 1.72); F.point('vidaTeja', -0.05, 0, 1.68);
    F = w;
    const chair = U2.patrolChair(); chair.userData.lights = []; w.add(chair, 104.4, 3.4, 86); const beacon = chair.getObjectByName('beacon'), siren = w.lamp([104.4, 2.5, 3.4], { color: 0xff4a32, intensity: 0.5, range: 7 });

    // ---------- Calle Susona: the checkpoint. Its cold lamps reach from wall to wall ----------
    wallLamp(93.55, 20.2, 82, { cold: true, k: 1.7, range: 10 }); wallLamp(95.75, 22.6, -98, { cold: true, k: 1.7, range: 10 }); wallLamp(97.9, 8.4, -98, { k: 0.8, range: 6 }); wallLamp(93.0, 37.6, 85, { k: 0.9, range: 7 });
    w.add(P.silla({ seed: 5 }), 95.3, 24.6, 200); w.point('b1', 94.8, 19.6, 0, 172); w.point('b1b', 93.9, 23.4, 0, -10); if (U2?.banner) w.add(U2.banner({ h: 3.4 }), 95.9, 17.4, -98);
    // the way round by the Callejón del Agua, and the garden with its pool: hedges as tall as a man
    for (const [x, z, sx, sz] of [[74.2, 33.6, 0.9, 4.6], [73.6, 41.4, 2.2, 0.9], [64.4, 36.4, 0.9, 5.6], [64.6, 27.4, 0.9, 4.4], [76.2, 25, 0.9, 5]]) w.add(sz > sx ? P.seto({ w: sz, d: sx, seed: Math.round(x + z) }) : P.seto({ w: sx, d: sz, seed: Math.round(x + z) }), x, z, sz > sx ? 90 : 0);
    w.box('piedra', [6, 0.5, 0.35], [68.7, 0.25, 38.2]); w.box('piedra', [6, 0.5, 0.35], [68.7, 0.25, 41.6]); for (const x of [65.7, 71.6]) w.box('piedra', [0.35, 0.5, 3.7], [x, 0.25, 39.9]); w.water(65.9, 38.4, 71.4, 41.5, 0.36);
    for (const [x, z, s] of [[74.6, 21.6, 61], [75.4, 30.6, 62], [70.2, 30, 63], [69.4, 22.4, 64], [61.6, 33, 65], [55, 27, 66]]) w.add(P.naranjo({ seed: s, h: 4.2 + (s % 3) * 0.4 }), x, z, s * 40);
    w.add(P.maceta({ kind: 'floor', seed: 4 }), 73, 38, 0); w.add(P.maceta({ kind: 'floor', seed: 7 }), 73, 42.6, 0); w.add(U.fountain({ kind: 'wall' }), 57.4, 37.35, 180); w.add(P.buganvilla({ w: 5, h: 2.6, seed: 4 }), 76.6, 18.7, 15, 4);
    wallLamp(84.7, 13.6, -107, { k: 0.8, range: 6.5 }); wallLamp(80.9, 48, -90, { k: 1, range: 8 }); w.sign('Callejón del Agua', 86.3, 2.7, 5.4, -105, { w: 0.9, h: 0.36 }); pile(82.6, 20.4, 75, 1);
    w.point('b2a', 85.6, 5.2, 0); w.point('b2b', 81.4, 21, 0); w.point('b2c', 78.4, 32.8, 0); w.point('b2d', 75.2, 43.6, 0); w.point('b2e', 63.4, 43.6, 0); w.point('b2f', 62, 28, 0);
    // Calle Pimienta, roofed over: the drain, behind a locked door
    w.add(K.wall({ w: 3.3, h: 5.4, t: 0.4, mat: 'almagra', zocalo: 'piedra', coping: 'teja', openings: [{ x: 0, w: 1.3, h: 2.3 }] }), 129.85, 8.2, 176); w.door('atajoB', K.door({ w: 1.3, h: 2.3, kind: 'iron', frame: 'piedra', t: 0.4 }), 129.85, 8.2, 176, { locked: true, pins: 3, kind: 'hierro', title: 'El husillo de la calle' });
    { const line = plan.streets.find(q => q.n === 'Calle Pimienta').p, WET = 'piedraHumeda'; for (let i = 1; i < line.length; i++) { const [ax, az] = line[i - 1], [bx, bz] = line[i], L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(L / 3)), r = Math.atan2(bx - ax, bz - az) / RAD; for (let k = 0; k < n; k++) { const x = ax + (bx - ax) * (k + 0.5) / n, z = az + (bz - az) * (k + 0.5) / n; if (z < 9.4 || z > 46.6) continue; w.box(WET, [4.2, 0.3, L / n + 0.2], [x, 3.05, z], r, { nav: false }); if (k % 2) { put(WET, [3.4, 0.3, 0.4], [x, 2.75, z], r); for (const s of [-1, 1]) put(WET, [0.24, 2.9, 0.4], [x + Math.cos(r * RAD) * s * 1.22, 1.45, z - Math.sin(r * RAD) * s * 1.22], r); } } } }
    for (const [x, z, n, s, k] of [[129.4, 14, 3, 5, 0.6], [128.2, 27, 4, 6, 0.8], [126.6, 41, 2, 8, 0.6]]) w.add(tune(P.vela({ n, seed: s }), { k, range: 7 }), x, z, 0); clutter(w, 129, 33, { n: 2, r: 0.3, kinds: ['barril'], seed: 9 }); wallLamp(112, 50.35, 180, { k: 0.8, range: 6.5 });

    // ---------- Susona's square (turn two), half way down her street: safe ----------
    F = framed(w, 53.31, 35.95, -4.2);     // her house was written at x 54, looking west
    F.ground('adoquin', 53.2, 11, 61.3, 21, 0.003);      // no real street under it: the room needs a floor of its own
    // her house: a front with one door, a room behind it
    F.add(K.wall({ w: 10, h: 3.4, t: 0.4, mat: 'cal', zocalo: 'almagra', trim: 'almagra', coping: 'none', openings: [{ x: 0, w: 1.3, h: 2.5 }, { x: 3, w: 1, h: 1.5, y0: 1.15 }] }), 54.2, 16, -90);
    F.add(K.wall({ w: 10, h: 3.9, t: 0.4, mat: 'cal', trim: 'almagra', coping: 'teja' }), 54.2, 16, -90, 3.4); put('almagra', [0.12, 0.16, 10], [53.96, 3.42, 16]);
    F.add(K.window({ w: 1, h: 1.5, reja: true, shutters: true, lit: false, trim: 'almagra', seed: 4 }), 54.02, 19, -90, 1.15); F.add(K.window({ w: 1, h: 2, balcony: true, lit: false, trim: 'almagra', seed: 5 }), 54, 16, -90, 4.1); F.add(K.window({ w: 0.9, h: 1.5, reja: false, lit: false, trim: 'almagra', seed: 7 }), 54, 19, -90, 4.5); F.add(K.window({ w: 0.9, h: 1.5, reja: false, lit: false, trim: 'almagra', seed: 8 }), 54, 13, -90, 4.5);
    F.door('susona', K.door({ w: 1.3, h: 2.5, frame: 'almagra', t: 0.4 }), 54.2, 16, -90, { script: true, locked: true });
    put('barro', [6.8, 0.04, 9.6], [57.7, 0.012, 16]); F.box('madera', [7, 0.25, 10], [57.7, 3.35, 16]);
    for (let i = 0; i < 6; i++) put('madera', [6.8, 0.18, 0.18], [57.7, 3.14, 11.8 + i * 1.7]);
    F.box('yeso', [6.8, 3.3, 0.3], [57.7, 1.65, 11.1]); F.box('yeso', [6.8, 3.3, 0.3], [57.7, 1.65, 20.9]); F.box('yeso', [0.4, 3.3, 10], [61.2, 1.65, 16]); put('almagra', [0.04, 1, 9.6], [60.98, 0.5, 16]);
    F.add(P.mesa({ r: 0.55 }), 59.2, 14, 0); F.blocker([1, 0.75, 1], [59.2, 0.37, 14]); F.add(P.silla({ seed: 11 }), 58.3, 13.6, 70); F.add(P.silla({ seed: 12 }), 59.6, 15.1, 190); F.add(tune(P.vela({ n: 2, seed: 11 }), { k: 0.8, range: 7 }), 59.2, 14, 0, 0.75);
    F.add(P.arca({ w: 1.4, d: 0.62, h: 0.66, seed: 3 }), 60.62, 18.4, -90); F.add(P.cantaro({ kind: 'cantaro', seed: 5 }), 60.5, 12, 0); F.sign('1481', 60.97, 1.9, 16.4, -90, { w: 0.5, h: 0.26 });
    // what was left in it: a rug, a shelf with the crockery nobody came back for, a broom, a basin on the chest
    F.add(P.manta({ kind: 'lana', seed: 6 }), 58.3, 17.1, 82, 0.03); { const Y = 1.46, Z = 20.6; put('madera', [2.1, 0.04, 0.26], [58.2, Y, Z]); for (const x of [57.4, 59]) { put('hierro', [0.03, 0.2, 0.012], [x, Y - 0.12, 20.742]); put('hierro', [0.03, 0.012, 0.22], [x, Y - 0.026, 20.63]); put('hierro', [0.024, 0.012, 0.25], [x, Y - 0.115, 20.65], 0, { tilt: [0.75, 0] }); }
      for (const [k, x, s, r] of [['botijo', 57.42, 3, 40], ['cantaro', 57.86, 7, 200], ['lebrillo', 58.98, 4, 0]]) F.add(P.cantaro({ kind: k, seed: s }), x, Z, r, Y + 0.02); }
    F.add(P.cesta({ fruit: false, seed: 5 }), 60.45, 19.75, 30, 0.03); { const e = new THREE.Group(), q = P.escoba({ seed: 7 }); q.rotation.set(-0.16, 0.4, 0.04); e.add(q); e.name = 'escoba'; F.add(e, 55.1, 20.4, 180, 0.03); }
    // and what a house of merchants had in 1481: a bed made, books, a spinning wheel by the window, the brazier gone cold, the lamp of eight lights on the shelf
    F.add(P.cama({ seed: 9 }), 56.05, 11.95, 90, 0.03); F.add(P.estante({ w: 1.25, h: 1.9, d: 0.32, rows: 4, bays: 1, que: 'biblioteca', mat: 'madera', seed: 14 }), 58.35, 11.42, 0, 0.03); F.add(P.forma('rueca', { solid: [1.0, 0.8, 0.3] }), 56.25, 19.95, 186, 0.03); F.add(P.forma('brasero', { solid: [0.72, 0.18, 0.72] }), 57.5, 13.75, 20, 0.03); F.add(P.forma('januquia'), 58.43, 20.66, 180, 1.48); F.add(P.banca({ w: 1.35, h: 0.46, d: 0.34, seed: 6 }), 60.72, 16.35, 90, 0.03);
    // the tile beside the door, in its little shrine; the skull itself is a character ('susona')
    const nz = 14.35; put('azulejoA', [0.06, 1.0, 0.86], [53.97, 1.78, nz]); for (const s of [-1, 1]) put('ladrillo', [0.16, 1.1, 0.1], [53.93, 1.8, nz + s * 0.46]);
    put('piedra', [0.34, 0.08, 1.16], [53.86, 1.26, nz]); put('teja', [0.42, 0.07, 1.24], [53.84, 2.42, nz], 0, { tilt: [0, 0.3] });
    F.sign('Susona', 53.93, 1.43, nz, -90, { w: 0.44, h: 0.17 }); F.add(tune(P.candil(), { k: 0.4, range: 6 }), 53.72, nz + 0.4, -90, 1.3); F.add(P.maceta({ kind: 'floor', seed: 6 }), 53.6, 12.8, 0);
    F.point('susona', 53.93, nz, 1.54, -90);
    F.add(U2.buzon(), 53.55, 12.3, -90); F.sign('Calle Susona', 53.96, 2.75, 12.6, -90, { w: 0.8, h: 0.34 }); F.zone('casa', 54.6, 11, 61, 21);
    { const pt = (n, x, z, yaw = 0, y = 0) => F.point(n, x, z, y, yaw); pt('plaza2', 47.4, 15.4, 90); pt('anteSusona', 51.9, 14.5, 90); pt('madSusona', 52, 15.8, 90); pt('dentro', 56.4, 17.6, -90); pt('madDentro', 57.2, 16.7, -90); pt('umbral', 52.6, 16, 90);
      pt('ortizS', 51.2, 15.7, 90); pt('benitezS', 50.2, 17.5, 90); pt('famS', 49.7, 14.2, 60); pt('camS1', 51.7, 13.5, 0, 1.75); pt('camS2', 52.75, 14.7, 0, 1.72); pt('camS3', 51.6, 13.0, 0, 1.85); pt('camR1', 56, 16.95, 0, 1.55); pt('camCasa', 59.9, 19.6, 0, 1.9); }
    F = w;
    w.add(P.naranjo({ seed: 71, h: 4.6 }), 98, 56.8, 0); w.add(P.naranjo({ seed: 72, h: 4.4 }), 99, 47.6, 0); wallLamp(96.35, 50.6, 95, { k: 0.9, range: 7 }); w.add(P.maceta({ kind: 'floor', seed: 16 }), 96.6, 58.4, 0);
    w.point('finB', 99.2, 50.4, 0, 60); w.point('ortizS0', 93.9, 38.4, 0, 0); w.point('benS0', 93.4, 36.4, 0, 0); w.point('famS0', 94, 34.8, 0, 0); w.point('ortizSfuera', 94.2, 33, 0, 180);

    // ---------- by the Callejón del Agua to Calle Judería, the hardest: a garden on the right, a corral on the left ----------
    wallLamp(93.6, 67.3, 183, { k: 1.1, range: 7.5 }); wallLamp(73.55, 52, 86, { k: 1.1, range: 8 }); wallLamp(60.2, 48.6, -86, { cold: true, k: 1.6, range: 9.5 }); wallLamp(57.55, 13.4, 78, { k: 0.8, range: 6.5 }); wallLamp(62.3, -9, 77, { k: 0.9, range: 7 });
    pile(86.2, 56.2, 0, 3); pile(75, 61.4, 0, 3); pile(79.6, 45.4, 90, 2); pile(60.6, 24.6, 90, 2); pile(62.4, 40, 90, 3); arquillo(100.7, 67.1, 0, 2.5, { h: 3.1 }); w.sign('Calle Judería', 60.6, 2.7, 46.8, -88, { w: 0.9, h: 0.36 });
    w.point('bocaC', 100.6, 61.4, 0, 0); w.point('c1a', 91.4, 68.9, 0); w.point('c1b', 76.6, 47.4, 0); w.point('ortizC', 59.6, 43.4, 0, 90); w.point('c2a', 60, 4, 0); w.point('c2b', 60.4, 23, 0); w.point('c2c', 59.4, 40.6, 0); w.point('c2d', 58.4, 52, 0); w.point('c2e', 57.2, 65, 0);
    // the covered nook at the end of the street, on the left
    w.box('madera', [4.6, 0.2, 3.4], [57.8, 2.95, -1.3], -22, { nav: false }); w.box('piedra', [0.7, 0.45, 0.5], [56.4, 0.22, -3.2]); w.point('bolsa', 58.2, -0.9, 0, 90); w.point('bolsaMad', 57, -1.7, 0, 90);
    // the corral, with its shut door north and the cupboard with the cache
    F = framed(w, 17.8, 69, 0); F.ground('adoquin', 23.6, -20.6, 37.4, -3.6, 0.002); F.ground('adoquin', 36.8, -8.3, 39.6, -4.7, 0.003);
    wallRun(F, 36.8, -4.75, 38.6, -4.75, { h: 5 }); wallRun(F, 36.8, -8.25, 38.6, -8.25, { h: 5 }); arquillo(38, -6.5, 90, 3.06, { h: 3.1 });
    row(37, -4, 24, -4, 180, { depth: 4 }); tapia(37.18, -14, -90, 11.7, 3.8); wallRun(F, 37.2, -5, 37.2, -3.9, { h: 5 });
    F.add(K.wall({ w: 13.4, h: 4.4, t: 0.4, mat: 'albero', zocalo: 'piedra', openings: [{ x: 0, w: 1.3, h: 2.5 }] }), 30.5, -20.2, 0); F.door('atajoC', K.door({ w: 1.3, h: 2.5, t: 0.4 }), 30.5, -20.2, 0, { locked: true, pins: 3, kind: 'bronce', title: 'La puerta del corral' });
    F.add(K.wall({ w: 16.4, h: 4.4, t: 0.4, mat: 'cal', zocalo: 'piedra', openings: [{ x: 1.4, w: 1.1, h: 2.1 }] }), 23.8, -12, 90); F.door('alacena', K.door({ w: 1.1, h: 2.1, kind: 'iron', t: 0.4 }), 23.8, -13.4, 90, { locked: true, pins: 4, kind: 'plata', title: 'La alacena del converso', duende: 6 });
    F.box('ladrillo', [2.6, 3, 0.3], [22.3, 1.5, -14.7]); F.box('ladrillo', [2.6, 3, 0.3], [22.3, 1.5, -12.1]); F.box('ladrillo', [0.3, 3, 2.9], [20.9, 1.5, -13.4]); F.box('ladrillo', [2.9, 0.3, 2.9], [22.3, 3, -13.4]);
    put('madera', [0.5, 0.06, 2.2], [21.3, 1.1, -13.4]); put('madera', [0.5, 0.06, 2.2], [21.3, 1.7, -13.4]); F.add(P.cantaro({ kind: 'botijo', seed: 4 }), 21.3, -14, 0, 1.13); F.add(tune(P.vela({ n: 2, seed: 14 }), { k: 0.5, range: 5 }), 21.3, -12.8, 0, 1.13);
    F.add(P.naranjo({ seed: 85, h: 5.4 }), 30.5, -11.6, 0); F.add(P.tendedero({ len: 6, seed: 12 }), 33.6, -16.5, 0, 3.4); F.add(P.cantaro({ kind: 'tinaja', seed: 3 }), 25, -5.2, 0); F.add(P.cantaro({ kind: 'tinaja', seed: 5 }), 26.1, -5, 0); F.add(P.silla({ seed: 21 }), 32.6, -9.6, 200); F.add(P.maceta({ kind: 'floor', seed: 9 }), 36.3, -10.4, 0); F.add(P.maceta({ kind: 'floor', seed: 12 }), 35.4, -19.2, 0); clutter(F, 26, -17.6, { n: 3, kinds: ['caja', 'cesta', 'barril'], seed: 13 });
    wallLamp(31.9, -19.98, 0, { k: 0.8, range: 7 }); put('tierra', [1.9, 0.05, 1.9], [30.5, 0.012, -11.6]); for (const [x, z, a, c] of [[0, 1, 2.12, 0.11], [0, -1, 2.12, 0.11], [1, 0, 0.11, 1.9], [-1, 0, 0.11, 1.9]]) put('ladrillo', [a, 0.09, c], [30.5 + x * 1.005, 0.03, -11.6 + z * 1.005]);   // a yard of cobbles; earth only round the orange tree
    F = w; w.point('corral', 52.3, 61.6, 0, -90);
    // the way round behind it, into the passage of the Apeadero
    way(33.8, 45, 50.2, 48.9); wallRun(w, 34.9, 44.9, 50.4, 44.9, { h: 5 }); wallRun(w, 34.9, 48.95, 41.6, 48.95, { h: 5 }); wallRun(w, 50.3, 44.8, 50.3, 49, { h: 5 }); gutter(35, 46.6, 48.4, 47); w.add(tune(P.vela({ n: 2, seed: 18 }), { k: 0.5, range: 5 }), 42, 45.5, 0);
    w.add(tune(P.vela({ n: 3, seed: 19 }), { k: 0.6, range: 6 }), 29.8, 14.4, 0); w.add(tune(P.vela({ n: 2, seed: 20 }), { k: 0.5, range: 5 }), 27.8, -8, 0); clutter(w, 33, 30, { n: 2, r: 0.3, kinds: ['caja'], seed: 21 });

    // ---------- the Patio de Banderas and the Puerta de Carmona ----------
    w.add(U.cityWall({ len: 15.6, h: 8, towers: 0 }), 32.4, -53.1, 0); w.add(U.cityWall({ len: 15.8, h: 8, towers: 0 }), 61.7, -53.1, 0);
    const gate = F.door('carmona', tune(U.gate({ kind: 'real' }), { cold: true, k: 1.7, range: 11 }), 47, -53.8, 0, { script: true, locked: true, inward: true, swing: 1.25, open: true });
    for (const s of [-1, 1]) wallRun(F, 47 + s * 3.4, -63.6, 47 + s * 3.4, -55.4, { h: 7, mat: S }); F.box(S, [7.4, 0.4, 8.4], [47, 6.4, -59.6], 0, { nav: false }); F.box('negro', [6.6, 6.4, 0.3], [47, 3.2, -62.6]); cancela(F, 47, -56.6, 6.5, 3.2, 0, { tall: 6 });
    F.sign('Puerta de Carmona', 47, 7.75, -51.72, 0, { w: 2.2, h: 0.6 });
    const key = P.llaveGrande({ kind: 'plata' }); key.name = 'llave'; key.scale.setScalar(1.9); key.position.set(2.02, 1.72, 0.16); key.rotation.set(Math.PI / 2, 0.5, 0); gate.h.dyn('leafL')?.add(key);
    for (const x of [38.6, 55.4]) for (const z of [-36.5, -45]) { F.add(U.column({ h: 4.4, kind: 'pier' }), x, z, 0); F.box('piedra', [1.5, 0.5, 1.5], [x, 0.25, z]); F.box('piedra', [1.3, 0.3, 1.3], [x, 4.5, z], 0, { nav: false }); }
    pile(41.6, -44.4, 0, 3); pile(52.2, -43.6, 0, 3); pile(43.4, -33.4, 0, 3); pile(36.2, -40.6, 90, 3); clutter(F, 65.6, -31, { n: 3, kinds: ['barril', 'caja'], seed: 17 });
    if (U2?.checkpoint) F.add(tune(U2.checkpoint(), { cold: true, k: 0.9, range: 7 }), 47.4, -43, 0); if (U2?.banner) { F.add(U2.banner({ h: 3.6 }), 41.2, -50.6, 0); F.add(U2.banner({ h: 3.6 }), 52.8, -50.6, 0); }
    flags(45.2, -51.4, 48.8, -28);
    // candles somebody leaves for the dead Llavise. Their flames are live, so that a gloved hand can put them out
    const velas = [[44.75, -50.5, 23], [49.25, -50.6, 24]].map(([x, z, sd]) => { const v = tune(P.vela({ n: 5, seed: sd }), { k: 0.55, range: 5 }); v.traverse(o => { if (o.isMesh && o.material === M.llama) { o.name = 'llamas'; o.userData.dynamic = true; } }); return F.add(v, x, z, 0); });
    for (const x of [29.6, 64.4]) for (const z of [-24, -36.5, -45]) { w.add(U.column({ h: 4.4, kind: 'pier' }), x, z, 0); w.box('piedra', [1.5, 0.5, 1.5], [x, 0.25, z]); w.box('piedra', [1.3, 0.3, 1.3], [x, 4.5, z], 0, { nav: false }); }
    pile(59.6, -24.6, 0, 3); pile(52.6, -31, 0, 3); pile(60.4, -37.4, 90, 3); pile(41, -24, 0, 3); pile(33.4, -29, 90, 3); for (const [x, z, s] of [[36, -19.6, 91], [46, -18.6, 92], [56, -18, 93], [28.6, -31, 94], [66, -27, 95]]) w.add(P.naranjo({ seed: s, h: 4.6 + (s % 3) * 0.3 }), x, z, s * 30);
    w.sign('Patio de Banderas', 62.2, 3, -14.3, 172, { w: 1.1, h: 0.4 }); flags(45.2, -28, 48.8, -20);
    // the way down to the Baños, east
    F = framed(w, 8.75, 0, 0);
    F.add(K.wall({ w: 3.3, h: 6.4, t: 0.5, mat: 'piedra', coping: 'teja', openings: [{ x: 0, w: 1.7, h: 2.8, kind: 'arch' }] }), 60.25, -42.5, -90); F.door('banos', K.door({ w: 1.7, h: 2.8, kind: 'iron', arch: 'round', frame: 'piedra', t: 0.5 }), 60.25, -42.5, -90, { script: true, locked: true });
    F.sign('Los Baños', 59.98, 3.5, -42.5, -90, { w: 1.0, h: 0.34 });
    for (let i = 0; i < 9; i++) F.box(S, [0.42, 0.5, 2.6], [61.75 + i * 0.36, -0.42 - i * 0.18, -42.5]);
    F.box(S, [6, 7, 0.4], [63.4, 0.6, -44]); F.box(S, [6, 7, 0.4], [63.4, 0.6, -41]); F.box(S, [6, 0.4, 3.4], [63.4, 3.6, -42.5]); F.box(S, [0.4, 7, 3.4], [66.2, 0.6, -42.5]); F.box(S, [2, 0.4, 2.6], [65.4, -2.1, -42.5]); F.lamp([65, -0.6, -42.5], { color: 0x3fb6c8, intensity: 0.9, range: 6 });

    for (const s of [-1, 1]) F.box('cal', [0.5, 6, 0.6], [60.3, 3, -42.5 + s * 1.9]);
    { const pt = (n, x, z, yaw = 0, y = 0) => F.point(n, x, z, y, yaw); pt('verjaLuz', 58.7, -41, -120); pt('banos', 58.4, -42.6, 90); pt('banosFin', 60.6, -42.5, 90); }
    F = w;

    // ---------- lanterns that are carried: the chapter moves these with whoever holds one ----------
    const carried = []; for (let i = 0; i < 6; i++) carried.push(w.lamp([26, -30 - i, 6], { color: COLD, intensity: 0, range: 5.5 }));

    // ---------- things to find ----------
    const some = (k, list) => { for (const [x, z] of list) w.pickup(k, x, z, 0); };
    some('orange', [[94.8, -91], [93.2, -83], [105.4, -80.6], [99.6, -62.4], [96.6, -13], [105.2, -9], [110, -19.4], [81.8, 24], [74.4, 32], [98.6, 58], [100.4, 46.6], [77.4, 57], [62.8, 34.6], [56.6, -2.6], [57.6, -0.2], [30.6, 13.8], [49.2, 58.6]]);
    some('duende', [[107.6, -45], [100.8, -25.6], [70.4, 44], [126.8, 38], [52.6, 50.4], [34, 50.4], [31.4, -48.6], [66.8, -18.6]]);
    w.pickup('tile', 79.2, 20.4, 0, { codex: 'tile_susona', n: 2 }); w.pickup('tile', 40.2, 55.6, 0, { codex: 'tile_sanjorge', n: 5 });

    // ---------- named places of the last square ----------
    const pt = (n, x, z, yaw = 0, y = 0) => w.point(n, x, z, y, yaw);
    pt('d1', 42.6, -48.6, 0); pt('d2', 51.6, -48.6, 0); pt('d3a', 37, -39.4); pt('d3b', 57, -39.6); pt('arco', 47, -51.0, 180); pt('arcoMad', 46, -51.6, 180); pt('llaveMad', 46.1, -51.7, 180); pt('giganta', 57, -53.0, -20, 6.5); pt('camLlave', 48.7, -50.4, 0, 1.95); pt('mirKey', 46.4, -53, 0, 1.75); pt('lucVela', 45.5, -49.4, 200); pt('lucVela2', 48.6, -49.6, 150); pt('giganta2', 53, -46.4, -60);
    pt('lucero0', 43.4, -39.4, 180); pt('lucero', 46.8, -47.4, 180); pt('luz1', 45.3, -46.4, 180); pt('luz2', 48.4, -46.3, 180); pt('espeL', 47.4, -49.8, 0); pt('madL', 46, -50.1, 0); pt('fam1', 42.3, -49, 110); pt('fam2', 49.8, -48.6, -120);
    pt('camGate', 46.4, -26.6, 0, 2.3); pt('camGiganta', 52.2, -45.4, 0, 1.6); pt('camLucero', 45.4, -51, 0, 1.75);
    w.zone('patio', 24, -53, 70, -14.5);
    w.handles = { map, gate, key, carried, velas, poster, siren, beacon };
  },
};
