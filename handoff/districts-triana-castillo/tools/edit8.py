p='/home/user/torchnep/llavise/js/districts/castillo.js'; s=open('/tmp/claude-0/s/125024575263/scratchpad/map/before/castillo.js').read()
def r(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a[:90]); s=s.replace(a,b)
def cut(a,b,new):
    global s
    i=s.index(a); j=s.index(b,i); s=s[:i]+new+s[j:]
cut("// Everything is under a roof","import * as THREE","""// It stands on its real ground (castillo_plan.js): between the bridge, the river and the Callejon de la Inquisicion, under the market that covers it
// now, with Calle San Jorge at -z and the river at +z. This is the plan of chapter 7 (triana_plan.js) seen from the other side: turned half round,
// castle (x, z) = (-42.1 - X, -64.2 - Z). So the yard backs on the houses of Calle Castilla, the small door Espe opened in chapter 7 is in the wall at
// (29, -2.6), and the way down to the river is the Callejon's own flight of steps, which runs there Above too. FRAMES moves what was drawn elsewhere.
// Everything is under a roof except the yard and the Callejon, so every point and pickup here gives its height (a ray from above would find the roof).
""")
r("import { vault } from './lib.js';","import { vault, houseRow } from './lib.js';\nimport { buildReal, framed, closeStreet } from './real.js';\nimport { callejon } from './callejon.js';\nimport PLAN from './castillo_plan.js';")
r("export default {\n","""export const FRAMES = w => ({
  P: framed(w, 7.8, 16, 0),            // the steps, the hall of the drowned postern and the culvert: the river end of the Callejon
  C: framed(w, 27.1, -54.6, 180),      // the mouth of the Callejon, in chapter 7's metres
});

export default {
""")
r("  build(w) {\n    const { K, P, M } = w, U2 = w.eng.U2, H = w.handles = {};","  build(W) {\n    let w = W;                                          // the frame being built in: every small builder below follows it\n    const { K, P, M } = W, U2 = W.eng.U2, F = FRAMES(W), H = W.handles = { map: PLAN, F };")
r("w.navBoxes.push({ size: [wd, 0.3, Math.hypot(len, H1) + 0.1], pos: [x, y + H1","const [X, Z] = w.at ? w.at(x, z) : [x, z]; w.navBoxes.push({ size: [wd, 0.3, Math.hypot(len, H1) + 0.1], pos: [X, y + H1"); r("0.15 / Math.cos(a), z], quat: new THREE.Quaternion().setFromEuler(new THREE.Euler(a, 0, 0)) }); };","0.15 / Math.cos(a), Z], quat: new THREE.Quaternion().setFromEuler(new THREE.Euler(a, 0, 0)) }); };")
r("    room(20.6, -12.7, 31, -9.3, { h: 4, n: [], e: [], s: [[29.5, 3, 4]] }); lantern(25.5, -12.7, 0, 0, { k: 0.8 });\n","""    // through the thickness of the castle to the small door of chapter 7, from the inside
    room(20.6, -12.7, 25.4, -1.1, { h: 4, n: [], s: [], e: [[-2.6, 2.5, 3]] }); wall('z', 20.3, -6, -0.5, 0, 4); lantern(22.6, -12.7, 0, 0, { k: 0.8 }); lantern(22.6, -1.1, 180, 0, { k: 0.45, range: 7 }); pier(21.2, -7.4, 0, 4, 0.7); pier(24.8, -7.4, 0, 4, 0.7); sign('Salida: no hay', 25.36, 2.9, -8.9, -90, 1.2, 0.34);
    w = F.C; callejon(w, { id: 'callejon', door: { script: true, inward: true }, shut: false, north: 9, turn: false }); w = W;
    // outside: Calle Castilla on its real line, taped off by the Office. Today's houses and market on the castle's own ground are left out: it stands there
    buildReal(W, { ...PLAN, fronts: PLAN.fronts.map(f => [...f.slice(0, 6), Math.min(f[6], 3), f[7]]), buildings: PLAN.buildings.filter(b => !b.p.some(q => q[0] < 29.4 && q[1] > -51)).map(b => ({ ...b, f: Math.min(b.f, 3) })) }, { lit: 0.15, detail: 420, full: 900, trees: false, styles: ['triana', 'triana', 'santacruz'], hero: [[36, -10, 12]], skip: f => f.kind === 'yard' && (f.x > 51 || f.z < -49) });
    closeStreet(W, 51.9, -11.8, 19.4, -90, 5, 0.3); closeStreet(W, 36.8, -50, 14.2, 0, 7, 0.3);
    vault(W, 29.4, -51, 53, 8, { y: 24, grates: 2, walls: false, seed: 9 }); { const q = -30; for (const x of [32.6, 38, 43.2]) w.add(U2.cordon({ len: 5.2, seed: x | 0 }), x, q, 0); w.blocker([14.4, 4, 0.3], [37, 2, q], 0, { nav: false }); }
    w.add(P.farol({ kind: 'post' }), 44.4, -13, 0); w.add(P.farol({ kind: 'post' }), 31.6, -24, 0); w.add(P.farol({ kind: 'post' }), 42, -38, 0); w.add(P.naranjo({ seed: 45, h: 4.8 }), 46.4, -15.2, 0); w.add(U2.patrolChair(), 34, -25.4, 80); w.add(U2.wanted({ stage: 4, seed: 9 }), 41.02, -0.5, -90, 1.4);
    w = F.P;
""")
r("box('losa', 3, 0.5, 0.7, 29.5, -0.25, -8.95);","box('losa', 3, 0.5, 1.5, 29.5, -0.25, -9.35);")
r("""    for (const x of [27.7, 31.3]) box('piedraHumeda', T, 10.5, 10.2, x, -1.25, -4.2); box('ladrillo', 4.2, 0.3, 10.2, 29.5, 4.15, -4.2, 0, { nav: false }); w.ground('losa', 28, 0.5, 31, 0.9, D);
    lantern(28, -3.6, 90, -3.2, { k: 0.6, range: 8 });""","""    // the Callejon goes down between the castle and the backs of the houses, open to the roots
    for (const x of [27.7, 31.3]) box('piedraHumeda', T, 6.4, 10.2, x, -3.2, -4.2); box('albero', T, 15, 10.4, 27.7, 7.5, -4.2); box('cal', T, 8, 10.4, 31.3, 4, -4.2); box('almagra', 0.04, 1, 10.2, 30.98, 0.5, -4.2, 0, deco); box('barro', 1, 0.14, 10.4, 31.2, 8.05, -4.2, 0, deco); w.ground('losa', 28, 0.5, 31, 0.9, D);
    for (const [z, y, l] of [[-7, 1.5, true], [-4.4, 4.2, false], [-1.8, 1.2, false], [-6.4, 4.4, false], [-1.4, 4.2, true]]) w.add(K.window({ w: 0.9, h: 1.3, reja: true, lit: l, seed: 5 + (z * -3 | 0), trim: 'albero' }), 31, z, -90, y);
    for (let i = 0; i < 8; i++) box('barro', 0.03, 0.035, 10.2, 28.02, 1 + i * 1.6, -4.2, 0, deco); w.sign('Callejón de la Inquisición', 30.94, 2.9, -8.4, -90, { w: 1.1, h: 0.4 }); w.lamp([29.5, 3.4, -9.4], { intensity: 0.8, range: 8 });
    lantern(28, -3.6, 90, -3.2, { k: 0.6, range: 8 });""")
r("box('piedraHumeda', 4.2, 3.9, T, 29.5, 2.3, 1.2);","box('piedraHumeda', 4.2, 14.6, T, 29.5, 7.65, 1.2);")
r("Math.abs(b.pos[2] - 19.3) < 0.01)","Math.abs(b.pos[2] - 35.3) < 0.01)")
r("w.shaft([27, D + 7.3, 31]);","{ const [X, Z] = w.at(27, 31); W.shaft([X, D + 7.3, Z]); }")
r("    // lanterns the men carry: moved every frame by the chapter\n","    w = W;\n\n    // lanterns the men carry: moved every frame by the chapter\n")
r("[23, -30, 0], [26, -10.2, 0]]","[23, -30, 0], [24.4, -11.6, 0]]"); r("[6.6, -46.4, 0], [35.6, 2.8, D]]","[6.6, -46.4, 0], [43.4, 18.8, D], [47.4, -4.4, 0]]")
r("pt('bocaPostigo', 21.6, -11, 0, 90); pt('escPost'","pt('bocaPostigo', 22.2, -11, 0, 90); pt('mediaBajada', 27, -2.6, 0, 90); w = F.P; pt('escPost'")
r("    w.zone('cola'","    w = W; w.zone('cola'")
r("w.point('rueda', s.x","W.point('rueda', s.x"); r("w.point('ruedaMano', h.anchor","W.point('ruedaMano', h.anchor")
open(p,'w').write(s)
