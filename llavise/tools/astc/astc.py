"""ASTC (LDR, 2D) written from the Khronos Data Format specification: every phone's graphics card reads these 16-byte blocks as they are.

encode(img, block, srgb, chan) -> bytes of the blocks, and what the card will show (for the error).
One or two sets of colours to a block, one or two planes of weights, whole or coarser grids of weights; for each block all the ways in MODES are
worked out on the card with PyTorch and the best one is kept. It is not astcenc, but it is within a decibel or two of it where it matters.
"""
import numpy as np, torch
DEV = 'cuda' if torch.cuda.is_available() else 'cpu'

# ------------------------------------------------ integers in trits, quints and bits
# levels: (trits, quints, bits)
R = {2: (0, 0, 1), 3: (1, 0, 0), 4: (0, 0, 2), 5: (0, 1, 0), 6: (1, 0, 1), 8: (0, 0, 3), 10: (0, 1, 1), 12: (1, 0, 2), 16: (0, 0, 4), 20: (0, 1, 2), 24: (1, 0, 3), 32: (0, 0, 5), 40: (0, 1, 3),
     48: (1, 0, 4), 64: (0, 0, 6), 80: (0, 1, 4), 96: (1, 0, 5), 128: (0, 0, 7), 160: (0, 1, 5), 192: (1, 0, 6), 256: (0, 0, 8)}
def size(n, lv): t, q, b = R[lv]; return n * b + ((8 * n + 4) // 5 if t else 0) + ((7 * n + 2) // 3 if q else 0)
def _trits(T):
    b = lambda i: T >> i & 1
    if T >> 2 & 7 == 7: C = (T >> 5 & 7) << 2 | T & 3; t4 = t3 = 2
    else:
        C = T & 31
        if T >> 5 & 3 == 3: t4 = 2; t3 = b(7)
        else: t4 = b(7); t3 = T >> 5 & 3
    c = lambda i: C >> i & 1
    if C & 3 == 3: t2 = 2; t1 = c(4); t0 = c(3) << 1 | (c(2) & (1 - c(3)))
    elif C >> 2 & 3 == 3: t2 = 2; t1 = 2; t0 = C & 3
    else: t2 = c(4); t1 = C >> 2 & 3; t0 = c(1) << 1 | (c(0) & (1 - c(1)))
    return t0, t1, t2, t3, t4
def _quints(Q):
    b = lambda i: Q >> i & 1
    if Q >> 1 & 3 == 3 and Q >> 5 & 3 == 0: return 4, 4, b(0) << 2 | (b(4) & (1 - b(0))) << 1 | (b(3) & (1 - b(0)))
    if Q >> 1 & 3 == 3: q2 = 4; C = (Q >> 3 & 3) << 3 | (3 - (Q >> 5 & 3)) << 1 | b(0)
    else: q2 = Q >> 5 & 3; C = Q & 31
    return (C >> 3, 4, q2) if C & 7 == 5 else (C & 7, C >> 3, q2)
TENC = np.zeros(3 ** 5, np.int64); QENC = np.zeros(125, np.int64)
for _T in range(255, -1, -1): _t = _trits(_T); TENC[sum(v * 3 ** i for i, v in enumerate(_t))] = _T
for _Q in range(127, -1, -1):
    _q = _quints(_Q)
    if max(_q) < 5: QENC[sum(v * 5 ** i for i, v in enumerate(_q))] = _Q
def stream(code, lv):
    """codes (B, n) -> bits (B, size)."""
    t, q, b = R[lv]; B, n = code.shape; m = code & ((1 << b) - 1); D = code >> b; out = []; bits = lambda v, a, z: [(v >> i & 1) for i in range(a, z)]
    if not t and not q:
        for i in range(n): out += bits(m[:, i], 0, b)
    else:
        g, tab, base = (5, TENC, 3) if t else (3, QENC, 5); cut = [(0, 2), (2, 4), (4, 5), (5, 7), (7, 8)] if t else [(0, 3), (3, 5), (5, 7)]; zero = np.zeros(B, np.int64)
        for s in range(0, n, g):
            key = sum((D[:, s + i] if s + i < n else zero) * base ** i for i in range(g)); T = tab[key]
            for i in range(g): out += bits(m[:, s + i] if s + i < n else zero, 0, b) + bits(T, *cut[i])
    return np.stack(out[:size(n, lv)], 1).astype(np.uint8)
def spread(v, b, to):
    r, s = 0, to - b
    while s > -b: r |= v << s if s >= 0 else v >> -s; s -= b
    return r & ((1 << to) - 1)
def unq_colour(lv):
    t, q, b = R[lv]
    if not t and not q: return [spread(v, b, 8) for v in range(lv)]
    C = {(1, 1): 204, (0, 1): 113, (1, 2): 93, (0, 2): 54, (1, 3): 44, (0, 3): 26, (1, 4): 22, (0, 4): 13, (1, 5): 11, (0, 5): 6, (1, 6): 5}[(t, b)]; out = []
    for v in range(lv):
        a = v & 1; D = v >> b; x = (v & ((1 << b) - 1)) >> 1; bit = lambda i: x >> i & 1        # x: b, c, d ... from its lowest bit
        P = {(1, 1): '', (0, 1): '', (1, 2): '100010110', (0, 2): '100001100', (1, 3): 'cb000cbcb', (0, 3): 'cb0000cbc', (1, 4): 'dcb000dcb', (0, 4): 'dcb0000dc', (1, 5): 'edcb000ed', (0, 5): 'edcb0000e', (1, 6): 'fedcb000f'}[(t, b)]
        if b == 2: P = P.replace('1', 'b')
        Bv = 0
        for ch in P: Bv = Bv << 1 | (0 if ch == '0' else bit('bcdef'.index(ch)))
        T = D * C + Bv; A = 511 if a else 0; T ^= A; out.append((A & 128) | (T >> 2))
    return out
def unq_weight(lv):
    t, q, b = R[lv]
    if not t and not q: o = [spread(v, b, 6) for v in range(lv)]
    elif b == 0: o = [0, 32, 63] if t else [0, 16, 32, 47, 63]
    else:
        C = {(1, 1): 50, (0, 1): 28, (1, 2): 23, (0, 2): 13, (1, 3): 11}[(t, b)]; P = {(1, 1): '', (0, 1): '', (1, 2): 'b000b0b', (0, 2): 'b0000b0', (1, 3): 'cb000cb'}[(t, b)]; o = []
        for v in range(lv):
            a = v & 1; D = v >> b; x = (v & ((1 << b) - 1)) >> 1; Bv = 0
            for ch in P: Bv = Bv << 1 | (0 if ch == '0' else x >> 'bc'.index(ch) & 1)
            T = D * C + Bv; A = 127 if a else 0; T ^= A; o.append((A & 32) | (T >> 2))
    return [w + 1 if w > 32 else w for w in o]

# ------------------------------------------------ the block mode: how many weights and how fine
RW = {2: (0, 2), 3: (0, 3), 4: (0, 4), 5: (0, 5), 6: (0, 6), 8: (0, 7), 10: (1, 2), 12: (1, 3), 16: (1, 4), 20: (1, 5), 24: (1, 6), 32: (1, 7)}
def blockmode(gw, gh, wl, dual):
    H, r = RW[wl]; r0, r1, r2 = r & 1, r >> 1 & 1, r >> 2 & 1; hi = H << 9 | int(dual) << 10; a = lambda A, B, s: r1 | r2 << 1 | s << 2 | r0 << 4 | A << 5 | B << 7 | hi
    if 4 <= gw <= 7 and 2 <= gh <= 5: return a(gh - 2, gw - 4, 0)
    if 8 <= gw <= 11 and 2 <= gh <= 5: return a(gh - 2, gw - 8, 1)
    if 2 <= gw <= 5 and 8 <= gh <= 11: return a(gw - 2, gh - 8, 2)
    if 2 <= gw <= 5 and 6 <= gh <= 7: return a(gw - 2, gh - 6, 3)
    if 2 <= gw <= 3 and 2 <= gh <= 5: return a(gh - 2, gw - 2 + 2, 3)
    if 6 <= gw <= 9 and 6 <= gh <= 9 and not H and not dual: return r1 << 2 | r2 << 3 | r0 << 4 | (gw - 6) << 5 | 2 << 7 | (gh - 6) << 9
    raise ValueError((gw, gh, wl, dual))
def infill(bw, bh, gw, gh):
    ds, dt = (1024 + bw // 2) // (bw - 1), (1024 + bh // 2) // (bh - 1); M = np.zeros((bw * bh, gw * gh), np.int64)
    for t in range(bh):
        for s in range(bw):
            gs, gt = (ds * s * (gw - 1) + 32) >> 6, (dt * t * (gh - 1) + 32) >> 6; js, fs, jt, ft = gs >> 4, gs & 15, gt >> 4, gt & 15; w11 = (fs * ft + 8) >> 4
            for (i, j, w) in ((js, jt, 16 - fs - ft + w11), (js + 1, jt, fs - w11), (js, jt + 1, ft - w11), (js + 1, jt + 1, w11)):
                if w: M[t * bw + s, j * gw + i] += w
    return M
def _hash(p):
    m = 0xffffffff; p ^= p >> 15; p = (p - (p << 17)) & m; p = (p + (p << 7)) & m; p = (p + (p << 4)) & m; p ^= p >> 5; p = (p + (p << 16)) & m; p ^= p >> 7; p ^= p >> 3; p ^= p << 6 & m; p ^= p >> 17; return p & m
def halves(bw, bh):
    """The 1024 ways the format has of splitting a block in two: (1024, px) of 0 and 1."""
    out = np.zeros((1024, bw * bh), np.int64); k = 2 if bw * bh < 31 else 1; y, x = np.mgrid[0:bh, 0:bw]; x = x.ravel() * k; y = y.ravel() * k
    for seed0 in range(1024):
        seed = seed0 + 1024; r = _hash(seed); s = [r & 15, r >> 4 & 15, r >> 8 & 15, r >> 12 & 15]; s = [v * v for v in s]
        if seed & 1: h1 = 4 if seed & 2 else 5; h2 = 5
        else: h1 = 5; h2 = 4 if seed & 2 else 5
        s = [s[0] >> h1, s[1] >> h2, s[2] >> h1, s[3] >> h2]; a = s[0] * x + s[1] * y + (r >> 14) & 63; b = s[2] * x + s[3] * y + (r >> 10) & 63; out[seed0] = (a < b)
    return out

class Mode:
    def __init__(s, bw, bh, gw, gh, wl, dual=False, parts=1, alpha=False):
        s.key = (gw, gh, wl, dual, parts, alpha); s.gw, s.gh, s.wl, s.dual, s.parts, s.alpha = gw, gh, wl, dual, parts, alpha; s.nw = gw * gh * (2 if dual else 1); s.wbits = size(s.nw, wl); s.nv = (8 if alpha else 6) * parts; s.at = 17 if parts == 1 else 29
        room = 128 - s.at - s.wbits - (2 if dual else 0); ok = [l for l in R if l > 5 and size(s.nv, l) <= room]; s.good = bool(ok) and 24 <= s.wbits <= 96 and s.nw <= 64
        if not s.good: return
        s.cl = max(ok); s.used = s.at + s.wbits + size(s.nv, s.cl) + (2 if dual else 0); s.bm = blockmode(gw, gh, wl, dual); t = lambda a: torch.tensor(a, device=DEV, dtype=torch.float32)
        s.M = t(infill(bw, bh, gw, gh)); s.full = gw == bw and gh == bh; s.P = None if s.full else torch.linalg.pinv(s.M / 16)
        for n, u in (('c', unq_colour(s.cl)), ('w', unq_weight(wl))): o = np.argsort(u); setattr(s, n + 'code', torch.tensor(o, device=DEV)); setattr(s, n + 'val', t(np.array(u)[o])); v = np.array(u)[o].astype(float); setattr(s, n + 'cut', t((v[1:] + v[:-1]) / 2))
    def q(s, n, x): i = torch.bucketize(x.contiguous(), getattr(s, n + 'cut')); return i, getattr(s, n + 'val')[i]
    def weights(s, w):
        """ideal weights of the pixels 0..1 (B, px) -> place in the table of each grid weight, and the weight of each pixel 0..64 as the card works it out"""
        g = w if s.full else (w @ s.P.T).clamp(0, 1)
        i, v = s.q('w', g * 64); return i, v if s.full else torch.floor((v @ s.M.T + 8) / 16)

def lerp(a, b, w, srgb):
    """what the card shows, 0..255. a, b (B, 1 or px, c) whole numbers; w (B, px, 1 or c) 0..64"""
    k = (lambda v: v * 256 + 128) if srgb else (lambda v: v * 257); C = torch.floor((k(a) * (64 - w) + k(b) * w + 32) / 64); return torch.floor(C / 256) if srgb else C / 257

def fit(X, m, cw, srgb, part=None, dc=None, turns=3):
    """X (B, px, 4) 0..255. part (B, px) 0/1 for two halves. dc: the channel of the second plane."""
    B, N, _ = X.shape; nc = 4 if m.alpha else 3; Y = X[..., :nc]; W = cw[:nc]; sets = [None] if part is None else [(part == k).float() for k in (0, 1)]; best = None
    def axis(Y, mask, chans):
        ww = torch.ones(B, N, 1, device=DEV) if mask is None else mask[..., None]; n = ww.sum(1).clamp(min=1); mu = (Y * ww).sum(1) / n; Z = (Y - mu[:, None]) * ww * chans.sqrt(); C = Z.transpose(1, 2) @ Z; v = C.diagonal(dim1=1, dim2=2) + 1e-3; v = C @ v[..., None] + 1e-6
        for _ in range(8): v = C @ v; v = v / v.norm(dim=1, keepdim=True).clamp(min=1e-9)
        d = v[..., 0]; t = ((Y - mu[:, None]) * chans.sqrt() * d[:, None]).sum(-1); big = 1e9; lo = torch.where(ww[..., 0] > 0, t, torch.full_like(t, big)).amin(1); hi = torch.where(ww[..., 0] > 0, t, torch.full_like(t, -big)).amax(1); u = d / chans.sqrt().clamp(min=1e-6); p, q = mu + u * lo[:, None], mu + u * hi[:, None]; back = (u[:, :3].sum(1) < 0)[:, None]
        return torch.where(back, q, p), torch.where(back, p, q)      # from dark to light, as the card wants them
    planes = [torch.ones(nc, device=DEV)] if dc is None else [torch.tensor([float(c != dc) for c in range(nc)], device=DEV), torch.tensor([float(c == dc) for c in range(nc)], device=DEV)]
    E0, E1 = [], []
    for S in sets:
        a = b = 0
        for p in planes: x, y = axis(Y * p, S, W * p + 1e-9); a = a + x * p; b = b + y * p
        E0.append(a); E1.append(b)
    pick = lambda E: E[0][:, None].expand(B, N, nc) if part is None else torch.where(part[..., None] > 0, E[1][:, None], E[0][:, None])
    a, b = pick(E0), pick(E1)
    for turn in range(turns + 1):
        d = (b - a); pw, pi = [], []
        for p in planes: num = ((Y - a) * d * W * p).sum(-1); den = (d * d * W * p).sum(-1); w = torch.where(den > 1e-6, num / den.clamp(min=1e-6), torch.zeros_like(num)).clamp(0, 1); i, v = m.weights(w); pi.append(i); pw.append(v)
        wt = sum(v[..., None] * p for v, p in zip(pw, planes)) / 64          # (B, px, nc)
        # the best two colours for those weights
        q0, q1 = [], []
        for S in sets:
            s = 1.0 if S is None else S[..., None]; aa = ((1 - wt) ** 2 * s).sum(1); bb = (wt ** 2 * s).sum(1); ab = ((1 - wt) * wt * s).sum(1); xa = (Y * (1 - wt) * s).sum(1); xb = (Y * wt * s).sum(1); det = aa * bb - ab * ab; flat = det.abs() < 1e-3
            m0 = (xa + xb) / (aa + bb + 2 * ab).clamp(min=1e-6); e0 = torch.where(flat, m0, (bb * xa - ab * xb) / torch.where(flat, torch.ones_like(det), det)); e1 = torch.where(flat, m0, (aa * xb - ab * xa) / torch.where(flat, torch.ones_like(det), det)); q0.append(e0.clamp(0, 255)); q1.append(e1.clamp(0, 255))
        i0, v0 = zip(*[m.q('c', e) for e in q0]); i1, v1 = zip(*[m.q('c', e) for e in q1]); a, b = pick(v0), pick(v1)
        # and the best weights for the colours as they are written
        d = b - a; pw, pi = [], []
        for p in planes: num = ((Y - a) * d * W * p).sum(-1); den = (d * d * W * p).sum(-1); w = torch.where(den > 1e-6, num / den.clamp(min=1e-6), torch.zeros_like(num)).clamp(0, 1); i, v = m.weights(w); pi.append(i); pw.append(v)
        wt = sum(v[..., None] * p for v, p in zip(pw, planes)); Z = lerp(a, b, wt, srgb); err = ((Z - Y) ** 2 * W).sum((1, 2))
        if not m.alpha: err = err + ((X[..., 3] - 255) ** 2 * cw[3]).sum(1)
        if part is not None and not m.full: s0, s1 = [torch.stack([v[:, :3].sum(1) for v in e], 1) for e in (v0, v1)]; err = torch.where((s1 < s0).any(1), torch.full_like(err, 1e12), err)      # it cannot be turned round
        now = [err, torch.stack(i0, 1), torch.stack(i1, 1), torch.stack(pi, 1), Z]
        if best is None: best = now
        else: k = err < best[0]; best = [torch.where(k.view(-1, *[1] * (x.dim() - 1)), x, y) for x, y in zip(now, best)]
    return best

def pack(m, i0, i1, wi, dc=0, seed=0, part=None):
    """The 16 bytes of each block. i0, i1 (B, parts, channels), wi (B, planes, grid): places in the tables."""
    B = i0.shape[0]; bits = np.zeros((B, 128), np.uint8); cval, ccode, wcode = m.cval.cpu().numpy(), m.ccode.cpu().numpy(), m.wcode.cpu().numpy(); i0, i1, wi = i0.cpu().numpy(), i1.cpu().numpy(), wi.cpu().numpy()
    def put(at, n, v):
        for i in range(n): bits[:, at + i] = np.asarray(v) >> i & 1
    turn = cval[i1][..., :3].sum(-1) < cval[i0][..., :3].sum(-1)      # the brighter one goes second, or the card reads the block in another way; its weights are turned with it
    put(0, 11, m.bm); put(11, 2, m.parts - 1); cem = 12 if m.alpha else 8
    if m.parts == 1: put(13, 4, cem)
    else: put(13, 10, seed); put(23, 6, cem << 2)
    a, b = np.where(turn[..., None], i1, i0), np.where(turn[..., None], i0, i1); c = stream(ccode[np.stack([a, b], -1).reshape(B, -1)].astype(np.int64), m.cl); bits[:, m.at:m.at + c.shape[1]] = c      # r0 r1 g0 g1 b0 b1 (a0 a1), one half after the other
    flip = turn[:, :1, None] if m.parts == 1 else np.take_along_axis(turn, part.cpu().numpy().astype(np.int64), 1)[:, None] if m.full else np.zeros((B, 1, 1), bool)
    w = np.where(flip, m.wl - 1 - wi, wi).transpose(0, 2, 1).reshape(B, -1); w = stream(wcode[w].astype(np.int64), m.wl); bits[:, 128 - w.shape[1]:] = w[:, ::-1]
    if m.dual: put(128 - w.shape[1] - 2, 2, dc)
    return np.packbits(bits, axis=1, bitorder='little')

_modes, _halves = {}, {}
def modes(bw, bh, alpha):
    """The ways worth trying: (one set of colours), (two planes), (two halves)."""
    k = (bw, bh, alpha)
    if k in _modes: return _modes[k]
    if bw == 4: one = [(4, 4, l) for l in (3, 4, 5, 6, 8, 10, 12, 16, 20)]; two = [(4, 4, l) for l in (3, 4, 5, 6)] + [(4, 3, 6), (3, 4, 6), (4, 2, 8), (2, 4, 8), (3, 3, 8)]; half = [(4, 4, l) for l in (2, 3, 4, 5, 6, 8)]
    elif bw <= 6: one = [(6, 6, l) for l in (2, 3, 4)] + [(6, 5, 4), (5, 6, 4), (6, 5, 5), (5, 6, 5), (5, 5, 5), (5, 5, 6), (5, 5, 8), (6, 4, 6), (4, 6, 6), (5, 4, 8), (4, 5, 8), (4, 4, 10), (4, 4, 12), (4, 4, 16), (6, 3, 10), (3, 6, 10), (6, 2, 20), (2, 6, 20)]; two = [(5, 5, 3), (4, 5, 3), (5, 4, 3), (4, 4, 4), (4, 4, 5), (3, 4, 6), (4, 3, 6), (3, 3, 8)]; half = [(6, 6, 2), (6, 6, 3), (5, 5, 3), (5, 5, 4), (4, 4, 4), (4, 4, 6), (3, 3, 8)]
    else: one = [(8, 8, 2), (8, 7, 2), (7, 8, 2), (7, 7, 2), (8, 5, 3), (5, 8, 3), (7, 6, 3), (6, 7, 3), (6, 6, 3), (6, 6, 4), (6, 5, 5), (5, 6, 5), (5, 5, 6), (8, 4, 4), (4, 8, 4), (5, 4, 8), (4, 5, 8), (4, 4, 12), (8, 3, 6), (3, 8, 6), (8, 2, 12), (2, 8, 12)]; two = [(5, 5, 3), (4, 5, 3), (5, 4, 3), (4, 4, 4), (4, 4, 5), (3, 3, 8)]; half = [(8, 8, 2), (6, 6, 2), (6, 6, 3), (5, 5, 3), (4, 4, 4), (4, 4, 6)]
    mk = lambda L, **o: [m for m in (Mode(bw, bh, *t, alpha=alpha, **o) for t in L if t[0] <= bw and t[1] <= bh) if m.good]; _modes[k] = mk(one), mk(two, dual=True), mk(half, parts=2); return _modes[k]
def split(X, cw, bw, bh, keep):
    """For each block the ways of splitting it nearest to its two groups of colours: (B, keep) numbers and the table of all of them."""
    if (bw, bh) not in _halves: _halves[bw, bh] = torch.tensor(halves(bw, bh), device=DEV, dtype=torch.float32)
    H = _halves[bw, bh]; Y = X * cw.sqrt(); mu = Y.mean(1, keepdim=True); Z = Y - mu; C = Z.transpose(1, 2) @ Z; v = C.diagonal(dim1=1, dim2=2)[..., None] + 1e-3
    for _ in range(6): v = C @ v; v = v / v.norm(dim=1, keepdim=True).clamp(min=1e-9)
    t = (Z @ v)[..., 0]; g = (t > 0).float()
    for _ in range(4):
        c1 = (Y * g[..., None]).sum(1) / g.sum(1).clamp(min=1)[:, None]; h = 1 - g; c0 = (Y * h[..., None]).sum(1) / h.sum(1).clamp(min=1)[:, None]; g = (((Y - c1[:, None]) ** 2).sum(-1) < ((Y - c0[:, None]) ** 2).sum(-1)).float()
    same = g @ H.T + (1 - g) @ (1 - H).T; return torch.maximum(same, X.shape[1] - same).topk(keep, 1).indices, H

def encode(img, *o, **k): return encode_all([img], *o, **k)[0]
def encode_all(imgs, block=(4, 4), srgb=False, chan=(1, 1, 1, 1), alpha=None, cut=True, keep=6, batch=49152, thrift=0.):
    """imgs: a picture and its smaller sizes, all worked out together. cut: the alpha is how solid each point is (if not, it is one more number that the shader reads).
    thrift: how much error a bit is worth: a block that is almost as good with fewer numbers leaves zeros behind, and zip likes those.
    Each (H, W, 4) uint8 as it is to be read (the first row is v = 0). -> for each its bytes, and the picture the card will show (H, W, 4) in 0..255"""
    bw, bh = block; X, dims = [], []
    for img in imgs:
        H, W = img.shape[:2]; h, w = (H + bh - 1) // bh, (W + bw - 1) // bw; I = np.pad(img, ((0, h * bh - H), (0, w * bw - W), (0, 0)), mode='edge'); X.append(I.reshape(h, bh, w, bw, 4).transpose(0, 2, 1, 3, 4).reshape(h * w, bh * bw, 4)); dims.append((H, W, h, w))
    X = np.concatenate(X); n = len(X); cw = torch.tensor(chan, device=DEV, dtype=torch.float32); out = np.zeros((n, 16), np.uint8); seen = np.zeros(X.shape, np.float32)
    if alpha is None: alpha = bool((X[..., 3] < 255).any()) and chan[3] > 0
    X = X.copy()
    if not alpha: X[..., 3] = 255
    elif cut:       # the alpha is an outline. What cannot be seen may have any colour: the mean of what can, in each block, so that no colours are spent on it
        A = X[..., 3:].astype(np.float32); no = A[..., 0] < 1; mean = (X[..., :3] * A).sum(1) / np.maximum(A.sum(1), 1); some = A.sum((1, 2)) > 0; k = no & some[:, None]; X[..., :3][k] = np.broadcast_to(np.round(mean)[:, None], X[..., :3].shape)[k]
    for s in range(0, n, batch):
        x = torch.tensor(X[s:s + batch], device=DEV, dtype=torch.float32); B = len(x); best = torch.full((B,), 1e12, device=DEV); won = np.zeros((B, 16), np.uint8); Z = torch.full_like(x, 255.); used = []; who = torch.full((B,), -1, device=DEV, dtype=torch.long); C0 = torch.zeros((B, 8), device=DEV, dtype=torch.int16); C1 = C0.clone(); Wt = torch.zeros((B, 128), device=DEV, dtype=torch.int16); Dc = torch.zeros(B, device=DEV, dtype=torch.long); Sd = Dc.clone()
        def take(m, r, idx=None, dc=0, seed=0, part=None):
            r[0] = r[0] + thrift * (m.used - 80)
            i = torch.arange(B, device=DEV) if idx is None else idx; k = r[0] < best[i]
            if not k.any(): return
            j = i[k]; best[j] = r[0][k]; who[j] = len(used); used.append(m); C0[j, :m.nv // 2] = r[1][k].flatten(1).to(torch.int16); C1[j, :m.nv // 2] = r[2][k].flatten(1).to(torch.int16); Wt[j, :m.nw] = r[3][k].flatten(1).to(torch.int16); Dc[j] = dc; Sd[j] = seed[k] if torch.is_tensor(seed) else seed
            nc = r[4].shape[-1]; Z[j, :, :nc] = r[4][k]; Z[j, :, nc:] = 255
        one, two, half = modes(bw, bh, alpha)
        for m in one: take(m, fit(x, m, cw, srgb))
        lim = max(0.35 * x.shape[1], thrift * 24)            # good enough already: about half a level of error in each point
        for m in two:
            for dc in range(4 if alpha else 3):
                i = (best > lim).nonzero()[:, 0]
                if len(i) and cw[dc] > 0: take(m, fit(x[i], m, cw, srgb, dc=dc), i, dc)
        i = (best > lim).nonzero()[:, 0]
        if len(i) and half:
            top, T = split(x[i], cw, bw, bh, keep)
            for k in range(keep):
                part = T[top[:, k]]
                for m in half: take(m, fit(x[i], m, cw, srgb, part=part, turns=2), i, 0, top[:, k], part)
        for n in who.unique().tolist():        # only the winners are written
            m = used[n]; j = (who == n).nonzero()[:, 0]; J = j.cpu().numpy(); L = len(J); seed = Sd[j]; pt = _halves[bw, bh][seed] if m.parts == 2 else None
            won[J] = pack(m, C0[j, :m.nv // 2].long().view(L, m.parts, -1), C1[j, :m.nv // 2].long().view(L, m.parts, -1), Wt[j, :m.nw].long().view(L, 2 if m.dual else 1, -1), Dc[j].cpu().numpy(), seed.cpu().numpy(), pt)
        c = torch.round(x.mean(1)); r = ((x - c[:, None]) ** 2 * cw).sum((1, 2)) + thrift * (24 - 80); even = (r <= best) | (x.amax(1) == x.amin(1)).all(1); Z[even] = c[even][:, None]; flat = even.nonzero()[:, 0].cpu().numpy()          # a block of one colour has a way of its own
        if len(flat): c = c.cpu().numpy()[flat].astype(np.uint8); won[flat, :8] = np.frombuffer(bytes.fromhex('fcfdffffffffffff'), np.uint8); won[flat, 8::2] = c; won[flat, 9::2] = c
        out[s:s + B] = won; seen[s:s + B] = Z.cpu().numpy()
    R, at = [], 0
    for H, W, h, w in dims: R.append((out[at:at + h * w].tobytes(), seen[at:at + h * w].reshape(h, w, bh, bw, 4).transpose(0, 2, 1, 3, 4).reshape(h * bh, w * bw, 4)[:H, :W])); at += h * w
    return R
def psnr(a, b, ch=slice(0, 3)): e = ((a[..., ch].astype(np.float64) - b[..., ch]) ** 2).mean(); return 99.0 if e == 0 else 10 * np.log10(255 ** 2 / e)
