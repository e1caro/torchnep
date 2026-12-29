# python pliegues.py <arrays> <out> b_jacket: the pictures of the light file with the folds in them (then foto.py)
# Folds of a worn cloth, as heights in metres on the body at rest. Each comes from something that pulls or pushes: a bent elbow, an armpit, a waistband, a knee, a cuff that stops the sleeve.
import sys
from malla import *
from zapatos import noise3 as _n3
noise3 = lambda Q, seed: np.clip(.5 + .24 * _n3(Q, 1.0, seed), 0, 1)                             # 0..1, about one hump per unit of Q
def st(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
g = lambda x, w: np.exp(-(x / w) ** 2)
u_ = lambda v: v / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-12)
ridge = lambda p: (.5 + .5 * np.cos(2 * np.pi * p)) ** 1.6 - .36                                   # narrow crests, wide valleys: a cloth that is pushed, not a wave
WORN = {'b_jacket': dict(elbow=1.0, twist=1.0, cuff=1.0, armpit=1.0, waist=1.0, knee=.8, groin=.8)}


def joint(P, A, J, B, inner):
    """Along the limb from the joint (metres, towards the hand is positive), and which side: 1 where it bends, -1 behind it."""
    u, f = u_(J - A), u_(B - J); q = P - J; on = q @ u_(u + f) > 0; d = np.where(on[:, None], f, u); s = (q * d).sum(1); r = q - s[:, None] * d; i = u_(inner - f * (inner @ f)); return s, u_(r) @ i, np.linalg.norm(r, axis=1), u_(r) @ np.cross(f, i)


def bend(P, s, c, side, lam, reach):
    """What a bent joint does: a fan of folds that are close together inside it and open out round the limb, and a bag behind."""
    n = noise3(P * 26, 5) - .5; n2 = noise3(P * 60, 8) - .5; w = lam * (.75 + .85 * (1 - c) / 2); p = s / w + .42 * n * 2 + .22 * side + .12 * n2; e = g(s, reach * (.75 + .5 * (1 - c) / 2)); far = .30 + .70 * st(-.7, .6, c)
    return (ridge(p) * far * (.65 + .8 * noise3(P * 17, 11)) * .0105 + .0030 * st(.2, -.9, c) * g(s, .04)) * e


def folds(name, rig, P, N):
    k = WORN.get(name); o = np.zeros(len(P))
    if not k: return o
    for sd, sg in (('L ', 1), ('R ', -1)):
        S, E, H = rig[sd + 'UpperArm'], rig[sd + 'Forearm'], rig[sd + 'Hand']; m = np.nonzero(P[:, 0] * sg > abs(S[0]) - .10)[0]; Q = P[m]; L = np.linalg.norm(H - E); U = np.linalg.norm(E - S)
        s, c, r, side = joint(Q, S, E, H, u_(u_(H - E) - u_(E - S))); arm = st(abs(S[0]) - .01, abs(S[0]) + .035, Q[:, 0] * sg) * st(.115, .085, r); n = noise3(Q * 15, 3 + sg)
        o[m] += k['elbow'] * arm * bend(Q, s, c, side, .034, .066)
        a = np.arctan2(side, c) / (2 * np.pi); o[m] += k['twist'] * arm * .0060 * ridge(s / .070 + a * sg + .5 * n) * st(.42, .62, n) * st(.03, .07, abs(s)) * st(-U + .01, -U + .06, s) * st(L - .05, L - .09, s)      # the sleeve turned about the arm
        o[m] += k['cuff'] * arm * .0056 * ridge((s - L) / .024 + .35 * a * sg + .5 * n) * g(s - (L - .075), .026) * (.4 + .9 * noise3(Q * 22, 9))
        # from the armpit out to the chest, the back and the sleeve
        A = np.array([(abs(S[0]) - .028) * sg, S[1] - .062, S[2]]); q = P - A; rho = np.hypot(q[:, 0], q[:, 1]); th = np.arctan2(q[:, 1], -q[:, 0] * sg); f = st(.35, .8, abs(N[:, 2])); w = noise3(P * 13, 17 + sg)
        front = P[:, 2] > S[2]; way = np.where(front, -.25, -.55); w2 = noise3(P * np.array([19, 19, 6]), 27 + sg); o += k['armpit'] * .0075 * ridge(th / np.where(front, .52, .64) + 1.1 * w + 2.2 * rho + .3 * front) * g(rho - .062, .042) * st(.012, .035, rho) * f * (P[:, 0] * sg > 0) * g(th - way, .75) * st(.32, .62, w2)
        # knees: creases behind, a bag in front; over the boot the leg piles up
        T, C, F = rig[sd + 'Thigh'], rig[sd + 'Calf'], rig[sd + 'Foot']; m = np.nonzero((P[:, 0] * sg > 0) & (P[:, 1] < T[1] - .06) & (P[:, 1] > .30) & (abs(P[:, 0]) < .30))[0]; Q = P[m]; s, c, r, side = joint(Q, T, C, F, np.array([0, 0, -1.])); o[m] += k['knee'] * bend(Q, s, c, side, .042, .078) * st(T[1] - .08, T[1] - .14, Q[:, 1])
        q = P - np.array([.012 * sg, T[1] - .045, 0]); rho = np.hypot(q[:, 0], q[:, 1]); th = np.arctan2(q[:, 1], q[:, 0] * sg); o += k['groin'] * .0060 * ridge(th / .46 + .5 * noise3(P * 12, 23)) * g(rho - .075, .045) * st(.015, .05, rho) * st(.3, .8, abs(N[:, 2])) * (P[:, 0] * sg > 0) * (abs(P[:, 0]) < .22) * st(rig['Pelvis'][1] + .05, rig['Pelvis'][1], P[:, 1])
    # over the waistband the jacket sinks and breaks, at the sides more than in front
    y0 = rig['Spine'][1] + .075; n = noise3(P * np.array([9, 4, 9]), 31); body = abs(P[:, 0]) < rig['L UpperArm'][0] - .012; sides = .25 + .75 * st(.05, .12, abs(P[:, 0]))
    o += k['waist'] * body * sides * .0095 * ridge((P[:, 1] - y0) / .046 + 1.5 * n + 1.2 * abs(P[:, 0])) * g(P[:, 1] - y0, .040) * st(.30, .62, noise3(P * np.array([11, 7, 11]), 37))
    return o


def paint(src, out, name, S=2048):
    """The same folds for the light file, that has no triangles for them: into its relief picture, and a shade in their valleys into its colour (which the dense set shares)."""
    from PIL import Image
    p = load(f'{src}/{name}', 'body'); rig = Rig('f'); tri, bar = raster(p.uv, p.idx, S, .75); on = np.nonzero(tri >= 0)[0]; f = p.idx[tri[on]]; b = np.column_stack([1 - bar[on].sum(1), bar[on]]); P = sum(p.pos[f[:, i]] * b[:, i:i + 1] for i in range(3)); N = u_(sum(p.nrm[f[:, i]] * b[:, i:i + 1] for i in range(3))); fn = lambda q: folds(name, rig, q, N); h = fn(P); e = .0012
    a = np.where(abs(N[:, :1]) < .7, np.array([[1., 0, 0]]), np.array([[0, 1., 0]])); t = u_(np.cross(N, a)); q = np.cross(N, t); tilt = t * ((fn(P + t * e) - fn(P - t * e)) / (2 * e))[:, None] + q * ((fn(P + q * e) - fn(P - q * e)) / (2 * e))[:, None]
    T, B, n = frames(p.pos, p.nrm, p.uv, p.idx, tri[on], bar[on]); im = np.asarray(Image.open(f'{src}/{name}/body_n.png').convert('RGB').resize((S, S), Image.LANCZOS)).astype(float).reshape(-1, 3); s = im[on] / 127.5 - 1; want = u_(T * s[:, :1] - B * s[:, 1:2] + n * s[:, 2:] - tilt * .8); s = encode(want, T, B, n); s[:, 1] *= -1; im[on] = np.clip(s * 127.5 + 128, 0, 255); os.makedirs(f'{out}/{name}', exist_ok=True); Image.fromarray(np.uint8(im.reshape(S, S, 3))).save(f'{out}/{name}/body_n.png')
    c = np.asarray(Image.open(f'{src}/{name}/body_c.png').convert('RGB').resize((S, S), Image.LANCZOS)).astype(float).reshape(-1, 3); k = np.clip(-h / .0030, 0, 1)[:, None] * .30; up = np.clip(h / .0050, 0, 1)[:, None] * .07; c[on] = np.clip(c[on] * (1 - k * np.array([.85, 1.0, 1.1])) * (1 + up), 0, 255); Image.fromarray(np.uint8(c.reshape(S, S, 3))).save(f'{out}/{name}/body_c.png'); print(name, 'folds', np.round(np.percentile(h * 1000, [1, 50, 99]), 1), 'mm')


if __name__ == '__main__': paint(*sys.argv[1:4])
