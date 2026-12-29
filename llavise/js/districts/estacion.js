// Plaza de Armas of Sevilla de Abajo: the Córdoba station (1901), as it was when the last train went, with everything cancelled until tomorrow.
// Its real shape: a head house to the south (portico of nine horseshoe arches, clock turret, a gable of glass and iron, two corner pavilions), and behind it a hall of
// 105 x 30 m and 17 m to the crown. The tracks leave to the north, the river lies to the west. x east, z south, y 0 the platforms.
//   the canal and the forecourt          z 40..8       the boat of the chapter before comes in here
//   portico, great window                z 6..0
//   head of the platforms                z 0..-16      the board, the great clock, the four ticket windows (west wall), the railing that shuts the platforms
//   platforms 1 to 4, tracks 1 to 3      z -16..-105   two trains that do not leave, and the mail on track 3
//   the cantina                          x -26.5..-15.7, z -57..-35
//   the signal box                       x 9.4..14.6, z -113.3..-108.3, floor at 5.2; its stairs start at the end of platform 4
//   the yard                             z -105..-168  the points, the signal, the far platform with the Office's black train, and its ramp up to a shut gate (z -200)
//   the rails to the quay                from track 2 round to the west, into the sand (x -56, z -160)
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Q, rng } from '../core.js';
import { vault, houseRow, stall, linde } from './lib.js';
import { loadPieces, Pila, HALL, rib, skin, tracery, northEnd, pane, leaded, Rotulos, dial, Tablon, train, Steam, steamTexture } from './estacion_piezas.js';

const { PI } = Math, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), RAD = PI / 180, GAS = 0xffd8a0, WARM = 0xffb45e, COLD = 0xa9c4ff, LOW = () => Q.level === 'low';
export const VIA = { v1: -8.9, v2: -1.2, v3: 6.7, v4: 24.4, bed: -0.28, rail: -0.14 };          // the four tracks, the ballast, the top of the rails
export const ENGINES = [[VIA.v1, -60.04], [VIA.v2, -70.96], [VIA.v3, -90]];                       // where the three that blow have their front buffers (they look north)
export const ORDER = [4, 7, 2, 9, 11];                                                           // the levers that matter, as they have to be moved
const bay = k => -3.5 - 7 * k;                                                                    // the middle of a bay of the hall

// The solid of every modelled piece: [size, middle].
const S = (sx, sy, sz, x, y, z) => ({ size: [sx, sy, sz], pos: [x, y, z] });
const SOLID = {
  portico: [S(0.54, 3, 1, -1.41, 1.5, 0), S(0.54, 3, 1, 1.41, 1.5, 0), S(3.34, 1.7, 0.95, 0, 5.25, 0)], pabellon: [S(1.35, 10.6, 0.65, -1.58, 5.3, 0), S(1.35, 10.6, 0.65, 1.58, 5.3, 0)], torre: [],
  taquilla: [S(3.8, 5.4, 0.2, 0, 2.7, 0), S(3.8, 1.1, 0.64, 0, 0.55, 0.02), S(1.1, 1.1, 0.84, 0, 0.55, 0.02)], persiana: [],
  nave: [S(1.7, 9.5, 0.72, -2.65, 4.75, -0.35), S(1.7, 9.5, 0.72, 2.65, 4.75, -0.35), S(0.8, 9.5, 0.36, -3.12, 4.75, 0.13), S(0.8, 9.5, 0.36, 3.12, 4.75, 0.13), S(3.6, 4.2, 0.7, 0, 7.4, -0.35)], ciego: [S(4, 5.4, 0.12, 0, 2.7, 0), S(3.3, 0.49, 0.5, 0, 0.245, 0.24)],
  farola: [S(0.36, 3.3, 0.36, 0, 1.65, 0)], aplique: [], banco: [S(2, 0.47, 0.5, 0, 0.235, 0), S(2, 0.94, 0.12, 0, 0.47, -0.25)], topera: [S(2.72, 1.3, 0.4, 0, 0.65, 0), S(2.4, 0.7, 1.1, 0, 0.35, 0.8)], senal: [S(0.6, 0.3, 0.6, 0, 0.15, 0), S(0.36, 6.4, 0.4, 0, 3.2, -0.06)],
  maleta: [S(0.68, 0.5, 0.24, 0, 0.25, 0)], maletin: [S(0.48, 0.4, 0.2, 0, 0.2, 0)], maletag: [S(0.82, 0.58, 0.3, 0, 0.29, 0)], bolsa: [S(0.54, 0.5, 0.28, 0, 0.25, 0)], baul: [S(1.02, 0.67, 0.56, 0, 0.335, 0)], carretilla: [S(0.94, 1, 1.85, 0, 0.5, -0.07)], cajon: [S(1.16, 0.84, 0.8, 0, 0.42, 0)], percha: [S(0.46, 1.98, 0.46, 0, 0.99, 0)], reja: [S(2.12, 1.35, 0.14, 0, 0.675, 0)], reloj: [], marco: [S(3.1, 1.3, 0.8, 0, 0.65, 0.02)],
};
/** What stops you of a train as long as this one: the engine by its beam, its boiler and its cab; the rest car by car. */
const trainSolid = (t, k = 1) => [S(3.06, 1.55, 9.75, 0, 0.9, t.F - 0.3), S(2.5, 3, 9, 0, 2.4, t.F), S(2.94, 2.9, 5.5, 0, 1.5, t.F + 7.25), ...t.cars.map(c => S(3.28, 3.9, c.kind === 'coche' ? 10.94 : 8.54, 0, 2, c.z))];

/** The crushed stone of the track beds (tools/estacion/balasto.py): 1.6 m of it a picture. */
async function ballast(gfx, low) {
  const get = (n, srgb) => new THREE.TextureLoader().loadAsync(new URL(`../../assets/estacion/${n}.webp`, import.meta.url).href).then(t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.setScalar(1 / 1.6); t.anisotropy = low ? 4 : 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; }), [map, normalMap] = await Promise.all([get('balasto', true), low ? null : get('balasto_n')]);
  const m = new THREE.MeshStandardMaterial({ name: 'est_balasto', map, normalMap, roughness: 0.94, metalness: 0 }); m.userData.own = true; m.addEventListener('dispose', () => { map.dispose(); normalMap?.dispose(); }); return m;
}

export default {
  id: 'estacion', name: 'Estación de Plaza de Armas', music: 'estacion', room: 0.9,
  async build(w) {
    const { K, P, M, eng } = w, { U2, gfx } = eng, H = w.handles = {}, E = await loadPieces(), low = LOW(), top = Q.level === 'high' || Q.level === 'ultra', deco = { collide: false }, ghost = { nav: false };
    w.mood('below', { fogDensity: 0.0085, fog: 0x18203c, hemi: 0.62, hemiSky: 0x4a5a94, hemiGround: 0x2a1c12, keyI: 1.25, key: 0xa9c4ff, keyDir: [0.16, 1, 0.62], exposure: 1.2 }); w.surface = 'step_stone';
    const own = m => { m.userData.own = true; return m; }, std = (name, color, roughness, metalness, o = {}) => own(new THREE.MeshStandardMaterial({ name, color, roughness, metalness, ...o })), basic = (name, o) => own(new THREE.MeshBasicMaterial({ name, ...o }));
    const IRON = std('est_hierro', 0x25332f, 0.5, low ? 0 : 0.55), GOLD = std('est_oro', 0xcf9f46, 0.36, low ? 0 : 0.8), RAIL = std('est_carril', 0x8d8a86, 0.35, low ? 0 : 0.85), ZINC = std('est_cinc', 0x4a5058, 0.6, low ? 0 : 0.4), GLOBE = std('est_globo', 0xfff0d0, 0.4, 0, { emissive: 0xffdca4, emissiveIntensity: 2.4 }), WHITE = std('est_blanco', 0xe8e4d8, 0.7, 0), BRASS = std('est_laton', 0xb98d42, 0.32, low ? 0 : 0.85);
    const BED = await ballast(gfx, low);
    const LEADW = leaded('warm'), LEADC = leaded('cold', 8), LEADF = leaded('frost', 5), glass = (name, map, color, o = {}) => basic(name, { map, color, transparent: true, depthWrite: false, fog: true, ...o }), OUT = glass('est_vidriera', LEADW, new THREE.Color(2.0, 1.45, 0.85)), IN = glass('est_vidriera_in', LEADC, new THREE.Color(1.15, 1.25, 1.5)), ROOF = glass('est_techo', LEADC, new THREE.Color(0.75, 0.85, 1.15), { side: THREE.DoubleSide }), FROST = glass('est_esmerilado', LEADF, new THREE.Color(0.95, 0.78, 0.5), { side: THREE.DoubleSide }), PANE = basic('est_cristal', { color: 0x9fc0ff, transparent: true, opacity: 0.09, depthWrite: false, side: THREE.DoubleSide }), LITW = glass('est_ventana', LEADW, new THREE.Color(1.5, 1.05, 0.6), { transparent: false, depthWrite: true }), DARK = basic('est_negro', { color: 0x020306 });
    const R = new Rotulos(), box = (m, sx, sy, sz, x, y, z, r = 0, o) => w.box(m, [sx, sy, sz], [x, y, z], r, o), ground = (m, x0, z0, x1, z1, y = 0, o) => w.ground(m, x0, z0, x1, z1, y, o);
    /** One modelled piece with its solid. */
    const put = (n, x, z, r = 0, y = 0, { s = null, solid = true, nav = true, dark = false } = {}) => { const g = new THREE.Group(), m = E.mesh(n, dark); g.name = n; if (s) m.scale.set(...s); g.add(m); g.userData.colliders = solid ? (SOLID[n] ?? []).map(c => ({ size: c.size.map((v, i) => v * (s?.[i] ?? 1)), pos: c.pos.map((v, i) => v * (s?.[i] ?? 1)), nav })) : []; return w.add(g, x, z, r, y); };
    const some = (n, L, o) => L.map(([x, z, r = 0, y = 0]) => put(n, x, z, r, y, o)), plate = (s, W, h, style, x, y, z, r = 0, px, o) => { const g = new THREE.Group(); g.name = 'rotulo'; g.add(R.text(s, W, h, style, px, o)); return w.add(g, x, z, r, y); }, live = (o, x = 0, y = 0, z = 0) => { o.userData.dynamic = true; o.position.set(x, y, z); w.root.add(o); return o; };
    const pila = (fn, x = 0, z = 0) => { const p = new Pila(); fn(p); const g = p.grupo(); g.name = 'hierros'; return w.add(g, x, z); };
    const globes = new THREE.SphereGeometry(0.17, low ? 8 : 14, low ? 6 : 10), globe = (x, y, z, s = 1) => { const g = new THREE.Group(), m = new THREE.Mesh(globes, GLOBE); m.scale.setScalar(s); m.userData.noShadow = true; g.name = 'globo'; g.add(m); w.add(g, x, z, 0, y); };
    const lamp = (x, y, z, o = {}) => w.lamp([x, y, z], { color: GAS, intensity: 0.85, range: 11, ...o });
    const farola = (x, z, r = 0, y = 0) => { put('farola', x, z, r, y); const c = Math.cos(r * RAD) * 0.58, s = -Math.sin(r * RAD) * 0.58; globe(x + c, y + 3.05, z + s); globe(x - c, y + 3.05, z - s); return lamp(x, y + 3.1, z, { intensity: 1, range: 12, glow: [x, y + 3.05, z] }); };
    const aplique = (x, z, r, y = 3.2) => { put('aplique', x, z, r, y); const a = r * RAD, gx = x + Math.sin(a) * 0.53, gz = z + Math.cos(a) * 0.53; globe(gx, y + 0.34, gz); return lamp(gx, y + 0.36, gz, { intensity: 0.7, range: 9 }); };

    canal(); forecourt(); front(); hall(); platforms(); trains(); head(); offices(); cantina(); yard(); box5(); blackTrain(); quayWay(); over(); points(); things(); running();
    return;

    // ================================================================ the canal, and what there is to see from a boat
    function canal() {
      const q = U2.quay({ len: 68 }), h = w.add(q, 0, 30, 0); H.bote = h.dyn('boat');
      box('piedraHumeda', 70, 3.4, 1.2, 0, -1.6, 40.8, 0, ghost); ground('adoquin', -35, 40.3, 35, 43, 0.05, ghost); houseRow(w, 35, 42.6, -35, 42.6, 180, { depth: 5, seed: 31, lit: 0.45, each: 7.2 });
      for (const s of [-1, 1]) { box('piedraHumeda', 1.6, 9, 11.4, s * 34.8, 1.6, 35.4, 0, ghost); }                                       // the mouths the water comes and goes by
      linde(w, [[-33.6, 29.5], [2.4, 29.5]], { kind: 'cadena' }); linde(w, [[7.4, 29.5], [33.6, 29.5]], { kind: 'cadena' });
    }

    function forecourt() {
      ground('adoquin', -34.5, 7, 34.5, 26.1, 0); ground('losa', -3.2, 8, 3.2, 26, 0.02, ghost); for (const s of [-1, 1]) { ground('losa', s * 24, 7.4, s * 3.2, 9.4, 0.02, ghost); houseRow(w, s * 34, s < 0 ? 28.5 : -1, s * 34, s < 0 ? -1 : 28.5, -s * 90, { depth: 6, seed: 40 + s, lit: 0.35, each: 7.3 }); box('cal', 0.7, 9, 0.7, s * 34.2, 4.5, 29); box('piedraHumeda', 10.6, 12, 0.6, s * 29.2, 6, -0.8, 0, ghost); }
      some('farola', []); for (const [x, z] of [[-8, 19], [8, 19], [-20, 14], [20, 14]]) farola(x, z);
      const naranjo = (x, z, s) => w.add(P.naranjo({ seed: s, h: 4.4 }), x, z, s * 40); naranjo(-14, 22, 3); naranjo(14, 22, 5); naranjo(-27, 20, 7); naranjo(27, 12, 9);
      put('carretilla', -9.4, 11.4, 35); some('maletag', [[-9.9, 10.2, 20], [-26.2, 9.6, 70]]); some('banco', [[-12.4, 14.4, 180], [12.4, 14.4, 180]]);
      stall(w, 'llaves', 22, 23.4, 200, 6); w.point('paqui', 22, 24.6, 0, 200); lamp(22, 2.6, 22.6, { color: WARM, intensity: 0.7, range: 7, halo: false });
      plate('PLAZA DE ARMAS', 1.5, 0.42, 'esmalte', -33.84, 3.2, 20, 90);
    }

    // ================================================================ the south front: portico, turret, gable of glass, pavilions
    function front() {
      const W = 10 / 3; for (let i = -4; i <= 4; i++) { put('portico', i * W, 6); put('portico', i * W, 0.3, 180); }
      box('losa', 30.6, 0.18, 6.4, 0, 6.0, 3.0, 0, ghost); ground('losa', -15.4, -16.6, 15.4, 7.4, 0); for (const s of [-1, 1]) { box('ladrillo', 0.7, 6.1, 6, s * 15.2, 3.05, 3.1); box('ladrillo', 0.7, 10.6, 1.8, s * 15.2, 5.3, 6.9); }
      for (const x of [-10, -3.33, 3.33, 10]) { pila(p => { p.barra(IRON, V(0, 5.9, 0), V(0, 4.42, 0), 0.03, 0.03, V(0, 0, 1)); }, x, 3.1); globe(x, 4.2, 3.1, 1.25); lamp(x, 4.2, 3.1, { intensity: 0.8, range: 9 }); }
      put('torre', 0, 5.9, 0, 6.09); const d = dial(1.0); d.position.set(0, 0, 0); const g = new THREE.Group(); g.add(d); w.add(g, 0, 6.42, 0, 9.37); plate('M · Z · A', 2.5, 0.42, 'oro', 0, 7.95, 6.42); lamp(0, 9.3, 7.6, { intensity: 0.35, range: 5, halo: false });
      // the gable: iron in front, two sheets of leaded glass behind it, warm for those outside and cold for those inside
      const T = tracery(IRON, GOLD, 6.15); H.lancets = T.lancets; T.group.name = 'tracery'; w.add(T.group, 0, 1.05); const a = pane(OUT, 6.15, 0.05), b = pane(IN, 6.15, 0, false), G = new THREE.Group(); G.name = 'vidriera'; G.add(a, b); G.traverse(m => { m.userData.noShadow = true; }); w.add(G, 0, 0.92);
      for (const x of [-9, 0, 9]) lamp(x, 9.5, 3.6, { color: WARM, intensity: 0.7, range: 12, halo: false });
      // the pavilions, two storeys, lit from inside; nobody goes in
      const back = new THREE.PlaneGeometry(3.9, 9.6), wall = (x, z, r) => { put('pabellon', x, z, r); const q = new THREE.Group(), m = new THREE.Mesh(back, LITW), n = new THREE.Mesh(new THREE.BoxGeometry(1.95, 2.3, 0.1), M.madera); m.position.set(0, 5, -0.34); n.position.set(0, 1.15, -0.2); m.userData.noShadow = true; q.name = 'puertaPab'; const u = back.attributes.uv; if (!back.hecho) { back.hecho = true; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * 2.8, u.getY(i) * 6.8); } q.add(m, n); q.userData.colliders = [S(2, 3.6, 0.3, 0, 1.8, -0.25)]; w.add(q, x, z, r); };
      for (const s of [-1, 1]) { wall(s * 17.75, 7.5, 0); wall(s * 22.25, 7.5, 0); wall(s * 24.5, 5.2, s * 90); wall(s * 24.5, 0.7, s * 90); box('teja', 9.6, 0.2, 9, s * 20, 10.0, 3.2, 0, ghost); }
    }

    // ================================================================ the hall
    function hall() {
      const open = new Set([0, 1, 2, 3, 5, 6, 7]);
      for (let k = 0; k < 15; k++) { const z = bay(k); put('nave', -15, z, 90); put('nave', 15, z, -90); if (!open.has(k)) put('ciego', -15.42, z, 90); put('ciego', 15.42, z, -90); }
      for (let k = 0; k <= 15; k++) { const g = rib(IRON, k % 2 || low ? null : GOLD); g.name = 'cercha'; w.add(g, 0, -7 * k + (k ? 0 : -0.35)); }
      for (let k = 0; k < 5; k++) { const g = skin(-7 * 3 * (k + 1), -7 * 3 * k + (k ? 0 : 0.9), M.madera, ZINC, ROOF, IRON); g.name = 'cubierta'; g.traverse(m => { if (m.material === ROOF) m.userData.noShadow = true; }); w.add(g, 0, 0); }
      for (let k = 0; k < 5; k++) for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const t0 = PI * i * 2.35 / 20, t1 = PI * (i + 1) * 2.35 / 20, p = t => [15.05 * Math.cos(t), 9.5 + 7.85 * Math.sin(t)], [x0, y0] = p(t0), [x1, y1] = p(t1), L = Math.hypot(x1 - x0, y1 - y0); w.addBox([L + 0.1, 0.2, 21], [s * (x0 + x1) / 2, (y0 + y1) / 2 + 0.1, -10.5 - 21 * k], 0, [0, 0, s * Math.atan2(y1 - y0, x1 - x0)], false).name = 'cubierta'; }      // the boards of the roof keep out the moon and hold the camera
      const N = northEnd(IRON, GOLD); N.name = 'norte'; w.add(N, 0, -105.1); const p = pane(IN, 9.9, 0, true, 1.4, [12.7, 2.05]); const G = new THREE.Group(); G.name = 'vidriera'; p.userData.noShadow = true; G.add(p); w.add(G, 0, -105.2);
      for (const r of [0, 180]) { const d = dial(1.5), g = new THREE.Group(); g.add(d); w.add(g, 0, -105.1 + (r ? -0.12 : 0.12), r, 12.7); } lamp(0, 12.7, -103.6, { intensity: 0.5, range: 6, halo: false });
      box('ladrillo', 0.72, 9.5, 0.5, -15.35, 4.75, -105.2); box('ladrillo', 0.72, 9.5, 0.5, 15.35, 4.75, -105.2);
      for (const k of [0, 2, 4, 6, 8, 10, 12]) { aplique(14.72, -7 * k - 7, -90); if (k > 2) aplique(-14.72, -7 * k - 7, 90); } aplique(-14.72, -7, 90); aplique(-14.72, -14, 90);
      const poster = [['VENECIA', 'la que se secó', 1], ['LONDRES', 'la de la niebla', 0], ['VIENA', 'la del vals', 2], ['PARÍS', 'la del decorado', 3]]; [[1, 5], [1, 7], [1, 10], [1, 12], [-1, 9], [-1, 11]].forEach(([s, k], i) => { const g = new THREE.Group(), q = poster[i % 4]; if (i < 4) g.add(poster[i].m = R.cartel(...q)); else g.add(poster[i - 4].m.clone()); g.name = 'cartel'; w.add(g, s * 15.345, bay(k), -s * 90, 2.3); });
      some('banco', [[14.4, -10.5, -90], [14.4, -24.5, -90]]);
    }

    // ================================================================ platforms and tracks
    function platforms() {
      const A = [[-15.4, -10.6], [-7.2, -2.9], [0.5, 5.0], [8.4, 15.4]], z0 = -16.6, z1 = -105; H.andenes = A;
      for (const [a, b] of A) { ground('losa', a, z1, b, z0, 0); w.ramp('losa', b - a, 2.4, 0.28, (a + b) / 2, z1 - 2.4, 180, VIA.bed); for (const x of [a, b]) if (Math.abs(x) < 15) box('piedra', 0.42, 0.5, z0 - z1, x + (x === a ? 0.2 : -0.2), -0.235, (z0 + z1) / 2, 0, { ...ghost, ...deco }); }
      for (const [a, b] of [[-10.6, -7.2], [-2.9, 0.5], [5.0, 8.4]]) ground(BED, a, z1, b, z0, VIA.bed);
      const line = (pts, name) => { const sl = [], p = new Pila(); let acc = 0; for (let i = 1; i < pts.length; i++) { const a = V(pts[i - 1][0], 0, pts[i - 1][1]), b = V(pts[i][0], 0, pts[i][1]), d = V().subVectors(b, a), L = d.length(); d.normalize(); const n = V(d.z, 0, -d.x); for (const s of [-1, 1]) p.barra(RAIL, a.clone().addScaledVector(n, s * 0.87).setY(-0.19), b.clone().addScaledVector(n, s * 0.87).setY(-0.19), 0.07, 0.1); for (let u = (0.72 - acc) % 0.72; u < L; u += 0.72) { const g = new THREE.BoxGeometry(2.5, 0.1, 0.24); g.rotateY(Math.atan2(d.x, d.z)); g.translate(a.x + d.x * u, -0.285, a.z + d.z * u); sl.push(g); } acc = (acc + L) % 0.72; }
        const g = p.grupo(); g.name = name; const zs = sl.map(q => { q.computeBoundingBox(); return q; }); for (let i = 0; i < zs.length; i += 46) g.add(new THREE.Mesh(mergeGeometries(zs.slice(i, i + 46), false), M.madera)); g.traverse(m => { m.userData.noShadow = true; }); w.add(g, 0, 0); };
      const cut = (x, za, zb, step = 21) => { const o = [[x, za]]; for (let z = za - step; z > zb + 1; z -= step) o.push([x, z]); o.push([x, zb]); for (let i = 1; i < o.length; i++) line([o[i - 1], o[i]], 'via'); };
      H.line = line; cut(VIA.v1, -18, -127); cut(VIA.v2, -18, -120); cut(VIA.v3, -18, -190);
      const arc = Array.from({ length: 13 }, (_, i) => [-41.2 + 40 * Math.cos(i * 7.5 * RAD), -120 - 40 * Math.sin(i * 7.5 * RAD)]); for (let i = 0; i < 12; i += 4) line(arc.slice(i, i + 5), 'via'); line([[-41.2, -160], [-55.6, -160]], 'via');
      some('topera', [[VIA.v1, -18, 0, VIA.rail], [VIA.v2, -18, 0, VIA.rail], [VIA.v3, -18, 0, VIA.rail], [VIA.v1, -126.6, 180, VIA.rail]]);
      // boards to cross by, in front of each engine; and the railing that shuts the platforms
      for (const [x, z] of ENGINES) for (const dz of [-2.4, -4.2]) box('madera', 3.4, 0.14, 1.72, x, VIA.rail - 0.06, z + dz, 0);
      for (let i = 0; i < 12; i++) put('reja', -9.54 + i * 2.13, -16.2); put('reja', -10.6, -17.3, 90); w.blocker([25.7, 2.6, 0.2], [2.2, 1.3, -16.2], 0, ghost); w.blocker([0.2, 2.6, 2.8], [-10.6, 1.3, -17.6], 0, ghost);
      for (const [x, z] of [[-5.05, -24], [-5.05, -38], [-5.05, -52], [-5.05, -80], [-5.05, -94], [2.75, -31], [2.75, -45], [2.75, -59], [2.75, -84], [2.75, -98], [-12.8, -66], [-12.8, -84], [-12.8, -98]]) farola(x, z);
      [['ANDÉN 1', -12.9], ['ANDÉN 2', -5.05], ['ANDÉN 3', 2.75], ['ANDÉN 4', 11.4]].forEach(([t, x], i) => { pila(p => { p.barra(IRON, V(-0.6, 3.6, 0), V(-0.6, 9.6, 0), 0.03, 0.03, V(0, 0, 1)); p.barra(IRON, V(0.6, 3.6, 0), V(0.6, 9.6, 0), 0.03, 0.03, V(0, 0, 1)); }, x, -14.02); box('hierro', 1.5, 0.5, 0.05, x, 3.4, -20.6, 0, { ...deco, edge: false }); plate(t, 1.44, 0.44, 'esmalte', x, 3.4, -20.57); pila(p => { for (const q of [-0.6, 0.6]) p.barra(IRON, V(q, 3.6, 0), V(q, 9.7, 0), 0.03, 0.03, V(0, 0, 1)); }, x, -20.6); });
    }

    // ================================================================ the trains: two that do not leave, and the mail
    function trains() {
      const still = (cars, x, z, r, dark = false, y = VIA.rail) => { const t = train(E, cars, { still: true, dark }); t.o.name = 'tren'; t.o.userData.colliders = trainSolid(t); w.add(t.o, x, z, r, y); return t; };
      const a = still(['coche'], VIA.v1, ENGINES[0][1], 0); still([], VIA.v1, -19, 180); const b = still(['coche', 'coche'], VIA.v2, ENGINES[1][1], 0); still([], VIA.v2, -19, 180);
      const eyes = (t, x, z, r, k = 1, c = GAS, y = VIA.rail) => { for (const l of t.lamps) { const p = l.clone().applyAxisAngle(V(0, 1, 0), r * RAD); globe(x + p.x, y + p.y, z + p.z, 0.55); } const f = V(0, 0, -1.4).applyAxisAngle(V(0, 1, 0), r * RAD); lamp(x + f.x, 1.5, z + f.z, { color: c, intensity: 0.7 * k, range: 9, halo: false }); };
      eyes(a, VIA.v1, ENGINES[0][1], 0); eyes(b, VIA.v2, ENGINES[1][1], 0); eyes(a, VIA.v1, -19, 180); eyes(b, VIA.v2, -19, 180);
      // the mail: it can leave
      const t = H.mail = train(E, ['furgon', 'coche', 'coche', 'coche', 'coche']); live(t.o, VIA.v3, VIA.rail, ENGINES[2][1]); t.at = 0; t.solid = trainSolid(t); t.z0 = ENGINES[2][1];
      for (const c of t.solid) { const b = w.addBox(c.size, [VIA.v3 + c.pos[0], VIA.rail + c.pos[1], t.z0 + c.pos[2]]); w.boxes.pop(); c.nav = b; }                                             // on the map of the ways it is always there: nobody has to walk where it stood
      const van = t.cars[0], door = E.mesh('puerta'); H.vanDoor = door; door.position.set(1.62, 0, van.z); t.o.add(door); H.van = V(VIA.v3 + 1.6, 1, t.z0 + van.z); const sacks = [[0.5, -1.7], [-0.4, -1.3], [0.55, 1.6], [-0.3, 1.9], [0.1, -1.95]]; for (const [x, z] of sacks) { const s = E.mesh('saca'); s.position.set(x, 1.16, van.z + z); s.rotation.y = x * 3; t.o.add(s); }
      const g = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 1.5), basic('est_furgon_luz', { color: 0x6a4420 })); g.position.set(1.4, 2.1, van.z); void g; H.mailLamps = [0, 0.92, -0.92].map(x => { const m = new THREE.Mesh(globes, GLOBE); m.scale.setScalar(0.55); m.position.set(x, 1.47, t.F - 4.5); t.o.add(m); return m; });
      H.mailLight = lamp(VIA.v3, 1.6, t.z0 - 1.6, { intensity: 0.8, range: 10, halo: false }); H.vanLight = lamp(VIA.v3 + 2.6, 2.6, t.z0 + van.z, { color: WARM, intensity: 0.8, range: 7, halo: false });
      H.kin = t.solid.map(c => eng.phys.addKinematic(c.size, V(VIA.v3 + c.pos[0], VIA.rail + c.pos[1], t.z0 + c.pos[2]), new THREE.Quaternion()));
      /** d: metres it has gone north. */
      const q0 = new THREE.Quaternion(); H.mailTo = d => { t.roll(d - t.at); t.at = d; t.o.position.z = t.z0 - d; t.o.visible = d < 150; t.solid.forEach((c, i) => eng.phys.setKinematic(H.kin[i], V(VIA.v3 + c.pos[0], VIA.rail + c.pos[1] - (d >= 150 ? 60 : 0), t.z0 + c.pos[2] - d), q0)); H.mailLight.intensity = d > 1 ? 0 : 0.8; H.vanLight.intensity = d > 1 ? 0 : 0.8; };
    }

    // ================================================================ the head of the platforms: the board, the clock, cases, people's things
    function head() {
      const B = H.tablon = new Tablon(8.8); live(B.o, 0, 6.6, -13.38); const hh = B.h / 2; for (const s of [-1, 1]) { pila(p => p.barra(IRON, V(0, 0, 0), V(0, 9.4, 0), 0.2, 0.2, V(0, 0, 1)), s * 4.75, -13.5); w.blocker([0.34, 5, 0.34], [s * 4.75, 2.5, -13.5]); box('piedra', 0.5, 0.5, 0.5, s * 4.75, 0.25, -13.5); }
      box('madera', 9.3, hh * 2 + 0.5, 0.16, 0, 6.6, -13.5, 0, { ...ghost, edge: false }); for (const s of [-1, 1]) box('hierro', 9.7, 0.14, 0.3, 0, 6.6 + s * (hh + 0.3), -13.46, 0, { ...deco }); plate('SALIDAS', 2.6, 0.5, 'oro', 0, 6.6 + hh + 0.68, -13.4, 0); box('hierro', 9.2, 0.12, 0.12, 0, 8.9, -13.5, 0, deco); plate('SALIDA A LA CIUDAD', 4.4, 0.6, 'oro', 0, 6.6, -13.6, 180);
      lamp(-2.4, 8.7, -11.9, { intensity: 0.55, range: 7, halo: false }); lamp(2.4, 8.7, -11.9, { intensity: 0.55, range: 7, halo: false });
      put('reloj', 0, -14.1, 0, 11.4); for (const r of [0, 180]) { const g = new THREE.Group(); g.add(dial(1.02)); w.add(g, 0, -14.1 + (r ? -0.17 : 0.17), r, 11.4); } pila(p => { for (const s of [-0.86, 0.86]) p.barra(IRON, V(s, 14.3, 0), V(s, 16.2, 0), 0.05, 0.05, V(0, 0, 1)); }, 0, -14.1); lamp(0, 11.4, -12.6, { intensity: 0.5, range: 7, halo: false });
      // where people have been waiting
      some('baul', [[7.4, -8.2, 20], [-6.2, -11.4, -35], [11.2, -12.6, 80], [3.4, -4.4, 160], [-4.6, -4.9, 100]]); some('maleta', [[8.3, -8.6, 50], [6.6, -7.3, 10], [-5.2, -11.9, 0], [-7.1, -11.0, 80], [11.6, -11.5, 15], [2.5, -4.9, 70]]); some('maletag', [[10.3, -13.3, 0], [-4.1, -6.1, 25]]); some('maletin', [[8.2, -7.6, 100], [-6.6, -12.5, 30], [4.2, -5.1, 0]]); some('bolsa', [[-5.6, -10.4, 60], [12.1, -13.6, 0]]);
      put('carretilla', 12.6, -5.6, -20); put('baul', 12.55, -5.6, -20, 0.36); put('percha', -9.2, -14.8); farola(-9.4, -10.4, 90); farola(9.4, -10.4, 90);
    }

    // ================================================================ the ticket offices: four windows, and one long room behind them
    function offices() {
      const X = -15.35, x0 = -19.8, x1 = -15.7, names = ['INFORMACIÓN', 'BILLETES', 'RECLAMACIONES', 'DESPACHO'];
      ground('madera', x0, -28.2, x1, 0.2, 0); box('cal', 0.3, 5.8, 28.6, x0 - 0.15, 2.9, -14); box('cal', 4.3, 5.8, 0.3, (x0 + x1) / 2, 2.9, 0.25); box('cal', 4.3, 5.8, 0.3, (x0 + x1) / 2, 2.9, -28.25); box('madera', 4.3, 0.12, 28.6, (x0 + x1) / 2, 5.75, -14, 0, ghost); box('madera', 0.05, 1.3, 28.4, x0 + 0.03, 0.65, -14, 0, deco);
      H.shutters = []; const pan = (y, z, W, h) => { const g = new THREE.PlaneGeometry(W, h), u = g.attributes.uv; for (let i = 0; i < 4; i++) u.setXY(i, u.getX(i) * W / 0.5, u.getY(i) * h / 0.5); const m = new THREE.Mesh(g, FROST); m.userData.noShadow = true; const G = new THREE.Group(); G.name = 'esmerilado'; G.add(m); w.add(G, X - 0.05, z, 90, y); };
      for (let k = 0; k < 4; k++) { const z = bay(k); put('taquilla', X, z, 90); pan(3.98, z, 3.7, 2.7); for (const s of [-1, 1]) pan(1.68, z + s * 1.2, 1.2, 1.2);
        box('hierro', 0.06, 0.4, 2.3, X + 0.13, 2.47, z, 0, { ...deco, edge: false }); plate(names[k], 2.24, 0.36, 'esmalte', X + 0.165, 2.47, z, 90); plate(String(k + 1), 0.46, 0.46, 'negro', X + 0.1, 3.0, z - 1.2, 90);
        const s = new THREE.Group(), m = E.mesh('persiana'); m.position.y = -2.24; m.castShadow = true; s.add(m); s.rotation.y = PI / 2; live(s, X, 2.24, z); const T = { o: s, z, k, open: 0, to: 0, set(v, now) { this.to = v; if (now) this.pose(v); }, pose(v) { this.open = v; s.scale.y = Math.max(0.03, 1 - v * 0.97); } }; H.shutters.push(T);
        w.point('v' + (k + 1), -13.7, z, 0, -90); w.point('dentro' + (k + 1), -16.75, z, 0, 90); lamp(-17.4, 3.9, z, { color: WARM, intensity: k === 3 ? 0 : 0.75, range: 7, halo: false }); if (k === 3) H.lamp4 = w.lamps.at(-1); w.add(P.escritorio({ w: 1.5, con: ['papel', 'sello'], seed: k + 2 }), -19.2, z + 2.1, 90); }
      w.add(P.estante({ w: 6, h: 3, seed: 8 }), x0 + 0.2, -21, 90); w.add(P.estante({ w: 6, h: 3, seed: 9 }), x0 + 0.2, -7, 90); H.silla4 = w.add(P.silla({ seed: 3 }), -16.7, bay(3), 90);
      { const g = R.text('CERRADO', 0.62, 0.26, 'papel'); g.rotation.y = PI / 2; H.cerrado = live(g, X + 0.13, 1.74, bay(3)); } plate('VUELVA USTED\nMAÑANA', 1.5, 0.8, 'rojo', -14.96, 3.05, -14, 90); box('madera', 0.05, 0.92, 1.62, -14.99, 3.05, -14, 0, { ...deco });
      put('percha', -13.9, -29.6); put('banco', -14.4, bay(4) + 0.4, 90);
      linde(w, [[-12.9, -15.4], [-12.9, -19.4]], { kind: 'estaca' });                                 // the queue of window three
    }

    // ================================================================ the cantina
    function cantina() {
      const x0 = -26.5, x1 = -15.7, z0 = -57, z1 = -35, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2; ground('losa', x0, z0, x1 + 0.75, z1, 0); ground('azulejoA', x0 + 0.4, z0 + 0.4, x1 - 0.2, z1 - 0.4, 0.004, { ...ghost, ...deco });
      box('albero', 0.4, 5.8, 22.8, x0 - 0.2, 2.9, cz); for (const z of [z0 - 0.2, z1 + 0.2]) box('albero', 11.2, 5.8, 0.4, cx, 2.9, z); box('madera', 11.2, 0.14, 22.8, cx, 5.75, cz, 0, ghost); for (const z of [-39.4, -43.8, -48.2, -52.6]) box('madera', 11, 0.28, 0.26, cx, 5.54, z, 0, { ...ghost });
      for (const [a, b, r] of [[x0 + 0.06, cz, 90], [cx, z0 + 0.06, 0], [cx, z1 - 0.06, 180]]) box('azulejoA', r === 90 ? 0.06 : 10.8, 1.3, r === 90 ? 22 : 0.06, a, 0.65, b, 0, { ...deco, edge: false });
      w.add(P.mostrador({ w: 7, h: 1.08, d: 0.62, rail: true }), -24.4, -44.6, 90); w.add(P.estante({ w: 6.6, h: 2.6, que: 'libros', seed: 4 }), x0 + 0.24, -44.6, 90); for (const [z, k] of [[-46.6, 'botijo'], [-43, 'lebrillo'], [-42.2, 'cantaro']]) w.add(P.cantaro({ kind: k, seed: z | 0 }), -24.4, z, 0, 1.09);
      const table = (x, z, L, seed) => { w.add(P.mesa({ r: 0.45 }), x, z); L.forEach(([dx, dz], i) => w.add(P.silla({ seed: seed + i }), x + dx, z + dz, Math.atan2(-dx, -dz) / RAD)); };
      table(-17.9, -46.0, [[0, 0.82], [0, -0.82], [-0.82, 0]], 2); table(-23.6, -54.9, [[0, -0.8], [0.86, 0]], 8); table(-20.4, -53.0, [[-0.8, 0], [0.4, 0.75]], 12); table(-21.2, -38.6, [[0, 0.8], [0.8, 0]], 16); table(-20.9, -49.4, [[-0.8, 0.1], [0.7, -0.5]], 20);
      for (const [x, z] of [[-21, -40.5], [-21, -46], [-21, -52.4], [-17.8, -46]]) { pila(p => p.barra(BRASS, V(0, 3.2, 0), V(0, 5.6, 0), 0.025, 0.025, V(0, 0, 1)), x, z); globe(x, 3.0, z, 1.15); lamp(x, 3.0, z, { intensity: 0.85, range: 8 }); }
      plate('CANTINA', 2.7, 0.66, 'oro', -14.93, 6.06, bay(6), 90); put('percha', -17.4, -39.6); w.add(P.silla({ seed: 31 }), -18.5, -38.9, 60);
      put('bolsa', -23.9, -54.35, 20); plate('HOY: CAFÉ\nMAÑANA: LO QUE HAYA', 1.3, 0.9, 'tiza', -26.28, 3.2, -52.4, 90, 170);
    }

    // ================================================================ the yard: points, signal, far platform
    function yard() {
      const G = 'tierra'; ground(G, -20.5, -168.5, 32.5, -105, VIA.bed); ground(BED, VIA.v1 - 1.7, -128, VIA.v1 + 1.7, -105, VIA.bed + 0.012, { ...ghost, ...deco }); ground(BED, VIA.v3 - 1.7, -168, VIA.v3 + 1.7, -105, VIA.bed + 0.012, { ...ghost, ...deco });
      const wall = (x0, z0, x1, z1, h = 9) => { const L = Math.hypot(x1 - x0, z1 - z0), a = Math.atan2(-(z1 - z0), x1 - x0) / RAD; box('ladrillo', L + 0.6, h + 0.4, 0.6, (x0 + x1) / 2, h / 2 - 0.3, (z0 + z1) / 2, a, ghost); box('piedra', L + 0.7, 0.24, 0.84, (x0 + x1) / 2, h + 0.02, (z0 + z1) / 2, a, { ...ghost, ...deco }); for (let u = 3; u < L - 1; u += 7) box('ladrillo', 0.7, h, 0.9, x0 + (x1 - x0) * u / L, h / 2 - 0.3, z0 + (z1 - z0) * u / L, a, ghost); };
      wall(-20.3, -105.4, -15.7, -105.4); wall(15.7, -105.4, 32.3, -105.4); wall(-20.3, -105, -20.3, -116.7); wall(-20.3, -119.3, -20.3, -149.6); wall(-20.3, -165.4, -20.3, -168.3); wall(32.3, -105, 32.3, -200.5, 10); wall(-20.3, -168.3, 4.2, -168.3); wall(9.2, -168.3, 17.8, -168.3); wall(17.8, -168, 17.8, -200.5, 10);
      box('ladrillo', 5, 3, 0.6, VIA.v3, 7.2, -168.3, 0, ghost); for (const s of [-1, 1]) box('ladrillo', 0.5, 6, 24, VIA.v3 + s * 2.6, 2.7, -180.2, 0, ghost); { const g = new THREE.Group(), m = new THREE.Mesh(new THREE.PlaneGeometry(6, 7), DARK); g.name = 'tunel'; g.add(m); w.add(g, VIA.v3, -191, 0, 3); } box('ladrillo', 5.6, 0.4, 24, VIA.v3, 5.9, -180.2, 0, ghost); w.blocker([5, 5, 0.4], [VIA.v3, 2.2, -168.6], 0, ghost);
      { const h = w.add(K.door({ w: 1.6, h: 2.6, kind: 'plain' }), -20.3, -118, 90, VIA.bed); void h; } box('ladrillo', 0.6, 6.6, 2.7, -20.3, 5.6, -118, 0, ghost); w.blocker([0.5, 2.6, 1.7], [-20.4, 1.0, -118]); H.puertaBec = V(-19.2, VIA.bed, -118); lamp(-19.6, 3.1, -118, { color: WARM, intensity: 0.7, range: 6, halo: false }); globe(-19.85, 3.05, -118, 0.8);
      // the four points of track three, each with its lantern: red until its lever is right. A blade that turns, the rail that leaves, the plate with the number.
      H.points = {}; for (const [n, z, s] of [[4, -117, -1], [7, -125, 1], [2, -133.5, -1], [9, -142, 1]]) { const x = VIA.v3; H.line([[x + s * 0.12, z - 1.6], [x + s * 0.9, z - 5], [x + s * 2.6, z - 9]], 'desvio');
        const b = new THREE.Group(), p = new Pila(); for (const q of [-0.8, 0.8]) p.barra(RAIL, V(q, 0, 0), V(q, 0, -2.6), 0.05, 0.1); b.add(p.grupo()); live(b, x, VIA.rail - 0.03, z); const lx = x + s * 2.6; pila(p => { p.barra(IRON, V(0, VIA.bed, 0), V(0, 0.95, 0), 0.07, 0.07, V(0, 0, 1)); p.barra(IRON, V(0, -0.1, 0), V(-s * 1.6, -0.1, 0), 0.05, 0.04); }, lx, z); w.blocker([0.36, 1.5, 0.36], [lx, 0.5, z]); box('hierro', 0.3, 0.3, 0.26, lx, 1.1, z, 0, { ...deco, edge: false }); plate(String(n), 0.34, 0.34, 'negro', lx, 1.5, z + 0.02, 0, 240);
        const eye = basic('est_ojo' + n, { color: 0xff3018 }), m = new THREE.Mesh(new THREE.CircleGeometry(0.1, 14), eye), m2 = new THREE.Mesh(m.geometry, eye); m2.rotation.y = PI; m2.position.z = -0.27; const o = new THREE.Group(); o.add(m, m2); live(o, lx, 1.1, z + 0.135); const l = lamp(lx, 1.25, z + 0.5, { color: 0xff4020, intensity: 0.3, range: 4, halo: false });
        H.points[n] = { set(on) { eye.color.setHex(on ? 0x40ff9a : 0xff3018).multiplyScalar(2.2); l.color = on ? 0x40ff9a : 0xff4020; b.rotation.y = on ? 0 : s * -0.09; } }; H.points[n].set(false); }
      // the starting signal
      const sx = 10.2, sz = -152; put('senal', sx, sz, 0, VIA.bed); const arm = E.mesh('brazo'); live(arm, sx + 0.0, VIA.bed + 5.95, sz + 0.2); arm.castShadow = true; const col = basic('est_senal', { color: 0xff3018 }), disc = new THREE.Mesh(new THREE.CircleGeometry(0.13, 16), col); live(disc, sx + 0.3, VIA.bed + 5.5, sz + 0.16); const l = lamp(sx + 0.3, VIA.bed + 5.5, sz + 0.9, { color: 0xff4020, intensity: 0.5, range: 6 });
      H.signal = { arm, disc, set(k) { arm.rotation.z = -k * 0.72; const g = k > 0.5; col.color.setHex(g ? 0x40ff9a : 0xff3018).multiplyScalar(2.6); l.color = g ? 0x40ff9a : 0xff4020; } }; H.signal.set(0);
      // the far platform and what is going up
      ground('losa', 17.4, -158, 22.2, -114, 0); w.ramp('losa', 4.8, 2.4, 0.28, 19.8, -111.6, 0, VIA.bed); w.ramp('losa', 4.8, 2.4, 0.28, 19.8, -160.4, 180, VIA.bed); box('piedra', 0.42, 0.5, 44, 22.0, -0.235, -136, 0, { ...ghost, ...deco }); box('piedra', 0.42, 0.5, 44, 17.6, -0.235, -136, 0, { ...ghost, ...deco });
      ground(BED, VIA.v4 - 1.7, -160, VIA.v4 + 1.7, -107, VIA.bed + 0.012, { ...ghost, ...deco }); for (const z of [-118, -132, -146]) farola(18.4, z, 90); plate('VÍA ÚNICA', 1.6, 0.5, 'esmalte', 18.4, 2.45, -124.0, 0); pila(p => p.barra(IRON, V(0, 0, 0), V(0, 2.7, 0), 0.08, 0.08, V(0, 0, 1)), 18.4, -124.08); w.blocker([0.3, 2.7, 0.3], [18.4, 1.35, -124.08]);
      const crates = [['ARCHIVO', [[20.9, -136.2, 4], [20.8, -137.6, -6], [20.9, -136.9, 2, 0.84]]], ['FAROLES', [[20.7, -139.4, 3], [20.75, -139.3, -9, 0.84]]], ['CINTA', [[20.9, -140.9, -4], [20.2, -141.9, 12]]], ['SELLOS', [[20.9, -142.6, 6]]], ['CÉDULAS\nEN BLANCO', [[20.7, -144.2, -3], [20.8, -145.5, 5], [20.7, -144.9, 2, 0.84], [20.8, -144.8, -7, 1.68]]]];
      for (const [t, L] of crates) { let m = null; for (const [x, z, r, y = 0] of L) { put('cajon', x, z, r - 90, y); const g = new THREE.Group(); g.name = 'letrero'; g.add(m = m ? m.clone() : R.text(t, 0.82, 0.42, 'plantilla', 200)); w.add(g, x - 0.412 * Math.cos((r) * RAD), z + 0.412 * Math.sin(r * RAD), r - 90, y + 0.44); } }
      put('cajon', 20.2, -150.9, -90, 0, { s: [0.62, 0.62, 0.62] }); plate('LETRA B\nPENDIENTE\nDE FIRMA', 0.52, 0.34, 'plantilla', 19.945, 0.29, -150.9, -90, 260); put('carretilla', 19.0, -141.4, 175); put('cajon', 19.0, -141.3, 95, 0.36); put('banco', 18.0, -127, 90);
      some('cajon', [[-17.6, -108.2, 20], [-18.4, -109.8, 80], [-18.0, -109, 40, 0.84], [12.0, -118.4, 15], [28.6, -110, 30], [29.4, -111.6, 0]]); some('baul', [[-16.4, -109.6, 10]]); w.add(P.escombros({ rx: 2, rz: 1.2, h: 0.8, seed: 5, solid: true }), -16, -160, 0, VIA.bed); farola(-6, -112, 90, VIA.bed); farola(-13, -134, 0, VIA.bed); farola(1.4, -146, 0, VIA.bed);
    }

    // ================================================================ the signal box «La Única»: all glass, on iron legs
    function box5() {
      const x0 = 9.4, x1 = 14.6, z0 = -113.3, z1 = -108.3, y = 5.2, h = 2.75, cx = 12, cz = (z0 + z1) / 2; box('madera', x1 - x0 + 0.5, 0.2, z1 - z0 + 0.3, cx, y - 0.1, cz); box('madera', 2.3, 0.2, 2.0, 13.5, y - 0.1, -107.35);
      pila(p => { for (const x of [x0, x1]) for (const z of [z0, z1]) p.barra(IRON, V(x - cx, VIA.bed, z - cz), V(x - cx, y + h, z - cz), 0.16, 0.16, V(0, 0, 1)); for (const z of [z0, z1]) { p.barra(IRON, V(x0 - cx, y - 0.32, z - cz), V(x1 - cx, y - 0.32, z - cz), 0.14, 0.26); for (const s of [-1, 1]) p.barra(IRON, V(s * 2.6, 3.4, z - cz), V(s * 1.2, y - 0.4, z - cz), 0.08, 0.1, V(0, 0, 1)); } for (const x of [x0, x1]) p.barra(IRON, V(x - cx, y - 0.32, z0 - cz), V(x - cx, y - 0.32, z1 - cz), 0.14, 0.26);
        // the frames of the windows
        const f = (a, b) => { const n = Math.round(a.distanceTo(b) / 0.86); for (const q of [y + 0.72, y + 1.95, y + h]) p.barra(WHITE, a.clone().setY(q), b.clone().setY(q), 0.06, q > y + 2.5 ? 0.14 : 0.06); for (let i = 0; i <= n; i++) { const c = a.clone().lerp(b, i / n); p.barra(WHITE, c.clone().setY(y), c.clone().setY(y + h), 0.055, 0.055, V(0, 0, 1)); } }; const A = V(x0 - cx, 0, z0 - cz), B = V(x1 - cx, 0, z0 - cz), C = V(x1 - cx, 0, z1 - cz), D = V(x0 - cx, 0, z1 - cz); f(A, B); f(B, C); f(D, A); f(D, V(12.75 - cx, 0, z1 - cz)); }, cx, cz);
      const panes = new THREE.Group(); panes.name = 'cristal'; for (const [W, px, pz, r] of [[5.2, 0, -2.5, 0], [5, 2.6, 0, 90], [5, -2.6, 0, 90], [3.3, -0.95, 2.5, 0]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(W, h - 0.72), PANE); m.position.set(px, y + 0.72 + (h - 0.72) / 2, pz); m.rotation.y = r * RAD; m.userData.noShadow = true; panes.add(m); } w.add(panes, cx, cz);
      for (const [W, px, pz, r] of [[5.2, 0, -2.5, 0], [5, 2.6, 0, 90], [5, -2.6, 0, 90], [3.3, -0.95, 2.5, 0]]) { box('madera', W, 0.7, 0.05, cx + px, y + 0.35, cz + pz, r, { collide: false, edge: false }); w.blocker([W, h, 0.14], [cx + px, y + h / 2, cz + pz], r); }
      box('teja', 6.1, 0.14, 5.9, cx, y + h + 0.12, cz, 0, ghost); box('madera', 5.2, 0.06, 5, cx, y + h + 0.02, cz, 0, ghost);
      // the stairs: treads, two strings, a rail on each side; a slope to walk on
      const L = 11, n = 26, sx = 13.5, zs = -95.5, W = 1.5; w.addBox([W, 0.2, Math.hypot(L, y)], [sx, y / 2 - 0.11, zs - L / 2], 0, [Math.atan2(y, L), 0, 0]).name = 'escalera'; const tr = []; for (let i = 0; i < n; i++) tr.push(new THREE.BoxGeometry(W, 0.045, 0.44).translate(0, (i + 1) * y / n - 0.03, -(i + 0.5) * L / n)); { const g = new THREE.Group(); g.name = 'peldanos'; g.add(new THREE.Mesh(mergeGeometries(tr, false), M.madera)); w.add(g, sx, zs); }
      pila(p => { for (const s of [-1, 1]) { const x = s * (W / 2 + 0.03); p.barra(IRON, V(x, -0.05, 0), V(x, y - 0.08, -L), 0.06, 0.3); p.barra(IRON, V(x, 0.95, -0.1), V(x, y + 0.95, -L), 0.045, 0.05); p.barra(IRON, V(x, y + 0.95, -L), V(x, y + 0.95, -L - 1.9), 0.045, 0.05); for (let i = 0; i <= 9; i++) p.barra(IRON, V(x, i / 9 * y, -i / 9 * L - 0.05), V(x, i / 9 * y + 0.95, -i / 9 * L - 0.05), 0.035, 0.035, V(0, 0, 1)); } for (const q of [0.55, 1]) for (const s of [-1, 1]) p.barra(IRON, V(s * 0.72, VIA.bed, -L * q - (q < 1 ? 0 : 0.2)), V(s * 0.72, y * q - 0.2, -L * q - (q < 1 ? 0 : 0.2)), 0.1, 0.1, V(0, 0, 1)); }, sx, zs);
      for (const s of [-1, 1]) { const x = sx + s * (W / 2 + 0.08), a = Math.atan2(y, L); w.addBox([0.1, 1.3, Math.hypot(L, y)], [x, y / 2 + 0.55, zs - L / 2], 0, [a, 0, 0], false).name = 'pasamano'; w.blocker([0.1, 1.3, 2.0], [x + (s > 0 ? 0.3 : -0.3), y + 0.6, -107.4], 0, ghost); } w.blocker([1.5, 1.7, 3.4], [sx, 0.85, -101], 0, {}); some('baul', [[13.5, -101.2, 90], [13.4, -102.6, 80]], { solid: false }); w.blocker([0.7, 1.3, 0.1], [12.4, y + 0.6, -106.4], 0, ghost); w.blocker([0.5, 1.3, 0.1], [14.6, y + 0.6, -106.4], 0, ghost);
      // the frame of twelve levers, and the diagram over the window
      const k = 1.55, fz = -111.75; H.lev = Array.from({ length: 12 }, (_, i) => ({ n: i + 1, x: cx + (-1.21 + 0.22 * i) * k, a: 0.32, to: 0.32 })); put('marco', cx, fz, 0, y, { s: [k, 1, 1] }); const I = new THREE.InstancedMesh(E.geo.palanca, E.mat.cosas, 12), sg = new THREE.CylinderGeometry(0.034, 0.034, 0.42, 10).translate(0, 0.78, 0.0), J = new THREE.InstancedMesh(sg, std('est_camisa', 0xffffff, 0.45, 0.1), 12); I.frustumCulled = J.frustumCulled = false; I.castShadow = true;
      const COL = { 4: 0x1f4fa0, 7: 0x1f4fa0, 2: 0x1f4fa0, 9: 0x1f4fa0, 11: 0xb3221c }; H.lev.forEach((l, i) => J.setColorAt(i, new THREE.Color(COL[l.n] ?? 0xd8d2c2))); live(I); live(J); const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), one = V(1, 1, 1); H.poseLevers = () => { H.lev.forEach((l, i) => { m4.compose(V(l.x, y + 0.12, fz), q4.setFromAxisAngle(V(1, 0, 0), l.a), one); const T = new THREE.Matrix4().makeTranslation(0, -0.12, 0); m4.multiply(T); I.setMatrixAt(i, m4); J.setMatrixAt(i, m4); }); I.instanceMatrix.needsUpdate = J.instanceMatrix.needsUpdate = true; }; H.poseLevers();
      for (const l of H.lev) plate(String(l.n), 0.2, 0.13, 'laton', l.x, y + 0.31, fz + 0.36, 0, 300); w.point('garita', 12.6, -109.6, y, 0); w.point('palancas', 12, -110.75, y, 180);
      H.diagram = {}; const D = R.pon(3.9, 0.56, (g, W, HH) => { g.fillStyle = '#ddd6c0'; g.fillRect(0, 0, W, HH); g.strokeStyle = '#1c1712'; g.lineWidth = 5; g.lineCap = 'round'; const y0 = HH * 0.62; g.beginPath(); g.moveTo(W * 0.04, y0); g.lineTo(W * 0.96, y0); [0.2, 0.36, 0.52, 0.68].forEach((u, i) => { g.moveTo(W * u, y0); g.lineTo(W * (u + 0.07), y0 + (i % 2 ? 1 : -1) * HH * 0.24); g.lineTo(W * (u + 0.14), y0 + (i % 2 ? 1 : -1) * HH * 0.24); }); g.stroke(); g.lineWidth = 2; g.strokeRect(6, 6, W - 12, HH - 12); }, 250); { const g = new THREE.Group(); g.name = 'diagrama'; g.add(D); w.add(g, cx, z0 + 0.12, 0, y + 2.32); } box('madera', 4.06, 0.68, 0.05, cx, y + 2.32, z0 + 0.08, 0, { ...deco, edge: false });
      [[4, 0.2], [7, 0.36], [2, 0.52], [9, 0.68], [11, 0.88]].forEach(([n, u]) => { const c = basic('est_piloto' + n, { color: 0x3a1410 }), m = new THREE.Mesh(new THREE.CircleGeometry(0.052, 14), c); live(m, cx + (u - 0.5) * 3.9, y + 2.32 - 0.07, z0 + 0.135); plate(String(n), 0.17, 0.12, 'negro', cx + (u - 0.5) * 3.9, y + 2.32 + (n === 7 || n === 9 || n === 11 ? 0.12 : -0.2), z0 + 0.13, 0, 300); H.diagram[n] = on => c.color.setHex(on ? 0x5affa8 : 0x3a1410).multiplyScalar(on ? 2 : 1); });
      globe(cx, y + 2.45, cz + 1.1, 1); lamp(cx, y + 2.4, cz + 1.1, { intensity: 1, range: 9 }); w.add(P.silla({ seed: 5 }), 10.1, -109.2, 130, y); plate('LA ÚNICA', 2.6, 0.5, 'oro', cx, y - 0.32, z0 - 0.08, 180); plate('LA ÚNICA', 2.2, 0.42, 'oro', 11.0, y - 0.32, z1 + 0.1, 0); lamp(11.4, 2.7, -106.9, { intensity: 0.5, range: 7, halo: false });
    }

    // ================================================================ the Office's train: black, no number, a cold lamp; and its ramp to the gate that is still shut
    function blackTrain() {
      const x = VIA.v4, zf = -156, t = train(E, ['furgon', 'furgon'], { still: true, dark: true }); t.o.name = 'tren'; t.o.userData.colliders = trainSolid(t); w.add(t.o, x, zf, 0, VIA.rail); H.black = { x, z: zf, t };
      const ICE = std('est_hielo', 0xdfeaff, 0.3, 0, { emissive: 0xbfd6ff, emissiveIntensity: 3 }), g = new THREE.Group(); g.name = 'farolFrio'; for (const l of t.lamps) { const m = new THREE.Mesh(globes, ICE); m.scale.setScalar(l.x ? 0.5 : 0.95); m.position.copy(l); m.userData.noShadow = true; g.add(m); } w.add(g, x, zf, 0, VIA.rail); H.cold = lamp(x, 1.6, zf - 1.9, { color: 0xbcd4ff, intensity: 1, range: 13, glow: [x, 1.33, zf + 0.55] });
      H.line([[x, -108], [x, -134]], 'via'); H.line([[x, -134], [x, -161]], 'via');
      // the trestle: from the ground to the gate, 9 m up in 38
      const z0 = -161, z1 = -199, up = 8.6, L = z0 - z1, a = Math.atan2(up, L), y = z => VIA.bed + (z0 - z) / L * up; pila(p => { for (const s of [-1, 1]) { p.barra(IRON, V(s * 1.5, y(z0) - 0.35, z0), V(s * 1.5, y(z1) - 0.35, z1), 0.22, 0.5); p.barra(RAIL, V(s * 0.87, y(z0) + 0.09, z0), V(s * 0.87, y(z1) + 0.09, z1), 0.07, 0.1); } for (let z = z0 - 4; z > z1; z -= 5) { const h = y(z); for (const s of [-1, 1]) { p.barra(IRON, V(s * 1.5, h - 0.5, z), V(s * (1.5 + h * 0.12), VIA.bed, z), 0.16, 0.16, V(0, 0, 1)); if (h > 2) p.barra(IRON, V(s * 1.5, h - 0.6, z), V(-s * (1.5 + h * 0.1), VIA.bed + 0.4, z), 0.08, 0.08, V(0, 0, 1)); } p.barra(IRON, V(-1.7, h - 0.45, z), V(1.7, h - 0.45, z), 0.16, 0.2); } }, x, 0);
      { const s = []; for (let z = z0; z > z1; z -= 0.8) s.push(new THREE.BoxGeometry(2.9, 0.12, 0.26).rotateX(a).translate(0, y(z) - 0.02, z)); const g = new THREE.Group(); g.name = 'traviesas'; g.add(new THREE.Mesh(mergeGeometries(s, false), M.madera)); w.add(g, x, 0); } w.addBox([3.4, 0.5, Math.hypot(L, up)], [x, VIA.bed + up / 2 - 0.35, (z0 + z1) / 2], 0, [a, 0, 0], false); ground('tierra', 17.5, -201, 32.6, -168, VIA.bed);
      box('piedraHumeda', 16, 40, 1.4, 25, 18, -201.4, 0, ghost); const gy = y(z1), door = new THREE.Group(), p = new Pila(); for (let i = 0; i <= 10; i++) p.barra(IRON, V(-2.6 + i * 0.52, 0, 0), V(-2.6 + i * 0.52, 6, 0), 0.1, 0.1, V(0, 0, 1)); for (const h of [0.2, 2.1, 4, 5.9]) p.barra(IRON, V(-2.7, h, 0.03), V(2.7, h, 0.03), 0.12, 0.26); door.add(p.grupo()); door.name = 'porton'; const back = new THREE.Mesh(new THREE.PlaneGeometry(5.3, 6), basic('est_arriba', { color: 0x9fbcff })); back.position.set(0, 3, -0.2); back.userData.noShadow = true; door.add(back); w.add(door, x, -200.4, 0, gy); for (const s of [-1, 1]) box('piedra', 0.9, 7, 1.2, x + s * 3.1, gy + 3.2, -200.3, 0, ghost); box('piedra', 7.4, 1, 1.3, x, gy + 6.6, -200.3, 0, ghost); lamp(x, gy + 3.4, -197.5, { color: COLD, intensity: 1.2, range: 16, halo: false }); w.blocker([14, 6, 0.4], [25, 2.6, -161.6], 0, {});
    }

    // ================================================================ the way out: the rails go into the sand
    function quayWay() {
      const G = 'tierra'; ground(G, -36, -165.6, -20.2, -149.4, VIA.bed); ground('albero', -64.5, -165.6, -36, -149.4, VIA.bed + 0.004); for (const z of [-149.2, -165.8]) box('ladrillo', 44.6, 9.4, 0.7, -42.4, 4.3, z, 0, ghost); box('ladrillo', 0.7, 9.4, 16.6, -64.4, 4.3, -157.5, 0, ghost);
      // three banks of sand, the last one over the ends of the rails
      const dune = (x, z, rx, rz, h, s) => { const n = low ? 14 : 26, m = low ? 5 : 9, r = rng(s), pos = [], uv = [], ix = []; for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const a = i / n * 2 * PI, q = j / m, w = 1 + 0.12 * Math.sin(a * 3 + s) + 0.06 * Math.sin(a * 7 + s * 2), X = Math.cos(a) * rx * q * w, Z = Math.sin(a) * rz * q * w; pos.push(X, h * (1 - q * q) ** 1.4 - 0.02 + 0.02 * Math.sin(X * 5 + Z * 2) * (1 - q), Z); uv.push(X / 1.6, Z / 1.6); if (j < m && i < n) { const k = j * (n + 1) + i; ix.push(k, k + 1, k + n + 1, k + 1, k + n + 2, k + n + 1); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); const o = new THREE.Group(); o.name = 'arena'; o.add(new THREE.Mesh(g, M.albero)); void r; w.add(o, x, z, 0, VIA.bed); for (const [k, u] of [[0.75, 0.22], [0.5, 0.5], [0.25, 0.8]]) w.addBox([rx * 1.7 * k, 0.3, rz * 1.7 * k], [x, VIA.bed + h * u - 0.15, z]).name = 'arena'; };
      dune(-57.6, -160, 5.2, 4.4, 0.62, 2); dune(-45, -153.6, 4, 2.2, 0.4, 5); dune(-47, -164, 5, 1.5, 0.45, 7); farola(-30, -152.2, 0, VIA.bed); lamp(-52, 5, -157, { color: COLD, intensity: 0.6, range: 14, halo: false });
      { const g = new THREE.Group(), c = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 5), DARK); g.name = 'boca'; g.add(c); w.add(g, -64.02, -158, 90, 2.2); } for (const s of [-1, 1]) box('piedra', 0.6, 5.6, 0.7, -63.9, 2.5, -158 + s * 2.5, 0, ghost); box('piedra', 0.6, 0.8, 5.8, -63.9, 5.4, -158, 0, ghost); plate('AL MUELLE', 1.5, 0.44, 'esmalte', -63.55, 5.4, -158, 90);
    }

    // ================================================================ over it all: the vault of roots, moon through the grates, rays through the glass
    function over() {
      vault(w, -65, -205, 36, 49, { y: 31, seed: 12, grates: 0, walls: true }); for (const [x, z, r] of [[-22, 20, 1.6], [13, 33, 1.4], [-9, -128, 1.5], [14, -146, 1.4], [-50, -156, 2.2], [27, -176, 1.6]]) w.shaft([x, 29.5, z], { r, h: 29.7, color: 0x9db8ff });
      // light with dust in it: one mesh of soft sheets along the moon's way
      const [kx, ky, kz] = gfx.mood.keyDir, D = V(-kx, -ky, -kz).normalize(), N = 128, c = document.createElement('canvas'); c.width = 64; c.height = N; const g = c.getContext('2d'), im = g.createImageData(64, N), R2 = rng(9); for (let j = 0; j < N; j++) for (let i = 0; i < 64; i++) { const u = i / 63 * 2 - 1, v = j / (N - 1), e = Math.max(0, 1 - u * u) ** 1.5, s = 0.72 + 0.28 * Math.sin(i * 0.55 + 2) * Math.sin(i * 0.21), a = e * s * Math.min(1, v * 9) * (1 - v) ** 1.35, o = (j * 64 + i) * 4; im.data[o] = im.data[o + 1] = im.data[o + 2] = 255 * a; im.data[o + 3] = 255; } g.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; void R2;
      const mat = basic('est_rayos', { map: t, color: new THREE.Color(0.17, 0.21, 0.32), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }), P = [], U = [], I = [], sheet = (a, across, len) => { const b = a.clone().addScaledVector(D, len), h = across.clone().multiplyScalar(0.5), o = P.length / 3; for (const [q, s] of [[a, -1], [a, 1], [b, 1], [b, -1]]) P.push(q.x + h.x * s * (q === b ? 1.25 : 1), q.y + h.y * s, q.z + h.z * s * (q === b ? 1.25 : 1)); U.push(0, 1, 1, 1, 1, 0, 0, 0); I.push(o, o + 1, o + 2, o, o + 2, o + 3); };
      for (const l of H.lancets) if (l.top > 9) { const a = V(l.cx, l.top - 0.6, 0.7); sheet(a, V(2.5, 0, 0), (a.y + 0.2) / -D.y); if (!low) sheet(a.clone().add(V(0, -1.6, 0)), V(0, 3.4, 0), (a.y - 1.4) / -D.y); } for (let k = 1; k < 15; k += low ? 3 : 2) { const x = k % 4 === 1 ? 2.2 : -2.4, a = V(x, 17, -7 * k + 1.2); sheet(a, V(4.4, 0, 0), 17.2 / -D.y); if (!low) sheet(a, V(0, 0, 4.4), 17.2 / -D.y); }
      const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); q.setIndex(I); const o = new THREE.Mesh(q, mat); o.renderOrder = 12; o.frustumCulled = false; H.rays = live(o); H.raysMat = mat;
    }

    // ================================================================ places with a name
    function points() {
      const p = (n, x, z, yaw = 0, y = 0) => w.point(n, x, z, y, yaw), b = VIA.bed;
      p('start', -3, 26.4, 180); p('madejaStart', -4.3, 27, 180); p('puerta', 0, 3, 180); p('vestibulo', 0, -4.6, 180); p('camFuera0', -15, 40, 0, 1.6); p('frente', 1, 4, 0, 7.6);
      p('camNave', 5.4, -3.2, 0, 2.0); p('nave', -2.6, -40, 0, 6.4); p('camTablon', 0.6, -4.4, 0, 2.3); p('tablon', 0, -13.4, 0, 6.75); p('bajoTablon', 0, -9.6, 180);
      p('cola', -12.2, -17.5, -90); p('cola4', -12.6, -22.6, 200); p('camV4', -18.7, -23.2, 0, 1.95); p('silla4', -16.7, bay(3), 90, 0.0); p('fuera4', -14.2, bay(3), -90); p('larra4', -13.7, bay(3) + 1.15, -90);
      p('cantina', -13.4, -45.5, -90); p('becquer', -23.6, -55.7, 0); p('becquerE', -22.1, -54.7, -90); p('viajante', -20.2, -51.9, 215); p('figaro', -17.9, -39.9, 60); p('figaroE', -18.6, -41.1, 25); p('carmen', -17.9, -45.18, 180); p('merimee', -17.9, -46.82, 0); p('carmenE', -18.72, -46, 90);
      p('borrow', -13.4, -70.5, 180); p('farolBorrow', -13.4, -72.2, 0); p('borrowE', -12.3, -69.6, 200); p('vaporIni', -12.6, -58.6, 180); p('cruce1', VIA.v1, -63.3, 90, -0.13); p('anden2', -5, -66, 90); p('cruce2', VIA.v2, -74.2, 90, -0.13); p('anden3', 2.75, -78.5, 90); p('cruce3', VIA.v3, -93.3, 90, -0.13); p('anden4', 11.6, -93.2, 180); p('escalera', 13.5, -94.4, 180); p('arriba', 13.5, -107.3, 180, 5.2);
      p('camSenal', 7.2, -137, 0, 2.7); p('senal', 10.2, -152.2, 0, 5.2); p('jefeCorreo', 9.6, -73.4, 0); p('correo', 9.7, -70.7, -90); p('camAnden', 12.9, -93, 0, 3.4); p('correoCarmen', 10.6, -66.6, -160); p('bancoMer', 14.35, -66, -90); p('finA4', 11.5, -104, 180);
      p('via1', VIA.v1, -100, 180, b); p('via2', VIA.v2, -100, 180, b); p('via3', VIA.v3, -100, 180, b); p('via4', VIA.v4, -158.5, 180, b); p('camUnica', 18.0, -162.6, 0, 2.5); p('archivo', 22.4, -147, 0, 1.9); p('muelleA', 19.4, -134.4, 180); p('cedulas', 19.8, -144.8, 90); p('letraB', 20.2, -150.9, -90, 0.52); p('ortizE', 18.9, -150.4, 100);
      p('boca', 0, -110.5, 0, b); p('relojN', 0, -105, 0, 12.7); p('jefeFin', 3.4, -109.6, 200, b); p('becFin0', -2, -106.6, 180, b); p('becFin', -1.6, -111.4, 60, b); p('puertaBec', -19.4, -118, 90, b); p('railes', -6, -138, 230, b); p('railes2', -24, -156.4, 270, b); p('finRailes', -54, -159.2, 270, b + 0.3); p('salida', -60.8, -158, 270, b);
      for (const [i, x, z] of [[1, 7.4, -8.2], [2, -6.2, -11.4], [3, 11.2, -12.6], [4, 3.4, -4.4], [5, -4.6, -4.9]]) p('maleta' + i, x, z, [20, -35, 80, 160, 100][i - 1], 0.14);
      w.zone('sala', -15, -16, 15, 0); w.zone('cantina', -26.5, -57, -15, -35); w.zone('andenes', -15, -105, 15, -57);
    }

    function things() {
      const d = (x, z, y = 0, n = 1) => w.pickup('duende', x, z, y, { n }); d(-28, 24); d(13.2, -3.2); d(-20.6, -26.6, 0, 2); d(-25.6, -36.4); d(-13.6, -92); d(3.6, -20.4); d(13.4, -58, 0, 2); d(29, -122, VIA.bed, 2); d(-17.4, -136, VIA.bed); d(-33, -163.6, VIA.bed);
      const o = (x, z, y = 0) => w.pickup('orange', x, z, y); o(-14, 20.6); o(-13.4, -60.6); o(-12.2, -61.4); o(-5.9, -88); o(3.6, -90.2); o(18.2, -120);
      w.pickup('tile', 4.55, -100.4, 0, { codex: 'tile_anden', n: 1 }); w.pickup('tile', -25.7, -56.1, 0, { codex: 'tile_golondrina', n: 2 });
      put('baul', 13.9, -44.6, -90); put('maletag', 13.8, -43.4, -80); put('carretilla', 13.4, -47.4, 10); H.baul = V(13.5, 0.5, -44.6); some('baul', [[-13.9, -76, 90], [3.9, -66.6, 20], [-3.9, -44, 70]]); some('maleta', [[-13.6, -77.2, 30], [4.2, -67.8, 100], [-13.2, -53.6, 0]]); some('banco', [[-5.05, -31, 90], [-5.05, -60, 90], [2.75, -38, -90], [2.75, -72, -90], [2.75, -52, 90], [14.35, -66, -90], [14.35, -87.5, -90]]); some('carretilla', [[-6.2, -71.8, 12], [12.8, -84.2, 165]]); put('cajon', 12.82, -84.3, 80, 0.36);
      w.folk(3, -13, -34, -11.2, -18.6, {}); 
    }

    // ================================================================ what moves: the steam, the letters of the board, the shutters, the levers
    function running() {
      const st = H.steam = new Steam(low ? null : null, low ? 90 : top ? 340 : 200); steamTexture().then(t => { st.mat.uniforms.map.value = t; }).catch(() => {}); live(st.o); st.lamps = w.lamps.filter(l => l.intensity > 0).map(l => { const c = new THREE.Color(l.color); return { pos: l.pos, r: c.r, g: c.g, b: c.b, k: l.intensity }; });
      const mail = () => H.mail.at < 140 ? 1 : 0, smoke = (f, o) => st.source({ pos: f, dir: [0.12, 1.5, 0.05], rate: 2.4, life: 5.5, r0: 0.35, r1: 2.6, a: 0.34, up: 0.16, drag: 0.35, shade: 0.5, spread: 0.12, ...o });
      const at = (x, z, v, s = 1) => V(x + v.x * s, VIA.rail + v.y, z + v.z); H.vents = ENGINES.map(([x, z], i) => { const F = 5.17, m = i === 2; smoke(m ? () => H.mail.at < 140 ? V(x, 4.3, z + F - 3.25 - H.mail.at) : null : V(x, 4.3, z + F - 3.25)); const C = V(x, 0.8, z - 3.4), jets = [];
        for (const s of [-1, 1]) { const p = V(x + s * 1.2, 0.36, z + 1.5); jets.push(st.source({ pos: m ? () => H.mail.at < 1 ? p : null : p, dir: [s * 2.6, 0.3, -2.4], rate: 11, life: 4.2, r0: 0.35, r1: 2.7, a: 0.62, up: 0.12, drag: 0.75, spread: 0.5, on: 0 })); } jets.push(st.source({ pos: V(x, 0.4, z - 0.6), dir: [0, 0.35, -2.3], rate: 9, life: 4.4, r0: 0.5, r1: 3.0, a: 0.6, up: 0.1, drag: 0.7, spread: 1.0, on: 0, wide: 0.9 }));
        return { C, R: 5.6, k: 0, on: false, jets, i }; });
      smoke(V(VIA.v4, 4.3, -156 + 1.9), { rate: 3, shade: 0.12, a: 0.5 }); smoke(V(VIA.v1, 4.3, -19 - 1.9), { rate: 1.2 }); smoke(V(VIA.v2, 4.3, -19 - 1.9), { rate: 1.2 });
      H.exhaust = st.source({ pos: () => H.mail.at > 0.4 && H.mail.at < 140 ? V(VIA.v3, 4.4, ENGINES[2][1] + 1.9 - H.mail.at) : null, dir: [0, 4.2, 0], rate: 9, life: 4.2, r0: 0.5, r1: 3.4, a: 0.62, up: 0.25, drag: 0.5, spread: 0.3, on: 0 });
      let hum = 0; w.steam = true;
      /** One engine after another: four seconds of steam, three of clear air. H.cycle: 0 stopped, 1 going. */
      H.cycle = 1; H.phase = 0; H.tick = dt => {
        if (H.cycle) H.phase = (H.phase + dt) % 21; const mailGone = H.mail.at > 1; for (const v of H.vents) { const t = H.phase - 7 * v.i, was = v.on; v.on = H.cycle > 0 && t >= 0 && t < 4 && !(v.i === 2 && mailGone); for (const j of v.jets) j.on = v.on ? 1 : 0; v.k = v.on ? Math.min(1, v.k + dt * 1.1) : Math.max(0, v.k - dt * 0.42); if (v.on && !was) H.onVent?.(v); }
        for (const s of H.shutters) if (s.open !== s.to) s.pose(s.open + Math.sign(s.to - s.open) * Math.min(Math.abs(s.to - s.open), dt * (s.to > s.open ? 2.2 : 5)));
        let mv = false; for (const l of H.lev) if (Math.abs(l.a - l.to) > 1e-3) { l.a += (l.to - l.a) * Math.min(1, dt * 9); mv = true; } if (mv) H.poseLevers(); H.tablon.tick(dt); st.tick(dt); hum += dt; if (H.bote) H.bote.position.y = -1.25 + Math.sin(hum * 0.8) * 0.02; mail();
      };
      /** Is there steam between two points (or round one)? 0 clear, 1 nothing can be seen. */
      H.veil = (a, b = a) => { let m = 0; for (const v of H.vents) { if (v.k < 0.3) continue; const dx = b.x - a.x, dz = b.z - a.z, L = dx * dx + dz * dz, t = L ? Math.min(1, Math.max(0, ((v.C.x - a.x) * dx + (v.C.z - a.z) * dz) / L)) : 0; if (Math.hypot(a.x + dx * t - v.C.x, a.z + dz * t - v.C.z) < v.R) m = Math.max(m, v.k); } return m; };
      const T = ['CÓRDOBA', 'MADRID', 'LONDRES', 'VENECIA', 'LISBOA', 'PARÍS', 'VIENA'].map(s => s.padEnd(9) + '-'.padEnd(10) + 'MAÑANA'.padEnd(11) + 'CANCELADO'); T.forEach((s, j) => H.tablon.row(j, s)); H.ultima = 'ARRIBA   VÍA ÚNICA MEDIANOCHE SERVICIO OFICIAL'; H.tablon.row(7, 'CÁDIZ'.padEnd(9) + '-'.padEnd(10) + 'MAÑANA'.padEnd(11) + 'CANCELADO');
    }
  },
};
