"""Purificación (ch08b), about eighty, who left the house in what she had on: her winter nightdress. Cream flannel with sprigs of violets, washed for years; a yoke, and from it the cloth falls in gathers to a flounce at the ankles; small round collar and cuffs with a white frill, long sleeves gathered at the wrist, a placket with five small buttons.
canesu() cuts the yoke out of any body block: good for smocks, blouses and children's dresses too."""
import numpy as np, adornos as ad; from patron import *; from bloques import *; from hace import pesos_falda, solapa, suave
from abuela import C_nuca
from encarna import FRANELA, NIVELES, ORDEN, Cerco, fila_densa, redondea, pon_en
from calle import asienta; from tinte import nubes, rgb
from scipy.spatial import cKDTree

CREMA, LILA, MORADO, HOJA, BLANCO = rgb('dccca8'), rgb('9c70ac'), rgb('6b3f84'), rgb('6f8a5e'), rgb('e6e0d2')
YD, YE = 1.312, 1.338                   # the yoke seam in front and behind
CUELLO, PUNO, VOLANTE = .054, .038, .150
LISO, LAZO = (.47, .068), (.12, .05)    # samples in the picture: the collar, the frills
u_ = lambda q: q / np.maximum(np.linalg.norm(q, axis=-1, keepdims=True), 1e-9)
pas = lambda q, a=.0007: 1 / (1 + np.exp(np.clip(q / a, -50, 50)))      # 1 where q < 0
raya = lambda d, a=.0010: np.exp(-(d / a) ** 2)


def fino(L, n=9): return [tuple(p) for p in (L if len(L) < 3 else reparte(np.asarray(L, float), n))]


def corta(L, y):
    """a line cut where it crosses the height y: its part above and its part below, both in the order of the line"""
    L = np.asarray(L, float); a = L[:, 1] - y; i = int(np.flatnonzero(a[:-1] * a[1:] <= 0)[0]); t = a[i] / (a[i] - a[i + 1]); q = L[i] + t * (L[i + 1] - L[i]); A, B = np.vstack([L[:i + 1], q]), np.vstack([q, L[i + 1:]]); return (A, B) if L[0, 1] > L[-1, 1] else (B, A)


def canesu(G, T, yk, da, tela, ondas=.036, honda=.007):
    """the pieces of the block T, put into G with a yoke: what is above the height yk[piece] stays as it is, what is below is made da[piece] wider and gathered on to it. The sleeves come over too, their crowns cut where the armhole is. The foot of the lower pieces is the edge 'pie': a flounce is sewn to it, or put it in G.meta['dobladillo']. ondas, honda: how far apart and how deep the gathers wait"""
    part = {}
    for k in ('del_i', 'esp_i', 'esp_d', 'del_d'):
        p = T.p[k]; m = 1 if p.poly[:, 0].mean() > 0 else -1; b = {n: np.asarray(q) * [m, 1] for n, q in p.b}; y, d = yk[k[:3]], da[k[:3]]; ca, cb = corta(b['centro'], y); sa, sb = corta(b['sisa'], y); x0 = sa[-1, 0]; f = p.pone; part[k] = largo(sa) / largo(b['sisa'])
        abre = lambda P, x0=x0, d=d: np.c_[P[:, 0] + d * np.clip(P[:, 0] / x0, 0, 1), P[:, 1]]
        alto = [('centro', ca), ('cuello', b['cuello']), ('hombro', b['hombro']), ('sisa_a', sa), ('union', np.array([sa[-1], ca[0]]))]
        bajo = [('centro', cb), ('union', np.array([cb[-1], [x0 + d, y]])), ('sisa_b', abre(sb)), ('costado', abre(b['costado'])), ('pie', abre(b['bajo']))]
        def pone(P, f=f, m=m, x0=x0, d=d, y=y):
            x = P[:, 0] * m; o = np.where(x < x0 + d, x * x0 / (x0 + d), x - d); X = f(np.c_[o * m, P[:, 1]]); r = u_(np.c_[X[:, 0], 0 * x, X[:, 2] + .03]); z = np.clip((y - P[:, 1]) / .5, 0, 1); return X + r * ((.004 + honda * (1 - .5 * z) * np.sin(2 * np.pi * x / ondas)) * np.clip((y - P[:, 1]) / .02, 0, 1) * suave(x0 + d + .03, x0 + d - .02, x))[:, None]
        tr = (lambda L: L) if m > 0 else espejo
        G.pieza(k, tr([(n, fino(q)) for n, q in alto]), f, tela); G.pieza('b' + k, tr([(n, fino(q)) for n, q in bajo]), pone, tela); G.cose(f'{k}.union', f'b{k}.union', True)
    for s in 'id':
        p = T.p[f'manga_{s}']; b = []
        for n, q in p.b:
            q = np.asarray(q)
            if n[:4] != 'copa': b.append((n, fino(q))); continue
            c = part[('del_' if n == 'copa_d' else 'esp_') + s]; arriba = q[0, 1] > q[-1, 1]; l = np.r_[0, np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))]; g = l[-1] * (c if arriba else 1 - c); Q = np.array([np.interp(g, l, q[:, j]) for j in (0, 1)]); A, B = np.vstack([q[l < g - 1e-6], Q]), np.vstack([Q, q[l > g + 1e-6]]); b += [(n + ('_a' if arriba else '_b'), fino(A)), (n + ('_b' if arriba else '_a'), fino(B))]
        G.pieza(f'manga_{s}', b, p.pone, p.tela); G.p[f'manga_puno_{s}'] = T.p[f'manga_puno_{s}']
        for z, k in (('d', 'del'), ('t', 'esp')): G.cose(f'manga_{s}.copa_{z}_a', f'{k}_{s}.sisa_a'); G.cose(f'manga_{s}.copa_{z}_b', f'b{k}_{s}.sisa_b')
        G.cose(f'manga_{s}.dentro_t', f'manga_{s}.dentro_d'); G.cose(f'manga_puno_{s}.ct', f'manga_puno_{s}.cd'); G.cose(f'manga_puno_{s}.alto', f'manga_{s}.boca'); G.cose(f'del_{s}.hombro', f'esp_{s}.hombro'); G.cose(f'bdel_{s}.costado', f'besp_{s}.costado')
    for k in ('del', 'esp', 'bdel', 'besp'): G.cose(f'{k}_i.centro', f'{k}_d.centro')
    G.med = {**T.med, 'yk': yk, 'da': da}; return G


def volante(G, alto, veces, tela, abre=.35, ondas=.075, honda=.012):
    """a flounce gathered on to the hem of the lower pieces of a yoke"""
    for k in ('del_i', 'esp_i', 'esp_d', 'del_d'):
        p = G.p['b' + k]; m = 1 if p.poly[:, 0].mean() > 0 else -1; q = np.asarray(p.borde('pie')); q = q if abs(q[0, 0]) < abs(q[-1, 0]) else q[::-1]; w = largo(q) * veces; l = np.r_[0, np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))]
        b = [('alto', [(0, 0), (w, 0)]), ('fuera', [(w, 0), (w, -alto)]), ('bajo', [(w, -alto), (0, -alto)]), ('centro', [(0, -alto), (0, 0)])]
        def pone(P, f=p.pone, q=q, l=l, m=m, w=w):
            t = P[:, 0] * m / w * l[-1]; X = f(np.c_[np.interp(t, l, q[:, 0]), np.interp(t, l, q[:, 1])]); r = u_(np.c_[X[:, 0], 0 * t, X[:, 2] + .01]); h = -P[:, 1]; return X + r * (h * abre + honda * np.sin(2 * np.pi * P[:, 0] * m / ondas) * np.clip(h / .03, 0, 1))[:, None] - np.array([0, 1., 0]) * (h * .93)[:, None]
        G.pieza('v' + k, b if m > 0 else espejo(b), pone, tela); G.cose(f'v{k}.alto', f'b{k}.pie')
    for k in ('del', 'esp'): G.cose(f'v{k}_i.centro', f'v{k}_d.centro', False)
    for s in 'id': G.cose(f'vdel_{s}.fuera', f'vesp_{s}.fuera', False)


def violetas(P, paso=.050):
    """sprigs of violets strewn on the cloth: how much of the colour, and the colour"""
    a, b = P[:, 0] / paso, P[:, 1] / (paso * .8); j = np.floor(b); i = np.floor(a - .5 * (j % 2)); n = (i * 7919 + j * 104729).astype(int); az = lambda k: ((np.sin(n * 12.9898 + k * 78.233) * 43758.5453) % 1); q = np.c_[(a - .5 * (j % 2) - i - .5) * paso + (az(1) - .5) * .012, (b - j - .5) * paso * .8 + (az(2) - .5) * .009]; g = (az(3) - .5) * 1.5; x, y = q[:, 0] * np.cos(g) - q[:, 1] * np.sin(g), q[:, 0] * np.sin(g) + q[:, 1] * np.cos(g); m, c = np.zeros(len(P)), np.tile(LILA, (len(P), 1))
    def pon(v, col): nonlocal m, c; c = np.where((v > .02)[:, None], c * (1 - v)[:, None] + col * v[:, None], c); m = np.maximum(m, v)
    pon(suave(.0009, .0004, np.abs(x + .0012 * np.sin(y * 300))) * (y < .001) * (y > -.0110), HOJA)
    for s in (-1, 1): d = np.hypot((x - s * .0036) * .85 + (y + .0062) * .5 * s, ((y + .0062) * .9 - (x - s * .0036) * .5 * s) * 2.1); pon(suave(.0040, .0033, d), HOJA)
    for cx, cy, r in ((0, .0030, 1.), (-.0052, -.0006, .72), (.0050, .0002, .72)):
        X, Y = (x - cx) / r, (y - cy) / r; t = np.arctan2(X, Y); h = np.hypot(X, Y); pon(suave(1.06, .90, h / (.0035 * (1 + .22 * np.cos(5 * t)))), LILA); pon(.8 * suave(.0019, .0009, h), MORADO); pon(suave(.0008, .0004, h), rgb('d8b64a'))
    return m, c


def onda_borde(ny, nx):
    x, y = np.meshgrid((np.arange(nx) + .5) / nx * LISO[0], (np.arange(ny) + .5) / ny * LISO[1]); y = y * CUELLO / LISO[1]; e = np.minimum(x, LISO[0] - x); R = .030; a, b = R - e, y - (CUELLO - R); return np.where((a > 0) & (b > 0), R - np.hypot(a, b), np.minimum(e, CUELLO - y)), x, y
def cuello_alto(ny, nx): d, x, y = onda_borde(ny, nx); z = .0006 * suave(.0100, .0092, d) - .0005 * raya(d - .0104, .0009) + .00012 * np.sin(x * 900) * suave(.0095, .0085, d) - .0006 * suave(.0016, .0009, np.hypot((x % .0066) - .0033, d - .0052)); return z * nx / LISO[0], 1 - .3 * raya(d - .0108, .0016)
def cuello_color(ny, nx):
    d, x, y = onda_borde(ny, nx); P = np.c_[x.ravel(), y.ravel()]; v, col = violetas(P + [.3, .7], .040); f = v.reshape(ny, nx) * suave(.012, .016, d); m = suave(.0098, .0090, d)[..., None]; c = np.zeros((ny, nx, 4)); c[..., :3] = CREMA * (1 - f)[..., None] + col.reshape(ny, nx, 3) * f[..., None]; c[..., :3] = c[..., :3] * (1 - m) + BLANCO * m; c[..., :3] *= 1 - .45 * suave(.0016, .0009, np.hypot((x % .0066) - .0033, d - .0052))[..., None]; c[..., 3] = .05; return c
def tira_color(ny, nx): c = np.zeros((ny, nx, 4)); c[..., :3] = BLANCO; c[..., 3] = .06; return c
def tira_alto(ny, nx): x, y = np.meshgrid(np.linspace(0, 1, nx), np.linspace(0, 1, ny)); return .25 * np.sin(x * 300) * np.sin(y * 130), np.ones((ny, nx))


def camison(C):
    T, G = Prenda('_'), Prenda('camison'); t = C.talle; y0 = .235; yc_ = 1.08
    tronco(T, C, FRANELA, bajo=y0, pecho=t(1.21) + .100, cintura=t(yc_) + .200, y_cintura=yc_, cadera=t(.92) + .200, hombro=.112, caida=.040, cuello=.061, hoyo=1.420, nuca=C_nuca(C) - .016, holgura=.010, sisa=1.262, arco=.6, y_ref=.95, atras=-.006, pinza=0.)
    manga(T, C, FRANELA, ancho=.370, boca=.350, facil=1.01, largo_=.600, puno=.196, alto=PUNO, tela_puno=FRANELA)
    canesu(G, T, {'del': YD, 'esp': YE}, {'del': .100, 'esp': .095}, FRANELA); volante(G, VOLANTE, 1.42, FRANELA, ondas=.062); print('   hem', round(2 * sum(largo(G.p[f'v{k}_i'].borde('bajo')) for k in ('del', 'esp')), 2), 'm')
    yc = G.med['yc']; esc = {k: cKDTree(reparte(G.p[k].borde('cuello'), 300)) for k in ('del_i', 'del_d', 'esp_i', 'esp_d')}; yt = 1.115; bo = np.linspace(yc - .022, yt + .030, 5); LT = .0125
    un = {k: G.med['yk'][k[-5:-2]] for k in G.p if k[:5] != 'manga'}; dl = lambda k: k.lstrip('bv')[:3] == 'del'
    def pliega(k, P): return np.sin(2 * np.pi * np.abs(P[:, 0]) / .0125 + 1.6 * np.sin(P[:, 0] * 95)) * (.6 + .4 * np.sin(P[:, 0] * 260 + 1))      # small gathers, finer than the mesh
    def relieve(G, k, P):
        x, y = P[:, 0], P[:, 1]
        if k[:9] == 'manga_pun': return .0005 * (raya(y + .004, .0020) + raya(y + PUNO - .005, .0022))
        if k[:5] == 'manga': b = np.asarray(G.p[k].borde('boca'))[:, 1].mean(); return .0011 * pliega(k, P) * suave(.055, .003, y - b)
        if k[0] == 'v': return .0011 * pliega(k, P) * suave(.040, .002, -y) + .0006 * pas(-y - VOLANTE + .016, -.0008) - .0004 * raya(y + VOLANTE - .0165)
        h = plancha(x)
        if k[0] == 'b':
            h += .0013 * pliega(k, P) * suave(.075, .004, un[k] - y) * suave(.012, .030, np.abs(x)) - .0005 * raya(y - y0 - .003, .0016)
        else: h += .0009 * pas(un[k] + .0045 - y, -.0008) * 1 - .0005 * raya(y - un[k] - .0065, .0009)
        if dl(k): h += .0012 * pas(np.abs(x) - LT) * pas(yt - y) - .0005 * raya(np.abs(x) - LT + .0025, .0008) * pas(yt - y) - .0006 * raya(np.abs(x) - LT - .0012, .0010) * pas(yt - y) + .0005 * raya(y - yt - .006, .0012) * pas(np.abs(x) - LT)
        return h
    def gasto(k, P):
        o = np.ones(len(P))
        if k in esc: d = esc[k].query(P)[0]; o *= 1 - .42 * np.exp(-np.maximum(d - CUELLO + .004, 0) / .008) * (d >= CUELLO - .004)
        if k[0] == 'b': o *= 1 - .30 * np.exp(-np.maximum(un[k] - P[:, 1] - .016, 0) / .012) * suave(.012, .03, np.abs(P[:, 0]))
        if k[0] == 'v': o *= 1 - .22 * np.exp(P[:, 1] / .012)
        return o
    def tinta(k, P, X, N):
        b, f = nubes(P, (.12, .16), 5), nubes(P, (.004, .010), 8); c = CREMA * (1 + .035 * b + .030 * f)[:, None] * np.array([1., .985, .955]) ** (1.2 * suave(.1, .9, b))[:, None]; des = sum(map(ord, k[:-2])) % 17 * .013; v, col = violetas(P + [des, des * 1.7]); v = v * (.80 + .16 * f)
        if dl(k) and k[0] != 'v': v = v * (1 - pas(np.abs(P[:, 0]) - LT - .002) * pas(yt - P[:, 1]))
        c = c * (1 - v)[:, None] + col * v[:, None]; z = np.zeros(len(P))
        if k[0] == 'v': z = .30 * suave(.045, 0, P[:, 1] + VOLANTE) * (.55 + .45 * b)      # what the street has left on the hem
        if k[:9] == 'manga_pun': z = .12 * suave(-PUNO + .012, -PUNO, P[:, 1])
        return np.clip(c * (1 - z)[:, None] + rgb('8a7a66') * z[:, None], 0, 1), np.full(len(P), .03)
    arriba = lambda X, N, t_: u_(np.array([0, 1., 0]) - N * N[:, 1:2] + .16 * N)      # the frill stands up on the yoke, where the cloth is flat
    def cosas(G, F, i):
        o = pon_en([q for b in bo for q in ad.boton(F, i, 'del_i', (.0004, b), r=.0062, alto=.0026, zona=1, lados=(12, 6, 4), d=.0016 + .004 * i, plano=True)] if i < 2 else [], 'tira_', LAZO); orden = lambda L: [(k, 'union', (lambda q: q[np.abs(q[:, 0]) < np.abs(q[:, 0]).max() - .013])(reparte(np.asarray(G.p[k].borde('union')), 80))[::1 if k[-1] == 'i' else -1]) for k in L]
        r = ad.rizo(F, i, orden(['del_i', 'esp_i', 'esp_d', 'del_d']), ancho=.013, sube=0, onda=.0125, alto=.0030, dentro=-.0030, zona=1, eje=arriba)
        for s in 'id': r += ad.rizo(F, i, [(f'manga_puno_{s}', 'filo', np.asarray(G.p[f'manga_puno_{s}'].borde('filo')))], ancho=.018, sube=0, onda=.0140, alto=.0040, zona=1, eje=lambda X, N, t_, s=s: np.tile(u_(C.J[('L' if s == 'i' else 'R') + '_Hand'] - C.J[('L' if s == 'i' else 'R') + '_Forearm']), (len(X), 1)) + .25 * N)
        return o + pon_en(r, 'tira_', LAZO)
    def cuello(G, F, i, M, X): e = redondea(solapa(F, G, fila_densa(G, F, ORDEN, (.0085, .017, .034)[i]), ORDEN, CUELLO, (.0052, .0072, .0120)[i], .0, niv=i), i, CUELLO=CUELLO, LISO=LISO); return [asienta(e, F, (7, 4)[i], (.0040, .0065)[i]) if i < 2 else e]
    def oculta(k, P): return np.minimum(CUELLO - .017 - esc[k].query(P)[0], np.abs(P[:, 0]) - (.040 if k[:3] == 'del' else -1)) if k in esc else np.full(len(P), -1.)      # no cloth under the collar, or it comes up through it
    cerco = Cerco(C, G, 1.456, 1.488, 1.426, aire=.004)
    def goma(G, M):
        U = M['U'].mean(1); n = np.array(list(G.p))[M['pz']]; o = np.ones(len(U))
        for k, q in esc.items(): m = n == k; o[m] = np.interp(q.query(U[m])[0], [.004, .030], [np.clip(cerco.r[k[:3]], .84, 1.02) if k[:3] == 'esp' else .97, 1.])
        return np.c_[o, np.ones(len(o))]
    G.meta = dict(capas=[], alza=(.0010, .003, .008), sujeto=[cerco(.6)], color=(.62, .58, .50), relieve=relieve, gasto=gasto, tinta=tinta, adornos=cosas, extras=cuello, oculta=oculta, cortada=True,
        muestras={'cuello_': (*LISO, cuello_alto), 'tira_': (*LAZO, tira_alto)}, tintas={'cuello_': cuello_color, 'tira_': tira_color}, piel=.006, dobladillo=['bajo'], sin_costura=[f'{k}.centro' for k in ('del_i', 'del_d', 'bdel_i', 'bdel_d', 'vdel_i', 'vdel_d', 'vesp_i', 'vesp_d', 'esp_i', 'esp_d', 'besp_i', 'besp_d')], propio0=True, tope0=.010, cae=260, goma=goma, etapas=[dict(h=.018), dict(h=.011), dict(h=.0078)], niveles=NIVELES,
        dens=lambda n: (lambda P: np.full(len(P), .75)) if n[:9] == 'manga_pun' else (lambda P: np.full(len(P), .85)) if n[:5] == 'manga' or n[0] == 'v' else (lambda P: np.interp(P[:, 1], [.9, 1.2, 1.36, 1.42], [1., .72, .72, .52])),
        clase='falda', orden=1, pesos=pesos_falda(1.02, .86), suelto=lambda B, C: .42 * suave(.84, .40, B['X'][:, 1]) * np.array([k[:5] != 'manga' for k in B['p']]), telas=[dict(tela='lana', color='dccca8', relieve=.25, arruga=.25), dict(tela='lino', color='e6e0d2', relieve=.2, arruga=.1)], zona=lambda B: np.zeros(len(B['p'])), tapa=['Forearm', 'UpperArm', 'Clavicle', 'Spine', 'Neck', 'Pelvis', 'Thigh', 'Calf']); return G
