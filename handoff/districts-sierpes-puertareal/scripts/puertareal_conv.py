R='/home/user/torchnep/llavise/'
B='/tmp/claude-0/s/125024575263/scratchpad/map/before/'
s=open(B+'puertareal.js',encoding='utf8').read()
def r(a,b,n=1):
    global s
    assert s.count(a)==n,(a[:90],s.count(a)); s=s.replace(a,b)
def line(key,new):
    global s
    L=s.split('\n'); k=[i for i,l in enumerate(L) if key in l]; assert len(k)==1,(key,len(k)); L[k[0]]=new; s='\n'.join(L)
i=s.index("import * as THREE"); s='''// La Puerta Real of Below, on its real plan (assets/map/puertareal.json): the greatest of the thirteen lost gates, where it stood until
// 1862, at the river end of Calle Alfonso XII. Midnight of the eve. The gate looks south, so north in the file is the river side.
//   Calle Alfonso XII, its real width, is the processional way (z 42 to -21), with the mouths of Redes, Bailén and Gravina -> a flight of
//   steps -> the Plaza de la Puerta Real is the esplanade, with Calle Goles along the city wall and Antonio Salado going off east -> the gate
//   (z -48). West of the square, where the college of San Laureano is, a terrace where Maese Pérez's organ grows out of the rock; the
//   block between Gravina and Bailén has fallen down, and is the yard one creeps through (neither is on any plan). Behind the gate, only
//   seen if it opens: Calle San Laureano, on its real line, tonight. The vault has one crack, and it shows sky.
'''+s[i:]
r("import { houseRow, vault, stall, clutter } from './lib.js';","import { houseRow, vault, clutter } from './lib.js';\nimport { loadMap, buildReal, framed } from './real.js';")
r("/** The Office's lantern on a pole.","""/** The part of a ring on the side of the line where d(p) >= 0. */
function clip(ring, d) { const out = []; ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length], a = d(p), b = d(q); if (a >= 0) out.push(p); if ((a < 0) !== (b < 0)) { const t = a / (a - b); out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); } }); return out; }
/** The world builder, dy metres higher up. */
function raised(w, dy) { const f = Object.create(w); f.add = (p, x = 0, z = 0, r = 0, y = 0) => w.add(p, x, z, r, y + dy); f.box = (m, s, p, r, o) => w.box(m, s, [p[0], p[1] + dy, p[2]], r, o); f.blocker = (s, p, r, o) => w.blocker(s, [p[0], p[1] + dy, p[2]], r, o); f.sign = (t, x, y, z, r, o) => w.sign(t, x, y + dy, z, r, o); return f; }
/** The Office's lantern on a pole.""")
r("  build(w) {","  async build(w) {")
r("    // ---------- the ground, three levels ----------\n    w.ground('adoquin', VX0, -22, VX1, VZ1, 0); w.ground('losa', -21, VZ0, VX1, -24.8, UP);","""    // ---------- the real streets, on two levels: the way below, the square, Goles and Antonio Salado above ----------
    const map = await loadMap('puertareal'), high = (x, z) => z < -24.8 || (x > 12 && z < -15), F = map.floor, K0 = Object.create(K); K0.house = o => K.house({ ...o, lit: 0, lantern: false });
    const low = Object.create(w), top = raised(w, UP); low.K = top.K = K0; const o = { lit: 0, styles: ['santacruz', 'santacruz', 'triana'], detail: 700, hero: [[1, 24, 16], [8, -36, 15]], trees: false };
    const rects = (x0, z0, x1, z1) => map.cells.map(c => [Math.max(c[0], x0), Math.max(c[1], z0), Math.min(c[2], x1), Math.min(c[3], z1)]).filter(c => c[2] > c[0] && c[3] > c[1]);
    const real = map.fronts.filter(([k, x, z]) => k !== 'wall' && !(x < -1 && z < -23.2) && x > -37.8), part = { ...map, buildings: [], streets: [] };
    buildReal(low, { ...part, floor: [clip(F[0], p => p[1] + 24.8), ...F.slice(1)], cells: [...rects(-99, -24.8, 12, 99), ...rects(12, -15, 99, 99)], fronts: real.filter(f => !high(f[1], f[2])), signs: map.signs.filter(q => !high(q[1], q[2])) }, o);
    buildReal(top, { ...part, floor: [clip(F[0], p => -24.8 - p[1])], cells: rects(-99, -99, 99, -24.8), fronts: real.filter(f => high(f[1], f[2])), signs: map.signs.filter(q => high(q[1], q[2]) && q[0] !== 'Calle Alfonso XII') }, { ...o, paving: 'losa' });
    buildReal(top, { ...part, floor: [clip(clip(clip(F[0], p => p[1] + 24.8), p => p[0] - 12), p => -15 - p[1])], cells: rects(12, -24.8, 99, -15), fronts: [], signs: [] }, { ...o, paving: 'losa' });
    w.sign('Calle Alfonso XII', 4.6, 2.75, 22, -93.5); w.sign('Plaza de la Puerta Real', 13.5, UP + 2.75, -27.38, 180); w.sign('Calle Goles', 20.42, UP + 2.75, -43.6, -88);
    w.box('piedraHumeda', [1.5, 9, 12], [-38.4, 4, -5]); w.box('piedraHumeda', [1.5, 9, 24], [-38.4, 4, 10]);
    /** What lies behind the gate keeps the numbers it was written in, z from the gate north, and is turned to the line of Calle San Laureano. */
    const lejos = framed(w, 0, -50, 12.6), L2 = (x, z) => lejos.at(x, z + 50); H.farYaw = 12.6 * Math.PI / 180; H.far = (x, z, y = UP) => { const [a, b] = L2(x, z); return new THREE.Vector3(a, y, b); };

    // ---------- the ground of our own ----------
    w.ground('losa', -21, VZ0, 3.9, -24.8, UP);""")
r("w.box('piedra', [59, 0.15 * (i + 1), 0.42], [8.5, 0.075 * (i + 1), -21.8 - 0.4 * i]);","w.box('piedra', [25.4, 0.15 * (i + 1), 0.42], [-8.4, 0.075 * (i + 1), -21.8 - 0.4 * i]);")
r("w.box('losa', [5.2, 0.05, 56], [0, 0.012, 6.5], 0, { collide: false }); for (const s of [-1, 1]) w.box('marmol', [0.28, 0.06, 56], [s * 2.75, 0.014, 6.5], 0, { collide: false });","w.box('losa', [3, 0.05, 56], [0, 0.012, 6.5], 0, { collide: false }); for (const s of [-1, 1]) w.box('marmol', [0.24, 0.06, 56], [s * 1.6, 0.014, 6.5], 0, { collide: false });")
r("[0.28, 0.06, 20], [-2.75, UP","[0.24, 0.06, 20], [-1.6, UP"); r("[0.28, 0.06, 20], [2.75, UP","[0.24, 0.06, 20], [1.6, UP")
r("for (const s of [-1, 1]) w.add(U.cityWall({ len: 27.4, h: 15, towers: 2 }), s * 24.6, -48.6, 0, s < 0 ? 0 : 0);","w.add(U.cityWall({ len: 27.4, h: 15, towers: 2 }), -24.6, -48.6, 0); w.add(U.cityWall({ len: 27.4, h: 15, towers: 2 }), 24.4, -51.7, 6);   // the east length runs along Calle Goles")
r("for (const s of [-1, 1]) w.box('piedraHumeda', [34, 34, 1.6], [s * 21.2, 15, -51]);","w.box('piedraHumeda', [34, 34, 1.6], [-21.2, 15, -51]); w.box('piedraHumeda', [36, 34, 1.6], [22, 15, -54], 6);")
r("[x0 === x1 ? 1.5 : 78, VY + 5, x0 === x1 ? VZ1 - VZ0 + 2 : 1.5], [(x0 + x1) / 2, VY / 2, (z0 + z1) / 2]","[x0 === x1 ? 1.5 : 78, VY + 5, x0 === x1 ? VZ1 - VZ0 + 12 : 1.5], [(x0 + x1) / 2, VY / 2, (z0 + z1) / 2 - (x0 === x1 ? 5 : 0)]")
r("w.add(U.herculesColumns({ h: 13, gap: 13 }), 0, 24, 0);","w.add(U.herculesColumns({ h: 13, gap: 13 }), 0, -29.2, 0, UP);")
r("for (const z of [18, 8, -2, -12]) for (const s of [-1, 1]) w.add(U2.banner({ h: 5.4 }), s * 7.2, z, s * -90);","for (const [x, z] of [[-3.1, 18], [4, 18], [-4.4, 8.4], [3.3, 8], [2.6, -2], [-5.4, -4.4], [-6.2, -12], [2.6, -12]]) w.add(U2.banner({ h: 5.4 }), x, z, x < 0 ? 90 : -90);")
r("H.ranks.push(w.add(oficio(w, frio), s * 5.6, 14 - i * 5, 0).lights[0]);","H.ranks.push(w.add(oficio(w, frio), s < 0 ? -3 : 2.7, 14 - i * 5, 0).lights[0]);")
r("[[-6.4, -29], [6.4, -29], [-6.4, -37], [16, -36], [16, -42]]","[[-7.6, -33.4], [8.6, -35.2], [-6.4, -37], [16, -36], [16, -42]]")
r("w.add(glass(U2.checkpoint()), 6.6, 19.5, 180)","w.add(glass(U2.checkpoint()), 3, 19.5, 180)")
r("[2, 9.4, -27.6]","[2, 9.8, -28.9]")
line("clutter(w, -22.5, 6, { n: 4,","    clutter(w, -22.5, 6, { n: 4, kinds: ['caja', 'barril'], seed: 3 }); clutter(w, -14.6, -1, { n: 3, kinds: ['caja', 'cesta'], seed: 6 }); clutter(w, 20.5, 28.6, { n: 4, r: 0.8, kinds: ['caja', 'cantaro', 'cesta'], seed: 9 });")
line("const o = { lit: 0, lantern: false }; houseRow(","")
line("w.add(K.arquillo({ span: 5.8,","")
r("[[-12, 30, 'post2'], [12, 30, 'post2'], [-14, 16, 'post'], [15, 14, 'post2'], [-12, 0, 'post'], [15, -1, 'post2'], [15, -16, 'post'], [-25, 22, 'post'], [26, 22, 'post'], [27, -30, 'post2'], [30, -42, 'post2'], [-10.4, 37, 'post'], [9, 37, 'post']]","[[-2.4, 34.2, 'post'], [6.1, 33.4, 'post'], [-3.2, 16.6, 'post'], [3.4, 10.6, 'post'], [2.6, -4.6, 'post'], [-5.9, -8.4, 'post'], [2.7, -14.6, 'post'], [-17, 1.4, 'post'], [-29, 14.4, 'post'], [18.4, -29.4, 'post2'], [19, -43, 'post2'], [30, -47.6, 'post'], [30, -26, 'post'], [15, 30.2, 'post']]")
line("for (const [k, x, z, a, s] of [['perdidos', 13.6","    for (const [k, x, z, a, s] of [['perdidos', 9.2, 29.5, -90, 3], ['fruta', 17.4, 28.3, 0, 4], ['antiguedades', 18.6, -38.4, -90, 5], ['llaves', -20.8, 9.4, -143, 6], ['ceramica', -28, 14.9, -143, 7]]) { const h = w.add(glass(P.puesto({ kind: k, seed: s })), x, z, a, z < -25 ? UP : 0); for (const l of h.lights) { l.k = l.intensity; l.intensity = 0; H.city.push(l); } }")
line("w.add(P.toldoCalle?.({ len: 12,","    w.add(P.toldoCalle?.({ len: 10, width: 3.4, y: 5.2 }), 15, 29.2, 90);")
r("[[16.4, 20.5, 200], [17.3, 21, 160], [-16.6, 20, 40], [-10, 12.4, 90], [11.4, 10.6, -90]]","[[11.6, 30.2, 200], [12.4, 28.4, 160], [-2.4, 36.4, 40], [-5.6, -6, 90], [2.5, -8.6, -90]]")
r("[[-9.4, 26], [10.6, 27.5], [-13, 9], [20.5, 14]]","[[-2.7, 26.2], [6.6, 28.6], [-11.6, 4.2], [2.9, 1.6]]")
a=s.index("w.ground('losa', -3.6, -53, 3.6, -46, UP); w.ground('adoquin'"); b=s.index("    // ---------- things to find")
s=s[:a]+"""w.ground('losa', -3.6, -53, 3.6, -46, UP);
    { const w0 = w, w = Object.create(w0); w.add = (p, x = 0, z = 0, r2 = 0, y = 0) => lejos.add(p, x, z + 50, r2, y); w.ground = (m, a, b, c, d, y) => lejos.ground(m, a, b + 50, c, d + 50, y); w.blocker = (q, p, r2, o2) => lejos.blocker(q, [p[0], p[1], p[2] + 50], r2, o2);
      w.ground('adoquin', -9.5, -98, 9.5, -51.4, UP - 0.004); for (const s of [-1, 1]) w.blocker([6.2, 8, 1.4], [s * 6.6, UP + 4, -52.9]);
      const up = Object.create(w); up.add = (p, x, z, r2) => w.add(p, x, z, r2, UP); houseRow(up, -8, -53.4, -8, -95, 90, { seed: 21, lit: 0.45, floors: 3, style: 'santacruz' }); houseRow(up, 8, -95, 8, -53.4, -90, { seed: 25, lit: 0.45, floors: 3, style: 'santacruz' }); houseRow(up, -9, -95, 9, -95, 0, { seed: 29, lit: 0.5, floors: 2 });
      H.arriba = []; for (const [x, z] of [[-5.6, -59], [5.6, -66], [-5.6, -75], [5.6, -86]]) for (const l of w.add(P.farol({ kind: 'post2' }), x, z, 0, UP).lights) { l.k = l.intensity; H.arriba.push(l); }
      w.add(U.giralda({ h: 58 }), 5, -118, 0); w.add(P.moto({}), -5.9, -64, 80, UP); w.add(P.tapaNo8do({}), 1.4, -62, 0, UP + 0.014); w.add(P.naranjo({ seed: 71, h: 4.4 }), 5.4, -76, 0, UP); w.add(P.naranjo({ seed: 72, h: 4.8 }), -5.4, -84, 0, UP); }

"""+s[b:]
s=s.replace("{ const w0 = w, w = Object.create(w0); w.add","{ const far = Object.create(w); far.add")
a=s.index("far.add = (p, x = 0"); b=s.index("    // ---------- things to find"); t=s[a:b]
for x in ["w.ground = (m,","w.blocker = (q,","w.ground('adoquin'","w.blocker([6.2","Object.create(w); up","=> w.add(p, x, z, r2, UP)","of w.add(P.farol","w.add(U.giralda","w.add(P.moto","w.add(P.tapaNo8do","w.add(P.naranjo({ seed: 71","w.add(P.naranjo({ seed: 72"]:
    assert t.count(x)==1,(x,t.count(x)); t=t.replace(x,x.replace('w.','far.',1) if 'Object.create' not in x else "Object.create(far); up")
s=s[:a]+t+s[b:]
r("w.pickup('tile', 29.5, -46, UP,","w.pickup('tile', 34.2, -49.6, UP,")
r("[[-29.5, 34, null], [28.8, 34, null], [28, -13, null], [-13.5, -20, null], [19.5, -45, UP], [-22.6, -47.4, TERR], [-35.6, 1, null], [25, 12, null]]","[[22.8, 29.4, 0], [-34.6, 20, 0], [34.4, -24.4, UP], [-13.5, -18.6, 0], [18.6, -45.4, UP], [-22.6, -47.4, TERR], [-35.6, 1, 0], [5.2, 40.4, 0]]")
r("[[-13, 27], [12.2, 23.4], [-21.8, 4.4], [-26, 2], [-18.6, -4.6], [22, -6]]","[[-2.3, 38? 35.4], [11.2, 30.4], [-21.8, 4.4], [-26, 2], [-18.6, -4.6], [-15.4, -14]]".replace('38? ',''))
r("w.folk(6, -27, 8, -9, 34, { speed: 0.7 }); w.folk(6, 9, -8, 27, 34, { speed: 0.7 });","w.folk(4, -2, 25, 5, 37, { speed: 0.7 }); w.folk(5, 8, 28, 22, 30, { speed: 0.7 });")
r("pt('ortiz', 3.4, 17.6, 0, -120); pt('benitez', 4.6, 16.2, 0, -100);","pt('ortiz', 1.8, 17.2, 0, -120); pt('benitez', 3.1, 16, 0, -100);")
r("pt('tieso', -10.8, 21, 0, 110); pt('remedios', -12.2, 18.4, 0, 90); pt('nino', -11.4, 15.6, 0, 90); pt('seno', -9.6, 28.6, 0, 100); pt('paqui', 11.2, 23, 0, -110); pt('lagarto', 10.6, 13.4, 0, -90); pt('giganta', 13.4, 5, 0, -90); pt('mateo', -13.4, 4.4, 0, 100);","pt('tieso', -2.3, 27.6, 0, 100); pt('remedios', -2.3, 24.6, 0, 90); pt('nino', -2.4, 20.4, 0, 90); pt('seno', -2.2, 32.4, 0, 100); pt('paqui', 6.3, 29.6, 0, -90); pt('lagarto', 4, 23.4, 0, -90); pt('giganta', -7.8, 0.9, 0, 80); pt('mateo', -14, 3.2, 0, 80);")
r("pt('rocio', -11.6, 25.4, 0, 100); pt('custodio', 16.6, 9.4, 0, -100); pt('angustias', 11.8, 17.6, 0, -90);","pt('rocio', -2.3, 30, 0, 95); pt('custodio', 2.5, 3.8, 0, -100); pt('angustias', 3.7, 13.4, 0, -90);")
r("pt('orgPie', -12.5, 6.4, 0, -110);","pt('orgPie', -11.6, 1.8, 0, -100);")
r("pt('umbral', 0, -52.6, UP, 180); pt('calle', 0, -60, UP, 180); pt('calleFin', 0, -84, UP, 180); pt('pareja', 1.4, -82, UP, 0);","for (const [n, x, z, yaw] of [['umbral', 0, -52.6, 180], ['calle', 0, -60, 180], ['calleFin', 0, -84, 180], ['pareja', 1.4, -82, 0]]) lejos.point(n, x, z + 50, UP, yaw);")
open(R+'js/districts/puertareal.js','w',encoding='utf8').write(s)
# ---- chapter
s=open(R+'js/chapters/ch12.js',encoding='utf8').read()
r("const CROWD = [[-9.8, 11], [-13.8, 15.2], [12.6, 15.8], [14.6, 11], [-10.6, 1], [11.4, 0.6]];","const CROWD = [[-3.6, 11.6], [-3.3, 15.4], [3.9, 13.8], [3.4, 6.4], [-8.9, 2.6], [2.6, 0.2]];")
r("g.pt([-9.4, 0, 22.6])","g.pt([-2.4, 0, 22.4])"); r("g.pt([9.8, 0, 20.4])","g.pt([4.3, 0, 26])")
r("new THREE.Vector3(s * 4.5, 0, z)","new THREE.Vector3(s < 0 ? -2.8 : 2.4, 0, z)")
r("at('camFilaL', -6, 1.4, -14);","at('camFilaL', -3.4, 1.4, -14);")
for n,x,y,z in [('calleCam','-2.2','UP + 1.75','-73.4'),('calleCam2','4.4','UP + 1.6','-72'),('calleL','-3.4','UP + 1','-64'),('cintaCam','0.8','UP + 1.6','-80.5'),('cintaL','0','UP + 0.9','-75.4')]:
    r(f"at('{n}', {x}, {y}, {z})",f"pts.{n} = far(g, {x}, {z}, {y})")
r("const WARM = 0xffb45e, H = g => g.world.handles,","const WARM = 0xffb45e, H = g => g.world.handles, far = (g, x, z, y = UP) => H(g).far(x, z, y), TH = 12.6 * PI / 180,   // far: a spot beyond the gate, in the street turned to Calle San Laureano's line; TH: that turn\n ")
r("luc.walkTo(g.pt([0, UP, -64]), { speed: 1.5 })","luc.walkTo(far(g, 0, -64), { speed: 1.5 })")
r("m.walkTo(g.pt([(k % 2 ? 1 : -1) * 1.2, UP, -61 + (k >> 1) * 2]), { speed: 1.4 })","m.walkTo(far(g, (k % 2 ? 1 : -1) * 1.2, -61 + (k >> 1) * 2), { speed: 1.4 })")
r("luc.teleport(g.pt([0.3, UP, -69.5]), PI);","luc.teleport(far(g, 0.3, -69.5), PI + TH);")
r("m.teleport(g.pt([(k % 2 ? 1 : -1) * (1.7 + (k % 3) * 0.4), UP, -67.4 + (k >> 1) * 2.1]), PI);","m.teleport(far(g, (k % 2 ? 1 : -1) * (1.7 + (k % 3) * 0.4), -67.4 + (k >> 1) * 2.1), PI + TH);")
r("men[0].teleport(g.pt([-3.2, UP, -65.6]), PI); men[1].teleport(g.pt([3, UP, -76.6]), PI * 0.7);","men[0].teleport(far(g, -3.2, -65.6), PI + TH); men[1].teleport(far(g, 3, -76.6), PI * 0.7 + TH);")
r("if (co) g.world.add(co, 0, -75.4, 0, UP);","if (co) { const q = far(g, 0, -75.4); g.world.add(co, q.x, q.z, 12.6, UP); }")
r("Object.assign(new THREE.Vector3(x, UP, -79.5), { yaw: 0 })","Object.assign(far(g, x, -79.5), { yaw: TH })")
r("a.walkTo(g.pt([k - 0.5, UP, -56]), { speed: 1.15 })","a.walkTo(far(g, k - 0.5, -56), { speed: 1.15 })")
r("g.sfx('rush', [-3, UP, -66]); await tween(g, 2.6, k => { mo.position.z = -90 + 44 * k; });","g.sfx('rush', far(g, -3, -66)); await tween(g, 2.6, k => { mo.position.copy(far(g, -3.1, -90 + 38 * k)); });")
r("g.shot([-0.6, UP + 2, -74], [0.4, UP + 1.6, -60], { fov: 42 });","g.shot(far(g, -0.6, -74, UP + 2), far(g, 0.4, -60, UP + 1.6), { fov: 42 });",2)
r("m.position.set(-3.1, UP, -90); m.rotation.y = 0;","m.position.copy(far(g, -3.1, -90)); m.rotation.y = TH;")
r("g.spawn('motorista', 'folk', [-3.1, UP, -90],","g.spawn('motorista', 'folk', far(g, -3.1, -90),")
r("g.player.teleport(g.pt([0, UP, -57.6]), 0); g.shot([1.5, UP + 1.6, -61.6], [0, UP + 1.8, -48], { fov: 44 });","g.player.teleport(far(g, 0, -57.6), TH); g.shot(far(g, 1.5, -61.6, UP + 1.6), [0, UP + 1.8, -48], { fov: 44 });")
open(R+'js/chapters/ch12.js','w',encoding='utf8').write(s)
p=R+'tools/map/places.py'; s=open(p,encoding='utf8').read(); assert "'puertareal'" not in s
add="""  # at: puts the middle of Alfonso XII on x = 0 and the real place of the gate at z = -48, where chapter 12 has it.
  'puertareal': dict(
    at=(2.2, -46),
    play=[(-9.5, -25.5, 10, 42), (3, 24, 24, 36), (-36, -5, -3, 26), (-22, -28, -3, -15),   # Alfonso XII; the mouths of Redes, Bailén, Gravina
          (-6, -50, 24, -24), (16, -34, 36, -20), (16, -57, 36, -42), (-38, -20, -9.5, 15)],   # the square, Antonio Salado, Goles, the fallen block
    cut=[(-17, -20, -10.3, 2.6), (-23, -20, -16.9, 5.4), (-30, -20, -22.9, 10), (-38, -20, -29.9, 14.6)],   # the block between Gravina and Bailén, fallen down
    void=[(-40, -60, -2.6, -24.9), (-40, -27, -20.9, -12), (-2.7, -60, 8.4, -47.9)],        # the organ's terrace on the site of San Laureano; the gate
    wall=[(8, -56, 37, -48.6)]),            # the city wall along Goles
"""
i=s.rindex('}'); s=s[:i]+add+s[i:]; open(p,'w',encoding='utf8').write(s)
