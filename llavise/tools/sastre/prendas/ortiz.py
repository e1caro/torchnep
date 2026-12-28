"""What Ortiz wears: red cassock, shoulder cape (muceta), long cape (manteo), black sash. Heights are those of the body at rest, metres."""
import numpy as np; from patron import *; from hace import pesos_falda, suave

def alza_(C): return C.J['Neck'][1] - 1.499   # the patterns' heights were taken from a body whose neck was there


def sotana(C):
    """cut in six long pieces from shoulder to hem: two fronts, two sides of the back, two centre backs; set-in sleeves, standing collar"""
    G = Prenda('ortiz_sotana'); R = Ronda(C, 1.255, d=.022, techo=1.28, dy=alza_(C)); lado = {}
    # narrow shoulders, fitted chest, plain front; at the back three deep pleats open from the waist (centre and both side seams)
    del_ = [('centro', [(0, .075), (0, 1.447)]), ('cuello', [(0, 1.447), (.042, 1.455), (.080, 1.480), (.101, 1.530)]), ('hombro', [(.101, 1.530), (.172, 1.488)]), ('sisa', [(.172, 1.488), (.163, 1.42), (.171, 1.345), (.210, 1.278), (.272, 1.255)]), ('costado', [(.272, 1.255), (.246, 1.07), (.282, .93), (.365, .5), (.45, .10)]), ('bajo', [(.45, .10), (.22, .080), (0, .075)])]
    lat = [('costura', [(-.36, .115), (-.235, .5), (-.125, .85), (-.062, 1.01), (-.054, 1.09), (-.060, 1.36)]), ('sisa', [(-.060, 1.36), (-.05, 1.30), (-.005, 1.268), (.064, 1.255)]), ('costado', [(.064, 1.255), (.050, 1.07), (.068, .93), (.112, .5), (.16, .10)]), ('bajo', [(.16, .10), (-.08, .085), (-.36, .115)])]
    esp = [('centro', [(-.27, .110), (-.165, .5), (-.072, .85), (-.006, 1.01), (0, 1.09), (0, 1.514)]), ('cuello', [(0, 1.514), (.055, 1.518), (.101, 1.536)]), ('hombro', [(.101, 1.536), (.175, 1.490)]), ('sisa', [(.175, 1.490), (.167, 1.43), (.168, 1.36)]), ('costura', [(.168, 1.36), (.114, 1.09), (.122, 1.01), (.185, .85), (.295, .5), (.42, .115)]), ('bajo', [(.42, .115), (.08, .088), (-.27, .110)])]
    for s, m in (('i', 1), ('d', -1)): # i: the person's left (x grows to the left), d: right
        for n, b in (('del', del_), ('lat', [(k, [(-x, y) for x, y in p]) for k, p in lat]), ('esp', espejo(esp))): G.pieza(f'{n}_{s}', b if m > 0 else espejo(b), None, 'pano')
    for n in ('del_i', 'lat_i', 'esp_i', 'esp_d', 'lat_d', 'del_d'): R.mete(G.p[n])
    R.pon(); 
    for s in 'id': G.cose(f'del_{s}.costado', f'lat_{s}.costado'); G.cose(f'lat_{s}.costura', f'esp_{s}.costura'); G.cose(f'del_{s}.hombro', f'esp_{s}.hombro')
    G.cose('del_i.centro', 'del_d.centro'); G.cose('esp_i.centro', 'esp_d.centro')
    sd = largo(G.p['del_i'].borde('sisa')); s1, s2 = largo(G.p['esp_i'].borde('sisa')), largo(G.p['lat_i'].borde('sisa')); W = .45; H, cd, ct = copa(sd, s1 + s2, W, facil=1.0); ca, cb = parte(ct, largo(ct) * s1 / (s1 + s2)); L = .668; muneca = .238
    for s, m in (('i', 1), ('d', -1)):
        S = 'L' if m > 0 else 'R'; J = C.J; h, c, u = J[S + '_UpperArm'], J[S + '_Forearm'], J[S + '_Hand']; eje = [h + (h - c) * .0, c, u + (u - c) * .12]; b = [('copa_d', cd), ('copa_a', ca), ('copa_b', cb), ('dentro_t', [(W / 2, 0), (.176, -.15), (.146, -.31), (muneca / 2, -(L - H))]), ('puno', [(muneca / 2, -(L - H)), (0, -(L - H) - .006), (-muneca / 2, -(L - H))]), ('dentro_d', [(-muneca / 2, -(L - H)), (-.146, -.31), (-.176, -.15), (-W / 2, 0)])]
        b = [(k, [tuple(q) for q in p]) for k, p in b]; anc = lambda y: np.interp(y, [-(L - H), -.31, -.15, 0, H], [muneca, .292, .352, W, W]); G.pieza(f'manga_{s}', b if m > 0 else espejo(b), tubo(eje, lambda t: np.full(len(t), .066), (m * .86, .5, 0), largo0=.075, ancho=anc), 'pano')
        G.cose(f'manga_{s}.copa_d', f'del_{s}.sisa'); G.cose(f'manga_{s}.copa_a', f'esp_{s}.sisa'); G.cose(f'manga_{s}.copa_b', f'lat_{s}.sisa'); G.cose(f'manga_{s}.dentro_t', f'manga_{s}.dentro_d')
    # standing collar: a straight band a little shorter above than below
    n1, n2 = largo(G.p['del_i'].borde('cuello')), largo(G.p['esp_i'].borde('cuello')); al = .046; nk = C.J['Neck']; ctr = np.array([nk[0], nk[1] + .011, nk[2] + .008]); R0 = (n1 + n2) / np.pi
    for s, m in (('i', 1), ('d', -1)):
        def pon(P, m=m): a = P[:, 0] / R0; return np.c_[ctr[0] + np.sin(a) * R0 * .97, ctr[1] + .012 + P[:, 1] - .022 * np.cos(a), ctr[2] + np.cos(a) * R0 * 1.05]
        b = [('a1', [(0, 0), (n1, 0)]), ('a2', [(n1, 0), (n1 + n2, 0)]), ('nuca', [(n1 + n2, 0), (n1 + n2 - .003, al)]), ('alto', [(n1 + n2 - .003, al), (.004, al - .004)]), ('frente', [(.004, al - .004), (0, 0)])]; G.pieza(f'cuello_{s}', b if m > 0 else espejo(b), pon, 'cuello', b=0); G.cose(f'cuello_{s}.a1', f'del_{s}.cuello'); G.cose(f'cuello_{s}.a2', f'esp_{s}.cuello')
    G.cose('cuello_i.nuca', 'cuello_d.nuca'); 
    def goma(G, M):
        y = M['U'][:, :, 1].mean(1); tr = np.array([n[:3] in ('del', 'lat', 'esp') for n in G.p])[M['pz']]; k = np.clip(1 - np.abs(y - 1.03) / .065, 0, 1); k = np.minimum(k * 2, 1); return np.c_[1 - .15 * k * tr, np.ones(len(y))]
    G.meta = dict(capas=[], color=(.36, .012, .018), dobladillo=['bajo', 'puno'], propio0=True, tope0=.009, cae=200, goma=goma, clase='falda', orden=0, telas=[dict(tela='pano', color='6d1013')], pesos=pesos_falda(1.00, .86), dens=lambda n: (lambda P: np.full(len(P), .55)) if n[:3] == 'cue' else (lambda P: np.interp(P[:, 1], [-.36, -.28, -.20, -.12, 0, .08], [1, .62, .62, 1, .8, .55])) if n[:3] == 'man' else (lambda P: np.interp(P[:, 1], [1.0, 1.05, 1.30, 1.42], [1, .85, .85, .55])),
        suelto=lambda B, C: np.where(np.char.startswith(B['p'].astype(str), 'manga'), 0, suave(.965, .74, B['X'][:, 1]))); return G


def muceta(C):
    """the short cape: two fronts and two backs joined by a seam that runs over the shoulder and down the arm, cut round so that it sits, then flares"""
    G = Prenda('ortiz_muceta'); R = Ronda(C, 1.24, d=.035, techo=1.25, brazos=True)
    dl = [('centro', [(0, 1.150), (0, 1.476)]), ('cuello', [(0, 1.476), (.044, 1.483), (.079, 1.505), (.098, 1.542)]), ('hombro', [(.098, 1.542), (.17, 1.519), (.24, 1.470), (.31, 1.375), (.41, 1.212)]), ('bajo', [(.41, 1.212), (.31, 1.180), (.16, 1.156), (0, 1.150)])]
    es = [('centro', [(0, 1.150), (0, 1.520)]), ('cuello', [(0, 1.520), (.052, 1.526), (.098, 1.546)]), ('hombro', [(.098, 1.546), (.17, 1.524), (.24, 1.475), (.31, 1.38), (.41, 1.214)]), ('bajo', [(.41, 1.214), (.31, 1.180), (.16, 1.156), (0, 1.150)])]
    for s, m in (('i', 1), ('d', -1)): G.pieza(f'del_{s}', dl if m > 0 else espejo(dl), None, 'muceta'); G.pieza(f'esp_{s}', espejo(es) if m > 0 else es, None, 'muceta')
    for n in ('del_i', 'esp_i', 'esp_d', 'del_d'): R.mete(G.p[n])
    R.pon()
    for s in 'id': G.cose(f'del_{s}.hombro', f'esp_{s}.hombro')
    G.cose('del_i.centro', 'del_d.centro'); G.cose('esp_i.centro', 'esp_d.centro')
    def sujeto(G, M, X, C): I, P = cose_cuello(G, M, C, [('esp_i', 'cuello', 0, 1), ('del_i', 'cuello', 2, 1), ('esp_d', 'cuello', -1e-9, -1), ('del_d', 'cuello', -2, -1)], alza=.020, detras=1.532, delante=1.484, x0=.098); I, P = np.concatenate(I), np.vstack(P); u, j = np.unique(I, return_index=True); return u, P[j], 1.
    G.meta = dict(capas=['ortiz_sotana', 'ortiz_manteo'], color=(.42, .03, .035), dobladillo=['bajo'], sobre=.003, sujeto=[sujeto], bultos=[axila(1), axila(-1, 1.0, ('Head', 'Hand', 'Finger'))]); return G


def hombros(C, m, w, alza=.012, x0=.104):
    """along the top of the shoulder (m: 1 left, -1 right), at a length w from the point that is x0 away from the middle, lifted off the body"""
    X = C.X[(C.grupo('Head', 'Hand', 'Finger', 'Forearm') < .3) & (C.X[:, 1] > 1.25)]; o = []
    for q in np.arange(x0, .25, .01):
        z = X[np.abs(X[:, 0] - m * q) < .012]
        if len(z): t = z[z[:, 1] > z[:, 1].max() - .004].mean(0); o.append([m * q, t[1] + alza, t[2]])
    o = np.array(o); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(o, axis=0), axis=1))]; return np.stack([np.interp(w, L, o[:, k]) for k in range(3)], 1)


def axila(m, abajo=1.10, fuera=('Head', 'Hand', 'Finger', 'Forearm')):
    """what a heavy cape rests on between the arm and the chest: hull of half the trunk and the upper arm"""
    def f(C):
        from scipy.spatial import ConvexHull
        k = (C.grupo(*fuera) < .3) & (C.X[:, 1] > abajo) & (C.X[:, 1] < 1.40) & (C.X[:, 0] * m > .02); P = C.X[k]; H = ConvexHull(P); T = H.simplices.copy(); n = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]); r = (n * H.equations[:, :3]).sum(1) < 0; T[r] = T[r][:, ::-1]; return P, T
    return f


def ruedo(C, u, alza=.014, delante=1.462, detras=1.526, x0=.104):
    """round the base of the neck: u = 0 at the nape, 1 at the point of the left shoulder, 2 at the hollow of the throat; negative on the right"""
    u = np.asarray(u, float); m = np.where(u < 0, -1, 1); v = np.abs(u); X = C.X[(C.grupo('Head', 'Hand', 'Finger', 'Forearm') < .3)]; o = np.zeros((len(u), 3)); z = X[(np.abs(X[:, 0]) < .025)]
    zb = z[np.abs(z[:, 1] - detras) < .012, 2].min() - alza; zf = z[np.abs(z[:, 1] - delante) < .012, 2].max() + alza
    for q in (1, -1):
        k = m == q; h = hombros(C, q, [0.], x0=x0)[0]; f = v[k] * np.pi / 2; at = f <= np.pi / 2; c = np.abs(np.cos(f)); o[k] = np.c_[h[0] * np.sin(f), np.where(at, detras, delante) * c ** 1.4 + h[1] * (1 - c ** 1.4), np.where(at, zb, zf) * c + h[2] * (1 - c)]
    return o


def cose_cuello(G, M, C, tramos, **k):
    """which points of the neck edge go where: tramos = [(piece, edge, u at its inner end, u at its outer end)]"""
    I, P = [], []
    for n, e, u0, u1 in tramos:
        i = M['I'][n, e]; v = M['V'][i]; w = np.r_[0, np.cumsum(np.linalg.norm(np.diff(v, axis=0), axis=1))]; w = w / w[-1]; w = w if abs(v[0, 0]) < abs(v[-1, 0]) else 1 - w; I.append(M['W'][i]); P.append(ruedo(C, u0 + (u1 - u0) * w, **k))
    return I, P


def manteo(C):
    """the long cape: four panels cut close over the shoulder blades and flared from there; held at the nape and along the shoulders, open in front, falling behind the arms"""
    G = Prenda('ortiz_manteo'); R = Ronda(C, 1.24, d=.045, techo=1.25, brazos=True); y0 = .15
    cen = [('centro', [(-.20, y0 + .015), (-.085, .6), (-.012, 1.05), (0, 1.22), (0, 1.520)]), ('cuello', [(0, 1.520), (.055, 1.526), (.104, 1.546)]), ('hombro', [(.104, 1.546), (.16, 1.526)]), ('costura', [(.16, 1.526), (.172, 1.36), (.176, 1.22), (.192, 1.05), (.275, .6), (.40, y0 + .02)]), ('bajo', [(.40, y0 + .02), (.10, y0), (-.20, y0 + .015)])]
    lat = [('costura', [(-.22, y0 + .02), (-.10, .6), (-.016, 1.05), (0, 1.22), (.002, 1.36), (0, 1.526)]), ('hombro', [(0, 1.526), (.04, 1.507), (.078, 1.474)]), ('frente', [(.078, 1.474), (.125, 1.36), (.155, 1.22), (.19, 1.05), (.30, .6), (.42, y0 + .035)]), ('bajo', [(.42, y0 + .035), (.10, y0 + .005), (-.22, y0 + .02)])]
    hue = [('a', [(0, y0), (.32, y0)]), ('b', [(.32, y0), (.17, 1.2), (.17, 1.55)]), ('c', [(.17, 1.55), (0, 1.55)]), ('d', [(0, 1.55), (0, y0)])]; H = {}
    for s, m in (('i', 1), ('d', -1)):
        H[s] = Pieza('hueco', hue if m > 0 else espejo(hue), None, 'pano')   # the open front, only to keep the place
        for n, b in (('cen', cen), ('lat', lat)): G.pieza(f'{n}_{s}', espejo(b) if m > 0 else b, None, 'pano')
    for P in (H['i'], G.p['lat_i'], G.p['cen_i'], G.p['cen_d'], G.p['lat_d'], H['d']): R.mete(P)
    R.pon(); G.cose('cen_i.centro', 'cen_d.centro')
    for s in 'id': G.cose(f'cen_{s}.costura', f'lat_{s}.costura')
    def sujeto(G, M, X, C):
        I, P = cose_cuello(G, M, C, [('cen_i', 'cuello', 0, 1), ('cen_d', 'cuello', -1e-9, -1)])
        for s, m in (('i', 1), ('d', -1)):
            for n, w0 in (('cen', 0), ('lat', largo(G.p[f'cen_{s}'].borde('hombro')))): i = M['I'][f'{n}_{s}', 'hombro']; v = np.abs(M['V'][i]); w = np.r_[0, np.cumsum(np.linalg.norm(np.diff(v, axis=0), axis=1))]; I.append(M['W'][i]); P.append(hombros(C, m, w0 + (w if v[0, 0] < v[-1, 0] else w[-1] - w)))
        I, P = np.concatenate(I), np.vstack(P); u, j = np.unique(I, return_index=True); return u, P[j], 1.
    G.meta = dict(capas=['ortiz_sotana'], color=(.30, .012, .02), dobladillo=['bajo', 'frente'], sobre=.003, sujeto=[sujeto], cae=200, quita=('Forearm', 'Hand', 'Finger')); return G


def faja(C):
    """black silk sash: a wide band laid in flat folds round the waist, tied on the left in front; two ends hang from the knot"""
    G = Prenda('ortiz_faja'); y, al, h = 1.018, .115, .175; q, L, g = C.anillo(y, False, .014); t = L[-1]; n = 4; hondo = .5 * (h ** 2 - al ** 2) ** .5 / n; u0 = np.interp(.42, g, L)   # where the knot is, as a length along the waist from the front
    def pon(P): # flat folds: the height of the band zigzags in and out while it goes down
        a = (P[:, 0] + u0) % t; f = P[:, 1] / h; z = np.abs((f * n) % 1. - .5) * 2; N = np.c_[np.interp(a, L, q[:, 0]), np.interp(a, L, q[:, 1])]; c = np.array([0, C.J['Spine2'][2]]); d = N - c; d /= np.linalg.norm(d, axis=1, keepdims=True); N = N + d * (z * hondo)[:, None]; return np.c_[N[:, 0], y + (f - .5) * al, N[:, 1]]
    G.pieza('banda', [('bajo', [(0, 0), (t, 0)]), ('fin', [(t, 0), (t, h)]), ('alto', [(t, h), (0, h)]), ('ini', [(0, h), (0, 0)])], pon, 'seda'); G.cose('banda.ini', 'banda.fin')
    k = np.array([np.interp(u0, L, q[:, 0]), y, np.interp(u0, L, q[:, 1])]); d = np.array([k[0], 0, k[2] - C.J['Spine2'][2]]); d /= np.linalg.norm(d); e = np.array([d[2], 0, -d[0]])   # knot: place, outwards, sideways
    def cabo(largo_, gx, giro, sal):
        def pon(P):
            f = np.clip(-P[:, 1] / .10, 0, 1); w = .30 + .55 * f; z = np.cos(P[:, 0] / .18 * 2 * np.pi * 3) * .011 * (1 - .4 * f); s = -P[:, 1]; return k + e * (gx + P[:, 0] * w + s * giro)[:, None] + d * (sal + .022 + z + .17 * np.clip(s, 0, .5))[:, None] + np.array([0, 1., 0]) * (-.012 - s * .98)[:, None]
        return pon
    for n_, l, gx, gi, sal in (('cabo_a', .37, -.016, -.10, .036), ('cabo_b', .30, .022, .22, .0)): b = .09; G.pieza(n_, [('alto', [(b, 0), (-b, 0)]), ('izq', [(-b, 0), (-b * 1.05, -l)]), ('bajo', [(-b * 1.05, -l), (b * 1.05, -l)]), ('der', [(b * 1.05, -l), (b, 0)])], cabo(l, gx, gi, sal), 'seda')
    def nudo(P): a = P[:, 1] / .13 * np.pi; r = .034; return k + e * (P[:, 0] * (.40 + .25 * np.cos(a)) + .004 * np.cos(P[:, 0] / .10 * 2 * np.pi * 2.5))[:, None] + d * (.006 + r * np.cos(a) + .005 * np.cos(P[:, 0] / .10 * 2 * np.pi * 2.5))[:, None] + np.array([0, 1., 0]) * (r * 1.15 * np.sin(a))[:, None]
    G.pieza('nudo', [('bajo', [(-.05, -.065), (.05, -.065)]), ('der', [(.05, -.065), (.05, .065)]), ('alto', [(.05, .065), (-.05, .065)]), ('izq', [(-.05, .065), (-.05, -.065)])], nudo, 'seda')
    def sujeto(G, M, X, C): i = np.unique(np.concatenate([M['W'][M['I'][n]] for n in (('cabo_a', 'alto'), ('cabo_b', 'alto'), ('nudo', 'alto'), ('nudo', 'bajo'))])); return i, X[i], 3.
    def muelles(G, M, X): # stitches that keep the folds of the band at their height
        v = M['V'][M['TV'][M['pz'] == 0]].reshape(-1, 2); w = M['T'][M['pz'] == 0].ravel(); w, j = np.unique(w, return_index=True); v = v[j]; from scipy.spatial import cKDTree; K = cKDTree(v); a, b, r = [], [], []
        for f in range(n): m = np.flatnonzero(np.abs(v[:, 1] - (f + .0) * h / n) < h / n * .22); dd, o = K.query(v[m] + [0, h / n]); z = dd < h / n * .25; a.append(w[m[z]]); b.append(w[o[z]]); r.append(np.full(z.sum(), al / n))
        a, b, r = map(np.concatenate, (a, b, r)); return np.c_[a, b], r, np.full(len(a), 6. if len(X) > 9000 else 12.)
    def bulto(C): # what fills the knot
        a, b = np.meshgrid(np.linspace(0, 2 * np.pi, 25)[:-1], np.linspace(0, np.pi, 13)[1:-1]); S = np.c_[(np.cos(a) * np.sin(b)).ravel(), np.cos(b).ravel(), (np.sin(a) * np.sin(b)).ravel()]; from scipy.spatial import ConvexHull; T = ConvexHull(S).simplices.copy(); nn = np.cross(S[T[:, 1]] - S[T[:, 0]], S[T[:, 2]] - S[T[:, 0]]); m = (nn * S[T].mean(1)).sum(1) < 0; T[m] = T[m][:, ::-1]; return k + (S[:, :1] * .020) * e + (S[:, 1:2] * .032) * np.array([0, 1., 0]) + (S[:, 2:] * .026) * d, T
    G.meta = dict(capas=['ortiz_sotana'], color=(.018, .017, .02), dobladillo=['bajo'], sobre=.002, sujeto=[sujeto], muelles=muelles, bultos=[bulto], propio0=True, quita=('Forearm', 'Hand', 'Finger'), etapas=[dict(h=.013), dict(h=.0085), dict(h=.0055)], goma=lambda G, M: np.c_[np.where(M['pz'] == 0, .985, 1.), np.ones(len(M['pz']))]); return G
