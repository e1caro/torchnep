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


def crook(seed, k):
    """Nobody's two halves are alike: soft moves of one side alone, 1 to 3 mm."""
    r = np.random.default_rng(seed); at = [((31, 20, 22), (18, 9, 14)), ((44, -22, 10), (15, 12, 18)), ((24, -65, 22), (11, 9, 14)), ((52, -80, 0), (18, 18, 26)), ((0, -108, 22), (18, 12, 18)), ((0, -34, 42), (12, 12, 16)), ((18, -40, 30), (8, 8, 12)), ((40, 45, 10), (26, 22, 26)), ((0, -14, 32), (9, 12, 15))]
    o = []
    for c, q in at:
        v = r.normal(size=3) * [1, 1, .8]; v *= k * r.uniform(.6, 1.5) / np.linalg.norm(v) * (1.0 if c[0] else .8); s = r.choice([1, -1]) if c[0] else 1
        if not c[0]: v = v * [1.3, .3, .3]
        o.append(((c[0] * s, *c[1:]), q, tuple(v), 1))
    return o


def lids(I, X, E, top, low):
    """How the eye stands open: the upper lid covers `top` mm of the iris, the lower one `low` (0 touches it, less than 0 shows white). -> X, and how much of a blink is left to do (left, right)."""
    left = []
    for c, sd in zip(eyes(X), 'LR'):
        P = X[:9409] - c; r = np.linalg.norm(P, axis=1); near = (np.abs(P[:, 0]) < 14) & (P[:, 2] > 8) & (np.abs(P[:, 1]) < 14) & (r < 22); mid = near & (np.abs(P[:, 0]) < 3.2); d = E['eyeBlink_' + sd]; q = E['eyeSquint_' + sd]; yu, yl = P[mid & (P[:, 1] > 0)][:, 1].min(), P[mid & (P[:, 1] < 0)][:, 1].max(); ref = X - c; up = step(-1.5, 1.5, ref[:, 1] - (yu + yl) / 2)
        def gap(t, s): Y = P + d[:9409] * (t * up[:9409])[:, None] + q[:9409] * (s * (1 - up[:9409]))[:, None]; m = mid & (P[:, 1] > 0); n = mid & (P[:, 1] < 0); return Y[m][:, 1].min(), Y[n][:, 1].max()
        ts = np.linspace(-.5, 1.3, 91); g = np.array([gap(t, 0)[0] for t in ts]); t = np.interp(-(6 - top), -g, ts); ss = np.linspace(-1.5, 2.5, 81); g2 = np.array([gap(0, s)[1] for s in ss]); s = np.interp(-6 + low, g2, ss)
        X = X + d * (t * up)[:, None] + q * (s * (1 - up))[:, None]; yl2 = gap(t, s)[1]; tc = np.interp(-(yl2 - .1), -g, ts); left.append(tc - t); print(f'  lid {sd}: was {yu:.1f} {yl:.1f} -> blink {t:.2f} squint {s:.2f}, closes at {tc - t:.2f}')
    return X, left


def shut(I, X):
    """A mouth at rest is closed: whatever was pushed, the lips meet."""
    for _ in range(4):
        up, lo = X[I.lm[[61, 62, 63]]].mean(0), X[I.lm[[65, 66, 67]]].mean(0); g = up[1] - lo[1] + .12
        if g < .05: break
        m = (up + lo) / 2; d = X[:9409] - m; w = np.exp(-(d[:, 0] / 24) ** 4 - (np.maximum(np.abs(d[:, 1]) - g / 2, 0) / 4.5) ** 2) * step(-26, -14, d[:, 2]); X = X.copy(); X[:9409, 1] -= np.sign(d[:, 1]) * w * np.minimum(g / 2, np.abs(d[:, 1]))
    return X


def behind(I, X):
    """Lips that were pushed in take the teeth with them: each jaw goes back until it stands behind the closed lips."""
    lip = X[I.lm[[61, 62, 63]]].mean(0); U, D = np.r_[17039:19247], np.r_[19247:21451]; g = np.arange(14062, 17039); s = np.clip((X[g][:, 1] - (X[U][:, 1].min() + X[D][:, 1].max()) / 2) / 8 + .5, 0, 1)
    u, d = (max(0, X[q][np.abs(X[q][:, 0] - lip[0]) < 9][:, 2].max() - lip[2] + k) for q, k in ((U, 1.6), (D, 1.8))); X = X.copy(); X[U, 2] -= u; X[D, 2] -= d; X[g, 2] -= u * s + d * (1 - s); return X


def calm(I, X, k, rounds=60):
    """Under a big jaw the throat folds over itself where it is drawn to the neck of the body: there, and only there, the skin is stretched smooth. k: how much, 0 to 1."""
    n = 11248; T = I.tris('face', 'head'); E = np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]); E = np.unique(np.sort(E, 1), axis=0); d = np.bincount(E.ravel(), minlength=n).astype(float); edge = np.zeros(n, bool); q = np.sort(np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]), 1); u, c = np.unique(q, axis=0, return_counts=True); edge[u[c == 1].ravel()] = True
    P = X[:n].copy(); chin = X[I.lm[8]][1]; w = k * step(chin - 6, chin - 20, P[:, 1]) * step(chin - 88, chin - 62, P[:, 1]) * step(-55, -25, P[:, 2]) * ~edge
    for _ in range(rounds): S = np.zeros((n, 3)); np.add.at(S, E[:, 0], P[E[:, 1]]); np.add.at(S, E[:, 1], P[E[:, 0]]); P += (w * .5)[:, None] * (S / np.maximum(d, 1)[:, None] - P)
    X = X.copy(); X[:n] = P; return X


def own(g):
    """For those who never had a head: a face by lot (azar: seed, how far from the middle; 1 as people differ), or the blood of somebody (familia: who, how much of them)."""
    w = np.zeros(100)
    if g['azar']: w += np.random.default_rng(g['azar'][0]).normal(0, g['azar'][1], 100) * (np.arange(100) > 2)
    if g['familia']: w += np.load(f"{TALLER}/forma/{g['familia'][0]}.npz")['w'] * g['familia'][1] * (np.arange(100) > 2)
    return w


def shape(I, name, say=True):
    g = GENTE[name]; h = Hoy(g['hoy'] or name); f = fit(I, h, g['lam'], lean=g['lean'], sex=g['sex'], say=say, own=own(g)); X = place(I, f); X = bend(I, X, h, soft=g['soft'], most=g['most'], marks=g['marks'], where=g['where']) if g['most'] else X
    X = grow(I, X, g['eye']); X = push(I, X, g['push']); X = push(I, X, crook(g['seed'], g['crook'])); X = bust(I, X, h, g['neck']); X = calm(I, X, g['calma']) if g['calma'] else X
    E = {k: v @ f['R'].T * f['s'] for k, v in I.E.items()}
    for k, v in g['mix'].items(): X = X + E[k] * v
    X = behind(I, shut(I, X))
    X, left = lids(I, X, E, *g['lids']); f['cierre'] = left; return X, E, f, h


if __name__ == '__main__':
    I = Ict(); os.makedirs(TALLER + '/forma', exist_ok=True)
    for n in sys.argv[1].split(','): X, E, f, h = shape(I, n); np.savez(f'{TALLER}/forma/{n}.npz', V=X.astype(F32), w=f['w'], s=f['s'], R=f['R'], t=f['t'], o=h.o, cierre=f['cierre'])
