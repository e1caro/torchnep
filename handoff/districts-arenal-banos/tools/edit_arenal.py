import re
P='/home/user/torchnep/llavise/js/districts/arenal.js'
s=open('/tmp/claude-0/s/125024575263/scratchpad/map/before/arenal.js').read()
def R(a,b,n=1):
    global s
    c=s.count(a); assert c==n,(c,a[:90]); s=s.replace(a,b)
# ---- header
i=s.index('import * as THREE'); s='''// The Arenal of Sevilla de Abajo: the port of the Indies as the river remembers it, under the vault, on the real plan of the bank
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
'''+s[i:]
R("import { rng } from '../core.js';","import { loadMap, buildReal, framed, closeStreet } from './real.js';\nimport { rng } from '../core.js';")
R("const YW = -1.25, BED = -3.2, WALK = 4.4;","const YW = -1.25, BED = -3.2, WALK = 4.4, WEST = -101;\nconst PLAN = [-67, 31, -88.5];     // where the plan's origin lies in the level, and how far it is turned\nconst NZ = 5.6;                    // the nave was laid out 5.6 m nearer the water than the real block stands")
R("  build(w) {\n","  async build(w) {\n    const map = await loadMap('arenal');\n")
R("H = w.handles = { lamps: {},","H = w.handles = { map, plan: PLAN, lamps: {},")
R("w.surface = 'step_sand';","w.surface = 'step_sand';\n    const F = framed(w, ...PLAN), E = framed(w, 6, 15.5), N = framed(w, 0, NZ), O = framed(w, -60.93, -0.82, 83.5);     // the plan; the way in; the nave; the wall of the pipes")
R("vault(w, -58, -50, 50, 46, { y: 24, seed: 61, grates: 6 });","vault(w, WEST, -50, 50, 66, { y: 24, seed: 61, grates: 8 });")
# ---- river, land
R("w.water(-57.3, -46.2, 49.3, 0,","w.water(WEST + 0.7, -46.2, 49.3, 0,")
R("[108, 0.4, 48], [-4, BED - 0.2, -23]","[152, 0.4, 48], [-26, BED - 0.2, -23]")
R("w.ground('tierra', -57.6, 4, 49.6, 46);","w.ground('tierra', WEST + 0.4, 4, 49.6, 62);")
R("w.ground('losa', -57.6, -0.9, -30, 4.02); w.box('piedraHumeda', [27.6, 2.8, 0.8], [-43.8, BED + 1.35, -0.5], 0, { nav: false });",
  "w.ground('losa', WEST + 0.4, -0.9, -30, 4.02); w.box('piedraHumeda', [71, 2.8, 0.8], [-65.5, BED + 1.35, -0.5], 0, { nav: false }); w.box('piedra', [70.6, 0.16, 0.7], [-65.3, 0.06, -0.55], 0, { nav: false, collide: false }); for (let i = 0; i < 8; i++) { const x = -96 + i * 8.6; if (Math.abs(x + 47.6) < 3) continue; w.box('piedra', [0.5, 0.8, 0.5], [x, 0.4, 0.4]); put('hierro', [0.54, 0.06, 0.54], [x, 0.62, 0.4]); }")
R("H.quays = [quay(-15, 30), quay(10, 20), quay(36, 20)];","H.quays = [quay(-15, 30), quay(10, 20), quay(36, 20)];")
R("lip(-57.6, -30, -0.8); lip(-30, 0);","lip(WEST, -30, -0.8); lip(-30, 0);")
# ---- plan + tower
a=s.index("    // ---------- the Torre del Oro ----------"); b=s.index("    // ---------- the wall of the pipes")
s=s[:a]+'''    // ---------- the real plan: the wall of the Paseo de Colón, and the houses on the back of the block ----------
    { const keep = [], roomy = { 1: [-14, 0.5] };
      for (const f of map.fronts) {
        const [x, z] = F.at(f[1], f[2]); if (x < WEST + 1 || x > 19.5) continue;
        if (f[0] === 'yard' && z > 50) { if (!(x > -66 && x < -52) && !(x > -46.5 && x < -21.5)) keep.push(f); }                     // the pipes and the way in have their own walls
        else if (f[0] === 'house' && z > 43.5 && x > -27 && x < 18) { const q = [...f]; q[5] = x < -24.5 ? 1 : x > roomy[1][0] && x < roomy[1][1] ? 0.55 : 6.4; keep.push(q); }     // the storeroom stands behind two of them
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
    { const x0 = TX + 6.2 * Math.sin(-TR * RAD), z0 = TZ - 6.2 * Math.cos(TR * RAD), dx = QX - x0, dz = QZ + 0.5 - z0, L = Math.hypot(dx, dz), h = 1.0; w.add(U2.chain({ len: L, sag: h - 0.1 }), x0, z0, Math.atan2(-dx, -dz) / RAD, h); w.blocker([0.8, 1.2, 5], [x0 + dx * 0.07, 0.6, z0 + dz * 0.07], Math.atan2(-dx, -dz) / RAD); w.blocker([0.8, 1.2, 4], [QX - dx * 0.055, 0.6, QZ - dz * 0.055], Math.atan2(-dx, -dz) / RAD); }

'''.replace("const keep = [], roomy = { 1: [-14, 0.5] };","const keep = [];").replace("x > roomy[1][0] && x < roomy[1][1]","x > -14 && x < 0.5")+s[b:]
# ---- pipes in frame O
a=s.index("    // ---------- the wall of the pipes"); b=s.index("    // ---------- the way in from Calle Sierpes"); c=s.index("    // ---------- the Atarazanas: eight bays"); d=s.index("    // ---------- lamps that can be put out"); 
pipes,way,nave=s[a:b],s[b:c],s[c:d]
for q,z in (("w.box(","O.box("),("w.blocker(","O.blocker("),("w.point(","O.point("),("= w.add(g,","= O.add(g,"),("w.add(P.farol","O.add(P.farol")): pipes=pipes.replace(q,z)
def r1(t,a,b): 
    assert t.count(a)==1,(t.count(a),a); return t.replace(a,b)
pipes=r1(pipes,"glow.position.set(-55.2, 1.5, z);","{ const [gx, gz] = O.at(-55.2, z); glow.position.set(gx, 1.5, gz); }")
pipes=r1(pipes,"H.pipes.push({ z,","H.pipes.push({ at: O.at(-54.9, z),")
pipes=r1(pipes,"put('barro', [0.9, 0.16, 15], [-54.7, 0.0, 8.4]);","O.box('barro', [0.9, 0.16, 15], [-54.7, 0.0, 8.4], 0, { collide: false });")
way=way.replace("houseRow(w,","houseRow(E,").replace("stall(w,","stall(E,").replace("clutter(w,","clutter(E,")
for m in ("add","box","point"): way=way.replace("w.%s("%m,"E.%s("%m)
way=r1(way,"houseRow(E, -42, 43, -57, 43, 180,","houseRow(E, -42, 43, -52, 43, 180,")
way=r1(way,"    houseRow(E, -56.5, 42, -56.5, 17, 90, { depth: 2.2, seed: 77, lit: 0.25, lantern: false, floors: 2 });\n","")
way=r1(way,"E.add(P.palmera({ h: 7 }), -50, 20, 40); E.add(P.palmera({ h: 6 }), -33, 14.6, 200);","w.add(P.palmera({ h: 7 }), -44, 33, 40); w.add(P.palmera({ h: 6 }), -36.5, 14.6, 200);")
way=r1(way,"w.sign('El Arenal', -37.4, 3, 42.9,","w.sign('El Arenal', -30.8, 3, 58.38,")
way=way.replace("the way in from Calle Sierpes","the way in, by the foot of Calle Postigo del Carbón")
for m in ("ground","add","box","blocker","door"): nave=nave.replace("w.%s("%m,"N.%s("%m)
nave=nave.replace("wallRun(w,","wallRun(N,").replace("stall(w,","stall(N,").replace("clutter(w,","clutter(N,").replace("put(","nput(")
nave=r1(nave,"w.sign('Atarazanas', -26.8, 4.4, 20.2,","w.sign('Atarazanas', -26.8, 4.4, 20.2 + NZ,")
nave=r1(nave,"BAY = 5.5;\n","BAY = 5.5, nput = (mat, size, pos, rot = 0, o = {}) => N.box(mat, size, pos, rot, { collide: false, ...o });\n")
s=s[:a]+pipes+way+nave+s[d:]
R("lamp('n' + i, x, 2.5, z, {","lamp('n' + i, x, 2.5, z + NZ, {"); R("w.point('nave' + i, x, z);","w.point('nave' + i, x, z + NZ);")
# ---- yard: the quay is deeper than it was
R("[8.6, 7.6, 94], [11.8, 13.6, 0]])","[8.6, 7.6, 94], [11.8, 13.6, 0], [-23.4, 20.2, 8], [-13.2, 20.6, -6], [1.2, 20.8, 90], [11.6, 20.4, 4]])")
R("anchor(38.4, 8, -40);","anchor(38.4, 8, -40); anchor(-55, 8.6, 60); anchor(-86, 24, -20); pile(-82, 9.5, 10); crate(-79.2, 10.4, 1.2, 30); pile(-56, 17.5, 80); coil(-57.8, 5.4); coil(-66, 21);")
# ---- square
R("houseRow(w, 21.2, 39.6, 21.2, 33.4, 90, { depth: 3, seed: 85, lit: 0.2, lantern: false, floors: 2 }); wallRun(w, 18, 32.4, 21.2, 33.2, { h: 6, mat: 'ladrillo' });","")
R("w.ground('adoquin', 22, 8, 46, 40.6, 0.014);","w.ground('adoquin', 22, 8, 46, 40.6, 0.014); w.ground('adoquin', 18.6, 32, 22, 46, 0.012);")
# ---- chain
R("const ta = V(-42, 1.01, -0.8),","const ta = V(QX, 0.86, QZ - 0.6),")
# ---- far bank
R("far(-58, -9.6);","far(WEST - 1, -9.6);"); R("[108, 0.4, 4.2], [-4, WALK - 0.2, -48]","[152, 0.4, 4.2], [-26, WALK - 0.2, -48]"); R("[92, 0.55, 0.36], [-12, WALK + 0.27, -46.1]","[135, 0.55, 0.36], [-33.5, WALK + 0.27, -46.1]")
R("for (let i = 0; i < 15; i++) put('piedraHumeda', [1.3, 6.6, 0.7]","for (let i = -7; i < 15; i++) put('piedraHumeda', [1.3, 6.6, 0.7]")
R("-34.6, -49.1, 0, WALK);","-34.6, -49.1, 0, WALK); w.add(U.arcade({ bays: 7, span: 6.4, h: 5.6, kind: 'round', depth: 0.5, mat: 'ladrillo' }), -79.4, -49.1, 0, WALK);")
R("w.box('negro', [0.3, 11, 15], [-57.1, 2, -20], 0, { nav: false });","w.box('negro', [0.3, 11, 15], [WEST + 0.9, 2, -20], 0, { nav: false });"); R("-56.4, -20, 90, -2.2);","WEST + 1.6, -20, 90, -2.2);"); R("w.point('mar', -55, -20, YW);","w.point('mar', WEST + 3, -20, YW);")
R("[-14, 15.8], [44.4, 8]","[-14, 17.6], [44.4, 8]")
R("for (const [x, z] of [[-45, 22], [-30.6, 22], [-20.6, 24.6],","for (const [x, z] of [[-45, 22], [-30.6, 22], [-20.6, 24.6 + NZ], [-84, 12],")
R("[[-53, 40], [-48.5, 1.2], [-23.6, 30.6], [16.4, 30.4],","[[14.6, 51.4], [-50.6, 1.4], [-23.6, 30.6 + NZ], [16.4, 30.4 + NZ],")
R("w.pickup('tile', -50.8, 1.4,","w.pickup('tile', -80.4, 40.6,")
R("-26.75, 31.4, -90, 1.5)","-26.75, 31.4 + NZ, -90, 1.5)")
# ---- points under the nave
for n,x,z in (('nave',-28.6,25.8),('naveFin',20.6,25.8),('lagarto',-23.4,24.6),('escondite',-24.2,21.4),('almacenP',-6,30.2),('almacenD',-6,35.6),('escuro',-7.6,30.9)):
    R(f"w.point('{n}', {x}, {z},",f"w.point('{n}', {x}, {round(z+5.6,2)},")
R("w.zone('nave', AX0, AZ0 - 0.6, AX1, AZ1);","w.zone('nave', AX0, AZ0 - 0.6 + NZ, AX1, AZ1 + NZ);")
R("[[-27, 18.8, 19, 33.2], [-11.4, 32, -0.6, 40.4],","[[-27, 18.8 + NZ, 19, 33.2 + NZ], [-11.4, 32 + NZ, -0.6, 40.4 + NZ],")
R("w.point('start', -40, 40.4, null, 180);","E.point('start', -40, 40.4, null, 180);")
R("w.folk(6, -50, 18, -30, 38, { speed: 1 });","w.folk(6, -58, 18, -34, 46, { speed: 1 });")
# ---- river surface, column
R("n = 46, f = 90,","n = 64, f = 126,"); R("x: -57 + r() * 55,","x: WEST + 1 + r() * 99,"); R("if (o.x < -57) {","if (o.x < WEST + 1) {")
R("path = [V(-70, WALK, -47.6),","FAR = 45, path = [V(-70 - FAR, WALK, -47.6),"); R("const D = 14 + this.at * (L - 14);","const D = FAR + 14 + this.at * (L - FAR - 14);")
R("const hid = d < 13 || p.x < -56.5;","const hid = d < 13 || p.x < WEST + 2;"); R("litter.visible = this.lit.x > -55;","litter.visible = this.lit.x > WEST + 3;"); R("c.visible = dd > 13 && cc.x > -55;","c.visible = dd > 13 && cc.x > WEST + 3;")
open(P,'w').write(s)

# ---- chapter
P='/home/user/torchnep/llavise/js/chapters/ch11.js'; s=open(P).read()
if 'p.at[0], 0.6' not in s:
    for a,b in [
     ("stand(g, 'lagarto', 'lagarto', [-23.4, 25.2, -90]","stand(g, 'lagarto', 'lagarto', [-23.4, 30.8, -90]"),
     ("route: [[-12, 0, 25.4], [4, 0, 23.6], [19.4, 0, 25.8]]","route: [[-12, 0, 31], [4, 0, 29.2], [19.4, 0, 31.4]]"),
     ("[-30, 0, 25.2], { ...E","[-30, 0, 30.8], { ...E"),("[-31.6, 0, 26.6], { ...E","[-31.6, 0, 32.2], { ...E"),
     ("g.place([-25.4, 0, 25.4]","g.place([-25.4, 0, 31]"),
     ("V(-54.9, 0.6, p.z)","V(p.at[0], 0.6, p.at[1])"),
     ("g.shot([-38.2, 1.6, 36.8]","g.shot([-32.2, 1.6, 52.3]"),("madeja(g, [-38.8, 0, 41.2])","madeja(g, [-32.8, 0, 56.7])"),
     ("swap(-6.6, 25, -5, 24, 0); g.place([-10, 0, 29.8]","swap(-6.6, 30.6, -5, 29.6, 0); g.place([-10, 0, 35.4]"),("m.teleport(V(-3.6, 0, 30.8)","m.teleport(V(-3.6, 0, 36.4)"),
     ("g.shot([-9.4, 2, 27.6], [-5.8, 1.2, 31.6]","g.shot([-9.4, 2, 33.2], [-5.8, 1.2, 37.2]"),("V(-6, 0, 33.6)","V(-6, 0, 39.2)"),("V(-7, 0, 34.6)","V(-7, 0, 40.2)"),
     ("[-5.6, 34.4, 180]","[-5.6, 40, 180]"),("[-7.2, 35, 90]","[-7.2, 40.6, 90]"),("g.shot([-5.6, 1.9, 29.4], [-6.2, 1.1, 36]","g.shot([-5.6, 1.9, 35], [-6.2, 1.1, 41.6]"),
     ("g.shot([-8.6, 1.8, 28.4], [-5, 1.3, 32]","g.shot([-8.6, 1.8, 34], [-5, 1.3, 37.6]"),
     ("[-44, -20], [-62, -20], [-84, -20]]","[-44, -20], [-70, -20], [-112, -20]]")]:
        assert s.count(a)==1,(s.count(a),a); s=s.replace(a,b)
    a="'folk', [-20.6, 26.6, -90]"; assert s.count(a)==2; s=s.replace(a,"'folk', [-20.6, 32.2, -90]")
    open(P,'w').write(s)
