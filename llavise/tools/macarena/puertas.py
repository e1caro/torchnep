# The eighteen doors of the fence of the barbican: each one carved as relief in metres, painted, and then lived in.
#   python puertas.py outDir [only=3,7]     writes outDir/valla.npz (colour, relief, roughness, metal), as tools/materiales/superficies.py does;
# then tools/materiales/luz.py (Blender) adds the light of the sky and puertas_hoja.py packs the maps. A sheet of 6 x 6 m, six doors to
# a row, every door in the lower left corner of its 1 x 2 m. What happened to each is written beside it. The outlines (w, h, arch, holes)
# are the same as PUERTAS in js/puertas_valla.js: change both.
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'materiales'))
import numpy as np
from ruido import Campo, sst, rgb, mix
from concurrent.futures import ProcessPoolExecutor
Q = 1024; P = np.interp; PI = np.pi
#         w     h     arch  thickness is the game's business
FORMA = [(.90, 1.98, 0), (.86, 1.96, 0), (.80, 1.98, 0), (.62, 1.90, 0), (.92, 1.98, 1), (.98, 1.84, 0),
         (.88, 1.96, 0), (.84, 1.98, 0), (.80, 1.96, 0), (.78, 1.92, 0), (.90, 1.94, 0), (.86, 1.96, 0),
         (.94, 1.98, 0), (.98, 1.70, 0), (.76, 1.98, 0), (.94, 1.88, 0), (.84, 1.98, 2), (.88, 1.94, 0)]


class Hoja:
    """One leaf on the bench. h relief, hz where the grain lies flat, m brass, fe iron, b number of the board, pt how much paint, vid glass."""

    def __init__(s, k):
        s.k = k; s.w, s.h_, s.arco = FORMA[k]; s.C = C = Campo(2 * Q, 2.0, 211 + k * 7); s.r = C.rng; c = np.s_[:, :Q]; s.c = c; s.U, s.V = C.x[c], C.y[c]
        z = lambda: np.zeros((2 * Q, Q), np.float32); s.h, s.hz, s.m, s.fe, s.b, s.pt, s.vid = (z() for _ in range(7)); s.post = []

    def rect(s, a, b, c, d): return np.minimum(np.minimum(s.U - a, b - s.U), np.minimum(s.V - c, d - s.V))
    def seg(s, x0, y0, x1, y1):
        dx, dy = x1 - x0, y1 - y0; t = np.clip(((s.U - x0) * dx + (s.V - y0) * dy) / (dx * dx + dy * dy + 1e-9), 0, 1); return np.hypot(s.U - x0 - t * dx, s.V - y0 - t * dy)
    def pon(s, w, h, metal=None, z=0.0):
        s.h[w] = np.maximum(s.h[w], (z + h)[w]) if metal is not None else h[w]
        if metal == 'm': s.m[w] = 1
        if metal == 'fe': s.fe[w] = 1; s.m[w] = 0
    def clavo(s, u, v, R=0.014, alto=0.011, metal='fe', pet=0, z=0.0, doblado=0):
        d = np.hypot(s.U - u, s.V - v); g = np.arctan2(s.V - v, s.U - u); e = R * (1 + (0.10 * np.cos(pet * g) if pet else 0.03 * np.cos(3 * g + u * 40))); k = alto * 0.42 * np.sqrt(np.clip(1 - (d / e) ** 2, 0, 1)) + alto * 0.58 * np.sqrt(np.clip(1 - (d / (R * 0.55)) ** 2, 0, 1)); s.pon(d < e, k + (0.0015 if pet else 0), metal, z)
    def tablas(s, n, gap=0.006, u0=0, u1=None, desg=0.05):
        u1 = u1 or s.w; r = s.r; x = u0 + np.concatenate([[0], np.cumsum(1 + (r.random(n) - 0.5) * desg * 4)]); x = u0 + (x - u0) / (x[-1] - u0) * (u1 - u0); i = np.clip(np.searchsorted(x, s.U.ravel(), 'right') - 1, 0, n - 1).reshape(s.U.shape); e = np.minimum(s.U - x[i], x[i + 1] - s.U); w = (s.U >= u0) & (s.U <= u1)
        s.h[w] = (P(e, [0, gap * 0.5, gap * 1.6], [-0.011, -0.007, 0]) + ((r.random(n) - 0.5) * 0.004)[i] + ((r.random(n) - 0.5) * 0.004)[i] * (s.U - (x[i] + x[i + 1]) / 2) / 0.1)[w]; s.b[w] = (i * 7.31 + 1)[w]
    def travesano(s, v, hh=0.06, z=0.020, a=0.02, b=None, clavos=True, n=0):
        d = s.rect(a, (b or s.w - 0.02), v - hh, v + hh); w = d > 0; s.h[w] = P(d, [0, 0.005, 0.02], [0.004, z - 0.002, z])[w]; s.hz[w] = 1; s.b[w] = v * 31
        if clavos: [s.clavo(u, v + dv, 0.009, 0.005, 'fe', 0, z) for u in np.linspace(a + 0.05, (b or s.w - 0.02) - 0.05, n or 6) for dv in (-hh * .5, hh * .5)]
    def bastidor(s, *vs):      # rails, where the grain runs across
        for v, hh in vs: s.hz[np.abs(s.V - v) < hh] = 1
    def panel(s, u0, u1, v0, v1, campo=True, rise=0.010, hondo=0.014, arco=0):
        d = s.rect(u0, u1, v0, v1)
        if arco: r = (u1 - u0) / 2; d = np.where(s.V > v1 - r, np.minimum(r - np.hypot(s.U - (u0 + u1) / 2, s.V - (v1 - r)), s.V - v0), d)
        xs, hs = ([0, .004, .012, .022, .030, .034, .044, .085, .092], [0, .008, .012, .007, -.002, -hondo, -hondo, -hondo + rise, -hondo + rise + .002]) if campo else ([0, .004, .012, .022, .030], [0, .007, .010, .002, -hondo]); w = d > 0
        s.h[w] = P(d, xs, hs)[w]; s.hz[w] = 0; e = w & (d < .032) & (np.minimum(s.V - v0, v1 - s.V) < np.minimum(s.U - u0, u1 - s.U)); s.hz[e] = 1; s.b[w] += u0 * 5 + v0 * 9
    def chapa(s, u0, u1, v0, v1, metal='fe', z=0.0035, r=0.0):
        d = s.rect(u0, u1, v0, v1); w = d > 0; s.pon(w, P(d, [0, 0.0015], [0.001, z]) + s.h * 0, metal); return w
    def bocallave(s, u, v, R=0.026, metal='m', forma=0):
        d = np.hypot((s.U - u) / (1.0 if forma else 0.72), s.V - v); w = d < R; s.pon(w, P(R - d, [0, .002, .006], [.001, .004, .005]), metal, 0.0)
        k = np.minimum(np.hypot(s.U - u, s.V - v - R * .22) - R * .24, np.maximum(np.abs(s.U - u) - R * (.10 + 0.10 * np.clip((v - s.V) / R, 0, 1)), np.maximum(s.V - v - R * .2, v - R * .62 - s.V))) < 0; s.h[k] = -0.012; s.post.append(lambda c, R_, k=k: (np.where(k[..., None], rgb(9, 7, 6), c), R_))
    def aldaba(s, u, v, R=0.055, metal='m', gasto=0.0):
        s.clavo(u, v, 0.034, 0.018, metal, 8); d = np.abs(np.hypot(s.U - u, s.V - (v - R * .95)) - R); g = 0.0085 * (1 - gasto * 0.45 * (s.V < v - R * 1.2)); w = d < g; s.pon(w, 0.012 + np.sqrt(np.clip(g ** 2 - d ** 2, 0, 1)), metal); s.clavo(u, v - R * 1.95, 0.016, 0.020, metal)
    def bisagra(s, v, L=0.34, lado=0, z=0.004):      # a strap forged by hand, with its tail
        x = s.U if lado == 0 else s.w - s.U; hw = np.where(x < L * .72, 0.022 - 0.008 * x / L, 0.020 * np.sqrt(np.clip(1 - ((x - L * .86) / (L * .15)) ** 2, 0, 1))); d = hw - np.abs(s.V - v); w = (d > 0) & (x < L); s.pon(w, P(d, [0, .002], [.001, z]) + s.h * 0, 'fe'); [s.clavo(q if lado == 0 else s.w - q, v, 0.007, 0.004, 'fe', 0, z) for q in (0.05, L * .42, L * .86)]
    def sombra(s, fn): s.post.append(fn)      # fn(c, R) -> c, R: what the years did
    def raya(s, segs, wd, hondo, col, op=0.8, moja=0.0):
        d = np.min([s.seg(*q) for q in segs], 0) + s.C.fbm(30, 200, 0.4)[s.c] * wd * 0.25; k = np.exp(-(d / wd) ** 2); s.h -= k * hondo; s.post.append(lambda c, R, k=k: (mix(c, rgb(*col), np.clip(k * op, 0, 1)), R + k * moja)); return k

    def acaba(s, madera, pintura=None, salta=0.5, sucio=1.0, vieja=0.0):
        C, c = s.C, s.c; h, U, V = s.h, s.U, s.V; f = lambda *a, **k: C.fbm(*a, **k)[c]; u = lambda *a, **k: C.u(*a, **k)[c]; e = s.rect(0, s.w, 0, s.h_)
        if s.arco: r = s.w / 2; cy = s.h_ - (r if s.arco == 1 else 0.24); d2 = (r - np.hypot(U - r, V - cy)) if s.arco == 1 else (np.hypot(r, 0.24) and (0.24 ** 2 + r * r) / (2 * 0.24) - np.hypot(U - r, V - (s.h_ - (0.24 ** 2 + r * r) / (2 * 0.24)))); e = np.where(V > cy, np.minimum(d2, np.minimum(U, s.w - U)), e)
        h += P(e, [0, .003, .008], [-.014, -.004, 0]) * (e < .008); br = np.random.default_rng(5 + s.k).random(4096).astype(np.float32); tono = br[(np.abs(s.b + s.hz * 3.3) * 13.7).astype(np.int64) % 4096]
        gv, gh = f(24, 260, .45, ay=.035), f(24, 260, .45, ax=.035); g = np.where(s.hz > .5, gh, gv); f2 = np.where(s.hz > .5, f(5, 40, .9, ax=.06), f(5, 40, .9, ay=.06)); met = np.maximum(s.m, s.fe); wood = 1 - np.maximum(met, s.vid); bl = lambda a, q: __import__('scipy.ndimage', fromlist=['x']).gaussian_filter(a, q * Q)
        cav = bl(h, .010) - h; deep = np.clip(bl(cav * wood, .002) / .006, -1, 1); crack = np.maximum(-g - 1.75 + 0.3 * vieja, 0); h += wood * (g * .00020 * (1 + vieja) - crack * .0011)
        base = rgb(*madera); col = base * (1 + .08 * f2 + .10 * np.clip(g, -2, 2) + (tono - .5) * .28)[..., None] * (1 + f(1.5, 12, 1.) * .06)[..., None]; col = mix(col, rgb(142, 134, 122), sst(.45, 1, u(1, 9, 1)) * .55 * vieja); R = .62 + .1 * u(8, 90, .7) + .1 * vieja; pint = np.zeros_like(h)
        if pintura:
            capas = [np.array(q, np.float32) for q in pintura]; ch = f(5, 160, .62) + .9 * np.maximum(-deep, 0) + 1.0 * sst(.5, 0, V) - 0.3 * deep; low = np.zeros_like(h)
            for q, pc in enumerate(capas):      # the first coat is the oldest: each later one has come off a little more
                t = 2.35 - salta * 1.5 + (len(capas) - 1 - q) * .55; on = sst(t + .10, t - .02, ch + .25 * f(20, 120, .5)) * wood; p2 = pc * (1 + f(2, 20, .9) * .05 + f(30, 200, .3, ay=.08) * .025)[..., None]; edge = np.exp(-((ch - t) / .09) ** 2) * wood; col = mix(col, p2, on); h += on * .00035; col = mix(col, p2 * 1.12 + 6, edge * on * .5); low = np.maximum(low, on)
            sol = (.24 + .30 * u(.8, 7, 1.0)) * low; col = mix(col, col.mean(-1, keepdims=True) * 1.10 + 6, sol)
            pint = low; R = R * (1 - pint) + pint * (.50 + .12 * u(4, 60, .8))
        gasta = sst(.25, .9, -deep) * wood; col = mix(col, col * 1.28 + 8, gasta * .5 * (1 - .5 * pint)); col = mix(col, rgb(26, 20, 16), np.clip(sst(.1, .9, deep) * .66 + np.clip(crack, 0, 1) * .6 * (1 - .5 * pint), 0, 1) * wood)
        pie = sst(.40, 0, V + f(3, 40, .8) * .07); col = mix(col, rgb(108, 92, 72), pie * .42 * wood * sucio); mano = np.exp(-((V - 1.02) / .22) ** 2) * sst(s.w * .55, s.w, U) * u(2, 14, .8); col = mix(col, rgb(50, 38, 28), mano * .35 * wood * sucio); R = R - mano * .12 * wood; chor = sst(.7, 1, C.u(2.2, 30, .7, ay=.07)[c]); col = mix(col, rgb(70, 60, 50), chor * .22 * wood * sucio)
        bron = mix(rgb(112, 84, 48), rgb(176, 138, 80), sst(-1, 1.5, f(10, 160, .6) - deep)); bron = mix(bron, rgb(70, 92, 78), sst(1.0, 2.4, f(8, 120, .6) + deep) * .6); hier = mix(rgb(44, 42, 42), rgb(104, 62, 38), sst(.2, 1.9, f(10, 200, .6) + deep * .5)); col = mix(col, bron, s.m); col = mix(col, hier, s.fe * (1 - s.m)); R = R * wood + s.m * .42 + s.fe * (1 - s.m) * .66 + s.vid * .14
        oxi = bl(s.fe * (1 - s.m), .012) * np.clip(1 - s.fe, 0, 1); og = np.maximum.accumulate((s.fe > .5)[::-1], 0)[::-1]; col = mix(col, rgb(120, 62, 34), np.clip(oxi * 1.0, 0, .55) * wood)      # rust weeps from the nails
        for fn in s.post: col, R = fn(col, R)
        fuera = e < 0; col[fuera] = rgb(38, 30, 24); return np.clip(col, 0, 255), h, np.clip(R, .05, 1), np.maximum(s.m * .92, s.fe * .55 * (1 - s.m))


def tizas(s, x, y, n, H=.05, gap=.018, col=(226, 222, 210), op=.75):      # a count: four strokes and one across
    r = s.r; q = []
    for i in range(n):
        g = i // 5; j = i % 5; X = x + g * gap * 6.2
        q.append((X + j * gap + r.normal(0, .002), y + r.normal(0, .004), X + j * gap + r.normal(0, .003), y + H + r.normal(0, .004)) if j < 4 else (X - gap * .7, y + .008, X + gap * 3.8, y + H - .006))
    s.raya(q, .0030, 0, col, op)


def hoja(k):
    s = Hoja(k); r = s.r; W, H = s.w, s.h_; U, V = s.U, s.V; f = lambda *a, **q: s.C.fbm(*a, **q)[s.c]; u = lambda *a, **q: s.C.u(*a, **q)[s.c]
    if k == 0:      # THE HOUSE. A green that somebody chose; the knocker thin where the hands went; no number; low down, the dent of a forehead aged two; a hatch at the height of the eyes
        s.bastidor((.09, .09), (.80, .07), (1.89, .09)); s.panel(.11, .42, .19, .72); s.panel(.48, .79, .19, .72); s.panel(.11, .79, .89, 1.21); s.hz[(np.abs(V - 1.255) < .035) | (np.abs(V - 1.765) < .035)] = 1
        d = s.rect(.24, .66, 1.30, 1.72); s.h[d > 0] = P(d, [0, .003, .006, .012, .05, .056, .062], [-.012, -.010, .004, .007, .007, .001, -.003])[d > 0]; s.b[d > 0] = 77; q = s.rect(.31, .59, 1.37, 1.65); [s.clavo(a, b, .012, .010, 'm', 6, .001) for a in (.355, .45, .545) for b in (1.415, 1.51, 1.605)]
        s.aldaba(.45, 1.155, .058, 'm', 1.0); s.bocallave(.835, 1.02, .030, 'm'); s.clavo(.635, 1.51, .013, .016, 'm', 0, .006)
        gol = np.hypot((U - .30) / 1.15, V - .505); dent = np.exp(-(gol / .050) ** 4); s.h -= dent * .012; ra = [(.30 + .02 * np.cos(a), .505 + .018 * np.sin(a), .30 + (.062 + .02 * np.sin(a * 5)) * np.cos(a + .2), .505 + .058 * np.sin(a + .2)) for a in (0.4, 1.7, 2.9, 4.4, 5.4)]; s.raya(ra, .0018, .0012, (40, 30, 24), .8); s.sombra(lambda c, R: (mix(c, rgb(136, 112, 84), np.exp(-((gol - .012) / .034) ** 4) * .62), R))
        [s.clavo(*p, .010, .001, 'fe') for p in ()]; hue = [(.035, v) for v in (.30, .95, 1.62)] + [(.865, v) for v in (.42, 1.30, 1.75)]      # nail holes, clean ones: drawn one by one from the other side
        for a, b in hue: d2 = np.hypot(U - a, V - b); s.h[d2 < .0055] = -.02; s.sombra(lambda c, R, d2=d2: (mix(c, rgb(16, 11, 8), (d2 < .0058) * 1.), R)); s.sombra(lambda c, R, d2=d2: (mix(c, rgb(148, 116, 80), np.exp(-((d2 - .010) / .004) ** 2) * .7), R))
        mano = np.exp(-((U - .45) / .13) ** 2 - ((V - 1.05) / .10) ** 2); s.sombra(lambda c, R: (mix(c, rgb(150, 132, 92), mano * .45 * u(8, 80, .6)), R - mano * .14)); return s.acaba((112, 78, 50), [(118, 74, 48), (46, 92, 74)], .42, .8)
    if k == 1:      # THE SHOEMAKER. He pushed it with his foot, his hands were full: the lower right worn to the wood and shiny; a patch of leather; tacks stuck in at hand height
        s.tablas(5); s.travesano(.24, .07); s.travesano(1.02, .065); s.travesano(1.74, .07); s.bocallave(.80, 1.13, .024, 'fe'); d = s.rect(.10, .36, .50, .74); s.h[d > 0] = P(d, [0, .003], [.002, .0055])[d > 0]
        t = np.linspace(.015, .245, 9); [s.clavo(.10 + a, b, .0045, .004, 'm', 0, .005) for a in t for b in (.515, .725)]; [s.clavo(a, .50 + b, .0045, .004, 'm', 0, .005) for a in (.115, .345) for b in t[1:-1]]
        cuero = d > 0; s.sombra(lambda c, R: (np.where((cuero & (s.m < .5))[..., None], rgb(92, 52, 30) * (1 + .12 * f(10, 120, .6))[..., None], c), np.where(cuero, .45, R))); [s.clavo(.56 + r.random() * .16, 1.17 + r.random() * .10, .004, .005, 'fe') for _ in range(17)]
        pat = np.exp(-(((U - .60) / .17) ** 2 + ((V - .20) / .115) ** 2)) + .25 * f(8, 60, .6) * np.exp(-(((U - .60) / .24) ** 2 + ((V - .22) / .17) ** 2)); g = sst(.30, .62, pat); s.h -= g * .0035; s.sombra(lambda c, R: (mix(c, mix(rgb(150, 112, 74), rgb(60, 42, 30), sst(.3, 1.5, f(6, 90, .7)) * .5), g * .92), R - g * .2)); s.raya([(.52 + i * .035, .11 + r.random() * .05, .60 + i * .035, .19 + r.random() * .08) for i in range(6)], .0022, .0010, (44, 32, 24), .6)
        return s.acaba((104, 74, 48), [(118, 52, 40)], .45)
    if k == 2:      # THE CHILD. A cream door of inside the house; on its edge the heights, with a year each: one, two, three, four, five, six. No seven
        s.bastidor((.10, .10), (.98, .08), (1.89, .09)); s.panel(.11, .69, .21, .88, True, .008, .010); s.panel(.11, .69, 1.08, 1.78, True, .008, .010); s.bocallave(.745, 1.0, .022, 'm'); s.clavo(.745, 1.075, .022, .028, 'm')
        ed = [.74, .855, .95, 1.03, 1.105, 1.175]; seg = lambda p: [(.118 + (a + r.normal(0, .02)) * .030, y0 + b * .044, .118 + (c + r.normal(0, .02)) * .030, y0 + d * .044) for a, b, c, d in p]; N7 = {1: [(.2, .7, .5, 1), (.5, 1, .5, 0)], 2: [(0, .8, .3, 1), (.3, 1, .8, .8), (.8, .8, 0, 0), (0, 0, .9, 0)], 3: [(0, 1, .8, 1), (.8, 1, .35, .58), (.35, .58, .85, .25), (.85, .25, 0, 0)], 4: [(.6, 0, .6, 1), (.6, 1, 0, .35), (0, .35, .95, .35)], 5: [(.85, 1, .1, 1), (.1, 1, .08, .55), (.08, .55, .8, .4), (.8, .4, .5, 0), (.5, 0, 0, .05)], 6: [(.7, 1, .1, .4), (.1, .4, .3, 0), (.3, 0, .8, .2), (.8, .2, .15, .5)]}
        for i, y in enumerate(ed): s.raya([(.006, y, .175 + r.normal(0, .012), y + r.normal(0, .003))], .0032, .0030, (44, 32, 24), 1.0); y0 = y + .007; s.raya(seg(N7[i + 1]), .0027, .0005, (52, 54, 74), .95)
        man = [(.40 + r.normal(0, .12), .62 + r.normal(0, .10)) for _ in range(5)]; hue = sum(np.exp(-(np.hypot(U - a, V - b) / .032) ** 4) for a, b in man); s.sombra(lambda c, R: (mix(c, rgb(140, 112, 88), np.clip(hue, 0, 1) * .28 * u(20, 140, .4)), R)); return s.acaba((150, 118, 82), [(120, 146, 140), (224, 212, 184)], .22, .7)
    if k == 3:      # THE WARDROBE. Walnut veneer with a figure like a butterfly; the oval of the mirror, gone; the brass of a small key; the cheap ply lifting at the foot
        s.h += 0; d = s.rect(.05, .57, .06, 1.84); w = (d > 0) & (d < .022); s.h[w] = P(d, [0, .004, .011, .018, .022], [0, .006, .008, .004, 0])[w]; o = 1 - np.sqrt(((U - .31) / .185) ** 2 + ((V - 1.18) / .47) ** 2); w = o > 0; s.h[w] = P(o, [0, .03, .08, .11], [.002, .009, .007, -.009])[w]; ov = o > .11; s.bocallave(.57, 1.0, .020, 'm'); s.b[ov] = 9; [s.clavo(.31 + .15 * np.cos(a), 1.18 + .40 * np.sin(a), .004, .003, 'fe', 0, -.009) for a in np.linspace(0, 2 * PI, 9)[:-1]]
        x = np.abs(U - .31); agua = np.sin((np.hypot(x * 2.4, (V - .75) * .55) + .05 * f(2, 12, 1.1)) * 95 + f(3, 30, .9) * 1.2); s.sombra(lambda c, R: (np.where(ov[..., None], rgb(150, 126, 94) * (1 + .06 * f(5, 90, .6, ay=.05))[..., None], c * (1 + .17 * agua * (s.m < .5))[..., None]), np.where(ov, .8, R - .22)))
        fu = sst(.55, 1.2, f(4, 60, .7) + 1.3 * sst(.32, 0, V)) * (V < .42); s.h -= fu * .0016; s.sombra(lambda c, R: (mix(c, rgb(176, 148, 108), fu * .9), R + fu * .3)); return s.acaba((96, 56, 34), None, 0, .5)
    if k == 4:      # THE CONVENT. Oak and big nails, a round top, a grille of iron to look before opening; the pale mark of a cross that hung there two hundred years
        s.tablas(4, .007); [s.clavo(a, b, .021, .016, 'fe', 4) for b in (.16, .44, .72, 1.00, 1.28) for a in (.10, .33, .59, .82)]; s.chapa(.30, .62, 1.38, 1.66, 'fe', .010); d = s.rect(.34, .58, 1.42, 1.62); s.h[d > 0] = -.022; hueco = d > 0; s.fe[hueco] = 0
        for a in np.linspace(.37, .55, 4): q = np.abs(U - a); w = (q < .006) & (d > -.01); s.pon(w, .006 + np.sqrt(np.clip(.006 ** 2 - q ** 2, 0, 1)), 'fe')
        for b in np.linspace(1.45, 1.59, 4): q = np.abs(V - b); w = (q < .006) & (d > -.01); s.pon(w, .009 + np.sqrt(np.clip(.006 ** 2 - q ** 2, 0, 1)), 'fe')
        neg = hueco & (s.fe < .5); s.sombra(lambda c, R: (np.where(neg[..., None], rgb(10, 8, 7), c), R)); cz = np.maximum(s.rect(.435, .485, .78, 1.24), s.rect(.32, .60, 1.05, 1.10)); g = sst(-.004, .006, cz); s.sombra(lambda c, R: (mix(c, c * 1.55 + 16, g * .75 * (s.fe < .5)), R)); s.bisagra(.30, .42); s.bisagra(1.28, .42); return s.acaba((74, 52, 36), None, 0, 1, .55)
    if k == 5:      # THE STABLE. The half below of a door for mules: its top edge eaten in bites, two moons where a hoof hit, a ring, and the smooth place where a flank leaned
        s.tablas(6, .010, desg=.09); s.travesano(.28, .08, .026); s.travesano(1.42, .08, .026); dd = np.abs((V - .28) - (U - .04) * 1.25) * .625; w = (dd < .055) & (V > .36) & (V < 1.34) & (U > .03) & (U < .95); s.h[w] = P(.055 - dd, [0, .005, .02], [.004, .022, .024])[w]; s.b[w] = 55; s.hz[w] = 1
        m = H - .012 - .055 * np.maximum(f(5, 24, 1.0), 0) * sst(.05, .2, U) * sst(W - .05, W - .2, U); g = sst(-.02, .012, V - m); s.h -= g * .02; s.sombra(lambda c, R: (mix(c, rgb(166, 136, 98) * (1 + .15 * f(20, 200, .4, ay=.2))[..., None], sst(.02, .5, g) * .9), R)); q = np.abs(np.hypot(U - .74, V - .62) - .062); lu = (q < .017) & ((V < .645) | (np.abs(U - .74) > .05)); s.h[lu] -= .009; q2 = np.abs(np.hypot(U - .56, V - .49) - .062); l2 = (q2 < .015) & (V < .51); s.h[l2] -= .007
        s.sombra(lambda c, R: (mix(c, rgb(46, 34, 26), (lu | l2) * .6), R)); s.clavo(.80, 1.12, .020, .015, 'fe'); q = np.abs(np.hypot(U - .80, V - 1.055) - .055); w = q < .008; s.pon(w, .012 + np.sqrt(np.clip(.008 ** 2 - q ** 2, 0, 1)), 'fe'); li = np.exp(-(((V - 1.05) / .20) ** 2)) * u(1.5, 8, 1); s.sombra(lambda c, R: (mix(c, rgb(120, 94, 68), li * .35), R - li * .25)); return s.acaba((98, 78, 56), None, 0, 1.3, .9)
    if k == 6:      # THE TAVERN. The counts of those who paid later, in chalk, and nobody rubbed them out; the brass plate to push; a ring of wine
        s.bastidor((.10, .10), (.74, .07), (1.88, .09)); s.panel(.11, .77, .21, .66, False); d = s.rect(.11, .77, .82, 1.78); s.h[d > 0] = P(d, [0, .006, .016, .022], [0, .008, .003, -.008])[d > 0]; piz = d > .02; s.chapa(.80, .86, .95, 1.22, 'm', .003); [s.clavo(.83, v, .005, .003, 'fe', 0, .003) for v in (.97, 1.20)]
        s.sombra(lambda c, R: (np.where(piz[..., None], mix(rgb(38, 42, 40), rgb(92, 94, 88), sst(.35, 1, u(2, 20, .9)) * .4), c), np.where(piz, .82, R)))
        for (x, y, n) in ((.17, 1.66, 13), (.17, 1.56, 21), (.17, 1.46, 5), (.17, 1.36, 17), (.17, 1.26, 9), (.17, 1.16, 24), (.17, 1.06, 3), (.17, .96, 11)): tizas(s, x, y, n, .055)
        an = np.abs(np.hypot(U - .58, V - .40) - .036); s.sombra(lambda c, R: (mix(c, rgb(96, 24, 34), np.exp(-(an / .003) ** 2) * .7), R)); return s.acaba((92, 60, 38), [(76, 30, 28)], .35)
    if k == 7:      # THE SCHOOL. Grey green up to the height of a child and ink from there down; hooks for eleven coats, one torn off; a window for the master, painted over
        s.bastidor((.09, .09), (.82, .06), (1.24, .05), (1.90, .08)); s.panel(.10, .74, .18, .75, False, hondo=.008); s.panel(.10, .74, .88, 1.18, False, hondo=.008); d = s.rect(.12, .72, 1.30, 1.80); s.h[d > 0] = P(d, [0, .008, .014], [0, .006, -.010])[d > 0]; s.vid[d > .014] = 1; vd = d > .014; mu = np.minimum(np.abs(U - .42), np.abs(V - 1.55)); w = (mu < .012) & (d > 0); s.h[w] = .004; s.vid[w] = 0
        vid = s.vid > .5; s.sombra(lambda c, R: (np.where(vid[..., None], rgb(196, 200, 188) * (.80 + .12 * u(3, 60, .7, ay=.2))[..., None], c), np.where(vid, .35, R)))
        for i in range(6):
            a = .13 + i * .116
            if i == 4: hh = np.hypot(U - a, V - 1.235); s.h[hh < .004] = -.01; s.sombra(lambda c, R, hh=hh: (mix(c, rgb(30, 22, 18), (hh < .0045) * .9), R)); continue
            s.chapa(a - .010, a + .010, 1.205, 1.265, 'fe', .003); q = np.abs(np.hypot(U - a, V - 1.215) - .018); w = (q < .005) & (V < 1.22); s.pon(w, .010 + np.sqrt(np.clip(.005 ** 2 - q ** 2, 0, 1)), 'fe'); s.clavo(a, 1.255, .009, .016, 'fe')
        man = f(7, 60, .7) + 1.1 * np.exp(-((V - .55) / .28) ** 2); g = sst(1.9, 2.2, man); s.sombra(lambda c, R: (mix(c, rgb(28, 34, 66), g * .85), R)); q = []; [q.extend([(x, y, x + r.normal(0, .02), y + r.normal(.03, .01)), (x + .02, y, x + .02 + r.normal(0, .012), y + .03)]) for x, y in [(.14 + r.random() * .5, .30 + r.random() * .4) for _ in range(9)]]; s.raya(q, .0015, .0016, (190, 184, 166), .7); return s.acaba((140, 110, 78), [(196, 190, 168), (104, 124, 108)], .28, .8)
    if k == 8:      # THE CHEMIST. Glass to the waist in small panes, one of them mended with board; white enamel gone yellow; the shade of letters that were peeled off
        s.bastidor((.10, .10), (.74, .08), (1.88, .08)); s.panel(.11, .69, .21, .65, True, .006, .009); d = s.rect(.11, .69, .84, 1.78); s.h[d > 0] = -.002
        for i in range(2):
            for j in range(4):
                a, b = .125 + i * .287, .852 + j * .233; q = s.rect(a, a + .263, b, b + .212); w = q > 0; tapa = (i, j) == (1, 1); s.h[w] = P(q, [0, .005, .009], [.004, .001, -.004 if tapa else -.010])[w]; g = q > .009
                if tapa: s.b[g] = 13; s.sombra(lambda c, R, g=g: (np.where(g[..., None], rgb(156, 124, 86) * (1 + .09 * f(5, 90, .6, ay=.05))[..., None], c), np.where(g, .8, R))); [s.clavo(a + x, b + y, .005, .003, 'fe', 0, -.004) for x in (.025, .238) for y in (.025, .187)]
                else: s.vid[g] = 1
        vd = s.vid > .5; s.sombra(lambda c, R: (np.where(vd[..., None], mix(rgb(30, 40, 40), rgb(120, 128, 118), sst(.4, 1, u(2, 40, .8, ay=.3)) * .5), c), np.where(vd, .16 + .3 * u(3, 40, .8), R))); s.chapa(.735, .775, .93, 1.16, 'm', .003); s.clavo(.755, 1.10, .020, .030, 'm'); s.bocallave(.755, .98, .016, 'fe'); return s.acaba((150, 122, 88), [(214, 206, 180)], .20, .8)
    if k == 9:      # THE KITCHEN. Smoke at the top, grease by the handle, the hole of the cat (its edge polished by the cat), and a nail for the cloth
        s.tablas(5, .005); s.travesano(.42, .055, .016); s.travesano(1.70, .055, .016); q = np.where(V > .15, .085 - np.hypot(U - .20, V - .15), np.minimum(.085 - np.abs(U - .20), V)); g = np.exp(-(q / .012) ** 2) * (q < 0); s.sombra(lambda c, R: (mix(c, rgb(96, 70, 48), g * .8), R - g * .3)); s.h[q > 0] = -.02; hu = q > 0; s.sombra(lambda c, R: (np.where(hu[..., None], rgb(8, 6, 5), c), R))
        s.clavo(.44, 1.28, .006, .022, 'fe'); hum = sst(1.0, 1.9, V + .22 * f(1.5, 9, 1.0)); s.sombra(lambda c, R: (mix(c, rgb(34, 28, 24), hum * .72), R + hum * .1)); gr = np.exp(-((U - .70) / .09) ** 2 - ((V - 1.02) / .16) ** 2); s.sombra(lambda c, R: (mix(c, rgb(70, 50, 32), gr * .7), R - gr * .28)); s.chapa(.69, .73, .92, 1.10, 'fe', .003); s.clavo(.71, 1.07, .015, .024, 'fe'); return s.acaba((120, 88, 58), [(94, 122, 138), (206, 190, 150)], .55)
    if k == 10:     # THE FLOOD. The river stayed eleven days: a line as straight as a ruler, mud below and paint above, and the veneer of the panels swollen
        s.bastidor((.09, .09), (.78, .07), (1.87, .08)); s.panel(.11, .43, .18, .71); s.panel(.48, .79, .18, .71); s.panel(.11, .43, .85, 1.79); s.panel(.48, .79, .85, 1.79); s.bocallave(.845, .98, .022, 'fe'); s.clavo(.845, 1.06, .020, .026, 'm'); y = 1.31 + .004 * f(1, 8, 1.1); ab = sst(.012, -.004, V - y)
        ba = sum(np.exp(-((V - (y - o)) / .005) ** 2) * a for o, a in ((0, 1), (.045, .6), (.10, .45), (.19, .3))); lodo = mix(rgb(148, 126, 94), rgb(112, 94, 70), u(3, 40, .8)); s.h += ab * np.abs(f(6, 50, .8)) * .0009; s.sombra(lambda c, R: (mix(mix(c, lodo, ab * (.55 + .3 * sst(.3, .8, u(1.5, 12, .9)))), rgb(74, 58, 42), np.clip(ba, 0, 1) * .7), R * (1 - ab) + ab * .92)); return s.acaba((108, 76, 48), [(60, 92, 122)], .5, .4)
    if k == 11:     # THE FIRE. Burnt from the lower corner up; whoever put it out got there in time, and kept the door
        s.bastidor((.10, .10), (.90, .07), (1.88, .08)); s.panel(.11, .75, .21, .82); s.panel(.11, .75, .98, 1.79); s.aldaba(.43, .925, .045, 'fe'); s.bocallave(.80, 1.02, .022, 'm'); q = np.hypot((U - W) * .85, V * .72) - .62 + .13 * f(1.5, 10, 1.0) - .10 * np.exp(-((U - .62) / .12) ** 2); g = sst(.10, -.10, q); F1, F2, _, _ = s.C.worley(26, 5, .9, sy=1.8); cr = np.exp(-((F2 - F1)[s.c] / .0045) ** 2); s.h -= g * (.006 + .005 * cr) + sst(-.25, -.5, q) * .012
        s.sombra(lambda c, R: (mix(mix(c, rgb(86, 58, 36), sst(.32, .05, q) * .75), mix(rgb(24, 22, 22), rgb(70, 68, 66), (1 - cr) * sst(.6, 1, u(8, 60, .6)) * .5), g), R * (1 - g) + g * .7)); return s.acaba((112, 78, 50), [(150, 128, 92)], .3)
    if k == 12:     # THE PLAGUE. Whitewash thrown at it in 1649, and a cross in red ochre over the lime; somebody drew a small flower under it, much later
        s.tablas(4, .008, desg=.08); s.travesano(.20, .075, .024); s.travesano(1.76, .075, .024); [s.clavo(a, b, .017, .013, 'fe', 4) for b in (.55, .98, 1.42) for a in (.12, .35, .59, .82)]; cal = sst(-.55, .05, f(2, 60, .8) + 1.1 * np.exp(-(((U - .47) / .42) ** 2 + ((V - 1.05) / .62) ** 2)) - .35); s.h += cal * .0006 * (1 + .4 * f(20, 200, .5))
        s.sombra(lambda c, R: (mix(c, mix(rgb(222, 214, 196), rgb(186, 172, 148), u(3, 50, .7)), cal * .86), R * (1 - cal) + cal * .95)); br = f(20, 300, .3, ay=.05); d1 = np.abs(U - .47 - .012 * np.sin(V * 5)) - .034; d2 = np.abs(V - 1.19 - .02 * (U - .47)) - .032; cz = np.maximum(sst(.006, -.006, d1 + .004 * br) * (V > .72) * (V < 1.50), sst(.006, -.006, d2 + .004 * f(20, 300, .3, ax=.05)) * (U > .20) * (U < .75)); go = sum(np.exp(-((U - a) / .0045) ** 2) * (V < b) * (V > b - l) for a, b, l in ((.452, .73, .17), (.485, .73, .09), (.25, 1.16, .14), (.66, 1.17, .22))); s.sombra(lambda c, R: (mix(c, rgb(140, 40, 26), np.clip(cz * (.78 + .12 * br) + go * .7, 0, .95)), R))
        fl = [(.70 + .016 * np.cos(a), .62 + .016 * np.sin(a), .70 + .034 * np.cos(a), .62 + .034 * np.sin(a)) for a in np.linspace(0, 2 * PI, 7)[:-1]] + [(.70, .600, .694, .53), (.694, .55, .715, .565)]; s.raya(fl, .0032, 0, (62, 84, 140), .85); return s.acaba((92, 68, 48), None, 0, 1, .8)
    if k == 13:     # THE PALACE. A star of eight with its strips and its bronze, sawn off at the top to fit here: whoever did it did not measure the star
        cx, cy = .49, .98; X, Y = U - cx, V - cy; per = .49; hh = np.full(U.shape, -.006, np.float32); gx = (X + per / 2) % per - per / 2; gy = (Y + per / 2) % per - per / 2; a = np.maximum(np.maximum(np.abs(gx), np.abs(gy)), -1); b = (np.abs(gx) + np.abs(gy)) / np.sqrt(2); est = np.minimum(np.maximum(np.abs(gx), np.abs(gy)), b); star = np.minimum(a, b); s8 = np.maximum(np.minimum(np.maximum(np.abs(gx), np.abs(gy)), 9), 0); d = np.abs(np.minimum(np.maximum(np.abs(gx), np.abs(gy)), b) - .115); cin = np.minimum(np.abs(np.abs(gx) - np.abs(gy)) / np.sqrt(2) + 9 * (b < .15), np.minimum(np.abs(np.abs(gx) - .06), np.abs(np.abs(gy) - .06)) + 9 * (np.maximum(np.abs(gx), np.abs(gy)) < .118)); t = np.minimum(d, cin); w = t < .013; hh[w] = P(t, [0, .003, .004, .009, .013], [.006, .006, .009, .009, .003])[w]; s.h[:] = hh; s.b += np.floor((X + 9) / per) * 3 + np.floor((Y + 9) / per) * 7 + (est < .102) * 5
        for i in (-1, 0, 1):
            for j in (-2, -1, 0, 1, 2): s.clavo(cx + i * per, cy + j * per, .040, .024, 'm', 8)
        e = np.minimum(np.minimum(U, W - U), V); w = e < .055; s.h[w] = P(e, [0, .004, .05, .055], [0, .010, .010, .004])[w]; s.hz[w & (V < .055)] = 1; [s.clavo(a, b, .013, .010, 'm', 6, .009) for b in np.arange(.10, 1.68, .175) for a in (.028, W - .028)]; [s.clavo(a, .028, .013, .010, 'm', 6, .009) for a in np.arange(.14, .9, .175)]; cor = sst(H - .02, H - .004, V + .003 * f(30, 200, .3)); s.sombra(lambda c, R: (mix(c, rgb(188, 154, 110), cor), R + cor * .2)); ro = (est < .102) & (t > .013); s.sombra(lambda c, R: (np.where(ro[..., None] & (s.m < .5)[..., None], mix(c, rgb(122, 40, 32), .55), c), R)); return s.acaba((96, 62, 38), None, 0, .8)
    if k == 14:     # THE BARBER. Red, white and blue on the slant, faded to rose, bone and sky; a mirror's four screws; the brass bell plate
        s.h += 0; s.bastidor((.08, .08), (1.92, .06)); s.panel(.10, .66, .17, 1.82, False, hondo=.010); t = (U * .8 + V) / .20; fr = t - np.floor(t); i = np.floor(t).astype(int) % 4; pal = np.array([[168, 82, 78], [214, 204, 184], [98, 124, 146], [214, 204, 184]], np.float32); d = s.rect(.13, .63, .20, 1.79) > 0; can = f(6, 160, .6); s.sombra(lambda c, R: (np.where((d & (can < 1.25))[..., None], pal[i] * (.92 + .06 * f(3, 30, .8))[..., None], c), R)); s.chapa(.695, .735, .90, 1.16, 'm', .003); s.clavo(.715, 1.10, .017, .028, 'm'); s.bocallave(.715, .96, .017, 'fe'); [s.clavo(a, b, .007, .004, 'm', 0, -.010) for a in (.24, .52) for b in (1.22, 1.62)]; som = s.rect(.23, .53, 1.21, 1.63) > 0; s.sombra(lambda c, R: (np.where((som & (s.m < .5))[..., None], c * 1.18 + 6, c), R)); return s.acaba((128, 96, 64), [(206, 196, 172)], .4)
    if k == 15:     # THE BOATMAN. Made of a boat: planks that lap, caulked with tar and oakum, copper nails, the blue of the river; the eye of the prow in one corner
        n = 7; i = np.floor(V / (H / n)); t = V / (H / n) - i; s.h += P(t, [0, .03, .06, 1], [-.010, .013, .014, .002]); s.hz[:] = 1; s.b[:] = i * 5.7 + 2; tar = np.exp(-((t - .02) / .045) ** 2) + np.exp(-((t - .985) / .02) ** 2); s.sombra(lambda c, R: (mix(c, rgb(20, 18, 18), np.clip(tar * (.9 + .4 * f(8, 60, .7)), 0, 1)), R - np.clip(tar, 0, 1) * .3)); [s.clavo(a, (j + .12) * H / n, .007, .005, 'm', 0, .012) for j in range(n) for a in np.arange(.06, W, .117)]
        d = np.hypot((U - .70) / 1.35, V - 1.50); al = np.maximum(sst(.072, .066, d), 0); s.sombra(lambda c, R: (mix(mix(mix(c, rgb(214, 206, 188), al * .85), rgb(28, 34, 50), sst(.034, .030, np.hypot(U - .705, V - 1.50)) * .9), rgb(150, 50, 36), np.exp(-((d - .076) / .006) ** 2) * .75), R)); s.clavo(.10, .95, .018, .02, 'fe'); return s.acaba((116, 92, 66), [(176, 170, 150), (56, 96, 126)], .62, 1, .4)
    if k == 16:     # THE SACRISTY. Six small panels with their mouldings; wax ran down it one Holy Week and nobody dared scrape it; a lock bigger than the door deserves
        s.bastidor((.09, .09), (.62, .05), (1.14, .05), (1.70, .05)); [s.panel(a, a + .29, b, c) for a in (.09, .46) for b, c in ((.18, .57), (.67, 1.09), (1.19, 1.65))]; s.chapa(.70, .82, .83, 1.03, 'fe', .007); [s.clavo(a, b, .008, .006, 'fe', 4, .007) for a in (.715, .805) for b in (.845, 1.015)]; s.bocallave(.76, .94, .026, 'm', 1)
        for a, b, l, wd in ((.24, 1.46, .52, .010), (.262, 1.44, .30, .008), (.285, 1.47, .71, .009), (.225, 1.42, .18, .007), (.55, 1.30, .24, .007)): q = np.abs(U - a - .006 * np.sin(V * 22 + a * 50)) / (wd * (1 + .5 * np.exp(-((V - (b - l)) / .012) ** 2))); w = (V < b) & (V > b - l); k_ = np.sqrt(np.clip(1 - q * q, 0, 1)) * w; s.h += k_ * .006; s.sombra(lambda c, R, k_=k_: (mix(c, rgb(222, 206, 170), sst(.05, .4, k_) * .92), R * (1 - sst(.05, .4, k_)) + .38 * sst(.05, .4, k_)))
        return s.acaba((66, 40, 28), None, 0, .6)
    # 17: THE ONE WHO TRUSTED NOBODY. Nine locks down the edge, a chain, two bolts, an eye to look through. They took the door with all of them shut
    s.tablas(4, .004); s.bastidor((.10, .10),); s.travesano(.16, .07, .014); s.travesano(1.80, .07, .014)
    for i, b in enumerate(np.linspace(.40, 1.62, 9)):
        q = i % 4
        if q == 0: s.chapa(.72, .84, b - .045, b + .045, 'fe', .006); s.bocallave(.78, b, .020, 'fe', 1)
        elif q == 1: s.bocallave(.80, b, .026, 'm', 1)
        elif q == 2: s.chapa(.75, .85, b - .032, b + .032, 'm', .005); s.bocallave(.80, b, .015, 'fe', 1)
        else: s.bocallave(.80, b, .024, 'm')
    for b in (.32, 1.70): s.chapa(.56, .86, b - .028, b + .028, 'fe', .004); q = np.abs(V - b); w = (q < .011) & (U > .54) & (U < .87); s.pon(w, .006 + np.sqrt(np.clip(.011 ** 2 - q ** 2, 0, 1)), 'fe'); s.clavo(.66, b, .010, .024, 'fe')
    [s.pon((np.abs(np.hypot((U - (.50 + j * .026)) / (1.25 if j % 2 else .8), V - (1.215 - .02 * np.sin(j / 8 * PI))) - .012) < .0035), .006 + 0 * U, 'm') for j in range(9)]; s.clavo(.44, 1.52, .017, .008, 'm'); s.clavo(.44, 1.52, .008, .012, 'fe'); return s.acaba((92, 66, 44), [(66, 62, 58)], .32)


def una(k): return k, hoja(k)


if __name__ == '__main__':
    out = sys.argv[1]; os.makedirs(out, exist_ok=True); ks = [int(a) for a in sys.argv[2].split(',')] if len(sys.argv) > 2 else range(18); N = 6 * Q; cm = np.zeros((N, N, 3), np.uint8); hm = np.zeros((N, N), np.float32); rm = np.zeros((N, N), np.uint8); mm = np.zeros((N, N), np.uint8)
    with ProcessPoolExecutor(min(6, len(ks))) as ex:
        for k, (c, h, R, M) in ex.map(una, ks): y, x = (k // 6) * 2 * Q, (k % 6) * Q; s = np.s_[y:y + 2 * Q, x:x + Q]; cm[s] = c + .5; hm[s] = h; rm[s] = R * 255; mm[s] = M * 255; print('PUERTA', k, flush=True)
    np.savez(f'{out}/valla.npz', C=cm, H=hm, R=rm, M=mm, W=6.0)
    from PIL import Image; q = 4; Image.fromarray(cm[::-1][::q, ::q]).save(f'{out}/valla_col.png'); dx = (np.roll(hm, -1, 1) - np.roll(hm, 1, 1)) * Q / 2; dy = (np.roll(hm, -1, 0) - np.roll(hm, 1, 0)) * Q / 2; l = np.clip((-dx * .5 - (-dy) * -.55 * -1 + .75) / np.sqrt(dx * dx + dy * dy + 1), 0, 1.4); Image.fromarray(np.clip(cm * l[..., None], 0, 255).astype(np.uint8)[::-1][::q, ::q]).save(f'{out}/valla_luz.png')
