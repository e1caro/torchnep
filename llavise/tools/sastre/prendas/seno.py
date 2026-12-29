"""La Seño, village schoolmistress of 1933: cream blouse with a round collar and a black ribbon; a skirt of knife pleats to the calf; over them the cardigan she knitted herself, with cables, ribbed edges and two pockets for the red and blue pencil and the chalk.
Order of the drape: blusa, falda, rebeca, cuello (the collar lies over the wool, so it is draped last, held where the band of the blouse ends)."""
import numpy as np; from patron import *; from bloques import *; import adornos as ad; from hace import pesos_falda, suave
from remedios import elastico
from scipy.spatial import cKDTree

NIVELES = [(.0145, .034), (.036, .08), (.07, .16)]
POPELIN = dict(peso=.16, ku=1500, kv=1500, ks=160, b=(1.6e-5, 1.8e-5), mu=.12, g=.0012)
DOBLE = dict(peso=.30, ku=1700, kv=1700, ks=300, b=(6e-5, 6e-5), mu=.4, g=.0018)      # collar and band: cloth, canvas, cloth
PANO = dict(peso=.40, ku=1700, kv=1900, ks=240, b=(4.5e-5, 6e-5), mu=.35, g=.0016)     # wool twill of the skirt
PUNTO = dict(peso=.42, ku=700, kv=800, ks=90, b=(3.2e-5, 3.2e-5), mu=.22, g=.0030)     # thick wool knitted by hand
CREMA, NP = 'd9cfb4', 20


def blusa(C):
    """only what the cardigan lets see is kept: the breast, the band of the neck and the cuffs"""
    G = Prenda('seno_blusa'); t = C.talle
    tronco(G, C, POPELIN, bajo=1.03, pecho=t(1.21) + .09, cadera=t(1.03) + .03, cintura=t(1.09) + .07, y_cintura=1.09, hombro=.108, caida=.052, holgura=-.006, cuello=.064, arco=.3, atras=-.014)
    manga(G, C, POPELIN, ancho=.325, boca=.206, facil=1.04, largo_=.547, puno=.172, alto=.050, tela_puno=DOBLE); tirilla(G, C, DOBLE, alto=.026, cierra=.95); ym = G.p['manga_i'].borde('boca')[:, 1].max(); yc = G.med['yc']
    def oculta(k, P): return np.maximum(np.abs(P[:, 0]) - .135, 1.10 - P[:, 1]) if k[:3] == 'del' else G.med['yb'] - .05 - P[:, 1] if k[:3] == 'esp' else P[:, 1] - ym - .045 if k in ('manga_i', 'manga_d') else np.full(len(P), -1.)
    def relieve(G, k, P):
        if k[:9] == 'manga_pun': return -.0004 * np.exp(-((P[:, 1] + .044) / .0010) ** 2)
        h = tapeta(G, k, P, 1.12, yc - .050, 4, r=.0052, alto=.0009)
        if k[:3] == 'del': u = np.abs(P[:, 0]); h += sum(.0010 * np.clip(1 - (np.abs(u - q) / .0032) ** 2, 0, 1) - .0004 * np.exp(-((u - q - .0036) / .0009) ** 2) for q in (.034, .043, .052, .061))   # four tucks to each side of the buttons
        return h
    G.meta = dict(oculta=oculta, cortada=True, capas=[], color=(.68, .62, .48), dobladillo=['filo'], sin_costura=['del_i.centro', 'del_d.centro', 'cuello.fin', 'cuello.ini'], relieve=relieve, sujeto=[al_talle(C, 1.03)], piel=.004, niveles=NIVELES, dens=lambda n: lambda P: np.full(len(P), .8), etapas=[dict(h=.018), dict(h=.011), dict(h=.0075)], clase='', orden=0,
        adornos=lambda G, F, i: ad.lazo(F, i, 'del_i', (.0006, yc - .004), [(.0006, y) for y in np.linspace(yc - .006, 1.24, 8)], ala=.050, ancho=.030, cola=(.105, .125), cae=.55, zona=1), telas=[dict(tela='lino', color=CREMA, relieve=.6), dict(tela='saten', color='17141a')]); return G


def falda(C):
    """twenty knife pleats, each one a face and a fold under it: the seams of the pattern are the creases. The game gets the faces alone (each goes a finger's breadth under the next one): the folds between them would come through as she walks. It goes with the legs, without knots: pressed wool keeps its pleats. Stitched down over the hips, pressed from there to the hem"""
    B = vestida(C, 'seno_blusa'); G = Prenda('seno_falda'); y1, y0, yh, yc = .965, .345, .895, .905; Y = np.array([y0, .45, .55, .65, .80, yh, yc, .93, y1]); K = 720; f = np.linspace(0, 1, K + 1); R = []
    for y in Y: q, L, _ = C.anillo(max(y, yh), False, .011); R.append(np.c_[np.interp(f * L[-1], L, q[:, 0]), np.interp(f * L[-1], L, q[:, 1])])
    R = np.array(R); n = np.gradient(R[5], axis=0); n = np.c_[-n[:, 1], n[:, 0]]; n[0] = n[-1] = (n[0] + n[-1]) / 2
    for _ in range(40): n[1:-1] = (n[:-2] + 2 * n[1:-1] + n[2:]) / 4; n[0] = n[-1] = (n[1] + n[-2]) / 2
    n /= np.linalg.norm(n, axis=1, keepdims=True); n *= np.sign((n * (R[5] - R[5].mean(0))).sum()); ab = .055 * np.maximum(yh - Y, 0); R = R + n[None] * ab[:, None, None]; per = np.linalg.norm(np.diff(R, axis=1), axis=2).sum(1)
    pr, mo = np.interp(Y, [y0, .70, yc], [.0200, .0150, .0050]), np.interp(Y, [y0, .70, yc], [.0150, .0120, .0065])   # how far each crease stands off, and how far it laps over the pleat before it
    def sitio(g, o, y): # share of the round, distance off the ring, height
        i = np.clip(np.searchsorted(Y, y) - 1, 0, len(Y) - 2); t = np.clip((y - Y[i]) / (Y[i + 1] - Y[i]), 0, 1); u = (g % 1) * K; j = np.minimum(u.astype(int), K - 1); r = (u - j)[:, None]; at = lambda a: R[a, j] * (1 - r) + R[a, j + 1] * r; q = at(i) * (1 - t)[:, None] + at(i + 1) * t[:, None] + (n[j] * (1 - r) + n[j + 1] * r) * o[:, None]; return np.c_[q[:, 0], y, q[:, 1]]
    I = lambda v: (lambda y: np.interp(y, Y, v)); wa, wb = np.hypot(per / NP + mo, pr), np.hypot(mo, pr); P_, M_ = I(pr), I(mo / per)
    for i in range(NP):
        for k, w in (('t', wa), ('v', wb)):
            W = I(w)
            def pone(P, i=i, k=k, W=W):
                y = np.clip(P[:, 1], y0, y1); t = np.clip(P[:, 0] / W(y) + .5, 0, 1); a, b = i / NP - M_(y), (i + 1) / NP; g, o = (a + (b - a) * t, P_(y) * (1 - t)) if k == 't' else (b - M_(y) * t, P_(y) * t); X = sitio(g + .5 / NP, o, y); X[:, 1] = P[:, 1]; return X
            lado = [(float(v / 2), float(y)) for v, y in zip(w, Y)][::-1]; G.pieza(f'{k}{i}', [('alto', [(-w[-1] / 2, y1), (w[-1] / 2, y1)]), ('fin', lado), ('ruedo', [(w[0] / 2, y0), (-w[0] / 2, y0)]), ('ini', [(-x, y) for x, y in lado[::-1]])], pone, PANO)
    for i in range(NP): G.cose(f't{i}.fin', f'v{i}.ini', True); G.cose(f'v{i}.fin', f't{(i + 1) % NP}.ini', True)
    def cosida(G, M, X, C): i = np.flatnonzero(M['X'][:, 1] > yc); return i, M['X'][i], .5
    G.meta = dict(oculta=lambda k, P: P[:, 1] - .895 if k[0] == 't' else np.ones(len(P)), cortada=True, duro=True, capas=[], color=(.05, .035, .03), dobladillo=['ruedo'], sin_costura=[f'{k}.{e}' for k in G.p for e in ('ini', 'fin')], sujeto=[cosida], pliegue=quiebra(G), piel=.005, propio0=True, tope0=.006, cae=200, niveles=[{'*': (.018, .032)}, {'*': (.050, .070)}, {'*': (.10, .19)}], etapas=[dict(h=.014), dict(h=.0095), dict(h=.0072)], clase='', orden=1, telas=[dict(tela='sarga', color='6a4b39')], pesos=pesos_falda(.98, .80), suelto=lambda B, C: .36 * suave(.74, .40, B['X'][:, 1])); return G


def cable(x, y, a=.0068, r=.0070, p=.046):
    """two strands of knitting that cross over each other, with the channel they leave on both sides"""
    f = 2 * np.pi * y / p; s = a * np.sin(f); c = .22 * np.cos(f); q = lambda u, m: np.sqrt(np.clip(1 - (u / r) ** 2, 0, 1)) * (1 + m); return .0030 * np.maximum(q(x - s, c), q(x + s, -c)) - .0011 * np.exp(-((np.abs(x) - a - r - .0022) / .0024) ** 2)


BOL = (.108, .984, .054, .060)     # pocket: middle (across, up), half its width, half its height


def rebeca(C):
    G = Prenda('seno_rebeca'); V = vestida(C, 'seno_blusa', 'seno_falda'); t = V.talle; y0 = .866; al, ap = .058, .056; hoyo = 1.215
    tronco(G, V, PUNTO, bajo=y0, pecho=t(1.21) + .075, cintura=t(1.08) + .075, y_cintura=1.08, cadera=t(.90) + .040, hombro=.104, caida=.048, cuello=.078, sisa=1.284, hoyo=hoyo, holgura=-.004, pico=True, arco=.3, atras=-.018)
    manga(G, V, PUNTO, ancho=.385, boca=.255, facil=1.01, largo_=.494); ym = G.p['manga_i'].borde('boca')[:, 1].max(); yc = G.med['yc']; ye = G.med['yb']; bo = np.linspace(yc - .016, y0 + .030, 6)
    esc = cKDTree(np.vstack([reparte(G.p['del_i'].borde('cuello'), 200)])); esce = cKDTree(np.vstack([(lambda q: np.vstack([q, q * [-1, 1]]))(reparte(G.p['esp_d'].borde('cuello'), 120))]))
    onda = lambda s, p=.0086: np.cos(2 * np.pi * s / p) - .35 * np.cos(4 * np.pi * s / p); cx, cy, bw, bh = BOL
    pas = lambda q, a=.0009: 1 / (1 + np.exp(np.clip(q / a, -50, 50)))   # 1 where q < 0
    def relieve(G, k, P):
        x, y = np.abs(P[:, 0]), P[:, 1]; A = .0010
        if k[:5] == 'manga': e = pas(y - ym - ap, .0016); return e * A * onda(P[:, 0]) + (1 - e) * cable(P[:, 0], y) - .0006 * np.exp(-((y - ym - ap) / .0016) ** 2)
        e = pas(y - y0 - al, .0016); h = e * A * onda(P[:, 0]) - .0006 * np.exp(-((y - y0 - al) / .0016) ** 2)
        if k[:3] == 'esp': d = esce.query(np.c_[P[:, 0], y])[0]; z = pas(d - .026); return z * (.0009 + A * onda(d)) + (1 - z) * (h + (1 - e) * (cable(x - .085, y) + cable(x - .030, y))) - .0007 * np.exp(-((d - .0275) / .0014) ** 2)
        d = np.where(y > yc, esc.query(np.c_[x, y])[0], x); an = np.interp(y, [yc - .03, yc + .05], [.0155, .026]); z = pas(d - an); px, py = x - cx, y - cy; b = np.minimum(bw - np.abs(px), bh - np.abs(py)); q = pas(-b, .0007)
        h = (1 - q) * (h + (1 - e) * cable(x - .098, y)) + q * (.0016 + (py > bh - .026) * A * onda(P[:, 0]) + (py <= bh - .026) * cable(px, y) * .85 - .0005 * np.exp(-((py - bh + .026) / .0010) ** 2)) - .0008 * np.exp(-((b + .0014) / .0014) ** 2)
        h = z * (.0009 + A * onda(np.where(y > yc, d, x - .0043), .0086)) + (1 - z) * h - .0007 * np.exp(-((d - an - .0014) / .0014) ** 2)
        if k[:4] == 'del_': u = P[:, 0]; h += pas(y - yc + .004, .0015) * (plancha(u) * .8 + .0016 * pas(u - .0155, .0006) * pas(-.030 - u, .004))   # the right front laps over the left one
        return h
    def cosas(G, F, i):
        o = []
        if i < 2:
            for y in bo: o += ad.boton(F, i, 'del_i', (.0006, y), .0098, .0042, 1, (12, 7, 0), 1., .0022, True)
            for s, k in LADOS: o += [bolsillo(F, i, k and f'del_{s}', k)]
        k = 'del_i'; top = cy + bh
        for x, gi, l, r, zs in ((cx - .020, .10, .062, .0038, (2, 3)), (cx - .006, -.06, .046, .0038, (3, 2)), (cx + .024, .16, .024, .0052, (4, 4))):   # the pencil, red at one end and blue at the other; its sister; a stick of chalk
            o += palo(F, i, k, (x, top - .006), gi, l + .006, r, zs)
        return o
    G.meta = dict(relieve=relieve, adornos=cosas, sujeto=[al_talle(V, y0, .05)], encima=lambda k, P: .0030 * np.exp(-(np.where(P[:, 1] > yc, esc.query(np.c_[np.abs(P[:, 0]), P[:, 1]])[0], np.hypot(P[:, 0], P[:, 1] - yc)) / .020) ** 2) * suave(1.38, 1.33, P[:, 1]) if k[:3] == 'del' else np.zeros(len(P)), goma=elastico(y0, ym, .94, .77, al), capas=['seno_blusa', 'seno_falda'], alza=(.0018, .0030, .008), color=(.12, .15, .05), dobladillo=['bajo', 'boca', 'cuello'], sin_costura=['del_i.centro', 'del_d.centro', 'esp_i.centro', 'esp_d.centro'], sobre=.0035, propio0=True, tope0=.009, cae=170, niveles=NIVELES, dens=lambda n: (lambda P: np.full(len(P), .85)) if n[:5] == 'manga' else (lambda P: np.interp(P[:, 1], [.85, .91, 1.25, 1.44], [.75, 1., .9, .7])), etapas=[dict(h=.018), dict(h=.011), dict(h=.008)], clase='', orden=2, pesos=pesos_falda(.98, .80), suelto=lambda B, C: .30 * suave(.98, .85, B['X'][:, 1]) * np.array([not k.startswith('manga') for k in B['p']]),
        telas=[dict(tela='tricot', color='5c5f3c'), dict(tela='cuero', color='4a2f1c', relieve=.15, brillo=.34), dict(tela='cuero', color='a3241f', relieve=.05, brillo=.30), dict(tela='cuero', color='27407e', relieve=.05, brillo=.30), dict(tela='lino', color='e9e5da', relieve=.3), dict(tela='cuero', color='c9a26a', relieve=.1, brillo=.6)]); return G


def bolsillo(F, i, k, m):
    """the mouth of a pocket, that things in it hold open: the ribbed strip stands off the wool and turns inside"""
    cx, cy, bw, bh = BOL; nx = (9, 5)[i]; u = np.linspace(-1, 1, nx); filas = [(-.026, .0012), (-.012, .60), (0, 1.), (-.0015, .80), (-.013, .25)]; V, H = [], []
    for y, h in filas: V.append(np.c_[m * (cx + u * bw * .985), np.full(nx, cy + bh + y)]); H.append(h * .0135 * (1 - np.abs(u) ** 4) + .0022)
    V, H = np.vstack(V), np.concatenate(H); X, N, _, _ = ad.base(F, k, V); T = ad.malla_de(np.zeros((len(filas), nx, 3))); return ad.une(X + N * H[:, None], T, N, V, k, 0)


def palo(F, i, k, v, gira, largo_, r, zonas):
    """a pencil or a chalk that stands out of a pocket: v its foot, gira how far it leans; its point is cut"""
    n = (7, 4, 0)[i]
    if not n: return []
    X, N, u, w = [q[0] for q in ad.base(F, k, v)]; e = w * np.cos(gira) + u * np.sin(gira); e = e / np.linalg.norm(e); a1 = np.cross(e, N); a1 /= np.linalg.norm(a1); a2 = np.cross(a1, e); a = np.arange(n) / n * 2 * np.pi; R = np.cos(a)[:, None] * a1 + np.sin(a)[:, None] * a2; c0 = X + N * (.0040 + r * .5); o = []; j = np.arange(n); g = (j + 1) % n; tapa = zonas[0] == zonas[1]
    L = [(0, r, 0), (largo_, r, 0)] + ([(largo_ + .0008, r * .7, 0)] if tapa else [(largo_ + .012, r * .28, 1)])
    for (l0, r0, _), (l1, r1, zz) in zip(L[:-1], L[1:]): P = np.vstack([c0 + e * l0 + R * r0, c0 + e * l1 + R * r1]); o.append(ad.une(P, np.vstack([np.c_[j, g, g + n], np.c_[j, g + n, j + n]]), np.vstack([R, R]), np.repeat(np.atleast_2d(v), 2 * n, 0), k, 5 if zz else zonas[0]))
    P = np.vstack([c0 + e * L[-1][0] + R * L[-1][1], (c0 + e * (L[-1][0] + (.0 if tapa else .004)))[None]]); o.append(ad.une(P, np.c_[j, g, np.full(n, n)], np.repeat(e[None], n + 1, 0), np.repeat(np.atleast_2d(v), n + 1, 0), k, zonas[1])); return o


def cuello(C):
    """the round collar over the cardigan: the ring is held along the top of the band of the blouse"""
    G = Prenda('seno_cuello'); V = vestida(C, 'seno_blusa', 'seno_rebeca'); q = np.load(f'{C.sale}/seno_blusa.npz'); b = [str(x) for x in q['bordes']]; i = b.index('cuello.canto'); k0 = q['bn'][:i].sum(); E = q['X'][q['W'][q['bi'][k0:k0 + q['bn'][i]]]][::-1]   # from the front round by the person's left
    c = np.array([0, 0, (E[:, 2].min() + E[:, 2].max()) / 2]); u = (E - c) * [1, 0, 1]; u /= np.linalg.norm(u, axis=1, keepdims=True); E = E + u * .0025 + [0, .0010, 0]; s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(E, axis=0), axis=1))]; N = s[-1] * 1.01; ancho, vuelo, punta = .056, .55, .020
    tot = 2 * np.pi * vuelo; r0 = N / tot; T = tot / 2; p = lambda t, r: (r * np.sin(t), -r * np.cos(t)); arc = lambda a, b, r, n=9: [p(t, r) for t in np.linspace(a, b, n)]; r1 = r0 + ancho; e = punta / r1; fr = lambda P: ((np.arctan2(P[:, 0], -P[:, 1]) + T) / tot, np.hypot(P[:, 0], P[:, 1]) - r0)
    def pone(P):
        t, r = fr(P); t = np.clip(t, 0, 1); a = np.stack([np.interp(t, s / s[-1], E[:, j]) for j in range(3)], 1); w = np.stack([np.interp(t, s / s[-1], u[:, j]) for j in range(3)], 1); w /= np.linalg.norm(w, axis=1, keepdims=True); r = np.maximum(r, 0); X = a + w * (r * .80)[:, None] - np.array([0, 1., 0]) * (r * .60)[:, None]; m = r > .006; return aparta(V, X, m, .008)
    G.pieza('cuello', [('dentro', arc(-T, T, r0, 25)), ('pd', [p(T, r0), p(T + .02, r0 + ancho * .55), p(T - e * .6, r1 - .004), p(T - e * 2.4, r1)]), ('canto', arc(T - e * 2.4, -T + e * 2.4, r1, 25)), ('pi', [p(-T + e * 2.4, r1), p(-T + e * .6, r1 - .004), p(-T - .02, r0 + ancho * .55), p(-T, r0)])], pone, dict(peso=.34, ku=1700, kv=1700, ks=300, b=(2.2e-5, 2.2e-5), mu=.4, g=.0016))
    def banda_(G, M, X, C): i = np.unique(M['W'][M['I']['cuello', 'dentro']]); return i, M['X'][i], .8
    L = [reparte(G.p['cuello'].borde(k), 200) for k in ('pd', 'canto', 'pi')]; ori = cKDTree(np.vstack(L))
    G.meta = dict(capas=['seno_blusa', 'seno_rebeca'], sujeto=[banda_], color=(.68, .62, .48), dobladillo=['pd', 'canto', 'pi'], relieve=lambda G, k, P: -.0005 * np.exp(-((ori.query(P)[0] - .006) / .0011) ** 2), alza=(.0010, .0018, .005), sobre=.002, propio0=True, tope0=.006, cae=150, etapas=[dict(h=.012), dict(h=.008), dict(h=.006)], niveles=[(.012, .012), (.030, .028), (.055, .055)], clase='', orden=3, telas=[dict(tela='lino', color=CREMA, relieve=.6)]); return G
