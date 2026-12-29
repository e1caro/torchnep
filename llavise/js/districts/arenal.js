// The Arenal of Sevilla de Abajo: the port of the Indies as the river remembers it, under the vault, on the real plan of the bank
// between the Torre del Oro and the Maestranza (assets/map/arenal.json). The plan is turned so that the river's edge lies on x, at z 0,
// with the water at -z: upstream (the Triana bridge) is +x, the sea is -x, the city is +z. Metres:
//   z 0 .. 25      the Paseo Alcalde Marqués del Contadero, which is the quay and its cargo yard; west of x -27 it opens to z 57
//   (-71, 37)      the Torre del Oro, where it stands and turned as it stands, 37 m from today's water: its chain crosses the quay to the pier
//   z 25 .. 46     the long block between the quay and the Paseo de Colón: here a nave of the Atarazanas (x -26 .. 18) and its storeroom
//   z 46 .. 57     the pavement of the Paseo de Cristóbal Colón behind it, with its wall; the way in (-34, 56) is by the foot of Calle Postigo del Carbón
//   (-59, 56)      in the wall of the Paseo, facing the tower: Maese Pérez's pipes
// Not on this stretch of the plan: the little square of the Postigo del Aceite (36, 40), which the story brings 300 m downstream, and what
// is in the river: the mole (x 18 .. 27, z -28 .. 0), its jetty, the capstan house on its head (x 15 .. 33, z -41 .. -28), and the far bank,
// nearer than Triana is: a wall with a walk on top (y 4.4) where the Office marches, and the Puerta Real at its east end (40, -47).
// w.handles: map, boats, river, chain, capstan, column, rain, lamps, racks, pipes, tick(dt), arm(). The chapter calls arm() once and tick(dt) for ever.
import * as THREE from 'three';
import { houseRow, wallRun, vault, stall, clutter, linde } from './lib.js';
import { loadMap, buildReal, framed, closeStreet } from './real.js';
import { rng } from '../core.js';
import { fine, half } from '../fino.js';
import { cajon } from '../cantos.js';
import { farolGeo, encapuchado } from '../forja.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), RAD = Math.PI / 180, COLD = 0xeaf0ff, WARM = 0xffb45e;
const YW = -1.25, BED = -3.2, WALK = 4.4, WEST = -101;
const PLAN = [-67, 31, -88.5];     // where the plan's origin lies in the level, and how far it is turned
const NZ = 5.6;                    // the nave was laid out 5.6 m nearer the water than the real block stands
const damp = (a, b, k, dt) => b + (a - b) * Math.exp(-k * dt);
let shared = null;
/** Materials of this place that live as long as the game does (they share the engine's glow textures). */
function mats(gfx) {
  if (shared) return shared;
  const spr = (c) => new THREE.SpriteMaterial({ map: gfx.glowTex, color: c, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
  const pool = (c) => new THREE.MeshBasicMaterial({ map: gfx.poolTex, color: c, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const glass = (c, k) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: k, roughness: 0.3 });
  return shared = { glowW: spr(0xffa850), glowC: spr(0xdfe9ff), poolW: pool(0x8a5a26), poolC: pool(0x6c7690), glassW: glass(0xffb45e, 3), glassC: glass(0xe8efff, 3.2), glassOff: new THREE.MeshStandardMaterial({ color: 0x20242a, roughness: 0.2 }),
    robe: new THREE.MeshStandardMaterial({ color: 0x8a1410, roughness: 0.85 }), shield: new THREE.MeshStandardMaterial({ color: 0x9aa0a8, roughness: 0.35, metalness: 0.8 }), pole: new THREE.MeshStandardMaterial({ color: 0x14100e, roughness: 0.8 }), litC: new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 3.5, 4.2), fog: false }),
    glows: new THREE.PointsMaterial({ map: gfx.glowTex, color: 0xcfdcff, size: 3.4, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }),
    foam: new THREE.MeshBasicMaterial({ color: 0x9fc4dc, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }) };
}
const mesh = (geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); return m; };

export default {
  id: 'arenal', name: 'El Arenal', music: 'abajo', room: 0.3,
  async build(w) {
    const map = await loadMap('arenal');
    const { K, U, P, M } = w, U2 = w.eng.U2, gfx = w.eng.gfx, S = mats(gfx), H = w.handles = { map, plan: PLAN, lamps: {}, boats: [], racks: [], pipes: [] };
    const put = (mat, size, pos, rot = 0, o = {}) => w.box(mat, size, pos, rot, { collide: false, ...o });
    w.mood('below', { fogDensity: 0.0125, fog: 0x0e1534, hemi: 0.7, keyI: 0.7 }); w.surface = 'step_sand';
    const F = framed(w, ...PLAN), E = framed(w, 6, 15.5), N = framed(w, 0, NZ), O = framed(w, -60.93, -0.82, 83.5);     // the plan; the way in; the nave; the wall of the pipes

    // ---------- the vault and the edges ----------
    vault(w, WEST, -50, 50, 66, { y: 24, seed: 61, grates: 8 });

    // ---------- the river ----------
    const water = w.water(WEST + 0.7, -46.2, 49.3, 0, YW, { reflect: true, ripple: 0.1, flow: 0.15 });
    w.box('piedraHumeda', [152, 0.4, 48], [-26, BED - 0.2, -23], 0, { nav: false });

    // ---------- the land ----------
    w.ground('tierra', WEST + 0.4, 4, 49.6, 62);
    w.ground('losa', WEST + 0.4, -0.9, -30, 4.02); w.box('piedraHumeda', [71, 2.8, 0.8], [-65.5, BED + 1.35, -0.5], 0, { nav: false }); w.box('piedra', [70.6, 0.16, 0.7], [-65.3, 0.06, -0.55], 0, { nav: false, collide: false }); for (let i = 0; i < 8; i++) { const x = -96 + i * 8.6; if (Math.abs(x + 47.6) < 3) continue; w.box('piedra', [0.5, 0.8, 0.5], [x, 0.4, 0.4]); put('hierro', [0.54, 0.06, 0.54], [x, 0.62, 0.4]); }
    w.ground('adoquin', 17.9, 0, 26.1, 4.02); w.ground('adoquin', 46, 0, 49.6, 4.02); w.box('piedraHumeda', [3.7, 2.8, 0.5], [47.8, BED + 1.35, 0.2], 0, { nav: false });
    // quays: 4 m of paving with a coping, steps to the water, a moored boat each. The water is one sheet for the whole river, so theirs is dropped
    const quay = (cx, len) => { const q = U2.quay({ len }); delete q.userData.pool; const h = w.add(q, cx, 0, 180), b = h.dyn('boat'); H.boats.push({ o: b, y: b.position.y, ph: cx, x: b.position.x }); return h; };
    H.quays = [quay(-15, 30), quay(10, 20), quay(36, 20)];
    // nobody walks off the edge, except down the steps
    const lip = (x0, x1, z = -0.05) => linde(w, [[x0, z], [x1, z]], { kind: 'hierro' });
    lip(WEST, -30, -0.8); lip(-30, 0); lip(0, 18); lip(27, 49.6);
    w.blocker([0.3, 3, 1.0], [-30, 1.5, -0.4], 0, { nav: false });

    // ---------- the real plan: the wall of the Paseo de Colón, and the houses on the back of the block ----------
    { const keep = [];
      for (const f of map.fronts) {
        const [x, z] = F.at(f[1], f[2]); if (x < WEST + 1 || x > 19.5) continue;
        if (f[0] === 'yard' && z > 50) { if (!(x > -66 && x < -52) && !(x > -46.5 && x < -21.5)) keep.push(f); }                     // the pipes and the way in have their own walls
        else if (f[0] === 'house' && z > 43.5 && x > -27 && x < 18) { const q = [...f]; q[5] = x < -24.5 ? 1 : x > -14 && x < 0.5 ? 0.55 : 6.4; keep.push(q); }     // the storeroom stands behind two of them
      }
      buildReal(F, { ...map, fronts: keep, cells: [], buildings: [], floor: [[[17.98, -41.11], [15.95, -88], [24.85, -88], [27.75, -36.45], [27.55, -28], [18.6, -34]]] }, { lit: 0.25, hero: [[24, -40, 24]], signs: false, ends: false, trees: false }); }
    closeStreet(w, 20.8, 49.6, 9.6, -90, 83, 0.2); wallRun(w, 21.2, 41.6, 21.2, 45.4, { h: 6, mat: 'ladrillo' }); wallRun(w, 18.4, 38, 18.4, 45, { h: 6.4, mat: 'ladrillo' }); wallRun(w, -26.3, 37.9, -26.3, 41, { h: 6.4, mat: 'ladrillo' });
    w.add(K.arquillo({ span: 2.3, h: 3.4, depth: 1.2, seed: 9, lit: true }), 19.85, 40.4, 0);
    for (const [x, z] of [[-13, 54.9], [10, 53]]) w.add(P.farol({ kind: 'post' }), x, z, 0); clutter(w, 3, 48.2, { n: 3, kinds: ['caja', 'cesta'], seed: 31 }); clutter(w, 16.6, 47.4, { n: 3, kinds: ['barril', 'cantaro'], seed: 33 });
    // the river wall goes on downstream past where the level stops
    for (let i = 0; i < 9; i++) w.box('piedraHumeda', [1.6, 9 - (i % 2) * 1.4, 1.6], [WEST + 1.2, 4, 5 + i * 5.6], 0, { nav: false }); U2.cordon && w.add(U2.cordon({ len: 6 }), WEST + 5, 14, 90); w.add(P.palmera({ h: 8 }), -94, 20, 10); w.add(P.palmera({ h: 6.6 }), -91, 40, 70);
    for (const [x, z, h] of [[-90, 57, 9], [-79, 58, 8], [-69, 59, 9.4], [-48.5, 61, 8.4]]) w.add(P.palmera({ h, seed: h * 10 | 0 }), x, z, x * 7);
    w.sign('Paseo Alcalde Marqués del Contadero', -26.9, 3, 45.6, -87, { w: 1.3, h: 0.46 }); w.sign('Calle Postigo del Carbón', -37.2, 3, 58.34, 180, { w: 1.1, h: 0.4 }); w.sign('Paseo de Cristóbal Colón', -21.4, 3, 47.75, 4, { w: 1.2, h: 0.4 }); w.sign('Paseo de Cristóbal Colón', 21, 3, 44.4, -90, { w: 1.2, h: 0.4 }); w.sign('Muelle de Nueva York', WEST + 2.06, 3, 27.4, 90, { w: 1.1, h: 0.4 });

    // ---------- the Torre del Oro, on its own ground ----------
    const TX = -71.2, TZ = 37.1, TR = -32.1; w.add(U2.torreOro(), TX, TZ, TR); w.point('torre', -60, 27, null, 120);
    { const g = new THREE.Group(), ring = mesh(new THREE.RingGeometry(5.6, 9.4, 12, 1, Math.PI / 12).rotateX(-Math.PI / 2), M.losa, 0, 0.014, 0); g.add(ring); w.add(g, TX, TZ, TR); }
    for (const [x, z, r] of [[-61.5, 31, 90], [-80.5, 31.5, -90], [-43.5, 4.6, 0], [-77, 6, 0]]) w.add(P.farol({ kind: 'post' }), x, z, r);
    // its chain goes over the quay to a pier at the edge, and from there over the water
    const QX = -47.6, QZ = -0.45; w.box('piedra', [1.5, 1.2, 1.1], [QX, 0.6, QZ]); w.box('piedraHumeda', [1.9, 2.6, 0.5], [QX, BED + 1.9, -1.05], 0, { nav: false }); put('hierro', [0.5, 0.5, 1.2], [QX, 0.86, QZ]);
    { const x0 = TX + 6.2 * Math.sin(-TR * RAD), z0 = TZ - 6.2 * Math.cos(TR * RAD), dx = QX - x0, dz = QZ + 0.5 - z0, L = Math.hypot(dx, dz), h = 1.0; w.add(U2.chain({ len: L, sag: h - 0.1, solid: true, floor: h }), x0, z0, Math.atan2(-dx, -dz) / RAD, h); }

    // ---------- the wall of the pipes: the organ of Santa Inés comes up for air ----------
    O.box('piedraHumeda', [1.4, 5.2, 15], [-56.6, 2.6, 8.4]); O.box('ladrillo', [1.5, 0.5, 15.2], [-56.6, 5.3, 8.4], 0, { collide: false });
    const PZ = [13.4, 10.9, 8.4, 5.9, 3.4];
    PZ.forEach((z, i) => {
      const g = new THREE.Group(), L = 1.3 + i * 0.42, r = 0.2 + i * 0.045;
      const tube = mesh(new THREE.CylinderGeometry(r, r, L, 18, 1, true), M.plata, 0, 1.35 + L / 2, 0.06), foot = mesh(new THREE.CylinderGeometry(r, r * 0.35, 0.5, 18), M.plata, 0, 1.1, 0.06), rim = mesh(new THREE.TorusGeometry(r, 0.03, 8, 20).rotateX(Math.PI / 2), M.bronce, 0, 1.35 + L, 0.06);
      const lipIn = mesh(new THREE.BoxGeometry(r * 1.3, 0.12, 0.05), M.negro, 0, 1.48, r + 0.05), lipUp = mesh(new THREE.BoxGeometry(r * 1.5, 0.22, 0.03), M.plata, 0, 1.68, r + 0.07);
      const bed = mesh(new THREE.BoxGeometry(0.95, 0.24, 0.7), M.piedra, 0, 0.72, 0), wind = mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.62, 10), M.bronce, 0, 0.32, 0.12), plate = mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.05, 20).rotateX(Math.PI / 2), M.bronce, 0, 0.72, 0.37);
      const tap = new THREE.Group(); tap.name = 'grifo' + i; tap.userData.dynamic = true; tap.position.set(0, 0.72, 0.42); tap.add(mesh(new THREE.BoxGeometry(0.44, 0.07, 0.05), M.bronce), mesh(new THREE.BoxGeometry(0.07, 0.44, 0.05), M.bronce), mesh(new THREE.TorusGeometry(0.21, 0.025, 8, 20), M.hierro));
      g.add(tube, foot, rim, lipIn, lipUp, bed, wind, plate, tap); const h = O.add(g, -55.7, z, 90); 
      const glow = new THREE.Sprite(S.glowW.clone()); glow.material.userData.shared = true; { const [gx, gz] = O.at(-55.2, z); glow.position.set(gx, 1.5, gz); } glow.scale.setScalar(0.01); w.root.add(glow);
      H.pipes.push({ at: O.at(-54.9, z), tap: h.dyn('grifo' + i), glow, k: 0, turn: 0 }); O.point('tubo' + i, -54.6, z, null, -90);
    });
    for (const z of PZ) O.blocker([0.8, 2.4, 1.0], [-55.65, 1.2, z]);
    O.add(P.farol({ kind: 'post' }), -52, 15.6, 0); O.point('maese', -52.6, 8.4, null, -90); O.point('camMaese', -50, 12.6, 2.0); O.point('mirMaese', -56, 7.2, 1.9);
    O.box('barro', [0.9, 0.16, 15], [-54.7, 0.0, 8.4], 0, { collide: false });

    // ---------- the way in, by the foot of Calle Postigo del Carbón ----------
    houseRow(E, -28, 43, -38, 43, 180, { depth: 3.2, seed: 71, lit: 0.2, lantern: false, floors: 2 }); houseRow(E, -42, 43, -52, 43, 180, { depth: 3.2, seed: 74, lit: 0.2, lantern: false, floors: 2 });
    E.add(K.arquillo({ span: 4.1, h: 3.6, depth: 1.4, seed: 5, lit: false }), -40, 43.8, 180); E.box('negro', [4.6, 4, 0.3], [-40, 2, 45.2]);
    stall(E, 'perdidos', -33.2, 35.4, -90, 4); E.point('paqui', -32.5, 35.4, null, -90); E.add(P.farol({ kind: 'post' }), -36, 40, 0);
    w.add(P.palmera({ h: 7 }), -44, 33, 40); w.add(P.palmera({ h: 6 }), -36.5, 14.6, 200);
    E.add(U.well?.({}) ?? P.cantaro({}), -47.5, 32, 0); E.add(P.mesa({}), -51.6, 37.4, 0); E.add(P.silla({ seed: 2 }), -52.6, 37.4, 90); E.add(P.silla({ seed: 3 }), -50.7, 37.8, -110);
    clutter(E, -46, 38.6, { n: 3, kinds: ['cesta', 'cantaro'], seed: 3 });
    w.sign('El Arenal', -30.8, 3, 58.38, 180, { w: 0.9, h: 0.36 });

    // ---------- the Atarazanas: eight bays of brick ----------
    const AZ0 = 19.6, AZ1 = 32, AX0 = -26, AX1 = 18, BAY = 5.5, nput = (mat, size, pos, rot = 0, o = {}) => N.box(mat, size, pos, rot, { collide: false, ...o });
    N.ground('barro', AX0, AZ0 - 0.6, AX1, AZ1, 0.012);
    N.add(U.arcade({ bays: 8, span: BAY, h: 5.6, kind: 'round', depth: 1.1, mat: 'ladrillo' }), -4, AZ0, 180); nput('ladrillo', [44.4, 1.7, 1.1], [-4, 7.2, AZ0]);
    for (let i = 0; i <= 8; i++) { const x = AX0 + i * BAY; if (i > 0 && i < 8) N.add(U.arch({ span: 9.2, h: 6.9, depth: 1.0, kind: 'pointed', mat: 'ladrillo' }), x, (AZ0 + AZ1) / 2 + 0.1, 90); else { N.add(U.arch({ span: 9.2, h: 6.9, depth: 1.3, kind: 'pointed', mat: 'ladrillo' }), x, (AZ0 + AZ1) / 2 + 0.1, 90); } nput('piedraHumeda', [1.3, 0.5, 1.3], [x, 0.25, AZ0]); N.add(basas(M), x, AZ0, 0, 0.5); N.blocker([1.1, 6, 1.1], [x, 3, AZ0]); N.blocker([1.0, 3.4, 0.9], [x, 1.7, 31.1]); }
    // the south wall, with the door of the storeroom in it
    N.box('ladrillo', [17.4, 8, 0.7], [-17.3, 4, 32.2]); N.box('ladrillo', [21.4, 8, 0.7], [7.3, 4, 32.2]); N.add(K.wall({ w: 5.3, h: 8, t: 0.7, mat: 'ladrillo', openings: [{ x: 0, w: 1.9, h: 2.8 }] }), -6, 32.2, 180);
    N.door('almacen', K.door({ w: 1.9, h: 2.8, t: 0.7, kind: 'studded', frame: 'piedra' }), -6, 32.2, 180, { script: true, open: true, swing: 1.5, inward: true });
    N.ground('barro', -11, 32, -1, 40, 0.01); wallRun(N, -11.2, 40.2, -0.8, 40.2, { h: 4.4, mat: 'ladrillo' }); wallRun(N, -11.2, 32.4, -11.2, 40.2, { h: 4.4, mat: 'ladrillo' }); wallRun(N, -0.8, 32.4, -0.8, 40.2, { h: 4.4, mat: 'ladrillo' }); N.box('madera', [11, 0.2, 8.4], [-6, 4.5, 36.3], 0, { nav: false });
    // ten thousand swords of the Indies fleet, none of them fit to cut butter
    { const r = rng(9), blade = (x, z, lean, yaw) => { nput('hierro', [0.05, 1.15, 0.012], [x, 0.62, z], yaw, { tilt: [lean, 0] }); nput('bronce', [0.2, 0.03, 0.04], [x, 1.05, z + lean * 0.42], yaw); }; for (let i = 0; i < 46; i++) blade(-10.7 + (i % 23) * 0.42, i < 23 ? 39.5 : 39.2, -0.22 - r() * 0.1, r() * 20 - 10); for (let i = 0; i < 26; i++) nput('hierro', [0.05, 0.03, 1.1], [-9.6 + r() * 1.6, 0.1 + i * 0.03, 35.4 + r() * 1.4], r() * 180); N.blocker([1.8, 1.2, 1.8], [-8.9, 0.6, 36]); N.blocker([10, 1.4, 0.8], [-6, 0.7, 39.5]); }
    N.add(P.candil(), -2, 36.4, 0, 0.75); N.add(P.mesa({}), -2, 36.6, 0); N.add(P.barril({}), -1.8, 38, 0);
    // roof: planks on the arches, tiles on the planks
    N.box('madera', [44.6, 0.18, 13.6], [-4, 7.75, 25.9], 0, { nav: false }); for (let i = 0; i < 4; i++) nput('teja', [44.8, 0.14, 1.9], [-4, 7.98 + i * 0.42, 20 + i * 1.75], 0, { tilt: [0.24, 0] }); for (let i = 0; i < 4; i++) nput('teja', [44.8, 0.14, 1.9], [-4, 7.98 + i * 0.42, 31.8 - i * 1.75], 0, { tilt: [-0.24, 0] });
    for (const x of [AX0 - 0.1, AX1 + 0.1]) nput('ladrillo', [0.6, 1.4, 11], [x, 8.2, 25.9]);
    w.sign('Atarazanas', -26.8, 4.4, 20.2 + NZ, -90, { w: 1.1, h: 0.4 });
    // ribs of a galley nobody finished, on their slip, and the stalls of the Jueves that have set up between them
    for (let i = 0; i < 7; i++) for (const s of [-1, 1]) N.box('madera', [0.16, 2.3, 0.18], [3.2 + i * 1.15, 1.15, 26 + s * (1.2 - Math.abs(i - 3) * 0.12)], 0, { tilt: [s * 0.34, 0] }); N.box('madera', [8.6, 0.4, 0.34], [6.6, 0.3, 26]);
    stall(N, 'telas', -21.4, 29.6, 180, 3); stall(N, 'ceramica', -13, 21.9, 0, 5); stall(N, 'llaves', -14.4, 29.7, 180, 8); stall(N, 'antiguedades', 11.4, 30, 180, 6); stall(N, 'fruta', -2, 21.9, 0, 9);
    for (const [x, z, y] of [[-9.6, 30.2, 0], [15.6, 21.4, 30], [0.2, 29.9, -10]]) if (fine()) { N.add(cajon(M, 1.5, 1.1, 1.0, 0), x, z, y); N.add(cajon(M, 1.1, 0.78, 0.8, 1), x + 0.1, z, y + 12, 1.13); } else { N.box('maderaClara', [1.5, 1.1, 1.0], [x, 0.55, z], y); N.box('madera', [1.1, 0.8, 0.8], [x + 0.1, 1.5, z], y + 12); }
    clutter(N, -18.5, 21.6, { n: 3, kinds: ['cesta', 'caja'], seed: 12 }); clutter(N, 14.6, 28.6, { n: 3, kinds: ['barril', 'cantaro'], seed: 14 });

    // ---------- lamps that can be put out ----------
    const lamp = (id, x, y, z, { cold = false, k = 1.15, range = 9, ground = 0, body = 'hang', drop = 0.9 } = {}) => {
      const g = new THREE.Group(), glass = mesh(new THREE.CylinderGeometry(0.12, 0.09, 0.26, 8), cold ? S.glassC : S.glassW); g.position.set(x, y, z);
      g.add(glass, mesh(new THREE.ConeGeometry(0.17, 0.14, 8), M.hierro, 0, 0.2, 0), mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.03, 8), M.hierro, 0, -0.15, 0));
      if (body === 'hang') g.add(mesh(new THREE.CylinderGeometry(0.012, 0.012, drop, 5), M.hierro, 0, 0.26 + drop / 2, 0)); else { put('hierro', [0.09, y - ground, 0.09], [x, ground + (y - ground) / 2 - 0.1, z]); put('hierro', [0.36, 0.12, 0.36], [x, ground + 0.06, z]); w.blocker([0.3, 2, 0.3], [x, ground + 1, z]); }
      const glow = new THREE.Sprite(cold ? S.glowC : S.glowW); glow.scale.setScalar(1.5 * k); g.add(glow);
      const pool = mesh(new THREE.PlaneGeometry(range * 0.95, range * 0.95).rotateX(-Math.PI / 2), cold ? S.poolC : S.poolW, x, ground + 0.035, z); pool.renderOrder = 2; w.root.add(g, pool);
      const at = V(x, y, z), L = { id, at, on: true, lamp: { pos: at.clone(), color: cold ? COLD : WARM, intensity: k, range, ground }, set(on) { L.on = on; glass.material = on ? (cold ? S.glassC : S.glassW) : S.glassOff; glow.visible = pool.visible = on; L.lamp.intensity = on ? k : 0; L.lamp.pos.copy(at); if (!on) L.lamp.pos.y = -999; for (const p of gfx.pool ?? []) { p.userData.lamp = -1; p.userData.next = -1; p.userData.k = 0; } } };
      return H.lamps[id] = L;
    };
    [[-22.2, 27.6], [-17.2, 23.2], [-11.4, 27.8], [-5.8, 23.2], [-0.6, 27.4], [6.4, 22.6], [13.2, 27.6]].forEach(([x, z], i) => { lamp('n' + i, x, 2.5, z + NZ, { k: 1.25, range: 8.5, drop: 4.6 }); w.point('nave' + i, x, z + NZ); });
    lamp('y0', -25.2, 3.2, 15.4, { body: 'post' }); lamp('y1', -8.6, 3.2, 5.2, { body: 'post' }); lamp('y2', 5.6, 3.2, 14.8, { body: 'post' }); lamp('y3', 17.2, 3.2, 6.2, { body: 'post' });
    lamp('m0', 19.2, 3.1, -7.6, { body: 'post', cold: true, k: 1.3, range: 8.5 }); lamp('m1', 25.8, 3.1, -21.4, { body: 'post', cold: true, k: 1.3, range: 8.5 });

    // ---------- the cargo yard: a maze a person can hide in ----------
    let sd = 40; const crate = (x, z, s = 1.3, rot = 0, y = 0) => { if (fine()) { w.add(cajon(M, s, s * 0.86, s, sd++), x, z, rot, y); return; } const a = rot * RAD, c = Math.cos(a), n = Math.sin(a); w.box(sd++ % 2 ? 'maderaClara' : 'madera', [s, s * 0.86, s], [x, y + s * 0.43, z], rot); for (const [ox, oz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) put('madera', [0.12, s * 0.88, 0.12], [x + (c * ox + n * oz) * (s / 2 - 0.04), y + s * 0.44, z + (-n * ox + c * oz) * (s / 2 - 0.04)], rot); for (const h of [0.08, 0.78]) put('madera', [s + 0.05, 0.1, s + 0.05], [x, y + s * h, z], rot); };
    const pile = (x, z, rot = 0) => { crate(x - 0.72, z, 1.35, rot); crate(x + 0.72, z + 0.1, 1.3, rot + 6); crate(x + 0.05, z, 1.15, rot - 12, 1.16); };
    for (const [x, z, r] of [[-25.6, 9.2, 4], [-19.4, 13.2, 90], [-14.6, 8.4, -8], [-8.2, 13.6, 10], [-3.6, 8.2, 84], [2.4, 10.8, -4], [8.6, 7.6, 94], [11.8, 13.6, 0], [-23.4, 20.2, 8], [-13.2, 20.6, -6], [1.2, 20.8, 90], [11.6, 20.4, 4]]) pile(x, z, r);
    for (const [x, z] of [[-22.2, 7], [-11.6, 11], [-0.4, 13.6], [5.4, 6.4], [14.6, 9.4]]) { const r = sd++; w.add(P.barril({ seed: r }), x, z, 0); w.add(P.barril({ seed: r + 1 }), x + 0.68, z + 0.12, 40); w.add(P.barril({ seed: r + 2 }), x + 0.3, z + 0.62, 80); }
    const coil = (x, z, y = 0) => { const g = new THREE.Group(); for (let i = 0; i < 6; i++) g.add(mesh(new THREE.TorusGeometry(0.46 - (i % 2) * 0.05, 0.05, 6, 22).rotateX(Math.PI / 2), M.cuerda, 0, 0.05 + i * 0.085, 0)); w.add(g, x, z, 0, y); };
    for (const [x, z] of [[-17, 5.6], [-5.6, 16.4], [9.4, 16.6], [16, 16.2], [19.4, 2.6], [30.4, 5.4]]) coil(x, z);
    // anchors, out of the river and never wanted again
    const anchor = (x, z, rot, lean = 1.25) => { const g = new THREE.Group(), a = new THREE.Group(); a.add(mesh(new THREE.BoxGeometry(0.16, 2.6, 0.16), M.hierro, 0, 1.3, 0), mesh(new THREE.BoxGeometry(0.22, 0.24, 2.1), M.madera, 0, 2.35, 0), mesh(new THREE.TorusGeometry(0.95, 0.09, 8, 18, Math.PI * 0.86).rotateZ(Math.PI * 1.07), M.hierro, 0, 0.95, 0), mesh(new THREE.TorusGeometry(0.2, 0.035, 6, 14), M.hierro, 0, 2.78, 0)); for (const s of [-1, 1]) { const f = mesh(new THREE.ConeGeometry(0.2, 0.5, 4), M.hierro, s * 0.93, 0.82, 0); f.rotation.z = s * 0.35; a.add(f); } a.rotation.x = -lean; a.position.y = 0.3; g.add(a); g.name = 'ancla';
      // solid along the shank, the stock and the arms, as they lie
      const at = (u, v) => [u, 0.3 + v * Math.cos(lean), -v * Math.sin(lean)], C = g.userData.colliders = [{ size: [0.2, 2.6, 0.2], pos: at(0, 1.3), rot: [-lean, 0, 0] }, { size: [0.24, 0.26, 2.1], pos: at(0, 2.35), rot: [-lean, 0, 0] }];
      for (let i = 0; i < 5; i++) { const t = Math.PI * (1.07 + 0.86 * (i + 0.5) / 5); C.push({ size: [0.54, 0.2, 0.2], pos: at(Math.cos(t) * 0.95, 0.95 + Math.sin(t) * 0.95), rot: [-lean, 0, t + Math.PI / 2] }); } w.add(g, x, z, rot); };
    anchor(-29.4, 12.6, 30); anchor(14.4, 4.9, 80); anchor(38.4, 8, -40); anchor(-55, 8.6, 60); anchor(-86, 24, -20); pile(-82, 9.5, 10); crate(-79.2, 10.4, 1.2, 30); pile(-56, 17.5, 80); coil(-57.8, 5.4); coil(-66, 21);
    // the crane, and a net of cargo hanging from it since 1717
    w.box('madera', [0.5, 6.4, 0.5], [28.6, 3.2, 3.2]); put('madera', [0.3, 0.3, 6.6], [28.6, 6.2, 0.4], 0, { tilt: [0.12, 0] }); put('madera', [0.2, 0.2, 3.4], [28.6, 4.9, 1.9], 0, { tilt: [0.86, 0] }); put('cuerda', [0.05, 3.6, 0.05], [28.6, 4.7, -2.4]); put('maderaClara', [1.1, 0.9, 1.1], [28.6, 2.5, -2.4], 20); put('cuerda', [1.16, 0.05, 1.16], [28.6, 2.9, -2.4], 20);
    clutter(w, -21, 4.9, { n: 3, kinds: ['cesta', 'barril'], seed: 21 }); clutter(w, 1, 6.4, { n: 4, kinds: ['caja', 'cesta', 'orange'], seed: 23 }); clutter(w, 12.6, 10.4, { n: 3, kinds: ['barril', 'caja'], seed: 27 });

    // ---------- a ship of the Indies run, in the still water behind the mole ----------
    { const L = 17, g = new THREE.BoxGeometry(5.4, 3.6, L, 6, 5, 16), p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) { const t = p.getZ(i) / (L / 2), y = p.getY(i) / 1.8, k = (1 - Math.pow(Math.abs(t), 2.6) * (t < 0 ? 0.92 : 0.45)) * (0.72 + 0.28 * Math.min(1, y + 1)); p.setX(i, p.getX(i) * k); p.setY(i, p.getY(i) + t * t * 1.1 * Math.max(0, y)); uv.setXY(i, p.getZ(i), p.getY(i) * 1.4); } g.computeVertexNormals();
      const s = new THREE.Group(); s.add(mesh(g, M.madera, 0, 0.6, 0), mesh(new THREE.BoxGeometry(4.2, 2.2, 3.8), M.madera, 0, 3.4, 6), mesh(new THREE.BoxGeometry(4.4, 0.2, 4.1), M.maderaClara, 0, 4.5, 6), mesh(new THREE.CylinderGeometry(0.2, 0.28, 15, 10), M.madera, 0, 8.6, -0.6), mesh(new THREE.CylinderGeometry(0.14, 0.2, 10, 8), M.madera, 0, 6.6, -5.6), mesh(new THREE.CylinderGeometry(0.1, 0.1, 9.5, 8).rotateZ(Math.PI / 2), M.madera, 0, 11.6, -0.4), mesh(new THREE.CylinderGeometry(0.34, 0.34, 9, 8).rotateZ(Math.PI / 2), M.tela, 0, 11.2, -0.4), mesh(new THREE.CylinderGeometry(0.08, 0.08, 6.4, 8).rotateZ(Math.PI / 2), M.madera, 0, 8.6, -5.4), mesh(new THREE.CylinderGeometry(0.24, 0.24, 6, 8).rotateZ(Math.PI / 2), M.tela, 0, 8.3, -5.4), mesh(new THREE.CylinderGeometry(0.1, 0.16, 6, 8).rotateX(-1.1), M.madera, 0, 3.4, -10.4));
      for (const q of [-1, 1]) for (let i = 0; i < 4; i++) { const r = mesh(new THREE.CylinderGeometry(0.02, 0.02, 11, 4), M.cuerda, q * 1.3, 6.6, -1.6 + i * 0.7); r.rotation.z = q * 0.24; s.add(r); }
      w.add(s, 41, -13, 6, -0.6); w.lamp([41, 5.6, -6], { intensity: 0.8, range: 8 }); }

    // ---------- the little square of the Postigo del Aceite ----------
    w.ground('adoquin', 22, 8, 46, 40.6, 0.014); w.ground('adoquin', 18.6, 32, 22, 46, 0.012); 
    w.add(U.cityWall({ len: 11, h: 8, towers: 0 }), 26.5, 41, 180); w.add(U.cityWall({ len: 10, h: 8, towers: 1 }), 45, 41, 180);
    w.door('postigo', U.gate({ kind: 'postigo', opening: 1.9 }), 36, 41, 180, { script: true, open: true, swing: 1.5, inward: true }); w.box('negro', [3.4, 4.6, 0.3], [36, 2.3, 43.4]); w.ground('adoquin', 33, 40, 39, 43.4, 0.012);
    houseRow(w, 46, 5, 46, 39.6, -90, { depth: 3.6, seed: 81, lit: 0.3, lantern: false }); 
    w.add(P.farol({ kind: 'post2' }), 31, 27, 0); w.add(P.farol({ kind: 'post' }), 43, 36.6, 0); w.add(P.naranjo({ seed: 61, h: 4.8 }), 41.6, 28.6, 0); w.add(P.naranjo({ seed: 62, h: 4.4 }), 27.4, 34.4, 0); w.add(P.naranjo({ seed: 63, h: 4.6 }), 41.6, 17, 0);
    w.sign('Postigo del Aceite', 32.6, 3.4, 39.75, 180, { w: 1.1, h: 0.4 }); w.add(P.barril({}), 33.4, 38.8, 0); w.add(P.cantaro({ kind: 'tinaja', seed: 4 }), 39, 38.7, 0); w.add(P.cantaro({ kind: 'tinaja', seed: 6 }), 39.9, 38.2, 0);
    for (const [x, z, r] of [[31.6, 32.4, 150], [33.4, 33, 170], [35.4, 33.2, 180], [37.6, 32.8, 200]]) w.add(P.silla({ seed: x | 0 }), x, z, r);
    // the grating of the drain, a small gate nobody counts
    w.add(P.rejilla({}), 29.4, 18.6, 0, 0.02); w.box('piedraHumeda', [2.4, 0.7, 0.4], [29.4, 0.35, 17.4]); w.shaft([29.4, 23, 18.6], { r: 1 });
    w.point('postigo', 36, 37.4, null, 180); w.point('reja', 29.4, 19.9, null, 180); w.point('escalera', 34.4, 3.4, null, 180); w.point('silletas', 34.4, 34.6, null, 180); w.point('plazuela', 34, 28.6, null, 180); w.point('arbolP', 24.6, 30.4);

    // ---------- the mole ----------
    w.ground('losa', 18, -28, 27, 0.02); w.box('piedraHumeda', [9, 2.72, 28], [22.5, BED + 1.36, -14], 0, { nav: false }); w.ground('losa', 15, -41, 33, -28); w.box('piedraHumeda', [18, 2.72, 13], [24, BED + 1.36, -34.5], 0, { nav: false });
    const rail = (x0, z0, x1, z1, mat = 'piedraHumeda') => { const L = Math.hypot(x1 - x0, z1 - z0), r = Math.atan2(-(z1 - z0), x1 - x0) / RAD; w.box(mat, [L, 0.5, 0.34], [(x0 + x1) / 2, 0.25, (z0 + z1) / 2], r, { nav: false }); w.blocker([L, 1.5, 0.34], [(x0 + x1) / 2, 0.75, (z0 + z1) / 2], r, { nav: false }); };
    rail(18.17, 0, 18.17, -28); rail(26.83, 0, 26.83, -12.4); rail(26.83, -15.6, 26.83, -28); rail(15.17, -28.1, 18.2, -28.1); rail(26.8, -28.1, 33, -28.1); rail(32.83, -28, 32.83, -41); rail(15.17, -28, 15.17, -32.6); rail(15.17, -35.4, 15.17, -41); rail(15, -40.83, 33, -40.83); linde(w, [[15.2, -35.4], [15.2, -32.6]], { kind: 'hierro' });
    for (const [x, z] of [[18.9, -1.2], [26.1, -1.2], [18.9, -27], [26.1, -27]]) { w.box('piedra', [0.5, 0.9, 0.5], [x, 0.45, z]); put('hierro', [0.54, 0.06, 0.54], [x, 0.7, z]); }
    pile(24.9, -5.2, 90); pile(19.6, -11.9, 0); crate(25.6, -10.6, 1.2, 8); pile(23.3, -17.2, 4); crate(19.3, -20.4, 1.35, -6); crate(19.4, -20.3, 1, 20, 1.16); coil(25.7, -25.2); coil(24.9, -8.3);
    // the jetty on its east side, with the fog bell at the end of it and a gate to shut
    w.box('madera', [12, 0.24, 3.0], [33, -0.12, -14]); for (let i = 0; i < 5; i++) for (const s of [-1, 1]) w.box('madera', [0.26, 3.9, 0.26], [28.4 + i * 2.5, -1.25, -14 + s * 1.42], 0, { nav: false }); for (const s of [-1, 1]) { w.blocker([12, 1.5, 0.2], [33, 0.75, -14 + s * 1.45], 0, { nav: false }); put('cuerda', [12, 0.05, 0.05], [33, 0.62, -14 + s * 1.42]); } w.blocker([0.2, 1.5, 3], [38.9, 0.75, -14], 0, { nav: false });
    { const c = P.compuerta({ w: 2.6, h: 2.8 }); c.userData.colliders = c.userData.colliders.filter(q => q.name !== 'panel'); w.door('pantalan', c, 27.6, -14, 90, { script: true, open: true, lift: 2.6, speed: 5, sfx: 'stone_move' }); }
    w.add(P.campana({ r: 0.46 }), 37.6, -14, 90); w.box('madera', [1.6, 0.46, 0.4], [35.2, 0.23, -15.1]); w.point('campana', 36.4, -14, null, 90); w.point('banco', 35.2, -14.5, null, 0); w.zone('pantalan', 28.6, -15.6, 39, -12.4);
    put('hierro', [0.08, 2.2, 0.08], [26.4, 1.1, -19.4]); put('cuerda', [0.03, 1.5, 0.03], [26.36, 1.3, -19.34]); w.point('cordel', 25.8, -19.2, null, 90); w.point('rueda', 26.0, -16.6, null, 40);

    // ---------- the capstan house ----------
    const HX = 22.4, HZ = -34.2; w.box('piedra', [10.2, 0.08, 8.4], [HX, 0.02, HZ], 0, { collide: false });
    w.box('piedra', [10.6, 4.4, 0.7], [HX, 2.2, HZ - 4.1]); w.box('piedra', [0.7, 4.4, 8.2], [HX + 5, 2.2, HZ]); w.box('piedra', [6.4, 4.4, 0.7], [HX - 2.1, 2.2, HZ + 4.1]); w.box('piedra', [1.3, 4.4, 0.7], [HX + 4.7, 2.2, HZ + 4.1]); w.box('piedra', [3.0, 1.4, 0.7], [HX + 2.6, 3.7, HZ + 4.1]);
    w.add(U.arch({ span: 5.6, h: 3.7, depth: 0.8, kind: 'round', mat: 'ladrillo' }), HX - 5, HZ, 90); w.add(K.roof({ w: 11.4, d: 9.4, kind: 'teja' }), HX, HZ, 0, 4.4); w.box('madera', [10.4, 0.16, 8], [HX, 4.3, HZ], 0, { nav: false });
    H.capstan = w.add(U2.capstan(), HX - 0.9, HZ, 90, 0.04); w.add(P.candil(), HX + 4.4, HZ - 1.6, -90, 1.5); put('piedra', [0.4, 0.1, 0.5], [HX + 4.5, 1.44, HZ - 1.6]);
    const lk = H.capstan.anchor('lock'), ca = H.capstan.anchor('chain'); w.point('cerrojo', lk.x, lk.z, lk.y); w.point('torno', lk.x + 1.0, lk.z, null, -90); w.point('casa', HX + 3.1, HZ + 1.2, null, -90); w.point('puertaCasa', HX + 2.6, HZ + 5.9, null, 0); w.point('casaM', 23.7, -31.7, null, 180);
    crate(HX + 3.9, HZ - 3.1, 0.9, 12); w.add(P.barril({}), HX - 3.6, HZ - 3.1, 0); coil(HX - 3.4, HZ + 2.9);
    // the chain: from the ring on the tower to the drum
    const ta = V(QX, 0.86, QZ - 0.6), d = ca.clone().sub(ta), len = Math.hypot(d.x, d.z); const yaw = Math.atan2(-d.x, -d.z), part = U2.chain({ len, sag: 2.3 }), ch = w.add(part, ta.x, ta.z, yaw / RAD, ta.y); H.chain = chainRig(ch.dyn('links'));
    { const m = new THREE.Matrix4().makeRotationY(yaw).setPosition(ta), K = []; for (const c of part.userData.solids) { const p = V(...c.pos).applyMatrix4(m); if (p.x > 15.4 && p.y > 0) K.push(w.phys.addKinematic(c.size, p, new THREE.Quaternion().setFromEuler(new THREE.Euler(c.rot[0], yaw, 0, 'YXZ')))); }      // in the house one does not walk through it, until it breaks
      const off = f => (...x) => { for (const k of K.splice(0)) w.phys.removeKinematic(k); return f(...x); }; H.chain.gone = off(H.chain.gone.bind(H.chain)); H.chain.break = off(H.chain.break.bind(H.chain)); }
    w.point('cadenaMid', (ta.x + ca.x) / 2, (ta.z + ca.z) / 2, -1.1);

    // ---------- racks of barrels at the head of the mole ----------
    for (const [i, x] of [[0, 20.5], [1, 24.5]]) {
      const g = new THREE.Group(), list = []; for (let k = 0; k < 7; k++) { const b = P.barril({ seed: 60 + i * 9 + k }), q = V(x - 1.35 + (k < 4 ? k * 0.92 : (k - 4) * 0.92 + 0.46) - 0.44 + 0.44, k < 4 ? 0.72 : 1.28, -27.2 + (k < 4 ? 0 : 0.1)), hold = new THREE.Group(); b.position.set(0.44, 0, 0); b.rotation.z = Math.PI / 2; hold.add(b); hold.position.copy(q); g.add(hold); list.push(q); }
      g.traverse(o => { if (o.isMesh) o.castShadow = true; }); w.root.add(g); w.box('madera', [3.9, 0.36, 0.2], [x, 0.18, -26.7], 0, { nav: false, collide: false }); w.box('madera', [3.9, 0.3, 1.0], [x, 0.2, -27.4], 0, { nav: false }); const K = [[3.76, 1.03, 0.62, 0.52], [2.84, 1.59, 0.6, 0.79]].map(([l, h, t, y]) => w.phys.addKinematic([l, h, t], V(x - (l > 3 ? 0 : 0.03), y, -27.18), null));
       
      const px = i ? 26.5 : 18.6; put('hierro', [0.1, 1.2, 0.1], [px, 0.6, -28.6]); put('cuerda', [0.16, 0.3, 0.16], [px, 0.95, -28.6]); w.point('cabo' + i, i ? 25.9 : 19.3, -29.3, null, 0);
      H.racks.push({ x, g, gone: false, live: [], hide() { this.gone = true; g.visible = false; for (const k of K.splice(0)) w.phys.removeKinematic(k); },
        release(eng) { if (this.gone) return; this.hide(); for (const q of list) { const o = new THREE.Group(), b = P.barril({}); b.position.y = -0.44; o.add(b); o.position.set(q.x, q.y, q.z + 0.6); o.quaternion.setFromEuler(new THREE.Euler(0, 0, Math.PI / 2)); o.traverse(n => { if (n.isMesh) n.castShadow = true; }); w.root.add(o); const h = eng.phys.addDynamic(o, { shape: 'cyl', size: [0.31, 0.88], mass: 14, pos: o.position, quat: o.quaternion, sleeping: false, friction: 0.5, restitution: 0.25, ccd: true }); eng.phys.setVelocity(h, V((Math.random() - 0.5) * 0.7, 0.4, 8.5 + Math.random() * 2), V(24, 0, 0)); this.live.push(h); } } });
    }

    // ---------- the far bank ----------
    const far = (x0, x1, y0 = BED, y1 = WALK) => w.box('piedraHumeda', [x1 - x0, y1 - y0, 0.9], [(x0 + x1) / 2, (y0 + y1) / 2, -46.2], 0, { nav: false }); far(WEST - 1, -9.6); far(0.4, 50); far(-9.6, 0.4, 3.9);
    w.box('losa', [152, 0.4, 4.2], [-26, WALK - 0.2, -48], 0, { nav: false }); w.box('piedra', [135, 0.55, 0.36], [-33.5, WALK + 0.27, -46.1], 0, { nav: false });
    for (let i = -7; i < 15; i++) put('piedraHumeda', [1.3, 6.6, 0.7], [-55 + i * 6.1 + (i > 7 ? 1.2 : 0), 0.6, -45.7]);
    w.add(U.arcade({ bays: 7, span: 6.4, h: 5.6, kind: 'round', depth: 0.5, mat: 'ladrillo' }), -34.6, -49.1, 0, WALK); w.add(U.arcade({ bays: 7, span: 6.4, h: 5.6, kind: 'round', depth: 0.5, mat: 'ladrillo' }), -79.4, -49.1, 0, WALK); w.add(U.arcade({ bays: 6, span: 6.4, h: 5.6, kind: 'round', depth: 0.5, mat: 'ladrillo' }), 7.4, -49.1, 0, WALK);
    // the mouth the river comes out of (the arm they buried under the Alameda), and the mouth it leaves by, to the sea
    w.add(U.arch({ span: 9.4, h: 5.6, depth: 1.0, kind: 'round', mat: 'piedra' }), -4.6, -45.6, 0, -1.9); w.box('negro', [10.4, 7, 0.3], [-4.6, 0.6, -47.0], 0, { nav: false }); w.box('negro', [0.3, 11, 15], [WEST + 0.9, 2, -20], 0, { nav: false }); w.add(U.arch({ span: 13, h: 8.6, depth: 1.2, kind: 'round', mat: 'piedra' }), WEST + 1.6, -20, 90, -2.2);
    w.point('boca', -4.6, -44, YW); w.point('mar', WEST + 3, -20, YW);
    // the Puerta Real, on its platform
    w.box('piedraHumeda', [15.4, WALK - BED, 8], [41.8, (WALK + BED) / 2, -42.4], 0, { nav: false }); w.box('losa', [15.4, 0.1, 8], [41.8, WALK + 0.03, -42.4], 0, { nav: false, collide: false }); for (let i = 0; i < 6; i++) put('piedra', [6 - i * 0.2, 0.3, 0.5], [41.8, WALK - 0.2 - i * 0.32, -38.2 + i * 0.42]);
    w.add(U.gate({ kind: 'real' }), 42.4, -47.2, 0, WALK); w.point('real', 42, -44, WALK + 4); w.point('realPie', 42, -42, WALK + 1.2);
    for (const x of [35.2, 48.4]) w.add(U2.banner({}), x, -40, 0, WALK);

    // ---------- moving things ----------
    H.river = river(w, S, water, gfx); H.column = column(w, S, U2, H); H.rain = rain(w);
    H.arm = () => { for (const k in H.lamps) if (!w.lamps.includes(H.lamps[k].lamp)) w.lamps.push(H.lamps[k].lamp); };
    H.dark = (re, on = false) => { for (const k in H.lamps) if (re.test(k)) H.lamps[k].set(on); };
    H.note = (i) => { const p = H.pipes[i]; p.k = 1; };
    let t = 0; H.tick = (dt, cam) => {
      t += dt; H.river.tick(dt, t); H.column.tick(dt, t); H.chain.tick(dt); H.rain.tick(dt, cam);
      const run = H.river.run; H.boats.forEach((b) => { if (b.free) { b.v = damp(b.v ?? 0, 4.2, 0.7, dt); b.o.position.x += b.v * dt; b.o.position.z = damp(b.o.position.z, 9, 0.35, dt); b.o.rotation.y = damp(b.o.rotation.y, 0.25, 0.4, dt); } b.o.position.y = b.y + (H.river.y - YW) + Math.sin(t * (0.8 + run) + b.ph) * (0.02 + 0.05 * run); b.o.rotation.x = Math.sin(t * (0.7 + run * 0.9) + b.ph) * (0.015 + 0.05 * run); b.o.rotation.z = Math.sin(t * (0.5 + run * 0.7) + b.ph * 2) * (0.008 + 0.02 * run); });
      for (const p of H.pipes) { p.k = damp(p.k, 0, 2.2, dt); p.glow.scale.setScalar(0.01 + p.k * 2.6); p.tap.rotation.z = damp(p.tap.rotation.z, p.turn, 8, dt); }
      const c = H.capstan.dyn('drum'); if (H.spin) { c.rotation.y += H.spin * dt; H.spin = damp(H.spin, 0, 0.45, dt); if (Math.abs(H.spin) < 0.05) H.spin = 0; }
    };

    // ---------- things to find ----------
    for (const [x, z] of [[-45, 22], [-30.6, 22], [-20.6, 24.6 + NZ], [-84, 12], [-9, 9.4], [2, 16.6], [23, 11], [31, 23], [20.2, -3], [25.6, -13.2], [19.4, -17.6], [30.4, -31]]) w.pickup('orange', x, z);
    for (const [x, z] of [[14.6, 51.4], [-50.6, 1.4], [-23.6, 30.6 + NZ], [16.4, 30.4 + NZ], [-14, 17.6], [44.4, 8], [30.6, -38.6], [23.6, 38], [-29.4, 6]]) w.pickup('duende', x, z);
    w.pickup('tile', -80.4, 40.6, null, { codex: 'tile_arenal', n: 3 }); w.pickup('tile', 31.4, -30, null, { codex: 'tile_bonifaz', n: 5 });
    // a locked cache: the customs strongroom, east of the square
    wallRun(w, 38.6, 9.8, 38.6, 13.8, { h: 3.4, t: 0.4 }); wallRun(w, 38.6, 13.8, 44.9, 13.8, { h: 3.4, t: 0.4 }); wallRun(w, 38.6, 9.8, 40.4, 9.8, { h: 3.4, t: 0.4 }); wallRun(w, 42, 9.8, 46, 9.8, { h: 3.4, t: 0.4 }); w.box('teja', [8, 0.2, 5], [42.1, 3.5, 11.8], 0, { nav: false }); w.box('cal', [1.7, 0.8, 0.4], [41.2, 3.0, 9.8]);
    w.door('aduana', K.door({ w: 1.6, h: 2.6, kind: 'studded', t: 0.4 }), 41.2, 9.8, 180, { locked: true, pins: 4, kind: 'plata', title: 'El cuartito de la Aduana', duende: 6, swing: -1.6 }); w.pickup('duende', 43, 12.2); w.pickup('orange', 40.2, 12.6); w.pickup('orange', 40.6, 12.8); w.add(P.candil(), 43.8, 13.3, 180, 1.4); w.sign('Aduana', 43.4, 2.4, 9.55, 180, { w: 0.6, h: 0.26 });

    // ---------- the Office's paperwork on this bank ----------
    const extra = (part, x, z, r = 0, y = 0) => { if (part) w.add(part, x, z, r, y); };
    extra(U2.wanted?.({ stage: 4 }), -26.75, 31.4 + NZ, -90, 1.5); extra(U2.wanted?.({ stage: 4 }), 31.2, 39.8, 180, 1.5); extra(U2.wanted?.({ stage: 4 }), 20.6, -29.7, 0, 1.4); extra(U2.buzon?.(), 23.4, 39.5, 180); extra(U2.cordon?.({ len: 4 }), 36, 39.2, 180);

    // ---------- named places ----------
    E.point('start', -40, 40.4, null, 180); w.point('vista', -34, 20.5, null, 180); w.point('nave', -28.6, 31.4, null, 90); w.point('naveFin', 20.6, 31.4, null, 90); w.point('lagarto', -23.4, 30.2, null, -90); w.point('escondite', -24.2, 27.0, null, 90);
    w.point('muelle', 22.5, 5.4, null, 180); w.point('boca0', 22.5, -1.6, null, 180); w.point('cantil', 9.5, 2.6, null, 180); w.point('gente', 16, 5.2);
    w.point('mSur', 21.2, -3.2); w.point('mMedio', 21.6, -14.4); w.point('mNorte', 21.6, -24.4); w.point('mEste', 25.2, -14); w.point('oscuro', 24.9, -24, null, 0);
    w.point('espeque', 30.6, 6.4, null, 90); w.point('radio', 19.6, -14.4);
    w.point('espada', -20.6, 9.6); w.point('noray', -13.4, 2.6, null, 180); w.point('cazaIni', 13.2, 16.6, null, -90); w.point('almacenP', -6, 35.8, null, 0); w.point('almacenD', -6, 41.2, null, 180);
    ['c0:-27.6:16.4', 'c1:-17:10.6', 'c2:-11.4:15.6', 'c3:-6.2:10.6', 'c4:0:8', 'c5:5.8:12', 'c6:12:10.6', 'c7:15.4:12.6', 'c8:-10.4:6.4', 'c9:-22.6:11.4', 'c10:4.6:17'].forEach(s => { const [n, x, z] = s.split(':'); w.point(n, +x, +z); });
    w.zone('nave', AX0, AZ0 - 0.6 + NZ, AX1, AZ1 + NZ); w.zone('muelle', 17.9, -28, 27.1, 0); w.zone('casa', HX - 5, HZ - 4, HX + 5, HZ + 4);
    // where the camera stands for the scenes
    for (const [n, x, y, z] of [['camLejos', -30.6, 2.7, 2.2], ['mirLejos', -27, 4.6, -47], ['camRey', -44, 7, -38], ['camReal2', 44, 7, -36], ['camPostigo', 31.6, 2, 32.6], ['camReja', 32.8, 1.9, 23.4], ['camEscalera', 29.6, 2, 7.6], ['camArenal', -27.6, 5.4, 17.4], ['mirArenal', 6, 1.2, 9], ['camGente', 21.6, 2.3, 10.4], ['mirGente', 15.4, 1.3, 4.6], ['camMole', 22.6, 2.4, -26.2], ['camPantalan', 29.4, 2.3, -17.6], ['camCarga', 22.6, 3.5, -25.6], ['camReal', 24, 4.2, 1], ['camCantil', 10.6, 1.4, -1.4], ['camRota', 14.2, 5.4, -25], ['mirRota', -14, -1, -17], ['camSierpe', 15.7, 2.2, -39.9], ['camAdios', 15.8, 3.3, -29.0]]) w.point(n, x, z, y);
    w.point('arcoE', 16.6, -36.4, null, -90); w.point('arcoM', 16.7, -32.2, null, -90); w.point('escuro', -7.6, 36.5, null, 180);
    // places with a roof over them stand on the floor, not on the tiles
    w.pendingY = w.pendingY.filter(p => { const under = [[-27, 18.8 + NZ, 19, 33.2 + NZ], [-11.4, 32 + NZ, -0.6, 40.4 + NZ], [16.2, -39.8, 28.4, -29], [38, 9.4, 46, 14]].some(([x0, z0, x1, z1]) => p.x > x0 && p.x < x1 && p.z > z0 && p.z < z1); if (under) p.y = 0.05; return !under; });
    // people of every century, passing the eve by the water
    w.folk(6, -58, 18, -34, 46, { speed: 1 }); w.folk(7, 24, 10, 44, 30, { speed: 1 });
  },
};

/** The chain as links that can let go. part(): it breaks from the middle, both halves whip back and sink. */
function chainRig(im) {
  const n = im.count, m = new THREE.Matrix4(), P = [], v = [], q = [], s = V(1, 1, 1), w = []; let t = -1;
  for (let i = 0; i < n; i++) { const p = V(), r = new THREE.Quaternion(), k = V(); im.getMatrixAt(i, m); m.decompose(p, r, k); P.push(p); q.push(r); v.push(V()); w.push(V((Math.random() - 0.5) * 5, (Math.random() - 0.5) * 5, (Math.random() - 0.5) * 5)); }
  const e = new THREE.Quaternion(), ax = V();
  return { mesh: im, broken: false, gone() { im.visible = false; this.broken = true; t = -1; }, break() { this.broken = true; t = 0; for (let i = 0; i < n; i++) { const u = i / (n - 1) - 0.52, a = Math.abs(u), near = Math.max(0, 1 - a * 3.2); v[i].set((Math.random() - 0.5) * 1.4 * near, 1.2 + 6.5 * near * near, (u < 0 ? 1 : -1) * (7 * near + 1.5)); } },
    tick(dt) { if (t < 0) return; t += dt; let low = 0; for (let i = 0; i < n; i++) { const wait = Math.abs(i / (n - 1) - 0.52) * 1.3; if (t < wait) continue; const p = P[i]; if (p.y < -5) { low++; continue; } const sunk = p.y < -2.4; v[i].y -= (sunk ? 3 : 9.8) * dt; if (sunk) v[i].multiplyScalar(Math.exp(-2.5 * dt)); p.addScaledVector(v[i], dt); ax.copy(w[i]); const a = ax.length() * dt; q[i].premultiply(e.setFromAxisAngle(ax.normalize(), a)); im.setMatrixAt(i, m.compose(p, q[i], s)); } im.instanceMatrix.needsUpdate = true; if (low === n || t > 9) { im.visible = false; t = -1; } } };
}

/** The river's surface. go(k): how hard it runs, 0 dead still to 1 in flood. It rises half a metre and carries planks and foam to the sea. */
function river(w, S, water, gfx) {
  const r = rng(5), n = 64, f = 126, planks = new THREE.InstancedMesh(new THREE.BoxGeometry(1.1, 0.07, 0.22), w.M.madera, n), foam = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), S.foam, f), m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = V(), p = V(), up = V(0, 1, 0);
  const it = (k) => ({ x: WEST + 1 + r() * 99, z: -43.5 + r() * 41, k: 0.6 + r() * 0.8, a: r() * 6.28, w: (r() - 0.5) * 1.2, l: 2 + r() * 4.5, t: 0.08 + r() * 0.14 }), A = Array.from({ length: n }, it), F = Array.from({ length: f }, it);
  for (const o of [planks, foam]) { o.frustumCulled = false; o.visible = false; w.root.add(o); } foam.renderOrder = 3;
  const e = w.waters.find(q2 => q2.mesh === water), R = { run: 0, want: 0, rate: 0.35, y: YW, go(k, rate = 0.35) { this.want = k; this.rate = rate; }, set(k) { this.run = this.want = k; },
    tick(dt, t) {
      this.run = damp(this.run, this.want, this.rate, dt); const k = this.run, u = water.material.uniforms; u.ripple.value = 0.1 + 0.75 * k;
      this.ph = (this.ph ?? 0) + dt * (0.15 + 6 * k); u.flow.value = this.ph / Math.max(1, gfx.time);     // the shader multiplies by the clock: give it the distance run so far, or a change of speed would jump
      this.y = YW + 0.38 * k + Math.sin(t * 1.4) * 0.03 * k; water.position.y = this.y; if (e) e.y = this.y; if (gfx.reflect?.mesh === water) gfx.reflect.y = this.y;
      const on = k > 0.03; planks.visible = foam.visible = on; if (!on) return; S.foam.opacity = 0.34 * Math.min(1, k * 1.4);
      A.forEach((o, i) => { step(o, dt, k); q.setFromAxisAngle(up, o.a += o.w * dt * k); m.compose(p.set(o.x, this.y + 0.02, o.z), q, s.set(1, 1, 1)); planks.setMatrixAt(i, m); }); F.forEach((o, i) => { step(o, dt, k * 1.15); q.identity(); m.compose(p.set(o.x, this.y + 0.03, o.z), q, s.set(o.l * (0.5 + k), 1, o.t)); foam.setMatrixAt(i, m); }); planks.instanceMatrix.needsUpdate = foam.instanceMatrix.needsUpdate = true;
    } };
  const step = (o, dt, k) => { o.x -= (3 + 4 * o.k) * k * dt; o.z += Math.sin(o.x * 0.12 + o.k * 9) * 0.5 * k * dt; if (o.x < WEST + 1) { const mouth = r() < 0.5; o.x = mouth ? -5 + r() * 3 : 14 - r() * 4; o.z = mouth ? -44 + r() * 5 : -26 + r() * 22; } };
  return R;
}

/** The marble bases of a pair of columns of the arcade, on their block. */
function basas(M) {
  const g = new THREE.Group(), r = 0.115, n = fine() ? half() ? 16 : 28 : 8, add = o => { const m = new THREE.Mesh(o, M.marmol); m.castShadow = m.receiveShadow = true; g.add(m); }; add(new THREE.BoxGeometry(0.8, 0.07, 0.44).translate(0, 0.035, 0));
  for (const s of [-1, 1]) add(new THREE.LatheGeometry([[1.5, 0.07], [1.58, 0.085], [1.58, 0.1], [1.48, 0.115], [1.24, 0.125], [1.2, 0.14], [1.24, 0.15], [1.34, 0.16], [1.35, 0.172], [1.26, 0.184], [1.08, 0.19], [0.98, 0.215]].map(([a, y]) => new THREE.Vector2(a * r, y)), n).translate(s * r * 1.45, 0, 0)); return g;
}
/** The Office on the march: two files of hooded figures with cold lanterns, and the King's litter in the middle. at: 0 far to the west, 1 before the Puerta Real. */
function column(w, S, U2, H) {
  const N = 34, m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = V(), s = V(), up = V(0, 1, 0), zero = V(0.0001, 0.0001, 0.0001), m0 = new THREE.Matrix4().makeScale(0.0001, 0.0001, 0.0001), cc = V();
  const inst = (geo, mat, y) => { const o = new THREE.InstancedMesh(geo.translate(0, y, 0), mat, N); o.frustumCulled = false; w.root.add(o); return o; };
  // one habit, one iron and one glass for all of them
  const [iron, glass] = farolGeo(2.62, 0.15, true), hang = g => g.clone().translate(0.36, 0, 0.14), all = [inst(encapuchado(), S.robe, 0), inst(hang(iron), S.pole, 0), inst(hang(glass), S.litC, 0)], shield = inst(new THREE.BoxGeometry(0.035, 2.6, 0.035).translate(-0.34, 0, 0.16), S.shield, 1.3);
  const gp = new Float32Array((N + 2) * 3), gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.BufferAttribute(gp, 3)); const glow = new THREE.Points(gg, S.glows); glow.frustumCulled = false; glow.renderOrder = 5; w.root.add(glow);
  const litter = U2.litter(); litter.traverse(o => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = true; } }); w.root.add(litter);
  // the patrol sedan chairs behind the first files, and the furgón at the tail
  const cars = [[U2.patrolChair?.(), 8.4], [U2.patrolChair?.(), 27.5], [U2.furgon?.(), 35.5]].filter(c => c[0]); for (const [c] of cars) { c.traverse(o => { if (o.isMesh) o.castShadow = false; }); w.root.add(c); }
  const FAR = 45, path = [V(-70 - FAR, WALK, -47.6), V(33, WALK, -47.6), V(35.6, WALK, -44.6), V(42, WALK, -41.4), V(42.2, WALK, -40.8)], acc = [0]; for (let i = 1; i < path.length; i++) acc.push(acc[i - 1] + path[i].distanceTo(path[i - 1])); const L = acc[acc.length - 1];
  const at = (d, o) => { let i = 1; while (i < path.length - 1 && d > acc[i]) i++; const k = (d - acc[i - 1]) / (acc[i] - acc[i - 1]); o.lerpVectors(path[i - 1], path[i], k); return Math.atan2(path[i].x - path[i - 1].x, path[i].z - path[i - 1].z); };
  const C = { at: 0.2, want: 0.2, rate: 0.004, litter, lit: V(), yaw: 0, moving: true, head: V(), set(k) { this.at = this.want = k; }, go(k, rate = 0.004) { this.want = Math.max(this.want, k); this.rate = rate; },
    tick(dt, t) {
      const old = this.at; this.at = Math.min(this.want, this.at + this.rate * dt); this.moving = this.at > old; const D = FAR + 14 + this.at * (L - FAR - 14);
      for (let i = 0; i < N; i++) { const row = Math.floor(i / 2), side = i % 2 ? 1 : -1, d = D - row * 1.75 - (row >= 5 ? 6.6 : 0) - (row >= 4 ? 3.4 : 0) - (row >= 11 ? 3.6 : 0), yaw = at(Math.max(0, d), p), bob = this.moving ? Math.abs(Math.sin(t * 3.1 + i * 1.7)) * 0.05 : 0; p.x += Math.cos(yaw) * side * 0.85; p.z -= Math.sin(yaw) * side * 0.85; p.y += bob; const hid = d < 13 || p.x < WEST + 2; q.setFromAxisAngle(up, yaw); m.compose(p, q, hid ? zero : s.set(1, 1, 1)); for (const o of all) o.setMatrixAt(i, m); shield.setMatrixAt(i, row < 3 || row > 13 ? m : m0); gp[i * 3] = p.x + Math.cos(yaw) * 0.36; gp[i * 3 + 1] = hid ? -90 : p.y + 2.78; gp[i * 3 + 2] = p.z - Math.sin(yaw) * 0.36; }
      const d = D - 5 * 1.75 - 6; this.yaw = at(Math.max(0, d), this.lit); this.lit.y += this.moving ? Math.sin(t * 3.1) * 0.03 : 0; litter.position.copy(this.lit); litter.rotation.y = this.yaw; litter.visible = this.lit.x > WEST + 3; for (const k of [0, 1]) { gp[(N + k) * 3] = this.lit.x + (k ? 1.0 : -1.0); gp[(N + k) * 3 + 1] = litter.visible ? this.lit.y + 2 : -90; gp[(N + k) * 3 + 2] = this.lit.z - 0.2; }
      this.head.set(this.lit.x - Math.sin(this.yaw) * 0.08, this.lit.y + 1.07, this.lit.z - Math.cos(this.yaw) * 0.08); for (const [c, back] of cars) { const dd = D - back, y = at(Math.max(0, dd), cc); c.position.copy(cc); c.rotation.y = y; c.visible = dd > 13 && cc.x > WEST + 3; }
      // the lanterns: cold white, and the whole column flashes red and white when the alarm is up
      const fl = this.alarm && Math.sin(t * 9) > 0; S.glows.color.setRGB(fl ? 1 : 0.82, fl ? 0.16 : 0.9, fl ? 0.12 : 1.0); S.litC.color.setRGB(fl ? 4.4 : 3.2, fl ? 0.6 : 3.5, fl ? 0.4 : 4.2);
      for (const o of [...all, shield]) o.instanceMatrix.needsUpdate = true; gg.attributes.position.needsUpdate = true;
    } };
  return C;
}

/** Orbayu: the fine rain of the north, under a city that never gets any. */
function rain(w) {
  const N = 900, r = rng(3), b = new Float32Array(N * 6), e = new Float32Array(N * 2), g = new THREE.BufferGeometry(); for (let i = 0; i < N; i++) { const x = r() * 34, y = r() * 15, z = r() * 34; b.set([x, y, z, x, y, z], i * 6); e[i * 2 + 1] = 1; }
  g.setAttribute('position', new THREE.BufferAttribute(b, 3)); g.setAttribute('tip', new THREE.BufferAttribute(e, 1));
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, uniforms: { t: { value: 0 }, cam: { value: V() }, k: { value: 0 } },
    vertexShader: 'attribute float tip; uniform float t; uniform vec3 cam; varying float vA; void main(){ vec3 p=position; p.y=mod(p.y-t*7.5-cam.y,15.0)-6.0+cam.y; p.x=mod(p.x-t*0.8-cam.x,34.0)-17.0+cam.x; p.z=mod(p.z-cam.z,34.0)-17.0+cam.z; p+=vec3(0.03,0.28,0.0)*tip; vec4 mv=viewMatrix*vec4(p,1.0); vA=(1.0-tip*0.8)*smoothstep(17.0,4.0,length(mv.xyz)); gl_Position=projectionMatrix*mv; }',
    fragmentShader: 'varying float vA; uniform float k; void main(){ gl_FragColor=vec4(vec3(0.62,0.72,0.9),vA*k*0.5); }' });
  const m = new THREE.LineSegments(g, mat); m.frustumCulled = false; m.visible = false; m.renderOrder = 6; w.root.add(m);
  return { on: false, k: 0, tick(dt, cam) { this.k = damp(this.k, this.on ? 1 : 0, 0.8, dt); m.visible = this.k > 0.02; if (!m.visible) return; mat.uniforms.t.value += dt; if (cam) mat.uniforms.cam.value.copy(cam); const in1 = cam && w.inZone('nave', cam); mat.uniforms.k.value = this.k * (in1 ? 0 : 1); } };
}
