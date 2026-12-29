"""Captures of people walking -> assets/people/marcha.bin, the recordings that js/marcha.js searches.
    python -I capturas.py <plan.json> <folder of the captures> <out.bin> [--mide]        the plan names the takes, the styles and what goes in each (plan_marcha.json beside this file); its folders are inside that of the captures
Two kinds of source, neither of them in the repository:
  bvh   The 100STYLE Dataset - Ian Mason (CC BY 4.0, https://zenodo.org/records/8127870): 60 pictures a second, hierarchy Hips Chest..Chest4 Neck Head, Collar Shoulder Elbow Wrist, Hip Knee Ankle Toe; T-poses cut by its Frame_Cuts.csv
  rb    Microsoft Rocketbox (MIT): the skeleton of our people; FBX -> npz by volcado.py inside Blender
Every take becomes turns away from the rest pose of our skeleton m, at 30 a second; then: feet set down where they stand (a sole that bears does not slide or sink), the way of the root (the body without its sway),
which sole bears, and the clips. Plain numpy; -I because it reads files that came from outside."""
import numpy as np, json, sys, os, struct, csv
HERE = os.path.dirname(os.path.abspath(__file__)); RIGS = json.load(open(os.path.join(HERE, '../../assets/people/rigs.json'))); FPS = 30
J = ['Pelvis', 'Spine', 'Spine1', 'Spine2', 'Neck', 'Head'] + [s + ' ' + b for s in 'LR' for b in ('Clavicle', 'UpperArm', 'Forearm', 'Hand')] + [s + ' ' + b for s in 'LR' for b in ('Thigh', 'Calf', 'Foot', 'Toe0')]; I = {n: i for i, n in enumerate(J)}
UP = {'Pelvis': None, 'Spine': 'Pelvis', 'Spine1': 'Spine', 'Spine2': 'Spine1', 'Neck': 'Spine2', 'Head': 'Neck'}   # whose turn each turn is told from. The bones themselves hang a little otherwise (thighs from the spine, collarbones from the neck)
for s in 'LR': UP.update({s + ' Clavicle': 'Spine2', s + ' UpperArm': s + ' Clavicle', s + ' Forearm': s + ' UpperArm', s + ' Hand': s + ' Forearm', s + ' Thigh': 'Pelvis', s + ' Calf': s + ' Thigh', s + ' Foot': s + ' Calf', s + ' Toe0': s + ' Foot'})
PAR = [I[UP[n]] if UP[n] else -1 for n in J]

# ---------------------------------------------------------------- turns: x y z w in the last axis
def qm(a, b):
    a, b = np.broadcast_arrays(a, b); ax, ay, az, aw = np.moveaxis(a, -1, 0); bx, by, bz, bw = np.moveaxis(b, -1, 0); return np.stack([aw*bx+ax*bw+ay*bz-az*by, aw*by-ax*bz+ay*bw+az*bx, aw*bz+ax*by-ay*bx+az*bw, aw*bw-ax*bx-ay*by-az*bz], -1)
def qi(a): return a * np.array([-1, -1, -1, 1.])
def qv(q, v): u = q[..., :3]; t = 2 * np.cross(u, v); return v + q[..., 3:] * t + np.cross(u, t)
def unit(v): return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-12)
def between(a, b): a, b = unit(np.asarray(a, float)), unit(np.asarray(b, float)); return unit(np.concatenate([np.cross(a, b), 1 + np.sum(a * b, -1, keepdims=True)], -1))
def m2q(m):
    m = np.asarray(m, float); t = np.stack([m[..., 0, 0]-m[..., 1, 1]-m[..., 2, 2], m[..., 1, 1]-m[..., 0, 0]-m[..., 2, 2], m[..., 2, 2]-m[..., 0, 0]-m[..., 1, 1], m[..., 0, 0]+m[..., 1, 1]+m[..., 2, 2]], -1); k = np.argmax(t, -1); a, b, c = m[..., 2, 1]-m[..., 1, 2], m[..., 0, 2]-m[..., 2, 0], m[..., 1, 0]-m[..., 0, 1]; d, e, f = m[..., 0, 1]+m[..., 1, 0], m[..., 0, 2]+m[..., 2, 0], m[..., 1, 2]+m[..., 2, 1]
    x = np.stack([1+t[..., 0], d, e, a], -1); y = np.stack([d, 1+t[..., 1], f, b], -1); z = np.stack([e, f, 1+t[..., 2], c], -1); w = np.stack([a, b, c, 1+t[..., 3]], -1); return unit(np.choose(k[..., None], [x, y, z, w]))
def yq(a): a = np.asarray(a); return np.stack([0*a, np.sin(a/2), 0*a, np.cos(a/2)], -1)
def axq(ax, deg): a = np.radians(deg) / 2; o = np.zeros(a.shape + (4,)); o[..., ax] = np.sin(a); o[..., 3] = np.cos(a); return o
def smooth(x, sec):   # gaussian, carried on straight past the ends
    if sec <= 0: return x
    s = sec * FPS; r = int(4 * s) + 1; k = np.exp(-0.5 * (np.arange(-r, r + 1) / s) ** 2); k /= k.sum(); X = x.reshape(len(x), -1); n = len(X); m = min(3, n - 1); va, vb = (X[m] - X[0]) / m, (X[-1] - X[-1 - m]) / m; a = X[0] - va * np.arange(r, 0, -1)[:, None]; b = X[-1] + vb * np.arange(1, r + 1)[:, None]; p = np.concatenate([a, X, b]); return np.stack([np.convolve(p[:, i], k, 'valid') for i in range(p.shape[1])], 1).reshape(x.shape)

# ---------------------------------------------------------------- our skeletons at rest
class Rig:
    def __init__(s, k):
        r = RIGS[k]; N = [n.replace('Bip01 ', '') for n in r['joints']]; R, O = [], []
        for i, p in enumerate(r['parent']):
            q, t = np.array(r['q'][i], float), np.array(r['t'][i], float); R.append(q if p < 0 else qm(R[p], q)); O.append(t if p < 0 else qv(R[p], t) + O[p])
        up = [r['parent'][N.index(n)] for n in J]; s.par = [I.get(N[p], -1) if p >= 0 else -1 for p in up]; s.R = unit(np.array([R[N.index(n)] for n in J])); s.O = np.array([O[N.index(n)] for n in J]); s.off = np.array([s.O[i] - s.O[p] if p >= 0 else s.O[i] for i, p in enumerate(s.par)])
        s.an = s.O[I['L Foot'], 1]; s.ball = s.O[I['L Toe0'], 2] - s.O[I['L Foot'], 2]; s.leg = sum(np.linalg.norm(s.off[I[n]]) for n in ('L Calf', 'L Foot')); s.order = sorted(range(len(J)), key=lambda i: s.depth(i))
    def depth(s, i): return 0 if s.par[i] < 0 else 1 + s.depth(s.par[i])
    def limb(s, n): e = {'Thigh': 'Calf', 'Calf': 'Foot', 'UpperArm': 'Forearm', 'Forearm': 'Hand'}.get(n[2:]); return s.off[I[n[:2] + e]] if e else None
    def fk(s, D, pel):
        P = np.zeros(D.shape[:-1] + (3,))
        for i in s.order: P[..., i, :] = pel if s.par[i] < 0 else P[..., s.par[i], :] + qv(D[..., s.par[i], :], np.broadcast_to(s.off[i], pel.shape))
        return P
M, F = Rig('m'), Rig('f')
def align(dirs):   # per joint, the turn that brings a limb of ours at rest to where dirs has it at rest
    A = np.tile([0, 0, 0, 1.], (len(J), 1))
    for i, n in enumerate(J):
        if M.limb(n) is not None: A[i] = between(M.limb(n), dirs(n))
    for s in 'LR': A[I[s + ' Hand']] = A[I[s + ' Forearm']]
    return A

# ---------------------------------------------------------------- the two sources: turns from rest in the world (n, joints, 4), and where the joints are in the size of M, +Y up, +Z ahead
def from_rb(f):
    d = np.load(f); N = [str(x) for x in d['names']]; W = d['W'].astype(float); T = np.array([[1, 0, 0], [0, 0, 1], [0, -1, 0.]]); k = [N.index('Bip01 ' + n) for n in J]; X = T @ W[:, k, :3, :3]; X /= np.linalg.norm(X, axis=-2, keepdims=True); P = W[:, k][:, :, :3, 3] @ T.T; rig = F if os.path.basename(f)[0] == 'f' else M
    D = qm(m2q(X), qi(rig.R)[None]); D = qm(D, align(rig.limb)[None]); s = M.leg / rig.leg; P = P * s; P[..., 1] += M.an - rig.an * s; assert abs(float(d['fps']) - FPS) < .1; return D, P
MAP = {'Pelvis': 'Hips', 'Spine': 'Chest', 'Spine1': 'Chest2', 'Spine2': 'Chest4', 'Neck': 'Neck', 'Head': 'Head'}
for s, S in (('L', 'Left'), ('R', 'Right')): MAP.update({f'{s} {a}': S + b for a, b in (('Clavicle', 'Collar'), ('UpperArm', 'Shoulder'), ('Forearm', 'Elbow'), ('Hand', 'Wrist'), ('Thigh', 'Hip'), ('Calf', 'Knee'), ('Foot', 'Ankle'), ('Toe0', 'Toe'))})
def from_bvh(f, a, b):
    L = open(f).read().split('\n'); N, par, off, ch, st, k = [], [], [], [], [], 0; end = False
    while not L[k].startswith('MOTION'):
        t = L[k].split(); k += 1
        if not t: continue
        if t[0] in ('ROOT', 'JOINT'): N.append(t[1]); par.append(st[-1] if st else -1); off.append(None); ch.append([]); end = False
        elif t[0] == 'End': end = True
        elif t[0] == '{': st.append(-9 if end else len(N) - 1)
        elif t[0] == '}': st.pop(); end = False
        elif t[0] == 'OFFSET' and not end: off[-1] = [float(x) for x in t[1:4]]
        elif t[0] == 'CHANNELS': ch[-1] = t[2:]
    k += 1; n = int(L[k].split()[1]); ft = float(L[k + 1].split()[2]); step = round(1 / ft / FPS); assert abs(1 / ft / step - FPS) < .2, ft; V = np.array([[float(y) for y in x.split()] for x in L[k + 2 + a:k + 2 + min(b, n):step]]); off = np.array(off) * .01; G, P, c = [], [], 0
    for i, p in enumerate(par):
        q = np.tile([0, 0, 0, 1.], (len(V), 1)); t = np.tile(off[i], (len(V), 1))
        for x in ch[i]:
            v = V[:, c]; c += 1; ax = 'XYZ'.index(x[0])
            if x[1:] == 'rotation': q = qm(q, axq(ax, v))
            else: t[:, ax] = v * .01
        G.append(q if p < 0 else qm(G[p], q)); P.append(t if p < 0 else P[p] + qv(G[p], t))
    k = [N.index(MAP[x]) for x in J]; ro = {x: off[N.index(MAP[x])] for x in J}; e = {'Thigh': 'Calf', 'Calf': 'Foot', 'UpperArm': 'Forearm', 'Forearm': 'Hand'}; G = np.stack([G[i] for i in k], 1); P = np.stack([P[i] for i in k], 1); D = qm(G, align(lambda x: ro[x[:2] + e[x[2:]]])[None]); s = M.leg / sum(np.linalg.norm(ro[x]) for x in ('L Calf', 'L Foot')); return D, P * s

# ---------------------------------------------------------------- feet
SOLE = np.array([[0, -M.an, -.045], [0, -M.an, M.ball]])
def soles(D, A, s): f = D[:, I[s + ' Foot']]; return np.stack([A + qv(f, np.broadcast_to(v, A.shape)) for v in SOLE], 1)   # heel and ball (n, 2, 3)
def spans(m): e = np.flatnonzero(np.diff(np.concatenate([[0], m.astype(int), [0]]))); return list(zip(e[::2], e[1::2]))
def runs(m, gap, short):   # holes shorter than gap are filled, what is left shorter than short is dropped
    m = m.copy()
    for a, b in spans(~m):
        if b - a < gap and a > 0 and b < len(m): m[a:b] = True
    for a, b in spans(m):
        if b - a < short and a > 0 and b < len(m): m[a:b] = False
    return m
def leg_ik(D, pel, s, A, knee):
    """Both bones of a leg so that the ankle is at A; the knee stays on the side where the capture had it."""
    n = len(D); H = M.fk(D, pel)[:, I[s + ' Thigh']]; a, b = (np.linalg.norm(M.off[I[s + x]]) for x in (' Calf', ' Foot')); v = A - H; l = np.linalg.norm(v, axis=1); L = np.clip(l, .25, (a + b) * .9985); d = v / l[:, None]; A = H + d * L[:, None]; k = knee - H; k = k - d * np.sum(k * d, 1, keepdims=True); w = np.clip(np.linalg.norm(k, axis=1) / .05, 0, 1)[:, None]; fw = qv(D[:, I['Pelvis']], np.tile([0, 0, 1.], (n, 1))); fw = unit(fw - d * np.sum(fw * d, 1, keepdims=True)); k = unit(unit(k) * w + fw * (1.001 - w))
    c = np.clip((a * a + L * L - b * b) / (2 * a * L), -1, 1); K = H + d * (a * c)[:, None] + k * (a * np.sqrt(1 - c * c))[:, None]
    for x, frm, to in ((' Thigh', H, K), (' Calf', K, A)): i = I[s + x]; now = qv(D[:, i], np.tile(M.off[I[s + (' Calf' if x == ' Thigh' else ' Foot')]], (n, 1))); D[:, i] = qm(between(now, to - frm), D[:, i])
def feet(D, P):
    """Ankles as in the source, soles on the floor while they bear. Returns turns, pelvis, contacts."""
    D = D.copy(); pel = P[:, I['Pelvis']].copy(); n = len(D); con = np.zeros((n, 2), bool); S = {s: soles(D, P[:, I[s + ' Foot']], s) for s in 'LR'}; v = lambda x: np.linalg.norm(np.gradient(x, axis=0)[..., [0, 2]], axis=-1) * FPS
    low = np.min(np.stack([S[s][:, :, 1] for s in 'LR']), (0, 2)); still = np.minimum(*(np.min(v(S[s]), 1) for s in 'LR')) < .3; fl = np.median(low[still]) if still.sum() > 5 else np.percentile(low, 20); pel[:, 1] -= fl; A = {}; top = np.linalg.norm(np.gradient(pel, axis=0)[:, [0, 2]], axis=1) * FPS
    for k, s in enumerate('LR'):
        an = P[:, I[s + ' Foot']].copy(); an[:, 1] -= fl; X = S[s].copy(); X[..., 1] -= fl; h = X[..., 1]; ok = (v(X) < np.maximum(.32, .16 * top)[:, None]) & (h < .055); c = con[:, k] = runs(ok.any(1), 3, 3); m = np.where(h[:, 0] < h[:, 1] - .002, 0, 1); off = np.full((n, 3), np.nan)
        for a, b in spans(c):   # while it bears, the end that carries stays put; before and after, the change melts away
            w = m[a:b]; o = np.zeros((b - a, 3)); i = 0; base = None
            while i < b - a:
                j = i
                while j < b - a and w[j] == w[i]: j += 1
                p = X[a + i:a + j, w[i]]; g = np.median(p, 0) if base is None else p[0] + base; o[i:j] = g - p; o[i:j, 1] = -p[:, 1]; base = o[j - 1].copy(); i = j
            o[:, [0, 2]] -= o[:, [0, 2]].mean(0); off[a:b] = o
        g = ~np.isnan(off[:, 0]); f = lambda t: (lambda x: x * x * (3 - 2 * x))(np.clip(1 - t / 6, 0, 1))
        if g.any():
            for a, b in spans(~g): l = off[a - 1] if a > 0 else np.zeros(3); q = off[b] if b < n else np.zeros(3); u = np.arange(1, b - a + 1); off[a:b] = f(u)[:, None] * l + f(b - a + 1 - u)[:, None] * q
            an += off
        X = soles(D, an, s); an[:, 1] += np.maximum(0, -X[..., 1].min(1)); A[s] = an
    for s in 'LR': kn = P[:, I[s + ' Calf']].copy(); kn[:, 1] -= fl; leg_ik(D, pel, s, A[s], kn)
    return D, pel, con, fl

# ---------------------------------------------------------------- the way of the root
def ways(D, pel, cyc):
    chest = M.fk(D, pel)[:, I['Spine2']]; z = np.tile([0, 0, 1.], (len(D), 1)); c = (pel * .6 + chest * .4)[:, [0, 2]]; f = qv(D[:, I['Pelvis']], z) + qv(D[:, I['Spine2']], z); y = np.unwrap(np.arctan2(f[:, 0], f[:, 2])); return smooth(c, .45 if cyc else .2), smooth(y, .6 if cyc else .3)
class Clip: pass
def make(name, D, P, cyc=False, tags=None):
    c = Clip(); c.name = name; c.cyc = cyc; c.tags = tags or {}
    if cyc: per = len(D) - 1; go = P[-1, 0] - P[0, 0]; go[1] = 0; D = np.concatenate([D[:-1]] * 7); P = np.concatenate([P[:-1] + go * i for i in range(7)])   # a seamless stride: laid end to end seven times, the middle kept
    D, pel, con, c.floor = feet(D, P); r, y = ways(D, pel, cyc)
    if cyc: a, b = 2 * per, 5 * per + 1; D, pel, con, r, y = D[a:b], pel[a:b], con[a:b], r[a:b], y[a:b]   # three strides, closed: played round and round
    c.D, c.pel, c.con, c.r, c.y = D, pel, con, r, y; c.v = np.linalg.norm(np.gradient(r, axis=0), axis=1) * FPS; c.n = len(D); return c
def cut(c, a, b):
    o = Clip(); o.__dict__.update(c.__dict__)
    for k in ('D', 'pel', 'con', 'r', 'y', 'v'): setattr(o, k, getattr(c, k)[a:b])
    o.n = len(o.D); return o

# ---------------------------------------------------------------- what comes out
def pack(c):
    yi = yq(-c.y); D = qm(yi[:, None], c.D); L = unit(np.stack([D[:, i] if p < 0 else qm(qi(D[:, p]), D[:, i]) for i, p in enumerate(PAR)], 1)); L = np.where(L[..., 3:] < 0, -L, L); pel = qv(yi, c.pel - np.stack([c.r[:, 0], 0 * c.y, c.r[:, 1]], 1))
    dr = np.diff(c.r, axis=0, append=2 * c.r[-1:] - c.r[-2:-1]); dy = np.diff(c.y, append=2 * c.y[-1:] - c.y[-2:-1]); d = qv(yi, np.stack([dr[:, 0], 0 * dy, dr[:, 1]], 1)); return L[..., :3], pel, np.stack([d[:, 0], d[:, 2], dy], 1), c.con[:, 0] * 1 + c.con[:, 1] * 2
def write(clips, styles, out, credit):
    SP, SR = 1 / 16384, 1 / 65536; R, Pp, W, C, T, n = [], [], [], [], [], 0
    for c in clips:
        q, p, w, k = pack(c); R.append(np.round(q * 32767)); Pp.append(np.round(p / SP)); W.append(np.round(w / SR)); C.append(k); e = dict(n=c.name, st=c.st, a=n, b=n + c.n)
        if c.cyc: e['cyc'] = 1; e['v'] = round(float(np.mean(c.v)), 3)
        e.update(c.tags); T.append(e); n += c.n
    for a, w in ((Pp, 'pelvis'), (W, 'root')): m = max(np.abs(x).max() for x in a); assert m < 32767, (w, m)
    h = dict(fps=FPS, n=n, joints=J, parent=PAR, stepP=SP, stepR=SR, rig=dict(parent=M.par, off=np.round(M.off, 5).tolist(), leg=round(float(M.leg), 5), an=round(float(M.an), 5)), styles=styles, clips=T, credit=credit); H = json.dumps(h, separators=(',', ':')).encode(); H += b' ' * (-len(H) % 4)
    with open(out, 'wb') as f: f.write(struct.pack('<III', 0x4843524d, 1, len(H)) + H); [f.write(np.concatenate(x).astype('<i2').tobytes()) for x in (R, Pp, W)]; f.write(np.concatenate(C).astype('u1').tobytes())
    print(f'{out}: {n} frames, {n / FPS:.0f} s, {os.path.getsize(out) / 1e6:.2f} MB, {len(clips)} clips')
def report(c):
    f = M.fk(c.D, c.pel); sl, si = [], 0
    for k, s in enumerate('LR'):
        X = soles(c.D, f[:, I[s + ' Foot']], s); m = np.where(X[:, 0, 1] < X[:, 1, 1] - .002, 0, 1); p = X[np.arange(len(X)), m]; g = c.con[1:, k] & c.con[:-1, k] & (m[1:] == m[:-1]); sl += list(np.linalg.norm(np.diff(p, axis=0)[:, [0, 2]], axis=1)[g] * FPS * 100); si = max(si, -X[..., 1].min() * 1000)
    q = np.percentile(sl, [50, 95]) if sl else [0, 0]; dy = np.degrees(np.gradient(c.y)) * FPS
    print(f'{c.name:26s} {c.st:10s} {c.n / FPS:6.1f} s  v {c.v.min():.2f} {np.median(c.v):.2f} {c.v.max():.2f}  turn {np.abs(dy).max():4.0f}/s  bears {c.con[:, 0].mean():.2f} {c.con[:, 1].mean():.2f}  slide {q[0]:.1f}/{q[1]:.1f} cm/s  sink {si:.1f} mm  floor {c.floor * 100:+.1f} cm')

def main():
    plan = json.load(open(sys.argv[1])); out = sys.argv[3]; plan.update({k: os.path.join(sys.argv[2], plan[k]) for k in ('bvh', 'rb', 'cuts')}); clips = []; cuts = {r['STYLE_NAME']: r for r in csv.DictReader(open(plan['cuts']))}
    for st, L in plan['takes'].items():
        for e in L:
            f, tags = e['f'], {k: e[k] for k in ('rest', 'lame') if k in e}
            if f.startswith('rb:'): c = make(f[3:], *from_rb(os.path.join(plan['rb'], f[3:] + '.npz')), bool(e.get('cyc')), tags)
            else:   # cut where its own table says, with half a second more at each end while the ways are smoothed
                n = f[4:]; s, k = n.split('_'); a, b = int(cuts[s][k + '_START']), int(cuts[s][k + '_STOP']); w = e.get('t'); a, b = (a + int(w[0] * 60), min(b, a + int(w[1] * 60))) if w else (a, b); c = make(n, *from_bvh(os.path.join(plan['bvh'], n + '.bvh'), max(0, a - 30), b + 30), False, tags); c = cut(c, 15, c.n - 15)
            c.st = st; clips.append(c)
            if '--mide' in sys.argv: report(c)
    write(clips, plan['styles'], out, plan['credit'])
if __name__ == '__main__': main()
