"""What the Holy Office wears, cut for Ortiz: red cassock, shoulder cape (muceta), long cape (manteo), black sash. Heights are those of the body at rest, metres.
The others (oficial.py, oficialg.py, inquisidor.py) take these patterns: `de` is the person, and a stouter body gets wider pieces by itself (talla)."""
import numpy as np; from patron import *; from hace import pesos_falda, pesos_cuerpo, suave, botones, asoma, fleco, solapa, vecinos

def alza_(C): return C.J['Neck'][1] - 1.499   # the patterns' heights were taken from a body whose neck was there


ORTIZ = [.6, .8, .9, .97, 1.03, 1.09, 1.16, 1.22, 1.28, 1.34, 1.40, 1.44], [.659, .841, .918, .903, .891, .872, .877, .897, .952, 1.080, 1.066, .948]   # girths of the body these patterns were cut for

def talla(C):
    """how much more cloth than Ortiz this body needs round the trunk at each height, metres; below the hip as at the hip, nothing at the shoulder seam"""
    y = np.array(ORTIZ[0]); d = np.array([float(C.talle(q + alza_(C))) for q in y]) - ORTIZ[1]; d[y < .9] = d[2]; d = np.where(np.abs(d) < .008, 0, d); return lambda q: np.interp(q, np.r_[y, 1.47], np.r_[d, 0])


def ancha(b, C, parte, ancho):
    """grades a piece: its widths grow by `parte` of what the body needs, seen from the line x = 0. ancho: width of the piece at each height, [(y, x), ...]"""
    f = talla(C); h, w = np.array(ancho).T; return [(k, [(x * (1 + parte * float(f(y)) / float(np.interp(y, h, w))), y) for x, y in p]) for k, p in b]


def sotana(C, faja=(.946, 1.084), de='ortiz', baja=0., color='6d1013'):
    """cut in six long pieces from shoulder to hem: two fronts, two sides of the back, two centre backs; set-in sleeves, standing collar"""
    G = Prenda(f'{de}_sotana'); R = Ronda(C, 1.255, d=.022, techo=1.28, dy=alza_(C)); lado = {}
    # narrow shoulders, fitted chest, plain front; at the back three deep pleats open from the waist (centre and both side seams)
    del_ = [('centro', [(0, .075), (0, 1.447)]), ('cuello', [(0, 1.447), (.042, 1.455), (.080, 1.480), (.101, 1.530)]), ('hombro', [(.101, 1.530), (.172, 1.488)]), ('sisa', [(.172, 1.488), (.163, 1.42), (.171, 1.345), (.210, 1.278), (.272, 1.255)]), ('costado', [(.272, 1.255), (.246, 1.07), (.282, .93), (.365, .5), (.45, .10)]), ('bajo', [(.45, .10), (.22, .080), (0, .075)])]
    lat = [('costura', [(-.36, .115), (-.235, .5), (-.125, .85), (-.062, 1.01), (-.054, 1.09), (-.060, 1.36)]), ('sisa', [(-.060, 1.36), (-.05, 1.30), (-.005, 1.268), (.064, 1.255)]), ('costado', [(.064, 1.255), (.050, 1.07), (.068, .93), (.112, .5), (.16, .10)]), ('bajo', [(.16, .10), (-.08, .085), (-.36, .115)])]
    esp = [('centro', [(-.27, .110), (-.165, .5), (-.072, .85), (-.006, 1.01), (0, 1.09), (0, 1.514)]), ('cuello', [(0, 1.514), (.055, 1.518), (.101, 1.536)]), ('hombro', [(.101, 1.536), (.175, 1.490)]), ('sisa', [(.175, 1.490), (.167, 1.43), (.168, 1.36)]), ('costura', [(.168, 1.36), (.114, 1.09), (.122, 1.01), (.185, .85), (.295, .5), (.42, .115)]), ('bajo', [(.42, .115), (.08, .088), (-.27, .110)])]
    del_, lat, esp = ancha(del_, C, .3, [(.1, .45), (.5, .365), (.93, .282), (1.07, .246), (1.255, .272)]), ancha(lat, C, .1, [(.1, .52), (.5, .347), (.85, .19), (1.05, .114), (1.36, .11)]), ancha(esp, C, .1, [(.1, .69), (.5, .46), (.85, .257), (1.05, .116), (1.36, .168)])
    if baja: del_, lat, esp = ([(k, [(x, y - baja * max(0, .5 - y) / .42) for x, y in p]) for k, p in b] for b in (del_, lat, esp))   # down to the floor
    for s, m in (('i', 1), ('d', -1)): # i: the person's left (x grows to the left), d: right
        for n, b in (('del', del_), ('lat', [(k, [(-x, y) for x, y in p]) for k, p in lat]), ('esp', espejo(esp))): G.pieza(f'{n}_{s}', b if m > 0 else espejo(b), None, 'pano')
    for n in ('del_i', 'lat_i', 'esp_i', 'esp_d', 'lat_d', 'del_d'): R.mete(G.p[n])
    R.pon(); 
    for s in 'id': G.cose(f'del_{s}.costado', f'lat_{s}.costado'); G.cose(f'lat_{s}.costura', f'esp_{s}.costura'); G.cose(f'del_{s}.hombro', f'esp_{s}.hombro')
    G.cose('del_i.centro', 'del_d.centro'); G.cose('esp_i.centro', 'esp_d.centro')
    sd = largo(G.p['del_i'].borde('sisa')); s1, s2 = largo(G.p['esp_i'].borde('sisa')), largo(G.p['lat_i'].borde('sisa')); W = .45; H, cd, ct = copa(sd, s1 + s2, W, facil=1.0); ca, cb = parte(ct, largo(ct) * s1 / (s1 + s2)); L = .708; muneca = .238
    for s, m in (('i', 1), ('d', -1)):
        S = 'L' if m > 0 else 'R'; J = C.J; h, c, u = J[S + '_UpperArm'], J[S + '_Forearm'], J[S + '_Hand']; eje = [h + (h - c) * .0, c, u + (u - c) * .12]; b = [('copa_d', cd), ('copa_a', ca), ('copa_b', cb), ('dentro_t', [(W / 2, 0), (.176, -.15), (.146, -.31), (muneca / 2, -(L - H))]), ('puno', [(muneca / 2, -(L - H)), (0, -(L - H) - .006), (-muneca / 2, -(L - H))]), ('dentro_d', [(-muneca / 2, -(L - H)), (-.146, -.31), (-.176, -.15), (-W / 2, 0)])]
        b = [(k, [tuple(q) for q in p]) for k, p in b]; anc = lambda y: np.interp(y, [-(L - H), -.31, -.15, 0, H], [muneca, .292, .352, W, W]); G.pieza(f'manga_{s}', b if m > 0 else espejo(b), tubo(eje, lambda t: np.full(len(t), .066), (m * .86, .5, 0), largo0=.075, ancho=anc), 'pano')
        G.cose(f'manga_{s}.copa_d', f'del_{s}.sisa'); G.cose(f'manga_{s}.copa_a', f'esp_{s}.sisa'); G.cose(f'manga_{s}.copa_b', f'lat_{s}.sisa'); G.cose(f'manga_{s}.dentro_t', f'manga_{s}.dentro_d')
        w = muneca / 2; al = .09; fin = tubo(eje, lambda t: np.full(len(t), .074), (m * .86, .5, 0), largo0=.075, ancho=lambda q: np.full(len(q), muneca * 1.03))   # the cuff: 9 cm turned back over the sleeve, a little wider than it
        G.pieza(f'vuelta_{s}', [('bajo', [(-w, 0), (0, -.006), (w, 0)]), ('l1', [(w, 0), (w + .009, al)]), ('alto', [(w + .009, al), (0, al - .004), (-w - .009, al)]), ('l2', [(-w - .009, al), (-w, 0)])], lambda P, fin=fin: fin(P * [1, .97] + [0, -(L - H) + .002]), 'pano'); G.cose(f'vuelta_{s}.bajo', f'manga_{s}.puno'); G.cose(f'vuelta_{s}.l1', f'vuelta_{s}.l2')
    # standing collar: a straight band a little shorter above than below
    n1, n2 = largo(G.p['del_i'].borde('cuello')), largo(G.p['esp_i'].borde('cuello')); al = .046; nk = C.J['Neck']; ctr = np.array([nk[0], nk[1] + .011, nk[2] + .008]); R0 = (n1 + n2) / np.pi
    for s, m in (('i', 1), ('d', -1)):
        def pon(P, m=m): a = P[:, 0] / R0; return np.c_[ctr[0] + np.sin(a) * R0 * .97, ctr[1] + .012 + P[:, 1] - .022 * np.cos(a), ctr[2] + np.cos(a) * R0 * 1.05]
        b = [('a1', [(0, 0), (n1, 0)]), ('a2', [(n1, 0), (n1 + n2, 0)]), ('nuca', [(n1 + n2, 0), (n1 + n2 - .003, al)]), ('alto', [(n1 + n2 - .003, al), (.004, al - .004)]), ('frente', [(.004, al - .004), (0, 0)])]; G.pieza(f'cuello_{s}', b if m > 0 else espejo(b), pon, 'cuello', b=0); G.cose(f'cuello_{s}.a1', f'del_{s}.cuello'); G.cose(f'cuello_{s}.a2', f'esp_{s}.cuello')
    G.cose('cuello_i.nuca', 'cuello_d.nuca'); G.cose('cuello_i.frente', 'cuello_d.frente')   # closed with a hook
    def goma(G, M):
        y = M['U'][:, :, 1].mean(1); tr = np.array([n[:3] in ('del', 'lat', 'esp') for n in G.p])[M['pz']]; k = np.clip(1 - np.abs(y - 1.03) / .065, 0, 1); k = np.minimum(k * 2, 1); return np.c_[1 - .15 * k * tr, np.ones(len(y))]
    libre = lambda y: (y < faja[0]) | (y > faja[1]) if faja else y < 9   # no buttons under the sash: they would come through it
    ojal = np.array([[0, y] for y in np.arange(1.428, .33, -.035) if libre(y)])   # some thirty cloth buttons, 3.5 cm apart, collar to shin
    def tapeta(G, k, P):   # his left front laps 18 mm over the right one: a step on one side, a line of stitches on the other; buttons in relief for whoever is far
        if k[:3] != 'del' : return 0
        x, y = P[:, 0], P[:, 1]; h = .0011 / (1 + np.exp((-.018 - x) / .0007)) if k == 'del_d' else .0011 - .0005 * np.exp(-((x - .018) / .0012) ** 2); h = h * 1. if k == 'del_d' else h; d = np.abs((y - 1.428 + .0175) % .035 - .0175) + np.where(libre(y), 0, 1); r = np.hypot(x, d); return h + np.where((r < .006) & (y > .33) & (y < 1.434), .0032 * np.sqrt(np.maximum(0, 1 - (r / .006) ** 2)), 0)
    def remates(G, F, i, M, X):
        o = [asoma(F, G, M, ['cuello_i.alto', 'cuello_d.alto'], dentro=.02, fuera=.008, hueco=.003)] + [asoma(F, G, M, [f'manga_{s}.puno'], dentro=.03, fuera=.010, hueco=.003, aparta=.0015) for s in 'id']; return o + ([botones(F, 'del_i', ojal, zona=2)] if i == 0 else [])
    G.meta = dict(capas=[], color=(.36, .012, .018), dobladillo=['bajo', 'alto'], propio0=True, tope0=.009, cae=200, goma=goma, clase='falda', orden=0, telas=[dict(tela='pano', color=color), dict(tela='lino', color='efeae0'), dict(tela='saten', color='5c0b10')], sin_costura=['del_i.centro', 'del_d.centro'], relieve=tapeta, extras=remates, pesos=pesos_falda(1.00, .86), dens=lambda n: (lambda P: np.full(len(P), .55)) if n[:3] == 'cue' else (lambda P: np.interp(P[:, 1], [-.36, -.28, -.20, -.12, 0, .08], [1, .62, .62, 1, .8, .55])) if n[:3] == 'man' else (lambda P: np.full(len(P), .8)) if n[:3] == 'vue' else (lambda P: np.interp(P[:, 1], [1.0, 1.05, 1.30, 1.42], [1, .85, .85, .55])),
        suelto=lambda B, C: np.where(np.isin(B['p'].astype(str), ['manga_i', 'manga_d', 'vuelta_i', 'vuelta_d', 'cuello_i', 'cuello_d']), 0, suave(.965, .74, B['X'][:, 1]))); return G


def muceta(C, de='ortiz', capas=('ortiz_sotana', 'ortiz_manteo'), cerrada=False, cuello=True, baja=0., color='96393a', tela='pano', sobre=.003):
    """the short cape: two fronts and two backs joined by a seam that runs over the shoulder and down the arm; open in front, edge to edge, held by one clasp, or buttoned all the way (cerrada); a small collar turned down over it"""
    capas = list(capas); G = Prenda(f'{de}_muceta'); dy = alza_(C); R = Ronda(C, 1.24, d=.035, techo=1.25, brazos=True, dy=dy)
    dl = [('abierto', [(-.022, 1.150), (-.009, 1.30), (0, 1.398)]), ('broche', [(0, 1.398), (0, 1.452)]), ('cuello', [(0, 1.452), (.052, 1.454), (.095, 1.482), (.106, 1.542)]), ('hombro', [(.106, 1.542), (.15, 1.523), (.205, 1.483), (.265, 1.424), (.33, 1.350), (.402, 1.258)]), ('bajo', [(.402, 1.258), (.31, 1.200), (.16, 1.160), (-.022, 1.150)])]
    es = [('centro', [(0, 1.150), (0, 1.510)]), ('cuello', [(0, 1.510), (.050, 1.512), (.088, 1.526), (.106, 1.546)]), ('hombro', [(.106, 1.546), (.15, 1.525), (.205, 1.485), (.265, 1.425), (.33, 1.350), (.402, 1.258)]), ('bajo', [(.402, 1.258), (.31, 1.200), (.16, 1.160), (0, 1.150)])]
    if cerrada: dl = [('broche', [(-.026, 1.150), (-.011, 1.30), (0, 1.452)])] + dl[2:4] + [('bajo', [(.402, 1.258), (.31, 1.200), (.16, 1.160), (-.026, 1.150)])]
    def baja_(x, y): a = .664 * min(1, abs(x) / .402); return x + baja * np.sin(a) * (1 if x > 0 else 0), y - baja * np.cos(a)   # longer the way the cloth runs, down in the middle and along the arm at the seam: lowered straight down, the seam would leave the arm and the cape would sag at the neck
    B = {(x, y) for b in (dl, es) for k, p in b if k == 'bajo' for x, y in p}; dl, es = ([(k, [baja_(*q) if q in B else q for q in p]) for k, p in b] for b in (dl, es))
    dl, es = (ancha(b, C, a, [(1.15, .33), (1.30, .33), (1.45, .3)]) for b, a in ((dl, .3), (es, .2)))
    for s, m in (('i', 1), ('d', -1)): G.pieza(f'del_{s}', dl if m > 0 else espejo(dl), None, 'muceta'); G.pieza(f'esp_{s}', espejo(es) if m > 0 else es, None, 'muceta')
    for n in ('del_i', 'esp_i', 'esp_d', 'del_d'): R.mete(G.p[n])
    R.pon()
    for s in 'id': G.cose(f'del_{s}.hombro', f'esp_{s}.hombro')
    G.cose('del_i.broche', 'del_d.broche'); G.cose('esp_i.centro', 'esp_d.centro'); al_cuello = lambda C, u: cuello_de(C, capas[0], u, .011, -.003, capas[1:]) if hasattr(C, 'puesto') else ruedo(C, u)
    def sujeto(G, M, X, C):
        I, P = cose_cuello(G, M, C, [('esp_i', 'cuello', 0, 1), ('del_i', 'cuello', 2, 1), ('esp_d', 'cuello', -1e-9, -1), ('del_d', 'cuello', -2, -1)], de=al_cuello); k = [np.full(len(i), (4. if cerrada else 1.5) * 7 / max(len(i), 7)) for i in I]   # buttoned all round it can creep to one side: held harder
        I, P, k = np.concatenate(I), np.vstack(P), np.concatenate(k); u, j = np.unique(I, return_index=True); return u, P[j], k[j]
    ojal = np.array([[np.interp(y, [1.15, 1.30, 1.452], [-.026, -.011, 0]) , y] for y in np.arange(1.436 - .042 * cuello, 1.165 - baja, -.034)])
    def encima(G, F, i, M, X):
        o = [solapa(F, G, M, ['del_i.cuello', 'esp_i.cuello', 'esp_d.cuello', 'del_d.cuello'], .038, niv=i)] if cuello else []
        if cerrada: return o + ([botones(F, 'del_i', ojal, r=.0072, alto=.0042, zona=1, lados=(8, 5)[i])] if i < 2 else [])
        return o + ([botones(F, f'del_{s}', np.array([[m * .013, 1.404]]), r=.0085, alto=.0055, zona=1, lados=(12, 6)[i]) for s, m in (('i', 1), ('d', -1))] + [botones(F, 'del_i', np.array([[0, 1.404]]), r=.0062, alto=.0035, zona=1, lados=(8, 4)[i])] if i < 2 else [])
    G.meta = dict(capas=capas, color=(.42, .03, .035), dobladillo=['bajo'] + ([] if cerrada else ['abierto']), sobre=sobre, sujeto=[sujeto], bultos=[axila(1, 1.10 + dy), axila(-1, 1.10 + dy)], propio0=True, clava=True, clase='esclavina', orden=3, telas=[dict(tela=tela, color=color), dict(tela='saten', color=color) if cerrada else dict(tela='metal', color='c8a85a')], pesos=pesos_capa(dy), extras=encima,
        niveles=[(.017, .021), (.034, .042), (.07, .09)], dens=lambda n: (lambda P: np.interp(P[:, 1], [1.38, 1.47], [1, .65])),
        suelto=lambda B, C: suave(.10, .30, np.hypot(B['X'][:, 0], B['X'][:, 2] - C.J['Neck'][2]) + np.maximum(0, C.J['Neck'][1] - .02 - B['X'][:, 1]) * .9)); return G


def pesos_capa(dy, brazo=.75):
    """a cape hangs from the chest and the shoulders; where it lies over the arm it goes with the upper arm, as the sleeve under it does. All capes share one rule above the elbow, so that one worn over another moves with it; brazo: how much a long one follows the arm lower down"""
    def f(G, F, C):
        n = {q.replace('Bip01_', ''): i for i, q in enumerate(C.nombres)}; W = np.zeros((len(F.X), len(C.nombres))); X = F.X; q = [n['L_UpperArm'], n['R_UpperArm']]; alto = suave(1.08 + dy, 1.26 + dy, X[:, 1]); b = brazo + (.75 - brazo) * alto
        for s, m in (('L', 1), ('R', -1)): h = C.J[f'{s}_UpperArm']; W[:, n[f'{s}_UpperArm']] = b * suave(-.045, .09, m * (X[:, 0] - h[0])) * suave(-.13, .03, X[:, 2] - h[2] + .05)
        V, d = C.pesos(X); V = V[:, q] + V[:, [n['L_Forearm'], n['R_Forearm']]]; t = (suave(.12, .06, d) * alto)[:, None]; W[:, q] = W[:, q] * (1 - t) + np.maximum(V, W[:, q]) * t; K = vecinos(F.T, len(X))
        for _ in range(int(25 * (.0065 / np.median(np.linalg.norm(X[F.T[:, 0]] - X[F.T[:, 1]], axis=1))) ** 2) + 1): W[:, q] = .4 * W[:, q] + .6 * (K @ W[:, q])
        W[:, n['Spine2']] = 1 - W[:, q].sum(1); return W
    return f


def hombros(C, m, w, alza=.012, x0=.104, sobre=False, desde=None):
    """along the top of the shoulder (m: 1 left, -1 right), at a length w from the point that is x0 away from the middle, lifted off the body (sobre: off what is already worn; desde: the point where the line starts)"""
    X = C.X[(C.grupo('Head', 'Hand', 'Finger', 'Forearm') < .3) & (C.X[:, 1] > C.J['Neck'][1] - .25)]; o = []; X = np.vstack([X, C.debajo[C.debajo[:, 1] > C.J['Neck'][1] - .25]]) if sobre and hasattr(C, "debajo") else X
    for q in np.arange(x0, .25, .01):
        z = X[np.abs(X[:, 0] - m * q) < .012]
        if len(z): t = z[z[:, 1] > z[:, 1].max() - .004].mean(0); o.append([m * q, t[1] + alza, t[2]])
    o = np.array(o); o[:, 1:] = np.stack([np.polyval(np.polyfit(o[:, 0], o[:, k], 3), o[:, 0]) for k in (1, 2)], 1)   # one even line: a held edge that zigzags crumples the cloth
    if desde is not None: o = np.vstack([desde, o[np.abs(o[:, 0]) > abs(desde[0]) + .035]])
    L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(o, axis=0), axis=1))]; return np.stack([np.interp(w, L, o[:, k]) for k in range(3)], 1)


def axila(m, abajo=1.12, fuera=('Head', 'Hand', 'Finger', 'Forearm')):
    """what a heavy cape rests on between the arm and the chest: hull of half the trunk and the upper arm"""
    def f(C):
        from scipy.spatial import ConvexHull
        k = (C.grupo(*fuera) < .3) & (C.X[:, 1] > abajo) & (C.X[:, 1] < C.J['Neck'][1] - .10) & (C.X[:, 0] * m > .02); P = C.X[k]; H = ConvexHull(P); T = H.simplices.copy(); n = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]); r = (n * H.equations[:, :3]).sum(1) < 0; T[r] = T[r][:, ::-1]; return P, T
    return f


def ruedo(C, u, alza=.014, delante=1.484, detras=1.548, x0=.104, sobre=False):
    """round the base of the neck: u = 0 at the nape, 1 at the point of the left shoulder, 2 at the hollow of the throat; negative on the right"""
    u = np.asarray(u, float); m = np.where(u < 0, -1, 1); v = np.abs(u); X = C.X[(C.grupo('Head', 'Hand', 'Finger', 'Forearm') < .3)]; o = np.zeros((len(u), 3)); z = X[(np.abs(X[:, 0]) < .025)]
    zb = z[np.abs(z[:, 1] - detras) < .012, 2].min() - alza; zf = z[np.abs(z[:, 1] - delante) < .012, 2].max() + alza
    for q in (1, -1):
        k = m == q; h = hombros(C, q, [0.], x0=x0, sobre=sobre, alza=.006 if sobre else .012)[0]; f = v[k] * np.pi / 2; at = f <= np.pi / 2; c = np.abs(np.cos(f)); o[k] = np.c_[h[0] * np.sin(f), np.where(at, detras, delante) * c ** 1.4 + h[1] * (1 - c ** 1.4), np.where(at, zb, zf) * c + h[2] * (1 - c)]
    return o


def cuello_de(C, prenda, u, fuera=.01, baja=.003, sobre=()):
    """round the root of the standing collar of a garment already worn (pieces cuello_i, cuello_d with edges a1, a2), a little outside it: u as in ruedo. sobre: garments it must lie over"""
    q = C.puesto[prenda]; b = [str(x) for x in q['bordes']]; o = np.r_[0, np.cumsum(q['bn'])]; u = np.asarray(u, float); r = np.zeros((len(u), 3)); c = C.J['Neck'] * [1, 0, 1]
    for s, m in (('i', 1), ('d', -1)):
        for e, u0, u1 in (('a1', 2, 1), ('a2', 1, 0)):
            j = b.index(f'cuello_{s}.{e}'); X = q['X'][q['W'][q['bi'][o[j]:o[j + 1]]]]; X = X if (X[0, 2] > X[-1, 2]) else X[::-1]; l = np.r_[0, np.cumsum(np.linalg.norm(np.diff(X, axis=0), axis=1))]; k = (np.sign(np.where(u == 0, 1, u)) == m) & (np.abs(u) >= min(u0, u1)) & (np.abs(u) <= max(u0, u1)); t = (np.abs(u[k]) - u0) / (u1 - u0) * l[-1]; r[k] = np.stack([np.interp(t, l, X[:, i]) for i in range(3)], 1)
    d = (r - c) * [1, 0, 1]; r = r + d / np.linalg.norm(d, axis=1, keepdims=True) * fuera - [0, baja, 0]
    for n in sobre: X = C.puesto[n]['X']; r[:, 1] = np.maximum(r[:, 1], [max(X[np.hypot(X[:, 0] - x, X[:, 2] - z) < .022, 1].max(initial=-9), y) + .005 if (np.hypot(X[:, 0] - x, X[:, 2] - z) < .022).any() else y for x, y, z in r])
    return r


def cose_cuello(G, M, C, tramos, de=None, **k):
    """which points of the neck edge go where: tramos = [(piece, edge, u at its inner end, u at its outer end)]"""
    I, P = [], []
    for n, e, u0, u1 in tramos:
        i = M['I'][n, e]; v = M['V'][i]; w = np.r_[0, np.cumsum(np.linalg.norm(np.diff(v, axis=0), axis=1))]; w = w / w[-1]; w = w if abs(v[0, 0]) < abs(v[-1, 0]) else 1 - w; I.append(M['W'][i]); P.append((de or ruedo)(C, u0 + (u1 - u0) * w, **k))
    return I, P


def manteo(C, de='ortiz', capas=('ortiz_sotana', 'ortiz_faja'), baja=0., vuelo=1., color='7f1c20'):
    """the long cape: four panels cut close over the shoulder blades and flared from there; held at the nape and along the shoulders, open in front, falling behind the arms"""
    capas = list(capas); G = Prenda(f'{de}_manteo'); dy = alza_(C); R = Ronda(C, 1.24, d=.045, techo=1.25, brazos=True, dy=dy); y0 = .13
    cen = [('centro', [(-.20, y0 + .015), (-.085, .6), (-.012, 1.05), (0, 1.22), (0, 1.512)]), ('cuello', [(0, 1.512), (.064, 1.520), (.096, 1.556)]), ('hombro', [(.096, 1.556), (.16, 1.526)]), ('costura', [(.16, 1.526), (.172, 1.36), (.176, 1.22), (.192, 1.05), (.275, .6), (.40, y0 + .02)]), ('bajo', [(.40, y0 + .02), (.10, y0), (-.20, y0 + .015)])]
    lat = [('costura', [(-.22, y0 + .02), (-.10, .6), (-.016, 1.05), (0, 1.22), (.002, 1.36), (0, 1.526)]), ('hombro', [(0, 1.526), (.04, 1.507), (.078, 1.474)]), ('frente', [(.078, 1.474), (.098, 1.36), (.112, 1.22), (.130, 1.05), (.205, .6), (.29, y0 + .03)]), ('bajo', [(.29, y0 + .03), (.03, y0 + .004), (-.22, y0 + .02)])]
    if baja or vuelo != 1: cen, lat = ([(k, [(x * (1 + (vuelo - 1) * max(0, 1.1 - y)), y - baja * max(0, 1.1 - y)) for x, y in p]) for k, p in b] for b in (cen, lat)); y0 -= baja * (1.1 - y0)
    hue = [('a', [(0, y0), (.44, y0)]), ('b', [(.44, y0), (.23, 1.2), (.23, 1.55)]), ('c', [(.23, 1.55), (0, 1.55)]), ('d', [(0, 1.55), (0, y0)])]; H = {}
    for s, m in (('i', 1), ('d', -1)):
        H[s] = Pieza('hueco', hue if m > 0 else espejo(hue), None, 'pano')   # the open front, only to keep the place
        for n, b in (('cen', cen), ('lat', lat)): G.pieza(f'{n}_{s}', espejo(b) if m > 0 else b, None, 'pano')
    for P in (H['i'], G.p['lat_i'], G.p['cen_i'], G.p['cen_d'], G.p['lat_d'], H['d']): R.mete(P)
    R.pon(); G.cose('cen_i.centro', 'cen_d.centro')
    for s in 'id': G.cose(f'cen_{s}.costura', f'lat_{s}.costura')
    def sujeto(G, M, X, C):
        al = (lambda C, u: cuello_de(C, capas[0], u, .008, .006)) if hasattr(C, 'puesto') else (lambda C, u: ruedo(C, u, detras=1.526 + dy, delante=1.462 + dy)); I, P = cose_cuello(G, M, C, [('cen_i', 'cuello', 0, 1), ('cen_d', 'cuello', -1e-9, -1)], de=al)
        for s, m in (('i', 1), ('d', -1)):
            for n, w0 in (('cen', 0), ('lat', largo(G.p[f'cen_{s}'].borde('hombro')))): i = M['I'][f'{n}_{s}', 'hombro']; v = np.abs(M['V'][i]); w = np.r_[0, np.cumsum(np.linalg.norm(np.diff(v, axis=0), axis=1))]; I.append(M['W'][i]); P.append(hombros(C, m, w0 + (w if v[0, 0] < v[-1, 0] else w[-1] - w), alza=.007, sobre=True, desde=al(C, np.array([m * 1.]))[0]))
        I, P = np.concatenate(I), np.vstack(P); u, j = np.unique(I, return_index=True); return u, P[j], 1.
    G.meta = dict(capas=capas, color=(.30, .012, .02), dobladillo=['bajo', 'frente'], sobre=.003, sujeto=[sujeto], cae=200, propio0=True, tope0=.009, quita=('Forearm', 'Hand', 'Finger'), clase='capa', orden=2, telas=[dict(tela='pano', color=color)], pesos=pesos_capa(dy, .55), dens=lambda n: (lambda P: np.interp(P[:, 1], [1.0, 1.35, 1.45], [1, .8, .6])),
        niveles=[(.020, .050), (.042, .10), (.08, .2)], suelto=lambda B, C: suave(1.43 + dy, 1.20 + dy, B['X'][:, 1])); return G


def pesos_faja(G, F, C):
    """with the waist; the ends go along with the thigh they hang over"""
    W = pesos_cuerpo(G, F, C); n = {q.replace('Bip01_', ''): i for i, q in enumerate(C.nombres)}; t = suave(C.J['L_Thigh'][1] + .05, C.J['L_Thigh'][1] - .22, F.X[:, 1])[:, None] * .8; S = np.zeros_like(W); l = suave(-.11, .11, F.X[:, 0]); S[:, n['L_Thigh']] = l; S[:, n['R_Thigh']] = 1 - l; return W * (1 - t) + S * t


def faja(C, de='ortiz'):
    """black silk sash: a wide band laid in flat folds round the waist, tied on the left in front; two ends hang from the knot"""
    G = Prenda(f'{de}_faja'); y, al, h = 1.034, .115, .175; q, L, g = C.anillo(y, False, .014); t = L[-1]; n = 4; hondo = .5 * (h ** 2 - al ** 2) ** .5 / n; u0 = np.interp(.42, g, L)   # where the knot is, as a length along the waist from the front
    def pon(P): # flat folds: the height of the band zigzags in and out while it goes down
        a = (P[:, 0] + u0) % t; f = P[:, 1] / h; z = np.abs((f * n) % 1. - .5) * 2; N = np.c_[np.interp(a, L, q[:, 0]), np.interp(a, L, q[:, 1])]; c = np.array([0, C.J['Spine2'][2]]); d = N - c; d /= np.linalg.norm(d, axis=1, keepdims=True); N = N + d * (z * hondo)[:, None]; return np.c_[N[:, 0], y + (f - .5) * al, N[:, 1]]
    G.pieza('banda', [('bajo', [(0, 0), (t, 0)]), ('fin', [(t, 0), (t, h)]), ('alto', [(t, h), (0, h)]), ('ini', [(0, h), (0, 0)])], pon, 'raso'); G.cose('banda.ini', 'banda.fin')
    k = np.array([np.interp(u0, L, q[:, 0]), y, np.interp(u0, L, q[:, 1])]); d = np.array([k[0], 0, k[2] - C.J['Spine2'][2]]); d /= np.linalg.norm(d); k = k + d * .014; e = np.array([d[2], 0, -d[0]])   # knot: place, outwards, sideways
    def cabo(largo_, gx, giro, sal):
        def pon(P):
            f = np.clip(-P[:, 1] / .10, 0, 1); w = .30 + .55 * f; z = np.cos(P[:, 0] / .18 * 2 * np.pi * 3) * (.005 + .006 * f); s = -P[:, 1]; return k + e * (gx + P[:, 0] * w + s * giro)[:, None] + d * (sal + .022 + z + .02 * np.clip(s, 0, .5))[:, None] + np.array([0, 1., 0]) * (.004 - s * .98)[:, None]
        return pon
    for n_, l, gx, gi, sal in (('cabo_a', .37, -.014, -.08, .001), ('cabo_b', .30, .020, .20, -.012)): b = .09; G.pieza(n_, [('alto', [(b, 0), (-b, 0)]), ('izq', [(-b, 0), (-b * 1.05, -l)]), ('bajo', [(-b * 1.05, -l), (b * 1.05, -l)]), ('der', [(b * 1.05, -l), (b, 0)])], cabo(l, gx, gi, sal), 'raso')
    def nudo(P): a = np.radians(22.5 + P[:, 1] / .045 * 72.5); r = .034; return k + e * (P[:, 0] * (.40 + .25 * np.cos(a)) + .004 * np.cos(P[:, 0] / .10 * 2 * np.pi * 2.5))[:, None] + d * (.006 + r * np.cos(a) + .005 * np.cos(P[:, 0] / .10 * 2 * np.pi * 2.5))[:, None] + np.array([0, 1., 0]) * (r * 1.15 * np.sin(a))[:, None]
    G.pieza('nudo', [('bajo', [(-.05, -.045), (.05, -.045)]), ('der', [(.05, -.045), (.05, .045)]), ('alto', [(.05, .045), (-.05, .045)]), ('izq', [(-.05, .045), (-.05, -.045)])], nudo, 'raso')
    def sujeto(G, M, X, C): i = np.unique(np.concatenate([M['W'][M['I'][n]] for n in (('cabo_a', 'alto'), ('cabo_b', 'alto'), ('nudo', 'alto'), ('nudo', 'bajo'))])); return i, X[i], 3.
    def muelles(G, M, X): # stitches that keep the folds of the band at their height
        v = M['V'][M['TV'][M['pz'] == 0]].reshape(-1, 2); w = M['T'][M['pz'] == 0].ravel(); w, j = np.unique(w, return_index=True); v = v[j]; from scipy.spatial import cKDTree; K = cKDTree(v); a, b, r = [], [], []
        for f in range(n): m = np.flatnonzero(np.abs(v[:, 1] - (f + .0) * h / n) < h / n * .22); dd, o = K.query(v[m] + [0, h / n]); z = dd < h / n * .25; a.append(w[m[z]]); b.append(w[o[z]]); r.append(np.full(z.sum(), al / n))
        a, b, r = map(np.concatenate, (a, b, r)); return np.c_[a, b], r, np.full(len(a), 6. if len(X) > 9000 else 12.)
    def bulto(C): # what fills the knot
        a, b = np.meshgrid(np.linspace(0, 2 * np.pi, 25)[:-1], np.linspace(0, np.pi, 13)[1:-1]); S = np.c_[(np.cos(a) * np.sin(b)).ravel(), np.cos(b).ravel(), (np.sin(a) * np.sin(b)).ravel()]; from scipy.spatial import ConvexHull; T = ConvexHull(S).simplices.copy(); nn = np.cross(S[T[:, 1]] - S[T[:, 0]], S[T[:, 2]] - S[T[:, 0]]); m = (nn * S[T].mean(1)).sum(1) < 0; T[m] = T[m][:, ::-1]; return k + [0, .010, 0] + (S[:, :1] * .020) * e + (S[:, 1:2] * .026) * np.array([0, 1., 0]) + (S[:, 2:] * .012) * d + d * .022, T
    G.meta = dict(capas=[f'{de}_sotana'], color=(.018, .017, .02), dobladillo=['bajo'], sobre=.002, sujeto=[sujeto], muelles=muelles, bultos=[bulto], propio0=True, rigor=1., quita=('Forearm', 'Hand', 'Finger'), etapas=[dict(h=.013), dict(h=.0085), dict(h=.0055)], clase='cinta', orden=1, telas=[dict(tela='saten', color='19181c')], niveles=[{'*': (.012, .012), 'banda': (.024, .0066)}, {'*': (.028, .028), 'banda': (.05, .015)}, {'*': (.06, .06), 'banda': (.09, .04)}], suelto=lambda B, C: np.where(np.char.startswith(B['p'].astype(str), 'cabo'), suave(y - .05, y - .20, B['X'][:, 1]), 0),
        extras=lambda G, F, i, M, X: [fleco(F, G, f'{n}.bajo', (44, 14, 5)[i], ancho=(.8, .95, 1)[i]) for n in ('cabo_a', 'cabo_b')], pesos=pesos_faja, goma=lambda G, M: np.c_[np.where(M['pz'] == 0, np.interp(np.abs(M['U'][:, :, 1].mean(1) / h - .5), [.36, .46], [.985, .95]), 1.), np.ones(len(M['pz']))]); return G
