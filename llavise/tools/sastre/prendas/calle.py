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
    G.meta = dict(capas=[], color=(.10, .09, .08), dobladillo=['bajo'], cae=200, sujeto=[cintura], relieve=relieve, piel=.004, propio0=True, tope0=.007, oculta=lambda k, P: ta - baja(k, P), cortada=True, niveles=NIVELES, etapas=[dict(h=.017), dict(h=.012), dict(h=.008)], goma=goma, pesos=fijos(.930, .985), clase='', orden=1, telas=[E['tela']], tapa=['Thigh', 'Calf'])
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
