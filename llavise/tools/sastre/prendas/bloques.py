"""Pattern blocks that cut themselves to a body: bodice or jacket (tronco), set-in sleeve with or without cuff (manga), collars, waistband, skirt, trousers.
Pattern heights are the body's own at the side seam; over bust, belly and shoulder blades the pieces are longer, by what the way over the body asks for.
Left half is drawn (x grows to the person's left), the right one is its mirror. Pieces: del_i del_d esp_i esp_d manga_i manga_d ..."""
import numpy as np
from scipy.spatial import ConvexHull
from patron import *

LADOS = (('i', 1), ('d', -1))


class Medidas:
    """what a tailor writes down before cutting"""
    def __init__(s, C):
        s.C = C; X = C.X; a = C.grupo('UpperArm', 'Forearm', 'Hand', 'Finger'); s.tr = X[(C.grupo('Head', 'Hand', 'Finger', 'Forearm') < .3)]; s.mujer = C.J['Neck'][1] < 1.49
        m = (a > .35) & (a < .65) & (X[:, 0] > 0); s.axila = X[m][:, 1].min(); s.nuca = C.J['Neck']; s.hx, s.hy = s.hombro()
    def hombro(s):
        x = np.arange(.05, .23, .01); y = np.array([s.tr[np.abs(s.tr[:, 0] - v) < .009][:, 1].max() for v in x]); return x, y
    def alto(s, x): return np.interp(x, s.hx, s.hy)
    def camino(s, x, y0, lado):
        """length of the way from the shoulder at x down to the height y0, over the front (1) or the back (-1), as a cloth pulled tight goes"""
        P = s.tr[(np.abs(np.abs(s.tr[:, 0]) - x) < .012) & (s.tr[:, 1] > y0 - .01)][:, [2, 1]]; t = P[P[:, 1].argmax()]; P = P[(P[:, 0] - t[0]) * lado >= -1e-6]; H = P[ConvexHull(P).vertices]; b = H[np.abs(H[:, 1] - H[:, 1].min()) < .012]; b = b[(b[:, 0] * lado).argmax()]
        c = (t + b) / 2; an = lambda p: np.arctan2(p[:, 1] - c[1], (p[:, 0] - c[0]) * lado); H = H[np.argsort(-an(H))]; d = t - b; o = H[[(q - b)[0] * lado * d[1] - (q - b)[1] * d[0] * lado > -1e-9 for q in H]]; return largo(np.vstack([t, o[(np.linalg.norm(o - t, axis=1) > 1e-6) & (np.linalg.norm(o - b, axis=1) > 1e-6)], b]))


def tronco(G, C, tela, bajo, pecho, cadera=None, cintura=None, y_cintura=1.08, hombro=.115, caida=.036, cuello=.070, hoyo=None, nuca=None, sisa=None, holgura=.012, abierto=False, cruce=0., d=.022, delantero=.52, canesu=None, techo=1.27, y_ref=None, redondo=0.):
    """fronts and backs from hem to shoulder. pecho, cintura, cadera (at the hem): girths of the garment, ease included. hoyo, nuca: heights of the neckline on the body, front and back.
    abierto: fronts not joined; cruce: how much each front goes past the middle. redondo: how much the front corner of the hem is cut away"""
    M = Medidas(C); ys = sisa or M.axila - .025; yr = y_ref or max(bajo, y_cintura); xn = cuello; xs = cuello + hombro; top = M.alto(xn); ef, eb = [M.camino(max(xn, .075), yr, l) - (top - yr) for l in (1, -1)]; ef, eb = max(ef, 0) + holgura, max(eb, 0) + holgura
    hoyo = hoyo or top - .055; nuca = nuca or top - .006; z = lambda q: pecho * q / 2; f, b = z(delantero), z(1 - delantero); cadera = cadera or pecho; cintura = cintura or min(pecho, cadera) * .99 if y_cintura > bajo else None
    lf = lambda g: g * delantero / 2; lb = lambda g: g * (1 - delantero) / 2
    def costado(w): return [(w(pecho), ys)] + ([(w(cintura), y_cintura)] if y_cintura > bajo + .03 else []) + [(w(cadera), bajo)]
    yf, yb = top + ef, top + eb; c = -cruce
    fr = [('centro', [(c, bajo + redondo), (c, hoyo + ef * .75)] if not redondo else [(c, bajo + redondo), (c, hoyo + ef * .75)]), ('cuello', [(c, hoyo + ef * .75), (max(c, 0) * .5 + xn * .45, hoyo + ef * .75 + .006), (xn * .9, hoyo + ef * .75 + (yf - hoyo - ef * .75) * .45), (xn, yf)]), ('hombro', [(xn, yf), (xs, yf - caida)]),
          ('sisa', [(xs, yf - caida), (xs - .017, (yf - caida) * .66 + ys * .34), (xs - .013, (yf - caida) * .34 + ys * .66), (xs + (f - xs) * .36, ys + .022), (f, ys)]), ('costado', costado(lf)), ('bajo', [(lf(cadera), bajo), (lf(cadera) * .45, bajo - .002), (c + redondo, bajo)] + ([(c + redondo * .3, bajo + redondo * .3), (c, bajo + redondo)] if redondo else [(c, bajo)] if c + redondo != c else []))]
    if not redondo: fr[-1] = ('bajo', [(lf(cadera), bajo), (lf(cadera) * .45 + c * .55, bajo - .002), (c, bajo)])
    es = [('centro', [(0, bajo), (0, nuca + eb)]), ('cuello', [(0, nuca + eb), (xn * .55, nuca + eb + .002), (xn, yb)]), ('hombro', [(xn, yb), (xs + .004, yb - caida)]), ('sisa', [(xs + .004, yb - caida), (xs - .010, (yb - caida) * .62 + ys * .38), (xs - .006, (yb - caida) * .30 + ys * .70), (xs + (b - xs) * .40, ys + .020), (b, ys)]), ('costado', costado(lb)), ('bajo', [(lb(cadera), bajo), (lb(cadera) * .45, bajo - .002), (0, bajo)])]
    R = Ronda(C, ys, d=d, techo=techo)
    for s, m in LADOS: G.pieza(f'del_{s}', fr if m > 0 else espejo(fr), None, tela); G.pieza(f'esp_{s}', espejo(es) if m > 0 else es, None, tela)
    for n in ('del_i', 'esp_i', 'esp_d', 'del_d'): R.mete(G.p[n])
    R.pon()
    for s in 'id': G.cose(f'del_{s}.costado', f'esp_{s}.costado'); G.cose(f'del_{s}.hombro', f'esp_{s}.hombro')
    if not abierto: G.cose('del_i.centro', 'del_d.centro')
    G.cose('esp_i.centro', 'esp_d.centro'); G.med = dict(M=M, ys=ys, yf=yf, yb=yb, xn=xn, xs=xs, ef=ef, eb=eb, hoyo=hoyo, nuca=nuca, top=top, bajo=bajo); return G


def manga(G, C, tela, ancho, boca, largo_, puno=None, alto=.05, facil=1.05, sube=.07, codo=.95, tela_puno=None, r=None, frunce=None):
    """set-in sleeve. ancho: girth at the top; boca: girth below; largo_: from the point of the shoulder to its end (cuff included). puno: girth of the cuff the sleeve is gathered to"""
    sd, st = largo(G.p['del_i'].borde('sisa')), largo(G.p['esp_i'].borde('sisa')); H, cd, ct = copa(sd, st, ancho, facil=facil); L = largo_ - (alto if puno else 0); W = ancho; y1 = -(L - H); ym = y1 * .45
    for s, m in LADOS:
        S = 'L' if m > 0 else 'R'; J = C.J; h, c, u = J[S + '_UpperArm'], J[S + '_Forearm'], J[S + '_Hand']; eje = [h, c, u + (u - c) * .4]; a_ = W * codo * .5 + (boca * .5 + W * .5) * .5 * 0; wm = W / 2 * codo * .5 + (W / 2 + (boca / 2 - W / 2) * .45) * .5
        b = [('copa_d', cd), ('copa_t', ct), ('dentro_t', [(W / 2, 0), (wm, ym), (boca / 2, y1)]), ('boca', [(boca / 2, y1), (0, y1 - .006), (-boca / 2, y1)]), ('dentro_d', [(-boca / 2, y1), (-wm, ym), (-W / 2, 0)])]; b = [(k, [tuple(q) for q in p]) for k, p in b]
        anc = lambda y: np.interp(y, [y1, ym, 0, H], [boca, wm * 2, W, W]); G.pieza(f'manga_{s}', b if m > 0 else espejo(b), tubo(eje, lambda t: np.full(len(t), .06), (m * .86, .5, 0), largo0=sube, ancho=anc), tela)
        G.cose(f'manga_{s}.copa_d', f'del_{s}.sisa'); G.cose(f'manga_{s}.copa_t', f'esp_{s}.sisa'); G.cose(f'manga_{s}.dentro_t', f'manga_{s}.dentro_d')
        if puno:
            p = puno / 2; b = [('alto', [(-p, 0), (p, 0)]), ('ct', [(p, 0), (p, -alto)]), ('boca', [(p, -alto), (-p, -alto)]), ('cd', [(-p, -alto), (-p, 0)])]; G.pieza(f'puno_{s}', b if m > 0 else espejo(b), tubo(eje, lambda t: np.full(len(t), .03), (m * .86, .5, 0), largo0=sube - y1 + .004, ancho=lambda y: np.full(len(y), puno)), tela_puno or 'cuello')
            G.cose(f'puno_{s}.ct', f'puno_{s}.cd'); G.cose(f'puno_{s}.alto', f'manga_{s}.boca')
    G.med.update(H=H, L=L); return G


def media(C, G, y):
    """middle of the neck, for collars"""
    q = C.J['Neck']; return np.array([0, y, q[2] + (.018 if G.med['M'].mujer else .010)])


def cuello_bebe(G, C, tela='cuello', ancho=.055, vuelo=.80, punta=.012, alza=.012, abre=0.):
    """flat turned-down collar cut as part of a ring: the nearer vuelo is to 1 the flatter it lies; less makes it stand at the back. One piece, open in front"""
    n1, n2 = [largo(G.p[k].borde('cuello')) for k in ('del_i', 'esp_i')]; N = 2 * (n1 + n2); tot = 2 * np.pi * vuelo; r0 = N / tot; q = lambda t, r: (r * np.sin(t), -r * np.cos(t)); T = tot / 2; tb = n2 / r0; k = np.linspace
    arc = lambda a, b, r: [q(t, r) for t in k(a, b, 7)]; r1 = r0 + ancho; e = punta / r1
    b = [('d1', arc(-T, -tb, r0)), ('d2', arc(-tb, 0, r0)), ('i2', arc(0, tb, r0)), ('i1', arc(tb, T, r0)), ('pi', [q(T, r0), q(T - e * .1, r0 + ancho * .5), q(T - e, r1 - .010), q(T - e * 2.6, r1)]), ('canto', arc(T - e * 2.6, -T + e * 2.6, r1)), ('pd', [q(-T + e * 2.6, r1), q(-T + e, r1 - .010), q(-T + e * .1, r0 + ancho * .5), q(-T, r0)])]
    y = G.med['top'] + alza; G.pieza('cuello', b, cono(C, media(C, G, y), r0, tot, pend=.86, cae=.42), tela)
    for s in 'id': G.cose(f'cuello.{s}1', f'del_{s}.cuello'); G.cose(f'cuello.{s}2', f'esp_{s}.cuello')
    return G


def pretina(G, C, tela, y, alto, largo_, arriba, abajo, n='pretina', d=.012, frente=True):
    """band round the waist in two halves (front and back), sewn above to `arriba` and below to `abajo`: lists of edges from the front centre to the left, back and right to the front again"""
    k = len(arriba) or len(abajo); t = [G.p[e.split('.')[0]].borde(e.split('.')[1]) for e in (arriba or abajo)]; w = np.array([largo(q) for q in t]); w = w / w.sum() * largo_; x = np.r_[0, np.cumsum(w)]
    for i in range(k):
        b = [('alto', [(x[i], y + alto / 2), (x[i + 1], y + alto / 2)]), ('fin', [(x[i + 1], y + alto / 2), (x[i + 1], y - alto / 2)]), ('bajo', [(x[i + 1], y - alto / 2), (x[i], y - alto / 2)]), ('ini', [(x[i], y - alto / 2), (x[i], y + alto / 2)])]
        def pon(P): q, L, g = C.anillo(y, False, d); s = (P[:, 0] / largo_ * L[-1]) % L[-1]; return np.c_[np.interp(s, L, q[:, 0]), P[:, 1], np.interp(s, L, q[:, 1])]
        G.pieza(f'{n}{i}', b, pon, tela)
        if arriba: G.cose(f'{n}{i}.alto', arriba[i])
        if abajo: G.cose(f'{n}{i}.bajo', abajo[i])
    for i in range(k if frente else k - 1): G.cose(f'{n}{i}.fin', f'{n}{(i + 1) % k}.ini')
    return G


def falda(G, C, tela, y1, y0, cintura, vuelo, paneles=4, d=.03, baja=.0, techo=1.2, delante=.0):
    """skirt of equal gores, first seam at the front centre... gores named f0 f1 ... from the front centre to the left. cintura: how much cloth at the top; vuelo: at the hem"""
    a, b = cintura / paneles / 2, vuelo / paneles / 2; R = Ronda(C, y1, d=d, techo=techo, suelo=.72)
    for i in range(paneles): R.mete(G.pieza(f'f{i}', [('alto', [(-a, y1), (a, y1)]), ('fin', [(a, y1), (a + (b - a) * .42, y1 - (y1 - y0) * .33), (b, y0)]), ('bajo', [(b, y0), (b * .5, y0 - baja), (0, y0 - baja * 1.3), (-b * .5, y0 - baja), (-b, y0)]), ('ini', [(-b, y0), (-a - (b - a) * .42, y1 - (y1 - y0) * .33), (-a, y1)])], None, tela))
    R.pon()
    for i in range(paneles): G.cose(f'f{i}.fin', f'f{(i + 1) % paneles}.ini', True)
    return G
