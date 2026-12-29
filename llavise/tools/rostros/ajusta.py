"""Step 1: whose face is it? Finds the mixture of ICT-FaceKit's 100 identities nearest to a head of today, never further from the middle than real faces go.
    python -B ajusta.py name,name...      -> <workshop>/id/<name>.npz: w (100), scale, turn R, shift t (ICT mm -> frame of comun.py), rms of the fit"""
import sys
import numpy as np
from PIL import Image
from scipy.spatial import cKDTree
from comun import *


def window(P, T, x0, x1, y0, y1, r=.25):
    """Seen from ahead: which triangle is in front at every point of a window (mm), and how deep. -1: nothing."""
    nx, ny = int((x1 - x0) / r), int((y1 - y0) / r); Z = np.full((ny, nx), -1e9); W = np.full((ny, nx), -1); a, b, c = P[T[:, 0]], P[T[:, 1]], P[T[:, 2]]; lo, hi = np.minimum(np.minimum(a, b), c), np.maximum(np.maximum(a, b), c)
    for t in np.flatnonzero((hi[:, 0] > x0) & (lo[:, 0] < x1) & (hi[:, 1] > y0) & (lo[:, 1] < y1)):
        i0, i1 = max(0, int((lo[t, 0] - x0) / r)), min(nx, int((hi[t, 0] - x0) / r) + 2); j0, j1 = max(0, int((lo[t, 1] - y0) / r)), min(ny, int((hi[t, 1] - y0) / r) + 2)
        X, Y = np.meshgrid(x0 + (np.arange(i0, i1) + .5) * r, y0 + (np.arange(j0, j1) + .5) * r); e, f = b[t] - a[t], c[t] - a[t]; D = e[0] * f[1] - e[1] * f[0]
        if abs(D) < 1e-9: continue
        dx, dy = X - a[t, 0], Y - a[t, 1]; u, v = (dx * f[1] - dy * f[0]) / D, (e[0] * dy - e[1] * dx) / D; q = (u >= -1e-6) & (v >= -1e-6) & (u + v <= 1 + 1e-6); z = a[t, 2] + u * e[2] + v * f[2]; m = q & (z > Z[j0:j1, i0:i1]); Z[j0:j1, i0:i1][m] = z[m]; W[j0:j1, i0:i1][m] = t
    return W, Z


def marks_today(h):
    """Points of a head of today that can be told by their shape, by the numbers of the 68 marks."""
    P, sk = h.pos, h.skin; out = {}; r = .25; ball = h.ball[h.tri].all(1)
    for sg, (a, b, up, lo) in ((1, (42, 45, (43, 44), (47, 46))), (-1, (39, 36, (38, 37), (40, 41)))):      # the opening of the eye: where the ball is what one sees
        x0, y0 = (12 if sg > 0 else -54), -16; W, Z = window(P, h.tri, x0, x0 + 42, y0, y0 + 32, r); M = (W >= 0) & ball[W]; xs = np.flatnonzero(M.sum(0) > 1); at = lambda i, j: np.array([x0 + (i + .5) * r, y0 + (j + .5) * r, Z[j, i]])
        i0, i1 = (xs[0], xs[-1]) if sg > 0 else (xs[-1], xs[0])
        for m, i in ((a, i0), (b, i1)): out[m] = at(i, int(np.flatnonzero(M[:, i]).mean()))
        for f, u, l in zip((.33, .68), up, lo): i = int(round(i0 + (i1 - i0) * f)); j = np.flatnonzero(M[:, i]); out[u], out[l] = at(i, j[-1]), at(i, j[0])
    k = np.flatnonzero(sk & (cKDTree(P[h.mouth]).query(P)[0] < .3) & (P[:, 2] > -5) & (P[:, 1] < -45) & (np.abs(P[:, 0]) < 40)); q = P[k]; out[54], out[48] = q[np.argmax(q[:, 0])], q[np.argmin(q[:, 0])]      # lips meet the inside of the mouth
    c = q[np.abs(q[:, 0]) < 3]; out[62] = c[np.argmax(c[:, 2])] * [0, 1, 1]
    k = np.flatnonzero(sk & (np.abs(P[:, 0]) < 9) & (P[:, 1] < -12) & (P[:, 1] > out[62][1] + 10)); tip = P[k[np.argmax(P[k][:, 2])]]; out[30] = tip
    k = np.flatnonzero(sk & (np.abs(P[:, 1] - tip[1]) < 12) & (np.abs(P[:, 0]) < 26) & (P[:, 2] > tip[2] - 27)); q = P[k]; out[35], out[31] = q[np.argmax(q[:, 0])], q[np.argmin(q[:, 0])]
    y = np.linspace(-6, 14, 21); z = [P[sk & (np.abs(P[:, 0]) < 4) & (np.abs(P[:, 1] - v) < 2.5) & (P[:, 2] > -10)][:, 2] for v in y]; z = [a.max() if len(a) else 99 for a in z]; i = int(np.argmin(z)); out[27] = np.array([0, y[i], z[i]])      # the root of the nose
    k = np.flatnonzero(sk & (np.abs(P[:, 0]) < 7) & (P[:, 1] < out[62][1] - 24) & (P[:, 1] > -130) & (P[:, 2] > -35)); q = P[k]; out[8] = q[np.argmin(q[:, 1] - 1.0 * q[:, 2])]      # the corner of the chin
    return out


def way():
    """From men to women: the middle of the 14 women of the street less that of the 16 men, all fitted to ICT (what the fit gets wrong is the same in both, and goes)."""
    z = np.load(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'sexo.npz')); return z['f'] - z['m']


def wing(I, k):
    f = np.arange(9409); P = I.mean[f]; tip = I.mean[I.lm[30]]; q = f[(np.abs(P[:, 1] - tip[1]) < 12) & (np.abs(P[:, 0]) < 24) & (P[:, 2] > tip[2] - 27)]; return q[np.argmax(I.mean[q][:, 0] * (1 if k == 35 else -1))]


def skin_of(h):
    """The skin of a head of today, without hair, ears, or nape: points and normals."""
    P, N = h.pos, h.nrm; hair = np.asarray(Image.open(h.dir + '/head_r.png').convert('RGB').resize((512, 512)))[..., 0]; u, v = np.clip(h.uv.T * 511, 0, 511).astype(int)
    keep = h.skin & (hair[v, u] < 90) & ~((np.abs(P[:, 0]) > 66) & (P[:, 2] < -45)) & (P[:, 1] > -125) & (P[:, 2] > -110); return P[keep], N[keep] / np.linalg.norm(N[keep], axis=1, keepdims=True)


def fit(I, h, lam=1., rounds=14, limit=2.2, say=True, lean=None, sex=0., own=0.):
    """lam: how strongly held near the middle. lean: {shape: (where, how strongly)}, what we know of the person that the old head does not tell: her sex, her age. own: (100) a face of one's own to be held near, in place of the middle one."""
    mu, stiff = sex * way() + own, np.full(100, lam * 4.)
    for k, (a, b) in (lean or {}).items(): mu[k], stiff[k] = a, b * 4.
    Q, Nq = skin_of(h); tree = cKDTree(Q); T = I.tris('face')
    face = np.arange(9409); face = face[np.linalg.norm(I.mean[face] - [0, 15, 90], axis=1) < 115]; ear = (np.abs(I.mean[face][:, 0]) > 70) & (I.mean[face][:, 2] < 45); face = face[~ear & (I.mean[face][:, 1] > -100)]
    A = np.zeros(len(I.mean)); f = T; a = np.linalg.norm(np.cross(I.mean[f[:, 1]] - I.mean[f[:, 0]], I.mean[f[:, 2]] - I.mean[f[:, 0]]), axis=1) / 6
    for k in range(3): np.add.at(A, f[:, k], a)
    A = np.sqrt(A[face] / A[face].mean()); A = np.clip(A, .3, 2)
    lm = marks_today(h); li = np.array([wing(I, k) if k in (31, 35) else I.lm[k] for k in lm]); lp = np.array([lm[k] for k in lm]); lw = np.array([{30: 1.2, 8: .8, 27: .6}.get(k, 1.) for k in lm])
    eye = [np.arange(21451, 22221), np.arange(23021, 23791)]; ec = np.array([I.mean[e].mean(0) for e in eye]); eI = np.array([I.I[:, e].mean(1) for e in eye])      # the middle of the balls
    w, s, R, t = mu.copy(), 1., np.eye(3), -ec.mean(0); K = 9
    for it in range(rounds):
        V = I.shape(w); X = V @ R.T * s + t; nx = normals(X, T)[face]; x = X[face]; d, j = tree.query(x, k=K)
        ok = np.einsum('ijk,ik->ij', Nq[j], nx) > .55; d2 = np.where(ok, d, 1e3); b = np.argmin(d2, 1); r = np.arange(len(x)); dist = d2[r, b]; c = Q[j[r, b]]; n = Nq[j[r, b]]
        far = 14 if it < 5 else 8; good = dist < far; wt = A * good * (1 / (1 + (dist / 4) ** 2)) * (.35 if it < 2 else 1.)
        def rows(idx, dirs, target, ww):                                # one equation for each point and direction: dirs . (s R (m + I w) + t - target) = 0, with small turns
            y = X[idx] - t; B = np.einsum('ij,kij->ik', dirs @ R * s, I.I[:, idx].reshape(100, -1, 3)); rot = np.cross(y, dirs); one = np.concatenate([B, rot, dirs, np.einsum('ij,ij->i', dirs, y)[:, None]], 1); return one * ww[:, None], np.einsum('ij,ij->i', dirs, target - X[idx]) * ww
        g = 26 / np.sqrt(good.sum()); M, y = [], []; a, b2 = rows(face, n, c, wt * g); M.append(a); y.append(b2)
        for ax in range(3): e = np.tile(np.eye(3)[ax], (len(li), 1)); a, b2 = rows(li, e, lp, lw * (4. if it < 5 else 2.2)); M.append(a); y.append(b2)
        yb = (ec + np.einsum('k,ikj->ij', w, eI)) @ R.T * s; tg = (h.eyes - h.o) * 1000
        for i in range(2):
            for ax in range(3): e = np.eye(3)[ax]; M.append(3. * np.concatenate([eI[i] @ (e @ R * s), np.cross(yb[i], e), e, [e @ yb[i]]])[None]); y.append(3. * np.array([tg[i][ax] - yb[i][ax] - t[ax]]))
        M, y = np.concatenate(M), np.concatenate(y); D = np.concatenate([stiff, [90, 260, 260], [.05] * 3, [200]]); cur = np.concatenate([w - mu, [np.arctan2(R[2, 1], R[2, 2]), 0, 0], [0] * 3, [s - 1]])      # held near the middle of all faces, upright, and of true size
        z = np.linalg.solve(M.T @ M + np.diag(D ** 2) * .5, M.T @ y - np.diag(D ** 2) @ cur * .5); w = np.clip(w + z[:100], -limit, limit); a = z[100:103]; th = np.linalg.norm(a) + 1e-12; k = a / th; Kx = np.array([[0, -k[2], k[1]], [k[2], 0, -k[0]], [-k[1], k[0], 0]]); R = (np.eye(3) + np.sin(th) * Kx + (1 - np.cos(th)) * Kx @ Kx) @ R; t = t + z[103:106]; s = s * (1 + z[106])
    e = np.abs(np.einsum('ij,ij->i', n, c - X[face]))[good]
    if say: print(f'{h.name}: scale {s:.3f}, nod {np.degrees(np.arctan2(R[2, 1], R[2, 2])):.1f} deg, |w| {np.sqrt((w ** 2).mean()):.2f} max {np.abs(w).max():.2f}, off the surface {e.mean():.2f} mm (95 %: {np.percentile(e, 95):.1f}), marks', {k: round(float(np.linalg.norm(X[i] - p)), 1) for i, (k, p) in zip(li, lm.items())})
    return dict(w=w, s=s, R=R, t=t, rms=np.sqrt((e ** 2).mean()))


def place(I, f, V=None): return (I.shape(f['w']) if V is None else V) @ f['R'].T * f['s'] + f['t']


if __name__ == '__main__':
    I = Ict(); os.makedirs(TALLER + '/id', exist_ok=True)
    for n in sys.argv[1].split(','): np.savez(f'{TALLER}/id/{n}.npz', **fit(I, Hoy(n), *(float(x) for x in sys.argv[2:3])))
