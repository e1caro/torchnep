# The brush: turns a render into paint on canvas, stroke by stroke, from the broadest brush to the finest. numpy, scipy and Pillow only.
#   python pinta.py in.png out.png [size=1024] [seed=1] [finest=1.5] [crackle=1] [warm=1]
# Strokes follow the forms (they run along the edges, not across), each is a few bristles of slightly different colour, and paint laid later stands higher:
# that relief, the weave of the cloth and the cracks of three centuries are then lit from the upper left.
import sys, math
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter as G, map_coordinates, zoom


def field(L, s):
    """Direction of the strokes: along the edges, smoothed so that flat places take it from their neighbours."""
    gx, gy = G(L, s, (0, 1)), G(L, s, (1, 0))
    a, b, c = G(gx * gx, s * 2.5), G(gy * gy, s * 2.5), G(gx * gy, s * 2.5)
    return .5 * np.arctan2(2 * c, a - b) + math.pi / 2


def paint(img, seed=1, finest=1.5, k=1.):
    """img: (h, w, 3) in 0..1. Returns the painted picture and its relief."""
    rng = np.random.default_rng(seed)
    h, w = img.shape[:2]
    ground = np.array([.20, .13, .085])                                                     # the red-brown priming of Seville
    can = Image.new('RGB', (w, h), tuple(int(v * 255) for v in ground))
    hgt = Image.new('F', (w, h), 0.)
    dc, dh = ImageDraw.Draw(can), ImageDraw.Draw(hgt)
    top = h / 34
    R = [top]
    while R[-1] > finest * 1.6:
        R.append(R[-1] * .52)
    R[-1] = finest
    n = 0
    for li, r in enumerate(R):
        ref = np.stack([G(img[..., c], r * .42) for c in range(3)], -1)
        L = ref @ [.3, .59, .11]
        A = field(np.sqrt(L + 1e-4), max(1.2, r * .55))
        cur = np.asarray(can, np.float32) / 255
        d = np.abs(np.sqrt(cur) - np.sqrt(ref)).sum(-1)
        d = G(d, r * .5)
        step = max(1.5, r * (.95 if li else .8))
        yy, xx = np.mgrid[step / 2:h:step, step / 2:w:step]
        P = np.stack([xx.ravel(), yy.ravel()], 1) + rng.uniform(-.5, .5, (xx.size, 2)) * step
        P = np.clip(P, 0, [w - 1, h - 1])
        q = d[P[:, 1].astype(int), P[:, 0].astype(int)]
        P = P[q > (0 if li == 0 else (.055, .050, .044, .040, .036, .034, .034)[min(li - 1, 6)] / k)]
        P = P[rng.permutation(len(P))]
        n += len(P)
        lim = 5.5 if li < 2 else 7
        for x, y in P:
            c0 = ref[int(y), int(x)]
            pts, px, py, a0 = [(x, y)], x, y, None
            for i in range(int(rng.integers(3, 7))):
                a = A[int(py), int(px)]
                if a0 is not None and math.cos(a - a0) < 0:
                    a += math.pi
                a0 = a
                px, py = px + math.cos(a) * r * lim / 6, py + math.sin(a) * r * lim / 6
                if not (0 <= px < w and 0 <= py < h) or np.abs(ref[int(py), int(px)] - c0).sum() > .16 + .5 * c0.sum() * .2:
                    break
                pts.append((px, py))
            if len(pts) < 2:
                pts.append((x + math.cos(A[int(y), int(x)]) * r * .5, y + math.sin(A[int(y), int(x)]) * r * .5))
            j = 1 + rng.normal(0, .035)
            col = c0 * j + rng.normal(0, .006, 3)
            m = 1 if r < 4 else 4 if r < 12 else 7
            a = A[int(y), int(x)]
            nx, ny = -math.sin(a), math.cos(a)
            z = li * .5 + rng.uniform(0, 1.)
            wd = max(1, int(round(r * .95)))
            if m > 1:
                dc.line(pts, fill=tuple(int(max(0, min(1, v)) * 255) for v in col), width=wd, joint='curve')
                dh.line(pts, fill=z, width=wd, joint='curve')
            for b in range(m):
                o = ((b + .5) / m - .5) * r if m > 1 else 0
                e = 1 + rng.normal(0, .055) if m > 1 else 1
                Q = [(p + nx * o, s + ny * o) for p, s in pts]
                dc.line(Q, fill=tuple(int(max(0, min(1, v * e)) * 255) for v in col), width=max(1, int(round(r / m * (1.1 if m > 1 else 1)))), joint='curve')
                dh.line(Q, fill=z + (rng.uniform(-.5, .5) if m > 1 else 0), width=max(1, int(round(r / m))))
    print('strokes', n, flush=True)
    return np.asarray(can, np.float32) / 255, G(np.asarray(hgt, np.float32), .7)


def cracks(h, w, rng, cell=17):
    """The net of cracks of old paint: borders between cells, broken here and there."""
    from scipy.spatial import cKDTree
    n = int(h * w / cell ** 2)
    P = rng.uniform(0, 1, (n, 2)) * [h, w]
    yy, xx = np.mgrid[0:h, 0:w]
    wob = np.stack([G(rng.normal(0, 1, (h, w)), 5) * 40, G(rng.normal(0, 1, (h, w)), 5) * 40], -1)
    d, _ = cKDTree(P).query(np.stack([yy, xx], -1) + wob, k=2)
    e = d[..., 1] - d[..., 0]
    m = G(rng.normal(0, 1, (h, w)), 40); m = m / m.std()
    return np.clip(1 - e / 1.1, 0, 1) * np.clip(.35 + m * .5, 0, 1)


def finish(p, z, seed=1, crackle=1., warm=1., weave=1., relief=1.):
    rng = np.random.default_rng(seed + 9)
    h, w = p.shape[:2]
    yy, xx = np.mgrid[0:h, 0:w]
    t = 2 * math.pi / 3.1
    cloth = (np.sin(xx * t) * (np.sin(yy * t * .5) > 0) + np.sin(yy * t) * (np.sin(xx * t * .5) > 0)) * .5
    H = z * .34 * relief + cloth * .10 * weave
    gx, gy = np.gradient(H)[1], np.gradient(H)[0]
    s = np.clip(1 - (gx + gy) * .42, .72, 1.35)
    L = p @ [.3, .59, .11]
    q = p * (1 + (s - 1) * (.35 + .65 * np.clip(L * 2, 0, 1)))[..., None]
    if crackle:
        c = cracks(h, w, rng) * crackle * np.clip(L * 2.2, .12, 1) * .24
        q *= (1 - c)[..., None]
        H = H - cracks(h, w, np.random.default_rng(seed + 9)) * .5
    v = np.array([1.02, .985, .90])                                                          # old varnish
    q = q * (1 + (v - 1) * warm)
    q *= (1 + .05 * (G(rng.normal(0, 1, (h, w)), 60) * 60))[..., None]
    gx, gy = np.gradient(G(H, .6))[1], np.gradient(G(H, .6))[0]
    N = np.stack([-gx * .8, gy * .8, np.ones_like(gx)], -1)
    N /= np.linalg.norm(N, axis=-1, keepdims=True)
    return np.clip(q, 0, 1), N * .5 + .5


if __name__ == '__main__':
    a = sys.argv[1:]
    N = int(a[2]) if len(a) > 2 else 1024
    seed, fin = int(a[3]) if len(a) > 3 else 1, float(a[4]) if len(a) > 4 else 1.5
    im = Image.open(a[0]).convert('RGB')
    im = im.resize((int(im.width * N / im.height), N), Image.LANCZOS)
    p, z = paint(np.asarray(im, np.float32) / 255, seed, fin)
    q, n = finish(p, z, seed, float(a[5]) if len(a) > 5 else 1., float(a[6]) if len(a) > 6 else 1.)
    Image.fromarray((q * 255).astype(np.uint8)).save(a[1])
