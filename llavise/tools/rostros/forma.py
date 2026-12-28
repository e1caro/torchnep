"""Steps 1 to 3 in one go: the shape of a person on the common mesh.
    python -B forma.py name,name...     -> <workshop>/forma/<name>.npz: V (26719,3) in the frame of comun.py; E (53, V, 3) the expressions on this face; the fit"""
import sys
import numpy as np
from amolda import bend, bust, follow
from ajusta import fit, place
from comun import *
from gente import GENTE


def push(I, X, ops):
    P = X[:11248]; d = np.zeros_like(P); ey = np.array([X[a:b].mean(0) for a, b in ((21451, 22221), (23021, 23791))]); near = np.min([np.linalg.norm((P - e - [0, 0, 6]) * [1, 1.3, 1], axis=1) for e in ey], 0)
    for c, r, v, *one in ops:
        for sg in (1,) if one else (1, -1):
            m = np.array([sg, 1, 1]) if c[0] or not one else np.ones(3)
            if sg == -1 and c[0] == 0: continue
            d += np.exp(-(((P - np.array(c, float) * m) / np.array(r, float)) ** 2).sum(1))[:, None] * np.array(v, float) * m
    return X + follow(I, X, d * step(10.5, 19, near)[:, None])      # not the rims of the lids: they close on the ball


def eyes(X):
    return np.array([X[a:b].mean(0) for a, b in ((21451, 22221), (23021, 23791))])


def grow(I, X, k):
    """Larger or smaller eyes, ball and lids together."""
    for e in eyes(X): d = X - e; X = X + d * (k - 1) * (1 - step(15, 27, np.linalg.norm((d - [0, 0, 4]) * [1, 1.2, .9], axis=1)))[:, None]
    return X


def neck(I, X, k, y0=-112, y1=-185):
    """A thinner or thicker neck, about its own middle at every height."""
    P = X[:11248]; n = (P[:, 1] < y0 + 12) & (P[:, 1] > -235); d = np.zeros_like(P); ys = np.arange(-230, -90, 10); c = []
    for y in ys: q = P[n & (np.abs(P[:, 1] - y) < 9) & (np.abs(P[:, 0]) < 60)]; c.append(q[:, 2].mean() if len(q) else -70)
    m = np.interp(P[:, 1], ys, c); w = step(y0 + 12, y0 - 16, P[:, 1] + .45 * np.clip(-P[:, 2] - 20, 0, 60)) * step(y1 - 30, y1 + 10, P[:, 1]); d[:, 0] = P[:, 0] * (k - 1) * w; d[:, 2] = (P[:, 2] - m) * (k - 1) * w; X = X.copy(); X[:11248] += d; return X


def crook(seed, k):
    """Nobody's two halves are alike: soft moves of one side alone, 1 to 3 mm."""
    r = np.random.default_rng(seed); at = [((31, 20, 22), (18, 9, 14)), ((44, -22, 10), (15, 12, 18)), ((24, -65, 22), (11, 9, 14)), ((52, -80, 0), (18, 18, 26)), ((0, -108, 22), (18, 12, 18)), ((0, -34, 42), (12, 12, 16)), ((18, -40, 30), (8, 8, 12)), ((40, 45, 10), (26, 22, 26)), ((0, -14, 32), (9, 12, 15))]
    o = []
    for c, q in at:
        v = r.normal(size=3) * [1, 1, .8]; v *= k * r.uniform(.6, 1.5) / np.linalg.norm(v) * (1.0 if c[0] else .8); s = r.choice([1, -1]) if c[0] else 1
        if not c[0]: v = v * [1.3, .3, .3]
        o.append(((c[0] * s, *c[1:]), q, tuple(v), 1))
    return o


def shape(I, name, say=True):
    g = GENTE[name]; h = Hoy(name); f = fit(I, h, g['lam'], lean=g['lean'], sex=g['sex'], say=say); X = place(I, f); X = bend(I, X, h, soft=g['soft'], most=g['most'], marks=g['marks'], where=g['where'])
    X = bust(I, X, h); X = neck(I, X, g['neck']); X = grow(I, X, g['eye']); X = push(I, X, g['push']); X = push(I, X, crook(g['seed'], g['crook']))
    E = {k: v @ f['R'].T * f['s'] for k, v in I.E.items()}
    for k, v in g['mix'].items(): X = X + E[k] * v
    return X, E, f, h


if __name__ == '__main__':
    I = Ict(); os.makedirs(TALLER + '/forma', exist_ok=True)
    for n in sys.argv[1].split(','): X, E, f, h = shape(I, n); np.savez(f'{TALLER}/forma/{n}.npz', V=X.astype(F32), w=f['w'], s=f['s'], R=f['R'], t=f['t'], o=h.o)
