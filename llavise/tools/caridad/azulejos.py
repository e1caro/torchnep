# The scenes of the blue tile panels, the two saints of the side altars and the painted dome, in clay and grey light: cobalto.py turns the scenes into cobalt on white tin glaze.
#   blender -b --factory-startup -P azulejos.py -- <out folder> [height=900] [samples=40] [name,name|all]
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from talla import *
from huesos import fbm
import escena, gente
from gente import person
A = sys.argv[sys.argv.index('--') + 1:]
OUT, HP, SPP, WHICH = A[0], int(A[1]) if len(A) > 1 else 900, int(A[2]) if len(A) > 2 else 40, A[3].split(',') if len(A) > 3 and A[3] != 'all' else None
both = (-1, 1)
R_, M_, D_ = (.62, .62, .62), (.20, .20, .20), (.08, .08, .08)                  # light, middle and dark cloth


def scene(name, w, h, fn, colour=False):
    if WHICH and name not in WHICH: return
    global T, C, S, G, L, N
    start(int(HP * w / h), HP, SPP, view='Standard' if not colour else 'Filmic', look=None if not colour else 'Medium High Contrast'); gente._m.clear()
    C, S, G, L, N = mat('claro', (.70,) * 3, .8), mat('carne', (.55,) * 3, .7), mat('medio', (.34,) * 3, .7, noise=.2), mat('blanco', (.9,) * 3, .9), mat('oscuro', (.10,) * 3, .7)
    T = Taller(); fn(w, h); T.put()
    camera((0, h / 2, 30), (0, h / 2, 0), ortho=max(w, h))
    if not colour: world((1, 1, 1), .55); light('SUN', (-4, 6, 6), (0, 0, 0), 2.6, (1, 1, 1), .12)
    render(f'{OUT}/{name}.png')


def land(w, h, y0, hills=3, seed=1, tree=None, town=True, m=None):
    """Sky, far hills one behind another, a town, and the ground they stand on."""
    rg = np.random.default_rng(seed); sky = mat('cielo', (.93,) * 3, 1.); mesh('cielo', [[-w, -1, -9], [w, -1, -9], [w, h + 1, -9], [-w, h + 1, -9]], np.array([[0, 1, 2, 3]]), sky)
    for i in range(5):                                                          # long clouds
        x, y = rg.uniform(-w / 2, w / 2), h * rg.uniform(.70, .96)
        for k in range(6): T.add(G if k < 2 else C, *egg((x + (k - 2.5) * .19, y + rg.uniform(-.03, .03) + (.0 if k < 2 else .05), -8.5 + k * .02), (.24, .035 + .022 * (k % 3), .04)))
    for k in range(hills):
        x = np.linspace(-w * .6, w * .6, 90); y = y0 + h * (.26 - .075 * k) + h * .06 * np.sin(x * (1.7 + k) + rg.uniform(0, 6)) + h * .02 * np.sin(x * 5.3 + k); z = -8 + k * 1.2
        T.add((C, G, m or G)[min(k, 2)], np.concatenate([np.c_[x, y, 0 * x + z], np.c_[x, 0 * x - .5, 0 * x + z]]), np.array([[i + 90, i + 91, i + 1, i] for i in range(89)]))
        if town and k == 1:
            for i in range(9): a, b = rg.uniform(-w * .4, w * .4), rg.uniform(.10, .26); T.add(C if i % 2 else G, *cube((a, y0 + h * .20 + b / 2, z + .1), (.055, b / 2 + .1, .03))); i % 3 or T.add(G, *turn([(.07, 0), (0, .16)], (a, y0 + h * .20 + b + .1, z + .1), 8))
        for i in range(5 * k): a = rg.uniform(-w * .48, w * .48); b = np.interp(a, x, y); T.add(G, *egg((a, b + .05, z + .05), (.09, .12, .05)))
    X, Z = np.meshgrid(np.linspace(-w * .6, w * .6, 70), np.linspace(-5, 3, 40)); Y = y0 + .035 * np.sin(X * 5 + Z * 3) + .02 * np.sin(X * 11 - Z * 7) - np.maximum(0, Z) * .12; T.add(C, np.stack([X, Y, Z], -1).reshape(-1, 3), grid(40, 70)[:, ::-1])
    for i in range(16):                                                         # tufts
        c = V(rg.uniform(-w / 2, w / 2), y0 - .05, rg.uniform(.4, 1.6)); [T.add(N if j % 2 else G, *leaf(c, V((j - 2) * .3, 1, .2), V(0, 0, 1), rg.uniform(.10, .20), .018, .5, 1)) for j in range(5)]
    if tree:
        x = tree; T.add(G, *sweep([V(x, y0 - .1, -1.2), V(x + .05, y0 + .7, -1.2), V(x - .05 * np.sign(x), y0 + 1.5, -1.2), V(x - .25 * np.sign(x), y0 + 2.2, -1.2)], .075, 9, [1.4, 1, .8, .5]))
        for i in range(34): a, b = rg.uniform(0, 6.28), rg.uniform(0, 1) ** .5; T.add((G, N, C)[i % 3], *egg((x - .22 * np.sign(x) + math.cos(a) * b * .62, y0 + 2.25 + math.sin(a) * b * .46, -1.2 + rg.uniform(-.2, .3)), (.17, .12, .14)))


def clouds(y, w, n=9, z=.2, seed=3, k=.20):
    rg = np.random.default_rng(seed)
    for i in range(n): T.add(L, *egg(((i - (n - 1) / 2) * w / n + rg.uniform(-.04, .04), y + rg.uniform(-.06, .06), z + rg.uniform(-.15, .15)), V(1.15, .72, .8) * k * rg.uniform(.75, 1.2)))


def rays(o, r0, r1, n=30, m=None):
    for i in range(n): a = i * 2 * math.pi / n; e = V(math.cos(a), math.sin(a), 0); T.add(m or G, *sweep([o + e * r0, o + e * (r1 if i % 2 else (r0 + r1) / 2)], .012, 5, [1, .4]))


def virtue(fig, yaw, robe, mantle, extra):
    def f(w, h):
        mesh('cielo', [[-w, -1, -4], [w, -1, -4], [w, h + 1, -4], [-w, h + 1, -4]], np.array([[0, 1, 2, 3]]), mat('cielo', (.93,) * 3, 1.))
        s = h / 2.55; b = V(0, h * .13, 0); rays(V(0, b[1] + 1.52 * s, -1.6), .34 * s, .80 * s); person(fig, b, yaw, s * 1.05, robe=robe, mantle=mantle); clouds(b[1] - .02, w * .95, 11, .3, 3, .17 * s); clouds(h * .05, w * 1.05, 9, .5, 5, .19 * s); clouds(h * .95, w * 1.1, 7, -2, 8, .13 * s)
        for q in both: cherub(T, S, (q * w * .33, h * .84, -.6), .20 * s, rot((0, 0, 1), -q * 18), S, N)
        extra(b, s)
    return f
def f_fe(b, s): X = lambda *a: b + V(*a) * s * 1.05; T.add(N, *sweep([X(-.36, .70, .24), X(-.34, 2.02, .22)], .026 * s, 8)); T.add(N, *sweep([X(-.57, 1.68, .22), X(-.12, 1.68, .22)], .024 * s, 8)); T.add(G, *turn(np.array([(.0, 0), (.06, .01), (.014, .05), (.014, .11), (.06, .16), (.062, .24), (0, .2)]) * s, X(.12, 1.15, .31), 20))
def f_es(b, s): a = b + V(.44, .62, .30) * s; T.add(N, *sweep([a + V(0, .72 * s, 0), a], .026 * s, 8)); T.add(N, *sweep([a + V(math.sin(t) * .28, .26 - math.cos(t) * .28, 0) * s for t in np.linspace(-1.35, 1.35, 24)], .030 * s, 8)); T.add(N, *sweep([a + V(-.18, .60, 0) * s, a + V(.18, .60, 0) * s], .022 * s, 8)); [T.add(N, *leaf(a + V(q * .27, .20, 0) * s, V(q * .4, 1, 0), V(0, 0, 1), .14 * s, .05 * s, .2, 1)) for q in both]
def f_ca(b, s): child(T, S, N, b + V(.25, 1.0, .30) * s, .62 * s, -50, (.9, .5)); child(T, S, N, b + V(-.55, .06, .42) * s, .86 * s, 34, (.2, 1.)); child(T, S, N, b + V(.60, .06, .42) * s, .84 * s, -36, (1., .3)); child(T, S, N, b + V(-.22, .04, .62) * s, .66 * s, 12, (.6, .6)); rays(b + V(0, 1.95, -.5) * s, .02, .16 * s, 16, N)


def helmet(q, s, plume=True):
    T.add(G, *turn(np.array([(.135, 0), (.14, .05), (.12, .11), (.07, .155), (0, .17)]) * s, q, 28))
    if plume: [T.add(L, *leaf(q + V(0, .13 * s, 0), V(-.30 + i * .12, 1, -.2), V(0, .3, 1), .32 * s, .06 * s, .8, 1)) for i in range(6)]


def armour(b, s):
    q = lambda y, z=0., x=0.: b + V(x, y, z) * s; T.add(G, *egg(q(1.27, .03), V(.215, .27, .175) * s)); T.add(C, *egg(q(1.30, .10), V(.17, .20, .135) * s)); T.add(G, *turn(np.array([(.20, 0), (.185, .05), (.19, .11), (.165, .16)]) * s, q(1.0, .02), 32))
    for k in range(3):
        for i in range(14): a = i * 2 * math.pi / 14 + k * .22; e = V(math.cos(a), 0, math.sin(a)); T.add((G, L, N)[k], *leaf(q(1.02 - k * .035, .02) + e * (.185 - .015 * k) * s, V(0, -1, 0) + e * .32, e, (.27 + .06 * k) * s, .055 * s, .12, 1))
    for h in both: T.add(G, *egg(q(1.42, .02, h * .235), V(.085, .10, .10) * s)); T.add(G, *egg(q(.30, .06, h * .105), V(.072, .22, .082) * s)); T.add(G, *egg(q(.52, .10, h * .105), V(.062, .06, .06) * s))


def jorge(w, h):
    s = h / 2.75; b = V(-.10, h * .16, .2); land(w, h, h * .12, 3, 4, w * .36); person('sanjorge', b, 6, s, robe=(.12,) * 3, mantle=(.5,) * 3); armour(b, s); helmet(b + V(0, 1.665, .02) * s, s)
    T.add(N, *sweep([b + V(-.52, 2.36, .30) * s, b + V(-.08, .02, .62) * s], .020 * s, 8)); T.add(N, *leaf(b + V(-.52, 2.34, .30) * s, V(-.18, 1, 0), V(0, 0, 1), .20 * s, .05 * s, .1, 1))
    P = [b + V(.66 * math.cos(t) - .02, .10 + .10 * math.sin(t * 2.3), .52 + .16 * math.sin(t)) * s for t in np.linspace(-.4, 6.6, 70)]; T.add(N, *sweep(P, .10 * s, 12, np.interp(np.linspace(0, 1, 70), [0, .3, .75, 1], [.12, .9, 1.1, .8]))); T.add(N, *egg(P[-1] + V(.09, .06, .05) * s, V(.17, .10, .11) * s)); wing(T, G, P[34] + V(0, .05, 0), .46 * s, -1); wing(T, G, P[30], .40 * s, 1)


def santiago(w, h):
    s = h / 2.75; b = V(.02, h * .16, .2); land(w, h, h * .12, 3, 9, -w * .38); person('andando', b, 6, s, robe=R_, mantle=M_)
    T.add(N, *turn(np.array([(.30, 0), (.29, .015), (.14, .03), (.13, .13), (0, .17)]) * s, b + V(-.0, 1.70, .02) * s, 36)); shell(T, L, b + V(0, 1.745, .165) * s, .05 * s, 5)      # hat and scallop
    T.add(N, *sweep([b + V(-.45, 2.45, .34) * s, b + V(-.40, .0, .40) * s], .020 * s, 8)); X, Y = np.meshgrid(np.linspace(0, 1, 40), np.linspace(0, 1, 16), indexing='ij'); fl = np.stack([-.44 + X * .80, 2.40 - Y * .42 - X * .10 + .02 * np.sin(X * 9), .34 + .06 * np.sin(X * 8 + Y)], -1).reshape(-1, 3) * s + b; T.add(L, fl, grid(40, 16)); [T.add(N, *cube(b + V(-.02, 2.16, .43) * s, V(*k) * s)) for k in ((.13, .018, .012), (.018, .15, .012))]
    T.add(G, *egg(b + V(.30, .84, .26) * s, V(.055, .10, .05) * s))


def abraham(w, h):
    s = h / 2.75; land(w, h, h * .12, 3, 12, -w * .37); b = V(-.30, h * .16, 0); person('andando', b, 40, s, robe=R_, mantle=M_); T.add(N, *sweep([b + V(-.12, 1.42, .52) * s, b + V(-.02, 1.92, .60) * s], .022 * s, 6, [1, .5]))
    a = V(.42, h * .15, .28); [T.add(C, *cube(a + V((i % 2 - .5) * .34, .09 + (i // 2) * .16, 0) * s, V(.165, .075, .24) * s, rot((0, 1, 0), i * 3))) for i in range(6)]; [T.add(N, *sweep([a + V(-.36, .54 + .05 * (i % 2), -.18 + i * .09) * s, a + V(.36, .54 + .05 * (i % 2), -.16 + i * .09) * s], .034 * s, 7)) for i in range(5)]
    person('rodillas', a + V(.02, .58, .02) * s, -78, s * .72, robe=(.8,) * 3, mantle=(.6,) * 3); clouds(h * .88, w * .6, 6, -.6, 2, .15); v = V(w * .20, h * .80, -.4); cherub(T, S, v, .24, rot((0, 0, 1), 16), S, N); T.add(S, *sweep([v + V(-.1, -.12, .1), v + V(-.3, -.2, .15), v + V(-.52, -.12, .2)], .045, 8, [1.2, 1, .7]))
    r = V(w * .40, h * .13, .9); T.add(L, *egg(r + V(0, .22, 0) * s, V(.22, .13, .12) * s)); T.add(L, *egg(r + V(-.24, .34, .04) * s, V(.08, .07, .06) * s)); [T.add(N, *sweep([r + V(x, .16, .04) * s, r + V(x, -.02, .05) * s], .022 * s, 6)) for x in (-.14, .14)]; [T.add(N, *sweep([r + V(-.22, .40, .06) * s + V(math.cos(t) * .07, math.sin(t) * .07, .02 * t) * s * (1 - t * .1) for t in np.linspace(0, 5, 16)], .016 * s, 6)) for _ in (0,)]


def moises(w, h):
    s = h / 2.75; land(w, h, h * .12, 3, 21, w * .40); b = V(-.32, h * .16, 0); person('andando', b, 34, s, robe=R_, mantle=M_); T.add(N, *sweep([b + V(-.22, 1.18, .52) * s, b + V(.52, 2.02, .40) * s], .020 * s, 7)); [T.add(L, *leaf(b + V(q * .05, 1.72, .12) * s, V(q * .35, 1, 0), V(0, 0, 1), .26 * s, .022 * s, .1, 1)) for q in both]
    rg = np.random.default_rng(3); [T.add(G if i % 3 else N, *egg(V(.62 + rg.uniform(-.24, .26), h * .13 + i * .085 * s, -.5 + rg.uniform(-.2, .2)), V(.26, .17, .22) * s * rg.uniform(.7, 1.1), rot((0, 0, 1), rg.uniform(-30, 30)))) for i in range(17)]
    for i in range(7): x = .44 + i * .028; T.add(L, *sweep([V(x, h * .44, -.12), V(x - .06, h * .40, .10), V(x - .10 - .02 * i, h * .14, .30 + .03 * i)], .020 * s, 6, [.7, 1, 1.4]))
    person('rodillas', V(.34, h * .13, .75), -58, s * .84, robe=(.75,) * 3, mantle=(.45,) * 3); T.add(N, *turn(np.array([(.0, 0), (.09, .0), (.12, .10), (.07, .22), (.09, .27), (0, .25)]) * s, V(.02, h * .12, 1.05), 20))


def david(w, h):
    s = h / 2.75; land(w, h, h * .12, 3, 33, w * .38); b = V(-.06, h * .17, .1); person('juan', b, 10, s, robe=(.72,) * 3, mantle=M_); T.add(L, *sweep([b + V(.10, 1.10, .46) * s, b + V(.42, .02, .52) * s], .040 * s, 6, [1, .6])); T.add(N, *sweep([b + V(-.06, 1.14, .44) * s, b + V(.24, 1.02, .50) * s], .022 * s, 7))
    g = V(.36, h * .15, .85); T.add(S, *egg(g + V(0, .20, 0) * s, V(.23, .26, .24) * s, rot((0, 0, 1), 24))); helmet(g + V(-.05, .28, 0) * s, 1.7 * s, False); [T.add(N, *egg(g + V(.02 + q * .09, .20, .215) * s, V(.045, .020, .02) * s)) for q in both]; T.add(S, *egg(g + V(.03, .14, .245) * s, V(.035, .06, .04) * s)); [T.add(N, *leaf(g + V(.06 + i * .03 - .08, .04, .20) * s, V((i - 2) * .16 + .1, -1, .5), V(0, 0, 1), .20 * s, .035 * s, .6, 1)) for i in range(6)]
    T.add(N, *sweep([b + V(-.42, 1.02, .34) * s, b + V(-.46, .70, .36) * s, b + V(-.40, .46, .36) * s, b + V(-.35, .70, .36) * s, b + V(-.34, 1.0, .34) * s], .010 * s, 6)); [T.add(C, *egg(V(-.50 + i * .13, h * .12, 1.2 + .05 * (i % 2)), V(.055, .04, .05) * s)) for i in range(5)]


def jose(w, h):
    s = h / 2.75; land(w, h, h * .12, 3, 40, -w * .40); c = V(.0, h * .12, .55); T.add(C, *turn(np.array([(.46, 0), (.46, .42), (.50, .44), (.50, .52), (.36, .52), (.36, .10)]) * s, c, 40))
    for j in range(3): [T.add(G, *cube(c + V(math.sin(a) * .462, .07 + j * .14, math.cos(a) * .462) * s, V(.055, .005, .006) * s, rot((0, 1, 0), math.degrees(a)))) for a in np.arange(12) * math.pi / 6 + (j % 2) * .26]
    person('sentado', c + V(0, -.42, -.02) * s, 0, s * .92, robe=(.85,) * 3, mantle=(.8,) * 3); person('arimatea', c + V(-.80, 0, -.20) * s, 72, s * .96, robe=R_, mantle=M_); person('nicodemo', c + V(.82, 0, -.20) * s, -72, s * .96, robe=(.4,) * 3, mantle=(.13,) * 3); person('caballero', c + V(-.30, .05, -1.1) * s, 20, s * .98, robe=(.5,) * 3, mantle=(.3,) * 3); person('juan', c + V(.34, .05, -1.1) * s, -20, s * .98, robe=(.3,) * 3, mantle=(.55,) * 3)


def jonas(w, h):
    s = h / 2.75; land(w, h, h * .22, 2, 52, None); X, Z = np.meshgrid(np.linspace(-w * .6, w * .6, 160), np.linspace(-3, 2, 90)); T.add(G, np.stack([X, h * .26 + .05 * np.sin(X * 9 + np.sin(Z * 4) * 2) + .035 * np.sin(Z * 12 + X * 3) - (Z + 3) * .08, Z], -1).reshape(-1, 3), grid(90, 160)[:, ::-1])
    c = V(.10, h * .30, .0); T.add(N, *egg(c + V(.38, .14, -.35) * s, V(.72, .44, .42) * s)); T.add(N, *egg(c + V(-.10, .52, 0) * s, V(.52, .20, .36) * s, rot((0, 0, 1), -26))); T.add(N, *egg(c + V(-.12, -.10, .06) * s, V(.54, .13, .36) * s, rot((0, 0, 1), 6))); T.add(L, *egg(c + V(-.02, .20, -.05) * s, V(.30, .26, .28) * s))
    [T.add(L, *leaf(c + V(-.56 + i * .10, .36 + i * .040, .30) * s, V(.1, -1, .1), V(0, 0, 1), .10 * s, .028 * s, .1, 1)) for i in range(8)]; T.add(L, *egg(c + V(.12, .60, .32) * s, V(.055, .055, .03) * s)); T.add(N, *egg(c + V(.12, .60, .35) * s, V(.028, .028, .02) * s))
    P = [c + V(.95, .25, -.4) * s, c + V(1.10, .62, -.4) * s, c + V(.95, .98, -.4) * s]; T.add(N, *sweep(P, .13 * s, 10, [1.5, 1, .5])); [T.add(N, *leaf(P[2], V(q, .55, 0), V(0, 0, 1), .42 * s, .12 * s, .5, 1)) for q in both]; [T.add(L, *sweep([c + V(.30, .66, -.2) * s, c + V(.30 + (i - 2) * .06, 1.10, -.2) * s, c + V(.30 + (i - 2) * .20, 1.02 - abs(i - 2) * .08, -.2) * s], .020 * s, 6, [1, .8, .4])) for i in range(5)]
    person('rodillas', c + V(-.36, -.06, .30) * s, -34, s * .86, robe=(.8,) * 3, mantle=(.55,) * 3); v = V(-w * .30, h * .70, -4); T.add(N, *leaf(v + V(-.32, 0, 0), V(1, -.05, 0), V(0, -1, .2), .64, .10, .3, 1)); T.add(N, *sweep([v, v + V(0, .62, 0)], .012, 6)); T.add(L, *leaf(v + V(.02, .10, .02), V(0, 1, 0), V(1, 0, .3), .46, .17, .4, 1))


def sanson(w, h):
    s = h / 2.75; land(w, h, h * .10, 2, 63, None); b = V(0, h * .16, .1); person('andando', b, 0, s * 1.02, robe=(.72,) * 3, mantle=(.36,) * 3)
    for q in both:
        R = rot((0, 0, 1), -q * 11); o = V(q * .60, h * .13, .05); P, F = turn(np.array([(.21, 0), (.21, .10), (.16, .14), (.15, .20), (.14, 1.45), (.13, 2.0), (.18, 2.06), (.22, 2.16), (.22, 2.24), (0, 2.24)]) * s, (0, 0, 0), 28, R); T.add(C, P + o, F); [T.add(G, *sweep([o + R @ (V(math.sin(a) * .147, .24, math.cos(a) * .147) * s), o + R @ (V(math.sin(a) * .134, 1.95, math.cos(a) * .134) * s)], .010 * s, 4)) for a in np.linspace(-1.2, 1.2, 7)]
        T.add(C, *cube(V(q * .40, h * .90, 0), V(.52, .11, .22) * s, rot((0, 0, 1), q * 13))); T.add(G, *cube(V(q * .44, h * .955, 0), V(.58, .04, .26) * s, rot((0, 0, 1), q * 13)))
        if q > 0: T.add(S, *sweep([b + V(q * .18, 1.36, .12) * s, b + V(q * .36, 1.20, .26) * s, b + V(q * .47, 1.42, .24) * s], .062 * s, 10, [1.3, 1.05, .8])); T.add(S, *egg(b + V(q * .49, 1.47, .24) * s, V(.055, .075, .05) * s))
    rg = np.random.default_rng(4); [T.add(C if i % 2 else G, *cube(V(rg.uniform(-.7, .7), h * rg.uniform(.10, .15), rg.uniform(.5, 1.2)), V(.13, .08, .10) * s * rg.uniform(.6, 1.2), rot(unit(rg.normal(size=3)), rg.uniform(0, 90)))) for i in range(13)]; [T.add(C, *cube(V(rg.uniform(-.6, .6), h * rg.uniform(.74, .86), rg.uniform(-.3, .3)), V(.07, .05, .06) * s, rot(unit(rg.normal(size=3)), rg.uniform(0, 90)))) for i in range(8)]


def altar(fig, yaw, robe, mantle, extra):
    """A polychrome saint in his gilded niche, by the light of the candles at his feet."""
    def f(w, h):
        g = gilding(); T.add(mat('fondo', (.030, .055, .11), .5, noise=.3), *cube((0, h / 2, -.45), (w, h, .02))); shell(T, g, (0, h * .74, -.10), w * .46, 11); [T.add(g, *cube((q * w * .47, h * .37, -.1), (w * .035, h * .40, .06))) for q in both]; T.add(g, *turn([(.0, 0), (.30, .0), (.30, .05), (.24, .09), (.27, .16), (0, .16)], (0, .0, 0)))
        [T.add(g, *sweep([V(0, h * .72, -.35) + V(math.cos(a), math.sin(a), 0) * r for r in (.18, .30 + .06 * (i % 2))], .008, 5, [1, .3])) for i, a in enumerate(np.linspace(0, 2 * math.pi, 28, endpoint=False))]
        person(fig, V(0, .16, 0), yaw, (h * .82 - .16) / 1.75, robe=robe, mantle=mantle); extra(h, g); world((1, .9, .8), .05); [light('POINT', (q * .42, .30, .85), (0, 0, 0), 13, (1, .66, .34), .05) for q in both]; light('AREA', (-1.5, 3, 3), (0, 1, 0), 60, (1, .9, .76), 1)
    return f
def x_virgen(h, g):
    for i in range(12): a = i * math.pi / 6; T.add(g, *egg((math.cos(a) * .24, h * .745 + math.sin(a) * .24, -.05), (.016, .016, .016)))
    o = V(0, h * .80, .02); T.add(g, *turn([(.085, 0), (.09, .02), (.085, .03)], o, 24)); [T.add(g, *leaf(o + V(math.cos(a) * .085, .02, math.sin(a) * .085), V(math.cos(a) * .3, 1, math.sin(a) * .3), V(math.cos(a), 0, math.sin(a)), .09, .03, .3, 1)) for a in np.arange(8) * math.pi / 4]
    r = mat('rosa', (.42, .03, .045), .6); [T.add(r, *egg((.18 * math.cos(i * 1.3), .20 + .02 * (i % 3), .22 + .10 * math.sin(i * 1.3)), (.032, .028, .032))) for i in range(9)]
def x_jose(h, g):
    w_ = mat('vara', (.16, .10, .04), .6); T.add(w_, *sweep([V(-.40, h * .82, .28), V(-.37, .16, .33)], .012, 7)); wh = mat('azucena', (.75, .73, .66), .6); [T.add(wh, *leaf(V(-.40, h * .80 - i * .035, .28), V(math.cos(i * 2.1), .7, math.sin(i * 2.1)), V(0, .3, 1), .10, .03, .7, 1)) for i in range(8)]
    child(T, mat('piel', (.60, .33, .21), .45), mat('rizo', (.13, .06, .02), .5), V(.27, h * .44, .22), .46, -30, (.8, .5))


def cupula(w, h):
    """One of the eight fields of the dome, from its springing (below) to the lantern (above): white and gold plaster with an angel."""
    p, g = mat('yeso', (.52, .46, .36), .7, noise=.12, scale=5, dirt=.8), gilding('oro', (.60, .35, .10), .4, 1.2); T.add(mat('campo', (.36, .31, .23), .8, noise=.25, scale=3), *cube((0, h / 2, -.12), (w, h, .02))); top = lambda y: w * .46 * math.cos(y / h * .45 * math.pi)
    ys = np.linspace(.10, h * .96, 60)
    for q in both: T.add(p, *sweep([V(q * top(y), y, 0) for y in ys], .060, 8)); T.add(g, *sweep([V(q * (top(y) - .10), y, .02) for y in ys], .024, 7)); [T.add(g, *leaf(V(q * (top(y) - .10), y, .02), V(-q * .8, .6, 0), V(0, 0, 1), .20, .065, .8)) for y in np.linspace(.2, h * .8, 11)]
    T.add(p, *cube((0, .06, 0), (w, .07, .07))); T.add(g, *cube((0, .17, .02), (w, .018, .05))); e = V(0, h * .30, .06)
    t = np.linspace(0, 2 * math.pi, 60); T.add(mat('azul', (.045, .10, .20), .7, noise=.3, scale=3), *egg(e - V(0, 0, .10), V(w * .34, h * .235, .03), I3, 24)); T.add(g, *sweep(e + np.stack([np.cos(t) * w * .34, np.sin(t) * h * .235, 0 * t], -1), .070, 9)); T.add(p, *sweep(e + np.stack([np.cos(t) * w * .375, np.sin(t) * h * .26, 0 * t], -1), .035, 9)); T.add(p, *cube((0, .02, -.3), (.01, .01, .01))); wing(T, p, e + V(-.14, .20, .05), .92, -1); wing(T, p, e + V(.14, .20, .05), .92, 1); child(T, p, g, e + V(0, -.95, .10), 1.85, 0, (1., .8))
    for q in both: scroll(T, g, e + V(q * .38, h * .325, -.02), .34, I3, q); scroll(T, g, e + V(q * 1.02, -h * .225, -.02), .32, np.diag([1., -1., 1.]), q)
    cherub(T, p, V(0, h * .73, .06), .52, I3, p, g); [T.add(g, *leaf(V(0, h * .82, .02), V((i - 2) * .30, 1, 0), V(0, 0, 1), .80 - .10 * abs(i - 2), .11, .5)) for i in range(5)]; world((1, .95, .88), .35); light('AREA', (-2, 6, 5), (0, h / 2, 0), 260, (1, .93, .82), 2)


if __name__ == '__main__':
    scene('caridad', 2.26, 3.66, virtue('caridadpie', -4, R_, M_, f_ca)); scene('fe', 1.51, 2.76, virtue('fe', 12, R_, M_, f_fe)); scene('esperanza', 1.51, 2.76, virtue('maria', -12, (.42,) * 3, M_, f_es))
    for n, f in (('sanjorge', jorge), ('santiago', santiago)): scene(n, 1.90, 3.0, f)
    for n, f in (('jose', jose), ('moises', moises), ('jonas', jonas), ('abraham', abraham), ('sanson', sanson), ('david', david)): scene(n, 1.86, 2.66, f)
    scene('nicho1', 1.0, 1.9, altar('virgen', 6, (.028, .075, .26), None, x_virgen), True); scene('nicho2', 1.0, 1.9, altar('andando', 8, (.10, .13, .055), (.36, .20, .055), x_jose), True); scene('cupula', 3.4, 6.2, cupula, True)
