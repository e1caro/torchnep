B='/tmp/claude-0/s/125024575263/scratchpad/map/before/'
P='/home/user/torchnep/llavise/js/districts/banos.js'; s=open(B+'banos.js').read()
def R(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a[:90]); s=s.replace(a,b)
i=s.index('// Everything is roofed'); 
s=s[:i]+'''// On the plan of Seville (assets/map/banos.json, moved 2.9 m north: map z = level z + 2.9) the way in is the real street, and the halls lie
// under the streets they are signed with:
//   Calle Baños at the corner of Calle Jesús de la Vera-Cruz, with the round end of Calle Juan Carrero Rodríguez (z 50..85, paved at y 2.52)
//   the door of the Baños de la Reina Mora, where the map has them (z 50), and the stair down to the zaguán
//   sala primera and rotonda = Calle Baños, from Calle Miguel Cid (z 26) up to Calle San Vicente (z -30)
//   galería de los cántaros = Calle García Ramos · covachas = the crossing of Baños and San Vicente · sala larga = Calle San Vicente
//   the Giganta's stair comes up at Calle Miguel Cid again (z 26). Aljibe, levante and the last hall are under the blocks between.
'''+s[i:]
R("Everything is roofed, so","Everything past that door is roofed, so")
R("import { stall } from './lib.js';","import { stall } from './lib.js';\nimport { loadMap, buildReal, closeStreet } from './real.js';")
R("export default {\n","""// ---------- the street above the door, from the plan ----------
const MZ = -2.9, UP = 2.52;       // level z = map z + MZ; the street is paved at y UP
/** The world builder raised by dy (and moved by dz): what buildReal lays at y 0 comes out up there. */
function raised(w, dz, dy) {
  const f = Object.create(w), at = p => [p[0], p[1] + dy, p[2] + dz];
  f.add = (p, x = 0, z = 0, r = 0, y = 0) => w.add(p, x, z + dz, r, y + dy); f.box = (m, s, p, r = 0, o) => w.box(m, s, at(p), r, o); f.blocker = (s, p, r = 0, o) => w.blocker(s, at(p), r, o);
  f.sign = (t, x, y, z, r = 0, o) => w.sign(t, x, y + dy, z + dz, r, o); f.dyn = (p, x, z, r = 0, y = 0, o) => w.dyn(p, x, z + dz, r, y + dy, o); f.pickup = (k, x, z, y = 0, o) => w.pickup(k, x, z + dz, y + dy, o); f.lamp = (p, o) => w.lamp(at(p), o); f.point = (n, x, z, yaw = 0) => w.point(n, x, z + dz, dy, yaw);
  return f;
}
/** A polygon cut to the rectangle x0..x1, z0..z1. */
function clip(ring, x0, z0, x1, z1) {
  for (const [k, v, s] of [[0, x0, 1], [0, x1, -1], [1, z0, 1], [1, z1, -1]]) { const out = []; ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length], a = (p[k] - v) * s, b = (q[k] - v) * s; if (a >= 0) out.push(p); if (a * b < 0) { const t = a / (a - b); out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); } }); ring = out; }
  return ring;
}
function street(w, map) {
  const { K, P } = w, S = raised(w, MZ, UP), X0 = -13.4, Z0 = 53, X1 = 23, Z1 = 88.2, cells = [];
  for (const [a, b, c, d] of map.cells) { const q = [Math.max(a, X0 - 1), Math.max(b, Z0), Math.min(c, X1 + 1), Math.min(d, Z1)]; if (q[2] > q[0] && q[3] > q[1]) cells.push(q); }
  const fronts = map.fronts.filter(([k, x, z]) => x > -13.4 && x < X1 && z > Z0 && !(k === 'house' && x < -2 && z > 56 && z < 57)).map(f => f[1] < 23 && f[1] > 21.5 && f[0] === 'house' ? [...f] : f);
  buildReal(S, { ...map, at: [0, 0], floor: [clip(map.floor[0], X0, Z0, X1, Z1)], cells, fronts, buildings: [], streets: [], signs: [] }, { lit: 0.35, hero: [[0, 60, 12]], signs: false, gutter: null, trees: false });
  closeStreet(S, X0, 79.8, 11, 90, 5, 0.3); closeStreet(S, X1, 82.9, 3.6, -90, 7, 0.3);
  // the little round end of Juan Carrero Rodríguez is cut where the baths begin
  S.box('cal', [6.4, 4, 0.4], [20, 2, Z0 + 0.1]); S.box('almagra', [6.4, 1, 0.46], [20, 0.5, Z0 + 0.1], 0, { collide: false }); S.blocker([6.4, 9, 0.4], [20, 4.5, Z0 + 0.1]);
  // the front of the baths, across the street
  masonry(w, -2.6, 50.5, 6.9, 50.5, 11, { t: 0.4, mat: 'cal', trim: 'albero', holes: [{ c: 2.6, w: 1.5, y0: UP, sp: 4.95, flat: true }] });
  for (const [x, l] of [[-1.72, 1.5], [3.9, 5.7]]) { S.box('azulejoB', [l, 1.2, 0.06], [x, 0.6, 53.63], 0, { collide: false }); S.box('albero', [l, 0.12, 0.12], [x, 1.26, 53.64], 0, { collide: false }); }
  S.box('albero', [9.7, 0.3, 0.7], [2.15, 4.6, 53.5], 0, { collide: false }); S.box('albero', [9.7, 0.35, 0.8], [2.15, 8.4, 53.5], 0, { collide: false }); S.add(K.window({ lit: true, seed: 5 }), 4.2, 53.62, 0, 1.6); for (const x of [0, 4.2]) S.add(K.window({ lit: x > 0, seed: 7 + x }), x, 53.62, 0, 5.3);
  S.sign('Baños de la Reina Mora', 0, 3.3, 53.66, 0, { w: 1.5, h: 0.5 }); S.sign('Calle Baños', -1.98, 2.75, 60.6, 90); S.sign('Calle Jesús de la Vera-Cruz', -4.4, 2.75, 77.8, 0, { w: 1.1, h: 0.4 }); S.sign('Calle Teodosio', 4.6, 2.75, 84.6, 180); S.sign('Calle Juan Carrero Rodríguez', 3.7, 2.75, 56.74, 180, { w: 1.1, h: 0.4 });
  S.add(P.farol({ kind: 'wall' }), -1.55, 53.62, 0, 2.7); S.add(P.farol({ kind: 'post' }), -3.6, 83.2, 0); S.add(P.farol({ kind: 'post' }), 18.6, 60, 0); S.add(P.naranjo({ seed: 44, h: 4.4 }), 19.6, 56.6, 30);
  S.add(P.maceta({ kind: 'floor', seed: 3 }), 1.4, 54.1); S.add(P.maceta({ kind: 'floor', seed: 6 }), 5.9, 54.2); S.pickup('duende', 20.6, 58.6); S.pickup('orange', 18.4, 57.2);
  // the vault of roots over it, and dark stone all round
  w.add(w.U.rootsCeiling({ w: 52, d: 50, y: 18, seed: 23, grates: 2 }), 5, 68, 0); w.shaft([5, 17.4, 68], { r: 0.9 });
  for (const [sx, sy, sz, x, y, z] of [[1.4, 22, 46, -21, 11, 68], [1.4, 22, 46, 30, 11, 68], [52, 22, 1.4, 5, 11, 91], [19, 22, 1, -11.5, 11, 45.2], [28, 22, 1, 16, 11, 45.2], [4.2, 15, 1, 0, 14, 45.2]]) w.box('piedraHumeda', [sx, sy, sz], [x, y, z], 0, { nav: false });
  S.point('start', 0.1, 79.4, 180); S.point('boca', 0, 55.4, 180);
}

export default {
""")
R("  build(w) {\n","  async build(w) {\n    const map = await loadMap('banos');\n")
R("    // ===== Zaguán: dry,","    street(w, map);\n\n    // ===== Zaguán: dry,")
R("masonry(w, -1.8, 50, 1.8, 50, 6, q);","masonry(w, -1.8, 50, 1.8, 50, 6, { ...q, holes: [{ c: 1.8, w: 1.4, y0: UP, sp: UP + 2.4, flat: true }] });")
R("pt('start', 0, 41.6, 180); pt('zaguan',","pt('dentro', 0, 41.6, 180); pt('zaguan',")
R("w.sign('Baños de Doña María', -2.6, 2.1, 29.98, 0);","w.sign('Baños de Doña María', -2.6, 2.1, 29.98, 0);\n    // the streets these halls lie under\n    w.sign('Calle Baños', 2.7, 2.5, 2.04, 180); w.sign('Calle García Ramos', -42.97, 2.0, -31, 90, { w: 0.9, h: 0.34 }); w.sign('Calle San Vicente', 18.38, 2.0, -27, -90, { w: 0.9, h: 0.34 }); w.sign('Calle San Vicente', 51.24, 2.5, -27.2, 90, { w: 0.9, h: 0.34 }); w.sign('Calle Miguel Cid', 53.4, 7.2, 25.96, 180, { w: 0.9, h: 0.34 });")
R("w.handles = { tape:","w.handles = { map, tape:")
open(P,'w').write(s)
P='/home/user/torchnep/llavise/js/chapters/ch05.js'; s=open(P).read()
if "'boca'" not in s:
    a="setup(g) { madeja(g, [1.3, 0, 40.8]); },\n      async run(g) {\n"
    R(a,"setup(g) { madeja(g, [1.1, 2.52, 75.4]); },\n      async run(g) {\n        // down the real Calle Baños to the door, which shuts behind them\n        const calle = g.door('calle'); calle.unlock(); calle.open(true); g.objective('Baja a los Baños', 'boca'); await g.reach('boca', { r: 1.8 }); g.objective(null);\n")
    R("        await g.cine(async () => { g.shot([2.9, 1.7, 36.6]","        await g.cine(async () => { await g.fadeOut(0.4); const m = g.actor('madeja'); m.stop(); g.place('dentro'); m.teleport(g.pt([1.3, 0, 40.8])); calle.close(false); calle.lock(); g.fadeIn(0.5).catch(() => {}); g.shot([2.9, 1.7, 36.6]")
    R("await g.say('llegada'); g.codex('banos'); });","await g.say('llegada'); g.codex('banos'); m.follow(g.player, FOLLOW); });")
    open(P,'w').write(s)
