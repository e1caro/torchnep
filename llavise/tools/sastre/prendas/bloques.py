"""Pattern blocks that cut themselves to a body: bodice or jacket (tronco), set-in sleeve with or without cuff (manga), collars, waistband, skirt, trousers.
Pattern heights are the body's own at the side seam; over bust, belly and shoulder blades the pieces are longer, by what the way over the body asks for.
Left half is drawn (x grows to the person's left), the right one is its mirror. Pieces: del_i del_d esp_i esp_d manga_i manga_d ..."""
import numpy as np
from scipy.spatial import ConvexHull
from patron import *; from cuerpo import cerca

LADOS = (('i', 1), ('d', -1))


def vestida(C, *nombres):
    """the body with what it already wears, to cut and to place what goes over it. `name+0.02`: made so much thicker. C.sale: folder of the drapes (the scripts set it); without it, the body alone"""
    import copy, os; d = getattr(C, 'sale', None); L = []
    for n in nombres:
        n, _, g = n.partition('+')
        if d and os.path.exists(f'{d}/{n}.npz'): q = np.load(f'{d}/{n}.npz'); L.append(dict(X=hinchada(C, n, float(g))(C)[0] if g else q['X'], T=q['T']))
    if len(L) < len(nombres): print('   not draped yet, cut on the body alone:', nombres)
    o = copy.copy(C); o._a = {}; X, F, W = [C.X], [C.F], [C.W]; n = len(C.X)
    for q in L: X.append(q['X']); F.append(q['T'] + n); W.append(C.pesos(q['X'])[0]); n += len(q['X'])
    from cuerpo import normales; o.X, o.F, o.W = np.vstack(X), np.vstack(F), np.vstack(W); o.N = normales(o.X, o.F); de = type(C).anillo
    def anillo(y, brazos=False, d=.02):   # where the hull is flat in front its first point is any point of the flat: start at the middle
        q = de(o, y, brazos, d)[0]; q = np.vstack([q[:-1], q[:1]]); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))]; m = len(L) - 1; k = [i for i in range(-m // 4, m // 4) if (q[i % m, 0] <= 0) != (q[(i + 1) % m, 0] <= 0)]; i = min(k, key=abs) if k else 0; a, b = q[i % m], q[(i + 1) % m]; t = -a[0] / (b[0] - a[0]) if k else 0; s0 = L[i % m] + t * np.linalg.norm(b - a); s = np.linspace(0, L[-1], len(L)); u = (s + s0) % L[-1]; r = np.c_[np.interp(u, L, q[:, 0]), np.interp(u, L, q[:, 1])]; w = np.unwrap(np.arctan2(r[:, 0], r[:, 1] - (o.J['Spine2'][2] if y > 1 else o.J['Pelvis'][2]))); return r, s, np.maximum.accumulate(w - w[0] + 1e-9 * np.arange(len(w)))
    o.anillo = anillo; return o


def hinchada(C, nombre, grueso):
    """a drape made thicker, for G.meta['bultos']: what lies over a pile of garments that is not drawn whole rests on this. Less along the arm, where wool is pressed, than at the cuffs"""
    def f(_):
        from cuerpo import normales; from hace import alisa; q = np.load(f'{C.sale}/{nombre}.npz'); X, T = q['X'], q['T']; Y = X; g = np.full(len(X), grueso); nom = [str(n) for n in q['piezas']]
        for i, n in enumerate(nom):
            if n.startswith('manga'): o, m = q['of'][i]; v = q['V'][o:o + m, 1]; g[q['W'][o:o + m]] = grueso * np.interp(v, [v.min() + .15, v.min() + .27], [1, .62])
        ax = [Y[q['W'][q['of'][i][0] + np.flatnonzero(np.abs(q['V'][q['of'][i][0]:q['of'][i].sum(), 1]) < .012)]] for i, n in enumerate(nom) if n.startswith('manga')]   # the armpits: wool on the arm and wool on the side press each other flat
        for a in ax: a = a[a[:, 1].argmin()]; d = np.linalg.norm(Y - a, axis=1); g = g * np.interp(d, [.03, .16], [.25, 1])
        for k in range(4): Y = alisa(Y + normales(Y, T) * g[:, None] / 4, T, 3)
        return Y, T
    return f


class Medidas:
    """what a tailor writes down before cutting"""
    def __init__(s, C):
        s.C = C; X = C.X; a = C.grupo('UpperArm', 'Forearm', 'Hand', 'Finger'); s.tr = X[(C.grupo('Head', 'Hand', 'Finger', 'Forearm') < .3)]; s.mujer = C.J['Neck'][1] < 1.49
        m = (a > .35) & (a < .65) & (X[:, 0] > 0); s.axila = X[m][:, 1].min(); s.nuca = C.J['Neck']; s.hx, s.hy = s.hombro()
    def hombro(s):
        x = np.arange(.05, .23, .01); T = [s.tr[np.abs(s.tr[:, 0] - v) < .009] for v in x]; y = np.array([t[:, 1].max() for t in T]); z = [t[t[:, 1] > t[:, 1].max() - .006][:, 2].mean() for t in T]; s.hz = np.polyfit(x[2:], z[2:], 1); return x, y
    def alto(s, x): return np.interp(x, s.hx, s.hy)
    def camino(s, x, y0, lado):
        """length of the way from the shoulder at x down to the height y0, over the front (1) or the back (-1), as a cloth pulled tight goes"""
        P = s.tr[(np.abs(np.abs(s.tr[:, 0]) - x) < .012) & (s.tr[:, 1] > y0 - .01)][:, [2, 1]]; t = P[P[:, 1].argmax()]; P = P[(P[:, 0] - t[0]) * lado >= -1e-6]; H = P[ConvexHull(P).vertices]; b = H[np.abs(H[:, 1] - H[:, 1].min()) < .012]; b = b[(b[:, 0] * lado).argmax()]
        c = (t + b) / 2; an = lambda p: np.arctan2(p[:, 1] - c[1], (p[:, 0] - c[0]) * lado); H = H[np.argsort(-an(H))]; d = t - b; o = H[[(q - b)[0] * lado * d[1] - (q - b)[1] * d[0] * lado > -1e-9 for q in H]]; return largo(np.vstack([t, o[(np.linalg.norm(o - t, axis=1) > 1e-6) & (np.linalg.norm(o - b, axis=1) > 1e-6)], b]))


class Ruedo(Ronda):
    """Ronda for pieces whose hem is a curve: below `piso` they keep the width they have there"""
    def __init__(s, *a, piso=-9., **k): super().__init__(*a, **k); s.piso = piso
    def ancho(s, poly, y): lo, hi = super().ancho(poly, np.maximum(y, s.piso + 1e-4)); return np.minimum(lo, 0), np.maximum(hi, 0)   # an open front keeps its gap: the empty part up to the middle counts


def aparta(C, X, k=None, d=.010, todo=False):
    """moves off the trunk (todo: off the whole body) what waits inside it or closer than d"""
    if not hasattr(C, '_tr') or C._tr[0] is not C.X: a = C.grupo('UpperArm', 'Forearm', 'Hand', 'Finger', 'Head'); C._tr = (C.X, C.F[(a[C.F] < .6).all(1)])
    k = np.ones(len(X), bool) if k is None else k; Y = X[k]; F = C.F if todo else C._tr[1]
    if not len(Y): return X
    for _ in range(3): t, w, _d = cerca(Y, C.X, F); p = (C.X[F[t]] * w[..., None]).sum(1); n = (C.N[F[t]] * w[..., None]).sum(1); n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9); s = ((Y - p) * n).sum(1); m = s < d; Y[m] += n[m] * (d - s[m])[:, None]
    X = X.copy(); X[k] = Y; return X


def eje_brazo(C, s, n=9):
    """the middle of the arm (s: L or R) from the shoulder joint to past the wrist: of the flesh, not of the bones"""
    h, c, u = [C.J[f'{s}_{k}'] for k in ('UpperArm', 'Forearm', 'Hand')]; a = C.grupo('UpperArm', 'Forearm', 'Hand'); X = C.X[a > .5]; P = []
    for p, q in ((h, c), (c, u)):
        d = q - p; L = np.linalg.norm(d); d = d / L
        for t in np.linspace(.0 if p is c else .35, 1. if q is u else .8, 5):
            o = p + d * L * t; v = X - o; k = (np.abs(v @ d) < .009) & (np.linalg.norm(v, axis=1) < .11); P.append((X[k].min(0) + X[k].max(0)) / 2 if 0 else X[k][ConvexHull(X[k] @ np.linalg.svd(np.eye(3) - np.outer(d, d))[0][:, :2]).vertices].mean(0))
    P = np.array([h] + P); e = P[-1] - P[-3]; P = np.vstack([P, P[-1] + e / np.linalg.norm(e) * .12]); K = P.copy()
    for _ in range(3): K[1:-1] = .5 * K[1:-1] + .25 * (K[:-2] + K[2:])
    return K


def tronco(G, C, tela, bajo, pecho, cadera=None, cintura=None, y_cintura=1.08, hombro=.115, caida=.036, cuello=.070, hoyo=None, nuca=None, sisa=None, holgura=.012, abierto=False, cruce=0., d=.022, delantero=.52, canesu=None, techo=1.27, y_ref=None, redondo=0., pinza=None, quiebre=None, abrocha=0., lift=.012, pico=False, abre=0., sube=0., arco=1., atras=0.):
    """fronts and backs from hem to shoulder. pecho, cintura, cadera (at the hem): girths of the garment, ease included. hoyo, nuca: heights of the neckline on the body, front and back.
    pinza: depth of the dart from the side seam to the bust (None: what the body asks for, 0: none); without it the front armhole gapes.
    quiebre: a jacket with lapels: `hoyo` is where the front breaks, from there a straight line folds to the neck; quiebre = length of its last part, where the collar is sewn (edges quiebre, cuello). abrocha: how far below the break the fronts are held together.
    pico: neckline in V, straight from `hoyo` to the shoulder. abre: how much further from the middle an open front is at the hem.
    arco: how round the way over breast and shoulder is where the pieces wait. A full arch (1) is a quarter longer than the cloth of a person with a small bust: let go, it springs up and lies in a tuck across breast and back
    atras: ease along the back alone; less than 0 where the back is hollow and the cloth, which goes straight across it, would lie in tucks over the waist
    sube: how much higher the hem is cut at the side seams than in the middle (a long open garment hangs lower there).
    abierto: fronts not joined; cruce: how much each front goes past the middle. redondo: how much the front corner of the hem is cut away"""
    M = Medidas(C); ys = sisa or M.axila - .025; yr = y_ref or max(bajo, y_cintura); xn = cuello; xs = cuello + hombro; top = M.alto(xn); ef, eb = [M.camino(max(xn, .075), yr, l) - (top - yr) for l in (1, -1)]; ef, eb = max(ef, 0) + holgura, max(eb, 0) + holgura + atras
    hoyo = hoyo or top - .055; nuca = nuca or top - .006; z = lambda q: pecho * q / 2; f, b = z(delantero), z(1 - delantero); cadera = cadera or pecho; cintura = cintura or min(pecho, cadera) * .99 if y_cintura > bajo else None
    lf = lambda g: g * delantero / 2; lb = lambda g: g * (1 - delantero) / 2
    def costado(w): return [(w(pecho), ys)] + ([(w(cintura), y_cintura)] if y_cintura > bajo + .03 else []) + [(w(cadera), bajo)]
    yf, yb = top + ef, top + eb; c = -cruce
    D = (max(0., (ef - eb) * .7) if ef - eb > .016 else 0.) if pinza is None else pinza; ysf = ys + D; yc = hoyo if quiebre or pico else hoyo + ef * .75 if not D else hoyo + D + (ef - D) * .8; lf_ = lf(pecho); at = lambda y_: np.interp(y_, [bajo, y_cintura, ys] if y_cintura > bajo + .03 else [bajo, ys], [lf(cadera), lf(cintura), lf_] if y_cintura > bajo + .03 else [lf(cadera), lf_])
    if D:
        yp = max(min(1.20 if M.mujer else 1.15, ys - .045), y_cintura + .04) if y_cintura > bajo - .03 else 1.2; pu = (max(.125, lf_ * .60), yp + D * .5 + .012); cos_ = [('costado', [(lf_, ysf), (at(yp), yp + D)]), ('pinza_a', [(at(yp), yp + D), pu]), ('pinza_b', [pu, (at(yp), yp)]), ('costado2', [(at(yp), yp)] + ([(lf(cintura), y_cintura)] if y_cintura > bajo + .03 else []) + [(lf(cadera), bajo)])]
    else: cos_ = [('costado', costado(lf))]
    fr = [('centro', [(c, bajo + redondo), (c, yc)]), ('cuello', [(c, yc), (max(c, 0) * .5 + xn * .45, yc + .006), (xn * .9, yc + (yf - yc) * .45), (xn, yf)]), ('hombro', [(xn, yf), (xs, yf - caida)]),
          ('sisa', [(xs, yf - caida), (xs - .017, (yf - caida) * .66 + ysf * .34), (xs - .013, (yf - caida) * .34 + ysf * .66), (xs + (f - xs) * .36, ysf + .022), (f, ysf)])] + cos_ + [('bajo', [(lf(cadera), bajo), (lf(cadera) * .45 + c * .55, bajo - .002), (c, bajo)] if not redondo else [(lf(cadera), bajo), (lf(cadera) * .45, bajo - .002), (c + redondo, bajo), (c + redondo * .3, bajo + redondo * .3), (c, bajo + redondo)])]
    if pico: fr[1] = ('cuello', [(c, yc), (c + (xn - c) * .22, yc + (yf - yc) * .33), (c + (xn - c) * .60, yc + (yf - yc) * .70), (xn, yf)])
    if abre: fr[0] = ('centro', [(c + abre, bajo), (c, yc)]); fr[-1] = ('bajo', [(lf(cadera), bajo), (lf(cadera) * .45 + (c + abre) * .55, bajo - .002), (c + abre, bajo)])
    if quiebre:
        A, B = np.array([c, yc]), np.array([xn, yf]); L = np.linalg.norm(B - A); u = (B - A) / L; nq = np.array([u[1], -u[0]]); g = B - u * quiebre; medio = A + u * (L - quiebre) * .55 + nq * .006; rol = [tuple(A), tuple(medio), tuple(g)]; fr[0:2] = ([('centro', [(c, bajo + redondo), (c, yc - abrocha)]), ('abrocha', [(c, yc - abrocha), (c, yc)])] if abrocha else [fr[0]]) + [('quiebre', rol), ('cuello', [tuple(g), (xn, yf)])]
    es = [('centro', [(0, bajo), (0, nuca + eb)]), ('cuello', [(0, nuca + eb), (xn * .55, nuca + eb + .002), (xn, yb)]), ('hombro', [(xn, yb), (xs + .004, yb - caida)]), ('sisa', [(xs + .004, yb - caida), (xs - .010, (yb - caida) * .62 + ys * .38), (xs - .006, (yb - caida) * .30 + ys * .70), (xs + (b - xs) * .40, ys + .020), (b, ys)]), *([('costado', [(b, ys), (np.interp(yp, [bajo, y_cintura, ys] if y_cintura > bajo + .03 else [bajo, bajo + 1e-6, ys], [lb(cadera), lb(cintura), b] if y_cintura > bajo + .03 else [lb(cadera), lb(cadera), b]), yp)]), ('costado2', [(np.interp(yp, [bajo, y_cintura, ys] if y_cintura > bajo + .03 else [bajo, bajo + 1e-6, ys], [lb(cadera), lb(cintura), b] if y_cintura > bajo + .03 else [lb(cadera), lb(cadera), b]), yp)] + ([(lb(cintura), y_cintura)] if y_cintura > bajo + .03 else []) + [(lb(cadera), bajo)])] if D else [('costado', costado(lb))]), ('bajo', [(lb(cadera), bajo), (lb(cadera) * .45, bajo - .002), (0, bajo)])]
    if sube:
        for L_, w, c0 in ((fr, lf(cadera), c + abre), (es, lb(cadera), 0.)):
            k = [n for n, _ in L_]; j = k.index('costado2' if D else 'costado'); q = list(L_[j][1]); q[-1] = (w, bajo + sube); L_[j] = (k[j], q); L_[k.index('bajo')] = ('bajo', [(float(x), float(bajo + sube * (x / w) ** 2 * (x > c0 + 1e-6))) for x in np.linspace(w, c0, 7)])
    R = Ruedo(C, ys, d=d, techo=techo, piso=bajo + max(redondo, sube))
    for s, m in LADOS: G.pieza(f'del_{s}', fr if m > 0 else espejo(fr), None, tela); G.pieza(f'esp_{s}', espejo(es) if m > 0 else es, None, tela)
    for n in ('del_i', 'esp_i', 'esp_d', 'del_d'): R.mete(G.p[n])
    R.pon()
    def cierra(f, y0, yh, e=1., m=1): # above the armpit the pieces wait closed over the shoulder, as an arch
        def g(P):
            X = f(P); ax = np.abs(P[:, 0]); h = yh - caida * np.clip((ax - xn) / hombro, -.3, 1.3); t = np.clip((P[:, 1] - y0) / (h - y0), 0, 1.02); k = t > 0; a = t * np.pi / 2; w = t ** 2 * (3 - 2 * np.minimum(t, 1)); xs_ = np.clip(ax, max(.05, xn), .225); zs = np.polyval(M.hz, xs_); yt = M.alto(xs_) + lift; X[k] = np.c_[X[:, 0] * (1 - w) + m * P[:, 0] * w, y0 + (yt - y0) * (arco * np.sin(a) + (1 - arco) * t), zs + (X[:, 2] - zs) * (arco * np.maximum(np.cos(a), 0) ** e + (1 - arco) * np.maximum(1 - t, 0))][k]; return aparta(C, X, k)
        return g
    for s in 'id': G.p[f'del_{s}'].pone = cierra(G.p[f'del_{s}'].pone, ysf, yf); G.p[f'esp_{s}'].pone = cierra(G.p[f'esp_{s}'].pone, ys, yb, .5, -1)   # a back piece is drawn as seen from behind
    for s in 'id': G.cose(f'del_{s}.costado', f'esp_{s}.costado'); G.cose(f'del_{s}.hombro', f'esp_{s}.hombro'); D and (G.cose(f'del_{s}.costado2', f'esp_{s}.costado2'), G.cose(f'del_{s}.pinza_a', f'del_{s}.pinza_b', True))
    if not abierto: G.cose('del_i.centro', 'del_d.centro')
    elif abrocha: G.cose('del_i.abrocha', 'del_d.abrocha')
    G.cose('esp_i.centro', 'esp_d.centro'); G.med = dict(M=M, ys=ys, yf=yf, yb=yb, xn=xn, xs=xs, ef=ef, eb=eb, hoyo=hoyo, nuca=nuca, top=top, bajo=bajo, D=D, yc=yc, sube=sube, ld=lf(cadera), le=lb(cadera)); G.med.update(dict(rol=rol, u=u, m=nq) if quiebre else {}); return G


def manga(G, C, tela, ancho, boca, largo_, puno=None, alto=.05, facil=1.05, sube=None, codo=.95, tela_puno=None, r=None, frunce=None):
    """set-in sleeve. ancho: girth at the top; boca: girth below; largo_: from the point of the shoulder to its end (cuff included). puno: girth of the cuff the sleeve is gathered to"""
    sd, st = largo(G.p['del_i'].borde('sisa')), largo(G.p['esp_i'].borde('sisa')); H, cd, ct = copa(sd, st, ancho, facil=facil); sube = H - .035 if sube is None else sube; L = largo_ - (alto if puno else 0); W = ancho; y1 = -(L - H); ym = y1 * .45
    for s, m in LADOS:
        S = 'L' if m > 0 else 'R'; eje = eje_brazo(C, S); wm = W / 2 * codo * .5 + (W / 2 + (boca / 2 - W / 2) * .45) * .5
        b = [('copa_d', cd), ('copa_t', ct), ('dentro_t', [(W / 2, 0), (wm, ym), (boca / 2, y1)]), ('boca', [(boca / 2, y1), (0, y1 - .006), (-boca / 2, y1)]), ('dentro_d', [(-boca / 2, y1), (-wm, ym), (-W / 2, 0)])]; b = [(k, [tuple(q) for q in p]) for k, p in b]
        anc = lambda y: np.interp(y, [y1, ym, 0, H], [boca, wm * 2, W, W]); G.pieza(f'manga_{s}', b if m > 0 else espejo(b), tubo(eje, lambda t: np.full(len(t), r or .06), (m * .86, .5, 0), largo0=sube, ancho=anc), tela)
        G.p[f'manga_{s}'].pone = lambda P, f=G.p[f'manga_{s}'].pone: aparta(C, f(P), None, .008, True)
        G.cose(f'manga_{s}.copa_d', f'del_{s}.sisa'); G.cose(f'manga_{s}.copa_t', f'esp_{s}.sisa'); G.cose(f'manga_{s}.dentro_t', f'manga_{s}.dentro_d')
        if puno:
            p = puno / 2; b = [('alto', [(-p, 0), (p, 0)]), ('ct', [(p, 0), (p, -alto)]), ('filo', [(p, -alto), (-p, -alto)]), ('cd', [(-p, -alto), (-p, 0)])]; G.pieza(f'manga_puno_{s}', b if m > 0 else espejo(b), tubo(eje, lambda t: np.full(len(t), .03), (m * .86, .5, 0), largo0=sube - y1 + .004, ancho=lambda y: np.full(len(y), puno)), tela_puno or 'cuello')
            G.cose(f'manga_puno_{s}.ct', f'manga_puno_{s}.cd'); G.cose(f'manga_puno_{s}.alto', f'manga_{s}.boca')
    G.med.update(H=H, L=L); return G


def escote(G, orden):
    """the neckline where it waits, as one line in space with its length: orden = pieces' edges one after another, `-` before those that run backwards"""
    L = []
    for e in orden: n, b = e.lstrip('-').split('.'); q = G.p[n].pone(reparte(G.p[n].borde(b), 40)); L.append(q[::-1] if e[0] == '-' else q)
    for i in range(len(L) - 1): m = (L[i][-1] + L[i + 1][0]) / 2; L[i][-1] = m; L[i + 1][0] = m
    P = np.vstack([L[0]] + [q[1:] for q in L[1:]]); return P


def desde_escote(G, orden, sr, inclina, lejos=0., C=None, d=.030):
    """where a collar waits: it leaves the neckline outwards, `inclina` above the horizontal. sr: pattern point -> (share of the neckline, distance to it)"""
    E = escote(G, orden); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(E, axis=0), axis=1))]; s /= s[-1]; c = np.array([0, 0, (E[:, 2].min() + E[:, 2].max()) / 2]); w = np.exp(-.5 * ((np.arange(-12, 13)) / 5.) ** 2); w /= w.sum()
    def f(P):
        t, r = sr(P); p = np.stack([np.interp(t, s, E[:, k]) for k in range(3)], 1); u = p - c; u[:, 1] = 0; u /= np.linalg.norm(u, axis=1, keepdims=True); o = p + u * (np.cos(inclina) * r + lejos)[:, None] + np.array([0, 1., 0]) * (np.sin(inclina) * r)[:, None]; k = r > .008; return o if C is None else aparta(C, o, k, d)
    return f


ESCOTE = ['del_i.cuello', '-esp_i.cuello', 'esp_d.cuello', '-del_d.cuello']   # from the front centre round by the left


def tirilla(G, C, tela, alto=.036, cierra=.94, inclina=1.25, lejos=.004, baja=.008):
    """standing band round the neck, sewn to the neckline and closed in front. cierra: its upper edge over its lower one; baja: how much lower it is in front"""
    n1, n2 = [largo(G.p[k].borde('cuello')) for k in ('del_i', 'esp_i')]; N = 2 * (n1 + n2); X = [0, n1, n1 + n2, n1 + 2 * n2, N]; k = N * (1 - cierra) / 2; y = lambda x: alto - baja * np.cos(np.pi * np.minimum(x, N - x) / N) ** 2; up = [(k + (N - 2 * k) * t, float(y(N * t))) for t in np.linspace(1, 0, 13)]
    b = [(e, [(X[i], 0), (X[i + 1], 0)]) for i, e in enumerate(('i1', 'i2', 'd2', 'd1'))] + [('fin', [(N, 0), up[0]]), ('canto', up), ('ini', [up[-1], (0, 0)])]
    G.pieza('cuello', b, desde_escote(G, ESCOTE, lambda P: (np.clip(P[:, 0] / N, 0, 1), P[:, 1]), inclina, lejos=lejos, C=None), tela); G.cose('cuello.fin', 'cuello.ini', True)
    for s in 'id': G.cose(f'cuello.{s}1', f'del_{s}.cuello'); G.cose(f'cuello.{s}2', f'esp_{s}.cuello')
    return G


def cuello_bebe(G, C, tela='cuello', ancho=.055, vuelo=.80, punta=.012, inclina=-.62):
    """flat turned-down collar cut as part of a ring: the nearer vuelo is to 1 the flatter it lies; less makes it stand at the back. One piece, open in front; seen from outside, its x grows from the nape to the person's right"""
    n1, n2 = [largo(G.p[k].borde('cuello')) for k in ('del_i', 'esp_i')]; N = 2 * (n1 + n2); tot = 2 * np.pi * vuelo; r0 = N / tot; q = lambda t, r: (r * np.sin(t), -r * np.cos(t)); T = tot / 2; tb = n2 / r0; k = np.linspace
    arc = lambda a, b, r: [q(t, r) for t in k(a, b, 7)]; r1 = r0 + ancho; e = punta / r1
    b = [('i1', arc(-T, -tb, r0)), ('i2', arc(-tb, 0, r0)), ('d2', arc(0, tb, r0)), ('d1', arc(tb, T, r0)), ('pd', [q(T, r0), q(T - e * .1, r0 + ancho * .5), q(T - e, r1 - .010), q(T - e * 2.6, r1)]), ('canto', arc(T - e * 2.6, -T + e * 2.6, r1)), ('pi', [q(-T + e * 2.6, r1), q(-T + e, r1 - .010), q(-T + e * .1, r0 + ancho * .5), q(-T, r0)])]
    G.med['r0'] = r0; G.pieza('cuello', b, desde_escote(G, ESCOTE, lambda P: ((np.arctan2(P[:, 0], -P[:, 1]) + T) / tot, np.hypot(P[:, 0], P[:, 1]) - r0), inclina, C=C), tela)
    for s in 'id': G.cose(f'cuello.{s}1', f'del_{s}.cuello'); G.cose(f'cuello.{s}2', f'esp_{s}.cuello')
    return G


def solapa(G, C, tela, ancho=.085, gorja=.036, baja=8., lejos=.016, de_pie=False):
    """lapels, cut as they are seen when folded: from the break up the roll line, along the gorge where the collar is sewn, the notch, the point and the outer edge. de_pie: they start standing off the roll line and are turned down during the drape (G.meta['vuelca'])"""
    A, _, B = [np.array(q) for q in G.med['rol']]; u, m = G.med['u'], G.med['m']; L = np.linalg.norm(B - A); r = np.radians(baja); g = m * np.cos(r) - u * np.sin(r); T = lambda *q: [tuple(x) for x in q]; Q, P = B + g * gorja, B + g * ancho
    b = [('quiebre', G.med['rol']), ('gorja', T(B, Q)), ('muesca', T(Q, P)), ('canto', T(P, A + u * L * .72 + m * ancho * .90, A + u * L * .36 + m * ancho * .52, A))]
    for s, k in LADOS:
        def pone(V, f=G.p[f'del_{s}'].pone, k=k): X = f(V); W = V * [k, 1]; h = np.clip(((W - A) @ m) / .014, 0, 1) * lejos; o = X - [0, 0, C.J['Spine2'][2]]; o[:, 1] = 0; o /= np.linalg.norm(o, axis=1, keepdims=True); return X + o * h[:, None]
        def alza(V, f=G.p[f'del_{s}'].pone, k=k): W = V * [k, 1] - A; h = np.maximum(W @ m, 0); X = f((A + (W @ u)[:, None] * u) * [k, 1]); n = np.array([.25 * k, .1, 1.]); return X + n / np.linalg.norm(n) * h[:, None]
        pone = alza if de_pie else pone; G.pieza(f'solapa_{s}', b if k > 0 else espejo(b), pone, tela); G.cose(f'solapa_{s}.quiebre', f'del_{s}.quiebre')
    return G


def cuello_solapa(G, C, tela, ancho=.058, vuelo=.60, gorja=.036, pico=.020, inclina=-.62, d=.040):
    """collar of a jacket: ring round the neck from gorge to gorge; its ends are sewn to the lapels as far as `gorja`, the rest is the notch"""
    n1, n2 = [largo(G.p[k].borde('cuello')) for k in ('del_i', 'esp_i')]; N = 2 * (n1 + n2); tot = 2 * np.pi * vuelo; r0 = N / tot; q = lambda t, r: (r * np.sin(t), -r * np.cos(t)); T = tot / 2; tb = n2 / r0; k = np.linspace; r1 = r0 + ancho; e = pico / r1; arc = lambda a, b, r: [q(t, r) for t in k(a, b, 7)]
    b = [('i1', arc(-T, -tb, r0)), ('i2', arc(-tb, 0, r0)), ('d2', arc(0, tb, r0)), ('d1', arc(tb, T, r0)), ('gorja_d', [q(T, r0), q(T, r0 + gorja)]), ('pico_d', [q(T, r0 + gorja), q(T - e * .25, r1 + .006)]), ('canto', [q(T - e * .25, r1 + .006)] + arc(T - e * 2.4, -T + e * 2.4, r1) + [q(-T + e * .25, r1 + .006)]), ('pico_i', [q(-T + e * .25, r1 + .006), q(-T, r0 + gorja)]), ('gorja_i', [q(-T, r0 + gorja), q(-T, r0)])]
    G.med['r0'] = r0; G.pieza('cuello', b, desde_escote(G, ESCOTE, lambda P: ((np.arctan2(P[:, 0], -P[:, 1]) + T) / tot, np.hypot(P[:, 0], P[:, 1]) - r0), inclina, C=C, d=d), tela)
    for s in 'id': G.cose(f'cuello.{s}1', f'del_{s}.cuello'); G.cose(f'cuello.{s}2', f'esp_{s}.cuello'); G.cose(f'cuello.gorja_{s}', f'solapa_{s}.gorja')
    return G


def solapa_encima(G, h=.003):
    """for G.meta['encima']: lapels and collar lie on the jacket"""
    A = np.array(G.med['rol'][0])
    def f(k, P):
        if k == 'cuello': return h * np.clip((np.hypot(P[:, 0], P[:, 1]) - G.med['r0']) / .012, 0, 1)
        return h * np.clip(((P * [1 if k[-1] == 'i' else -1, 1] - A) @ G.med['m']) / .012, 0, 1) if k[:6] == 'solapa' else np.zeros(len(P))
    return f


def falda_tubo(G, C, tela, perfil, lado=.26, centro=.085, detras=.085, d=.014, baja=.004):
    """fitted skirt of six panels: perfil = [(height, girth), ...] from the waist down. Gives the edges for pretina(abajo=)"""
    Y = np.array([p[0] for p in perfil]); W = np.array([p[1] for p in perfil]); y1, y0 = Y[0], Y[-1]; c = [-centro, centro, lado, .5 - detras, .5 + detras, 1 - lado, 1 - centro]; R = Ruedo(C, y1, d=d, techo=1.2, suelo=.90, piso=y0)
    for i in range(6):
        k = (c[i + 1] - c[i]) / 2; lad = [(k * w, y) for y, w in zip(Y, W)]; a, b = lad[0][0], lad[-1][0]; al = [('alto', [(-a, y1), (a, y1)])] if i % 3 else [('alto_a', [(-a, y1), (0, y1)]), ('alto_b', [(0, y1), (a, y1)])]
        R.mete(G.pieza(f'f{i}', al + [('fin', lad), ('ruedo', [(b, y0), (b * .5, y0 - baja * .75), (0, y0 - baja), (-b * .5, y0 - baja * .75), (-b, y0)]), ('ini', [(-x, y) for x, y in lad[::-1]])], None, tela))
    R.pon()
    for i in range(6): G.cose(f'f{i}.fin', f'f{(i + 1) % 6}.ini', True)
    return [['f0.alto_b', 'f1.alto'], ['f2.alto', 'f3.alto_a'], ['f3.alto_b', 'f4.alto'], ['f5.alto', 'f0.alto_a']]


def lista(e): return [e] if isinstance(e, str) else list(e)


def pretina(G, C, tela, y, alto, largo_, arriba=None, abajo=None, reparto=None, n='pretina', d=.012, cierra=True):
    """band round the waist in pieces, from the front centre to the left and round. arriba, abajo: for each piece of the band, the edge or the edges (in order) sewn to it. reparto: share of each piece (else that of `arriba`)"""
    lar = lambda e: sum(largo(G.p[q.split('.')[0]].borde(q.split('.')[1])) for q in lista(e)); k = len(arriba or abajo); w = np.array(reparto if reparto is not None else [lar(e) for e in (arriba or abajo)], float); w = w / w.sum() * largo_; x = np.r_[0, np.cumsum(w)]
    def pon(P): q, L, g = C.anillo(y, False, d); s = (P[:, 0] / largo_ * L[-1]) % L[-1]; return np.c_[np.interp(s, L, q[:, 0]), P[:, 1], np.interp(s, L, q[:, 1])]
    for i in range(k):
        def canto(E, y_, m):
            E = lista(E) if E else ['']; l = np.array([lar(e) if e else 1. for e in E]); t = x[i] + np.r_[0, np.cumsum(l / l.sum())] * w[i]; t[-1] = x[i + 1]; o = [(f'{m}{j}', [(t[j], y_), (t[j + 1], y_)]) for j in range(len(E))]; return o, [(f'{n}{i}.{m}{j}', e) for j, e in enumerate(E) if e]
        A, ca = canto(arriba and arriba[i], y + alto / 2, 'alto'); B, cb = canto(abajo and abajo[i], y - alto / 2, 'bajo'); B = [(m, p[::-1]) for m, p in B[::-1]]
        G.pieza(f'{n}{i}', A + [('fin', [(x[i + 1], y + alto / 2), (x[i + 1], y - alto / 2)])] + B + [('ini', [(x[i], y - alto / 2), (x[i], y + alto / 2)])], pon, tela)
        for u, v in ca + cb: G.cose(u, v)
    for i in range(k if cierra else k - 1): G.cose(f'{n}{i}.fin', f'{n}{(i + 1) % k}.ini')
    return G


def falda(G, C, tela, y1, y0, cintura, vuelo, lado=.26, centro=.085, detras=.08, d=.03, baja=.006, techo=1.2, ondas=24, honda=.006):
    """six gores: front centre f0, then to the left f1 f2 (the side seam between them at the share `lado` of the waist), back centre f3, f4 f5. cintura: cloth at the top; vuelo: at the hem.
    Gives the edges for pretina(abajo=...) in four quarters that start at the front centre"""
    c = [-centro, centro, lado, .5 - detras, .5 + detras, 1 - lado, 1 - centro]; R = Ruedo(C, y1, d=d, techo=techo, suelo=.90, piso=y0); ex = (vuelo - cintura) / 12
    for i in range(6):
        a = (c[i + 1] - c[i]) * cintura / 2; b = a + ex; h = y1 - y0; lad = [(a, y1), (a + ex * .40, y1 - h * .33), (a + ex * .72, y1 - h * .66), (b, y0)]; al = [('alto', [(-a, y1), (a, y1)])] if i % 3 else [('alto_a', [(-a, y1), (0, y1)]), ('alto_b', [(0, y1), (a, y1)])]
        R.mete(G.pieza(f'f{i}', al + [('fin', lad), ('ruedo', [(b, y0), (b * .5, y0 - baja * .75), (0, y0 - baja), (-b * .5, y0 - baja * .75), (-b, y0)]), ('ini', [(-x, y) for x, y in lad[::-1]])], None, tela))
    R.pon()
    if ondas:
        for i in range(6):
            def pone(P, f=G.p[f'f{i}'].pone):
                X = f(P); t = np.arctan2(X[:, 0], X[:, 2] - z0); u = np.c_[np.sin(t), 0 * t, np.cos(t)]; return X + u * (honda * np.cos(ondas * t) * np.clip(1 - (y1 - P[:, 1]) / .22, .15, 1))[:, None]
            z0 = C.J['Pelvis'][2] - .01; G.p[f'f{i}'].pone = pone
    for i in range(6): G.cose(f'f{i}.fin', f'f{(i + 1) % 6}.ini', True)
    return [['f0.alto_b', 'f1.alto'], ['f2.alto', 'f3.alto_a'], ['f3.alto_b', 'f4.alto'], ['f5.alto', 'f0.alto_a']]


def cuello_encima(G, h=.0025):
    """for G.meta['encima']: the turned-down collar lies on the dress, not in it"""
    return lambda k, P: h * np.clip((np.hypot(P[:, 0], P[:, 1]) - G.med['r0']) / .012, 0, 1) if k == 'cuello' else np.zeros(len(P))


def axila(W, X, C, m, k=.7, baja=40):
    """for G.meta['pesos'], wide sleeves (m: their points): how much of a point goes with the arm, so that the cloth under it keeps its order when the arm comes down. A point far below the shoulder moves inwards by much; taken along whole it passes the points next to the ribs, and the sleeve shows its lining at the armpit. So none may go further than k of its own distance to the side of the chest"""
    W = W.copy(); a = np.radians(baja); x = np.abs(X[:, 0])
    for s in 'LR':
        h = C.J[f'{s}_UpperArm']; L = [i for i, q in enumerate(C.nombres) if f'_{s}_' in q and any(z in q for z in ('UpperArm', 'Fore', 'Hand', 'Finger'))]; c = next(i for i, q in enumerate(C.nombres) if q.endswith(f'{s}_Clavicle')); z = m & (X[:, 0] * h[0] > 0)
        D = np.sin(a) * (h[1] - X[:, 1]) + (1 - np.cos(a)) * (x - abs(h[0])); w = W[:, L].sum(1); n = np.where(z & (D > .004), np.minimum(w, k * np.maximum(x - abs(h[0]) + .03, 0) / np.maximum(D, .004)), w); W[:, L] *= (n / np.maximum(w, 1e-9))[:, None]; W[:, c] += w - n
    return W


def dobla_en(G, piezas):
    """for G.meta['pliegue']: the seams that join these pieces to the rest are folds, not flat cloth (a collar turned down, a lapel)"""
    def f(S, X, T, U, pz): m = np.array([n.startswith(piezas) for n in G.p])[pz]; a, b = S.par; k = S.kb.numpy(); k[m[a] != m[b]] = 0; S.kb.assign(k); return np.zeros(len(a))
    return f


def al_talle(C, y, k=.3, d=.006, partes=('del', 'esp')):
    """for G.meta['sujeto']: the hem of fronts and backs is held at the height y, close to the body: a blouse tucked into a skirt, the rib of a jumper on the hips. What is pulled over breast and back at the start cannot lift it, and lies in no tuck"""
    def f(G, M, X, _):
        i = np.unique(np.concatenate([M['W'][M['I'][n, 'bajo']] for n in G.p if n.startswith(partes)])); q, L, _a = C.anillo(y, False, d); from scipy.spatial import cKDTree; s = np.linspace(0, L[-1], 800); R = np.c_[np.interp(s, L, q[:, 0]), np.interp(s, L, q[:, 1])]; j = cKDTree(R).query(M['X'][i][:, [0, 2]])[1]; return i, np.c_[R[j, 0], np.full(len(i), y), R[j, 1]], k
    return f


def quiebra(G):
    """for G.meta['pliegue']: every seam is a crease, as in a pleat: the cloth turns there without a will of its own"""
    def f(S, X, T, U, pz): a, b = S.par; k = S.kb.numpy(); k[pz[a] != pz[b]] = 0; S.kb.assign(k); return np.zeros(len(a))
    return f


def planchado(G, arriba=9., veces=3., piezas=None):
    """for G.meta['pliegue']: pressed folds. The cloth wants the shape its pieces were laid in (their `pone`), below the height `arriba`, and holds it `veces` times harder than flat cloth"""
    def f(S, X, T, U, pz):
        X0 = np.array(X, float); es = np.zeros(len(T), bool)
        for i, (k, p) in enumerate(G.p.items()):
            t = pz == i
            if t.any() and (piezas is None or k.startswith(piezas)): X0[T[t].ravel()] = p.pone(U[t].reshape(-1, 2)); es |= t
        a, b = S.par; x = X0[S.E]; z = es[a] & es[b] & (x.mean(1)[:, 1] < arriba); v = (S.Q.numpy()[..., None] * x).sum(1); m = np.cross(x[:, 1] - x[:, 0], x[:, 2] - x[:, 0]) + np.cross(x[:, 3] - x[:, 0], x[:, 1] - x[:, 0]); m /= np.maximum(np.linalg.norm(m, axis=1, keepdims=True), 1e-20); kb = S.kb.numpy(); kb[z] *= veces; S.kb.assign(kb); return np.where(z, (v * m).sum(1), 0.)
    return f


def plancha(d):
    """takes the drawn line of a seam away again, where two pieces are one cloth: d = distance to the seam"""
    d = np.abs(d); return .00055 * np.exp(-(d / .0019) ** 2) - .0003 * np.exp(-((d - .006) / .004) ** 2)


def boton(P, c, r=.0065, alto=.0026):
    """a button seen from the front: rim, dish and the dent it leaves in the cloth"""
    d = np.hypot(P[:, 0] - c[0], P[:, 1] - c[1]) / r; e = 1 / (1 + np.exp(np.clip((d - 1) / .06, -50, 50))); return alto * e * (.80 + .20 * np.exp(-((d - .78) / .16) ** 2)) - .0006 * np.exp(-((d - 1.35) / .45) ** 2) * (1 - e)


def tapeta(G, k, P, y0, y1, n, encima=-1, ancho=.016, r=.0065, alto=.0012, puntada=True):
    """relief of a buttoned front whose two halves are sewn as one: the half `encima` (-1: the person's right, as women's clothes; 1: the left, as men's) laps over the other as far as `ancho` past the middle; n buttons from y1 down to y0"""
    h = np.zeros(len(P)); s = {'del_i': 1, 'del_d': -1}.get(k)
    if s is None: return h
    x = P[:, 0]; u = x * -encima; h += plancha(x) + alto / (1 + np.exp(np.clip((u - ancho) / .0006, -50, 50)))
    if puntada:
        for q in (ancho - .003, -ancho + .003): h -= .00035 * np.exp(-((u - q) / .0010) ** 2)
    for y in np.linspace(y1, y0, n): h += boton(P, (0, y), r)
    return h


class Casco:
    """what a shawl or a cape rests on: the hull of trunk and upper arms, walked down from the neck. at(theta, l): theta 0 at the back, growing to the person's right, pi in front; l = way down along the hull"""
    def __init__(s, C, d=.03, abajo=.75, n=181, arriba=None):
        """arriba: a shawl tied round the waist: it starts at this height instead of the neck, and the arms do not count"""
        X = C.X; nk = C.J['Neck'] if arriba is None else np.array([0, arriba, C.J['Pelvis'][2]]); k = (C.grupo('Head', 'Hand', 'Finger', 'Forearm', *(() if arriba is None else ('UpperArm',))) < .3) & (X[:, 1] < nk[1] + .02) & (X[:, 1] > abajo); H = ConvexHull(X[k]); N, o = H.equations[:, :3], H.equations[:, 3] - d; c = np.array([0, 0, nk[2]]); s.t = np.linspace(-np.pi, np.pi, n); y = np.linspace(nk[1] + .012 + d * .5, abajo - .2, 400); R = np.zeros((n, 400))
        for i, t in enumerate(s.t): u = np.array([-np.sin(t), 0, -np.cos(t)]); a = N @ u; m = a > 1e-6; R[i] = np.maximum.accumulate(np.maximum(((-o - N @ c)[m][:, None] - N[m][:, 1:2] * y[None]) / a[m][:, None], .02).min(0))
        s.P = np.stack([-np.sin(s.t)[:, None] * R, np.broadcast_to(y, R.shape), -np.cos(s.t)[:, None] * R + c[2]], -1); s.L = np.concatenate([np.zeros((n, 1)), np.cumsum(np.linalg.norm(np.diff(s.P, axis=1), axis=2), 1)], 1); s.l = np.linspace(0, .9, 361); s.Q = np.stack([np.stack([np.interp(s.l, s.L[i], s.P[i, :, j]) for j in range(3)], 1) for i in range(n)])
    def girth(s, l): q = s.at(s.t, np.full(len(s.t), l)); return np.linalg.norm(np.diff(q, axis=0), axis=1).sum()
    def at(s, t, l):
        a = np.clip((t - s.t[0]) / (s.t[1] - s.t[0]), 0, len(s.t) - 1.001); b = np.clip(l / s.l[1], 0, len(s.l) - 1.001); i, j = a.astype(int), b.astype(int); f, g = (a - i)[:, None], (b - j)[:, None]; Q = s.Q; return (Q[i, j] * (1 - f) + Q[i + 1, j] * f) * (1 - g) + (Q[i, j + 1] * (1 - f) + Q[i + 1, j + 1] * f) * g


def suelta(y1, y0, *mas):
    """how loose: 0 above y1, 1 below y0; sleeves, collars and what is listed stay tight"""
    from hace import suave
    def f(B, C): m = np.array([not k.startswith(('manga', 'cuello') + mas) for k in B['p']]); return suave(y1, y0, B['X'][:, 1]) * m
    return f
