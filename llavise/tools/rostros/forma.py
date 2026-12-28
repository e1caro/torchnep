"""Steps 1 to 3 in one go: the shape of a person on the common mesh.
    python -B forma.py name,name...     -> <workshop>/forma/<name>.npz: V (26719,3) in the frame of comun.py; E (53, V, 3) the expressions on this face; the fit"""
import sys
import numpy as np
from amolda import bend, follow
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


def shape(I, name, say=True):
    g = GENTE[name]; h = Hoy(name); f = fit(I, h, g['lam'], lean=g['lean'], say=say); X = place(I, f); X = bend(I, X, h, soft=g['soft']); X = push(I, X, g['push'])
    E = {k: v @ f['R'].T * f['s'] for k, v in I.E.items()}
    for k, v in g['mix'].items(): X = X + E[k] * v
    return X, E, f, h


if __name__ == '__main__':
    I = Ict(); os.makedirs(TALLER + '/forma', exist_ok=True)
    for n in sys.argv[1].split(','): X, E, f, h = shape(I, n); np.savez(f'{TALLER}/forma/{n}.npz', V=X.astype(F32), w=f['w'], s=f['s'], R=f['R'], t=f['t'], o=h.o)
