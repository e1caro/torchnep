"""Body types: the bare body of base.md made stouter, older or thinner, so that a garment is cut and falls for the person who wears it. Head, hands, feet and joints stay where they are.

  python prendas/tipos.py <body.npz> <type> <out.npz>          types: see TIPOS
A bump is (metres outwards, height, spread in height, angle: 0 front, pi back, None all round, spread of the angle, part of the body)."""
import os, sys, numpy as np
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from cuerpo import Cuerpo, normales, vecinos
P = np.pi
TIPOS = {
    # women
    'remedios': [(.034, 1.10, .10, None, 0, 'tronco'), (.036, 1.03, .10, 0, 1.0, 'tronco'), (.046, 1.185, .055, .55, .55, 'tronco'), (.046, 1.185, .055, -.55, .55, 'tronco'), (.022, 1.40, .07, P, 1.0, 'tronco'), (.018, .92, .10, None, 0, 'tronco'), (.022, .74, .16, None, 0, 'pierna'), (.012, .42, .16, None, 0, 'pierna'), (.014, 0, 0, None, 0, 'brazo')],
    'paqui': [(.018, 1.08, .10, None, 0, 'tronco'), (.022, 1.00, .09, 0, 1.0, 'tronco'), (.020, 1.23, .05, .5, .5, 'tronco'), (.020, 1.23, .05, -.5, .5, 'tronco'), (.018, .91, .10, None, 0, 'tronco'), (.012, .74, .16, None, 0, 'pierna'), (.006, 0, 0, None, 0, 'brazo')],
    'seno': [(-.004, 1.10, .10, None, 0, 'tronco')],
    'encarna': [(.034, 1.10, .11, None, 0, 'tronco'), (.032, 1.02, .10, 0, 1.0, 'tronco'), (.040, 1.21, .055, .55, .55, 'tronco'), (.040, 1.21, .055, -.55, .55, 'tronco'), (.012, 1.39, .07, P, 1.0, 'tronco'), (.024, .91, .11, None, 0, 'tronco'), (.022, .74, .16, None, 0, 'pierna'), (.016, 0, 0, None, 0, 'brazo')],
    'f_delgada': [], 'f_media': [(.020, 1.09, .11, None, 0, 'tronco'), (.016, 1.01, .09, 0, 1.0, 'tronco'), (.016, 1.23, .055, .5, .5, 'tronco'), (.016, 1.23, .055, -.5, .5, 'tronco'), (.016, .91, .10, None, 0, 'tronco'), (.012, .74, .16, None, 0, 'pierna'), (.006, 0, 0, None, 0, 'brazo')],
    'f_gruesa': [(.050, 1.09, .11, None, 0, 'tronco'), (.034, 1.01, .10, 0, 1.0, 'tronco'), (.036, 1.215, .055, .55, .55, 'tronco'), (.036, 1.215, .055, -.55, .55, 'tronco'), (.040, .91, .11, None, 0, 'tronco'), (.030, .74, .17, None, 0, 'pierna'), (.016, .40, .16, None, 0, 'pierna'), (.018, 0, 0, None, 0, 'brazo')],
    'abuela': [(.046, 1.09, .11, None, 0, 'tronco'), (.036, 1.01, .10, 0, 1.0, 'tronco'), (.044, 1.185, .058, .52, .55, 'tronco'), (.044, 1.185, .058, -.52, .55, 'tronco'), (.022, 1.40, .07, P, 1.0, 'tronco'), (.034, .91, .11, None, 0, 'tronco'), (.024, .74, .17, None, 0, 'pierna'), (.012, .40, .16, None, 0, 'pierna'), (.016, 0, 0, None, 0, 'brazo')],
    'purificacion': [(-.004, 1.30, .06, 0, 1.2, 'tronco'), (.012, 1.185, .05, .5, .5, 'tronco'), (.012, 1.185, .05, -.5, .5, 'tronco'), (.014, 1.04, .09, 0, 1.0, 'tronco'), (.008, 1.40, .07, P, 1.0, 'tronco')],
    # men
    'candao': [(.030, 1.08, .14, None, 0, 'tronco'), (.060, 1.07, .13, 0, 1.0, 'tronco'), (.016, 1.32, .08, None, 0, 'tronco'), (.012, .80, .20, None, 0, 'pierna'), (.012, 0, 0, None, 0, 'brazo')],
    'nino': [(.016, 1.08, .12, None, 0, 'tronco'), (.040, 1.04, .11, 0, .9, 'tronco')],
    'chiflo': [(.034, 1.08, .14, None, 0, 'tronco'), (.056, 1.07, .13, 0, 1.0, 'tronco'), (.016, 1.30, .08, None, 0, 'tronco'), (.022, .90, .10, None, 0, 'tronco'), (.012, .74, .16, None, 0, 'pierna'), (.012, 0, 0, None, 0, 'brazo')],
    'm_delgado': [(-.012, 1.10, .16, None, 0, 'tronco'), (-.008, 1.30, .08, None, 0, 'tronco')], 'm_medio': [], 'm_grueso': [(.036, 1.08, .14, None, 0, 'tronco'), (.050, 1.07, .13, 0, 1.0, 'tronco'), (.018, 1.32, .08, None, 0, 'tronco'), (.018, .90, .10, None, 0, 'tronco'), (.014, .76, .18, None, 0, 'pierna'), (.014, 0, 0, None, 0, 'brazo')],
}


HOMBRERAS = {'paqui_h': ('paqui', .034, .030), 'm_medio_h': ('m_medio', .020, .014)}   # the same person with shoulder pads on, only to cut and drape a jacket: (type, metres up, metres outwards)


def hombrera(X, C, sube, sale):
    """square shoulders: the slope from the neck is filled up to a nearly level line and the top of the arm goes out"""
    tr = C.grupo('Head', 'Hand', 'Finger', 'Forearm') < .3; sv = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1)); ax = np.abs(X[:, 0]); g = np.arange(.05, .30, .01); top = np.array([X[tr & (np.abs(ax - q) < .009)][:, 1].max() for q in g]); t = np.interp(ax, g, top); y0 = np.interp(.085, g, top); linea = y0 - .10 * (ax - .085) + sube * .3
    f = sv(.075, .16, ax) * (1 - sv(.225, .32, ax)); w = sv(t - .13, t - .015, X[:, 1]) * tr; Y = X.copy(); Y[:, 1] += f * w * np.clip(linea - t, 0, sube * 2.2); Y[:, 0] += np.sign(X[:, 0]) * sale * sv(.13, .20, ax) * (1 - sv(.23, .34, ax)) * w; return Y


def cambia(ent, tipo, sal):
    pad = HOMBRERAS.get(tipo); tipo = pad[0] if pad else tipo
    d = dict(np.load(ent, allow_pickle=False)); C = Cuerpo(ent, 'reposo'); X = C.V0.astype(float).copy(); K = vecinos(C.F, len(X)); mujer = X[:, 1].max() < 1.77
    fin = np.clip(1 - 2.2 * C.grupo('Head', 'Hand', 'Finger', 'Foot', 'Toe', 'Neck', 'Eye', 'Jaw'), 0, 1); bra = np.clip(C.grupo('UpperArm', 'Forearm'), 0, 1); pie = np.clip(C.grupo('Thigh', 'Calf'), 0, 1); y = X[:, 1]
    if mujer: # the bob she wears would hold a collar or a shawl away from the neck: the skull only
        q = np.array([0, 1.61, -.02]); v = X - q; f = np.clip((y - 1.475) / .05, 0, 1) * np.clip(C.grupo('Head', 'Neck'), 0, 1); r = np.linalg.norm(v / [.085, .118, .100], axis=1); m = np.maximum(r, 1); X = np.where((f > 0)[:, None], X + (q + v / m[:, None] - X) * f[:, None], X)
    X0 = X.copy()
    for _ in range(12): X = X + .5 * (K @ X - X)
    N = normales(X, C.F)
    for _ in range(20): N = .4 * N + .6 * (K @ N)
    N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9); X = X0; zc = np.interp(y, [.5, .92, 1.2, 1.45], [-.02, -.01, -.012, -.06]); th = np.arctan2(X[:, 0], X[:, 2] - zc); a = np.zeros(len(X))
    for am, y0, s, t0, st, parte in TIPOS[tipo]:
        g = {'tronco': (1 - bra) * np.clip((y - .80) / .08, 0, 1), 'pierna': pie, 'brazo': bra}[parte] * fin; b = am * np.ones(len(y)) if not s else am * np.exp(-.5 * ((y - y0) / s) ** 2)
        if t0 is not None: b = b * np.exp(-.5 * (((th - t0 + P) % (2 * P) - P) / st) ** 2)
        a += g * b
    for _ in range(10): a = .4 * a + .6 * (K @ a)
    n = N.copy(); t = (1 - bra) * np.clip((y - .85) / .1, 0, 1); n[:, 1] *= 1 - .8 * t; n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9); X = X + n * a[:, None]; s = (np.clip(np.abs(a) / .01, 0, 1) * fin)[:, None]
    for _ in range(6): X = X + .5 * s * (K @ X - X); X = X - .52 * s * (K @ X - X)
    X[:, 0] = np.where(pie > .5, np.sign(X[:, 0]) * np.maximum(np.abs(X[:, 0]), .004), X[:, 0])   # thighs may touch, not cross
    if pad: X = hombrera(X, C, *pad[1:]); X = X + .3 * (K @ X - X) * (y > 1.25)[:, None]
    d['V'] = X; np.savez_compressed(sal, **d); c = Cuerpo(sal, 'reposo'); print(tipo, 'girth bust / waist / belly / hip', *[round(c.talle(v), 3) for v in (1.22, 1.10, 1.02, .92)])


if __name__ == '__main__': cambia(*sys.argv[1:4])
