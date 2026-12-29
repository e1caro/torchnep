"""La Remedios, widow since the fifties: black wool dress buttoned to the waist, small turned-down collar, long sleeves gathered into cuffs, skirt gathered to a waistband, to the middle of the calf; a wool shawl with fringe tied round the hips; and seven hand-knitted cardigans, one over another, open in front, all seen by their hems, front edges, necks and cuffs. Body type: remedios.
Order of the drape: vestido, manton, rebecas_dentro (the innermost, whole), rebeca (the outermost). `rebecas` is the file of the game: the strips of the six and the seventh, one mesh."""
import numpy as np; from types import SimpleNamespace; from patron import *; from bloques import *; import adornos as ad, capas as cp; from hace import pesos_falda, suave

NEGRO = (.020, .019, .021)
DOBLE = dict(peso=.5, ku=1800, kv=2000, ks=300, b=(8e-5, 1.0e-4), mu=.4, g=.0022)   # wool, lining and wool


def vestido(C):
    G = Prenda('remedios_vestido'); y = 1.075; al = .032; W = C.talle(y) + .035; q = .26
    tronco(G, C, 'lana', bajo=y + al / 2, pecho=C.talle(1.21) + .13, cadera=W + .10, y_cintura=y, hombro=.112, caida=.030, holgura=.022, sisa=1.282)
    manga(G, C, 'lana', ancho=.375, boca=.265, facil=1.035, largo_=.605, puno=.236, alto=.052)
    cuello_bebe(G, C, DOBLE, ancho=.062, vuelo=.79)
    ab = falda(G, C, 'lana', y - al / 2, .335, W * 1.26, 1.92, lado=q)
    pretina(G, C, 'cuello', y, al, W, ['del_i.bajo', 'esp_i.bajo', 'esp_d.bajo', 'del_d.bajo'], ab, reparto=[q, .5 - q, .5 - q, q])
    ym = G.p['manga_i'].borde('boca')[:, 1].max(); yb = G.med['yb']
    def oculta(k, P): return P[:, 1] - ym - .07 if k in ('manga_i', 'manga_d') else np.abs(P[:, 0]) - .115 if k[:3] == 'del' else yb - .06 - P[:, 1] if k[:3] == 'esp' else np.full(len(P), -1.)   # never seen under the cardigans
    G.meta = dict(oculta=oculta, cortada=True, capas=[], color=NEGRO, pliegue=dobla_en(G, ('cuello',)), encima=cuello_encima(G), piel=.0055, dobladillo=['ruedo', 'filo', 'canto', 'pd', 'pi'], relieve=lambda G, k, P: tapeta(G, k, P, y + .055, G.med['hoyo'] + G.med['ef'] * .8 - .035, 6), propio0=True, tope0=.009, cae=200, etapas=[dict(h=.016), dict(h=.010), dict(h=.007)], niveles=NIVELES, dens=lambda n: (lambda P: np.full(len(P), .5)) if n == 'cuello' else (lambda P: np.interp(P[:, 1], [-.36, -.28, -.20, -.12, 0, .08], [1, .7, .7, 1, .8, .6])) if n[:7] in ('manga_i', 'manga_d') else (lambda P: np.interp(P[:, 1], [1.05, 1.10, 1.35, 1.46], [1, .9, .8, .45])), clase='falda', orden=0, telas=[dict(tela='lana', color='2a282d')], pesos=pesos_falda(1.04, .90), suelto=suelta(.84, .46)); return G


NIVELES = [(.0145, .034), (.036, .08), (.07, .16)]

LANA2 = dict(peso=.36, ku=900, kv=1000, ks=60, b=(2.6e-5, 2.6e-5), mu=.6, g=.0024)   # knitted wool shawl: heavy, soft, gives on the bias


def manton(C):
    """black wool shawl folded and tied round the hips, over the skirt and under the cardigans: point and fringe at the back, knot in front"""
    G = Prenda('remedios_manton'); V = vestida(C, 'remedios_vestido'); K = Casco(V, .026, abajo=.42, arriba=1.002); ang = max(.9, (K.girth(.30) - K.girth(.04)) / .26 * 1.02); a = K.girth(0) / ang; f = ang / (2 * np.pi); G.med = dict(a=a, f=f, ang=ang)
    q = lambda t, l: ((a + l) * np.sin(t * f), -(a + l) * np.cos(t * f)); g = np.radians; T = g(176.5); r = lambda A: [q(*x) for x in A]; caja = .075
    fuera_ = [(g(0), .50), (g(18), .435), (g(45), .345), (g(80), .27), (g(115), .225), (g(145), .185), (g(165), .13)]; F = [(T, 0), (T, caja)]
    b = [('dentro', [q(t, 0) for t in np.linspace(-T, T, 25)]), ('frente_d', r(F)), ('orilla_d', r([F[-1]] + fuera_[::-1])), ('orilla_i', r([(-t, l) for t, l in fuera_ + [F[-1]]])), ('frente_i', r([(-t, l) for t, l in F[::-1]]))]
    G.pieza('manton', b, lambda P: K.at(np.arctan2(P[:, 0], -P[:, 1]) / f, np.hypot(P[:, 0], P[:, 1]) - a), LANA2)
    def nudo(G, M, X):   # both ends pinched into the knot
        i, j = M['W'][M['I']['manton', 'frente_d']], M['W'][M['I']['manton', 'frente_i'][::-1]]; n = len(i); A = [np.c_[i, j], np.c_[i[:-1], np.full(n - 1, i[-1])], np.c_[j[:-1], np.full(n - 1, j[-1])]]; l = [np.full(n, .006)] + [np.linspace(1, 0, n)[:-1] * .020] * 2; return np.vstack(A), np.concatenate(l), np.full(3 * n - 2, 9.)
    def prieto(G, M): l = np.hypot(*M['U'].mean(1).T) - a; return np.repeat(np.interp(l, [0, .03, .09], [.90, .93, 1.])[:, None], 2, 1)
    def adorno(G, F, i): e = [q(T, l) for l in (.01, caja * .5, caja - .01)]; return ad.fleco(G, F, i, 'manton', ['orilla_d', 'orilla_i'], largo_=.085) + ad.nudo(F, i, 'manton', e + [(-x, y) for x, y in e], [q(T - g(4), l) for l in (caja, .10, .125)])
    G.meta = dict(capas=['remedios_vestido'], tapada=['remedios_rebecas_dentro'], cortada=True, color=(.026, .025, .027), dobladillo=['orilla_d', 'orilla_i'], sobre=.003, muelles=nudo, propio0=True, tope0=.009, cae=200, etapas=[dict(h=.016), dict(h=.010), dict(h=.007)], goma=prieto, niveles=NIVELES, dens=lambda n: lambda P: np.interp(np.hypot(P[:, 0], P[:, 1]) - a, [0, .05, .16], [.8, .9, 1.]), clase='falda', orden=1, telas=[dict(tela='tricot', color='332f31', relieve=.7)], adornos=adorno,
        pesos=pesos_falda(1.04, .90), suelto=lambda B, C: suave(.80, .44, B['X'][:, 1])); return G


# ---- the seven cardigans
N = 6   # those under the last one; how far in from the edges of the first each ends, at the hem, the front, the shoulder, the nape and the cuff
HEM = np.array([0, .036, .064, .112, .140, .186, .221]); FRENTE = np.array([0, .0165, .0285, .0455, .0580, .0745, .0880]); CUELLO = np.array([0, .0100, .0185, .0285, .0375, .0470, .0560]); NUCA = CUELLO * 1.05; PUNO = np.array([0, .021, .039, .067, .083, .110, .131])
GRUESO = .0042; PASO = [.0052, .0074, .0046, .0066, .0056, .0082, .0062]
COLORES = ['54453a', '85754f', '3a4b45', '9b9081', '3e4557', '71606a', '5a3133']   # the innermost, brown, was somebody's grandmother's
PUNTO_G = dict(peso=.70, ku=420, kv=560, ks=110, b=(2.6e-4, 3.0e-4), mu=.7, g=.003)   # thick hand-knit


def rebecas_dentro(C):
    """the innermost cardigan, whole: the longest, open in front"""
    G = Prenda('remedios_rebecas_dentro'); V = vestida(C, 'remedios_vestido', 'remedios_manton')
    tronco(G, V, PUNTO_G, bajo=.74, pecho=V.talle(1.21) + .0, cintura=V.talle(1.03) + .05, cadera=V.talle(.76) + .02, y_cintura=1.05, hombro=.128, caida=.040, cuello=.080, hoyo=1.245, holgura=.004, sisa=1.292, abierto=True, cruce=-.030, abre=.018, pico=True, sube=.058)
    manga(G, V, PUNTO_G, ancho=.44, boca=.31, facil=1.02, largo_=.572); ym = G.p['manga_i'].borde('boca')[:, 1].max(); y0 = G.med['bajo']; G.med['ym'] = ym
    G.meta = dict(capas=['remedios_vestido', 'remedios_manton'], color=(.12, .09, .07), sobre=.0035, propio0=True, tope0=.009, cae=170, etapas=[dict(h=.018), dict(h=.011), dict(h=.008)], goma=elastico(y0, ym, .96, .63)); return G


def elastico(y0, ym, hem, puno, alto=.055):
    """ribbing draws in: hem and cuffs"""
    def f(G, M): n = np.array([k.startswith('manga') for k in G.p])[M['pz']]; y = M['U'].mean(1)[:, 1]; o = np.ones((len(y), 2)); o[:, 0] = np.where(n, np.interp(y, [ym + alto, ym + alto + .02], [puno, 1]), np.interp(y, [y0 + alto, y0 + alto + .03], [hem, 1])); return o
    return f


def rebecas(C):
    """the file of the game: seven cardigans, one mesh, seven wools and three sorts of buttons"""
    D = rebecas_dentro(C); L = cp.tiras(D, HEM, FRENTE, CUELLO, NUCA, PUNO); med = L.med; y0, yc, ym, su = med['bajo'], med['yc'], med['ym'], med['sube']; med6 = GRUESO * N; num = cp.numero
    w6 = {k: float(abs(L.p[f'{k}#{N}'].b[-1][1][0, 0])) for k in ('del_i', 'esp_i')}; prop = lambda k, i, y: L.med['ld'] if k[:3] == 'del' else L.med['le']
    lado = {k: dict(D.p[k].b).get('costado2', dict(D.p[k].b)['costado']) for k in ('del_i', 'esp_d')}
    from scipy.spatial import cKDTree; nucas = [cKDTree(np.vstack([q, q * [-1, 1]])) for q in (reparte(med['cogote'](m, 0.), 80) for m in range(N + 1))]
    def bordes(k, P):
        """distances of places of a piece to the edges of its garment: hem (or cuff), front edge, nape; the next garment's; inside is positive"""
        i = num(k); y = P[:, 1]; x = np.abs(P[:, 0]); far = np.full(len(P), 9.); j = min(i + 1, N)
        if k[:5] == 'manga': return y - ym - PUNO[i], far, far, (ym + PUNO[j] - y if i < N else far)
        w = cp.linea(lado['del_i' if k[0] == 'd' else 'esp_d'], y); h = y - y0 - su * np.clip(x / w, 0, 1) ** 2
        if k[0] == 'd': f = x - med['fx'](i, y); return h - HEM[i], f, far, (np.maximum(HEM[j] - h, med['fx'](j, y) - x) if i < N else far)
        d = lambda m: nucas[m].query(np.c_[x, y])[0]
        if k[-1] == 'n' or i == N: a = d(i); b = d(j) if i < N else 0; return (h - HEM[i] if i == N else far), far, a, (np.where(a < NUCA[j] - NUCA[i], b, -1) if i < N else far)
        return h - HEM[i], far, far, HEM[j] - h
    onda = lambda s, p: np.cos(2 * np.pi * s / p) - .35 * np.cos(4 * np.pi * s / p)
    rng = np.random.default_rng(11); bol = {k: None for k in L.p}
    def bolitas(k, P):   # the wool has pilled, most where arms rub
        if bol[k] is None: lo, hi = L.p[k].poly.min(0), L.p[k].poly.max(0); m = int(np.prod(hi - lo) * 5200); c = lo + rng.random((m, 2)) * (hi - lo); bol[k] = cKDTree(c), np.minimum(rng.gamma(2.2, .00036, m) + .0004, .0016), rng.random(m)
        t, r, a = bol[k]; d, j = t.query(P, k=2); roza = .25 + .75 * np.clip((np.abs(P[:, 0]) - .16) / .12, 0, 1) if k[:5] != 'manga' else np.full(len(P), .8); return sum(np.where(a[j[:, q]] < roza, r[j[:, q]] * .75 * np.sqrt(np.clip(1 - (d[:, q] / r[j[:, q]]) ** 2, 0, 1)), 0) for q in (0, 1))
    def relieve(G, k, P):
        i = num(k); h, f, u, _ = bordes(k, P); p = PASO[i]; al = .055 if k[:5] != 'manga' else .050; an = .030 if i == N else .026; x, y = P[:, 0], P[:, 1]; A = .00085; o = np.zeros(len(P)); en = 1 / (1 + np.exp(np.clip((h - al) / .0016, -50, 50))); o += en * A * onda(x, p)
        z = 1 / (1 + np.exp(np.clip((np.minimum(f, u) - an) / .0010, -50, 50))); o = o * (1 - z) + z * (.0009 + A * onda(np.minimum(f, u) - .0012, p * .9)); o -= .0007 * np.exp(-((np.minimum(f, u) - an - .0012) / .0014) ** 2)   # front band
        if k[:5] == 'del_d' or k[:4] == 'del_' and k[4] == 'd':
            for yb in botones(i): o -= .0012 * np.exp(-((f - (.0155 if i == N else .0075)) / .0045) ** 4 - ((y - yb) / .0011) ** 2)
        if i == N:
            o += bolitas(k, P) * (1 - .6 * z)
            if k[0] == 'd':   # patch pocket with a ribbed top
                px, py = np.abs(x) - .222, y - (y0 + HEM[N] + .137); dx, dy = .058 - np.abs(px), .060 - np.abs(py); e = np.minimum(dx, dy); b_ = 1 / (1 + np.exp(np.clip(-e / .0007, -50, 50))); o += .0013 * b_ - .0006 * np.exp(-((e + .0012) / .0013) ** 2) + b_ * (py > .036) * A * onda(x, p) - .0005 * np.exp(-((py - .036) / .0010) ** 2) * b_
        return o
    def botones(i): a, b = y0 + HEM[i] + (.018 if i < N else .030), yc + .012; return np.linspace(b, a, 7 if i < 3 else 6 if i < N else 5)
    TIPO = [7, 8, 7, 9, 8, 7, 7]
    def adorno(G, F, i):
        o = []
        for j in range(N + 1):
            k = f'del_i#{j}'
            for y in botones(j): x = float(med['fx'](j, np.array([y]))[0]) + (.0155 if j == N else .0072); v = np.array([x, y]); o += ad.boton(F, i, k, v, .0115 if j == N else .0064 - .0006 * (j % 2), .0034 if j == N else .0026, TIPO[j], ((12, 7, 0) if j == N else (8, 5, 0)), 1., 0., True) if i < 2 else []
        for q in o: q['X'] = q['X'] + mueve(F, q['p'], q['V'], i) * 1.
        fuera_ = [f'{k}:1' for k in ('del_i', 'del_d', 'esp_i', 'esp_d')]; P = np.vstack([F.X[F.T[F.de[k]]].reshape(-1, 3) for k in fuera_]); zc = P[(np.abs(P[:, 1] - 1.2) < .02) & (np.abs(P[:, 0]) < .16)][:, 2].min() - .020; ys = P[np.abs(np.abs(P[:, 0]) - .148) < .01][:, 1].max()
        for s in (1, -1):   # the straps of the chair she carries on her back: from its upper bar over the shoulder, down the breast and under the arm to its lower one
            o += ad.correa(F, i, fuera_, [(s * .140, 1.455, zc), (s * .144, ys - .03, zc + .02), (s * .148, ys + .02, -.03), (s * .150, 1.40, .14), (s * .160, 1.28, .20), (s * .215, 1.17, .12), (s * .235, 1.13, .0), (s * .20, 1.105, -.10), (s * .142, 1.090, zc)], sube=(.0062, .0085, .0125)[i], zona=10, zh=11, hebilla=.40, nombre=lambda k: k.split(':')[0] + f'#{N}')
        return o
    def mueve(F, k, V, i):
        """from the drape to where garment j of the pile lies"""
        j = num(k); lift = (.0025, .0045, .0080)[i]
        if j == N: h, _, u, _ = bordes(k, V); lift = lift + (.0028, .0042, .0070)[i] * np.exp(-(u / .06) ** 2); m = k[:5] == 'manga'; a = .050 if m else .055; return F(k, V, F.N)[0] * (lift + .0055 * np.exp(-((h - a - .030) / .028) ** 2) - .0012 * np.exp(-((h - a) / .010) ** 2) + med6 * (0, .15, .4)[i])[:, None]
        return F(k, V, F.D)[0] * (j / N * (1, 1.15, 1.4)[i]) + F(k, V, F.N)[0] * lift
    def sombra(k, P): n = bordes(k, P)[3]; return np.where(n > 0, 1 - .55 * np.exp(-np.maximum(n, 0) / .0055), .45) if num(k) < N else np.ones(len(P))
    def drape(d): q = dict(np.load(f'{d}/remedios_rebecas_dentro.npz')); Y = cp.pila(q, med6); return dict(cp.doble(q, Y), D=np.vstack([Y - q['X']] * 2))
    ps = pesos_falda(1.04, .90); L.n = 'remedios_rebecas'
    L.meta = dict(capas=[], drape=drape, de=lambda k: f"{k.split('#')[0]}:{int(num(k) == N)}", mueve=mueve, sombra=sombra, relieve=relieve, dobladillo=[], sin_costura=[f'{k}.{e}' for k in L.p for e, _ in L.p[k].b if e in ('bajo', 'canto', 'boca', 'centro', 'medio', 'homb', 'lado')], niveles=NIVELES, dens=lambda n: (lambda P: np.where(bordes(n, P)[3] < 0, 1.6, .95) * (.62 if n[-1] == 'n' else 1) * (np.interp(P[:, 1], [med['yf'] - .20, med['yf'] - .10], [1, .52]) if n[:3] == 'del' else 1)) if num(n) < N else (lambda P: np.interp(P[:, 1], [med['yf'] - .16, med['yf'] - .08], [1, .7]) if n[:5] != 'manga' else np.full(len(P), 1.)), clase='falda', orden=2, zona=lambda B: np.array([num(k) for k in B['p']], float),
        telas=[dict(tela='tricot', color=c) for c in COLORES] + [dict(tela='cuero', color='2e221a', relieve=.12, brillo=.38), dict(tela='cuero', color='b9b09c', relieve=.12, brillo=.30), dict(tela='cuero', color='6a5032', relieve=.12, brillo=.38), dict(tela='cuero', color='4a2f1e', relieve=.8), dict(tela='cuero', color='a8acb0', relieve=.10, metal=.9, brillo=.35)], adornos=adorno, pesos=lambda G, F, C: ps(SimpleNamespace(p=dict.fromkeys(F.nom)), F, C), suelto=lambda B, C: suave(.92, .45, B['X'][:, 1]) * np.array([not k.startswith('manga') for k in B['p']])); return L
