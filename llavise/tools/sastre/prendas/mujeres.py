"""Pattern book of the women of old Seville: shirt with gathered sleeves, laced bodice, gathered skirt on a band, apron, shawls cut as part of a ring, straight gown of the 14th century.
Each takes the body C and a dict E (n: name, colours, lengths)"""
import numpy as np, siglo17, siglo19
from saco import *
from siglo17 import tj, TELAS
from madeja import a_mujer
from bloques import falda, pretina, Casco

TELAS.setdefault('camisa', dict(peso=.20, ku=900, kv=1000, ks=90, b=(1.4e-5, 1.8e-5), mu=.45, g=.0013))
TELAS['estameña'] = dict(peso=.42, ku=1400, kv=1600, ks=200, b=(8e-5, 1.1e-4), mu=.55, g=.0022)     # coarse worsted
TELAS['manton'] = dict(peso=.36, ku=900, kv=1000, ks=60, b=(2.6e-5, 2.6e-5), mu=.6, g=.0024)     # knitted wool, gives on the bias
TELAS['cinta'] = dict(peso=.5, ku=1800, kv=2000, ks=300, b=(9e-5, 1.2e-4), mu=.45, g=.0022)
partes = lambda B, k: np.char.find(B['p'].astype(str), k) >= 0


def tapado(E, X, que='tapa', margen=.035, lejos=.08):
    """how far these points are under the drape that E names (tapa: the shawl; encima: the apron over the skirt), so that what never shows is left out and cannot come through it"""
    if que not in E: return np.full(len(X), -1.)
    k = f'_{que}{margen}'
    if k not in E: from remata import bajo; E[k] = bajo(E[que], margen, lejos)
    return E[k](X)


def puntadas(*bordes):
    """a line of stitches along these edges"""
    def f(G, k, P): b = dict(G.p[k].b); return sum((siglo17.pespunte(*siglo17.cerca(np.asarray(b[e]), P)) for e in bordes if e in b), np.zeros(len(P)))
    return f


def camisa(C, E):
    """shirt of raw linen, long wide sleeves gathered into a band at the wrist; what is under the skirt is left out"""
    G = Prenda(E['n'] + '_camisa'); R = saco(C, lambda y: .009 + .010 * suave(1.36, 1.18, y), bajo=.93, abre=-.05, cadera=.955, nu=26, H=Horma(C), axila=1.290, hombro=.192, cuello=(.080, 1.538), pit=1.468, nuca=1.528, a=a_mujer)
    M = R.manga([(0, .076), (.2, .086), (.5, .084), (.8, .074), (.94, .062), (1, .056)], fin=.940); R.hojas(M, 1.09); R.monta(G, 'camisa', 'camisa')
    def goma(G, M):
        n = np.array(list(G.p))[M['pz']]; m = np.char.startswith(n, 'manga'); v = M['V'][M['TV']].mean(1)[:, 1]; y = M['X'][M['T']].mean(1)[:, 1]; o = np.ones((len(v), 2)); o[~m & (np.abs(y - 1.06) < .03), 0] = .86
        o[siglo17.banda(G, M, .024), 0] = .54
        return o
    G.meta = dict(capas=[], color=(.70, .65, .52), dobladillo=['puno', 'cuello'], propio0=True, tope0=.007, cae=200, goma=goma, relieve=puntadas('cuello'), oculta=lambda k, X: np.maximum(-1. if k.startswith('manga') else 1.215 - X[:, 1], tapado(E, X, margen=.014 if k.startswith('manga') else .035)), **(dict(mueve=__import__('remata').recoge(C, *E['recoge'])) if 'recoge' in E else {}), etapas=[dict(h=.016), dict(h=.011), dict(h=.0075)], telas=[tj(E['lino'])]); return G


def corpino(C, E):
    """sleeveless bodice over the shirt, laced down the front, cut round at the neck"""
    G = Prenda(E['n'] + '_corpino'); K = {**E, 'escote': 1.36}; L, V, H = siglo19.cuerpo_ceñido(C, G, K, 'estameña', .015, [], mangas=False, pico=1.030, lado=1.050, atras=1.050, hombro=.170, cuello=(.098, 1.536), nuca=1.500, axila=1.285, a=a_mujer); G.cose('del_i.centro', 'del_d.centro'); de = V['de']; x0 = siglo19.lineaP(de); cy = de.Y[de.i][:, 0]; ys = np.interp(np.linspace(.12, .94, 9), np.linspace(0, 1, len(cy)), cy[:, 1])
    for n, p in V.items(): print('  ', p.informe(n))
    pes = puntadas('talle', 'cuello', 'sisa_a', 'sisa_b')
    def relieve(G, k, P): # the two edges meet at the middle; eyelets, and the cord that crosses between them
        h = pes(G, k, P)
        if k[:4] != 'del_': return h
        m = 1 if k.endswith('_i') else -1; u = (P[:, 0] * m - x0(P[:, 1])) ; h = h - .0012 * np.exp(-(u / .0016) ** 2) - .0004 * np.exp(-((u - .018) / .0009) ** 2)
        for j, y in enumerate(ys):
            r = np.hypot(u - .010, P[:, 1] - y); h = h + .0009 * np.exp(-((r - .0032) / .0010) ** 2)
            if j + 1 < len(ys): t = np.clip((P[:, 1] - y) / (ys[j + 1] - y), 0, 1); q = (.010 * (1 - 2 * t) if (j % 2 == 0) == (m > 0) else .010 * (2 * t - 1)); h = h + .0016 * np.exp(-((u - q) / .0014) ** 2) * ((P[:, 1] >= y) & (P[:, 1] <= ys[j + 1]))
        return h
    G.meta = dict(capas=[E['n'] + '_camisa'], color=(.36, .15, .11), dobladillo=['cuello', 'sisa_a', 'sisa_b'], propio0=True, tope0=.006, cae=120, sobre=.003, relieve=relieve, capa=1, oculta=lambda k, X: tapado(E, X), etapas=[dict(h=.015), dict(h=.010), dict(h=.0072)], telas=[tj(E['saya'])]); return G


def saya(C, E):
    """skirt of six gores gathered on a band, down to the ankle"""
    G = Prenda(E['n'] + '_saya'); y = E.get('talle_saya', 1.052); al = .036; W = C.talle(y) + .055; q = .26; G.med = {}
    ab = falda(G, C, 'estameña', y - al / 2, E.get('bajo_saya', .085), W * E.get('frunce', 1.55), E.get('vuelo', 2.35), lado=q); pretina(G, C, 'cinta', y, al, W, None, ab, reparto=[q, .5 - q, .5 - q, q], d=.020)
    def sujeto(G, M, X, C): i = np.unique(np.concatenate([M['W'][M['I'][f'pretina{k}', 'alto0']] for k in range(4)])); return i, X[i], .6
    from hace import pesos_falda; r = puntadas('ruedo')
    def relieve(G, k, P): d = P[:, 1] - min(p[1] for e in G.p[k].b for p in e[1]); return .0011 * suave(.034, .031, d) * (k[0] == 'f') - .0009 * np.exp(-((d - .033) / .0014) ** 2) * (k[0] == 'f')      # a tuck above the hem, let down when she was younger
    G.meta = dict(capas=[E['n'] + '_camisa'], color=(.36, .15, .11), dobladillo=['ruedo'], sujeto=[sujeto], propio0=True, tope0=.009, cae=240, sobre=.003, relieve=relieve, etapas=[dict(h=.018), dict(h=.012), dict(h=.008)], clase='falda', orden=1, oculta=lambda k, X: tapado(E, X, 'encima', .045, .18), cosido=E.get('encima'), pesos=pesos_falda(y - .03, y - .17), suelto=lambda B, C: np.where(partes(B, 'pretina'), 0, suave(y - .03, y - .24, B['X'][:, 1])), telas=[tj(E['saya'])], niveles=[(.018, .030), (.044, .070), (.085, .130)]); return G


def delantal(C, E):
    """apron: one width of linen gathered on a band that ties behind"""
    G = Prenda(E['n'] + '_delantal'); y, al, y1 = E.get('talle_saya', 1.052) + .006, .042, E.get('bajo_delantal', .33); d = .027; W = C.anillo(y, False, d)[1][-1] * .97; q = .19; a, b = q * W, E.get('ancho_delantal', .60) / 2; h = y - al / 2 - y1; G.med = {}
    def pon(P): t = P[:, 0] / b; s = (y - al / 2 - P[:, 1]) / h; an = t * (a / .16) * (1 - .15 * s); r = .16 + .02 + s * .235; return np.c_[np.sin(an) * r * (1 + .06 * s), P[:, 1] + .004, np.cos(an) * r - .035 + .012 * np.cos(P[:, 0] / b * 22) * (1 - s * .5)]
    top = y - al / 2; G.pieza('pano', [('alto_d', [(-b, top), (0, top)]), ('alto_i', [(0, top), (b, top)]), ('lado_i', [(b, top), (b * 1.04, y1)]), ('ruedo', [(b * 1.04, y1), (-b * 1.04, y1)]), ('lado_d', [(-b * 1.04, y1), (-b, top)])], pon, 'camisa')
    pretina(G, C, 'cinta', y, al, W, None, [['pano.alto_i'], None, None, ['pano.alto_d']], reparto=[q, .5 - q, .5 - q, q], n='cinta', d=d)
    def sujeto(G, M, X, C): i = np.unique(np.concatenate([M['W'][M['I'][f'cinta{k}', e]] for k in range(4) for e in ('alto0',)])); return i, X[i], .15     # it draws itself close, over the band of the skirt
    from hace import pesos_falda
    G.meta = dict(capas=[E['n'] + '_saya', E['n'] + '_corpino'], color=(.66, .60, .46), dobladillo=['ruedo', 'lado_i', 'lado_d'], sujeto=[sujeto], capa=1, sobre=.004, propio0=True, tope0=.008, cae=240, etapas=[dict(h=.016), dict(h=.011), dict(h=.0075)], clase='falda', orden=2, pesos=pesos_falda(y - .03, y - .17), suelto=lambda B, C: np.where(partes(B, 'cinta'), 0, suave(y - .03, y - .24, B['X'][:, 1])), telas=[tj(E['delantal'])], niveles=[(.020, .032), (.050, .075), (.10, .14)]); return G


def manton(C, E, que='manton', capas=(), fuera=(.44, .36, .33, .40), alza=.034, flecos=False, orden=3, ang=4.05, cierra=.30, tela='manton'):
    """shawl cut to sit on the shoulders: part of a ring, open in front, held together on the chest. fuera: how far down it reaches behind, between back and arm, over the arm and in front, metres along the body"""
    G = Prenda(f"{E['n']}_{que}"); K = Casco(C, alza); a = K.girth(0) / ang; f = ang / (2 * np.pi); G.med = dict(a=a, f=f); g = np.radians; T = g(177); q = lambda t, l: ((a + l) * np.sin(t * f), -(a + l) * np.cos(t * f)); hu = E.get('hueco', 1.)
    dentro = lambda t: np.interp(abs(t), g([0, 60, 105, 150, 177]), np.array([0, .002, .018, .070, .105]) * hu); r = lambda A: [q(*x) for x in A]; b0, b1, b2, b3 = fuera; F0 = [(g(0), b0), (g(24), b0 * .5 + b1 * .5), (g(55), b1), (g(90), b2), (g(120), b2 * .7 + b3 * .3), (g(150), b3), (T - g(5), b3 + .015)]; Tf = T - g(1)
    b = [('dentro', [q(t, dentro(t)) for t in np.linspace(-T, T, 25)]), ('frente_d', r([(T, dentro(T)), (T, (b3 + .105) / 2), (Tf, b3)])), ('orilla_d', r([(Tf, b3)] + F0[::-1])), ('orilla_i', r([(-t, l) for t, l in F0 + [(Tf, b3)]])), ('frente_i', r([(-Tf, b3), (-T, (b3 + .105) / 2), (-T, dentro(T))]))]
    G.pieza('manton', b, lambda P: K.at(np.arctan2(P[:, 0], -P[:, 1]) / f, np.hypot(P[:, 0], P[:, 1]) - a), tela)
    def broche(G, M, X): i, j = M['I']['manton', 'frente_d'], M['I']['manton', 'frente_i'][::-1]; n = max(2, int(len(i) * cierra)); i, j = M['W'][i[:n]], M['W'][j[:n]]; return np.c_[i, j], np.full(n, .003), np.full(n, 8.)
    def nuca(G, M, X, C): i = M['I']['manton', 'dentro']; v = M['V'][i]; k = np.abs(v[:, 0]) < .06; i = np.unique(M['W'][i[k]]); return i, X[i] + [0, -.004, .006], .3
    ce = lambda U: np.hypot(U[..., 0], U[..., 1]) - a; orla = np.vstack([np.array(G.p['manton'].borde('orilla_d')), np.array(G.p['manton'].borde('orilla_i'))[1:]]); G.flecos = [('manton', orla, .075, 0)] if flecos else []
    def relieve(G, k, P): d, t = siglo17.cerca(orla, P); return .0009 * suave(.020, .017, d) - .0007 * np.exp(-((d - .019) / .0014) ** 2)
    G.meta = dict(capas=list(capas), color=E.get('_' + que, (.05, .045, .05)), dobladillo=['dentro', 'frente_d', 'frente_i'] + ([] if flecos else ['orilla_d', 'orilla_i']), sobre=.004, muelles=broche, sujeto=[nuca], quita=('Forearm', 'Hand', 'Finger'), propio0=True, tope0=.010, cae=240, relieve=relieve, etapas=[dict(h=.018), dict(h=.012), dict(h=.008)],
        goma=lambda G, M: np.repeat(np.interp(ce(M['U'].mean(1)) - dentro(np.arctan2(M['U'].mean(1)[:, 0], -M['U'].mean(1)[:, 1]) / f), [0, .012, .035], [.92, .94, 1.])[:, None], 2, 1), clase='esclavina', orden=orden, telas=[tj(E[que])], pesos=siglo17.pesos_capa, niveles=[(.018, .026), (.046, .062), (.090, .125)], suelto=lambda B, C: E.get('juego', 1.) * suave(.10, .30, ce(B['V']))); return G


def brial(C, E):
    """gown of the 1350s: cut straight, wedges all round from the hip, so that it falls in folds, long tight sleeves, to the ground; plain round neck"""
    G = Prenda(E['n'] + '_brial'); H = Horma(C); R = saco(C, lambda y: .015 + .012 * suave(1.36, 1.18, y) + .010 * suave(1.10, .98, y), bajo=.055, cadera=.985, nu=40, H=H, cae=pliegues(H, ondas=8.5, hondo=.032, abre=.105, delante=(.30, .85), medio=.30), axila=1.280, hombro=.200, cuello=(.076, 1.542), pit=1.486, nuca=1.532, a=a_mujer)
    M = R.manga([(0, .078), (.2, .078), (.5, .068), (.8, .054), (1, .043)], fin=.965, d=.009); R.hojas(M, 1.05); R.monta(G, 'estameña', 'estameña')
    def goma(G, M): y = M['X'][M['T']].mean(1)[:, 1]; n = np.array(list(G.p))[M['pz']]; o = np.ones((len(y), 2)); o[~np.char.startswith(n, 'manga') & (np.abs(y - 1.045) < .022), 0] = .86; return o
    from hace import pesos_falda
    G.meta = dict(capas=[], color=(.06, .05, .05), dobladillo=['bajo', 'puno', 'cuello'], propio0=True, tope0=.008, cae=240, rigor=8., goma=goma, relieve=puntadas('cuello', 'puno'), etapas=[dict(h=.018), dict(h=.012), dict(h=.008)], clase='falda', orden=1, pesos=pesos_falda(1.00, .86), suelto=lambda B, C: np.where(partes(B, 'manga'), 0, suave(1.00, .76, B['X'][:, 1])), telas=[tj(E['saya'])], niveles=[(.018, .028), (.045, .066), (.090, .125)]); return G
