"""Monipodio's shoes, 1613: cordovan never blacked again, made for feet wider than any last and swollen at the joint of the great toe, and worn as slippers: the back trodden flat under the heel, which comes out bare behind. The last is that of zapatos.py, longer and wider.
  python zapatos1613.py <folder of drapes> <garment already made for the same body>      writes <folder>/monipodio_zapatos"""
import sys, inspect, numpy as np, zapatos as z
from corte import anillo_pierna, suave
z.L = .318; G = dict(z.__dict__); exec(inspect.getsource(z.piel), G)      # the leather as it was before anybody trod on it keeps its own opening
DE_ANTES, PIEL, CONTORNO, BOCA = z.partes, G['piel'], z.contorno, z.boca
z.ancho = lambda x: np.interp(x, [0, .02, .06, .12, .22, .36, .50, .62, .72, .82, .90, .95, .98, 1], [.004, .0155, .0260, .0330, .0365, .0365, .0420, .0520, .0560, .0550, .0490, .0420, .0350, .0270])


def contorno(n):
    s, q, g = CONTORNO(n); return s, q - .0095 * np.exp(-((s / z.L - .70) / .075) ** 2) * suave(.0, -.03, q) + .0045 * np.exp(-((s / z.L - .80) / .08) ** 2) * suave(0, .03, q), g      # the joints: of the great toe, and less of the little one


sube = lambda g: .12 + .88 * suave(.15, .31, .5 - np.abs(np.asarray(g) - .5))      # how much of the leather still stands: behind, a finger's breadth


def piel(g, s, q, t):
    """the upper cut down behind, with the creases of who bends it at every step"""
    t = np.asarray(t, float); c = sube(g); P = np.stack([PIEL(g[i:i + 1], s[i:i + 1], q[i:i + 1], t * c[i])[:, 0] for i in range(len(g))], 1)
    x = P @ z.h_ - z.H0 @ z.h_; y = P[..., 1]; fuerte = suave(.020, .040, y) * suave(.10, .06, y); r = P - z.al(np.clip(x, .045, z.L - .05), 0 * x, 0 * x + .02); r /= np.linalg.norm(r, axis=-1, keepdims=True); d = fuerte * (-.0030 * np.exp(-((x - .186) / .0060) ** 2) + .0018 * np.exp(-((x - .197) / .0065) ** 2) - .0024 * np.exp(-((x - .209) / .0060) ** 2)); return P + r * d[..., None]


def interpola(g, n=72): s, q, h = CONTORNO(n); k = np.argsort(h); return [np.interp(g, np.r_[h[k] - 1, h[k], h[k] + 1], np.tile(v[k], 3)) for v in (s, q)]


def boca(g): s, q = interpola(np.asarray(g) % 1); return piel(g, s, q, [1.])[0], *BOCA(g)[1:]


def partes(nv=0, lazo=''):
    o = [(*p[:4], 0 if p[4] == 1 else p[4], p[5]) for p in DE_ANTES(nv, 'lazo')]; X = next(p for p in o if p[5] == 'heel')[0]; d = X - z.H0; X[:, 1] += np.where(X[:, 1] < .004, .0075 * suave(.045, .0, d @ z.h_) * suave(-.015, .03, d @ z.o_), 0)      # the heel worn away at its outer corner, as who walks with the feet apart
    n = (30, 14, 8)[nv]; cen = z.al(np.array(.05), np.array(0.), np.array(.05))
    # the heel of the foot, bare: the shape the shoe had when its back stood, a little smaller, and the ankle above it
    a = np.linspace(-1, 1, n); g = (a * .27) % 1; s, q = interpola(g); F = PIEL(g, s, q, ((.06, .16, .30, .48, .68, .86, 1.), (.06, .35, .7, 1.), (.06, .5, 1.))[nv]); r = F - z.al(np.clip(s, .05, .2), 0 * q, 0 * s); r[..., 1] = 0; r /= np.linalg.norm(r, axis=-1, keepdims=True) + 1e-9; F = F - r * .0042
    b = np.linspace(0, 2 * np.pi, (20, 10, 6)[nv], endpoint=False); o.append((*z.fuera(z.tela(F), cen), 1, 'heel of the foot')); o.append((*z.fuera(z.tela(np.stack([anillo_pierna(np.full(len(b), y), b, d) for y, d in (((.044, -.002), (.066, -.001), (.084, .0004), (.100, .001), (.125, .001), (.170, .001)), ((.044, -.002), (.090, .001), (.170, .001)), ((.044, -.002), (.15, .001)))[nv]]), True), z.al(np.array(.068), np.array(0.), np.array(.1))), 1, 'ankle'))
    if nv < 2:      # the trodden back: it lies on the sole under the heel, creased
        b = np.linspace(-1, 1, n); g = (b * .17) % 1; s, q = interpola(g); E0 = piel(g, s, q, [1.])[0]; m = z.al(np.full(n, .055), q * .25, 0 * s + .031); v = np.linspace(0, 1, 5 if nv == 0 else 3)[:, None]; R = E0 + (m - E0) * (v[..., None] * .60 - .14 * np.sin(np.pi * np.clip(v[..., None] * 1.8, 0, 1))); R[..., 1] = E0[:, 1] - .004 * v + (.0022 * np.sin(b * 23 + 5 * v) + .0062) * np.sin(np.pi * np.clip(v * 1.4, 0, 1)); X, N, T, U = z.tela(R)
        if N[:, 1].sum() < 0: N, T = -N, T[:, ::-1]
        o.append((X, N, T, U, 0, 'trodden back'))
    return o


if __name__ == '__main__':
    PESA = z.pesa; z.contorno, z.piel, z.boca, z.partes = contorno, piel, boca, partes; z.pesa = lambda X, que, n, l, nom='': PESA(X, 2 if nom in ('heel of the foot', 'ankle') else que, n, l, nom)
    z.fichero('monipodio_zapatos', sys.argv[1], '', [dict(tela='cuero', color='4a3323', relieve=.55, brillo=.62), dict(tela='cuero', color='86583f', relieve=.12, brillo=.55), dict(tela='cuero', color='32241a', relieve=.5)], sys.argv[2])
