# «Finis gloriae mundi», composed and painted again for the game: crypt, bishop, knight and scales are modelled and lit here, and pinta.py gives them the brush.
#   blender -b --factory-startup -P finis.py -- <out folder> [size=1536] [samples=200]      writes finis.png
import sys, os, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from huesos import *
from escena import *
import gente
from gente import person
import subprocess
A = sys.argv[sys.argv.index('--') + 1:]
OUT, N, SPP = A[0], int(A[1]) if len(A) > 1 else 1536, int(A[2]) if len(A) > 2 else 200
FONT = 'C:/Windows/Fonts/pala.ttf'
start(N, N, SPP, view='Filmic', look='Medium High Contrast')
rng = np.random.default_rng(7)
subprocess.run(['python', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'finis_telas.py'), OUT], check=True)      # the cloths: Blender has no Pillow

bone = mat('hueso', (.46, .33, .17), .55, noise=.35, scale=14, dirt=1.6, bump=.15)
hide = mat('pellejo', (.30, .175, .075), .6, noise=.45, scale=16, dirt=1.8, bump=.35)
stone = mat('piedra', (.15, .13, .105), .9, noise=.45, scale=4, bump=.5)
wall = mat('muro', (.036, .029, .023), .95, noise=.5, scale=3, bump=.4)
leather = mat('cuero', (.050, .022, .013), .5, noise=.4, scale=9, bump=.2)
wood = mat('tabla', (.16, .085, .035), .6, noise=.35, scale=4, bump=.2)
linen = mat('lienzo', (.42, .37, .28), .85, noise=.15, scale=5, sheen=.2)
gold = mat('oro', (.62, .40, .15), .34, metal=1, noise=.3, scale=30)
iron = mat('hierro', (.20, .17, .14), .45, metal=.8, noise=.3, scale=20)
red = mat('rojo', (.36, .016, .012), .6, noise=.3, scale=6)
black = mat('negro', (.012, .010, .009), .6)
paper = mat('papel', (.62, .54, .37), .85, noise=.2, scale=6)
white = mat('blanco', (.50, .45, .35), .8, noise=.12, scale=5, sheen=.2)


def icos():
    t = (1 + 5 ** .5) / 2
    p = np.array([[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]]) / math.sqrt(1 + t * t)
    F = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]]
    P = list(p)
    for _ in range(3):
        m, G = {}, []
        def mid(a, b):
            k = (min(a, b), max(a, b))
            if k not in m:
                c = P[a] + P[b]; P.append(c / np.linalg.norm(c)); m[k] = len(P) - 1
            return m[k]
        for a, b, c in F:
            x, y, z = mid(a, b), mid(b, c), mid(c, a)
            G += [(a, x, z), (b, y, x), (c, z, y), (x, y, z)]
        F = G
    return np.array(P), np.array(F)


ICO = icos()
def ell(at, r, m, R=None):
    p, f = ICO
    return mesh('bola', p * np.asarray(r) @ (np.eye(3) if R is None else np.asarray(R)).T + np.asarray(at, float), f, m)


# ---------------------------------------------------------------- the crypt
box((0, -.03, 0), (4, .03, 3), mat('suelo', (.075, .06, .045), .9, noise=.45, scale=5, bump=.4))
box((0, 2, -1.95), (4, 2.2, .05), wall)
for i in range(9):                                                              # an arch at the left with the stair that goes up
    a = math.pi * i / 8
    box((-1.12 + .36 * math.cos(a), 1.18 + .36 * math.sin(a), -1.84), (.085, .07, .08), stone, rot((0, 0, 1), math.degrees(a)), .01)
for s in (-1, 1):
    box((-1.12 + s * .36, .59, -1.84), (.085, .60, .08), stone, None, .01)
box((-1.12, .7, -1.88), (.29, .75, .02), mat('noche', (.010, .010, .016), .9))
for i in range(5):
    box((-1.12, .08 + i * .13, -1.70 - i * .035), (.28, .012, .05), stone)
box((.10, .16, -.42), (1.32, .16, .46), stone, rot((0, 1, 0), 3), .02)          # the plinth under the knight

def coffin(c, L, W, H, R):
    """An open box with leather outside, linen inside and brass nails round its rim. Long along x."""
    c = np.asarray(c, float); P = lambda x, y, z: c + R @ V(x, y, z); O = []
    O.append(box(P(0, .015, 0), (L / 2, .015, W / 2), wood, R))
    for s in (-1, 1):
        O.append(box(P(0, H / 2, s * W / 2), (L / 2, H / 2, .016), leather, R, .006)); box(P(0, H / 2, s * (W / 2 - .019)), (L / 2 - .02, H / 2 - .008, .003), linen, R)
        O.append(box(P(s * L / 2, H / 2, 0), (.016, H / 2, W / 2), leather, R, .006)); box(P(s * (L / 2 - .019), H / 2, 0), (.003, H / 2 - .008, W / 2 - .02), linen, R)
        tube([P(-L / 2, H, s * W / 2), P(L / 2, H, s * W / 2)], .013, wood); tube([P(s * L / 2, H, -W / 2), P(s * L / 2, H, W / 2)], .013, wood)
    for y in (.03, H - .035):
        for i in range(int(L / .055)):
            ell(P(-L / 2 + .03 + i * .055, y, W / 2 + .017), (.0085, .0085, .006), gold, R)
    for x in (-L * .33, L * .33):
        tube([P(x + .07 * math.cos(t), H * .52 - .07 * math.sin(t), W / 2 + .03 + .02 * math.sin(t)) for t in np.linspace(0, math.pi, 12)], .008, iron)
    return O


# ---------------------------------------------------------------- the bishop: in front, head to the left
Rb = rot((0, 1, 0), 9)
cb = V(.14, .10, .66)
box(cb + V(0, -.05, 0), (.95, .05, .24), wood, Rb, .01)
KB = coffin(cb, 2.02, .62, .30, Rb)
Lb = Rb @ np.array([[0, -1, 0], [0, 0, 1], [-1, 0, 0]], float)                  # lying: up goes to the left, the face to the vault
Pb = lambda x, y, z: cb + Rb @ V(x, y, z)
ell(Pb(-.80, .13, 0), (.20, .10, .24), linen, Rb)                             # the pillow
ROLL = rot((1, 0, 0), 15)                                                       # he is turned a little towards us, and lies high
Pb = lambda x, y, z: cb + Rb @ (ROLL @ V(0, y - .1, z) + V(x, .195, 0))
Lb = Rb @ ROLL @ np.array([[0, -1, 0], [0, 0, 1], [-1, 0, 0]], float)
mesh('calavera_ob', *put(skull(.0018, .09), Pb(-.79, .24, .0), rot((1, 0, 0), 40) @ Lb @ rot((1, 0, 0), 14), 1.02), hide)
def mitre(o, R, s=1.):
    u, v = np.meshgrid(np.linspace(-1, 1, 41), np.linspace(0, 1, 24)); F = np.array([[j * 41 + i, j * 41 + i + 1, (j + 1) * 41 + i + 1, (j + 1) * 41 + i] for j in range(23) for i in range(40)])
    for q in (-1, 1):
        top = .30 - .17 * np.abs(u) ** 1.25
        x, y, z = u * .098 * (1 + .16 * np.sin(v * 3.0)), v * top, q * (.112 * np.sqrt(np.maximum(0, 1 - (u * .97) ** 2)) * (1 - .72 * v))
        mesh('mitra', np.stack([x, y, z], -1).reshape(-1, 3) * s @ R.T + o, F if q > 0 else F[:, ::-1], white)
        P = lambda a, b: o + R @ (V(a * .098 * (1 + .16 * math.sin(b * 3)), b * (.30 - .17 * abs(a) ** 1.25), q * (.112 * math.sqrt(max(0, 1 - (a * .97) ** 2)) * (1 - .72 * b) + .003)) * s)
        tube([P(a, .05) for a in np.linspace(-1, 1, 30)], .009, gold); tube([P(a, .13) for a in np.linspace(-1, 1, 30)], .005, gold); tube([P(0, b) for b in np.linspace(.05, .97, 12)], .009, gold); tube([P(a, .985) for a in np.linspace(-1, 1, 40)], .007, gold)
        for a in (-.66, -.33, .33, .66):
            ell(P(a, .34), (.011,) * 3, red)
        for b in (.3, .5, .7):
            ell(P(0, b), (.012,) * 3, red)
mitre(Pb(-.875, .245, .02), rot((1, 0, 0), 36) @ Lb @ rot((1, 0, 0), 10), 1.05)
gild = mat('casulla', rough=.55, tex=OUT + '/casulla.png', bump=.12, scale=60, sheen=.3)
for s, e, w, to, hand in ((-.17, (-.33, .235, -.215), (-.09, .345, -.05), (.7, -.10, .6), 1), (.17, (-.31, .235, .215), (-.11, .355, .06), (.7, -.12, -.5), -1)):
    S_, E_, W_ = Pb(-.54, .19, s), Pb(*e), Pb(*w)
    mesh('mano_ob', *limb('arm', S_, E_, W_, hand, (0, 1, 0), .0020, .95, to=Rb @ V(*to), palm=(0, -1, 0), curl=(26, 32, 36, 40), split=5, thumb=Rb @ V(.4, .1, .8 * -np.sign(s))), hide)
    n = 26; T_ = np.linspace(0, 1, n); c = np.array([(1 - t) ** 2 * S_ + 2 * t * (1 - t) * (E_ * 1.35 - (S_ + W_) * .175) + t * t * lerp(E_, W_, .84) for t in T_]); a_ = np.arange(28) / 28 * 2 * math.pi
    P_ = []
    for q, t in zip(c, np.linspace(0, 1, n)):                                   # a sleeve with folds, wide at the wrist
        d = unit(c[min(n - 1, int(t * (n - 1)) + 1)] - c[max(0, int(t * (n - 1)) - 1)]); u_ = unit(np.cross(d, V(0, 1, 0))); v_ = np.cross(u_, d)
        P_.append([q + (u_ * math.cos(b) + v_ * math.sin(b) * .8 - V(0, .012 * t, 0)) * (.052 + .022 * t ** 2 + .006 * math.sin(b * 5 + t * 6 + s * 9) + .005 * math.sin(t * 38 + math.sin(b * 2) * 1.6)) for b in a_])
    mesh('manga', np.array(P_).reshape(-1, 3), np.array([[y * 28 + x, y * 28 + (x + 1) % 28, (y + 1) * 28 + (x + 1) % 28, (y + 1) * 28 + x] for y in range(n - 1) for x in range(28)]), white)
def lying(x0, x1, half, top, m, folds, seed, hem=.0, nx=150, nz=110):
    """Cloth over somebody who lies dry inside it: flat at the sides, high on the chest, with folds that run from the hands to the hem."""
    a = np.random.default_rng(seed).uniform(0, 6, 8); X, Z = np.meshgrid(np.linspace(0, 1, nx), np.linspace(-1, 1, nz), indexing='ij')
    x = lerp(x0, x1, X) - hem * Z ** 2 * X; w = np.interp(x, half[0], half[1]); h = np.interp(x, top[0], top[1]); k = np.abs(Z)
    y = .045 + h * np.maximum(0, 1 - k ** 2.4) ** .55
    f = np.sin(Z * 13 + 2.2 * np.sin(x * 4 + a[0]) + a[1]) * .5 + np.sin(Z * 27 + 3 * np.sin(x * 6 + a[2]) + a[3]) * .3 + np.sin((x + Z * .35) * 31 + a[4] + 2 * np.sin(Z * 5 + a[5])) * .28
    y += folds * f * (.35 + .65 * k) * np.minimum(1, (1 - k) * 7) * (.5 + .5 * np.sin(np.clip(X * 1.15, 0, 1) * math.pi * .75) + .25)
    P = np.array([Pb(*q) for q in np.stack([x, y, Z * w], -1).reshape(-1, 3)])
    n = np.arange((nx - 1) * nz).reshape(nx - 1, nz)[:, :-1].ravel()
    return mesh('ropa', P, np.stack([n, n + 1, n + nz + 1, n + nz], 1), m, np.stack([(Z + 1) / 2, 1 - X], -1).reshape(-1, 2))
lying(-.66, .955, ([-.66, -.52, 0, .9], [.12, .285, .275, .24]), ([-.66, -.50, -.1, .35, .80, .955], [.10, .165, .175, .135, .125, .17]), white, .013, 1)
lying(-.655, .50, ([-.66, -.50, -.1, .5], [.10, .27, .285, .25]), ([-.66, -.48, -.1, .3, .5], [.12, .20, .215, .172, .150]), gild, .011, 5, .22)
tube([Pb(-.655 + .02 * math.sin(t), .15 + .075 * math.cos(t), .095 * math.sin(t)) for t in np.linspace(0, 6.28, 24)], .024, white)
for s_ in (-1, 1):                                                              # red shoes, toes up
    ell(Pb(.955, .16, s_ * .085), (.040, .105, .040), red, Rb @ rot((1, 0, 0), s_ * 12)); ell(Pb(.945, .235, s_ * .10), (.030, .034, .036), gold, Rb)
c0, c1 = Pb(1.02, .315, .16), Pb(-.40, .372, .225)                                  # the crook, along him
tube([c0, c1], .0095, gold); dx = unit(c1 - c0)
sp = [c1 + dx * (.10 + .085 * math.cos(t) * (1 - t / 11)) + V(0, .9, .45) * (.085 * math.sin(t) * (1 - t / 11)) for t in np.linspace(math.pi, 9.0, 46)]
tube(sp, .0095, gold)
for t in (4, 12, 20, 28, 36):
    ell(sp[t] + unit(sp[t] - (c1 + dx * .1)) * .012, (.010,) * 3, gold)
for t in (.90, .94, .985):
    ell(lerp(c0, c1, t), (.018,) * 3, gold)

# ---------------------------------------------------------------- the knight: behind and higher, head to the right
Rk = rot((0, 1, 0), 3)
ck = V(.12, .32, -.42)
KK = coffin(ck, 1.98, .60, .25, Rk)
Pk = lambda x, y, z: ck + Rk @ V(x, y, z)
Lk = rot((1, 0, 0), 11) @ rot((0, 0, 1), 3) @ Rk @ np.array([[0, 1, 0], [0, 0, 1], [1, 0, 0]], float)
kn = person('caballero', Pk(-.84, .215, 0), 0, 1.0, Lk, robe=(.55, .52, .46))
ell(Pk(.80, .165, 0), (.19, .085, .23), linen, Rk)
cloth(90, 100, lambda u, v: Pk(lerp(.60, -.95, v), .52 - .12 * abs(u - .5) * 2, (u - .5) * .86), kn + KK, mat('capa', rough=.8, tex=OUT + '/capa.png', sheen=.2), frames=34, seed=4, bend=.35, gap=.007)
for s in (-1, 1):                                                               # his boots, black, at the far end
    ell(Pk(-.90, .27, s * .07), (.045, .10, .042), black, Rk)

# ---------------------------------------------------------------- the common heap
SK = [skull(.0026, a, worn=w) for a, w in ((.0, 1), (.16, 0), (.05, 2))]
LEG = limb('leg', (0, 0, 0), (.02, -.42, 0), (0, -.82, 0), 1, (0, 0, 1), .0026, 1.)
heap = V(1.02, .0, -1.22)
for j, n in enumerate((5, 5, 4, 3, 2)):
    for i in range(n):
        q = heap + V((i - (n - 1) / 2) * .185 + rng.uniform(-.03, .03), .10 + j * .142, -.05 * j + rng.uniform(-.05, .05) + (.10 if (i + j) % 2 else 0))
        mesh('c_', *put(SK[int(rng.integers(3))], q, rot((0, 1, 0), rng.uniform(-55, 45)) @ rot((1, 0, 0), rng.uniform(-12, 28)) @ rot((0, 0, 1), rng.uniform(-28, 28)), 1.), bone)
for i in range(11):
    mesh('hueso_', *put(LEG, heap + V(rng.uniform(-.75, .25), .05 + rng.uniform(0, .55), rng.uniform(-.05, .34)), rot((0, 1, 0), rng.uniform(-70, 70)) @ rot((0, 0, 1), 90 + rng.uniform(-26, 26)), .92), bone)
# somebody whole, sitting against the wall at the left, half in the dark
Cq, Pq = Frame(V(-1.02, .84, -1.36), rot((0, 1, 0), 34) @ rot((1, 0, 0), 6)), Frame(V(-1.03, .46, -1.42), rot((0, 1, 0), 30))
mesh('sent', *trunk(Cq, Pq, .003, V(-1.00, 1.03, -1.33)), bone); mesh('sentc', *put(SK[1], V(-.97, 1.115, -1.29), rot((0, 1, 0), 42) @ rot((1, 0, 0), 20) @ rot((0, 0, 1), -10)), bone)
for s in (-1, 1):
    mesh('sentl', *limb('leg', Pq(-s * .106, -.04, 0), V(-.83 - s * .11, .52, -.98), V(-.72 - s * .13, .06, -.96), -s, (0, 1, .4), .003, 1.), bone)
# the owl
bo, fe = mat('buho', (.22, .135, .060), .85, noise=.6, scale=42, bump=.5), mat('buho2', (.52, .42, .27), .85, noise=.5, scale=50, bump=.4)
O = V(.06, .70, -1.02)
box(O + V(0, -.35, -.03), (.21, .35, .16), stone, rot((0, 1, 0), 14), .02)
ell(O + V(0, .15, 0), (.088, .145, .082), bo); ell(O + V(.012, .14, .030), (.066, .115, .060), fe); ell(O + V(.02, .312, .012), (.082, .070, .070), bo)
eye = mat('ojo', (.80, .42, .03), .15, coat=1)
for s in (-1, 1):
    e = O + V(.026 + s * .033, .318, .066)
    lathe([(0, 0), (.036, .002), (.030, .010), (.017, .008), (0, .006)], fe, e, rot((1, 0, 0), 90), 28); ell(e + V(0, 0, .008), (.0135, .0135, .008), eye); ell(e + V(0, 0, .0145), (.0065, .0065, .004), black)
    ell(O + V(.02 + s * .058, .372, 0), (.016, .040, .014), bo, rot((0, 0, 1), -s * 24)); ell(O + V(s * .082, .15, -.008), (.026, .125, .060), bo, rot((0, 0, 1), s * 7))
ell(O + V(.027, .298, .084), (.009, .017, .012), mat('pico', (.10, .08, .05), .4))

# ---------------------------------------------------------------- the hand out of the light, and the scales
HX, HY, HZ = -.02, 1.70, -.10
def arm(name, want, reach, at, spin, s=1.):
    """The arm of one of those figures alone, from the elbow on: it comes down out of the cloud."""
    d = f'{gente.HERE}/gente/{name}'
    o = next(o for o in json.load(open(f'{d}/meta.json')) if o['name'] == 'body')
    p = np.fromfile(f"{d}/{o['i']}_pos.bin", np.float32).reshape(-1, 3).astype(float); f = np.fromfile(f"{d}/{o['i']}_idx.bin", np.uint32).reshape(-1, 3).astype(np.int64)
    r = np.linalg.norm(p - np.asarray(want, float), axis=1); k = r < reach
    tip = p[r < .10].mean(0); a, b = unit(tip - p[(r > reach * .75) & k].mean(0)), unit(V(-.38, -1, .16)); ax = np.cross(a, b)
    R = rot((0, 1, 0), spin) @ rot(unit(ax), math.degrees(math.atan2(np.linalg.norm(ax), a @ b)))
    c = np.where((r < .155)[:, None], np.array([[.62, .36, .22]]), np.array([[.30, .045, .035]]))
    m = mat('brazo', rough=.6, sheen=.1); n = m.node_tree.nodes.new('ShaderNodeVertexColor'); n.layer_name = 'col'; m.node_tree.links.new(n.outputs[0], bsdf(m).inputs['Base Color'])
    return mesh('brazo', (p - tip) * s @ R.T + np.asarray(at, float), f[k[f].all(1)], m, col=c)
arm('andando', (-.40, 1.40, .28), .36, (HX, HY + .02, HZ), float(os.environ.get('GIRO', 150)), 1.15)
ell((HX, HY - .058, HZ + .006), (.010,) * 3, red)                               # the wound of the nail
BY = 1.505
tube([(HX, HY - .07, HZ), (HX, BY, HZ)], .006, gold); ell((HX, BY, HZ), (.022,) * 3, gold)
tube([(HX + x * .50, BY + .035 * math.sin(abs(x) * math.pi) - .012 * abs(x), HZ) for x in np.linspace(-1, 1, 33)], .0095, gold, radii=[.7 + .7 * (1 - abs(x)) for x in np.linspace(-1, 1, 33)])
for s in (-1, 1):
    px, py = HX + s * .50, 1.10
    ell((px, BY - .012, HZ), (.013,) * 3, gold)
    for a in range(3):
        t = a * 2.094 + .5
        tube([(px, BY - .015, HZ), (px + .172 * math.cos(t), py, HZ + .172 * math.sin(t))], .0024, gold)
    lathe([(0, -.048), (.07, -.043), (.13, -.024), (.176, 0), (.182, .004), (.174, .004), (.12, -.018), (0, -.038)], gold, (px, py, HZ), None, 48)
def heart(at, s, m):
    at = np.asarray(at, float)
    ell(at + V(-.017, .012, 0) * s, V(.026, .032, .024) * s, m, rot((0, 0, 1), 28)); ell(at + V(.017, .012, 0) * s, V(.026, .032, .024) * s, m, rot((0, 0, 1), -28)); ell(at + V(0, -.012, 0) * s, V(.022, .034, .020) * s, m)
px, py = HX - .50, 1.085                                                        # what does not matter: a crown, a purse, feathers and a heart with a dagger
lathe([(.050, 0), (.054, .004), (.054, .020), (.050, .024)], gold, (px - .07, py, HZ + .03), rot((0, 0, 1), -8), 40)
for i in range(8):
    a = i * math.pi / 4; tip_ = (px - .07 + .058 * math.cos(a), py + .064, HZ + .03 + .058 * math.sin(a))
    tube([(px - .07 + .052 * math.cos(a), py + .022, HZ + .03 + .052 * math.sin(a)), tip_], .006, gold, radii=[1.3, .5]); ell(tip_, (.0085,) * 3, gold)
ell((px + .050, py + .022, HZ + .070), (.045, .042, .038), leather); tube([(px + .050 + .018 * math.cos(t), py + .062, HZ + .070 + .018 * math.sin(t)) for t in np.linspace(0, 6.28, 16)], .006, gold)
heart((px + .015, py + .078, HZ - .02), 1.35, red)
tube([(px + .05, py + .13, HZ + .02), (px - .03, py + .05, HZ - .04)], .004, iron)
plume = mat('pluma', (.03, .20, .15), .4, sheen=.3)
for i in range(7):
    a = math.radians(62 + i * 11); T = lambda k: (px + .10 + k * math.cos(a), py + .02 + k * .9 * math.sin(a), HZ - .05)
    tube([T(0), T(.11), T(.22)], .0045, plume, kind='BEZIER'); ell(T(.22), (.015, .020, .005), gold)
px = HX + .50                                                                   # and what does: books, a loaf, a scourge, a cross and a heart that burns
for i, (h, c) in enumerate(((.030, red), (.024, leather), (.020, black))):
    y = py + .018 + sum((.056, .046, .036)[:i]); R = rot((0, 1, 0), (12, -16, 26)[i]); at = V(px - .02, y, HZ); box(at, (.085, h * .82, .058), paper, R)
    for s in (-1, 1):
        box(at + V(0, s * h * .85, 0), (.090, .004, .062), c, R, .002)
    box(at + R @ V(-.088, 0, 0), (.004, h * .85, .062), c, R, .002)
ell((px + .105, py + .030, HZ + .05), (.052, .034, .045), mat('pan', (.42, .22, .07), .7, noise=.4, scale=18, bump=.3))
heart((px - .01, py + .20, HZ + .01), 1.25, red)
fire = mat('fuego', (.8, .3, .05), .5, emit=(1, .45, .1, 1.2))
for i in range(5):
    tube([(px - .01 + (i - 2) * .010, py + .235, HZ + .01), (px - .01 + (i - 2) * .016, py + .262, HZ + .01), (px - .01 + (i - 2) * .012, py + .292 - abs(i - 2) * .010, HZ + .01)], .006, fire, radii=[1.1, .8, .1])
tube([(px + .075, py + .05, HZ - .06), (px + .075, py + .30, HZ - .06)], .008, wood); tube([(px + .020, py + .23, HZ - .06), (px + .130, py + .23, HZ - .06)], .008, wood)
for i in range(4):
    tube([(px - .11, py + .02, HZ + .06), (px - .15 - i * .012, py - .03, HZ + .10), (px - .15 - i * .014, py - .12 - .02 * i, HZ + .10)], .0035, wood, kind='BEZIER')
# the words on their ribbons
ink = mat('tinta', (.045, .030, .018), .8)
def ribbon(c, w, h, s, size, sag=.02):
    c = np.asarray(c, float); X = np.linspace(-1, 1, 81); e = lambda x: max(0, abs(x) - .86)
    F = lambda x, y: c + V(x * w, y * h - sag * (1 - x * x) + .15 * e(x), .007 * math.sin(x * 5) - .35 * e(x))
    mesh('cinta', np.array([F(x, y) for y in (-1, 1) for x in X]), np.array([[i, i + 1, i + 82, i + 81] for i in range(80)]), paper)
    n = len(s)
    for i, ch in enumerate(s):
        if ch == ' ': continue
        x = (i - (n - 1) / 2) / (n - 1) * 1.60; d = F(min(.86, x + .02), 0) - F(max(-.86, x - .02), 0)
        t_ = text(ch, ink, F(x, -.06) + V(0, 0, .010), rot((0, 0, 1), math.degrees(math.atan2(d[1], d[0]))) @ rot((0, 1, 0), -math.degrees(math.atan2(d[2], d[0]))), size, FONT, .001); t_.visible_shadow = False
ribbon((HX - .50, .985, HZ + .15), .155, .034, 'NI MAS', .058, .012)
ribbon((HX + .50, .985, HZ + .15), .175, .034, 'NI MENOS', .054, .012)
ribbon((.02, .135, 1.14), .54, .056, 'FINIS GLORIÆ MVNDI', .088, -.012)

# ---------------------------------------------------------------- light: a glory above, a lamp at the left
def glory():
    m = D.materials.new('gloria')
    if not m.node_tree: m.use_nodes = True
    T, L = m.node_tree.nodes, m.node_tree.links; T.clear(); o, a, e, t, i = (T.new('ShaderNode' + k) for k in ('OutputMaterial', 'AddShader', 'Emission', 'BsdfTransparent', 'TexImage')); i.image = D.images.load(OUT + '/gloria.png')
    L.new(i.outputs[0], e.inputs[0]); e.inputs[1].default_value = .85; L.new(e.outputs[0], a.inputs[0]); L.new(t.outputs[0], a.inputs[1]); L.new(a.outputs[0], o.inputs[0])
    mesh('gloria', [[-1.0, 1.10, -.62], [1.0, 1.10, -.62], [1.0, 2.75, -.62], [-1.0, 2.75, -.62]], np.array([[0, 1, 2, 3]]), m, [[0, 0], [1, 0], [1, 1], [0, 1]])
glory()
puff = mat('nube', (.30, .22, .15), .95, noise=.3, scale=5, sheen=.3)            # the cloud it comes out of
for x, y, z, r in ((.10, 2.16, -.20, .15), (.26, 2.10, -.16, .17), (.42, 2.17, -.28, .18), (-.06, 2.22, -.28, .16), (.20, 2.26, -.10, .18), (.58, 2.10, -.40, .15), (-.24, 2.25, -.40, .17), (-.42, 2.18, -.46, .14), (.73, 2.18, -.46, .14)):
    ell((x, y, z), (r * 1.15, r * .72, r * .8), puff)
world((.030, .026, .034), .22)
light('AREA', (-2.6, 2.5, 2.9), (.0, .35, .1), 92, (1, .79, .52), .55)
light('SPOT', (.0, 2.9, .5), (.0, .4, -.3), 62, (1, .78, .45), .25, 62, .8)
light('POINT', (.12, 1.93, -.42), (0, 0, 0), 9, (1, .80, .50), .10)
light('AREA', (2.6, 1.4, 2.2), (.6, .4, -.8), 9, (.65, .72, 1), 1.0)
light('POINT', (.72, 1.0, -.55), (0, 0, 0), 3.2, (1, .70, .40), .15)
light('POINT', (-.80, 1.25, -.75), (0, 0, 0), 2.0, (1, .70, .40), .15)
light('POINT', (.25, 1.15, -.55), (0, 0, 0), 1.2, (1, .74, .44), .10)
camera((0, 2.10, 5.0), (0, .90, 0), 28.4)
render(OUT + '/finis.png')
