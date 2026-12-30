"""El Niño de las Monedas, seventy: the sailor suit of his first communion of 1961, which he never took off and which grew too small on him, sewn with coins of every reign like the scales of a fish.
Long white trousers with the buttoned flap of the navy, short of the ankle; over them the blouse, short of the waist and of the wrists, with a striped front, navy cuffs and the wide collar that hangs square on the back, a navy scarf tied where it closes, and the white satin bow of the day on his left arm.
Order of the drape: pantalon, blusa."""
import os, numpy as np, siglo19, monedas as mo, adornos as ad; from patron import *; from bloques import *; from hace import suave
from chiflo import fijos, altura
from tinte import nubes, rgb, mascara
from scipy.spatial import cKDTree
from scipy.interpolate import PchipInterpolator

NIVELES = [(.0150, .034), (.036, .08), (.07, .16)]
PIQUE = dict(peso=.34, ku=1700, kv=1900, ks=260, b=(5.5e-5, 7.5e-5), mu=.4, g=.0016)      # heavy cotton
CARGADO = dict(peso=.85, ku=2400, kv=2400, ks=520, b=(2.6e-4, 2.6e-4), mu=.45, g=.0030)      # the same under its coins: heavy, and too stiff for small folds
CREMA, SUCIO, MARINO, BLANCO = rgb('d9d0ba'), rgb('8d8069'), rgb('1d2848'), rgb('ddd6c4')
TELA = [dict(tela='sarga', color='d9d0ba'), dict(tela='raso', color='1d2848'), dict(tela='cuero', color='b08a3e', relieve=.05, metal=.85, brillo=.45)]; ZM = len(TELA)
raya = lambda d, a, b, e=.0005: suave(a - e, a + e, d) * suave(b + e, b - e, d)
u_ = lambda q: q / np.maximum(np.linalg.norm(q, axis=-1, keepdims=True), 1e-9)


def linea(P, n=60):
    """a smooth line through these places, n of them at even steps"""
    P = np.asarray(P, float); l = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; t = np.linspace(0, l[-1], 400); q = np.stack([PchipInterpolator(l, P[:, i])(t) for i in (0, 1)], 1); return np.asarray(reparte(q, n))


def pantalon(C):
    G = Prenda('nino_pantalon'); y1, y0, yr = 1.052, .205, .752; an = lambda y: .006 + .013 * suave(1.0, .80, y) + .010 * suave(.60, .25, y)
    pz = siglo19.piernas(C, y1, y0, yr, an, nu=26, nv=60, recto=.50); siglo19.cose_piernas(G, pz, PIQUE); G.vista = pz
    q, L, _ = C.anillo(y1, False, .006); s = np.linspace(0, L[-1], 1200); R = np.c_[np.interp(s, L, q[:, 0]), np.interp(s, L, q[:, 1])]; rueda = cKDTree(R); mide = 2 * sum(largo(G.p[f'{n}_i'].borde('cintura')) for n in pz); print('   waist: body', round(L[-1], 3), 'cloth', round(mide, 3))
    def cintura(G, M, X, C): i = np.unique(np.concatenate([M['W'][M['I'][f'{n}_{s}', 'cintura']] for s in 'id' for n in pz])); j = rueda.query(M['X'][i][:, [0, 2]])[1]; return i, np.c_[R[j, 0], np.full(len(i), y1), R[j, 1]], .8
    def goma(G, M): y = M['U'].mean(1)[:, 1]; o = np.ones((len(y), 2)); o[:, 0] = np.interp(y, [y1 - y0 - .06, y1 - y0 - .03], [1, min(1, L[-1] / mide)]); return o
    tiro = {k: np.asarray(G.p[k].borde('tiro'), float) for k in G.p}; tiro = {k: v[np.argsort(v[:, 1])] for k, v in tiro.items()}; dentro_ = {k: np.sign(G.p[k].poly[:, 0].mean() - tiro[k][-1, 0]) for k in G.p}; cos = {k: [cKDTree(reparte(G.p[k].borde(e), 260)) for e in ('fuera', 'tiro')] for k in G.p}
    u = lambda k, P: (P[:, 0] - np.interp(P[:, 1], tiro[k][:, 1], tiro[k][:, 0])) * dentro_[k]      # how far from the middle
    en = lambda k, x, y: (float(np.interp(y, tiro[k][:, 1], tiro[k][:, 0]) + dentro_[k] * x), y); en_y = lambda y: tiro['del_i'][-1, 1] - (y1 - y); YT, XT, YB = en_y(.970), .122, en_y(.840); alto = altura(C, 'nino_pantalon')      # the flap: its top, half its width, how far down it opens
    def relieve(G, k, P):
        f, t = [q.query(P)[0] for q in cos[k]]; h = -.0006 * np.exp(-(f / .0016) ** 2) - .0006 * np.exp(-(t / .0016) ** 2) * suave(YT + .02, YT, P[:, 1]) ; y = P[:, 1]; b = np.asarray(G.p[k].borde('bajo'), float); yb = np.interp(P[:, 0], *b[np.argsort(b[:, 0])].T); h -= .0004 * np.exp(-((y - yb - .030) / .0011) ** 2)
        if k[:3] == 'del':
            x = u(k, P); m = suave(YB - .004, YB + .004, y); h += m * (.0016 * suave(.0010, -.0010, np.maximum(x - XT, y - YT)) * suave(YB, YB + .085, y) - .0012 * np.exp(-((np.maximum(x - XT, y - YT) - .0016) / .0016) ** 2) - .0004 * np.exp(-((np.maximum(x - XT, y - YT) + .007) / .0011) ** 2)); h += plancha(t) * suave(YB - .02, YB, y) * suave(YT + .002, YT - .002, y)
            h -= .0009 * np.exp(-(((x - XT + .007) / .012) ** 2 + ((y - YB) / .0022) ** 2))      # the bar that stops the opening
        return h
    def gasto(k, P): return 1 - .10 * suave(.25, 0, P[:, 1])
    def tinta(k, P, X, N):
        y = X[:, 1]; b = nubes(P, (.11, .16), 3); f = nubes(P, (.022, .03), 9); c = CREMA * (1 + .045 * b)[:, None] * np.array([1., .985, .95]) ** (1.2 * suave(.1, .8, b))[:, None]; bajo = suave(.30, .205, y) * (.55 + .45 * f)
        rod = np.exp(-((y - .50) / .055) ** 2) * suave(.1, .8, N[:, 2]) * (.55 + .5 * b); mano = np.exp(-((y - .90) / .06) ** 2) * suave(.55, .9, np.abs(N[:, 0])) * (.5 + .5 * f); m = np.clip(.50 * bajo + .38 * rod + .22 * mano, 0, .7); return np.clip(c * (1 - m)[:, None] + SUCIO * m[:, None], 0, 1), 0 * y
    def cosas(G, F, i): return [q for s in 'id' for x in (.032, .100) for q in ad.boton(F, i, f'del_{s}', en(f'del_{s}', x, YT - .014), r=.0095, alto=.0030, zona=2, lados=(14, 6, 0), d=.0020 + .002 * i)]
    G.meta = dict(capas=[], color=(.55, .52, .45), dobladillo=['bajo'], cae=200, sujeto=[cintura], relieve=relieve, gasto=gasto, tinta=tinta, piel=.004, propio0=True, tope0=.007, oculta=lambda k, P: alto(k, P) - 1.022, cortada=True, niveles=NIVELES, etapas=[dict(h=.017), dict(h=.012), dict(h=.008)], goma=goma, pesos=fijos(.930, .985), clase='', orden=1, adornos=cosas, telas=TELA, tapa=['Pelvis', 'Thigh', 'Calf', 'Foot']); return G


class Cuello:
    """the wide collar, drawn on the finished cloth of the blouse: on each front from the shoulder to the point where both meet, on the back a square. `d(k, P)`: how far inside its outer edge a place of the pattern lies (less than 0: outside); peto: whether it lies in the striped front that the collar leaves open"""
    def __init__(s, G):
        m = G.med; xn, xs, yf, yb, yc = m['xn'], m['xs'], m['yf'], m['yb'], m['yc']; f = .80; cd = yf - G.p['del_i'].borde('hombro')[-1][1] if G.p['del_i'].borde('hombro')[-1][0] > xn + .02 else yf - G.p['del_i'].borde('hombro')[0][1]; s.yV = yV = yc - .262; yq = yc + (yf - yc) * .35
        fi = linea([(0, yV), (xn * .46, yV + (yq - yV) * .48), (xn * .93, yq), (xn * 1.0, yc + (yf - yc) * .70), (xn, yf)]); sx = xn + (xs - xn) * f; fo = linea([(0, yV - .052), (.050, yV - .006), (xn + .030, yV + .088), (xs - .034, yV + .175), (sx - .003, yf - cd - .050), (sx, yf - cd * f)])
        ne = np.abs(np.asarray(G.p['esp_i'].borde('cuello'), float)) * [1, 1]; ne = ne[np.argsort(-ne[:, 0])]; bi = np.asarray(reparte(ne, 60)); s.yB = yB = ne[:, 1].min() - .205; bx = xn + (xs + .004 - xn) * f; l1 = np.linalg.norm([bx - .172, yb - cd * f - yB]); s.cor = l1 / (l1 + .172); bo = np.vstack([np.asarray(reparte(np.array([[bx, yb - cd * f], [.182, yB + .09], [.172, yB]]), 34)), np.asarray(reparte(np.array([[.172, yB], [0, yB]]), 27))[1:]])
        s.L = dict(del_=(fi, fo), esp_=(bi, bo)); nk = np.abs(np.asarray(G.p['del_i'].borde('cuello'), float)); nk = nk[np.argsort(nk[:, 0])]
        y_ = [0, .025]; s.z = {'del_': np.vstack([fo, fo[-1:] + y_, fi[-1:] + y_, fi[::-1]]), 'esp_': np.vstack([bo[:1] + y_, bo, bi[::-1], bi[:1] + y_]), 'peto': np.vstack([fi, nk[::-1]])}; s.a = {q: cKDTree(reparte(b, 500)) for q, b in (('del_', fo), ('esp_', bo))}; s.b = {q: cKDTree(reparte(b, 500)) for q, b in (('del_', fi), ('esp_', bi))}
    def d(s, k, P):
        q = np.c_[np.abs(P[:, 0]), P[:, 1]]; d = s.a[k[:4]].query(q)[0]; return np.where(dentro(q, s.z[k[:4]]) | (k[:3] == 'del' and dentro(q, s.z['peto'])), d, -d)
    def peto(s, k, P): return dentro(np.c_[np.abs(P[:, 0]), P[:, 1]], s.z['peto']) if k[:3] == 'del' else np.zeros(len(P), bool)
    def malla(s, F, i):
        """one sheet of cloth from the point in front round the neck to the point again, with the thickness of its edges"""
        nf, nb = [(20, 21), (9, 9), (5, 5)][i]; ES = [[(0, .0004), (0, .0052), (.035, .0066), (.11, .0062), (.24, .0052), (.40, .0052), (.55, .0056), (.70, .0062), (.84, .0068), (.94, .0071), (1, .0069), (1, .0010)], [(0, .0070), (.12, .0095), (.38, .0080), (.72, .0080), (1, .0076), (1, .0006)], [(0, .013), (.5, .014), (1, .013)]][i]; T = np.linspace(0, 1, 60); re = lambda L, t: np.stack([np.interp(t, np.linspace(0, 1, len(L)), L[:, j]) for j in (0, 1)], 1); fil = []
        tb = np.unique(np.r_[np.linspace(0, .557, (nb + 1) // 2 + 1), np.linspace(.557, 1, (nb + 1) // 2)]); iguala = lambda L: L if len(L) == 60 else re(L, T)
        for lado, m in (('i', 1), ('d', -1)):
            A = [(f'del_{lado}', m, iguala(s.L['del_'][0]), iguala(s.L['del_'][1]), np.linspace(0, 1, nf), 1.), (f'esp_{lado}', -m, iguala(s.L['esp_'][0]), iguala(s.L['esp_'][1]), tb, 0.)]; B = []
            for k, sg, a, b, t, fr in A:
                a, b = re(a, t), re(b, t); caida = 1 + (.75 if i == 0 else .3) * np.clip((t if fr else 1 - 0 * t), 0, 1) ** 3      # it stands a little higher round the nape
                for j, tt in enumerate(t): v = np.array([a[j] * (1 - w) + b[j] * w for w, _ in ES]) * [sg, 1]; X, N = F(k, v, F.X, F.N); h = np.array([h * (1 + (caida[j] - 1) * np.exp(-w / .16)) for w, h in ES]); wm = np.clip([w for w, _ in ES], .045, .965)[:, None]; B.append((k, v, X + u_(N) * h[:, None], u_(N), (a[j] * (1 - wm) + b[j] * wm) * [sg, 1] - [0, .0012 * (tt > .999 if fr else tt < .001)]))
            q = nf - 1; medio = (B[q][2] + B[q + 1][2]) / 2; n_ = u_(B[q][3] + B[q + 1][3]); B[q] = (*B[q][:2], medio, n_, B[q][4]); B[q + 1] = (*B[q + 1][:2], medio.copy(), n_, B[q + 1][4]); fil.append(B)
        I, D = fil; me = (I[-1][2] + D[-1][2]) / 2; I[-1] = (*I[-1][:2], me, *I[-1][3:]); D[-1] = (*D[-1][:2], me.copy(), *D[-1][3:]); FI = I + D[::-1]; r, n = len(FI), len(ES); X, N0, V = [np.vstack([f[j] for f in FI]) for j in (2, 3, 1)]; p = np.repeat(np.array([f[0] for f in FI], object), n); e = (np.arange(r - 1)[:, None] * n + np.arange(n - 1)); ju = {nf - 1, len(I) - 1, len(I) + len(D) - nf - 0}; ju = {j for j in range(r - 1) if np.abs(FI[j][2] - FI[j + 1][2]).max() < 1e-9}; e = np.vstack([e[j] for j in range(r - 1) if j not in ju]).ravel(); T = np.vstack([np.c_[e, e + n, e + n + 1], np.c_[e, e + n + 1, e + 1]]); g = np.cross(X[T[:, 1]] - X[T[:, 0]], X[T[:, 2]] - X[T[:, 0]])
        if (g * N0[T[:, 0]]).sum() < 0: T, g = T[:, ::-1], -g
        N = np.zeros_like(X); [np.add.at(N, T[:, j], g) for j in range(3)]
        for j in ju: q = N[j * n:(j + 1) * n] + N[(j + 1) * n:(j + 2) * n]; N[j * n:(j + 1) * n] = N[(j + 1) * n:(j + 2) * n] = q
        return dict(X=X, N=u_(N), T=T, V=V, uv1=V.copy(), p=p, V0=np.vstack([f[4] for f in FI]), p0=p.copy(), zona=0, fuera=0)


CINTA = (.24, .10)      # samples of ribbon: navy, white, with soft creases along them


def cinta_alto(ny, nx): x, y = np.meshgrid(np.linspace(0, 1, nx), np.linspace(0, 1, ny)); return (np.sin(y * 19 + 2 * np.sin(x * 9)) + .6 * np.sin(y * 41 + x * 7)) * .9, np.full((ny, nx), 1.)


def cinta_color(ny, nx): c = np.zeros((ny, nx, 4)); m = nx // 2; c[:, :m, :3] = MARINO * 1.10; c[:, m:, :3] = rgb('c6beab'); c[:, :m, 3] = .55; c[:, m:, 3] = .45; return c


def de_cinta(L, blanca):
    """parts that take the picture of a ribbon"""
    for e in L: q = np.asarray(e['uv1'], float); q = (q - q.min(0)) / np.maximum(np.ptp(q, 0), 1e-6); e.update(V0=np.c_[(.10 + .80 * q[:, 1] + blanca) * CINTA[0] / 2, (.08 + .84 * q[:, 0]) * CINTA[1]], p0='cinta_', fuera=0)
    return L


def sube_cola(L, i):
    """the two tails of the bow off the cloth, over the coins"""
    for e in L[2:4]: n = u_(np.asarray(e['N'], float).mean(0)); e['X'] = e['X'] + n * np.interp(np.arange(len(e['X'])) / len(e['X']), [0, .25, 1], [0, .0055, .0075])[:, None]


GRANDE = dict(paso=(.0245, .0195), crece=1.3) if os.environ.get('MONEDAS') == 'movil' else {}      # baked twice: the phone, that has no discs, gets its file with MONEDAS=movil (through WSL: WSLENV=MONEDAS), the painted coins larger so that they are known as coins at its size


def flecos(L, i, zona):
    """gold fringe on the ends of a bow: strands from the last row of each tail"""
    if i: return []
    o = []
    for e in L[2:4]:
        P = e['X'].reshape(9, 5, 3); a = np.array([np.interp(np.linspace(0, 4, 14), np.arange(5), P[-1, :, j]) for j in range(3)]).T; b = np.array([np.interp(np.linspace(0, 4, 14), np.arange(5), P[-2, :, j]) for j in range(3)]).T; d = u_(a - b); n = u_(e['N'].reshape(9, 5, 3)[-1].mean(0)); s = u_(a[-1] - a[0]) * .0013; g = np.random.default_rng(4).normal(size=(14, 1)); l = .030 * (1 + .08 * g); f = a + d * l + s * g * .8; X = np.stack([a - s + n * .0012, a + s + n * .0012, f - s * .8 + n * .002, f + s * .8 + n * .002], 1).reshape(-1, 3); q = np.arange(14) * 4; T = np.vstack([np.c_[q, q + 1, q + 3], np.c_[q, q + 3, q + 2]]); k = e['p'] if isinstance(e['p'], str) else e['p'][-1]; o.append(ad.une(X, T, np.broadcast_to(n, X.shape), np.repeat(e['V'][-1:], len(X), 0), k, zona, np.c_[np.tile([0, .0026, 0, .0026], 14), np.tile([0, 0, .03, .03], 14)])); o[-1]['fuera'] = 0
    return o


def puntas(F, i, y, largo_=(.158, .136)):
    """the two ends of the scarf: folded where the knot holds them, wide and cut on the slant below, lying on the coins"""
    r, h = [(12, 9), (6, 5), (3, 3)][i]; o = []
    for j, (k, sg, L) in enumerate(zip(('del_i', 'del_d'), (1, -1), largo_)):
        v, s = np.meshgrid(np.linspace(0, 1, r), np.linspace(0, 1, h), indexing='ij'); a, b = np.interp(v, [0, .3, 1], [.0005, .004, .012 + .006 * j]), np.interp(v, [0, .3, 1], [.020, .042, .074]); V = np.stack([sg * (a + (b - a) * s), y - L * v * (1 - .20 * s) - .004 * j], -1).reshape(-1, 2); X, N = F(k, V, F.X, F.N); N = u_(N); al = [.0106, .013, .019][i] + (.0030 * np.cos(2 * np.pi * (1.35 * s + .2 * j + .12 * np.sin(3 * v))) * np.interp(v, [0, .15, 1], [.4, 1.2, .55]) - .0030 * (np.abs(s - .5) > .49) + .006 * np.exp(-v / .10)) * (i == 0); e = (np.arange(r - 1)[:, None] * h + np.arange(h - 1)).ravel(); T = np.vstack([np.c_[e, e + 1, e + h + 1], np.c_[e, e + h + 1, e + h]]); o.append(ad.une(X + N * al.reshape(-1, 1), T, N, V, k, 1, np.stack([(s - .5) * (b - a), -v * L], -1).reshape(-1, 2)))
    return o


def blusa(C):
    G = Prenda('nino_blusa'); V = vestida(C, 'nino_pantalon'); t = C.talle; y0 = .988
    tronco(G, V, CARGADO, bajo=y0, pecho=t(1.25) + .060, cintura=t(1.05) + .040, y_cintura=1.06, cadera=t(1.0) + .045, hombro=.130, caida=.074, cuello=.084, hoyo=1.484, holgura=.004, arco=.4, atras=-.004, techo=1.30, sisa=1.276, y_ref=1.22)
    manga(G, V, CARGADO, ancho=.418, boca=.284, facil=1.02, largo_=.600, puno=.214, alto=.044, tela_puno=PIQUE); tirilla(G, V, PIQUE, alto=.017, cierra=.96, inclina=1.1)
    cu = Cuello(G); H, L = G.med['H'], G.med['L']; W = .418; ys = G.med['ys']; BR = (0., -.055)      # where the bow is tied on the sleeve
    lej = {k: {e: cKDTree(reparte(G.p[k].borde(e), 300)) for e in [e for e, _ in G.p[k].b]} for k in G.p}
    def en_tronco(k):
        def f(P, r):
            z = lej[k]; m = dentro(P, G.p[k].poly) & (z['sisa'].query(P)[0] > .008) & (z['hombro'].query(P)[0] > .010) & (cu.d(k, P) < -.0030); ax = np.array([np.abs(G.p[k].poly[np.abs(G.p[k].poly[:, 1] - ys) < .03][:, 0]).max(), ys]); return m & (np.linalg.norm(np.c_[np.abs(P[:, 0]), P[:, 1]] - ax, axis=1) > .045)
        return f
    def en_manga(k):
        yb = G.p[k].borde('boca')[:, 1].max(); m_ = W / 2
        def f(P, r): an = np.interp(P[:, 1], [yb, 0, H], [.284 / 2, m_, m_ * .9]); z = lej[k]; return dentro(P, G.p[k].poly) & (np.abs(P[:, 0]) < .66 * an) & (np.minimum(z['copa_d'].query(P)[0], z['copa_t'].query(P)[0]) > .010) & ((k[-1] == 'd') | (P[:, 1] > BR[1] + .016 + .5 * r) | (P[:, 1] < BR[1] - .009 - .9 * r))
        return f
    ocho = lambda k: [dict(donde=lambda c: (cu.d(k, c) > -.045) & (np.abs(c[:, 0]) < .19), parte=.40, r=.0182, metal='plata', cara=(3, 2, 3)), dict(donde=lambda c: (c[:, 1] < y0 + .06) & (np.abs(c[:, 0]) > .05), parte=.16, r=.0175, metal='laton', cara=(4, 1))]      # pieces of eight on the breast
    duros = lambda k: [dict(donde=lambda c: np.abs(c[:, 0]) < .20, parte=.26, r=.0168, metal='plata', cara=(7, 0))]; E, dan = {}, {}
    for j, k in enumerate(('del_i', 'del_d', 'esp_i', 'esp_d')): dan[k] = (y0 + .005, G.med['yf']), dict(semilla=11 + j, especial=(ocho if k[:3] == 'del' else duros)(k)); E[k] = mo.reparte_en(G, k, en_tronco(k), *dan[k][0], **dan[k][1])
    for j, k in enumerate(('manga_i', 'manga_d')):
        yb = G.p[k].borde('boca')[:, 1].max(); codo = np.array([(.052 if k[-1] == 'i' else -.052), yb * .50]); dan[k] = (yb + .008, H), dict(semilla=31 + j, especial=[dict(donde=lambda c, q=codo: np.linalg.norm(c - q, axis=1) < .0125, parte=1., r=.0195, metal='laton', cara=(6,))]); E[k] = mo.reparte_en(G, k, en_manga(k), *dan[k][0], **dan[k][1])      # a sestertius on each elbow
    for k in ('del_i', 'del_d', 'esp_i', 'esp_d'): E[k].tope = np.where(cu.d(k, E[k].c) > -.0165, 0, .0030)      # those next to the collar go under it
    borde = {k: cKDTree(reparte(np.vstack([G.p[k].poly, G.p[k].poly[:1]]), 900)) for k in E}; cerca_ = lambda k, P: dentro(P, G.p[k].poly) | (borde[k].query(P)[0] < .013); tira = lambda k, P, r: (k[-1] == 'd') | (P[:, 1] > BR[1] + .016 + .5 * r) | (P[:, 1] < BR[1] - .009 - .9 * r)
    PT = {k: mo.reparte_en(G, k, (lambda P, r, k=k: cerca_(k, P) & (tira(k, P, r) if k[:5] == 'manga' else (cu.d(k, P) < -.003) & ((k[:3] == 'esp') | (np.abs(P[:, 0]) > G.med['xn'] + .012) | (P[:, 1] < float(G.med['yc']) - .05)))), *dan[k][0], **dan[k][1], **GRANDE) for k in E}      # they go up to the seams, where a real one would catch on its neighbours
    pinta = {k: PT[k].junta(PT[k[:-1] + ('d' if k[-1] == 'i' else 'i')]) if k[:5] != 'manga' else PT[k] for k in E}      # and over the seam of the middle
    print('   coins', {k: len(e.c) for k, e in E.items()}, 'in all', sum(len(e.c) for e in E.values()))
    yh = {k: G.p[k].borde('bajo') if k[:3] in ('del', 'esp') else None for k in E}
    def relieve(G, k, P):
        h = np.zeros(len(P))
        if k in E: h += pinta[k].alto(P)
        if k[:3] in ('del', 'esp'):
            d = cu.d(k, P); pe = cu.peto(k, P); h += np.where(pe, 0, .0005 * (raya(d, .0120, .0150) + raya(d, .0195, .0225) + raya(d, .0270, .0300))) - .0004 * np.exp(-((d - .0035) / .0010) ** 2) * ~pe; pass
        if k[:9] == 'manga_pun': h += .0005 * (raya(-P[:, 1], .0085, .0115) + raya(-P[:, 1], .0165, .0195)) - .0004 * np.exp(-((P[:, 1] + .040) / .0010) ** 2)
        return h
    def gasto(k, P):
        if k[:3] not in ('del', 'esp'): return np.ones(len(P))
        d = cu.d(k, P); return 1 - .55 * np.exp(-np.maximum(-d, 0) / .0075) * (d < 0) - .30 * cu.peto(k, P) * np.exp(-cu.b['del_'].query(np.c_[np.abs(P[:, 0]), P[:, 1]])[0] / .010)
    def tinta(k, P, X, N):
        n = len(P); b, f = nubes(P, (.09, .12), 5), nubes(P, (.018, .022), 8); c = CREMA * (1 + .05 * b)[:, None] * np.array([1., .98, .93]) ** (1.4 * suave(.0, .8, b))[:, None]; s = np.zeros(n); az = MARINO * (1 + .16 * b + .08 * f)[:, None]; bl = BLANCO * (1 + .05 * f)[:, None]; mez = lambda c, q, m: c * (1 - m)[:, None] + q * m[:, None]
        if k[:9] == 'manga_pun': y = -P[:, 1]; c = mez(az, bl, np.maximum(raya(y, .0085, .0115), raya(y, .0165, .0195)) * .93); return np.clip(mez(c, rgb('6d6a70'), .45 * suave(.036, .044, y) * (.5 + .5 * f)), 0, 1), s
        if k == 'cuello': return np.clip(mez(c, az, suave(.0095, .0105, P[:, 1])), 0, 1), s
        if k[:3] in ('del', 'esp'):
            d = cu.d(k, P); pe = cu.peto(k, P); yy = (cu.yV + 1 - P[:, 1]) / .0190 % 1; ra = mez(c, az, suave(0, .05, yy) * suave(.46, .41, yy)); cu_ = mez(az, bl, np.maximum.reduce([raya(d, .0120, .0150), raya(d, .0195, .0225), raya(d, .0270, .0300)]) * .93); cu_ = mez(cu_, rgb('4a5474'), .55 * np.exp(-np.maximum(d, 0) / .0022) * (.5 + .5 * f)); c = np.where(pe[:, None], ra, np.where((d > 0)[:, None], cu_, c))
        elif k == 'manga_i': m = raya(np.abs(P[:, 1] - BR[1]), -1, .0105); c = mez(c, rgb('c6beab') * (1 + .06 * np.sin(P[:, 1] * 900))[:, None], m); s = np.maximum(s, .4 * m)
        if k in E: c, s = pinta[k].color(P, c * (1 - .08 * suave(.0, .9, f))[:, None], s)
        return np.clip(c, 0, 1), s
    alto = altura(C, 'nino_blusa')
    def cosas(G, F, i):
        o = [cu.malla(F, i)] if i == 0 else []      # far away and on phones the collar is only painted: a loose sheet breaks when its triangles are thinned out
        if i == 0: o += [q for j, k in enumerate(E) for q in mo.discos(F, k, E[k], ZM, sube=.0012 if k[:5] != 'manga' else .0022, semilla=j)]
        yV = cu.yV; o += de_cinta(ad.nudo(F, i, 'del_i', [(.004, yV - .012), (.004, yV - .020)], [(.012, yV - .03), (.022, yV - .10), (.030, yV - .17)], ancho=.046, alto=.040, fondo=.034, cola=(.150, .128), zona=1)[:1] + puntas(F, i, yV - .022), 0)
        la = ad.lazo(F, i, 'manga_i', BR, [(BR[0], BR[1] - z) for z in (.0, .05, .10, .15, .20)], ala=.068, ancho=.046, cola=(.125, .150), zona=1, cae=.10, hilo=True); sube_cola(la, i); fl = flecos(la, i, 2); return o + de_cinta(la, 1) + fl
    G.meta = dict(capas=['nino_pantalon'], alza=(.0015, .0025, .005), color=(.45, .42, .36), dobladillo=['bajo', 'filo', 'canto'], sin_costura=['del_i.centro', 'del_d.centro', 'esp_i.centro', 'esp_d.centro', 'cuello.fin', 'cuello.ini'], relieve=relieve, gasto=gasto, tinta=tinta, tintas={'cinta_': cinta_color}, muestras={'monedas_': (mo.LADO * len(mo.CARAS), mo.LADO, mo.muestra), 'cinta_': (*CINTA, cinta_alto)}, sujeto=[al_talle(V, y0 + .004, .12, .010)], piel=.005, niveles=NIVELES, etapas=[dict(h=.018), dict(h=.012), dict(h=.0085)], propio0=True, tope0=.008, clase='', pesos=fijos(1.110, 1.025), orden=2, adornos=cosas,
        telas=TELA + mo.telas_de(), zona=lambda B: np.zeros(len(B['p'])), tapa=['Forearm', 'UpperArm', 'Clavicle', 'Spine', 'Neck', 'Head']); return G
