# «In ictu oculi», painted again for the game: the still life and Death are modelled and lit here, and pinta.py gives them the brush.
#   blender -b --factory-startup -P ictu.py -- <out folder> [size=1536] [samples=200]     writes ictu_dia.png (the light of the room) and ictu_vela.png (its own candle alone)
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from huesos import *
from escena import *
A = sys.argv[sys.argv.index('--') + 1:]
OUT, N, SPP = A[0], int(A[1]) if len(A) > 1 else 1536, int(A[2]) if len(A) > 2 else 200
FONT = 'C:/Windows/Fonts/pala.ttf'
S = start(N, N, SPP, view='Filmic', look='Medium High Contrast')
rng = np.random.default_rng(4)
q = lambda px, py, z=0.: V((px - 392) / 357, (800 - py) / 357, z)            # the plan of the picture, 785 x 800

bone = mat('hueso', (.50, .36, .17), .5, noise=.35, scale=14, dirt=1.6, bump=.15)
stone = mat('piedra', (.20, .185, .15), .85, noise=.4, scale=5, bump=.4)
linen = mat('lienzo', (.62, .60, .54), .8, noise=.12, scale=4, sheen=.2)
red = mat('rojo', (.30, .012, .008), .6, noise=.3, scale=5, sheen=.3)
pink = mat('rosa', (.34, .060, .050), .55, noise=.3, scale=5, sheen=.3)
gold = mat('oro', (.80, .50, .16), .3, metal=1, noise=.3, scale=30)
dull = mat('laton', (.38, .25, .10), .38, metal=1, noise=.4, scale=20)
steel = mat('acero', (.30, .29, .28), .32, metal=.8, noise=.3, scale=12)
black = mat('negro', (.012, .010, .009), .35)
wood = mat('tabla', (.24, .125, .035), .55, noise=.35, scale=3, bump=.2)
dark = mat('fondo', (.012, .009, .007), .95)
wax = mat('cera', (.62, .50, .30), .45)
paper = mat('papel', (.58, .52, .38), .85, noise=.2, scale=6)
leather = mat('cuero', (.17, .085, .035), .55, noise=.4, scale=10)
rust = mat('cuero2', (.26, .07, .03), .55, noise=.4, scale=10)
ink = mat('tinta', (.05, .035, .02), .8)

# ---------------------------------------------------------------- the tomb, the floor
box((0, -.02, 0), (3, .02, 2), mat('suelo', (.055, .045, .035), .9, noise=.4, scale=6))
box((0, 1.5, -1.5), (4, 3, .05), dark)
Ry = rot((0, 1, 0), -16)
tomb = box((-.36, .43, -.16), (.42, .43, .26), stone, Ry, .012)
lid = box((-.36, .875, -.16), (.455, .028, .295), stone, Ry, .012)
step = box((.40, .27, -.20), (.36, .27, .24), stone, rot((0, 1, 0), 8), .015)
low = box((-.86, .145, .34), (.44, .145, .17), stone, Ry, .01)

# ---------------------------------------------------------------- Death
g = .86
Pv = Frame(q(597, 338, -.20), rot((0, 0, 1), 12) @ rot((0, 1, 0), -26) @ rot((1, 0, 0), 14))
Ch = Frame(q(548, 196, -.06), rot((0, 0, 1), 19) @ rot((0, 1, 0), -20) @ rot((1, 0, 0), 16))
c1 = lambda M, F: (F.o + (M[0] - F.o), M[1])
C0, P0 = Frame(Ch.o / g, Ch.R), Frame(Pv.o / g, Pv.R)                          # built at life size, then made smaller
nk = q(505, 128, -.045) / g
bones = [put(trunk(C0, P0, .0022, nk), s=g),
         put(skull(.0016, .14), q(493, 104, .035), rot((0, 0, 1), 9) @ rot((0, 1, 0), -14) @ rot((1, 0, 0), 12), .98)]
hR, hL = Pv(-.106 * g, -.044 * g, .008 * g), Pv(.106 * g, -.044 * g, .008 * g)
kR, aR = q(520, 432, .18), q(574, 566, -.10)
kL, aL = q(630, 458, .10), q(706, 572, .15)
sR, sL = Ch(-.182 * g, .112 * g, -.026 * g), Ch(.182 * g, .112 * g, -.026 * g)
eR, wR = q(388, 212, .10), q(323, 140, -.10)
eL, wL = q(706, 200, -.10), q(694, 298, .12)
bones += [limb('leg', hR, kR, aR, -1, (-.4, 0, 1), .0022, g, to=(.10, -.10, 1), down=(0, -1, -.1)),
          limb('leg', hL, kL, aL, 1, (-.2, 0, 1), .0022, g, to=(.16, -.42, .9), down=(-.1, -1, -.4)),
          limb('arm', sR, eR, wR, -1, (0, .3, 1), .0018, g, to=(-.8, .10, -.05), palm=(-.25, -1, .1), curl=(26, 34, 42, 50), split=6, thumb=(-.55, -.75, .3)),
          limb('arm', sL, eL, wL, 1, (0, 0, 1), .0018, g, to=(-.12, -1, .22), palm=(-1, 0, .3), curl=(46, 54, 58, 62))]
for m in bones:
    mesh('muerte', *m, bone)

# the coffin under its arm: six sides, lid towards us
K = [q(529, 184), q(601, 150), q(668, 190), q(674, 252), q(640, 292), q(560, 286)]
depth = V(.10, .05, -.42)
front = [k + V(0, 0, .16) for k in K]
cof = mesh('ataud', front + [k + depth for k in front], [list(range(6))[::-1]] + [[i, (i + 1) % 6, (i + 1) % 6 + 6, i + 6] for i in range(6)] + [list(range(6, 12))], wood, smooth=False)
b = cof.modifiers.new('b', 'BEVEL'); b.width, b.segments = .006, 2
for a, c in zip(front, front[1:] + front[:1]):
    tube([a + V(0, 0, .002), c + V(0, 0, .002)], .0055, mat('filo', (.42, .27, .09), .5) if 'filo' not in D.materials else D.materials['filo'])
tube([lerp(front[0], front[1], .5) + V(0, 0, .003), lerp(front[4], front[5], .45) + V(0, 0, .003)], .0025, ink)
for i in range(6):
    for t in (.2, .5, .8):
        c = lerp(front[i], front[(i + 1) % 6], t)
        c = lerp(c, np.mean(front, 0), .07)
        mesh('clavo', *put(join((np.array([[-1, 0, 0], [1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1.]]) * .0045, np.array([[1, 2, 4], [2, 0, 4], [0, 3, 4], [3, 1, 4]]))), c + V(0, 0, .002)), dull)

# the scythe
tube([q(566, 292, .20), q(640, 300, .22), q(716, 322, .14), q(770, 352, -.10)], .011, wood, kind='BEZIER')
bl = [q(596, 286, .21), q(540, 292, .24), q(470, 312, .26), q(400, 342, .26), q(330, 376, .24)]
pts = np.array([np.array([np.interp(t, np.linspace(0, 1, 5), [k[i] for k in bl]) for i in range(3)]) for t in np.linspace(0, 1, 40)])
w = .048 * (1 - np.linspace(0, 1, 40) ** 1.5)
P_ = np.concatenate([pts + np.c_[0 * w, w * .5, w * 0], pts - np.c_[0 * w, w * .5, -w * .3]])
mesh('hoja', P_, np.array([[i, i + 1, i + 41, i + 40] for i in range(39)]), steel)
tube([q(566, 318, .24), q(604, 320, .24)], .008, wood)

# ---------------------------------------------------------------- the candle
cx = q(312, 0)[0]
lathe([(.0, .90), (.070, .90), (.072, .915), (.055, .93), (.030, .95), (.020, .985), (.030, 1.01), (.022, 1.03), (.016, 1.10), (.024, 1.14), (.036, 1.16), (.024, 1.18), (.016, 1.22), (.019, 1.30), (.034, 1.34), (.022, 1.36), (.018, 1.40), (.064, 1.425), (.068, 1.435), (.030, 1.44), (.0, 1.445)], black, (cx, 0, -.34))
prof = [(.0205 * (1 + .10 * math.sin(i * 1.7) * (i > 3)), 1.44 + i * .031) for i in range(12)]
lathe(prof + [(.0, 1.785)], wax, (cx, 0, -.34), n=28)
for a, l in ((.4, .16), (1.7, .10), (2.6, .20), (-.6, .13)):
    c = V(cx + .020 * math.cos(a), 0, -.34 + .020 * math.sin(a))
    tube([c + V(0, 1.785 - t * l, 0) for t in np.linspace(0, 1, 6)], .0055, wax, radii=[.7, .8, .8, .9, 1.1, .5])
tube([(cx, 1.78, -.34), (cx + .002, 1.80, -.34)], .0018, ink)
FL = V(cx, 1.832, -.34)

# the words round the flame
glow = mat('letras', (.62, .42, .16), .5, emit=(1, .62, .22, .55))
for i, ch in enumerate('IN ICTV OCVLI'):
    if ch == ' ':
        continue
    a = math.radians(lerp(158, 20, i / 12))
    r = .178
    text(ch, glow, FL + V(math.cos(a) * r, math.sin(a) * r * .84 + .005, .12), rot((0, 0, 1), math.degrees(a) - 90), .062, FONT, .001)

# ---------------------------------------------------------------- what is of no use any more
solids = [tomb, lid]
def tiara(at, R, s):
    T = lambda pr, m: lathe([(r * s, y * s) for r, y in pr], m, at, R, 48)
    T([(.082, 0), (.088, .02), (.094, .06), (.094, .10), (.086, .145), (.066, .185), (.036, .212), (.0, .22)], linen)
    for y, r in ((.008, .088), (.066, .0955), (.122, .0925)):
        T([(r, y - .008), (r + .006, y - .005), (r + .006, y + .005), (r, y + .008)], gold)
        for k in range(12):
            a = k * math.pi / 6
            c = V(math.cos(a) * (r + .004), y + .012, math.sin(a) * (r + .004))
            for d in (V(0, .012, 0), V(.007 * -math.sin(a), .006, .007 * math.cos(a)), V(.007 * math.sin(a), .006, -.007 * math.cos(a))):
                p_, f_ = icos()
                mesh('p', *put((p_, f_), np.asarray(at) + np.asarray(R) @ ((c + d) * s), None, .0052 * s), gold)
    tube([np.asarray(at) + np.asarray(R) @ (V(0, .215, 0) * s), np.asarray(at) + np.asarray(R) @ (V(0, .262, 0) * s)], .003, gold)
    tube([np.asarray(at) + np.asarray(R) @ (V(-.014, .246, 0) * s), np.asarray(at) + np.asarray(R) @ (V(.014, .246, 0) * s)], .003, gold)


def icos():
    t = (1 + 5 ** .5) / 2
    p = np.array([[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]]) / math.hypot(1, t)
    f = np.array([[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]])
    m = {}
    P = list(p); F = []
    def mid(a, b):
        k = (min(a, b), max(a, b))
        if k not in m:
            c = P[a] + P[b]; P.append(c / np.linalg.norm(c)); m[k] = len(P) - 1
        return m[k]
    for a, b, c in f:
        x, y, z = mid(a, b), mid(b, c), mid(c, a)
        F += [(a, x, z), (b, y, x), (c, z, y), (x, y, z)]
    return np.array(P), np.array(F)


def ball(at, r, m):
    return mesh('bola', *put(icos(), at, None, r), m)


Q = V(-.36, .905, -.16)
def lay(u0, u1, v0, v1, seed, hang=.55, hx=.40, hz=.265):
    """A cloth that already lies on the slab and starts to fall outside it: the lying part is held, the rest hangs as it likes."""
    a = np.random.default_rng(seed).uniform(0, 6, 6)
    def at(u, v):
        x, z = lerp(u0, u1, u), lerp(v0, v1, v)
        ox, oz = max(0, abs(x) - hx - .06), max(0, abs(z) - hz - .035)
        y = .014 + .010 * math.sin(x * 23 + a[0] + 3 * math.sin(z * 9 + a[1])) * math.sin(z * 17 + a[2]) - (ox + oz) * hang
        w = .05 * math.sin(x * 26 + a[3]) * min(1, oz * 5) + .03 * math.sin(x * 47 + a[4]) * min(1, oz * 5)
        x_ = x - math.copysign(ox * hang * .75, x) if ox else x
        z_ = z - math.copysign(oz * hang * .75, z) + w if oz else z
        return Ry @ V(x_, y, z_) + Q
    def pins(u, v):
        x, z = lerp(u0, u1, u), lerp(v0, v1, v)
        return 1. if abs(x) < hx and abs(z) < hz else 0.
    return at, pins
a_, p_ = lay(-.46, .22, -.26, .92, 1)
sheet = cloth(66, 84, a_, [tomb, lid], linen, p_, frames=45, seed=1, bend=.30)
a_, p_ = lay(-.02, .78, -.22, .74, 2)
Q = Q + V(0, .020, 0)
for b in (tomb, lid):
    b.collision.thickness_outer = .035
redc = cloth(72, 72, a_, [tomb, lid, step], red, p_, frames=45, seed=2, bend=.35)
tiara(V(q(246, 0)[0], .925, -.06), rot((0, 0, 1), -4) @ rot((1, 0, 0), 6), 1.12)
def crown(at, R, r, m=gold, n=8):
    at, R = np.asarray(at, float), np.asarray(R, float)
    X = lambda x, y, z: at + R @ V(x, y, z)
    lathe([(r, 0), (r + .006, .002), (r + .007, .012), (r + .003, .016), (r + .003, .030), (r + .007, .034), (r + .006, .042), (r, .044)], m, at, R, 60)
    for k in range(n):
        a = k * 2 * math.pi / n
        c, s = math.cos(a), math.sin(a)
        for dy, w, z in ((.050, .010, 0), (.068, .013, 0), (.086, .008, 0)):
            ball(X(c * (r + .006), dy, s * (r + .006)), w, m)
        for o in (-1, 1):
            ball(X(c * (r + .006) - s * o * .015, .066, s * (r + .006) + c * o * .015), .0075, m)
        tube([X(c * (r + .004) * f, y, s * (r + .004) * f) for f, y in ((1, .08), (1.12, .13), (.85, .18), (.40, .195), (0, .175))], .0055, m, kind='BEZIER')
        ball(X(math.cos(a + math.pi / n) * (r + .008), .022, math.sin(a + math.pi / n) * (r + .008)), .006, mat('joya%d' % (k % 2), ((.35, .01, .01), (.02, .05, .20))[k % 2], .1, coat=1) if 'joya%d' % (k % 2) not in D.materials else D.materials['joya%d' % (k % 2)])
    ball(X(0, .19, 0), .012, m)
crown(V(q(405, 0)[0], .935, -.02), rot((0, 0, 1), -14) @ rot((1, 0, 0), 20), .078)
chain = [q(335, 470, .16) + V(.03 * math.sin(i * .9), -.012 * i * (i > 6), .0) + V(i * .012, 0, 0) for i in range(22)]
for i, c in enumerate(chain[:-1]):
    ball(c, .0085, gold)
# the cross of three arms, and a crook
X0, X1 = q(122, 484, -.24), q(258, 206, -.30)
tube([X0, X1], .0085, dull)
d = unit(X1 - X0); s_ = unit(np.cross(d, V(0, 0, 1)))
for t, l in ((.78, .050), (.90, .034)):
    c = lerp(X0, X1, t)
    tube([c - s_ * l, c + s_ * l], .008, dull)
    for o in (-1, 1):
        for e in (0, .6, -.6):
            ball(c + s_ * o * (l + .006) + d * e * .016, .0088, dull)
for e in (0, .6, -.6):
    ball(X1 + d * .006 + s_ * e * .016, .0088, dull)
for t in (.30, .36, .42):
    ball(lerp(X0, X1, t), .015, dull)
a = [q(478 + 20 * math.cos(t) * (1 - t / 9), 420 - 20 * math.sin(t) * (1 - t / 9), -.18) for t in np.linspace(-1.4, 6.5, 40)]
tube([q(470, 640, -.10)] + a, .0065, gold)
for t in np.linspace(2, 38, 13).astype(int):
    ball(a[t] + unit(a[t] - q(478, 420, -.18)) * .010, .0075, gold)

# books
def book(at, half, R, cover, title=None):
    at, R = np.asarray(at, float), np.asarray(R, float)
    x, y, z = half
    box(at, (x * .97, y * .80, z * .96), paper, R)
    for s in (-1, 1):
        box(at + R @ V(0, s * y * .90, 0), (x * 1.02, y * .10, z * 1.02), cover, R, .002)
    box(at + R @ V(0, 0, z), (x * 1.02, y, .006), cover, R, .003)
    for t in (-.7, -.35, .35, .7):
        box(at + R @ V(t * x, 0, z + .005), (.004, y * 1.0, .005), cover, R, .002)
    if title:
        text(title, dull, at + R @ V(0, 0, z + .0085), R, y * .95, FONT, .0004)
book(V(-.86, .404, .42), (.16, .040, .11), rot((0, 1, 0), 14), leather, 'IOAN · MARIANA')
book(V(-.80, .327, .44), (.16, .036, .11), rot((0, 1, 0), -8), rust, 'SVAREZ')
book(V(-.84, .480, .40), (.15, .035, .11), rot((0, 1, 0), 24), leather, 'PLINIO')
book(V(-.90, .546, .38), (.13, .030, .10), rot((0, 0, 1), 3) @ rot((0, 1, 0), -14), rust, None)
# the great open book, with its arch engraved
import tempfile
def engraving():
    n = 512
    px = np.ones((n, n, 4), np.float32); px[..., :3] = (.60, .54, .40)
    yy, xx = np.mgrid[0:n, 0:n] / n
    def line(m, k=.75):
        px[m, :3] *= 1 - k
    for x0, x1, y0, y1 in ((.12, .88, .06, .10), (.16, .84, .10, .14), (.18, .30, .14, .62), (.70, .82, .14, .62), (.14, .86, .62, .70), (.20, .80, .70, .78), (.30, .70, .78, .90)):
        e = .004
        m = (xx > x0) & (xx < x1) & (yy > y0) & (yy < y1)
        line(m & ~((xx > x0 + e) & (xx < x1 - e) & (yy > y0 + e) & (yy < y1 - e)))
        line(m & (np.sin((xx + yy) * 420) > .4), .38)
    r = np.hypot(xx - .5, (yy - .38))
    line((np.abs(r - .16) < .004) & (yy > .38)); line((np.abs(xx - .34) < .003) & (yy > .14) & (yy < .38)); line((np.abs(xx - .66) < .003) & (yy > .14) & (yy < .38))
    line((r < .155) & (yy > .38) & (np.sin(yy * 500) > .3), .5); line((np.abs(xx - .5) < .155) & (yy > .14) & (yy < .38) & (np.sin(yy * 500) > .3), .5)
    for k in range(6):
        line((np.hypot(xx - .22 - .11 * k, yy - .93) < .02), .5)
    im = D.images.new('arco', n, n); im.pixels.foreach_set(px.ravel()); im.update(); im.pack()
    return im
page = mat('lamina', rough=.85, tex=engraving())
def leaf(cx, cz, wid, dep, R, at, m, bulge, side):
    nu, nv = 24, 12
    p, uv = [], []
    for j in range(nv):
        for i in range(nu):
            u, v = i / (nu - 1), j / (nv - 1)
            y = bulge * math.sin(min(1, u * 1.15) * math.pi * .9) * (1 - .3 * u) + .012 * math.sin(v * 5 + u * 3) * u
            p.append(at + R @ V(side * u * wid, y, (v - .5) * dep)); uv.append((u if side > 0 else 1 - u, 1 - v))
    i = (np.arange(nu - 1)[None] + np.arange(nv - 1)[:, None] * nu).ravel()
    o = mesh('hoja', p, np.c_[i, i + 1, i + nu + 1, i + nu][:, ::(-1 if side > 0 else 1)], m, uv)
    t = o.modifiers.new('t', 'SOLIDIFY'); t.thickness = .003
    return o
Rb = rot((0, 1, 0), 24) @ rot((0, 0, 1), 9) @ rot((1, 0, 0), 38)
for k in range(5):
    leaf(0, 0, .37, .42, Rb, q(192, 730, .74) + V(0, .012 * k, -.004 * k), page if k == 4 else paper, .050, 1)
    leaf(0, 0, .33, .42, Rb, q(192, 730, .74) + V(0, .010 * k, -.004 * k), paper, .070, -1)
for k in range(3):
    leaf(0, 0, .30, .42, Rb @ rot((0, 0, 1), 28 + 14 * k), q(192, 730, .74) + V(0, .05, 0), paper, .10, -1)

# arms
def plate(at, R, s):
    nu, nv = 40, 30
    p = []
    for j in range(nv):
        for i in range(nu):
            a, t = math.radians(-115 + 230 * i / (nu - 1)), j / (nv - 1)
            w = .155 + .02 * math.sin(t * 3) - .035 * (1 - t) ** 2 - .05 * max(0, t - .8) / .2
            d = .115 * math.sin(math.pi * min(1, .25 + .62 * t)) + .02
            ridge = .022 * math.exp(-(a / .25) ** 2)
            p.append(np.asarray(at) + np.asarray(R) @ (V(math.sin(a) * w, (t - .5) * .40, math.cos(a) * d + ridge) * s))
    i = (np.arange(nu - 1)[None] + np.arange(nv - 1)[:, None] * nu).ravel()
    o = mesh('peto', p, np.c_[i, i + 1, i + nu + 1, i + nu], steel)
    t = o.modifiers.new('t', 'SOLIDIFY'); t.thickness = -.004
    for j in (0, nv - 1):
        tube(p[j * nu:(j + 1) * nu], .006, dull)
    return o
armour = plate(q(556, 686, .30), rot((0, 0, 1), -52) @ rot((1, 0, 0), -30), 1.0)
H = rot((0, 0, 1), -18) @ rot((0, 1, 0), 30)
lathe([(.075, 0), (.082, .03), (.086, .07), (.076, .115), (.050, .145), (.0, .155)], steel, q(590, 644, .30), H, 48)
lathe([(.075, -.004), (.12, .004), (.125, .008), (.08, .014)], steel, q(590, 644, .30), H, 48)
tube([q(590, 644, .30) + H @ V(0, .13 + .03 * math.sin(t), .085 * math.cos(t)) - H @ V(0, .13 * (1 - math.sin(t)), 0) for t in np.linspace(.1, 3.0, 14)], .006, dull)
floorc = cloth(80, 54, lambda u, v: V(lerp(-.32, .62, u), .42 + .05 * math.sin(u * 14) + .04 * math.sin(v * 11), lerp(.02, .72, v)), [box((.15, .02, .3), (1.2, .02, .8), None), armour, step], pink, frames=70, seed=3, bend=.3)
tube([q(576, 584, .34), q(352, 742, .74)], .0095, steel, radii=[.55, 1.])
hq = q(352, 742, .74)
tube([hq + V(-.055, -.035, .02), hq + V(.05, .05, -.02)], .009, dull); tube([hq, hq + V(-.055, -.075, .06)], .012, dull); ball(hq + V(-.06, -.082, .066), .02, dull)
for a in np.linspace(0, 5.5, 8):
    ball(hq + V(.045 * math.cos(a), .03 * math.sin(a), .02), .012, dull)

# laurel, feathers and ears of corn over the step
for k in range(16):
    c = q(rng.uniform(440, 560), rng.uniform(575, 606), .12)
    a = rng.uniform(-.4, .5)
    pts = [c, c + V(-.05, .012 + a * .02, .03), c + V(-.11, .008 + a * .06, .05)]
    tube(pts, .0045, mat('hojas', (.10, .085, .02), .6) if 'hojas' not in D.materials else D.materials['hojas'], radii=[.4, 1.6, .2], kind='BEZIER')

# the globe
gc = q(702, 664, .13)
sea = mat('globo', (.38, .31, .19), .4, noise=.45, scale=5, coat=.4)
o = lathe([(.182 * math.sin(t), -.182 * math.cos(t)) for t in np.linspace(.001, math.pi - .001, 40)], sea, gc, rot((0, 0, 1), 24), 72)
for a in range(6):
    t = np.linspace(0, 2 * math.pi, 60)
    R = rot((0, 0, 1), 24) @ rot((0, 1, 0), a * 30)
    tube([gc + R @ V(.1835 * math.cos(x), .1835 * math.sin(x), 0) for x in t[:-1]], .0008, ink, True)
for y in (-.09, 0, .09):
    r = math.sqrt(.1835 ** 2 - y * y)
    tube([gc + rot((0, 0, 1), 24) @ V(r * math.cos(x), y, r * math.sin(x)) for x in np.linspace(0, 2 * math.pi, 60)[:-1]], .0008, ink, True)
lathe([(.196, -.012), (.262, -.012), (.262, .006), (.196, .006)], wood, gc + V(0, -.05, 0), None, 80)
for k in range(4):
    a = k * math.pi / 2 + .6
    lathe([(.012, -.38), (.017, -.33), (.011, -.28), (.018, -.2), (.010, -.12), (.015, -.06)], wood, gc + V(.215 * math.cos(a), 0, .215 * math.sin(a)), None, 16)
lathe([(.0, -.36), (.20, -.36), (.21, -.34), (.05, -.325), (.03, -.25), (.03, -.18), (.0, -.18)], wood, gc, None, 48)

# the shroud that hangs from the arm
bar = tube([q(628, 178, -.02), q(748, 168, -.06)], .05, None)
def fall(u, v):
    x = 632 + 112 * u
    z = .035 * math.sin(u * 21 + 1) * min(1, v * 3)
    return q(x, 172 - 6 * u, 0) + (V(0, .055 - (.2 - v) * 1.1, .09) if v < .16 else V(0, .058, .09 - (v - .16) * 2.6) if v < .22 else V(0, .055 - 1.02 * (v - .22), -.075 + z))
shroud = cloth(48, 90, fall, [cof], linen, lambda u, v: 1. if .12 < v < .24 else 0., frames=45, seed=5, bend=.3)
bar.hide_render = True

# ---------------------------------------------------------------- light
world((.05, .04, .03), .10)
key = light('AREA', (-2.6, 3.4, 3.4), (.1, .95, 0), 250, (1, .84, .62), .5)
side = light('AREA', (-1.2, 2.3, 4.2), (0, .6, .3), 26, (1, .82, .62), 1.2)
rim = light('AREA', (2.8, 2.6, -.9), (.5, 1.4, 0), 16, (.75, .80, 1), .8)
own = light('POINT', FL + V(0, .01, .03), (0, 0, 0), 17, (1, .56, .20), .03)
camera((-.05, 1.55, 6.2), (0, 1.115, 0), 20.6)
own.hide_render = True
render(f'{OUT}/ictu_dia.png')
own.hide_render, key.hide_render, side.hide_render, rim.hide_render = False, True, True, True
bpy.context.scene.world = None
render(f'{OUT}/ictu_vela.png')
