"""The clothes of today, cut by numbers: trousers (jeans, corduroy, chinos), hooded sweatshirt, jumper, waistcoat with pockets. Whoever wears them gives E: name, girths, cloth, colour and what the years did to it.
Used by the beggars (portero.py, canario.py) and by those who walk in the streets."""
import numpy as np, siglo19, adornos as ad; from patron import *; from corte import Horma, Parche, pasos; from bloques import *; from hace import suave
from chiflo import fijos
from tinte import nubes, rgb, remiendo
from scipy.spatial import cKDTree

NIVELES = [(.0150, .032), (.038, .080), (.072, .16)]
PANA = dict(peso=.34, ku=1700, kv=1900, ks=330, b=(5.5e-5, 6.5e-5), mu=.5, g=.0016)       # corduroy and denim that have been washed for years
FELPA = dict(peso=.34, ku=620, kv=760, ks=130, b=(8.0e-5, 8.0e-5), mu=.6, g=.0026)        # the brushed jersey of a sweatshirt
CANALE = dict(peso=.36, ku=380, kv=800, ks=120, b=(9.0e-5, 9.0e-5), mu=.6, g=.0030)       # its ribbing
u_ = lambda q: q / np.maximum(np.linalg.norm(q, axis=-1, keepdims=True), 1e-9)
pas = lambda q, a=.0007: 1 / (1 + np.exp(np.clip(q / a, -50, 50)))      # 1 where q < 0
raya = lambda d, a=.0011: np.exp(-(d / a) ** 2)
mez = lambda c, q, m: c * (1 - m)[:, None] + q * m[:, None]


def cordel(F, i, k, V, r=.0026, sube=.0006, zona=1, lados=(6, 4, 0), punta=None):
    """a cord that lies on piece k along the points V of the pattern"""
    n = lados[i]
    if not n: return []
    V = np.asarray(V, float); m = (len(V), max(3, len(V) // 2))[min(i, 1)]; V = pasos(V, m - 1); X, N = ad.base(F, k, V)[:2]; N = u_(N); X = X + N * (sube + r * .8 + .0022 * i); t = u_(np.gradient(X, axis=0)); b = np.cross(t, N); a = np.arange(n) / n * 2 * np.pi; R = np.full(m, r) if punta is None else r * np.where(np.arange(m) >= m - 1 - (i == 0), punta, 1.)
    D = np.cos(a)[None, :, None] * N[:, None] + np.sin(a)[None, :, None] * b[:, None]; Q = (X[:, None] + D * R[:, None, None]).reshape(-1, 3); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(X, axis=0), axis=1))]; g = np.arange(n); h = (g + 1) % n
    T = np.vstack([np.vstack([np.c_[g, g + n, h + n], np.c_[g, h + n, h]]) + n * j for j in range(m - 1)]); e = Q[T[:, 1]] - Q[T[:, 0]]; f = Q[T[:, 2]] - Q[T[:, 0]]; T = T if (np.cross(e, f) * D.reshape(-1, 3)[T[:, 0]]).sum() > 0 else T[:, ::-1]
    return [ad.pon(F, Q, D.reshape(-1, 3), T, zona, np.c_[np.repeat(s, n), np.tile(a * r, m)], junto=np.repeat(ad.base(F, k, V)[0], n, 0), piezas=[k])]


# ---------------------------------------------------------------- trousers
def pantalon(C, E):
    """E: n, alto, bajo, aire (off the leg above, below), recto, corte 'vaquero' | 'pana' | 'chino', tela, tinta(k, P, X, N, m) with m = dict(y: metres below the waist, sube: over the hem, fuera, dentro: distance to the seams), tapado: how far below the waist it is hidden, parches {piece: patch}"""
    G = Prenda(E['n'] + '_pantalon'); y1, y0, yr = E.get('alto', 1.020), E.get('bajo', .046), E.get('tiro', .748); a, b = E.get('aire', (.013, .020)); an = lambda y: .008 + (a - .008) * suave(1.0, .84, y) + (b - a) * suave(.60, .12, y)
    pz = siglo19.piernas(C, y1, y0, yr, an, nu=26, nv=60, recto=E.get('recto')); [p.deforma(lambda u, v, x, y: (x * (1 - E.get('estrecha', .15) * suave(.50, .08, v)), y * (1 + E.get('largo', .012) * suave(.45, .0, v)))) for p in pz.values()]; siglo19.cose_piernas(G, pz, E.get('hilo', PANA)); G.vista = pz      # narrower from the knee down, and a little too long: it breaks on the shoe
    q, L, _ = C.anillo(y1, False, .006); s = np.linspace(0, L[-1], 1200); R = np.c_[np.interp(s, L, q[:, 0]), np.interp(s, L, q[:, 1])]; rueda = cKDTree(R); mide = 2 * sum(largo(G.p[f'{n}_i'].borde('cintura')) for n in pz); print('   waist: body', round(L[-1], 3), 'cloth', round(mide, 3), 'hem', round(sum(largo(G.p[f'{n}_i'].borde('bajo')) for n in pz), 3), 'knee, about', round(sum(np.linalg.norm(np.diff(pz[n].P[28], axis=0), axis=1).sum() for n in pz), 3))
    def cintura(G, M, X, C): i = np.unique(np.concatenate([M['W'][M['I'][f'{n}_{s}', 'cintura']] for s in 'id' for n in pz])); j = rueda.query(M['X'][i][:, [0, 2]])[1]; return i, np.c_[R[j, 0], np.full(len(i), y1), R[j, 1]], .8
    lin = {k: {e: (lambda z: z[np.argsort(z[:, 0])])(np.asarray(G.p[k].borde(e), float)) for e in ('cintura', 'bajo')} for k in G.p}; cos = {k: {e: cKDTree(reparte(G.p[k].borde(e), 260)) for e in ('fuera', 'entre', 'tiro')} for k in G.p}
    baja = lambda k, P: np.interp(P[:, 0], *lin[k]['cintura'].T) - P[:, 1]; sube = lambda k, P: P[:, 1] - np.interp(P[:, 0], *lin[k]['bajo'].T)
    def goma(G, M):
        U = M['U'].mean(1); n = np.array(list(G.p))[M['pz']]; o = np.ones((len(U), 2))
        for k in G.p: m = n == k; o[m, 0] = np.interp(baja(k, U[m]), [.025, .055], [min(1, L[-1] / mide), 1])
        return o
    vaq = E['corte'] == 'vaquero'; bol = {}
    for k in ('tra_i', 'tra_d'):      # the patch pocket behind, square to the waist
        c = lin[k]['cintura']; f = np.asarray(G.p[k].borde('fuera'), float); f = f[f[:, 1].argmax()]; m = c.mean(0) * .5 + (c[np.abs(np.linalg.norm(c - f, axis=1) - .105).argmin()]) * .5; bol[k] = m + [0, -.068]
    def delante(k, P):      # the mouth of the front pocket: along it (0 at the belt, 1 at the side seam) and across (below 0 inside the pocket)
        c = lin[k]['cintura']; f = np.asarray(G.p[k].borde('fuera'), float); f = f[np.argsort(f[:, 1])]; top = f[-1]; q = c[np.abs(np.linalg.norm(c - top, axis=1) - (.095 if vaq else .046)).argmin()]; h = .085 if vaq else .165; r = np.array([np.interp(top[1] - h, f[:, 1], f[:, 0]), top[1] - h]); d = r - q; l = np.linalg.norm(d); d /= l; nn = np.array([-d[1], d[0]]); nn *= np.sign((top - q) @ nn); s = (P - q) @ d / l; return s, (P - q) @ nn + (.024 * np.clip(4 * s * (1 - s), 0, 1) if vaq else 0), l
    def trasero(k, P): q = P - bol[k]; w, h = .068, .074; e = np.maximum(np.abs(q[:, 0]) - w * (1 - .10 * suave(.02, -h, q[:, 1])), np.maximum(q[:, 1] - h, -h - .012 * (1 - np.abs(q[:, 0]) / w) - q[:, 1])); return e, q
    def relieve(G, k, P):
        y = baja(k, P); f, t, n = [cos[k][e].query(P)[0] for e in ('fuera', 'tiro', 'entre')]; h = .0011 * pas(y - .036) - .0007 * raya(y - .037) - .0004 * raya(y - .0325, .0008) - .0006 * raya(f, .0016) - .0006 * raya(t, .0016) - .0005 * raya(n, .0016) - .0005 * raya(sube(k, P) - .022) + .0006 * pas(sube(k, P) - .021)
        if vaq: h -= .0004 * raya(n - .0075, .0008) + .0004 * raya(t - .0075, .0008)
        if k[:3] == 'del':
            s, e, l = delante(k, P); m = suave(-.02, .02, s) * suave(1.02, .98, s); h += m * (.0009 * pas(-e) * suave(.030, .008, e) - .0005 * raya(e - .0055, .0009) - .0012 * raya(e + .0010, .0012)) if not vaq else m * (-.0010 * pas(-e, .0005) + .0006 * raya(e + .006, .004) - .0005 * raya(e + .0055, .0008) - .0005 * raya(e + .012, .0008))
            if k == 'del_i': h -= .0005 * raya(t - .034) * suave(.185, .165, y) * suave(.034, .040, y); h += .0007 * suave(.034, .031, t) * suave(.19, .17, y)
        elif vaq: e, q = trasero(k, P); h += .0013 * pas(e, .0005) - .0010 * raya(e - .0012, .0012) - .0005 * raya(e + .0050, .0008) - .0005 * raya(e + .0110, .0008) * (q[:, 1] < .05) + .0005 * pas(-(q[:, 1] - .056)) * pas(e, .0005) - .0005 * raya(q[:, 1] - .0555, .0009) * pas(e, .0005)
        else: q = P - bol[k] - [0, .040]; e = np.maximum(np.abs(q[:, 0]) - .066, np.abs(q[:, 1]) - .0055); h += .0009 * pas(e, .0005) - .0012 * raya(q[:, 1], .0009) * (np.abs(q[:, 0]) < .066) - .0008 * raya(e - .001, .001)      # two lips
        if k in E.get('parches', {}): m, _, a = remiendo((E['n'], k), E['parches'][k](G, k), P); h = h * (1 - m) + a
        return h
    def tinta(k, P, X, N):
        y = baja(k, P); d = dict(y=y, sube=sube(k, P), **{e: t.query(P)[0] for e, t in cos[k].items()}); c, b = E['tinta'](k, P, X, N, d)
        if k in E.get('parches', {}): m, q, _ = remiendo((E['n'], k), E['parches'][k](G, k), P); c = mez(c, q * E.get('ajado', .75) + .02, m)
        return np.clip(c, 0, 1), b
    G.sube, G.baja, ta = sube, baja, E.get('tapado', .03)
    G.meta = dict(capas=[], color=(.10, .09, .08), dobladillo=['bajo'], cae=200, sujeto=[cintura], relieve=relieve, piel=.004, propio0=True, tope0=.007, oculta=lambda k, P: ta - baja(k, P), cortada=True, niveles=NIVELES, etapas=[dict(h=.017), dict(h=.012), dict(h=.008)], goma=goma, pesos=fijos(.930, .985), clase='', orden=1, telas=[E['tela']], tapa=['Thigh', 'Calf'],
        dens=lambda k: lambda P: np.where(P[:, 1] < P[:, 1].min() + .13, .62, 1.), encima=lambda k, P: .0030 * suave(.15, .06, sube(k, P)))      # the body keeps the end of its own trousers over the shoe: the hem stays outside of it, light meshes too
    if 'tinta' in E: G.meta['tinta'] = tinta
    return G


def rodillera(tipo, alto=.52, w=.105, h=.120, giro=.06, x=0., semilla=5, hilo='c9bd9c'):
    """a patch on the knee: for E['parches']; alto: how high over the hem"""
    from tinte import esquinas
    def f(G, k): p = np.asarray(G.p[k].poly, float); y = p[:, 1].min() + alto; z = reparte(np.vstack([p, p[:1]]), 800); z = z[np.abs(z[:, 1] - y) < .006, 0]; return dict(P=esquinas((z.min() * .5 + z.max() * .5 + x, y), w, h, giro, semilla=semilla), tipo=tipo, hilo=hilo)
    return f


# ---------------------------------------------------------------- sweatshirt with a hood
def sudadera(C, E):
    """a hooded sweatshirt that is a size too big. E: n, debajo, holgura, bajo, capucha 'gorro' (the hood is up and goes under a hat: it ends inside the crown), tela, puno (cloth of the ribs), tinta"""
    G = Prenda(E['n'] + '_sudadera'); V = vestida(C, *E['debajo']); t = V.talle; g = E.get('holgura', .13); y0 = E.get('bajo', .925); RIB = .058
    tronco(G, V, FELPA, bajo=y0, pecho=t(1.22) + g, cintura=t(1.08) + g + .01, y_cintura=1.08, cadera=t(.97) + g * .7, hombro=.140, caida=.056, cuello=.096, hoyo=1.440, holgura=-.002, arco=.3, atras=-.008, techo=1.29, sisa=1.262, y_ref=1.25)
    manga(G, V, FELPA, ancho=.468, boca=.305, facil=1.015, largo_=E.get('manga', .590), puno=.205, alto=.060, tela_puno=CANALE)
    n1, n2 = escote(G, ['del_i.cuello']), escote(G, ['-esp_i.cuello']); m = (n1[-1] + n2[0]) / 2; n1[-1] = n2[0] = m; n1[0, 0] = n2[-1, 0] = 0
    # the hood: from the neck line up beside the jaw, round the back of the head, into the hat
    X = C.X[(C.grupo('Head') > .5) & (C.X[:, 1] > 1.55)]; c = np.array([0, .018]); arriba = E.get('gorro', 1.734); q = C.corte(arriba); an, r = np.arctan2(np.abs(q[:, 0]), q[:, 1] - c[1]), np.hypot(q[:, 0], q[:, 1] - c[1]); o = np.argsort(an); a = np.linspace(E.get('cara', .86), np.pi, 41); ra = np.interp(a, an[o], r[o]) + .0045; T = np.c_[np.sin(a) * ra, np.full(41, arriba), np.cos(a) * ra + c[1]]; T[-1, 0] = 0
    s = np.linspace(0, 1, 31); cara = n1[0] + (T[0] - n1[0]) * s[:, None]; b = suave(0, .30, s) * suave(1.0, .55, s) ** .5; cara[:, 0] = np.maximum(cara[:, 0], .086 * suave(0, .34, s)) ; cara[:, 2] = np.interp(s, [0, .18, .36, .7, 1], [n1[0, 2], .080, .074, .076, T[0, 2]]); nuca = n2[-1] + (T[-1] - n2[-1]) * s[:, None]; nuca[:, 2] = np.minimum(nuca[:, 2], np.interp(s, [0, .12, .35, .8, 1], [n2[-1, 2], n2[-1, 2] - .020, -.118, -.112, T[-1, 2]])); nuca[:, 0] = 0
    lados = ([('n1', n1), ('n2', n2)], [('nuca', nuca)], [('alto', T)], [('cara', cara)]); P = Parche(*lados, nu=26, nv=22, plano=False).P; H = Horma(C, sin=(), veces=10); v = np.linspace(0, 1, 23)[:, None]; u = np.linspace(0, 1, 27)[None]; r = P - np.array([0, 0, c[1]]); r[..., 1] = 0; r = u_(r); P = P + r * (.012 * np.sin(np.pi * v) * np.sin(np.pi * u))[..., None]; Q = H.aparta(P[1:-1].reshape(-1, 3), .012).reshape(P[1:-1].shape); Q[:, -1, 0] = 0; P[1:-1] = Q
    p = Parche(*lados, nu=26, nv=22, puntos=P).hilo('medio'); b = dict(p.bordes()); k = 1.04 * sum(largo(G.p[q].borde('cuello')) for q in ('del_i', 'esp_i')) / (largo(b['n1']) + largo(b['n2'])); p.deforma(lambda u, v, x, y: (x * ((1 + (k - 1) * suave(.45, 0, v)) * (1 + E.get('anchura', -.08) * np.sin(np.pi * v))), y * (1 + E.get('caida', .0))))      # what its foot has too much goes into the seam of the neck
    for z, m in LADOS: p.pieza(G, f'capucha_{z}', FELPA, m); G.cose(f'capucha_{z}.n1', f'del_{z}.cuello'); G.cose(f'capucha_{z}.n2', f'esp_{z}.cuello')
    G.cose('capucha_i.nuca', 'capucha_d.nuca'); L = lambda e: [round(float(largo(G.p[k].borde(b))), 3) for k, b in e]; print('   neck line', L([('del_i', 'cuello'), ('esp_i', 'cuello')]), 'hood', L([('capucha_i', 'n1'), ('capucha_i', 'n2')]))
    def alto(G, M, X, _): i = np.unique(np.concatenate([M['W'][M['I'][f'capucha_{z}', 'alto']] for z in 'id'])); return i, X[i], 1.
    med = G.med; esc = cKDTree(reparte(G.p['del_i'].borde('cuello'), 200)); esce = cKDTree((lambda q: np.vstack([q, q * [-1, 1]]))(reparte(G.p['esp_d'].borde('cuello'), 120))); filo = {k: cKDTree(reparte(G.p[k].borde('cara'), 200)) for k in ('capucha_i', 'capucha_d')}; cos = {k: cKDTree(np.vstack([reparte(G.p[k].borde(e), 200) for e in ('sisa', 'hombro')])) for k in ('del_i', 'del_d', 'esp_i', 'esp_d')}; onda = lambda s, p=.0056: np.cos(2 * np.pi * s / p); by, bh, bw, bt = y0 + RIB + .008, .190, .158, .104       # the pouch: its foot, height, half width below and above
    def bolsa(P): x, y = np.abs(P[:, 0]), P[:, 1] - by; w = np.where(y < .055, bw, bw + (bt - bw) * (y - .055) / (bh - .055)); return np.maximum(x - w, np.maximum(-y, y - bh)), x - w, y
    def relieve(G, k, P):
        x, y = P[:, 0], P[:, 1]
        if k[:9] == 'manga_pun': return .0009 * onda(x)
        if k[:5] == 'manga': return -.0006 * raya(y - y.min(), .0020) * 0
        if k[:4] == 'capu': d = filo[k].query(P)[0]; return .0006 * pas(d - .021) - .0006 * raya(d - .0215, .0009) - .0004 * raya(d - .0185, .0007)
        d = (esc.query(np.c_[np.abs(x), y])[0] if k[:3] == 'del' else esce.query(np.c_[x, y])[0]); a = cos[k].query(P)[0]; rib = pas(y - y0 - RIB, .0012); h = rib * .0009 * onda(x) - .0010 * raya(y - y0 - RIB, .0013) - .0004 * raya(y - y0 - RIB - .005, .0008) - .0005 * raya(d - .006, .0009) - .0005 * raya(a - .006, .0009) - .0006 * raya(a, .0014)
        if k[:3] == 'del': e, s, z = bolsa(P); h = h + .0022 * pas(e, .0006) - .0014 * raya(e - .0016, .0014) - .0004 * raya(e + .0060, .0008) - .0004 * raya(e + .0095, .0008) * (z > .055)
        return h
    def encima(k, P):      # hands and more have been in the pouch
        if k[:3] != 'del': return np.zeros(len(P))
        x, z = P[:, 0], P[:, 1] - by; return .0075 * np.clip(1 - (x / .150) ** 2, 0, 1) * np.clip(1 - ((z - bh * .46) / (bh * .60)) ** 2, 0, 1)
    def goma(G, M):
        n = np.array(list(G.p))[M['pz']]; y = M['U'].mean(1)[:, 1]; o = np.ones((len(y), 2)); m = np.char.startswith(n, 'del') | np.char.startswith(n, 'esp'); o[m, 0] = np.interp(y[m], [y0 + RIB - .008, y0 + RIB + .012], [E.get('aprieta', .86), 1.]); return o
    def cosas(G, F, i):
        o = []; yc = med['yc']
        if i < 2:
            for m, l in E.get('cordon', ((1, .235), (-1, .035))): z = np.linspace(0, 1, 12 if l > .1 else 5); o += cordel(F, i, 'del_i' if m > 0 else 'del_d', np.c_[m * (.020 + .008 * z + .006 * np.sin(z * 5)), yc + .004 - l * z], .0028, zona=2)
        return o
    G.meta = dict(relieve=relieve, encima=encima, sujeto=[al_talle(V, y0, .06, .012), alto], goma=goma, capas=list(E['debajo']), alza=(.0015, .0020, .005), color=(.20, .22, .25), dobladillo=['filo', 'cara', 'bajo'], sin_costura=['del_i.centro', 'del_d.centro', 'esp_i.centro', 'esp_d.centro'], sobre=.003, propio0=True, tope0=.009, cae=210, piel=.005, niveles=NIVELES, etapas=[dict(h=.018), dict(h=.011), dict(h=.008)], clase='', orden=2, pesos=fijos(1.06, .96), adornos=cosas,
        dens=lambda n: (lambda P: np.full(len(P), .72)) if n[:9] == 'manga_pun' else (lambda P: np.full(len(P), .80)) if n[:4] == 'capu' else (lambda P: np.full(len(P), .9)), telas=[E['tela'], E['puno'], dict(tela='lino', color='b9b3a4', arruga=.2)], zona=lambda B: np.array([1. if k[:9] == 'manga_pun' or k[:3] in ('del', 'esp') and v < y0 + RIB else 0. for k, v in zip(B['p'], B['V'][:, 1])]))
    G.bolsa, G.filo, G.y0, G.rib = bolsa, filo, y0, RIB
    if 'tinta' in E: G.meta['tinta'] = lambda k, P, X, N: E['tinta'](G, k, P, X, N)
    return G


# ---------------------------------------------------------------- denim
def denim(tono='2f3c55', claro='7d8ca3', gasto=.8, sucio='3a3029', mugre=.35, hilo='a8793f'):
    """the dye of jeans: indigo worn pale on thighs, knees and seat and along every seam, folds at the groin, ochre stitching. For E['tinta'] of pantalon, corte 'vaquero'"""
    T, L, S, H = rgb(tono), rgb(claro), rgb(sucio), rgb(hilo)
    def f(k, P, X, N, d):
        a, b, g = nubes(P, (.07, .12), 3), nubes(P, (.012, .040), 8), nubes(P, (.004, .020), 11); de = k[:3] == 'del'; y = X[:, 1]
        m = (.75 * np.exp(-((y - .70) / .16) ** 2) + .75 * np.exp(-((y - .50) / .085) ** 2)) * suave(.05, .85, N[:, 2]) if de else .70 * np.exp(-((y - .86) / .085) ** 2) * suave(.1, .8, -N[:, 2]) + .30 * np.exp(-((y - .55) / .20) ** 2) * suave(.2, .9, -N[:, 2])
        w = d['tiro']; r = np.sin((d['y'] - .16 + .30 * w) / .021 * 2 * np.pi + 1.2 * a) * np.exp(-((d['y'] - .200) / .050) ** 2) * suave(.012, .035, w) * suave(.14, .06, w) if de else np.sin((y - .47) / .024 * 2 * np.pi + 1.5 * a) * np.exp(-((y - .47) / .055) ** 2) * suave(.2, .7, -N[:, 2]) * .8      # whiskers in front, honeycomb behind the knee
        m = m + .22 * np.maximum(r, 0) - .10 * np.maximum(-r, 0) + .10 * a + .10 * b + .07 * g; e = np.minimum(np.minimum(d['fuera'], d['entre']), d['tiro']); m += .38 * np.exp(-((e - .004) / .0035) ** 2) * (.6 + .4 * b) + .45 * np.exp(-(d['sube'] / .004) ** 2) + .25 * raya(d['sube'] - .024, .003) + .28 * raya(d['y'] - .002, .003)
        c = mez(np.repeat(T[None], len(P), 0) * (1 + .05 * b)[:, None], L, np.clip(m * gasto, 0, .92)); p = .55 + .45 * np.sign(np.sin((P[:, 1] + P[:, 0]) / .0034 * 2 * np.pi))
        q = raya(d['y'] - .037, .0007) + raya(d['y'] - .003, .0006) + raya(d['sube'] - .022, .0007) + (raya(d['tiro'] - .0075, .0006) + raya(d['tiro'] - .0020, .0006) if not (k == 'del_d') else 0) + (raya(d['entre'] - .0075, .0006) if de else 0)
        if k == 'del_i': q = q + raya(d['tiro'] - .034, .0007) * suave(.185, .165, d['y'])
        c = mez(c, H, np.clip(q, 0, 1) * p * .85); z = mugre * suave(.13, .0, d['sube']) * (.6 + .4 * b); return mez(c, S, z), 0 * a
    return f


# ---------------------------------------------------------------- jumper
LANA_G = dict(peso=.42, ku=380, kv=520, ks=95, b=(1.0e-4, 1.0e-4), mu=.6, g=.0032)       # a jumper knitted by hand


def jersey(C, E):
    """a knitted jumper with ribbed neck, cuffs and hem. E: n, debajo, holgura, bajo, manga, cuello (height of its neck band), tapada, tela, puno, tinta(G, k, P, X, N), canal: width of a rib"""
    from abuela import C_nuca
    G = Prenda(E['n'] + '_jersey'); V = vestida(C, *E['debajo']); t = V.talle; g = E.get('holgura', .10); y0 = E.get('bajo', .935); RIB = E.get('franja', .062); PU = E.get('puno_alto', .064); cv = E.get('canal', .0074)
    tronco(G, V, LANA_G, bajo=y0, pecho=t(1.22) + g, cintura=t(1.08) + g + .01, y_cintura=1.08, cadera=t(.97) + g * .75, hombro=.132, caida=.054, cuello=E.get('ancho_cuello', .080), hoyo=E.get('hoyo', 1.452), nuca=C_nuca(C) + E.get('nuca', -.006), holgura=-.002, arco=.3, atras=-.008, techo=1.29, sisa=1.268, y_ref=1.25)
    manga(G, V, LANA_G, ancho=.440, boca=.290, facil=1.015, largo_=E.get('manga', .592), puno=.198, alto=PU, tela_puno=CANALE); al = E.get('cuello', .026); tirilla(G, V, CANALE, alto=al, cierra=1., inclina=1.05, baja=.0)
    med = G.med; esc = {k: cKDTree(reparte(G.p[k].borde('cuello'), 300)) for k in ('del_i', 'del_d', 'esp_i', 'esp_d')}; cos = {k: cKDTree(np.vstack([reparte(G.p[k].borde(e), 200) for e in ('sisa', 'hombro')])) for k in esc}; onda = lambda s: np.tanh(2.2 * np.cos(2 * np.pi * s / cv)); ym = G.p['manga_i'].borde('boca')[:, 1].max()
    def relieve(G, k, P):
        x, y = P[:, 0], P[:, 1]
        if k[:9] == 'manga_pun' or k == 'cuello': return .0011 * onda(x) - (.0008 * raya(y - .002, .0016) if k == 'cuello' else 0)
        if k[:5] == 'manga': return -.0008 * raya(y - ym, .0022)
        a = cos[k].query(P)[0]; rib = pas(y - y0 - RIB, .0012); return rib * .0011 * onda(x) - .0008 * raya(y - y0 - RIB, .0018) - .0008 * raya(a, .0020) + .0004 * raya(a - .006, .003)
    def goma(G, M):
        n = np.array(list(G.p))[M['pz']]; y = M['U'].mean(1)[:, 1]; o = np.ones((len(y), 2)); m = np.char.startswith(n, 'del') | np.char.startswith(n, 'esp'); o[m, 0] = np.interp(y[m], [y0 + RIB - .008, y0 + RIB + .012], [E.get('aprieta', .86), 1.]); m = n == 'cuello'; o[m, 0] = np.interp(y[m], [0, al], [.99, E.get('cierra', .88)]); return o
    G.meta = dict(relieve=relieve, sujeto=[al_talle(V, y0, .06, .010)], goma=goma, capas=list(E['debajo']), alza=(.0010, .0015, .004), color=(.10, .16, .13), dobladillo=['filo', 'canto', 'bajo'], sin_costura=['del_i.centro', 'del_d.centro', 'esp_i.centro', 'esp_d.centro', 'cuello.fin', 'cuello.ini'], sobre=.003, propio0=True, tope0=.009, cae=210, piel=.005, niveles=NIVELES, etapas=[dict(h=.017), dict(h=.011), dict(h=.008)], clase='', orden=2, pesos=fijos(1.06, .96),
        dens=lambda n: (lambda P: np.full(len(P), .70)) if n[:9] == 'manga_pun' or n == 'cuello' else (lambda P: np.full(len(P), .9)), telas=[E['tela'], E['puno']], zona=lambda B: np.array([1. if k[:9] == 'manga_pun' or k == 'cuello' or k[:3] in ('del', 'esp') and v < y0 + RIB else 0. for k, v in zip(B['p'], B['V'][:, 1])]))
    G.y0, G.rib, G.onda, G.esc, G.ym = y0, RIB, onda, esc, ym
    if 'tapada' in E: G.meta.update(tapada=E['tapada'], cortada=True, margen=E.get('margen', .050))
    if 'tinta' in E: G.meta['tinta'] = lambda k, P, X, N: E['tinta'](G, k, P, X, N)
    return G


# ---------------------------------------------------------------- waistcoat full of pockets
LONA = dict(peso=.42, ku=2000, kv=2200, ks=420, b=(1.1e-4, 1.3e-4), mu=.45, g=.0018)       # canvas, lined


class Bolsillo:
    """a patch pocket with a flap. c: middle of its mouth, w: half width, h: how deep, t: height of the flap, fuelle: how far it stands off"""
    def __init__(s, c, w, h, t, r=.012, fuelle=.010, pico=.0, lleno=.6): s.c, s.w, s.h, s.t, s.r, s.f, s.pico, s.lleno = np.array(c), w, h, t, r, fuelle, pico, lleno
    def bolsa(s, P): x, y = np.abs(P[:, 0] - s.c[0]) - s.w + s.r, np.abs(P[:, 1] - s.c[1] + s.h / 2) - s.h / 2 + s.r; return np.hypot(np.maximum(x, 0), np.maximum(y, 0)) + np.minimum(np.maximum(x, y), 0) - s.r
    def tapa(s, P): x, y = np.abs(P[:, 0] - s.c[0]), P[:, 1] - s.c[1]; ab = -s.t - s.pico * (1 - x / s.w); return np.maximum(x - s.w - .003, np.maximum(y - .012, ab - y))
    def todo(s, P): return np.minimum(s.bolsa(P), s.tapa(P))
    def relieve(s, P):
        b, t = s.bolsa(P), s.tapa(P); q = P - s.c; h = .0024 * pas(b, .0006) - .0015 * raya(b - .0016, .0016) - .0004 * raya(b + .0040, .0008) - .0004 * raya(b + .0085, .0008); f = np.abs(q[:, 0]) - .013; h -= .0012 * raya(f, .0011) * (b < 0)      # its box pleat
        m = pas(t, .0005); return h * (1 - m) + m * (.0046 - .0005 * raya(t + .0040, .0008) - .0005 * raya(t + .0085, .0008)) - .0024 * raya(t - .0016, .0018) * (q[:, 1] < .006)
    def encima(s, P): q = P - s.c; u, v = q[:, 0] / s.w, (q[:, 1] + s.h * .55) / (s.h * .58); return pas(s.bolsa(P) + .004, .0022) * s.f * (.55 + s.lleno * np.clip(1 - u ** 2, 0, 1) * np.clip(1 - v ** 2, 0, 1)) + .0022 * pas(s.tapa(P) + .002, .0015)
    def luz(s, P): b, t = s.bolsa(P), s.tapa(P); o = 1 - .42 * np.exp(-np.maximum(b, 0) / .0045) * (b > 0) * (t > 0); y = P[:, 1] - s.c[1]; return o * (1 - .50 * np.exp(-np.maximum(t, 0) / .0050) * (t > 0) * (y < 0))
    def roce(s, P): b, t = s.bolsa(P), s.tapa(P); return np.maximum(raya(t + .001, .0022), raya(b + .0008, .0020) * (t > 0))      # where the edges are rubbed pale
    def mano(s, P): y = P[:, 1] - s.c[1]; return np.exp(-(np.maximum(np.abs(P[:, 0] - s.c[0]) - s.w * .5, 0) / .020) ** 2) * np.exp(-((y + s.t) / .020) ** 2)      # where fingers go


CREMA = .0050       # one tooth of the zip


def asienta(e, F, filas, d=.0060):
    """a collar made round by hace.solapa and encarna.redondea, set back on the cloth where the rounding took it inside: its rows (filas of them) except the first and the last stay d off it"""
    from cuerpo import cerca; X = e['X'].reshape(filas, -1, 3); q = X[1:-1].reshape(-1, 3)
    for _ in range(3): t, w, _d = cerca(q, F.X, F.T, 16); p = (F.X[F.T[t]] * w[..., None]).sum(1); n = u_((F.N[F.T[t]] * w[..., None]).sum(1)); q = q + n * np.maximum(d - ((q - p) * n).sum(1), 0)[:, None]
    q = q.reshape(filas - 2, -1, 3); X[-1] += q[-1] - X[-2]; X[1:-1] = q; e['X'] = X.reshape(-1, 3); return e


def chaleco(C, E):
    """a canvas waistcoat with pockets, worn open. E: n, debajo, holgura, bajo, hueco (how far each front stays from the middle), bolsillos [Bolsillo, ...] (as they lie on the person's left; the other side has the same), cuello (width of the collar), tinta(G, k, P, X, N), tela, cuello_muestras (height, colour)"""
    from encarna import Cerco, redondea, fila_densa, ORDEN; from hace import solapa; from abuela import C_nuca
    G = Prenda(E['n'] + '_chaleco'); V = vestida(C, *E['debajo']); t = V.talle; g = E.get('holgura', .10); y0 = E.get('bajo', .885); hu = E.get('hueco', .036); cu = E.get('cuello', .066); nk = C_nuca(C)
    tronco(G, V, LONA, bajo=y0, pecho=t(1.22) + g, cintura=t(1.05) + g + .01, y_cintura=1.05, cadera=t(.95) + g, hombro=E.get('hombro', .108), caida=.050, cuello=E.get('ancho_cuello', .088), hoyo=E.get('hoyo', 1.425), nuca=nk + E.get('nuca', -.012), holgura=.002, arco=.4, atras=-.004, techo=1.27, sisa=E.get('sisa', 1.235), y_ref=1.2, abierto=True, cruce=-hu, abre=E.get('abre', .040), sube=E.get('sube', .016), pinza=0)
    med = G.med; yc = med['yc']; esc = {k: cKDTree(reparte(G.p[k].borde('cuello'), 300)) for k in ('del_i', 'del_d', 'esp_i', 'esp_d')}; sis = {k: cKDTree(reparte(G.p[k].borde('sisa'), 300)) for k in esc}; lado = {k: cKDTree(np.vstack([reparte(G.p[k].borde(e), 300) for e in ('costado', 'hombro')])) for k in esc}; cen = {k: cKDTree(reparte(G.p[k].borde('centro'), 400)) for k in ('del_i', 'del_d')}; B_ = E['bolsillos']; ca1, ca2 = E.get('canesu', (1.395, 1.385))
    m1 = lambda k, P: P * [1 if k == 'del_i' else -1, 1]
    def relieve(G, k, P):
        a, l = sis[k].query(P)[0], lado[k].query(P)[0]; y = P[:, 1]; h = .0009 * pas(a - .011) - .0007 * raya(a - .0115, .0010) - .0004 * raya(a - .0085, .0007) - .0007 * raya(l, .0014) - .0004 * raya(l - .0065, .0008) - .0004 * raya(y - y0 - .020, .0008) + .0006 * pas(y - y0 - .021); c = ca1 if k[:3] == 'del' else ca2; h += .0008 * pas(c - y) - .0008 * raya(y - c, .0010) - .0004 * raya(y - c - .0055, .0008) - .0004 * raya(y - c - .0110, .0008)
        if k[:3] == 'del':
            d = cen[k].query(P)[0]; h += .0016 * np.maximum(np.sin(y / CREMA * 2 * np.pi), -.4) * pas(d - .0048, .0004) - .0006 * raya(d - .0062, .0009) - .0005 * raya(d - .0175, .0008) + .0009 * pas(-(d - .0125), .0005) * pas(d - .030, .004)
            for b in B_: m = pas(b.todo(m1(k, P)) - .004, .0010); h = h * (1 - m) + b.relieve(m1(k, P))
        else: x = np.abs(P[:, 0]); q = np.maximum(np.abs(y - 1.075) - .015, .045 - x); h += (.0014 * pas(q, .0005) - .0008 * raya(q - .001, .0010) - .0004 * raya(q + .0035, .0007)) * (x < .17)      # a strap behind
        return h
    def encima(k, P): return sum(b.encima(m1(k, P)) for b in B_) if k[:3] == 'del' else np.zeros(len(P))
    def gasto(k, P):
        d = esc[k].query(P)[0]; o = 1 - .42 * np.exp(-np.maximum(d - cu, 0) / .008) * (d >= cu)
        for b in B_ if k[:3] == 'del' else []: o = o * b.luz(m1(k, P))
        return o
    cerco = Cerco(V, G, nk + E.get('nuca', -.012) + .004, nk + E.get('lado', .030), yc + .004, aire=.006); L_ = (.24, cu * 1.03); ca, cc = E['cuello_muestras']
    def cosas(G, F, i): return E['cosas'](G, F, i) if 'cosas' in E else []
    def cuello(G, F, i, M, X):
        e = redondea(solapa(F, G, fila_densa(G, F, ORDEN, (.0095, .018, .036)[i]), ORDEN, cu, (.0070, .0095, .0160)[i], E.get('pico', .30), niv=i), i, R=.007, CUELLO=cu, LISO=L_, pule=36); return [dict(asienta(e, F, (7, 4)[i], (.0060, .0095)[i]) if i < 2 else e, zona=1)]
    def oculta(k, P):      # no canvas under the collar, or it comes up through it in the light meshes
        d = cu - .017 - esc[k].query(P)[0]; return np.minimum(d, cen[k].query(P)[0] - .014) if k in cen else d
    G.meta = dict(capas=list(E['debajo']), color=(.30, .25, .17), relieve=relieve, encima=encima, gasto=gasto, sujeto=[cerco(.5, ('esp',))], adornos=cosas, extras=cuello, oculta=oculta, cortada=True, alza=(.0015, .0062, .016),
        muestras={'cuello_': (*L_, ca)}, tintas={'cuello_': cc}, piel=.006, dobladillo=['bajo', 'sisa', 'centro'], sin_costura=['esp_i.centro', 'esp_d.centro'], sobre=.004, propio0=True, tope0=.010, cae=230, etapas=[dict(h=.018), dict(h=.012), dict(h=.0085)], niveles=[(.0140, .026), (.036, .070), (.072, .15)],
        clase='', orden=3, pesos=fijos(1.06, .96), telas=[E['tela'], E.get('tela_cuello', dict(tela='terciopelo', color='33291f', arruga=.2)), dict(tela='cuero', color='8a7a55', relieve=.05, brillo=.4)])
    G.B, G.esc, G.sis, G.lado, G.cen, G.y0, G.yc, G.ca, G.m1 = B_, esc, sis, lado, cen, y0, yc, (ca1, ca2), m1
    if 'tinta' in E: G.meta['tinta'] = lambda k, P, X, N: E['tinta'](G, k, P, X, N)
    return G


def pana_cuello(ancho, tono, paso=.0036):
    """height and colour of a corduroy collar: its ribs run along it"""
    T = rgb(tono)
    def alto(ny, nx): y = np.linspace(0, ancho, ny)[:, None] * np.ones(nx); x = np.linspace(0, .24, nx)[None] * np.ones((ny, 1)); r = np.sqrt(np.abs(np.cos(np.pi * y / paso))); d = np.minimum(ancho - y, np.minimum(x, .24 - x)); return (.0009 * r - .0006 * np.exp(-((d - .006) / .0009) ** 2)) * nx / .24, .74 + .26 * r
    def color(ny, nx): y = np.linspace(0, ancho, ny)[:, None] * np.ones(nx); x = np.linspace(0, .24, nx)[None] * np.ones((ny, 1)); r = np.abs(np.cos(np.pi * y / paso)); d = np.minimum(ancho - y, np.minimum(x, .24 - x)); P = np.c_[x.ravel(), y.ravel()]; f = nubes(P, (.03, .02), 6).reshape(ny, nx); w = np.clip(.45 * np.exp(-d / .004) + .22 * np.exp(-((y - .010) / .010) ** 2) + .12 * f, 0, 1); c = np.zeros((ny, nx, 4)); c[..., :3] = (T * (1 + .10 * f)[..., None]) * (.62 + .38 * r)[..., None] * (1 - w)[..., None] + rgb('6f5c45') * w[..., None]; return c
    return alto, color
