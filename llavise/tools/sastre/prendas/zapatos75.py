"""El Chiflo's shoes, 1975: square toe, stacked heel, one broad strap with a brass buckle over the instep; and the socks, that show when a wide trouser leg swings. The last is that of zapatos.py; what tied those shoes is left out.
  python zapatos75.py <folder of drapes> <garment already made for the same body>      writes <folder>/chiflo_zapatos"""
import sys, numpy as np, zapatos as z
from corte import anillo_pierna, suave
DE_ANTES, PESA = z.partes, z.pesa


def partes(nv=0, lazo=''):
    o = [q for q in DE_ANTES(nv, 'roseta') if q[5] not in ('rosette', 'bow', 'end', 'knot')]
    y = (np.r_[.42, .36, .30, .25, .205, .165, .135, .110, .085, .060], np.r_[.42, .30, .20, .13, .085, .060], np.r_[.40, .20, .06])[nv]; b = np.linspace(0, 2 * np.pi, (18, 10, 6)[nv], endpoint=False); o.append((*z.fuera(z.tela(np.stack([anillo_pierna(np.full(len(b), q), b, .0006 + .0012 * suave(.10, .16, q)) for q in y]), True), z.al(np.array(.068), np.array(0.), np.array(.2))), 1, 'sock'))
    if nv < 2:      # the buckle lies on the strap, to the outside of the middle
        X, N, *_ = next(q for q in o if q[5] == 'straps'); F = X.reshape(5 if len(X) % 5 == 0 else 1, -1, 3); M = N.reshape(F.shape); nu = F.shape[1]; w = np.linspace(-1, 1, nu); k = np.abs(w - (-.30 if F[0, 0, 0] < F[0, -1, 0] else .30) * -1).argmin(); p = F[2, k]; n = M[2, k] / np.linalg.norm(M[2, k]); a = F[2, min(k + 1, nu - 1)] - F[2, k - 1]; a -= n * (a @ n); a /= np.linalg.norm(a); c = np.cross(n, a); q = np.array([(-1, -1), (1, -1), (1, 1), (-1, 1)], float); A, B = q * [.0135, .0165], q * [.0090, .0120]; f = lambda Q, h: p + Q[:, :1] * a + Q[:, 1:] * c + n * h; j = np.arange(4); g = (j + 1) % 4; d = q[:, :1] * a + q[:, 1:] * c; d /= np.linalg.norm(d, axis=1, keepdims=True)
        X = np.vstack([f(A, .0050), f(B, .0050), f(A, .0050), f(A, .0004)]); N = np.vstack([n + .35 * d, n - .35 * d, d, d]); N /= np.linalg.norm(N, axis=1, keepdims=True); T = np.vstack([np.c_[j, g, g + 4], np.c_[j, g + 4, j + 4], np.c_[j + 8, g + 8, g + 12], np.c_[j + 8, g + 12, j + 12]]); e = np.cross(X[T[:, 1]] - X[T[:, 0]], X[T[:, 2]] - X[T[:, 0]]); m = (e * N[T].sum(1)).sum(1) < 0; T[m] = T[m][:, ::-1]; o.append((X, N, T, X[:, :2], 4, 'buckle'))
    return o


def pesa(X, que, n, l, nom=''):
    if nom != 'sock': return PESA(X, 1 if que == 4 else que, n, l, nom)
    b = np.round(255 * suave(.075, .165, X[:, 1])).astype(int); return np.c_[np.full(len(X), n[l + '_Foot']), np.where(b > 0, n[l + '_Calf'], 0), 0 * b, 0 * b], np.c_[255 - b, b, 0 * b, 0 * b]



if __name__ == '__main__':
    z.partes, z.pesa = partes, pesa; import inspect; f = inspect.getsource(z.fichero).replace('por = {0: 0, 1: 1, 3: 2}', 'por = {0: 0, 1: 1, 3: 2, 4: 3}'); exec(f, z.__dict__)
    z.fichero('chiflo_zapatos', sys.argv[1], '', [dict(tela='cuero', color='6b3518', relieve=.30, brillo=.36), dict(tela='canale', color='8a5a22'), dict(tela='cuero', color='2c1c12', relieve=.5), dict(tela='cuero', color='b98a35', relieve=.05, metal=.9, brillo=.34)], sys.argv[2])
