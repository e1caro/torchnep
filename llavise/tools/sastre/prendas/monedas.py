"""Coins sewn on cloth like the scales of a fish: their faces (a picture of height, drawn here), where each one goes on the pattern, their discs, and how they are painted where the light meshes have no discs.
Generic designs of the coinage of Spain through two thousand years; the heads are nobody's portrait."""
import numpy as np
from scipy.spatial import cKDTree
from tinte import nubes, rgb, suave

LADO = .094                                           # a face takes this much of the pattern in the picture, wider than the coin itself: more points for it
CARAS = ('busto', 'escudo', 'cruz', 'columnas', 'dobla', 'agujero', 'romano', 'cien')
#        name: (colour of the metal in the file, colour in the painted picture, shine, how rough)
METALES = dict(plata=('b9b6ad', 'cfc6ae', .9, .34), niquel=('a39d92', 'c2b8a2', .9, .40), laton=('a88b4b', 'bb8b2b', .9, .38), cobre=('8c5f45', 'ab5c36', .85, .44), bronce=('5e4a30', '775a35', .7, .52), negra=('6d6860', '948a78', .8, .50)); ORDEN = list(METALES)
#        what goes about: share, radius, metal, faces
TIPOS = [(.20, (.0118, .0132), 'laton', (0, 1)), (.15, (.0120, .0138), 'niquel', (0, 1, 5)), (.13, (.0130, .0150), 'niquel', (0, 1)), (.13, (.0128, .0150), 'cobre', (0, 1, 1)), (.12, (.0125, .0165), 'negra', (2, 2, 4)), (.10, (.0135, .0165), 'plata', (0, 1, 3)), (.09, (.0125, .0155), 'bronce', (6, 1, 0)), (.05, (.0135, .0150), 'laton', (4, 6)), (.03, (.0125, .0130), 'cobre', (5,))]
_F = {}


def caras(n=176, letras=True):
    """height (0 to 1) of every face, n points a side, the coin as wide as .93 of it"""
    if (n, letras) in _F: return _F[n, letras]
    from PIL import Image, ImageDraw, ImageFont; from scipy.ndimage import gaussian_filter as gf, zoom
    Z = 4; m = 640; c = m / 2; R = .465 * m; y, x = np.mgrid[0:m, 0:m]; r = np.hypot(x - c, y - c) / R; O = []; P = lambda q: [(c + a * R, c - b * R) for a, b in q]; ell = lambda d, a, b, u, v, f=255: d.ellipse([c + (a - u) * R, c - (b + v) * R, c + (a + u) * R, c - (b - v) * R], fill=f)
    def letrero(im, t, ra, tam, a0=np.pi * 1.22, a1=-np.pi * .22):      # the legend round the edge
        f = ImageFont.load_default(int(tam * R))
        if not letras: return
        for a, q in zip(np.linspace(a0, a1, len(t)), t):
            if q == ' ': continue
            g = Image.new('L', (int(tam * R * 1.6),) * 2, 0); ImageDraw.Draw(g).text((g.width / 2, g.height / 2), q, 255, font=f, anchor='mm', stroke_width=1); g = g.rotate(np.degrees(a) - 90, resample=Image.BICUBIC); im.paste(255, (int(c + np.cos(a) * ra * R - g.width / 2), int(c - np.sin(a) * ra * R - g.height / 2)), g)
    def cabeza(d, s, laurel=False):
        p = [(-.30, -.62), (-.20, -.36), (-.33, -.20), (-.40, .06), (-.36, .34), (-.16, .54), (.10, .56), (.28, .42), (.33, .24), (.34, .12), (.44, -.02), (.36, -.06), (.37, -.14), (.33, -.18), (.35, -.25), (.28, -.36), (.12, -.38), (.12, -.50), (.26, -.62)]; d.polygon(P([(a * s, b) for a, b in p]), fill=205); d.polygon(P([(a * s, b) for a, b in [(-.36, -.02), (-.42, .20), (-.32, .44), (-.12, .58), (.12, .59), (.28, .46), (.10, .38), (-.02, .22), (-.10, .02), (-.22, -.10)]]), fill=250); ell(d, .20 * s, .18, .045, .03, 120); ell(d, -.08 * s, .06, .05, .08, 130)
        if laurel: [ell(d, (-.34 + .11 * i) * s, .24 + .05 * i, .075, .035, 160 if i % 2 else 255) for i in range(7)]
    def cruz_(d, w, l): d.polygon(P([(-w, l), (w, l), (w, w), (l, w), (l, -w), (w, -w), (w, -l), (-w, -l), (-w, -w), (-l, -w), (-l, w), (-w, w)]), fill=235)
    for n_ in CARAS:
        im = Image.new('L', (m, m), 0); d = ImageDraw.Draw(im); borde = np.clip((r - .90) / .02, 0, 1) * np.clip((1.0 - r) / .02, 0, 1)
        if n_ == 'busto': letrero(im, 'UNA PESETA * ESPAÑA 1870 *', .78, .19); cabeza(d, 1)
        elif n_ == 'romano': letrero(im, 'IMP CAES HISP AVG P P', .80, .20, np.pi * 1.1, -np.pi * .1); cabeza(d, -1, True)
        elif n_ == 'escudo':
            letrero(im, 'REYNO DE LAS ESPAÑAS', .79, .19, np.pi * 1.18, -np.pi * .18); d.polygon(P([(-.42, .30), (.42, .30), (.42, -.20), (.30, -.44), (0, -.60), (-.30, -.44), (-.42, -.20)]), fill=150); d.polygon(P([(-.37, .25), (-.02, .25), (-.02, -.10), (-.37, -.10)]), fill=235); d.polygon(P([(.02, -.14), (.37, -.14), (.35, -.24), (.25, -.40), (.02, -.52)]), fill=235); ell(d, .20, .08, .11, .13, 235); ell(d, -.20, -.28, .11, .13, 235); d.polygon(P([(-.34, .36), (.34, .36), (.40, .60), (.22, .48), (.12, .64), (0, .50), (-.12, .64), (-.22, .48), (-.40, .60)]), fill=240)
        elif n_ == 'cruz':
            cruz_(d, .065, .74)
            for a in (1, -1):
                for b in (1, -1):
                    if a * b > 0: d.polygon(P([(a * .34 + u, b * .34 + v) for u, v in ((-.16, -.17), (-.16, .12), (-.09, .12), (-.09, .05), (-.035, .05), (-.035, .19), (.035, .19), (.035, .05), (.09, .05), (.09, .12), (.16, .12), (.16, -.17))]), fill=225)
                    else: ell(d, a * .34, b * .31, .15, .09, 225); ell(d, a * .34 + .10, b * .31 + .12, .08, .08, 225); d.line(P([(a * .34 - .12, b * .31), (a * .34 - .2, b * .31 + .16)]), fill=225, width=14); d.line(P([(a * .34 - .1, b * .31), (a * .34 - .12, b * .31 - .17)]), fill=225, width=14); d.line(P([(a * .34 + .1, b * .31), (a * .34 + .12, b * .31 - .17)]), fill=225, width=14)
            letrero(im, 'HISPANIARVM ET INDIARVM REX', .86, .15, np.pi * 1.45, -np.pi * .45); borde = borde * .4
        elif n_ == 'columnas':
            letrero(im, 'VTRAQVE VNVM * M * 1741 *', .80, .18)
            for a in (1, -1): d.polygon(P([(a * .46 + u, v) for u, v in ((-.07, -.40), (.07, -.40), (.07, .30), (-.07, .30))]), fill=225); d.polygon(P([(a * .46 + u, v) for u, v in ((-.12, .30), (.12, .30), (.10, .46), (-.10, .46))]), fill=240); d.line(P([(a * .60, .05), (a * .33, -.12)]), fill=250, width=22)
            ell(d, 0, .04, .27, .27, 200); ell(d, .05, .09, .15, .19, 250); d.polygon(P([(-.15, .35), (.15, .35), (.18, .50), (0, .42), (-.18, .50)]), fill=240); [d.line(P([(q, -.46 - .08 * j + .03 * np.sin(q * 16 + j * 2)) for q in np.linspace(-.5 + .08 * j, .5 - .08 * j, 40)]), fill=210, width=16) for j in range(3)]
        elif n_ == 'dobla':
            for e, f in ((.62, 220), (.57, 0)): d.polygon(P([(-e, -e), (e, -e), (e, e), (-e, e)]), fill=f)
            for j in range(4): b = .36 - .24 * j; q = np.linspace(-.46, .46, 60); d.line(P([(u, b + .045 * np.sin(u * 21 + j * 1.7) * (np.sin(u * 9 + j) > -.4)) for u in q]), fill=235, width=20); [d.line(P([(u, b), (u, b + .13)]), fill=235, width=16) for u in (-.36 + .1 * j, .02 + .08 * j, .40 - .05 * j)]
            [ell(d, .78 * np.cos(a), .78 * np.sin(a), .06, .05, 200) for a in np.arange(12) * np.pi / 6]
        elif n_ == 'agujero':
            letrero(im, 'ESPAÑA 25 CENTIMOS', .76, .20, np.pi * 1.1, -np.pi * .1); [ell(d, .46 * np.cos(a), .46 * np.sin(a), .085, .05, 215) for a in np.linspace(np.pi * 1.1, np.pi * 1.9, 9)]; d.line(P([(-.40, -.28), (.40, -.28)]), fill=0, width=1)
        elif n_ == 'cien': f = ImageFont.load_default(int(.62 * R)); d.text((c, c - .06 * R), '100', 255, font=f, anchor='mm', stroke_width=7); letrero(im, 'CIEN PESETAS * PLATA * 1966 *', .79, .17, np.pi * 1.35, -np.pi * .35)
        h = np.maximum(np.asarray(im, float) / 255 * (r < .93), borde * .9); h = gf(h, 640 / n * .55); g = np.zeros_like(h)
        if n_ == 'agujero': h = h * (r > .27) + .8 * np.clip((r - .19) / .02, 0, 1) * np.clip((.29 - r) / .02, 0, 1) - 1.2 * np.clip((.19 - r) / .02, 0, 1)
        O.append(zoom(gf(h, 1.2), n / m, order=1)[::-1])      # first row below, as the pattern
    _F[n, letras] = np.stack(O); return _F[n, letras]


def _suave():
    """the faces as painted on the cloth: no legends, no small strokes, nobody sees those there, and they make the pictures heavy"""
    from scipy.ndimage import gaussian_filter as gf
    if 's' not in _F: _F['s'] = np.stack([np.clip(gf(h, 3.6) * 1.35, 0, 1) for h in caras(letras=False)])
    return _F['s']


def muestra(ny, nx):
    """the faces side by side, for G.meta['muestras']"""
    from scipy.ndimage import gaussian_filter as gf
    n = ny; H = caras(n); z = np.concatenate(list(H), 1)[:, :nx]; z = np.pad(z, ((0, 0), (0, nx - z.shape[1])), mode='edge'); hondo = gf(z, n * .035) - z; return z * n * .0135, np.clip(.93 - 1.0 * np.clip(hondo, 0, 1) + .25 * np.clip(-hondo, 0, 1) - .35 * (z < -.2), .25, 1)


class Escamas:
    """the coins of one piece: places c on the pattern, radius, face, metal, turn, row (higher ones lie on lower ones)"""
    def __init__(s, c, r, cara, metal, giro, fila): s.c, s.r, s.cara, s.metal, s.giro, s.fila = [np.asarray(q) for q in (c, r, cara, metal, giro, fila)]; s.t = cKDTree(s.c) if len(s.c) else None; s._m = None; s.tope = np.full(len(s.c), .0030)
    def junta(s, o): return Escamas(*[np.concatenate([getattr(s, k), getattr(o, k)]) for k in ('c', 'r', 'cara', 'metal', 'giro', 'fila')])
    def cae(s, P):
        """the coin on top at each place (-1: none), and the place on it from its middle, in radii"""
        if s.t is None: return np.full(len(P), -1), np.zeros((len(P), 2)), np.full(len(P), 9.)
        if s._m is not None and s._m[0].shape == P.shape and (s._m[0] == P).all(): return s._m[1]
        d, j = s.t.query(P, k=min(9, len(s.c)), distance_upper_bound=.034, workers=-1); no = ~np.isfinite(d); j = np.where(no, 0, j); u = d / s.r[j]; pr = np.where((u < 1) & ~no, s.fila[j] - s.c[j, 0] * .5, -1e9); b = pr.argmax(1); a = np.arange(len(P)); i = np.where(pr[a, b] > -1e8, j[a, b], -1); cerca = np.where(no, 9., d - s.r[j]).min(1); q = (P - s.c[i]) / s.r[i][:, None]; q[i < 0] = 0; s._m = (P.copy(), (i, q, cerca)); return s._m[1]
    def cara_en(s, i, q):
        from scipy.ndimage import map_coordinates
        H = _suave(); n = H.shape[1]; a = s.giro[i]; x, y = q[:, 0] * np.cos(a) + q[:, 1] * np.sin(a), -q[:, 0] * np.sin(a) + q[:, 1] * np.cos(a); f = lambda v: np.clip((v * .465 + .5) * n - .5, 0, n - 1); return map_coordinates(H, [s.cara[i], f(y), f(x)], order=1, mode='nearest')
    def alto(s, P):
        """relief in metres"""
        i, q, _ = s.cae(P); m = i >= 0; h = np.zeros(len(P))
        if m.any(): r = np.hypot(*q[m].T); h[m] = (.0009 - .0009 * q[m, 1]) * suave(1.0, .93, r) + .00030 * s.cara_en(i[m], q[m]) + .0004
        return h
    def color(s, P, c, seda):
        """painted over the colour c of the cloth: flat discs with a bright rim, a groove inside it and the figure standing on a darker field, for the coin must be known at ten points across"""
        i, q, d = s.cae(P); m = i >= 0; f = c * (1 - .42 * np.exp(-np.maximum(d, 0) / .0035) * ~m)[:, None] * np.array([1., 1.0, .97]); T = np.array([rgb(METALES[k][1]) for k in ORDEN])
        if m.any():      # no metal here, only paint
            j = i[m]; u = q[m]; z = s.cara_en(j, u); g = nubes(P[m], (.02, .02), 77); az = np.random.default_rng(9).random((len(s.c), 3)); r = np.hypot(*u.T); a = np.pi / 2 + (az[j, 0] - .5) * 1.6; t = u[:, 0] * np.cos(a) + u[:, 1] * np.sin(a)
            dd, n = s.t.query(P[m], k=min(12, len(s.c)), distance_upper_bound=.048, workers=-1); no = ~np.isfinite(dd); n = np.where(no, 0, n); al = s.fila - s.c[:, 0] * .5; so = np.where((al[n] > al[j][:, None]) & ~no, dd - s.r[n], 9.).min(1)      # how far from the edge of a coin that lies over this one
            e = .0022; k = u + np.stack([np.cos(a), np.sin(a)], 1) * .10; bisel = z - s.cara_en(j, k)      # the light side of the figure and the dark one
            campo = suave(.84, .78, r); aro = suave(.80, .86, r) * suave(1.0, .95, r); surco = np.exp(-((r - .80) / .045) ** 2)
            luz = .80 + .16 * t + .16 * (az[j, 1] - .5) + .06 * g; luz = luz * (1 - .24 * campo) + campo * (.42 * z + .34 * bisel) + .24 * aro * (.75 + .5 * suave(-.6, .8, t)) - .26 * surco; luz *= (1 - .62 * suave(.93, 1.0, r)) * (1 - .50 * np.exp(-np.maximum(so, 0) / e))
            f[m] = T[s.metal[j]] * np.clip(luz, .12, 1.25)[:, None]; f[m] += (.16 * suave(.95, 1.2, luz))[:, None] * np.array([1., .97, .88])
        return np.clip(f, 0, 1), np.where(m, .10, seda)


def reparte_en(G, k, entra, y0, y1, paso=(.0230, .0168), semilla=1, especial=None, prob=1., crece=1.):
    """rows of coins on the piece k from y0 up to y1. entra(P, r) -> which places are good; especial(P) -> (share, radius, metal, face) of a kind of its own there, or None. crece: all of them so much larger"""
    g = np.random.default_rng(semilla); paso = [p * crece for p in paso]; m = -1 if G.p[k].poly[:, 0].mean() < -.02 else 1 if G.p[k].poly[:, 0].mean() > .02 else 0; L = []
    for f, y in enumerate(np.arange(y0, y1, paso[1])):
        x = np.arange(-40, 41) * paso[0] + (paso[0] / 2 if f % 2 else 0); x = x[x > -1e-6] if m > 0 else x[x < -1e-6] if m < 0 else x; L.append(np.c_[x, np.full(len(x), y), np.full(len(x), f)])
    L = np.vstack(L); n = len(L); c = L[:, :2] + g.normal(size=(n, 2)) * [.0011, .0009]; c[:, 0] = np.where(np.abs(L[:, 0]) < 1e-6, m * .0009 if m else c[:, 0], c[:, 0]); w = np.array([t[0] for t in TIPOS]); t = g.choice(len(TIPOS), n, p=w / w.sum()); u = g.random(n); r = np.array([TIPOS[a][1][0] + (TIPOS[a][1][1] - TIPOS[a][1][0]) * b for a, b in zip(t, u)]); me = np.array([ORDEN.index(TIPOS[a][2]) for a in t]); ca = np.array([g.choice(TIPOS[a][3]) for a in t]); gi = g.normal(size=n) * .5 + (g.random(n) < .25) * g.uniform(-3.1, 3.1, n)
    if especial is not None:
        for q in especial: z = q['donde'](c) & (g.random(n) < q['parte']); r[z] = q['r'] * g.uniform(.95, 1.03, z.sum()); me[z] = ORDEN.index(q['metal']); ca[z] = g.choice(q['cara'], z.sum())
    r = r * crece; z = entra(c, r) & (g.random(n) < prob); return Escamas(c[z], r[z], ca[z], me[z], gi[z], L[z, 2])


def _apila(E, X, N, u, w, tx, ty):
    """how much each coin must rise so that it lies on its neighbours and does not cut through them, from the lowest row up"""
    n = len(E.c); s = np.zeros(n); pr = E.fila - E.c[:, 0] * .5; M = N - u * tx - w * ty; M /= np.linalg.norm(M, axis=1, keepdims=True); a = np.arange(14) / 14 * 2 * np.pi; ani = np.vstack([np.c_[np.cos(a), np.sin(a)] * f for f in (1, .62)])
    en = lambda i, q: X[i] + u[i] * q[:, :1] + w[i] * q[:, 1:] + N[i] * (tx[i] * q[:, :1] + ty[i] * q[:, 1:] + s[i])
    for i in np.argsort(pr):
        falta = 0
        for j in E.t.query_ball_point(E.c[i], E.r[i] + E.r.max()):
            if pr[j] >= pr[i] or np.linalg.norm(E.c[i] - E.c[j]) > E.r[i] + E.r[j] - .0004: continue
            q = ani * E.r[i]; q = q[np.linalg.norm(q + E.c[i] - E.c[j], axis=1) < E.r[j]]
            if len(q): falta = max(falta, (.0003 - (en(i, q) - X[j] - N[j] * s[j]) @ M[j]).max())
            q = ani * E.r[j]; q = q[np.linalg.norm(q + E.c[j] - E.c[i], axis=1) < E.r[i]]
            if len(q): falta = max(falta, (.0003 + (en(j, q) - X[i]) @ M[i]).max())
        s[i] = min(falta, E.tope[i])
    return s


def discos(F, k, E, zona0, lados=10, sube=.0012, semilla=5, ladea=.095):
    """the coins of a piece as thin discs, each hung from its upper edge over the row below and held by the cloth under its middle"""
    import adornos as ad
    n = len(E.c)
    if not n: return []
    g = np.random.default_rng(semilla); X, N, u, w = ad.base(F, k, E.c); a = np.arange(lados) / lados * 2 * np.pi + g.uniform(0, 1, (n, 1)); rr = np.where((E.cara == 2)[:, None], g.uniform(.86, 1.04, (n, lados)), 1.) * E.r[:, None]; p, q = np.cos(a) * rr, np.sin(a) * rr; R = E.r[:, None]; ty = -.135 * (1 + .16 * g.normal(size=(n, 1))); tx = ladea * (1 + .2 * g.normal(size=(n, 1))); h = sube + .0019 + ty * q + tx * p + _apila(E, X, N, u, w, tx, ty)[:, None]
    P = X[:, None] + u[:, None] * p[..., None] + w[:, None] * q[..., None] + N[:, None] * h[..., None]; M = N[:, None] - u[:, None] * tx[..., None] - w[:, None] * ty[..., None] + .10 * (u[:, None] * np.cos(a)[..., None] + w[:, None] * np.sin(a)[..., None]); M /= np.linalg.norm(M, axis=-1, keepdims=True); j = np.arange(1, lados - 1); T = (np.c_[0 * j, j, j + 1][None] + (np.arange(n) * lados)[:, None, None]).reshape(-1, 3); b = a - E.giro[:, None]; k_ = .465 * LADO * rr / R; V0 = np.stack([(E.cara[:, None] + .5) * LADO + np.cos(b) * k_, .5 * LADO + np.sin(b) * k_], -1).reshape(-1, 2)
    return [dict(X=P.reshape(-1, 3), N=M.reshape(-1, 3), T=T, V=np.repeat(E.c, lados, 0), uv1=(E.c[:, None] + np.stack([p, q], -1)).reshape(-1, 2), p=k, zona=np.repeat(E.metal + zona0, lados), luz=(1 - .45 * suave(-.1, .95, np.sin(a))).ravel(), V0=V0, p0='monedas_', fuera=0)]


def telas_de(): return [dict(tela='cuero', color=c, relieve=.05, metal=m, brillo=b) for c, _, m, b in METALES.values()]
