// La Calle de la Muerte, Below: a street of shut doors that turns twice, from the market's back door (south) to
// the Puerta de Carmona (north). Walked in this order (metres, x east, z south):
//   entry square (0, 61) -> stretch A north (x 0, z 54..24), with a dark lane behind it (x -13.5) -> square with the
//   chapel (0, 16) -> stretch B east (z 16, x 8..40), with a garden north of it and a drain passage south of it ->
//   Susona's square (47, 16) -> stretch C north (x 47, z 8..-28), with a lane east of it and a dead-end courtyard west
//   of it -> the esplanade of the gate (47, -40).
// Stealth reads off the lamps, so every lamp here is placed by hand: houses and arches come without their own.
import * as THREE from 'three';
import { houseRow, wallRun, vault, stall, clutter } from './lib.js';

const COLD = 0xeaf0ff, WARM = 0xffb45e;
let coldGlass = null;
/** A sheet of printed paper or tape, for what the second monument set has no piece for yet. */
function printed(w, h, draw, px = 512) { const c = document.createElement('canvas'); c.width = px; c.height = Math.round(px * h / w); draw(c.getContext('2d'), c.width, c.height); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const q = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, roughness: 0.9, side: THREE.DoubleSide })); q.receiveShadow = true; return q; }
const TAPE = (c, W, H) => { c.fillStyle = '#efece2'; c.fillRect(0, 0, W, H); c.fillStyle = '#16181c'; c.font = `bold ${H * 0.72}px sans-serif`; c.textBaseline = 'middle'; const s = 'SANTO OFICIO · NO PASAR   '; for (let u = 6; u < W; u += c.measureText(s).width) c.fillText(s, u, H * 0.54); };
/** Espe, drawn by somebody who has now been told about the hoops, the fringe and the head torch. */
const POSTER = (c, W, H) => {
  const ink = '#1b1712', l = (...p) => { c.beginPath(); c.moveTo(p[0] * W, p[1] * H); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i] * W, p[i + 1] * H); c.stroke(); }, e = (x, y, a, b, fill) => { c.beginPath(); c.ellipse(x * W, y * H, a * W, b * H, 0, 0, 7); fill ? c.fill() : c.stroke(); };
  c.fillStyle = '#ddd0ab'; c.fillRect(0, 0, W, H); c.fillStyle = c.strokeStyle = ink; c.lineCap = c.lineJoin = 'round'; c.textAlign = 'center'; c.font = `bold ${W * 0.17}px serif`; c.fillText('SE BUSCA', W / 2, H * 0.14);
  c.fillStyle = '#c99a1c'; c.beginPath(); c.moveTo(W * 0.2, H * 0.73); c.quadraticCurveTo(W * 0.26, H * 0.58, W * 0.42, H * 0.56); c.lineTo(W * 0.58, H * 0.56); c.quadraticCurveTo(W * 0.74, H * 0.58, W * 0.8, H * 0.73); c.fill(); c.fillStyle = '#d8d8cc'; c.fillRect(W * 0.22, H * 0.68, W * 0.56, H * 0.018);
  c.fillStyle = ink; e(0.5, 0.35, 0.165, 0.155, true); c.fillStyle = '#ddd0ab'; e(0.5, 0.39, 0.12, 0.125, true); c.fillStyle = ink; c.beginPath(); c.moveTo(W * 0.37, H * 0.36); c.quadraticCurveTo(W * 0.42, H * 0.25, W * 0.63, H * 0.33); c.lineTo(W * 0.6, H * 0.27); c.lineTo(W * 0.4, H * 0.25); c.fill();
  c.lineWidth = 4; l(0.42, 0.36, 0.475, 0.365); l(0.53, 0.365, 0.585, 0.355); e(0.45, 0.385, 0.016, 0.011, true); e(0.555, 0.385, 0.016, 0.011, true); c.lineWidth = 3; l(0.505, 0.39, 0.52, 0.43, 0.495, 0.435); l(0.455, 0.468, 0.5, 0.473, 0.55, 0.46); e(0.37, 0.45, 0.018, 0.016); e(0.63, 0.45, 0.018, 0.016); c.fillRect(W * 0.46, H * 0.225, W * 0.08, H * 0.04); for (let i = 0; i < 9; i++) l(0.56 + i * 0.006, 0.42 + i * 0.008, 0.6 + i * 0.002, 0.41 + i * 0.008);
  c.font = `bold ${W * 0.085}px serif`; c.fillText('POR ABRIR', W / 2, H * 0.81); c.font = `${W * 0.052}px serif`; c.fillText('Moño no. Chaqueta sí. Reincidente.', W / 2, H * 0.87); c.fillText('Se gratificará por triplicado.', W / 2, H * 0.925);
};

export default {
  id: 'muerte', name: 'Calle de la Muerte', music: 'abajo', room: 0.45,
  build(w) {
    const { K, U, P, M } = w, U2 = w.eng.U2, D = 4.5; let seed = 20;
    w.mood('below', { hemi: 0.95, envI: 0.62 }); w.surface = 'step_stone';
    if (!coldGlass) { coldGlass = M.vidrio.clone(); coldGlass.color?.set(0xf4f7ff); coldGlass.emissive?.set(0xdfe9ff); }

    // ---------- small tools ----------
    const row = (ax, az, bx, bz, f, o = {}) => houseRow(w, ax, az, bx, bz, f, { depth: D, each: 5.6, lantern: false, lit: 0.05, seed: ++seed, ...o });
    /** Take the light out of a part: its lamps go, its glass turns black. */
    const dark = (part) => { part.userData.lights = []; part.traverse(o => { if (o.isMesh && o.material === M.vidrio) o.material = M.negro; }); return part; };
    /** Give a part's lamps a colour, a strength and a reach. */
    const tune = (part, { cold = false, k = 1.25, range = 8 } = {}) => { for (const l of part.userData.lights ?? []) { l.color = cold ? COLD : WARM; l.intensity = k; l.range = range; } if (cold) part.traverse(o => { if (o.isMesh && o.material === M.vidrio) o.material = coldGlass; }); return part; };
    const wallLamp = (x, z, rot, o = {}) => w.add(tune(P.farol({ kind: 'wall' }), o), x, z, rot, o.y ?? 2.75).lights;
    const arquillo = (x, z, rot, span, o = {}) => w.add(dark(K.arquillo({ span, h: 3.7, depth: 1.3, seed: ++seed, lit: false, trim: 'albero', ...o })), x, z, rot);
    const tapia = (cx, cz, rot, len, h = 3.3) => w.add(K.tapia({ w: len, h, seed: ++seed }), cx, cz, rot);
    /** Things to crouch behind that nobody can knock away: solid to feet and to eyes. */
    const pile = (x, z, rot = 0, n = 3) => { const R = [[0, 0, 0], [0.62, 0, 8], [0.28, 0.42, -12], [0.1, 0.84, 20], [0.7, 0.42, 14]]; for (let i = 0; i < Math.min(5, n + 1); i++) { const a = rot * Math.PI / 180, [ox, oy, r] = R[i]; w.add(P.caja({ seed: seed + i }), x + Math.cos(a) * (ox - 0.3), z - Math.sin(a) * (ox - 0.3), rot + r, oy); } w.blocker([1.35, n > 2 ? 1.65 : 1.0, 0.75], [x, n > 2 ? 0.82 : 0.5, z], rot); };
    const flags = (x0, z0, x1, z1) => w.box('losa', [Math.abs(x1 - x0), 0.03, Math.abs(z1 - z0)], [(x0 + x1) / 2, 0.008, (z0 + z1) / 2], 0, { collide: false });
    const gutter = (x0, z0, x1, z1) => w.box('piedraHumeda', [Math.abs(x1 - x0), 0.03, Math.abs(z1 - z0)], [(x0 + x1) / 2, 0.01, (z0 + z1) / 2], 0, { collide: false });
    const put = (mat, size, pos, rot = 0, o = {}) => w.box(mat, size, pos, rot, { collide: false, ...o });   // something to look at, not to bump into

    // ---------- ground and sky ----------
    w.ground('adoquin', -20, -64, 61.6, 76);
    vault(w, -20, -64, 72, 76, { y: 22, seed: 159, grates: 5 });

    // ---------- the entry square, under the back door of the market ----------
    row(8, 68, 2.6, 68, 180); row(-2.6, 68, -8, 68, 180);
    w.add(K.wall({ w: 5.4, h: 6.6, t: 0.5, mat: 'ladrillo', coping: 'teja', openings: [{ x: 0, w: 1.7, h: 2.8 }] }), 0, 68.25, 180);
    w.door('mercado', K.door({ w: 1.7, h: 2.8, t: 0.5, frame: 'piedra' }), 0, 68.25, 180, { script: true, locked: true });
    w.box('negro', [2.4, 3.4, 0.3], [0, 1.7, 69.4]);
    row(8, 54, 8, 68, -90); row(-8, 68, -8, 61, 90); row(-8, 58, -8, 54, 90, { depth: 4 });
    row(-8, 54, -3, 54, 0); row(3, 54, 8, 54, 0);
    flags(-8, 67.1, 8, 68); flags(-8, 54, -3, 54.9); flags(3, 54, 8, 54.9); flags(7.1, 54.9, 8, 67.1);
    stall(w, 'perdidos', 5.6, 60.6, -90, 4); w.point('paqui', 6.2, 60.6, 0, -90);
    wallLamp(-3.6, 67.95, 180, { k: 1, range: 8 }); wallLamp(7.98, 57.4, -90, { k: 0.9, range: 8 }); wallLamp(-7.98, 64.8, 90, { k: 0.8, range: 7 });
    w.add(P.naranjo({ seed: 41, h: 4.6 }), -4.6, 63.6, 30); clutter(w, 5.9, 65.9, { n: 3, kinds: ['caja', 'cesta'], seed: 3 }); clutter(w, -6.6, 55.6, { n: 2, kinds: ['barril', 'cantaro'], seed: 6 });

    // ---------- stretch A: the street, lit down its east side ----------
    arquillo(0, 51.4, 0, 6.06); row(3, 28.5, 3, 49.5, -90); row(-3, 49.5, -3, 40, 90); row(-3, 37, -3, 28.5, 90);
    gutter(-0.35, 24, 0.35, 54); flags(2.1, 24, 3, 54); flags(-3, 40, -2.1, 54); flags(-3, 24, -2.1, 37);
    wallLamp(2.98, 45.4, -90); wallLamp(2.98, 34.6, -90);
    wallLamp(2.98, 26.4, -90, { cold: true, k: 1.4 });
    pile(-2.35, 46.8, 90, 3); pile(-2.4, 30.4, 90, 2); w.add(P.barril({}), -2.55, 42.2, 0); w.blocker([0.6, 0.9, 0.6], [-2.55, 0.45, 42.2]);
    w.sign('Calle de la Muerte', 4.4, 2.6, 54.03, 0, { w: 0.9, h: 0.36 });
    // its dark lane, west: in from the square, out by the cross alley, or through a locked door at the end
    wallRun(w, -15.6, 61.25, -12.4, 61.25, { h: 5, zocalo: 'almagra' }); row(-15, 61, -15, 44, 90, { depth: 3.4 });
    tapia(-15.18, 38.6, 90, 10.8); w.add(P.naranjo({ seed: 44, h: 5.2 }), -17.2, 36, 0); w.add(P.naranjo({ seed: 45, h: 4.8 }), -17.4, 40.6, 0); row(-15, 33.2, -15, 18, 90, { depth: 3.4 });
    row(-12, 40, -12, 54, -90); row(-12, 24, -12, 37, -90);
    gutter(-13.7, 18, -13.3, 61); gutter(-15, 59.3, -8, 59.7);
    w.add(K.wall({ w: 3.04, h: 4.2, t: 0.4, mat: 'cal', openings: [{ x: 0, w: 1.3, h: 2.5 }] }), -13.5, 25, 0);
    w.door('atajoA', K.door({ w: 1.3, h: 2.5, kind: 'plank', t: 0.4 }), -13.5, 25, 0, { locked: true, pins: 2, kind: 'hierro', title: 'La puerta del callejón' });
    wallRun(w, -15.6, 17.75, -11.9, 17.75, { h: 5, zocalo: 'almagra' });
    w.add(tune(P.candil(), { k: 0.55, range: 5.5 }), -14.75, 56.4, 90, 1.7); put('ladrillo', [0.4, 0.06, 0.3], [-14.8, 1.67, 56.4]);
    w.add(P.tendedero({ len: 2.7, seed: 3 }), -13.5, 48.5, 0, 4.4); w.add(P.tendedero({ len: 2.7, seed: 6 }), -13.5, 31, 0, 4.1); pile(-14.3, 51, 90, 1);
    w.add(P.maceta({ kind: 'floor', seed: 3 }), -7.6, 39.5, 0); w.add(P.cantaro({ kind: 'tinaja', seed: 2 }), -9.6, 37.55, 0);

    // ---------- the square with the shut chapel (turn one): safe ----------
    row(-3, 24, -8, 24, 180); row(8, 24, 3, 24, 180); row(8, 8, 8, 13, -90); row(8, 19, 8, 24, -90); row(-8, 18, -8, 8, 90); row(-8, 24, -8, 21, 90, { depth: 4 });
    row(-8, 8, -2.4, 8, 0); row(2.4, 8, 8, 8, 0);
    w.add(K.wall({ w: 4.86, h: 7.4, t: 0.5, mat: 'ladrillo', zocalo: 'piedra', coping: 'teja' }), 0, 7.75, 0);                    // the chapel front
    w.add(U.arch({ span: 2, h: 3.7, depth: 0.5, kind: 'pointed', mat: 'piedra' }), 0, 8.2, 0); w.box('madera', [2, 3.6, 0.12], [0, 1.8, 8.08]); for (const y of [0.9, 1.9]) put('hierro', [2, 0.1, 0.04], [0, y, 8.16]);
    put('maderaClara', [2.5, 0.2, 0.06], [0, 1.45, 8.5], 0, { tilt: [0, 0.42] }); put('maderaClara', [2.5, 0.2, 0.06], [0, 1.45, 8.57], 0, { tilt: [0, -0.42] });   // boarded up
    w.add(P.campana({ r: 0.42 }), -5.4, 9.6, 20);
    w.add(U.fountain({ kind: 'patio' }), 0, 15.8, 0); w.add(P.naranjo({ seed: 51, h: 4.8 }), -5.2, 20.6, 0); w.add(P.naranjo({ seed: 52, h: 4.4 }), 5.4, 11, 0); w.add(P.naranjo({ seed: 53, h: 4.9 }), 5.3, 21, 0);
    w.add(tune(P.vela({ n: 5, seed: 2 }), { k: 0.8, range: 7 }), 1.7, 8.75, 0); w.point('penas', -1.75, 9.1, 0, 20);
    w.sign('Capilla de la Buena Muerte', 0, 4.9, 8.02, 0, { w: 1.3, h: 0.5 }); flags(-8, 8, 8, 8.9); flags(-8, 23.1, -3, 24); flags(3, 23.1, 8, 24);

    // ---------- stretch B: the street east. The checkpoint's cold lamps reach from wall to wall ----------
    row(12.5, 13, 16, 13, 0); arquillo(11, 16, 90, 6.06);
    tapia(17, 13.18, 0, 2); tapia(25.6, 13.18, 0, 10.8); tapia(34.35, 13.18, 0, 2.3);
    for (const x of [19.1, 32.1]) w.add(U.arch({ span: 2.2, h: 3.1, depth: 0.5, kind: 'round', mat: 'ladrillo', columns: false }), x, 13.18, 0);
    row(35.5, 19, 16.5, 19, 180);
    gutter(8, 15.65, 40, 16.35); flags(12.5, 18.1, 40, 19); flags(20.2, 13.36, 31, 14.2);
    wallLamp(24.6, 18.98, 180, { cold: true, k: 1.7, range: 10 }); wallLamp(27.4, 13.38, 0, { cold: true, k: 1.7, range: 10 }); wallLamp(13.8, 13.02, 0, { k: 0.9, range: 7 }); wallLamp(36.4, 18.98, 180, { k: 1, range: 7.5 });
    pile(16.9, 18.4, 0, 3); pile(33.9, 14.1, 0, 3); w.add(P.mesa({}), 28.6, 14.6, 0); w.add(P.silla({ seed: 5 }), 29.5, 14.4, 200); w.blocker([1, 0.75, 1], [28.6, 0.37, 14.6]);
    if (U2?.banner) w.add(U2.banner({ h: 3.4 }), 30.2, 13.9, 0);
    // the garden: a well under a grate, hedges as tall as a man, two ways in
    wallRun(w, 15.85, 1.6, 15.85, 13.2, { h: 4.2 }); wallRun(w, 35.65, 1.6, 35.65, 9, { h: 4.2 }); wallRun(w, 15.6, 1.85, 35.9, 1.85, { h: 4.2 });
    for (const [x, z, sx, sz] of [[22.6, 10.2, 3.8, 0.9], [29, 10.2, 3.4, 0.9], [20.4, 6.6, 0.9, 4.4], [31, 5.4, 0.9, 4.6], [25.8, 3.4, 4.6, 0.8]]) { w.box('hoja', [sx, 1.9, sz], [x, 0.95, z]); put('ladrillo', [sx + 0.24, 0.28, sz + 0.24], [x, 0.14, z]); }
    put('albero', [19, 0.03, 10.9], [25.7, 0.01, 7.5]); w.add(U.well(), 26, 6.6, 0);
    for (const [x, z, s] of [[18, 4.6, 61], [18.2, 9.4, 62], [33.6, 3.8, 63], [33.7, 8.6, 64], [23.2, 6.2, 65], [28.7, 7.4, 66]]) w.add(P.naranjo({ seed: s, h: 4.2 + (s % 3) * 0.4 }), x, z, s * 40);
    w.add(P.buganvilla({ w: 6, h: 2.6, seed: 4 }), 26, 2.12, 0, 4.2); w.add(P.maceta({ kind: 'floor', seed: 4 }), 24.3, 7.8, 0); w.add(P.maceta({ kind: 'floor', seed: 7 }), 27.7, 5.2, 0);
    // the drain passage, south: behind a locked door, under a ceiling, out into Susona's square
    w.add(K.wall({ w: 4.04, h: 7.2, t: 0.4, mat: 'almagra', zocalo: 'piedra', coping: 'teja', openings: [{ x: 0, w: 1.3, h: 2.3 }] }), 14.5, 19.2, 180);
    w.door('atajoB', K.door({ w: 1.3, h: 2.3, kind: 'iron', frame: 'piedra', t: 0.4 }), 14.5, 19.2, 180, { locked: true, pins: 3, kind: 'hierro', title: 'El husillo de la calle' });
    const S = 'piedraHumeda', box = (x0, z0, x1, z1, y0 = 0, y1 = 3) => w.box(S, [x1 - x0, y1 - y0, z1 - z0], [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], 0);
    box(12.6, 19.4, 13, 32.9); box(16, 19.4, 16.4, 29.5); box(12.6, 32.5, 47.4, 32.9); box(16.4, 29.1, 44, 29.5); box(43.6, 24.02, 44, 29.1); box(47, 24.02, 47.4, 32.5);
    box(12.6, 19.4, 16.4, 32.9, 2.9, 3.2); box(16.4, 29.1, 47.4, 32.9, 2.9, 3.2); box(43.6, 24.5, 47.4, 29.1, 2.9, 3.2);
    for (const x of [20, 25, 30, 35, 40]) { box(x - 0.2, 29.5, x + 0.2, 29.75, 0, 2.9); box(x - 0.2, 32.25, x + 0.2, 32.5, 0, 2.9); box(x - 0.2, 29.5, x + 0.2, 32.5, 2.6, 2.9); }
    gutter(14.2, 19.6, 14.8, 31.3); gutter(14.2, 30.7, 45.8, 31.3); w.add(tune(P.vela({ n: 3, seed: 5 }), { k: 0.7, range: 7 }), 15.6, 24.6, 0); w.add(tune(P.vela({ n: 4, seed: 6 }), { k: 0.8, range: 8 }), 32.4, 29.95, 0); w.add(tune(P.vela({ n: 2, seed: 8 }), { k: 0.6, range: 7 }), 44.4, 31.9, 0); clutter(w, 22.5, 32, { n: 2, r: 0.3, kinds: ['barril'], seed: 9 });

    // ---------- Susona's square (turn two): safe ----------
    row(40, 24, 40, 19, 90); row(40, 13, 40, 8, 90); row(44, 24, 40, 24, 180); row(54, 24, 47, 24, 180); row(40, 8, 44, 8, 0); row(50, 8, 54, 8, 0); row(54, 8, 54, 11, -90, { each: 3 }); row(54, 21, 54, 24, -90, { each: 3 });
    w.add(K.wall({ w: 3.6, h: 3.6, t: 0.4, mat: 'cal', coping: 'teja' }), 45.5, 24.2, 180, 2.9); w.add(U.arch({ span: 2.5, h: 2.9, depth: 0.4, kind: 'round', mat: 'ladrillo', columns: false }), 45.5, 24.2, 180);
    // her house: a front with one door, a room behind it
    w.add(K.wall({ w: 10, h: 3.4, t: 0.4, mat: 'cal', zocalo: 'almagra', trim: 'almagra', coping: 'none', openings: [{ x: 0, w: 1.3, h: 2.5 }, { x: 3, w: 1, h: 1.5, y0: 1.15 }] }), 54.2, 16, -90);
    w.add(K.wall({ w: 10, h: 3.9, t: 0.4, mat: 'cal', trim: 'almagra', coping: 'teja' }), 54.2, 16, -90, 3.4); put('almagra', [0.12, 0.16, 10], [53.96, 3.42, 16]);
    w.add(K.window({ w: 1, h: 1.5, reja: true, shutters: true, lit: false, trim: 'almagra', seed: 4 }), 54.02, 19, -90, 1.15); w.add(K.window({ w: 1, h: 2, balcony: true, lit: false, trim: 'almagra', seed: 5 }), 54, 16, -90, 4.1); w.add(K.window({ w: 0.9, h: 1.5, reja: false, lit: false, trim: 'almagra', seed: 7 }), 54, 19, -90, 4.5); w.add(K.window({ w: 0.9, h: 1.5, reja: false, lit: false, trim: 'almagra', seed: 8 }), 54, 13, -90, 4.5);
    w.door('susona', K.door({ w: 1.3, h: 2.5, frame: 'almagra', t: 0.4 }), 54.2, 16, -90, { script: true, locked: true });
    put('barro', [6.8, 0.04, 9.6], [57.7, 0.012, 16]); w.box('madera', [7, 0.25, 10], [57.7, 3.35, 16]);
    for (let i = 0; i < 6; i++) put('madera', [6.8, 0.18, 0.18], [57.7, 3.14, 11.8 + i * 1.7]);
    w.box('yeso', [6.8, 3.3, 0.3], [57.7, 1.65, 11.1]); w.box('yeso', [6.8, 3.3, 0.3], [57.7, 1.65, 20.9]); w.box('yeso', [0.4, 3.3, 10], [61.2, 1.65, 16]); put('almagra', [0.04, 1, 9.6], [60.98, 0.5, 16]);
    w.add(P.mesa({ r: 0.55 }), 59.2, 14, 0); w.blocker([1, 0.75, 1], [59.2, 0.37, 14]); w.add(P.silla({ seed: 11 }), 58.3, 13.6, 70); w.add(P.silla({ seed: 12 }), 59.6, 15.1, 190); w.add(tune(P.vela({ n: 2, seed: 11 }), { k: 0.8, range: 7 }), 59.2, 14, 0, 0.75);
    w.box('madera', [0.7, 0.6, 1.5], [60.6, 0.3, 18.4]); put('hierro', [0.73, 0.06, 1.53], [60.6, 0.45, 18.4]); w.add(P.cantaro({ kind: 'cantaro', seed: 5 }), 60.5, 12, 0); w.sign('1481', 60.97, 1.9, 16.4, -90, { w: 0.5, h: 0.26 });
    // the tile beside the door, in its little shrine; the skull itself is a character ('susona')
    const nz = 14.35; put('azulejoA', [0.06, 1.0, 0.86], [53.97, 1.78, nz]); for (const s of [-1, 1]) put('ladrillo', [0.16, 1.1, 0.1], [53.93, 1.8, nz + s * 0.46]);
    put('piedra', [0.34, 0.08, 1.16], [53.86, 1.26, nz]); put('teja', [0.42, 0.07, 1.24], [53.84, 2.42, nz], 0, { tilt: [0, 0.3] });
    w.sign('Susona', 53.93, 1.43, nz, -90, { w: 0.44, h: 0.17 }); w.add(tune(P.candil(), { k: 0.4, range: 6 }), 53.72, nz + 0.4, -90, 1.3); w.add(P.maceta({ kind: 'floor', seed: 6 }), 53.6, 13.2, 0);
    put('hoja', [0.02, 0.02, 0.26], [53.78, 1.315, nz - 0.16], 14); for (const [a, b, c] of [[0, 0, 0], [0.03, 0.02, 20], [-0.02, 0.03, 50]]) put('flor', [0.075, 0.05, 0.075], [53.78 + a, 1.325 + b * 0.6, nz - 0.32 + b], c);   // today's carnation
    w.point('susona', 53.93, nz, 1.54, -90);
    w.add(P.naranjo({ seed: 71, h: 4.9 }), 42.6, 21.6, 0); w.add(P.naranjo({ seed: 72, h: 4.6 }), 42.4, 10.6, 0); w.add(P.naranjo({ seed: 73, h: 4.4 }), 51.6, 21.8, 0); w.add(U.fountain({ kind: 'wall' }), 52, 8.3, 0);
    wallLamp(40.02, 11.6, 90, { k: 0.9, range: 7 }); w.sign('Calle Susona', 54.0, 2.75, 12.0, -90, { w: 0.8, h: 0.34 }); w.sign('Calle de la Muerte', 40.02, 2.6, 21.5, 90, { w: 0.9, h: 0.36 }); flags(53.1, 8.9, 54, 23.1); flags(40, 23.1, 44, 24); flags(40, 8, 44, 8.9); flags(50, 8, 53.1, 8.9);

    // ---------- stretch C: north, the hardest: a lane that loops east, a courtyard that dead-ends west ----------
    arquillo(47, 6, 0, 6.06); row(44, 3.5, 44, -5, 90); row(44, -8, 44, -20.5, 90); row(50, -17, 50, 0.5, -90); row(50, -23.5, 50, -20, -90, { each: 4 });
    gutter(46.65, -28, 47.35, 8); flags(44, -20.5, 44.9, -8); flags(44, -5, 44.9, 8); flags(49.1, -17, 50, 0.5);
    wallLamp(44.02, 1.6, 90, { k: 1.2 }); wallLamp(44.02, -13.4, 90, { cold: true, k: 1.6, range: 9.5 }); wallLamp(49.98, -10.4, -90, { k: 1.1, range: 8 }); wallLamp(49.98, -21.8, -90, { k: 1.2 });
    pile(49.35, -3.6, 90, 3); pile(44.6, -17.6, 90, 3); pile(49.35, -15, 90, 2);
    // pocket near the end, west: a covered doorway
    wallRun(w, 41, -23.6, 41, -20.4, { h: 4 }); w.add(K.wall({ w: 3.04, h: 3.4, t: 0.4, mat: 'cal', coping: 'teja' }), 43.8, -22, 90, 2.9); w.box('madera', [3, 0.2, 3], [42.5, 2.95, -22], 0, { nav: false }); w.box('madera', [0.12, 2.4, 1.3], [41.3, 1.2, -22]); w.box('piedra', [0.7, 0.45, 0.5], [41.7, 0.22, -23.1]);
    // the lane, east
    wallRun(w, 53.9, 3.75, 60.4, 3.75, { h: 5, zocalo: 'albero' }); tapia(60.18, -2.2, -90, 12); row(60, -20.4, 60, -8.2, -90, { depth: 3 }); wallRun(w, 54.4, -20.25, 60.4, -20.25, { h: 5, zocalo: 'albero' }); row(57, 0.5, 57, -17, 90, { depth: 3 });
    gutter(58.3, -20, 58.7, 3.5); gutter(50, 1.8, 58.3, 2.2); gutter(50, -18.7, 58.3, -18.3); w.add(tune(P.candil(), { k: 0.75, range: 7 }), 57.2, -8.6, 90, 1.9); put('ladrillo', [0.3, 0.06, 0.4], [57.15, 1.87, -8.6]);
    pile(59.4, -3.4, 90, 3); pile(57.6, -13.6, 90, 3); w.add(P.tendedero({ len: 2.7, seed: 9 }), 58.5, -11.4, 0, 4.2); w.add(P.naranjo({ seed: 81, h: 5 }), 62, -1, 0);
    // the courtyard, west, with its shut door north (a way round) and the cupboard with the cache
    wallRun(w, 36.8, -4.75, 39.7, -4.75, { h: 5 }); wallRun(w, 36.8, -8.25, 39.7, -8.25, { h: 5 }); arquillo(38.2, -6.5, 90, 3.06, { h: 3.1 });
    row(37, -4, 24, -4, 180, { depth: 4 }); tapia(37.18, -14, -90, 11.7, 3.8); wallRun(w, 37.2, -5, 37.2, -3.9, { h: 5 });
    w.add(K.wall({ w: 13.4, h: 4.4, t: 0.4, mat: 'albero', zocalo: 'piedra', openings: [{ x: 0, w: 1.3, h: 2.5 }] }), 30.5, -20.2, 0); w.door('atajoC', K.door({ w: 1.3, h: 2.5, t: 0.4 }), 30.5, -20.2, 0, { locked: true, pins: 3, kind: 'bronce', title: 'La puerta del corral' });
    w.add(K.wall({ w: 16.4, h: 4.4, t: 0.4, mat: 'cal', zocalo: 'piedra', openings: [{ x: 1.4, w: 1.1, h: 2.1 }] }), 23.8, -12, 90); w.door('alacena', K.door({ w: 1.1, h: 2.1, kind: 'iron', t: 0.4 }), 23.8, -13.4, 90, { locked: true, pins: 4, kind: 'plata', title: 'La alacena del converso', duende: 6 });
    w.box('ladrillo', [2.6, 3, 0.3], [22.3, 1.5, -14.7]); w.box('ladrillo', [2.6, 3, 0.3], [22.3, 1.5, -12.1]); w.box('ladrillo', [0.3, 3, 2.9], [20.9, 1.5, -13.4]); w.box('ladrillo', [2.9, 0.3, 2.9], [22.3, 3, -13.4]);
    put('madera', [0.5, 0.06, 2.2], [21.3, 1.1, -13.4]); put('madera', [0.5, 0.06, 2.2], [21.3, 1.7, -13.4]); w.add(P.cantaro({ kind: 'botijo', seed: 4 }), 21.3, -14, 0, 1.13); w.add(tune(P.vela({ n: 2, seed: 14 }), { k: 0.5, range: 5 }), 21.3, -12.8, 0, 1.13);
    w.add(P.naranjo({ seed: 85, h: 5.4 }), 30.5, -11.6, 0); w.add(P.tendedero({ len: 6, seed: 12 }), 33.6, -16.5, 0, 3.4); w.add(P.cantaro({ kind: 'tinaja', seed: 3 }), 25, -5.2, 0); w.add(P.cantaro({ kind: 'tinaja', seed: 5 }), 26.1, -5, 0); w.add(P.silla({ seed: 21 }), 32.6, -9.6, 200); w.add(P.maceta({ kind: 'floor', seed: 9 }), 36.3, -10.4, 0); w.add(P.maceta({ kind: 'floor', seed: 12 }), 35.4, -19.2, 0); clutter(w, 26, -17.6, { n: 3, kinds: ['caja', 'cesta', 'barril'], seed: 13 });
    wallLamp(31.9, -19.98, 0, { k: 0.8, range: 7 }); put('albero', [12.6, 0.03, 15.8], [30.5, 0.01, -12]);
    // the way round behind it
    wallRun(w, 28.8, -34.4, 28.8, -20.2, { h: 5 }); wallRun(w, 32.2, -30.9, 32.2, -20.2, { h: 5 }); wallRun(w, 28.6, -34.2, 34.2, -34.2, { h: 5 }); wallRun(w, 32, -30.8, 34.2, -30.8, { h: 5 }); gutter(30.3, -32.6, 30.7, -20.4);
    w.add(tune(P.vela({ n: 2, seed: 18 }), { k: 0.5, range: 5 }), 29.4, -26, 0);

    // ---------- the esplanade and the Puerta de Carmona ----------
    row(44, -28, 34, -28, 180); row(60, -28, 50, -28, 180); wallRun(w, 33.8, -31, 33.8, -27.8, { h: 6, zocalo: 'piedra' }); row(34, -34, 34, -52, 90); row(60, -41, 60, -28, -90); row(60, -52, 60, -44, -90);
    w.add(U.cityWall({ len: 6.6, h: 8, towers: 0 }), 36.9, -53.1, 0); w.add(U.cityWall({ len: 6.6, h: 8, towers: 0 }), 57.1, -53.1, 0);
    const gate = w.door('carmona', tune(U.gate({ kind: 'real' }), { cold: true, k: 1.7, range: 11 }), 47, -53.8, 0, { script: true, locked: true, inward: true, swing: 1.25, open: true });
    for (const s of [-1, 1]) wallRun(w, 47 + s * 3.4, -63.6, 47 + s * 3.4, -55.4, { h: 7, mat: S }); w.box(S, [7.4, 0.4, 8.4], [47, 6.4, -59.6], 0, { nav: false }); w.box('negro', [6.6, 6.4, 0.3], [47, 3.2, -62.6]); w.blocker([6.6, 6, 0.4], [47, 3, -56.2]);
    w.sign('Puerta de Carmona', 47, 7.75, -51.72, 0, { w: 2.2, h: 0.6 });
    const key = P.llaveGrande({ kind: 'plata' }); key.name = 'llave'; key.scale.setScalar(1.9); key.position.set(2.02, 1.72, 0.16); key.rotation.set(Math.PI / 2, 0.5, 0); gate.h.dyn('leafL')?.add(key);
    for (const x of [38.6, 55.4]) for (const z of [-36.5, -45]) { w.add(U.column({ h: 4.4, kind: 'pier' }), x, z, 0); w.box('piedra', [1.5, 0.5, 1.5], [x, 0.25, z]); w.box('piedra', [1.3, 0.3, 1.3], [x, 4.5, z], 0, { nav: false }); }
    pile(41.6, -44.4, 0, 3); pile(52.2, -43.6, 0, 3); pile(43.4, -33.4, 0, 3); pile(36.2, -40.6, 90, 3); clutter(w, 57.6, -31, { n: 3, kinds: ['barril', 'caja'], seed: 17 });
    if (U2?.checkpoint) w.add(tune(U2.checkpoint(), { cold: true, k: 0.9, range: 7 }), 47.4, -43, 0); if (U2?.banner) { w.add(U2.banner({ h: 3.6 }), 41.2, -50.6, 0); w.add(U2.banner({ h: 3.6 }), 52.8, -50.6, 0); }
    flags(45.2, -51.4, 48.8, -28);
    // candles somebody leaves for the dead Llavise. Their flames are live, so that a gloved hand can put them out
    const velas = [[44.75, -50.5, 23], [49.25, -50.6, 24]].map(([x, z, sd]) => { const v = tune(P.vela({ n: 5, seed: sd }), { k: 0.55, range: 5 }); v.traverse(o => { if (o.isMesh && o.material === M.llama) { o.name = 'llamas'; o.userData.dynamic = true; } }); return w.add(v, x, z, 0); });
    // the way down to the Baños, east
    w.add(K.wall({ w: 3.3, h: 6.4, t: 0.5, mat: 'piedra', coping: 'teja', openings: [{ x: 0, w: 1.7, h: 2.8, kind: 'arch' }] }), 60.25, -42.5, -90); w.door('banos', K.door({ w: 1.7, h: 2.8, kind: 'iron', arch: 'round', frame: 'piedra', t: 0.5 }), 60.25, -42.5, -90, { script: true, locked: true });
    w.sign('Los Baños', 59.98, 3.5, -42.5, -90, { w: 1.0, h: 0.34 });
    for (let i = 0; i < 9; i++) w.box(S, [0.42, 0.5, 2.6], [61.75 + i * 0.36, -0.42 - i * 0.18, -42.5]);
    w.box(S, [6, 7, 0.4], [63.4, 0.6, -44]); w.box(S, [6, 7, 0.4], [63.4, 0.6, -41]); w.box(S, [6, 0.4, 3.4], [63.4, 3.6, -42.5]); w.box(S, [0.4, 7, 3.4], [66.2, 0.6, -42.5]); w.box(S, [2, 0.4, 2.6], [65.4, -2.1, -42.5]); w.lamp([65, -0.6, -42.5], { color: 0x3fb6c8, intensity: 0.9, range: 6 });

    // ---------- lanterns that are carried: the chapter moves these with whoever holds one ----------
    const carried = []; for (let i = 0; i < 6; i++) carried.push(w.lamp([26, -30 - i, 6], { color: COLD, intensity: 0, range: 5.5 }));

    // ---------- things to find ----------
    const some = (k, list) => { for (const [x, z] of list) w.pickup(k, x, z, 0); };
    some('orange', [[-4.2, 62.6], [-5.3, 64.6], [-3.6, 56.2], [-7.2, 38.4], [-4.6, 19.6], [4.6, 12.4], [5.9, 20], [18.6, 5.8], [28.2, 8.4], [43.4, 20.4], [43.2, 11.8], [50.6, 21.6], [31.4, -10.4], [42.3, -21.2], [42.9, -22.9], [58.9, -16]]);
    some('duende', [[-14.2, 45.4], [-6.6, 9.2], [22.4, 4.6], [38.6, 31], [34.8, -18.6], [58.2, 2.6], [35.6, -50.6], [58.6, -29.6]]);
    w.pickup('tile', 33.9, 2.9, 0, { codex: 'tile_susona', n: 2 }); w.pickup('tile', 22.4, -13.4, 0, { codex: 'tile_sanjorge', n: 5 });

    // ---------- named places ----------
    const pt = (n, x, z, yaw = 0, y = 0) => w.point(n, x, z, y, yaw);
    pt('start', 0.3, 65.6, 180); pt('madejaStart', -0.9, 64.9, 180); pt('bocaA', -0.6, 55.4, 180); pt('bocaMad', -1.7, 56.2, 180);
    pt('ortizA', 0.6, 41, 0); pt('ortizA1', 1.7, 42.6, 200); pt('ortizA2', -0.6, 42.8, 160); pt('ortizFuera', 1, 26, 180);
    pt('a1', 1.7, 49); pt('a2', 1.7, 30.5); pt('aGuard', 1.9, 26.2, 0); pt('finA', -1.2, 21.6, 180);
    pt('plaza1', -2.6, 19.4, 180); pt('bocaB', 7.4, 17.6, 90);
    pt('b1', 26, 15.6, -90); pt('b1b', 27.3, 16.9, 90); pt('a1b', 0.9, 49.6); pt('a2b', 0.9, 31.2); pt('b2a', 37.4, 15.4); pt('b2b', 32.1, 15); pt('b2c', 32.2, 11.6); pt('b2d', 28.9, 8.9); pt('b2e', 24.6, 8.8); pt('b2f', 29.2, 4.6); pt('finB', 41.6, 17, 90);
    pt('plaza2', 47.4, 15.4, 90); pt('anteSusona', 51.9, 14.5, 90); pt('madSusona', 52, 15.8, 90); pt('dentro', 56.4, 17.6, -90); pt('madDentro', 57.2, 16.7, -90); pt('umbral', 52.6, 16, 90);
    pt('ortizS0', 38.5, 16, 90); pt('ortizS', 51.2, 15.7, 90); pt('benitezS', 50.2, 17.5, 90); pt('famS', 49.7, 14.2, 60); pt('ortizSfuera', 47, 2, 180);
    pt('bocaC', 48.6, 9.4, 180); pt('c1a', 47.6, 3); pt('c1b', 48.3, -25.5); pt('ortizC', 45.6, -13.6, 0); pt('c2a', 58.6, 0.9); pt('c2b', 58.6, -18.4); pt('c2c', 52, -18.5); pt('bolsa', 42.6, -21.8, 90); pt('bolsaMad', 41.9, -22.6, 90); pt('corral', 34.5, -7.4, -90);
    pt('d1', 42.6, -48.6, 0); pt('d2', 51.6, -48.6, 0); pt('d3a', 37, -39.4); pt('d3b', 57, -39.6); pt('arco', 47, -51.0, 180); pt('arcoMad', 46, -51.6, 180); pt('llaveMad', 46.1, -51.7, 180); pt('giganta', 57, -53.0, -20, 6.5); pt('camLlave', 48.7, -50.4, 0, 1.95); pt('mirKey', 46.4, -53, 0, 1.75); pt('lucVela', 45.5, -49.4, 200); pt('lucVela2', 48.6, -49.6, 150); pt('giganta2', 53, -46.4, -60);
    pt('lucero0', 43.4, -39.4, 180); pt('lucero', 46.8, -47.4, 180); pt('luz1', 45.3, -46.4, 180); pt('luz2', 48.4, -46.3, 180); pt('espeL', 47.4, -49.8, 0); pt('madL', 46, -50.1, 0); pt('fam1', 44.3, -48.6, 120); pt('fam2', 49.8, -48.6, -120);
    pt('verjaLuz', 58.7, -41, -120); pt('banos', 58.4, -42.6, 90); pt('banosFin', 60.6, -42.5, 90);
    pt('camOrtiz', -0.9, 49.6, 0, 1.75); pt('camRegla', -0.7, 53.7, 0, 1.6); pt('camS1', 51.7, 13.5, 0, 1.75); pt('camS2', 52.75, 14.7, 0, 1.72); pt('camS3', 51.6, 13.0, 0, 1.85); pt('camR1', 56, 16.95, 0, 1.55); pt('camCasa', 59.9, 19.6, 0, 1.9);
    pt('camGate', 46.4, -26.6, 0, 2.3); pt('camGiganta', 52.2, -45.4, 0, 1.6); pt('camLlegada', -2.6, 60.4, 0, 1.55); pt('camLucero', 45.4, -51, 0, 1.75);
    // ---------- a neighbourhood under police watch: tape, a poster, a letterbox for denunciations, a patrol car
    const hang = (o, x, y, z, rot) => { o.position.set(x, y, z); o.rotation.y = rot * Math.PI / 180; w.root.add(o); return o; };
    const tape = U2?.cordon?.({ len: 1.8 }); if (tape) w.add(tape, -4.6, 38.95, 90); else { hang(printed(1.9, 0.11, TAPE, 1024), -4.6, 1.02, 39.0, 90); for (const z of [38.05, 39.9]) put('hierro', [0.05, 1.1, 0.05], [-4.6, 0.55, z]); }
    const poster = hang(U2?.wanted?.({ stage: 2 }) ?? printed(0.62, 0.86, POSTER), 1.95, 1.65, 8.05, 0);
    const mail = U2?.buzon?.(); if (mail) w.add(mail, 53.7, 15.05, -90); else { w.box('negro', [0.26, 0.42, 0.34], [53.85, 0.98, nz]); put('laton', [0.02, 0.03, 0.2], [53.71, 1.1, nz]); w.sign('DENUNCIAS', 53.71, 0.93, nz, -90, { w: 0.28, h: 0.09 }); }
    const chair = U2?.patrolChair?.(), blue = chair ? w.lamp([21.2, 2.5, 17.6], { color: 0x3a6cff, intensity: 0.5, range: 7 }) : null; if (chair) { chair.userData.lights = []; w.add(chair, 21.2, 17.6, 90); }
    w.zone('casa', 54.6, 11, 61, 21);
    w.handles = { gate, key, carried, velas, poster, blue };
  },
};
