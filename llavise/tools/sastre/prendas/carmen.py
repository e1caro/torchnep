"""Carmen at the station (ch10c), about 28: a white blouse with full sleeves, a dark skirt gathered on its band over petticoats, two ribbons of velvet above the hem, and a black shawl of roses crossed on the chest, with its fringe. No fan and no flower: that was in the opera.
Blouse from mujeres.py, skirt and shawl from the cuts of the people of 1830 in gente.py"""
import sys, numpy as np, siglo17, gente, mujeres, adornos as ad
from saco import *
from siglo17 import cerca, pespunte
from madeja import a_mujer
from tinte import nubes, rgb
from hace import suave
from scipy.spatial import cKDTree

K = .962      # her heights over those of the body of a man
E = dict(n='carmen', a=a_mujer, k=K, lino=('lino', 'd8d0bd'))
HILO, SUDADO, FALDA, NEGRA, TIERRA, CINTA = rgb('dcd5c4'), rgb('b8a684'), rgb('3a1f2a'), rgb('241519'), rgb('6a5a48'), rgb('120e11')
mez = lambda a, b, t: a + (np.asarray(b) - a) * np.clip(t, 0, 1)[:, None]


def real(C, n, k, P):
    """where these places of the pattern are on the finished drape n"""
    z = np.load(f"{getattr(C, 'sale', sys.argv[3] if len(sys.argv) > 3 else '')}/{n}.npz"); t = z['pz'] == [str(q) for q in z['piezas']].index(k); v, x = z['TV'][t].ravel(), z['T'][t].ravel(); return z['X'][x[cKDTree(z['V'][v]).query(P)[1]]]


def blusa(C):
    """the shirt of mujeres.py, whole down to the band of the skirt"""
    G = mujeres.camisa(C, E); m = G.meta; m['oculta'] = lambda k, X: np.full(len(X), -1.) if k.startswith('manga') else 1.017 - real(C, 'carmen_camisa', k, X)[:, 1]
    def tinta(k, P, X, N):
        f, g, h = nubes(P, (.06, .10), 5), nubes(P, (.015, .024), 9), nubes(P, (.003, .005), 12); c = HILO * (1 + .035 * f + .035 * g + .025 * h)[:, None]; b = dict(G.p[k].b); d = lambda e: cerca(np.asarray(b[e]), P)[0] if e in b else np.full(len(P), 9.)
        return np.clip(mez(c, SUDADO, .30 * suave(.030, 0, d('puno')) + .16 * suave(.03, 0, d('cuello')) + .10 * suave(0, .9, f)), 0, 1), 0 * f
    m['tinta'] = tinta; return G


def falda(C):
    """dark wool, full, to the ankle"""
    G = gente.falda_de(C, E, 'falda', 1.035, .105 * K, 1.80, 2.85, [dict(tela='lana', color='3a1f2a')], [gente.enaguas(1.0 * K, .10, .150, .385)]); m = G.meta; r0 = m['relieve']; al = lambda k, P: cerca(np.asarray(dict(G.p[k].b)['ruedo']), P)[0] if 'ruedo' in dict(G.p[k].b) else np.full(len(P), 9.); on = lambda d, y, a: suave(y - .0012, y, d) * suave(y + a + .0012, y + a, d)
    def relieve(G, k, P): d = al(k, P); return r0(G, k, P) + .0007 * (on(d, .060, .022) + on(d, .100, .011))
    def tinta(k, P, X, N):
        f, g, h = nubes(P, (.10, .16), 5), nubes(P, (.018, .030), 9), nubes(P, (.003, .005), 12); c = FALDA * (1 + .10 * f + .08 * g + .07 * h)[:, None]; d = al(k, P); c = mez(c, NEGRA, .35 * suave(.2, .9, f)); c = mez(c, TIERRA, .34 * suave(.055, 0, d) * (.6 + .6 * g)); q = np.clip(on(d, .060, .022) + on(d, .100, .011), 0, 1); return np.clip(mez(c, CINTA, q), 0, 1), .55 * q
    m.update(relieve=relieve, tinta=tinta, capas=['carmen_camisa'], sobre=.003, suelto=lambda B, C: np.where(np.char.startswith(B['p'].astype(str), 'pretina'), 0, suave(.90, .62, B['X'][:, 1]))); return G      # held down to the hip: the hands pressed it in there and the waist stood out in points


def manton(C):
    """a square of fine black wool with roses, folded in two: the fold goes round the neck, one end over the other on the chest and each round the opposite side of the waist to the back, where they are tied under the point; fringe on its edges"""
    G = Prenda('carmen_manton'); H = Horma(C); q = np.array([(0, 1.420, -.166), (.066, 1.420, -.142), (.112, 1.412, -.072), (.102, 1.374, -.002), (.064, 1.316, .072), (0, 1.243, .118), (-.072, 1.150, .124), (-.128, 1.092, .080), (-.158, 1.068, -.005), (-.118, 1.056, -.090), (-.052, 1.052, -.118)])
    e = {m: H.linea(q * [m, 1, 1], [.014, .014, .012, .012, .012 + .010 * (m > 0), .012 + .016 * (m > 0), .012 + .014 * (m > 0), .014, .014, .014, .014 + .008 * (m > 0)], 110) for m in (1, -1)}; ln = {m: np.r_[0, np.cumsum(np.linalg.norm(np.diff(e[m], axis=0), axis=1))] for m in e}; L = min(ln[1][-1], ln[-1][-1]); print('   half of the fold', round(L, 3), 'm')
    ts, D = np.array([0, .10, .18, .30, .42, .56, 1.]) , np.array([(0, -.35, -.94), (.5, -.35, -.8), (.95, -.3, 0), (.8, -.45, .4), (.72, -.69, .1), (.45, -.89, 0), (.10, -1., 0)]); D = D / np.linalg.norm(D, axis=1, keepdims=True); hondo = lambda x: .05 + .60 * np.clip(1 - np.abs(x) / L, 0, 1) ** 1.08
    hoyo = lambda x: .085 * np.exp(-(np.asarray(x) / .15) ** 2); xx = np.linspace(0, L, 200); sx = np.r_[0, np.cumsum(np.hypot(np.diff(xx), np.diff(hoyo(xx))))]; L0 = L; L = float(np.interp(L0, sx, xx)); xx = np.linspace(0, L, 200); sx = np.r_[0, np.cumsum(np.hypot(np.diff(xx), np.diff(hoyo(xx))))]      # at the nape the fold is turned in, so that it sits round the neck
    def pon(P):
        x, d = -P[:, 0], -P[:, 1] - hoyo(P[:, 0]);      # seen from outside, her left is at the left of the back
        X = np.zeros((len(P), 3))
        for m in (1, -1):
            k = x * m >= 0 if m > 0 else x < 0; a = np.interp(np.abs(x[k]), xx, sx) * ln[m][-1] / sx[-1]; b = np.stack([np.interp(a, ln[m], e[m][:, c]) for c in range(3)], 1); v = np.stack([np.interp(a, ts, D[:, c]) for c in range(3)], 1) * [m, 1, 1]; v /= np.linalg.norm(v, axis=1, keepdims=True); y = b + v * d[k][:, None]; f = suave(.24, .34, a); y = y + (H.aparta(y, .016 + .030 * (m > 0)) - y) * f[:, None] * suave(0, .03, d[k])[:, None]; X[k] = y
        return X
    u = np.linspace(-L, L, 61); ab = np.c_[u, -hondo(u) - .6 * hoyo(u)]; ab[:, 1] += .02 * np.exp(-(u / .02) ** 2); G.pieza('manton', [('bajo', [tuple(v) for v in ab]), ('cabo_i', [(L, -.05), (L, 0)]), ('doblez', [(x, -float(hoyo(x))) for x in np.linspace(L, -L, 81)]), ('cabo_d', [(-L, 0), (-L, -.05)])], pon, 'chal')
    def sujeto(G, M, X, C):
        I = np.concatenate([M['I']['manton', k] for k in ('doblez', 'cabo_i', 'cabo_d')]); return M['W'][I], pon(M['V'][I]), .8
    ori = np.asarray(ab); r = pespunte
    def relieve(G, k, P): return .0008 * suave(.012, .010, -P[:, 1] - hoyo(P[:, 0])) + r(*cerca(ori, P), c=.008)
    def tinta(k, P, X, N): f, g = nubes(P, (.05, .08), 5), nubes(P, (.004, .007), 9); return np.clip(rgb('241a1f') * (1 + .08 * f + .08 * g)[:, None], 0, 1), .06 + 0 * f
    G.meta = dict(capas=['carmen_falda'], color=(.05, .08, .25), dobladillo=['bajo'], sujeto=[sujeto], sobre=.006, propio0=True, tope0=.010, cae=320, etapas=[dict(h=.018), dict(h=.0115), dict(h=.0080)], clase='esclavina', orden=3, telas=[dict(tela='sarga', color='241a1f', dibujo=dict(img='rosas.webp', paso=[.30, .30])), dict(tela='sarga', color='17110f')], niveles=[(.018, .026), (.038, .052), (.080, .11)],
        suelto=lambda B, C: np.where(B['zona'] == 9, 0, suave(.16, .46, -B['V'][:, 1] - hoyo(B['V'][:, 0]))), relieve=relieve, bultos=[gente.puesta('carmen_camisa', .001)], quita=('Hand', 'Finger'), adornos=lambda G, F, i: ad.fleco(G, F, i, 'manton', ['bajo'], largo_=.090, paso=(.0075, .015, .036), ancho=(.0055, .0100, .026), zona=1))
    gente.desviste(C, G, BAJA, lambda G, F, C: gente.pesos_manto(G, F, C, (.50, .90)))
    if 'hace' in sys.argv[0]: gente.sin_manos(C)
    else: gente.baja_brazos(C, BAJA)
    return G


BAJA = 28.      # how far her arms are lowered while the shawl is draped: enough for the shoulders, and the elbows clear of the ends that go round the waist


if __name__ == '__main__': siglo17.dibujo(globals(), *sys.argv[1:])
