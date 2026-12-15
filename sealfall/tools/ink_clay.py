"""Draw the grey clay models the painter follows for the manta ray (seen from above) and the legless wyrm (two poses).

  python ink_clay.py OUT     writes OUT/t_ray_alt/clay.png, OUT/s_wyrm/clay.png and OUT/s_wyrm_alt/clay.png
"""
import sys
import numpy as np
from PIL import Image, ImageFilter
W, H = 800, 1120
def rot(a, b, c):
    a, b, c = np.radians([a, b, c])
    X = np.array([[1, 0, 0], [0, np.cos(a), -np.sin(a)], [0, np.sin(a), np.cos(a)]])
    Y = np.array([[np.cos(b), 0, np.sin(b)], [0, 1, 0], [-np.sin(b), 0, np.cos(b)]])
    Z = np.array([[np.cos(c), -np.sin(c), 0], [np.sin(c), np.cos(c), 0], [0, 0, 1]])
    return Z @ Y @ X
def draw(P, N, C, size, at, cam=6.0):
    f = cam / (cam - P[:, 2]); x = (at[0] + P[:, 0] * f * size).astype(int); y = (at[1] + P[:, 1] * f * size).astype(int)
    k = (x >= 0) & (x < W - 1) & (y >= 0) & (y < H - 1); P, N, C, x, y = P[k], N[k], C[k], x[k], y[k]
    L = np.array([-.5, -.65, .58]); s = np.clip(N @ L, 0, 1) * .75 + .22
    col = (s * C)[:, None] * np.array([1, .99, .97]); o = np.argsort(P[:, 2]); g = np.full((H, W, 3), .86); m = np.zeros((H, W), bool)
    for dx in (0, 1):
        for dy in (0, 1): g[y[o] + dy, x[o] + dx] = col[o]
    return Image.fromarray((np.clip(g, 0, 1) * 255).astype(np.uint8)).filter(ImageFilter.MedianFilter(3))
def mesh(f, a, b):
    A, B = np.meshgrid(a, b, indexing="ij"); P = f(A, B); d = np.gradient(P, axis=0); e = np.gradient(P, axis=1); n = np.cross(d, e); n /= np.linalg.norm(n, axis=2, keepdims=True) + 1e-9
    return P.reshape(-1, 3), n.reshape(-1, 3)
def tube(path, rad, n=1400, m=260, flat=1.0):
    t = np.linspace(0, 1, n); c = spline(path, t); r = np.interp(t, *zip(*rad)); T = np.gradient(c, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True)
    U = np.cross(T, [0, 0, 1.0]); U /= np.linalg.norm(U, axis=1, keepdims=True) + 1e-9; V = np.cross(U, T); a = np.linspace(0, 2 * np.pi, m)
    N = (np.cos(a)[None, :, None] * U[:, None] + np.sin(a)[None, :, None] * V[:, None]); P = c[:, None] + N * r[:, None, None]
    return P.reshape(-1, 3), N.reshape(-1, 3)
def spline(p, t):
    p = np.array(p, float); p = np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]]); k = np.clip(t * (len(p) - 3), 0, len(p) - 3 - 1e-6); i = k.astype(int); u = (k - i)[:, None]
    a, b, c, d = p[i], p[i + 1], p[i + 2], p[i + 3]; return .5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u ** 2 + (3 * b - a - 3 * c + d) * u ** 3)
def join(L):
    return np.vstack([q[0] for q in L]), np.vstack([q[1] for q in L]), np.concatenate([np.full(len(q[0]), q[2]) for q in L])
def manta(R, size, at):
    s = [0, .12, .25, .45, .65, .85, 1.0]; front = [-.50, -.49, -.43, -.30, -.14, .06, .30]; back = [.52, .46, .36, .27, .25, .27, .31]
    def f(A, B):
        q = np.abs(A); a = np.interp(q, s, front); b = np.interp(q, s, back); x = a + (b - a) * B
        h = (.15 * np.exp(-(q / .2) ** 2) + .045 * (1 - q)) * np.sin(np.pi * np.clip(B, 0, 1)) ** .6
        return np.stack([A * 1.12, x, h + .34 * q ** 2.2], 2)
    P, N = mesh(f, np.linspace(-1, 1, 1500), np.linspace(0, 1, 900)); N *= np.sign(N[:, 2:3]); L = [(P, N, .62)]
    for k in (-1, 1): L.append((*tube([(k * .13, -.36, .03), (k * .165, -.48, .03), (k * .17, -.58, .02), (k * .135, -.68, .0)], [(0, .075), (.5, .062), (.85, .04), (1, .012)], 600, 120), .66))
    L.append((*tube([(0, .46, .04), (.03, .8, .05), (-.05, 1.15, .1), (.06, 1.5, .12)], [(0, .035), (.3, .016), (1, .004)], 1500, 60), .55))
    P, N, C = join(L); return draw(P @ R.T, N @ R.T, C, size, at)
def wyrm(path, size, at, head, r=.17, far=0.0):
    """head: direction of the snout in the picture plane"""
    L = [(*tube(path, [(0, .004), (.15, r * .4), (.45, r), (.8, r * .85), (.95, r * .66), (1, r * .7)], 5000, 420), .8)]
    e = np.array(path[-1], float); d = np.array(head, float); d /= np.linalg.norm(d); up = np.array([d[1], -d[0], 0]); up = up / np.linalg.norm(up); up = up if up[1] < 0 else -up
    L.append((*tube([e - d * .06, e + d * .10 + up * .03, e + d * .28 + up * .05, e + d * .47 + up * .04], [(0, r * .72), (.3, r * .92), (.65, r * .55), (1, r * .28)], 700, 300), .85))
    L.append((*tube([e + d * .03 - up * .07, e + d * .18 - up * .14, e + d * .38 - up * .20], [(0, r * .5), (.6, r * .33), (1, r * .16)], 600, 240), .75))
    side = np.cross(d, up)
    for k in (-1, 1): L.append((*tube([e + d * (.05 + far * k) + up * .11 + side * k * .06, e - d * (.10 - 1.6 * far * k) + up * .24 + side * k * .13, e - d * (.32 - 2.4 * far * k) + up * .31 + side * k * .16, e - d * (.48 - 3 * far * k) + up * .42 + side * k * .15], [(0, .042), (.5, .028), (1, .004)], 700, 100), .5))
    P, N, C = join(L); return draw(P, N, C, size, at)
if len(sys.argv) < 2 or sys.argv[1].startswith("-"): sys.exit(__doc__)
O = sys.argv[1]
manta(rot(28, -14, 24), 345, (425, 470)).save(O + "/t_ray_alt/clay.png")
wyrm([(.75, 1.25, -.9), (-.1, 1.15, -.7), (-.75, .85, -.4), (-.45, .42, -.1), (.35, .40, .1), (.78, .05, .1), (.45, -.38, 0), (-.2, -.42, .05), (-.55, -.72, .2), (-.28, -1.02, .35)], 370, (385, 600), (1, .22, .35), far=.07).save(O + "/s_wyrm/clay.png")
wyrm([(.2, -1.28, -2.6), (.85, -1.05, -2.1), (.7, -.62, -1.5), (-.1, -.58, -1.0), (-.8, -.25, -.6), (-.62, .35, -.1), (.1, .62, .3), (.62, .42, .6), (.50, 0, .9), (.12, -.1, 1.15)], 410, (410, 590), (-.8, .5, .6), .19).save(O + "/s_wyrm_alt/clay.png")
