"""Step 5: the hair of the people of the street. Their haircuts of before (Microsoft Rocketbox, MIT) were half shell, grown into the old head, and half strips: the shell is cut out of the old head by its colour, both go over to the new skull,
stay clear of it, and share one picture (shell above, strips below), dyed to what calle.py says.
    python -B pelucas.py f1,m0,...   -> <workshop>/sal/<name>.pelo.*.bin, <name>.pelo.json, piel/<name>/pelo.png (1024 x 2048); empaca.mjs takes them if they are there"""
import sys
from scipy import ndimage as nd
from scipy.sparse import coo_matrix, diags
from scipy.sparse.linalg import splu
from scipy.spatial import cKDTree
from acaba import Persona, unit
from amolda import nearest
from comun import *
from gente import GENTE as QUIEN
from piel_foto import lin, srgb
from vuelca import before, dressed

FLEQUILLO = {'f4', 'f6', 'f12'}      # hair down to the brows
RIZO = {'f11', 'm0', 'm1', 'm4', 'murillo', 'irving', 'carmen', 'rocio', 'rodrigo', 'grumete'}      # curls: no even shine
CALVOS = {'m6', 'm9', 'm10', 'm14'}      # what they have left is painted
OUT = TALLER + '/sal'


def mask(h, name):
    """Where the old picture shows hair: 0..1, 1024 x 1024."""
    c = lin(np.asarray(Image.open(h.dir + '/head_c.png').convert('RGB').resize((1024, 1024), Image.LANCZOS)) / 255.); S = 1024; v, u = (np.mgrid[:S, :S] + .5) / S; bg = c.max(2) < 3e-4; bg = nd.binary_opening(bg, iterations=3); near = nd.distance_transform_edt(bg, return_distances=False, return_indices=True); c = c[tuple(near)]
    l = np.log(c + .004); g = lambda x, s: nd.gaussian_filter(x, s); L = l.mean(2); f = np.stack([g(L, 1.6), g(l[..., 0] - l[..., 1], 2.5), g(l[..., 1] - l[..., 2], 2.5), np.sqrt(np.maximum(g(L ** 2, 5) - g(L, 5) ** 2, 1e-6))], -1)
    e = lambda x, y, a, b: np.hypot((u - x) / a, (v - y) / b); hair = (v < .09) & (v > .015) & ~bg; skin = ((e(.49, .235, .05, .022) < 1) & (name not in FLEQUILLO)) | (e(.415, .335, .03, .03) < 1) | (e(.565, .335, .03, .03) < 1) | (e(.49, .52, .10, .03) < 1)
    m1, m0 = f[hair].mean(0), f[skin].mean(0); C = np.cov(f[hair].T) + np.cov(f[skin].T) + np.eye(4) * 2e-3; w = np.linalg.solve(C, m1 - m0); s = f @ w; a, b = s[skin].mean(), s[hair].mean(); sep = (b - a) / (s[hair].std() + s[skin].std()); p = (s - a) / (b - a)
    x = np.abs(u - .49); face = (v > (.32 if name in FLEQUILLO else .245)) & (x < .125 + .06 * step(.30, .36, v)) & (v < .60); low = (v > .50 + .05 * step(.2, .4, x)) & ~((v > .66) & (u > .30)); ear = (e(.245, .36, .036, .065) < 1) | (e(.745, .36, .036, .065) < 1); eye = (v > .6) & (u < .36)
    p = p + .35 * step(.13, .05, v); p[ear] -= .25; p[face | low | eye] = 0; q = step(.42, .66, g(p, 1.2)); q[face | low | eye] = 0; q *= np.where(v > .6, nd.gaussian_filter(nd.binary_opening((q > .4) & ~bg, iterations=7) * 1., 1.5), 1); big = nd.label(q > .4)[0]; n = np.bincount(big.ravel()); q *= (n[big] > 900) | (big == 0); hole = nd.label(q < .4)[0]; n = np.bincount(hole.ravel()); hole = (hole > 0) & (n[hole] < 7000) & ~(low | eye); q = np.maximum(q, nd.gaussian_filter(nd.binary_dilation(hole, iterations=4) * 1., 1.5) * (nd.binary_dilation(hole, iterations=7))); c = c[tuple(nd.distance_transform_edt(nd.binary_dilation(hole, iterations=6), return_distances=False, return_indices=True))]; return c, q, sep


def skull(p):
    T = np.concatenate([p.parts['face'], p.parts['head']]); return p.fP, T


def weld(P): return np.unique(np.round(P * 40).astype(int), axis=0, return_inverse=True)[1].ravel()


def carry(p, X, h):
    """From the old head to the new one: a stretch of the whole (from face and ears, where the old skin was bare) and what is left of the difference nearby. -> function of points in mm"""
    z = p.z; t = z['ft'][:, None]; old = X[z['fa']] * (1 - t) + X[z['fb']] * t; k = np.unique(z['fina_face']); q = old[k]; T = h.tri[h.skin[h.tri].all(1)]; n, _, _ = nearest(h.pos, T, q); k = k[(np.linalg.norm(n - q, axis=1) < 1.2) & (q[:, 1] > -95) & (q[:, 1] < 48) & (q[:, 2] > -100)]
    a, d = old[k], p.fP[k] - old[k]; m = a.mean(0); A = np.c_[(a - m) / 60, np.ones(len(a))]; R = np.diag([len(a) * .02] * 3 + [0]); B = np.linalg.solve(A.T @ A + R, A.T @ d); f = lambda Q: np.c_[(Q - m) / 60, np.ones(len(Q))] @ B; r = d - f(a); tr = cKDTree(a)
    def go(Q): e, j = tr.query(Q, k=24); w = np.exp(-(e / 14) ** 2); return Q + f(Q) + (r[j] * w[..., None]).sum(1) / (w.sum(1) + .8)[:, None]
    return go


def lie(c, a):
    """Which way the hair runs in a picture (unit vectors, sign free), and a noise combed that way."""
    l = np.log(c.mean(2) + .003); l = l - nd.gaussian_filter(l, 12); x, y = nd.gaussian_filter(l, 1.3, order=(0, 1)), nd.gaussian_filter(l, 1.3, order=(1, 0)); w = (nd.gaussian_filter(a, 1.5) > .5) * 1.; g = lambda q: nd.gaussian_filter(q * w, 11) + 1e-3 * nd.gaussian_filter(q * w, 45); xx, yy, xy = g(x * x), g(y * y), g(x * y); th = .5 * np.arctan2(2 * xy, xx - yy) + np.pi / 2; k = nd.distance_transform_edt(xx + yy < 1e-9, return_distances=False, return_indices=True); th = th[tuple(k)]; d = np.stack([np.cos(th), np.sin(th)], -1)
    S = len(c); r = np.random.default_rng(3).random((S, S)); r = nd.gaussian_filter(r, .7); n = r.copy(); Y, X = np.mgrid[:S, :S].astype(float)
    for e in (1, -1):
        px, py, o = X.copy(), Y.copy(), d * e
        for i in range(16):
            px += o[..., 0]; py += o[..., 1]; iy, ix = np.clip(py.round().astype(int), 0, S - 1), np.clip(px.round().astype(int), 0, S - 1); q = d[iy, ix]; o = q * np.where((q * o).sum(-1) < 0, -1, 1)[..., None]; n += r[iy, ix]
    m = nd.gaussian_filter(n, 12); n = n - m; return d, np.clip(.5 + n / (4 * n.std()), 0, 1)


def along(P, T, uv, d):
    """That direction at every point of the mesh, in space: the mean of the triangles round it as a line without a sense, evened out, then all turned to run on from one another (two neighbours against each other would leave a bright seam)."""
    from scipy.sparse.csgraph import breadth_first_order, connected_components, minimum_spanning_tree
    S = len(d); m = uv[T].mean(1); q = d[np.clip((m[:, 1] * S).astype(int), 0, S - 1), np.clip((m[:, 0] * S).astype(int), 0, S - 1)]; e1, e2 = P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]; a, b = uv[T[:, 1]] - uv[T[:, 0]], uv[T[:, 2]] - uv[T[:, 0]]; D = a[:, 0] * b[:, 1] - a[:, 1] * b[:, 0]; D = np.where(np.abs(D) < 1e-9, 1e-9, D); du = (e1 * b[:, 1:] - e2 * a[:, 1:]) / D[:, None]; dv = (e2 * a[:, :1] - e1 * b[:, :1]) / D[:, None]; t = unit(du * q[:, :1] + dv * q[:, 1:])
    w = weld(P); W = w[T]; n = w.max() + 1; ar = np.linalg.norm(np.cross(e1, e2), axis=1) + 1e-3; O = np.zeros((n, 3, 3)); [np.add.at(O, W[:, i], t[:, :, None] * t[:, None] * ar[:, None, None]) for i in range(3)]; E = np.unique(np.sort(np.concatenate([W[:, [0, 1]], W[:, [1, 2]], W[:, [2, 0]]]), 1), axis=0); E = E[E[:, 0] != E[:, 1]]; A = coo_matrix((np.ones(2 * len(E)), (np.r_[E[:, 0], E[:, 1]], np.r_[E[:, 1], E[:, 0]])), (n, n)).tocsr(); k = np.maximum(np.asarray(A.sum(1)).ravel(), 1)[:, None]; O = O.reshape(n, 9)
    for _ in range(3): O = .5 * O + .5 * (A @ O) / k
    v = np.linalg.eigh(O.reshape(n, 3, 3))[1][..., 2]; X = np.zeros((n, 3)); X[w] = P; flow = unit(X - [0, 100, -95]) + [0, -.7, 0]; dot = (v[E[:, 0]] * v[E[:, 1]]).sum(1); R = minimum_spanning_tree(coo_matrix((1.001 - np.abs(dot), (E[:, 0], E[:, 1])), (n, n)).tocsr()); R = R + R.T; c = connected_components(R, directed=False)[1]
    for r in np.unique(c, return_index=True)[1]:
        o, pre = breadth_first_order(R, r, directed=False)
        for i in o[1:]:
            if v[i] @ v[pre[i]] < 0: v[i] = -v[i]
        if (v[o] * flow[o]).sum() < 0: v[o] = -v[o]
    return v[w]


def lower(P, uv, T, a, p, name):
    """The edge over the brow goes down to where the painted hair begins; what hangs lower stays. P in mm."""
    xs, ys = QUIEN[name]['piel']['pelo']['linea']; HP, HT = skull(p); x = np.linspace(-xs[-1], xs[-1], 90); y = np.interp(np.abs(x), xs, ys) + 1.5; L, _, _ = nearest(HP, HT, np.c_[x, y, np.sqrt(np.maximum(95 ** 2 - x ** 2, 0)) * .8]); L = np.c_[x, y, L[:, 2]]; L, _, _ = nearest(HP, HT, L); g = np.linspace(0, 1, 9); b = np.array([(i, j, 1 - i - j) for i in g for j in g if i + j <= 1.001]); S = len(a); q = np.einsum('kc,tcd->tkd', b, P[T]).reshape(-1, 3); m = np.einsum('kc,tcd->tkd', b, uv[T]).reshape(-1, 2); v = nd.gaussian_filter(a, 4)[np.clip((m[:, 1] * S).astype(int), 0, S - 1), np.clip((m[:, 0] * S).astype(int), 0, S - 1)]; k = (np.abs(v - .5) < .12) & (q[:, 1] > 12) & (q[:, 2] > -45); q = q[k]
    if len(q) < 20: return P, 0
    n, f, _ = nearest(HP, HT, q); k = np.linalg.norm(q - n, axis=1) < 14; q = q[k]      # not where it hangs free
    if len(q) < 20: return P, 0
    e, j = cKDTree(L).query(q); D = L[j] - q; up = q[:, 1] > np.interp(np.abs(q[:, 0]), xs, ys); D *= (up & (e < 34))[:, None] * np.minimum(1, 24 / np.maximum(e, 1e-6))[:, None]; tr = cKDTree(q); e, j = tr.query(P, k=min(40, len(q))); w = np.exp(-((e - e[:, :1]) / 9) ** 2); M = (D[j] * w[..., None]).sum(1) / w.sum(1)[:, None] * step(62, 0, e[:, 0])[:, None]
    n0, f0, b0 = nearest(HP, HT, P); N0 = unit((p.fN[HT[f0]] * b0[..., None]).sum(1)); h0 = ((P - n0) * N0).sum(1); Q = P + M - N0 * np.minimum((M * N0).sum(1), 0)[:, None] * 0; n1, f1, b1 = nearest(HP, HT, Q); N1 = unit((p.fN[HT[f1]] * b1[..., None]).sum(1)); h1 = ((Q - n1) * N1).sum(1); s_ = step(.5, 6, np.linalg.norm(M, axis=1)); return Q + N1 * ((h0 - h1) * s_)[:, None], np.linalg.norm(M, axis=1).max()


def make(I, name):
    src = QUIEN[name]['hoy'] or name; p = Persona(name, I); (name == src or QUIEN[name]['cuello'] == 'calle') and dressed(p); h = Hoy(src); X = before(I, name); c, a, sep = mask(h, src); go = carry(p, X, h); S = 1024
    at = lambda im, uv: im[np.clip((uv[:, 1] * S).astype(int), 0, S - 1), np.clip((uv[:, 0] * S).astype(int), 0, S - 1)]; T = h.tri[h.skin[h.tri].all(1)]; wide = nd.maximum_filter(a, 9); al = at(wide, h.uv); mid = at(wide, h.uv[T].mean(1)); T = T[(al[T].max(1) > .08) | (mid > .08)]; cw = weld(h.pos); co = parts(cw[T], cw.max() + 1)[cw[T[:, 0]]]; G0 = (h.pos[T].mean(1)); keep = np.ones(len(T), bool)
    for k in np.unique(co): i = co == k; g = G0[i]; m0 = g.mean(0); keep[i] = not (np.ptp(g, axis=0).max() < 35 and abs(m0[0]) < 48 and m0[1] < 25 and m0[2] > -20)      # a stud in the lip, a pearl
    T = T[keep]
    # the shell, welded, over the new skull
    u, inv = np.unique(T, return_inverse=True); T = inv.reshape(-1, 3); P = go(h.pos[u]); P, down = lower(P, h.uv[u], T, a, p, name); w = weld(h.pos[u]); W = w[T]; m = w.max() + 1; first = np.zeros(m, int); first[w[::-1]] = np.arange(len(w))[::-1]; Q = P[first]; A = at(nd.gaussian_filter(a, 6), h.uv[u])[first]; HP, HT = skull(p); hn = lambda q: (lambda n, f, b: (n, unit((p.fN[HT[f]] * b[..., None]).sum(1))))(*nearest(HP, HT, q))
    E = np.unique(np.sort(np.concatenate([W[:, [0, 1]], W[:, [1, 2]], W[:, [2, 0]]]), 1), axis=0); E = E[E[:, 0] != E[:, 1]]; M = coo_matrix((np.ones(2 * len(E)), (np.r_[E[:, 0], E[:, 1]], np.r_[E[:, 1], E[:, 0]])), (m, m)).tocsr(); L = diags(np.ones(m)) - diags(1 / np.maximum(np.asarray(M.sum(1)).ravel(), 1)) @ M; K = (L.T @ L) * 40
    first_ = Q.copy(); n, N = hn(Q); g = ((Q - n) * N).sum(1); thick0 = np.percentile(g[A > .8], [5, 50, 95]) if (A > .8).any() else (0, 0, 0); edge = A < .45; want = .4 + 1.7 * step(.3, .85, A); d = np.zeros_like(Q); wt = np.full(m, .02); to = np.zeros_like(Q)
    for i in range(20):
        q = Q + d; n, N = hn(q); g = ((q - n) * N).sum(1); near = np.linalg.norm(q - n, axis=1) < 40; low = near & (g < want); pull = edge & near & (g > want) & (g < 9)
        if i and not (low & (g < want - .3)).any(): break
        k = low | pull; to[k] = d[k] + N[k] * (want - g + .15 * low)[k][:, None]; wt[k] = np.minimum(np.maximum(wt[k], .5) * 1.7, 200); d = splu((K + diags(wt)).tocsc()).solve(wt[:, None] * to)
    Q = Q + d; n, N = hn(Q); g = ((Q - n) * N).sum(1); fix = np.maximum(.3 - g, 0) * (np.linalg.norm(Q - n, axis=1) < 40); Q += N * fix[:, None]; nr = np.zeros((m, 3)); G = np.cross(Q[W[:, 1]] - Q[W[:, 0]], Q[W[:, 2]] - Q[W[:, 0]]); [np.add.at(nr, W[:, i], G) for i in range(3)]; nr = unit(nr); nr = unit(nr + N * 2.5 * step(.95, .35, A)[:, None])      # at its edge the shell takes the light as the skull does
    J, Wt = h.J[u], h.W[u]; way, comb = lie(c, a); HD = [along(Q[w], T, h.uv[u], way)]; V, NV, UV, TT = [Q[w]], [nr[w]], [h.uv[u] * [1, .5]], [T]; strips = 0; rd = lambda k, t=F32: np.fromfile(f'{h.dir}/hair_{k}.bin', t); low_ = np.zeros((S, S, 4)); hebras = []
    if os.path.exists(h.dir + '/hair_pos.bin'):
        r = rd('pos').reshape(-1, 3).astype(float); t = rd('idx', np.uint32).reshape(-1, 3).astype(int); hp = (r - h.o) * 1000; hw = weld(hp); far = np.min([np.linalg.norm(hp - e, axis=1) for e in (h.eyes - h.o) * 1000], 0); comp = parts(hw[t], hw.max() + 1); lash = np.zeros(comp.max() + 1); np.maximum.at(lash, comp, far[np.unique(hw, return_index=True)[1]]); t = t[lash[comp[hw[t[:, 0]]]] > 29]      # loose bits round the eye are lashes: the new head has its own
        su, si = np.unique(t, return_inverse=True); t = si.reshape(-1, 3); q0 = go(hp[su]); e, j = cKDTree(P[first]).query(q0, k=6); ww = 1 / (e + 2); q = q0 + (d[j] * ww[..., None]).sum(1) / ww.sum(1)[:, None]; n, N = hn(q); g = ((q - n) * N).sum(1); q += N * (np.maximum(.8 - g, 0) * (np.linalg.norm(q - n, axis=1) < 30))[:, None]; sn = unit((nr[j] * ww[..., None]).sum(1))
        back = (np.cross(q[t[:, 1]] - q[t[:, 0]], q[t[:, 2]] - q[t[:, 0]]) * sn[t].sum(1)).sum(1) < 0; t[back] = t[back][:, ::-1]      # a strip seen from behind would turn its light round
        V.append(q); NV.append(sn); UV.append(np.c_[rd('uv').reshape(-1, 2)[su][:, 0], .5 + .5 * rd('uv').reshape(-1, 2)[su][:, 1]]); TT.append(t + len(u)); J = np.concatenate([J, rd('joints').reshape(-1, 4).astype(int)[su]]); Wt = np.concatenate([Wt, rd('weights').reshape(-1, 4)[su]]); strips = len(t); im = np.asarray(Image.open(h.dir + '/hair_c.png').convert('RGBA').resize((S, S), Image.LANCZOS)) / 255.; low_ = np.concatenate([lin(im[..., :3]), im[..., 3:]], -1)
        bare = low_[..., 3] < .02; k = nd.distance_transform_edt(bare, return_distances=False, return_indices=True); low_[..., :3] = low_[..., :3][tuple(k)]; HD.append(along(q, t, rd('uv').reshape(-1, 2)[su], (lambda y: (hebras.append(y[1]), y[0])[1])(lie(low_[..., :3], low_[..., 3]))))
    # dye: the mean of what is hair (no ribbon) becomes the colour of calle.py, strands and lights stay
    dye = np.array(QUIEN[name]['piel']['pelo']['color']) * 2.2; dye = dye * min(1, .66 / dye.max()); px = c[a > .9]; hue = px / np.maximum(px.sum(1, keepdims=True), 1e-5); mean = px[np.abs(hue - np.median(hue, 0)).max(1) < .1].mean(0); f = np.clip(dye / mean, .1, 12) ** .85; white = float(np.max(dye / mean)) > 12; f = np.clip(dye / mean, .1, 90) * .9 if white else f; m2 = (low_[..., :3] * low_[..., 3:]).sum((0, 1)) / max(low_[..., 3].sum(), 1); f2 = f * np.clip(mean / np.maximum(m2, 1e-4), .5, 2)
    soft = nd.gaussian_filter(a, 7); gy, gx = np.gradient(nd.gaussian_filter(soft, 4)); out = np.abs(way[..., 0] * gx + way[..., 1] * gy) / np.maximum(np.hypot(gx, gy), 1e-6); a = np.where(soft > .97, 1, step(.40, .62, soft + (comb - .5) * (.12 + .68 * nd.gaussian_filter(out, 4))))      # the edge breaks up into locks where the hair runs out over it, not where it runs along
    isle = nd.label(a > .2)[0]; k = np.zeros(isle.max() + 1); np.maximum.at(k, isle.ravel(), soft.ravel()); a *= (k[isle] > .8) | (isle == 0)      # no loose strokes on the skin
    flat = lambda x, m, g=float(np.clip(1.15 - .2 * np.log2(max(f.mean(), 1)), .3 if white else .5, 1)): x * (np.maximum(x.mean(-1, keepdims=True), 1e-4) / m.mean()) ** (g - 1); low_[..., :3] = flat(low_[..., :3], np.maximum(m2, 1e-4))      # made lighter, it would be all streaks
    ch = dye / dye.sum(); tone = lambda x: (lambda l, q: l * (q + (ch - q) * (.92 if white else (.75 * step(.22, .12, np.abs(q - ch).max(-1)))[..., None])))(x.sum(-1, keepdims=True), x / np.maximum(x.sum(-1, keepdims=True), 1e-5))      # one hue but for pins and ribbons; black hair made white has nothing of its own to keep
    up = tone(flat(c, mean) * f); hairy = nd.distance_transform_edt(soft < .8, return_distances=False, return_indices=True); k = step(.97, .7, soft)[..., None]; up = up * (1 - k) + up[tuple(hairy)] * k      # no skin colour in the soft edge
    if white:      # there was nothing to see in the black: the strands are drawn anew, along the way they lie
        up = up * (.42 + 1.16 * nd.gaussian_filter(comb, .6))[..., None]; low_[..., :3] = low_[..., :3] * (.42 + 1.16 * nd.gaussian_filter(hebras[0], .6))[..., None] if hebras else low_[..., :3]
    pic = np.concatenate([np.concatenate([up, a[..., None]], -1), np.concatenate([tone(low_[..., :3] * f2), low_[..., 3:]], -1)]); pic[..., :3] = srgb(np.clip(pic[..., :3], 0, 1)); os.makedirs(f'{TALLER}/piel/{name}', exist_ok=True); Image.fromarray((np.clip(pic, 0, 1) * 255 + .5).astype(np.uint8), 'RGBA').save(f'{TALLER}/piel/{name}/pelo.png')
    V, NV, UV, TT, HD = (np.concatenate(x) for x in (V, NV, UV, TT, HD)); V = V / 1000 + p.o; Wt = np.round(Wt / Wt.sum(1, keepdims=True) * 255).astype(int); Wt[:, 0] += 255 - Wt.sum(1); o = dict(p=V.astype(F32), n=NV.astype(F32), uv=UV.astype(F32), i=TT.astype(np.uint32), j=J.astype(np.uint8), d=np.c_[HD, np.zeros(len(HD))].astype(F32), w=Wt.astype(np.uint8)); [np.ascontiguousarray(v).tofile(f'{OUT}/{name}.pelo.{k}.bin') for k, v in o.items()]; json.dump(dict(seco=bool({src, name} & RIZO) or None, brillo=round(float((mean * f).mean() * 2.4), 4), shell=len(T), strips=strips, points=len(V)), open(f'{OUT}/{name}.pelo.json', 'w'))
    print(name, 'shell', len(T), 'strips', strips, 'colours apart', round(float(sep), 1), 'thick', np.round(thick0, 1), 'moved', round(float(np.linalg.norm(d, axis=1).max()), 1), 'dye', np.round(f, 2), 'edge down', round(float(down), 1), 'rough', np.round(np.percentile(np.linalg.norm(L @ d, axis=1), [50, 95, 100]), 2), np.round(np.percentile(np.linalg.norm(L @ (Q - first_), axis=1), [50, 95, 100]), 2)); return V, TT, len(T)


def parts(T, n):
    from scipy.sparse.csgraph import connected_components
    return connected_components(coo_matrix((np.ones(2 * len(T)), (np.r_[T[:, 0], T[:, 1]], np.r_[T[:, 1], T[:, 2]])), (n, n)), directed=False)[1]


if __name__ == '__main__':
    I = Ict()
    for n in sys.argv[1].split(','): n in CALVOS or not (n[1:].isdigit() or QUIEN[n]['peluca']) or make(I, n)      # named people too, with the haircut of somebody of the street (gente.py: hoy, peluca)
