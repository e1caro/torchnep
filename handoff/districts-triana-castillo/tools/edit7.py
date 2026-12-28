import re
p='/home/user/torchnep/llavise/js/districts/triana.js'; s=open('/tmp/claude-0/s/125024575263/scratchpad/map/before/triana.js').read()
def r(a,b,n=1):
    global s
    assert s.count(a)>=1,('missing',a[:80]); assert n==0 or s.count(a)==n,(s.count(a),a[:80]); s=s.replace(a,b)
def cut(a,b,new):
    "replace from the start of a to the start of b"
    global s
    i=s.index(a); j=s.index(b,i); s=s[:i]+new+s[j:]
cut('// Triana, Below','import * as THREE',"""// Triana, Below, on its real plan (triana_plan.js). The plan is turned 33.5 degrees, so that the south side of Calle San Jorge lies on x at
// z = 3.2, and the river is at the top (-z). In the order it is walked:
//   the Seville quay (27, -150) -> the bridge of boats, on the line of the Puente de Isabel II, landing where it lands (27, -104) -> along the
//   castle's wall to the Plaza del Altozano (22, -15) -> Zahra's yard, first door of Calle San Jorge (-1.5, 3) -> San Jorge west, past the
//   cart -> Lucio's yard (-33, 17) -> the corral, where the Corral de San Jorge is (-50, 29) -> the kilns at the corner of Calle Antillano
//   Campos, where the Santa Ana works and their kilns are (-68, 28) -> Antillano Campos and Calle Castilla north, the shrine (-73, -38) ->
//   the mouth of the Callejon de la Inquisicion (-78, -63), hard against the castle.
// The castle takes the ground of the market and of the river walk, from the bridge to the Callejon. The one thing that is not to scale is the
// river: 150 m Above, 42 m here. Scenes keep the coordinates they were written in; FRAMES says where in the real quarter each one stands.
""")
r("import { houseRow, wallRun, vault, stall, clutter } from './lib.js';","import { houseRow, vault, stall, clutter } from './lib.js';\nimport { buildReal, framed, closeStreet } from './real.js';\nimport PLAN from './triana_plan.js';")
r("let coldGlass = null;","""let coldGlass = null;

export const FRAMES = w => ({
  B: framed(w, 27, -97.6, 90),       // the bridge, both its ends and the Office's checkpoint: Puente de Isabel II
  A: framed(w, 21.4, -18, 90),       // the square: Plaza del Altozano
  Z: framed(w, 4.5, -10.4, 0),       // Zahra's yard: Calle San Jorge, by the Altozano
  L: framed(w, -71, 0, 180),         // Lucio's yard: Calle San Jorge, south side
  Q: framed(w, -30.9, 8, 90),        // the corral and the kilns behind it, through to Calle Antillano Campos
  N: framed(w, -125.8, -17.7, -90),    // the potters' shrine: Calle Castilla
  C: framed(w, -69.2, -9.6, 0),      // the postigo: the mouth of the Callejon de la Inquisicion
});""")
r("function mark(w, id, kind, x, y, z, rot, s = 0.34) {","function mark(w, f, id, kind, x0, y, z0, rot0, s = 0.34) {\n  const [x, z] = f.at(x0, z0), rot = rot0 + f.turn;")
r("  build(w) {\n    const { K, U, P, M } = w, U2 = w.eng.U2; let seed = 300;","  build(W) {\n    const { K, U, P, M } = W, U2 = W.eng.U2, F = FRAMES(W); let seed = 300, w = W;       // w is the frame being built in; every small tool below follows it")
r("const H = w.handles = { segs","const H = w.handles = { map: PLAN, F, segs")
r("H.ropa.length * 1.7, s: Math.abs(Math.sin(rot * RAD)) > 0.5 ? Math.sign(Math.sin(rot * RAD)) : 0","H.ropa.length * 1.7, s: Math.abs(Math.sin((rot + (w.turn ?? 0)) * RAD)) > 0.5 ? Math.sign(Math.sin((rot + (w.turn ?? 0)) * RAD)) : 0")
cut("    // ---------- ground, sky, river ----------","    // ---------- the east quay ----------","""    // ---------- the real streets, the sky, the river ----------
    const river = f => f.kind === 'yard' && f.z < -84.9 && f.x > 20.5, EDGE = [];
    const { fronts } = buildReal(W, { ...PLAN, fronts: PLAN.fronts.map(f => [...f.slice(0, 6), Math.min(f[6], f[2] > -20 && f[2] < -10 ? 2 : 3), f[7]]), buildings: PLAN.buildings.map(b => ({ ...b, f: Math.min(b.f, 3) })) }, { lit: 0.22, detail: 420, full: 1000, trees: false, styles: ['triana', 'triana', 'santacruz'], hero: [[-2, 3, 12], [-18, 3, 8], [-78, -34, 16], [14, -20, 12]],
      skip: f => { if (river(f)) { EDGE.push(f); return true; } return f.kind === 'wall' || f.x < -93 || (f.d === 0.5 && Math.abs(f.x) < 9 && f.z > 2 && f.z < 3) || (f.kind === 'yard' && f.x < 20 && f.z < -80) || (f.kind === 'house' && Math.abs(f.x + 72.2) < 0.9 && Math.abs(f.z + 37.7) < 2); } });
    /** A street's ceramic sign on the real front nearest to a spot. */
    const letrero = (n, x, z) => { let b = null, d = 9; for (const f of fronts) { const q = Math.hypot(f.x - x, f.z - z); if (f.kind === 'house' && f.w > 2.2 && q < d) { d = q; b = f; } } if (!b) return console.warn('triana: no wall for', n); const a = b.yaw * RAD, o = b.w / 2 - 0.7; W.sign(n, b.x + Math.sin(a) * 0.06 + Math.cos(a) * o, 2.95, b.z + Math.cos(a) * 0.06 - Math.sin(a) * o, b.yaw, { w: 1, h: 0.38 }); };
    for (const [n, x, z] of [['Plaza del Altozano', 12, -20], ['Plaza del Altozano', 58, -2.8], ['Calle San Jorge', 0, -12.5], ['Calle San Jorge', -62, 3.2], ['Calle San Jorge', -56, -14.5], ['Calle Antillano Campos', -78.2, 10], ['Calle Castilla', -72.6, -27], ['Calle Pureza', 66, -4], ['Calle San Jacinto', 17, 14], ['Calle Betis', 80, -68], ['Calle Betis', 69, -60]]) letrero(n, x, z);
    closeStreet(W, -94, -52.4, 19, 90, 5, 0.3);
    W.box('cal', [1.7, 6.4, 1], [7.5, 3.2, 2.9]); W.box('cal', [2.2, 6.4, 1], [-23.8, 3.2, 3.2]); W.box('cal', [1, 6.4, 1], [-41.9, 3.2, 3.45]); W.box('cal', [1, 5, 1.7], [-77.75, 2.5, 17.1]); W.box('piedra', [1.2, 1.1, 0.5], [17.7, 0.55, -103.3]);
    // below, houses are lower than their twins above: three floors at most, two under the castle
    vault(W, -96, -163, 99, 47, { y: 24, seed: 71, grates: 9 });
    W.water(-96, -162, 98, -84, -0.95, { reflect: true, flow: 1.4 }); W.ground('negro', -96, -162, 98, -84, -2.4, { nav: false });
    // the river bank: a wall down to the water and a parapet, open where the bridge lands
    for (const f of EDGE) { const a = f.yaw * RAD, n = Math.max(1, Math.round(f.w / 3)); for (let i = 0; i < n; i++) { const o = ((i + 0.5) / n - 0.5) * f.w, x = f.x + Math.cos(a) * o, z = f.z - Math.sin(a) * o; put('piedraHumeda', [f.w / n + 0.05, 2.6, 0.6], [x - Math.sin(a) * 0.3, -1.32, z - Math.cos(a) * 0.3], f.yaw);
      if (Math.abs(x - 27) < 9.2 && z < -95) continue; W.box('ladrillo', [f.w / n + 0.05, 0.95, 0.4], [x, 0.47, z], f.yaw); put('piedra', [f.w / n + 0.08, 0.12, 0.56], [x, 1, z], f.yaw); W.blocker([f.w / n + 0.05, 4, 0.3], [x, 2, z], f.yaw, { nav: false }); } }
    W.ground('losa', 15.6, -106, 20.4, -29.4, -0.004);

    w = F.B; w.ground('adoquin', 47.6, -9.6, 66, 9.6); w.ground('losa', -3, -9.6, 6, 9.4, -0.012); put('piedraHumeda', [0.6, 2.6, 194], [47.9, -1.32, -26]); put('piedraHumeda', [0.6, 2.6, 19], [5.75, -1.32, 0]);

""")
r("row(47.4, -14.2, 47.4, -44, -90, { each: 7.4, lit: 0.4 }); row(47.4, 28, 47.4, 14.2, -90, { each: 7, lit: 0.4 });","row(47.4, -14.2, 47.4, -58, -90, { each: 7.4, lit: 0.4 }); row(47.4, 56, 47.4, 14.2, -90, { each: 7, lit: 0.4 });")
r("[[8.6, 13, 80], [44.6, -17, 100], [9.4, -22, 95]]","[[9.6, 22, 80], [44.6, -17, 100], [8.8, -22, 95], [20.5, 44, 60]]")
cut("    const CH = 15; w.add(U.cityWall({ len: 37","    w.door('postigo'","""    // Its walls stand on the outline of the market that is over it now, and out to the water: the bridge side, the river side, the back (seen over the houses of San Jorge)
    const CH = 15; w = W; for (const z of [-86, -48.6]) w.add(U.cityWall({ len: 37.7, h: CH, towers: 3 }), 16.1, z, 90); for (const x of [-50, -5.4]) { w.add(U.cityWall({ len: 45, h: CH, towers: 2 }), x, -104, 180); put('piedraHumeda', [45, 2.8, 3.4], [x, -1.41, -104]); } w.add(U.cityWall({ len: 75, h: CH, towers: 3 }), -22.6, -29.4, 0);
    w = F.C; w.add(U.cityWall({ len: 39, h: CH, towers: 1 }), -1.9, -75.5, -90); w.add(U.cityWall({ len: 2.6, h: CH, towers: 0 }), -1.9, -46.7, -90); w.add(U.cityWall({ len: 12, h: CH, towers: 0 }), 3.2, -45.9, 0);
""")
r("    for (const z of [-36, -44, -60]) { w.lamp([8.6, 11, z], { color: COLD, intensity: 0.9, range: 9 }); put('hierro', [0.5, 0.06, 0.06], [8.3, 11.1, z]); }\n","")
r("    tile('azulejoB', -3.07, 3.9, -52, -90, 1.0, 0.7);\n","""    tile('azulejoB', -3.07, 3.9, -52, -90, 1.0, 0.7);
    w = W; for (const z of [-98, -73.5, -55, -36]) { w.lamp([18.7, 9, z], { color: COLD, intensity: 0.9, range: 9 }); put('hierro', [1.2, 0.06, 0.06], [18.1, 9.15, z]); } for (const x of [-10, -40]) { w.lamp([x, 9, -106.6], { color: COLD, intensity: 0.8, range: 9 }); put('hierro', [0.06, 0.06, 1.2], [x, 9.15, -106]); }
    if (U2.banner) for (const z of [-91.6, -60, -42]) w.add(U2.banner({ h: 4 }), 18.3, z, 90);
    // the little chapel at the bridge's end, brick and tile: people call it the lighter
    { const cx = 20.4, cz = -86.2, cyl = (mat, r0, r1, h, y, n = 8) => { const g = new THREE.Group(), m = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, n), M[mat]); m.position.y = y + h / 2; m.rotation.y = Math.PI / 8; g.add(m); w.add(g, cx, cz, 0); };
      w.box('ladrillo', [3, 4.6, 3], [cx, 2.3, cz]); put('azulejoB', [3.06, 1, 3.06], [cx, 0.5, cz]); put('piedra', [3.4, 0.22, 3.4], [cx, 4.7, cz]); cyl('ladrillo', 1.15, 1.15, 3, 4.8); cyl('piedra', 1.35, 1.35, 0.16, 7.8); cyl('azulejoA', 0.42, 1.25, 1.1, 7.95); cyl('ladrillo', 0.42, 0.42, 1.2, 9.05); cyl('azulejoB', 0.02, 0.5, 0.8, 10.25); put('hierro', [0.05, 0.9, 0.05], [cx, 11.4, cz]); put('hierro', [0.4, 0.05, 0.05], [cx, 11.55, cz]);
      put('madera', [0.06, 2.3, 1.2], [cx + 1.52, 1.15, cz]); w.add(tune(P.vela({ n: 4, seed: 6 }), { k: 0.8, range: 7 }), cx + 1.9, cz + 1, 0, 0.02); w.sign('Capilla del Carmen', cx + 1.55, 3.1, cz, 90, { w: 1, h: 0.36 }); }
""")
cut("    row(5.2, 9, 5.2, 30, 90","    // ---------- the Office at the end","""    w = F.B; for (const s of [-1, 1]) { w.box('ladrillo', [0.4, 0.95, 7.2], [5.7, 0.47, s * 5.4]); put('piedra', [0.56, 0.12, 7.2], [5.7, 1, s * 5.4]); w.box('piedra', [0.6, 1.5, 0.6], [5.7, 0.75, s * 1.95]); w.lamp([5.7, 1.75, s * 1.95], { color: WARM, intensity: 0.8, range: 8 }); w.add(P.vela({ n: 3, seed: 8 + s }), 5.7, s * 1.95, 0, 1.5); }
    // from the bridge to the square, between the castle's wall and the garden
    w = W; for (const [x, z] of [[31.5, -92], [24.2, -74], [31, -58], [24.2, -42], [31, -27]]) w.add(P.farol({ kind: 'post' }), x, z, 0); w.sign('Puente de Isabel II', 25.4, 1.05, -103.3, 0, { w: 1, h: 0.36 });
    paving('losa', 25.6, -98, 28.4, -20);
    for (const [ax, az, bx, bz] of [[34.6, -74, 33.2, -31], [36, -76.6, 52, -76.6], [54.6, -62, 54.4, -27]]) { const L = Math.hypot(bx - ax, bz - az), n = Math.round(L / 7), rot = Math.atan2(-(bz - az), bx - ax) / RAD; for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, x = ax + (bx - ax) * t, z = az + (bz - az) * t; w.box('ladrillo', [L / n - 1.5, 0.5, 0.5], [x, 0.25, z], rot); put('hoja', [L / n - 1.6, 0.55, 0.62], [x, 0.75, z], rot); } }
    [[38, -70, 1], [44, -72, 0], [50.5, -68, 1], [37.4, -50, 0], [50, -48, 1], [50.6, -34, 0], [43, -24, 1]].forEach(([x, z, k], i) => w.add(k ? P.naranjo({ seed: 60 + i, h: 4.6 + (i % 3) * 0.4 }) : P.palmera({ seed: 60 + i }), x, z, i * 50)); w.add(P.farol({ kind: 'post2' }), 48, -41, 0); w.add(P.farol({ kind: 'post' }), 40, -20, 0);
    // Calle Betis, the river side: for whoever wants to look back at the water
    w.add(P.farol({ kind: 'post' }), 63, -82, 0); w.add(P.farol({ kind: 'post' }), 80, -83, 0); w.add(P.farol({ kind: 'post2' }), 93, -77, 0); for (const [x, z, q] of [[72, -83.6, 170], [73.4, -83.4, 200], [86, -82.8, 185]]) w.add(P.silla({ seed: Math.round(x) }), x, z, q); w.add(P.mesa({}), 72.8, -82.4, 0); w.add(P.naranjo({ seed: 38, h: 4.6 }), 67, -78, 0); w.add(P.naranjo({ seed: 39, h: 4.4 }), 87.5, -78.5, 0); clutter(w, 95, -70, { n: 3, kinds: ['cesta', 'barril'], seed: 12 }); stall(w, 'ceramica', 45, -3.4, 180, 3); stall(w, 'fruta', 59, -5.6, 180, 5); w.add(P.farol({ kind: 'post' }), 62, -16, 0); w.add(P.farol({ kind: 'post' }), 27, 15, 0); w.add(P.naranjo({ seed: 37, h: 4.7 }), 22, 12, 0);
    w = F.A; stall(w, 'perdidos', 2.6, -6.4, 0, 6); w.point('paqui', 2.6, -7.1, 0, 0); w.add(P.farol({ kind: 'post2' }), -2.6, 4.6, 0);
    w.add(P.naranjo({ seed: 33, h: 4.8 }), -9, 6, 0); w.add(P.naranjo({ seed: 34, h: 4.5 }), 2.6, 6.4, 90); w.add(P.silla({ seed: 3 }), -3.4, -7.6, 10); w.add(P.silla({ seed: 6 }), -2.4, -7.7, -20); w.add(P.mesa({}), -2.9, -6.8, 0); clutter(w, 5.4, -4.6, { n: 3, kinds: ['cesta', 'caja'], seed: 9 });

""")
r("    H.barrera = w.add(U2.checkpoint()","    w = F.B; H.barrera = w.add(U2.checkpoint()")
r(" office(U2.buzon?.(), -11.6, 3.9, 90, 0, true);"," w = W; office(U2.buzon?.(), 3.4, -12, 0, 0, true);")
r("    muro(-14.2, 13.6, 2.2, 13.6,","    w = F.Z; w.ground('adoquin', -14.4, 13.3, 2.4, 28.2, 0.002);\n    muro(-14.2, 13.6, 2.2, 13.6,")
cut("    row(-17, -3, -30, -3, 0);","    office(U2.cordon?.({ len: 5.4 })","    w = W; paving('losa', -44, -0.5, 8, 0.5);\n")
r("office(U2.cordon?.({ len: 5.4 }), -40.4, 0, 90);","for (const x of [-40.4, -46.4]) { [-10.9, -5.4, 0.2].forEach((z, i) => office(U2.cordon?.({ len: 5.4, seed: i + 1 }), x, z, 90)); w.blocker([0.3, 4, 17.6], [x, 2, -5.4], 0, { nav: false }); }")
r(" office(U2.cordon?.({ len: 2.8, seed: 3 }), -43.4, -25.2, 0);","")
r("    wallLamp(-20.4, 2.98, 180, { cold: true, k: 1.1, range: 9 }); wallLamp(-27.6, -2.98, 0,","""    // the other half of the street is wider than a lane: the market of the potters, shut for the night, makes one of it
    [[-14.4, 'ceramica'], [-18.6, 'telas'], [-22.8, 'ceramica'], [-27, 'antiguedades'], [-31.2, 'ceramica'], [-35.4, 'fruta']].forEach(([x, k], i) => stall(w, k, x, -5 - (i % 2) * 0.35, 0, 20 + i)); for (const x of [-16.5, -20.7, -24.9, -29.1, -33.3, -37.7]) w.box('madera', [1.5, 1.1, 0.9], [x, 0.55, -5.4], x * 7 % 9); for (const x of [-20.7, -29.1, -37.7]) { tinaja(x, -4.4); }
    for (const [x, z, s] of [[-8, -8.6, 41], [-26, -9.4, 42], [-60, -7, 43]]) w.add(P.naranjo({ seed: s, h: 4.6 }), x, z, s); w.add(P.farol({ kind: 'post' }), -4, -4.6, 0); wallLamp(-58, 3.3, 180, { k: 0.9 }); w.add(P.farol({ kind: 'post' }), -73.6, -8.6, 0);
    wallLamp(-20.4, 2.62, 180, { cold: true, k: 1.1, range: 9 }); w.lamp([-27.6, 2.6, -3.6], { color: COLD, intensity: 0, range: 1 }); wallLamp(-27.6, -13.2, 0,""")
r("w.add(P.maceta({ kind: 'floor', seed: 6 }), -19, -2.6, 0); w.add(P.maceta({ kind: 'floor', seed: 9 }), -29.4, 2.6, 0); tinaja(-24.6, 2.5); tinaja(-25.6, 2.55);","w.add(P.maceta({ kind: 'floor', seed: 6 }), -19, 2.1, 0); w.add(P.maceta({ kind: 'floor', seed: 9 }), -29.4, 2.6, 0); tinaja(-24, 2.1); tinaja(-23.1, 2.05);")
r("w.add(P.silla({ seed: 9 }), -23, -2.6, 20);","w.add(P.silla({ seed: 9 }), -17.6, 2, 160);")
r(" w.lamp([-27.6, 2.6, -3.6], { color: COLD, intensity: 0, range: 1 });","")
r("    muro(-46.2, -3.2, -30, -3.2,","    w = F.L; w.ground('adoquin', -46.4, -30.4, -29.4, -2.9, 0.002);\n    muro(-46.2, -3.2, -29.6, -3.2,")
r("mark(w, id, kind,","mark(W, w, id, kind,")
cut("muro(C1, D1, C0, D1, { h: 6.4, zocalo: 'azulejoC' });","    w.door('horno'","""w = F.Q; w.ground('adoquin', C0 - 0.4, -47.7, C1 + 0.2, D1 + 0.3, 0.002); w.ground('adoquin', -12.6, -47.7, -9.9, D0, 0.002);
    muro(-22.1, D1, C0 - 0.2, D1, { h: 6.4, zocalo: 'azulejoC' }); put('azulejoC', [1.5, 1, 0.05], [-13.2, 0.5, D1 - 0.22]); put('azulejoC', [5, 1, 0.05], [-19.5, 0.5, D1 - 0.22]);      // the rest of this side is Lucio's wall, with the door in it
    muro(C0 - 0.2, D1, C0 - 0.2, D0, { h: 6.4, zocalo: 'azulejoC' }); muro(C1, D0, C1, D1, { h: 6.4, zocalo: 'azulejoC' }); w.add(K.wall({ w: C1 - C0, h: 6.4, t: 0.4, mat: 'cal', zocalo: 'azulejoC', openings: [{ x: -17 - (C0 + C1) / 2, w: 1.7, h: 2.6 }] }), (C0 + C1) / 2, D0, 0);
""")
r("puerta(-15, D1 - 0.2, 180, y); vent(-18, D1 - 0.2, 180, y + 0.9, y < 1);","if (y) puerta(-15, D1 - 0.2, 180, y); vent(-18.6, D1 - 0.2, 180, y + 0.9, y < 1);")
r("muro(-29.7, D0 - 2.8, -29.7, N1, { h: 5 });","muro(-29.7, D0, -29.7, N1, { h: 5 });")
cut("    row(-29.7, -53.6, -14, -53.6, 0, { lit: 0.2 });","    // the shrine","""    w = F.C; w.ground('adoquin', -14.2, -60.8, -2.4, -47.2, 0.002); paving('losa', -13, -52.6, -3, -51.4);
    row(-14, -51.3, -14, -60.5, 90, { depth: 4.5, lit: 0.2, each: 4.6 }); w.box('cal', [2.2, 6, 0.4], [-12.9, 3, -60.6]); row(-8.6, -60.4, -3.2, -60.4, 0, { depth: 4 }); muro(-10.2, -47.4, -2.8, -47.4, { h: 6, mat: 'cal' });
    // the rest of the Callejon, down to the river between two walls: taped off
    w.add(K.arquillo({ span: 3.1, h: 3.5, depth: 1, seed: 8, lit: false }), -10.2, -61, 0); w.add(K.alley({ len: 30, width: 2.4, seed: 17, lit: 0.1 }), -10.2, -61.6, -11); office(U2.cordon?.({ len: 2.8, seed: 3 }), -10.2, -60.9, 0); w.blocker([3.4, 4, 0.4], [-10.2, 2, -61.2]); w.lamp([-6.6, 3.2, -80], { color: 0x9db8ff, intensity: 0.8, range: 9 });
    w.sign('Callejón de la Inquisición', -13.93, 2.9, -56, 90, { w: 1.1, h: 0.4 });
    // Calle Antillano Campos and Calle Castilla
    w = W; wallLamp(-82.2, 24, 90, { k: 0.8 }); wallLamp(-85.2, -20, 90, { k: 0.8 }); w.add(P.farol({ kind: 'post' }), -86, -52, 0); w.add(P.naranjo({ seed: 45, h: 4.8 }), -88.5, -49, 0); for (const [x, z] of [[-77.6, 14.2], [-81.6, 28.6], [-73.6, -20.4], [-85, -14]]) tinaja(x, z); clutter(w, -90.6, -58.4, { n: 4, kinds: ['caja', 'barril'], seed: 13 });
    w = F.N; w.box('cal', [5.95, 8, 0.5], [-20, 4, -53.85]); put('almagra', [5.95, 1, 0.05], [-20, 0.5, -53.58]); put('albero', [6, 0.18, 0.7], [-20, 8, -53.8]);
""")
r(" w.add(P.farol({ kind: 'post' }), -12.8, -52.6, 0); ropa('5'"," w = F.C; w.add(P.farol({ kind: 'post' }), -12.8, -52.6, 0); ropa('5'")
r("H.furgon.visible = false; w.root.add(H.furgon); }","H.furgon.visible = false; const g = new THREE.Group(), [x, z] = F.C.at(0, 0); g.position.set(x, 0, z); g.add(H.furgon); W.root.add(g); }      // the chapter rolls it in the scene's own metres")
r("H.carried.push(w.lamp([20 + i, -30, 20]","H.carried.push(W.lamp([20 + i, -30, 20]")
r("    for (const [x, z] of [[-10.4, -55], [-10.6, -49.4]","    w = F.C; for (const [x, z] of [[-10.4, -55], [-10.6, -49.4]")
cut("    const some = (k, list)","    // ---------- named places ----------","""    const some = (f, k, list) => { for (const [x, z] of list) f.pickup(k, x, z, 0); };
    some(F.B, 'orange', [[54.4, 6.9]]); some(F.A, 'orange', [[-8.4, 5.4], [3.1, 5.6], [-10.2, 6.6]]); some(F.L, 'orange', [[-34, -7], [-31.2, -12.6], [-44.9, -7.2]]); some(F.Q, 'orange', [[-22.4, -17.2], [-19, -20.4], [-14.2, -13.2], [-24, -28.6], [-28.7, -33], [-12, -39.6]]);
    some(F.B, 'duende', [[58.6, -7.8], [35.6, -4.6]]); some(W, 'duende', [[92.5, -81.6]]); some(F.Z, 'duende', [[-13, 26.2]]); some(F.L, 'duende', [[-44.6, -29.2]]); some(F.Q, 'duende', [[-13.4, -26], [-10.8, -29]]); some(F.N, 'duende', [[-28.8, -52.4]]); some(F.C, 'duende', [[-12.8, -57.6]]);
    F.Z.pickup('tile', -11.9, 20.2, 1.75, { codex: 'tile_ceramica', n: 6 }); F.Q.pickup('tile', -28.2, -11.6, 0, { codex: 'tile_barcas', n: 3 });

""")
r("const pt = (n, x, z, yaw = 0, y = 0) => w.point(n, x, z, y, yaw);","const pt = (n, x, z, yaw = 0, y = 0) => w.point(n, x, z, y, yaw); w = F.B;")
r("    pt('plaza', 2.6, 0.4, -90); pt('altozano', -3, 0.6, -90); pt('plazaG', -0.4, -2.6, -90); pt('camCastillo', -4.6, 1.9, 0, 1.8); pt('lookCastillo', 4, -34, 0, 13); pt('zahraIn'","    pt('plaza', 2.6, 0.4, -90); pt('plazaG', -0.4, -2.6, -90); w = F.A; pt('altozano', -3, 0.6, -90); pt('camCastillo', -4.6, 1.9, 0, 1.8); W.point('lookCastillo', 13, -58, 12); w = F.Z; pt('zahraIn'")
r("    pt('carroIn'","    w = W; pt('carroIn'")
r("    pt('lucio', -33.8","    w = F.L; pt('lucio', -33.8")
r("    pt('corralO', -31, -24, 90); pt('corralIn', -27.4, -24, 90);","    pt('corralO', -31, -24, 90); w = F.Q; pt('corralIn', -16.2, -13.4, 180);")
r("pt('castilla', -26, -49.4, 90); pt('nino'","pt('castilla', -26, -49.3, 180); w = F.N; pt('nino'")
r("pt('ninoM', -20.8, -50.9, 160); pt('callejon'","pt('ninoM', -20.8, -50.9, 160); w = F.C; pt('callejon'")
r("    pt('guardiaC'","    w = F.B; pt('guardiaC'")
r("pt('gigaC', 1.2, -1.6, 90); pt('camGig'","pt('gigaC', 1.2, -1.6, 90); w = F.A; pt('camGig'")
r("    pt('multaP'","    w = F.Z; pt('multaP'")
r("pt('cunaPt'","w = F.C; pt('cunaPt'")
r("    w.zone('rio', 6.2, -68, 47.4, 34); w.zone('puente', 5.6, -6, 48, 1.8); w.CAND = CAND;","    W.zone('rio', -96, -145, 98, -84); F.B.zone('puente', 5.4, -6, 48, 1.8); W.CAND = CAND;")
r("pie('j4', 'orejas', -45.3, -19.6, 90); pie('j5', 'oreja', -32.4, -21.4, 0);","pie('j4', 'orejas', -32.4, -21.4, 0); pie('j5', 'oreja', -45.3, -19.6, 90);")
r("shelf(-13.4, -42.6, 180);","shelf(-13.4, -42.6, 180, { w: 3.6 });")
r("import { buildReal, framed, closeStreet } from './real.js';","import { buildReal, framed, closeStreet } from './real.js';\nimport { callejon, CASTLE_H } from './callejon.js';")
cut("    w = F.C; w.add(U.cityWall({ len: 39","    w = W; for (const z of [-98","    w = F.C; callejon(w, { door: { script: true, locked: true, inward: true, pins: 5, kind: 'plata', title: 'El postigo de San Jorge' } }); H.dentro = w.lamp([0.6, 2.4, -52], { color: COLD, intensity: 0, range: 7 });\n")
r("const CH = 15; w = W;","const CH = CASTLE_H; w = W;")
cut("    w = F.C; w.ground('adoquin', -14.2","    // the rest of the Callejon, down","    w = F.C;\n")
r("    w.add(K.arquillo({ span: 3.1, h: 3.5, depth: 1, seed: 8, lit: false }), -10.2, -61, 0); w.add(K.alley","    w.add(K.alley")
cut("    w.sign('Callejón de la Inquisición', -13.93","    // Calle Antillano","")
r(" w = F.C; w.add(P.farol({ kind: 'post' }), -12.8, -52.6, 0); ropa('5'"," w = F.C; ropa('5'")
open(p,'w').write(s)
