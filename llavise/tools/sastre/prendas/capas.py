"""Several garments of the same cut worn one over another. One drape serves for all: the innermost, whole. Of the others only what is seen is made: hem, front edge, neck and cuffs, as strips of the same pattern, and the last one from its own edges inwards.
This is a second pattern, only for the light mesh: a piece `del_i#3` is the part of piece `del_i` that the fourth garment shows. Each lies over the one before: the drape is made thicker by the whole pile (pila), and garment i of n lies at i/n of the way."""
import numpy as np
from patron import *


def linea(q, y, eje=1):
    """the other coordinate of an edge at the places y"""
    q = np.asarray(q); o = np.argsort(q[:, eje]); return np.interp(y, q[o, eje], q[o, 1 - eje])


sv = lambda t: np.clip(t, 0, 1) ** 2 * (3 - 2 * np.clip(t, 0, 1))
numero = lambda k: int(k.split('#')[1].rstrip('n'))


def tiras(G, hem, front, neck, nuca, puno, monta=.04):
    """hem, front, neck, nuca, puno: how far in from the edge of the innermost each garment ends (first value 0, one more than strips): at the hem, the front edge, the shoulder, the back of the neck and the cuff. monta: how far each strip goes on under the next"""
    L = Prenda(G.n); d = G.p['del_i']; e = G.p['esp_d']; m = G.p['manga_i']; b = {k: dict(p.b) for k, p in (('d', d), ('e', e), ('m', m))}; n = len(hem) - 1; med = G.med; y0 = med['bajo']; yc, yf = med['yc'], med['yf']; su = med.get('sube', 0.); esp = lambda q: [(-x, y) for x, y in q]
    borde = np.vstack([b['d']['centro'], b['d']['cuello'][1:]]); hd, he = b['d']['hombro'], b['e']['hombro']; sd = 'costado2' if 'costado2' in b['d'] else 'costado'; T = lambda q: [tuple(map(float, x)) for x in q]
    def fx(i, y, mas=0.): s = sv((y - yc + .06) / (yf - yc + .06)); return linea(borde, y) + front[i] * (1 - s) + neck[i] * s + mas
    ph = lambda q, l: q[0] + (q[-1] - q[0]) / np.linalg.norm(q[-1] - q[0]) * l
    def orla(w, y, x0, x1): return [(float(x), float(y + su * (x / w) ** 2)) for x in np.linspace(x0, x1, 7)]   # the hem, higher at the side seam
    def canto(i, mas):   # up the front edge to the shoulder seam
        a = y0 + hem[i] + mas; z = ph(hd, neck[i] + mas); y = np.linspace(a, z[1], 15); q = np.c_[fx(i, y, mas), y]; w = sv((y - z[1] + .07) / .07); q[:, 0] += w * (z[0] - q[-1, 0]); q[-1] = z; return q
    cu = reparte(b['e']['cuello'], 10)
    def cogote(i, mas): t = np.linspace(0, 1, len(cu))[:, None]; w = sv(t); z = ph(he, neck[i] + mas); q = cu + (1 - w) * np.array([0, -(nuca[i] + mas)]) + w * (z - cu[-1]); q[:, 1] -= (q[1, 1] - q[0, 1]) / (q[1, 0] - q[0, 0]) * q[:, 0] * (1 - np.clip(q[:, 0] / .07, 0, 1)) ** 2; return q   # level at the middle of the back
    ym = b['m']['boca'][:, 1].max(); mt = b['m']['dentro_t']
    for i in range(n):
        A, B = canto(i, 0.), canto(i + 1, monta); hA, hB = A[0, 1], B[0, 1]; s0, s1 = [(float(linea(b['d'][sd], y + su)), float(y + su)) for y in (hA, hB)]; A[0, 1] += su * (A[0, 0] / s0[0]) ** 2; B[0, 1] += su * (B[0, 0] / s1[0]) ** 2; fr = [('bajo', [s0] + orla(s0[0], hA, s0[0] * .96, A[0, 0])[1:-1] + T([A[0]])), ('canto', T(A)), ('homb', T([A[-1], B[-1]])), ('raya', T(B[::-1])), ('raya2', T([B[0]]) + orla(s1[0], hB, B[0, 0], s1[0] * .96)[1:-1] + [s1]), ('lado', T([s1, s0]))]
        k0, k1 = [(float(linea(b['e'][sd], y + su)), float(y + su)) for y in (hA, hB)]; hs = [('bajo', [k0] + orla(k0[0], hA, k0[0] * .96, 0)[1:-1] + T([(0, hA)])), ('medio', T([(0, hA), (0, hB)])), ('raya', T([(0, hB)]) + orla(k1[0], hB, 0, k1[0] * .96)[1:-1] + [k1]), ('lado', T([k1, k0]))]
        P, Q = cogote(i, 0.), cogote(i + 1, .013); Q[-1] = ph(he, neck[i + 1] + monta); nu = [('canto', T(P)), ('homb', T([P[-1], Q[-1]])), ('raya', T(Q[::-1])), ('medio', T([Q[0], P[0]]))]
        y1, y2 = ym + puno[i], ym + puno[i + 1] + monta; w1, w2 = float(linea(mt, y1)), float(linea(mt, y2)); mg = [('raya', T([(-w2, y2), (w2, y2)])), ('t', T([(w2, y2), (w1, y1)])), ('boca', T([(w1, y1), (-w1, y1)])), ('d', T([(-w1, y1), (-w2, y2)]))]
        for s in 'id':
            k = s == 'i'; f = lambda q, si: q if si else [(o, esp(z)) for o, z in q]
            L.pieza(f'del_{s}#{i}', f(fr, k), G.p[f'del_{s}'].pone, d.tela); L.pieza(f'esp_{s}#{i}', f(hs, not k), G.p[f'esp_{s}'].pone, d.tela); L.pieza(f'esp_{s}#{i}n', f(nu, not k), G.p[f'esp_{s}'].pone, d.tela); L.pieza(f'manga_{s}#{i}', f(mg, k), G.p[f'manga_{s}'].pone, d.tela)
            L.cose(f'del_{s}#{i}.lado', f'esp_{s}#{i}.lado', False); L.cose(f'del_{s}#{i}.homb', f'esp_{s}#{i}n.homb', False); L.cose(f'manga_{s}#{i}.t', f'manga_{s}#{i}.d', True)
        L.cose(f'esp_i#{i}.medio', f'esp_d#{i}.medio', False); L.cose(f'esp_i#{i}n.medio', f'esp_d#{i}n.medio', False)
    i = n; A = canto(i, 0.); hA = A[0, 1]; ult = lambda q, y: np.vstack([q[q[:, 1] > y + 1e-4], [[float(linea(q, y)), y]]]); s0 = ult(b['d'][sd], hA + su); A[0, 1] += su * (A[0, 0] / s0[-1, 0]) ** 2; r = lambda n_: (n_, T(b['d'][n_]))   # the last one
    fr = [('canto', T(A)), ('hombro', T([A[-1], hd[-1]])), r('sisa')] + ([r('costado'), r('pinza_a'), r('pinza_b')] if sd == 'costado2' else []) + [(sd, T(s0)), ('bajo', T(s0[-1:]) + orla(s0[-1, 0], hA, s0[-1, 0] * .96, A[0, 0])[1:-1] + T([A[0]]))]
    k0 = ult(b['e'][sd], hA + su); P = cogote(i, 0.); r = lambda n_: (n_, T(b['e'][n_])); es = [('centro', T([(0, hA), P[0]])), ('canto', T(P)), ('hombro', T([P[-1], he[-1]])), r('sisa')] + ([r('costado')] if sd == 'costado2' else []) + [(sd, T(k0)), ('bajo', T(k0[-1:]) + orla(k0[-1, 0], hA, k0[-1, 0] * .96, 0)[1:-1] + T([(0, hA)]))]
    y1 = ym + puno[i]; t0 = ult(mt, y1); w = float(t0[-1, 0]); mg = [('copa_d', T(b['m']['copa_d'])), ('copa_t', T(b['m']['copa_t'])), ('dentro_t', T(t0)), ('boca', T([(w, y1), (-w, y1)])), ('dentro_d', T((t0 * [-1, 1])[::-1]))]
    for s in 'id':
        k = s == 'i'; f = lambda q, si: q if si else [(o, esp(z)) for o, z in q]; L.pieza(f'del_{s}#{i}', f(fr, k), G.p[f'del_{s}'].pone, d.tela); L.pieza(f'esp_{s}#{i}', f(es, not k), G.p[f'esp_{s}'].pone, d.tela); L.pieza(f'manga_{s}#{i}', f(mg, k), G.p[f'manga_{s}'].pone, d.tela)
        for e in ('hombro', sd) + (('costado',) if sd == 'costado2' else ()): L.cose(f'del_{s}#{i}.{e}', f'esp_{s}#{i}.{e}', False)
        if sd == 'costado2': L.cose(f'del_{s}#{i}.pinza_a', f'del_{s}#{i}.pinza_b', True)
        L.cose(f'manga_{s}#{i}.copa_d', f'del_{s}#{i}.sisa'); L.cose(f'manga_{s}#{i}.copa_t', f'esp_{s}#{i}.sisa'); L.cose(f'manga_{s}#{i}.dentro_t', f'manga_{s}#{i}.dentro_d', True)
    L.cose(f'esp_i#{i}.centro', f'esp_d#{i}.centro', False)
    L.med = dict(med, canto=canto, cogote=cogote, fx=fx, ym=ym, n=n); return L


def pila(q, grueso):
    """the drape q made thicker by a pile of wool: less along the arm, and little in the armpit, where the layers press each other flat; whole at the cuffs. Gives the outside of the pile"""
    from cuerpo import normales; from hace import alisa
    X, T = q['X'], q['T']; Y = X; g = np.full(len(X), grueso); nom = [str(n) for n in q['piezas']]; ax = []
    for i, n in enumerate(nom):
        if n.startswith('manga'): o, m = q['of'][i]; v = q['V'][o:o + m, 1]; w = q['W'][o:o + m]; g[w] = grueso * np.interp(v, [v.min() + .17, v.min() + .28], [1, .62]); a = Y[w[np.abs(v) < .012]]; ax.append(a[a[:, 1].argmin()])
    for a in ax: g = g * np.interp(np.linalg.norm(Y - a, axis=1), [.03, .16], [.25, 1])
    for k in range(6): Y = alisa(Y + normales(Y, T) * g[:, None] / 6, T, 3)
    return Y


def doble(q, Y):
    """one drape with two copies of the cloth, inside (`del_i:0`) and outside of the pile (`del_i:1`), as Fina reads it"""
    n, m, P = len(q['X']), len(q['V']), len(q['piezas']); o = dict(X=np.vstack([q['X'], Y])); o['T'] = np.vstack([q['T'], q['T'] + n]); o['TV'] = np.vstack([q['TV'], q['TV'] + m]); o['V'] = np.vstack([q['V']] * 2); o['W'] = np.r_[q['W'], q['W'] + n]; o['pz'] = np.r_[q['pz'], q['pz'] + P]; o['piezas'] = np.array([f'{k}:{i}' for i in (0, 1) for k in q['piezas']]); return o
