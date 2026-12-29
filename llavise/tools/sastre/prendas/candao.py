"""El tío del Candao: gown of a Genoese banker of 1550, wine-coloured and faced with fur, short full sleeves gathered over the elbow, open down to the shin; under it a doublet of dark satin buttoned to the neck; long dark trousers held at the ankle by bicycle clips"""
import numpy as np, siglo17, siglo19
import adornos as ad
from piel import Piel
from saco import *
from siglo17 import tj, pliega, banda, cerca
from hace import pesos_falda

E = {**siglo17.BASE, 'n': 'candao', 'pano': ('brocado', '21161b'), 'manga': ('brocado', '21161b'), 'boton': ('cuero', 'b88a3a'), 'lino': ('lino', 'e6dfcf'), 'rico': False, 'falda': .62, 'botones': 15, 'r_boton': .0062, 'pant': ('lana', '1d1c22'), 'tapado': .99}
siglo17.TELAS['ropon'] = dict(peso=.52, ku=1700, kv=1900, ks=260, b=(1.0e-4, 1.5e-4), mu=.5, g=.0026)     # Genoa velvet with its lining
CLIP = .150     # height of the bicycle clips


def pantalon(C):
    G = siglo19.pantalon(C, {**E, 'pierna': .013, 'recto': .47})
    def goma(G, M): y = M['X'][M['T']].mean(1)[:, 1]; o = np.ones((len(y), 2)); o[np.abs(y - CLIP) < .012, 0] = .76; return o
    acero = dict(tela='cuero', color='b4b9be', relieve=.02, metal=.92, brillo=.26)
    G.meta.update(goma=goma, cortada=True, dens=lambda k: lambda P: np.where(P[:, 1] < P[:, 1].min() + .16, .62, 1.), adornos=lambda G, F, i: [q for s, m in (('i', 1), ('d', -1)) for q in ad.aro(F, i, (m * .117, -.006), CLIP, [f'del_{s}', f'tra_{s}'], hacia=m * 1.2, aire=.0070, zona=1)]); G.meta['telas'].append(acero); return G


def jubon(C):
    """the doublet of the old pattern book without the wings at the shoulder, which the gown would crush"""
    G = siglo17.ropilla(C, E)
    for s in 'id': del G.p[f'ala_{s}']
    G.c = [c for c in G.c if not c[0][0].startswith('ala') and not c[1][0].startswith('ala')]; del G.vista['al']
    bo = lambda k, e: np.asarray(dict(G.p[k].b)[e], float)
    def adorno(G, F, i):
        o = [q for k, p, r in G.puestos for q in ad.boton(F, i, k, p, r=r, alto=.0042, zona=2, lados=(8, 5, 0))]; T = ['del_i', 'del_d', 'ftal1_i', 'ftal1_d', 'ftal2_i', 'ftal2_d']
        o += ad.rizo(F, i, [(f'cuello_{s}', 'alto', bo(f'cuello_{s}', 'alto')) for s in 'id'], zona=3)      # the shirt: a narrow ruffle at the neck and at the wrists
        for s in 'id':
            q = 'L' if s == 'i' else 'R'; d = C.J[f'{q}_Hand'] - C.J[f'{q}_Forearm']; d = d / np.linalg.norm(d); o += ad.rizo(F, i, [(f'{m}_{s}', 'puno', bo(f'{m}_{s}', 'puno')) for m in ('manga', 'mangab')], ancho=.020, sube=0, alto=.0042, dentro=.0015, zona=3, eje=lambda X, N, t: ad.un_(d + N * .22))
        o += ad.correa(F, i, T, [(-.215, 1.062, .13), (-.10, 1.045, .24), (0, 1.030, .27), (.10, 1.045, .24), (.215, 1.062, .13)], sube=.004, ancho=.030, grueso=.0035, zona=4, hebilla=.5, zh=2, tramos=(18, 8, 5))
        X = F.X[np.unique(F.T[np.concatenate([F.de[k] for k in T])])]; X = X[(np.abs(X[:, 0] - .048) < .03) & (np.abs(X[:, 1] - 1.0) < .05)]; return o + ad.bolsa(F, i, np.array([.048, 1.030, X[:, 2].max() + .020]), (.3, 0, 1), zona=5, piezas=T)
    G.meta.update(capas=['candao_pantalon'], cortada=True, adornos=adorno, tapada=['candao_ropon'], margen=.075, alza=(.0015, .0010, .004)); G.meta['telas'][2].update(relieve=.06, metal=.9, brillo=.32); G.meta['telas'] += [tj(E['lino']), dict(tela='cuero', color='3a2418', relieve=.6, brillo=.42), dict(tela='cuero', color='6a4429', relieve=.9)]; return G


PELO = .118, .088     # width of the fur: collar, facings
ed = lambda G, k, e, P: cerca(np.asarray(dict(G.p[k].b)[e], float), P)[0]
def piel_d(G, k, P): c, a = ed(G, k, 'centro', P), ed(G, k, 'cuello', P); return np.minimum(np.maximum(PELO[1] - c, PELO[0] * 1.02 - a), np.minimum(np.minimum(c, a), ed(G, k, 'bajo', P)))
def piel_e(G, k, P): a = ed(G, k, 'cuello', P); return np.minimum(PELO[0] - a, a)
def piel_m(G, k, P): a = ed(G, k, 'puno', P); return np.minimum(.036 - a, a + .008)


def ropon(C):
    G = Prenda('candao_ropon'); R = saco(C, lambda y: .024 + .020 * suave(1.44, 1.22, y), bajo=.33, abre=.060, cadera=.96, nu=34, frente=.080, H=Horma(C, llena=cae_recto(C, 1.24)), axila=1.270, hombro=.206, cuello=(.092, 1.540), nuca=1.520)
    # the back is cut much wider than it hangs, from the shoulder blades down, and the folds begun near the middle; at the sides it falls straight, to leave room for the arms. The fronts are cut away from the middle downwards, so that the gown stays open
    for p, col, n, m, ab in ((R.del_, 0, 3, .0, .060), (R.esp, -1, 4, .36, 0.)):
        Q = p.X.reshape(p.P.shape); k = p.P.shape[1]; y = Q[..., 1].mean(1); an = 1 + m * suave(1.42, 1.0, y); W = pliega(Q, n, an); u = np.linspace(0, 1, k); u = u if col == 0 else 1 - u; W = Q + (W - Q) * (1 - suave(.62, .92, u))[None, :, None]; W[:, 0], W[:, -1] = Q[:, 0], Q[:, -1]
        Y = p.Y[p.i][..., 0]; c0 = Y[:, col]; an_ = np.abs(Y[:, -1 - col] - c0); sg = np.sign((Y[:, -1 - col] - c0).mean()); mas = ((an - 1) * an_)[:, None] * suave(0, .75, u)[None] + (ab * suave(1.25, .30, y))[:, None] * (1 - u)[None]; p.deforma(lambda u_, v, x, y_: (x + sg * mas.ravel(), y_)); W[..., 0] += (ab * suave(1.25, .30, y))[:, None] * (1 - u)[None]; p.X = W.reshape(-1, 3)
    M = R.manga([(0, .098), (.12, .118), (.45, .122), (.75, .112), (1, .088)], fin=.47, d=.014); R.hojas(M, 1.10)
    for p in (R.so, R.ba): # full: gathered into the armhole and into the band
        Q = p.X.reshape(p.P.shape); k = p.P.shape[1]; W = pliega(Q, 6 if p is R.so else 3, 1.40); W[:, 0], W[:, -1] = Q[:, 0], Q[:, -1]; c0 = np.repeat(p.Y[p.i][:, k // 2, 0], k); p.deforma(lambda u, v, x, y_: (c0 + (x - c0) * 1.40, y_)); p.X = W.reshape(-1, 3)
    R.monta(G, 'ropon', 'ropon', delante='abierto')
    def cadena(G, F, i):
        """the chain of office of a man who keeps other people's money: iron links over the fur, and three padlocks"""
        if not hasattr(G, 'cad'):
            h = np.zeros(len(F.X))
            for k in G.p: t = F.de[k]; v = np.unique(F.TV[t]); w = np.zeros(len(F.V)); w[v] = pl.alto(np.maximum(pl.dentro(G, k, F.V[v]), 0)); np.maximum.at(h, F.T[t].ravel(), w[F.TV[t]].ravel())
            h = np.where(h > .001, np.maximum(h, .010) + .010, .007)   # over the locks, not among them
            Y, t2, n2 = F.debajo[-1]; S = np.vstack([F.X + F.N * h[:, None], Y + n2 * .006]); T = np.vstack([F.T, t2 + len(F.X)]); N = np.vstack([F.N, n2]); a = [(.0, 1.500, -.150), (.07, 1.520, -.125), (.135, 1.535, -.04), (.140, 1.500, .06), (.118, 1.40, .15), (.080, 1.27, .21), (.035, 1.17, .245)]; n = 57
            G.cad = ad.cuelga(a + [(0, 1.13, .26)] + [(-x, y, z) for x, y, z in a[::-1]], S, T, N, n, 1.33)
        P, N = G.cad; m = len(P) // 2; o = [ad.pon(F, *ad.eslabones(P, N, i), 4)]
        if i < 2:
            for j, s, z in ((m, .062, 5), (m - 6, .046, 6), (m + 7, .050, 4)):
                n = N[j] * [1, .2, 1] + [0, 0, .6]; L = ad.candado(P[j] + ad.un_(n) * (.013 if j == m else .022), n, None, s, i)
                for q, w in zip(L, (z, 6 if z != 6 else 4, 7)):
                    if q is not None: o.append(ad.pon(F, *q, w, junto=np.tile(P[j], (len(q[0]), 1))))
        return o
    def goma(G, M): o = np.ones((len(M['T']), 2)); o[banda(G, M, .022), 0] = .58; return o
    pl = Piel(dict(del_=piel_d, esp=piel_e, manga=piel_m))
    G.meta = dict(relieve=pl.relieve, extras=pl.capas, muestras=pl.muestra, adornos=cadena, oculta=lambda k, V: pl.dentro(G, k, V) - .022, cortada=True, tapa=['Pelvis', 'Spine', 'Clavicle', 'UpperArm', 'Forearm', 'Thigh', 'Calf'], dens=lambda k: lambda P: np.full(len(P), .62 if k.startswith('manga') else 1.), alza=(.0015, -.0015, .005), capas=['candao_pantalon', 'candao_ropilla'], color=(.10, .012, .03), dobladillo=['bajo', 'puno', 'centro'], propio0=True, tope0=.008, cae=240, goma=goma, sobre=.004, etapas=[dict(h=.018), dict(h=.012), dict(h=.0085)], clase='falda', orden=2, pesos=siglo17.pesos_abierto(1.02, .84, 1.02, .84, **{'del': .9}), suelto=lambda B, C: np.where(np.char.find(B['p'].astype(str), 'manga') >= 0, 0, suave(1.05, .74, B['X'][:, 1])), telas=[tj(('terciopelo', '5c1628'))] + [dict(tela='terciopelo', color=c, relieve=.35) for c in ('463222', '52402a', '604a31')] + [dict(tela='cuero', color=c, relieve=e, metal=m, brillo=b) for c, e, m, b in (('5b5450', .35, .85, .50), ('b98d3e', .08, .92, .30), ('a9adb0', .06, .92, .30), ('0c0a0a', .1, 0, .8))], niveles=[(.022, .036), (.050, .075), (.095, .130)]); return G


if __name__ == '__main__': import sys; siglo17.dibujo(globals(), *sys.argv[1:])
