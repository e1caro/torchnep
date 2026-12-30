"""Shared by the tools of this folder: where things are, the heads of the game as arrays, and ICT-FaceKit.
Lengths in millimetres from the point between the two eyeballs: x to the person's left, y up, z out of the face."""
import json, os
from functools import lru_cache
import numpy as np
from PIL import Image

TALLER = os.environ.get('ROSTROS', os.path.expanduser('~/Apps/llavise-taller/caras'))
GENTE = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../assets/people'))
FEM = set('espe madeja remedios paqui encarna seno vieja tejedora abuela purificacion pipota carmen zahra rocio padilla tiatomasa justa rufina itimad demandadera rosario vecina novicia'.split())
MORPHS = 'blinkL blinkR jaw aa ee oh uu pp smileL smileR frownL frownR browL browR browUp'.split()
fem = lambda n: n in FEM or (n[0] == 'f' and n[1:].isdigit())
F32 = np.float32


def step(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


@lru_cache(None)
def rigs(): return json.load(open(f'{GENTE}/rigs.json'))


def qmul(a, b):
    ax, ay, az, aw = a; bx, by, bz, bw = b
    return np.array([aw * bx + ax * bw + ay * bz - az * by, aw * by - ax * bz + ay * bw + az * bx, aw * bz + ax * by - ay * bx + az * bw, aw * bw - ax * bx - ay * by - az * bz])


def qrot(q, v): return qmul(qmul(q, [*v, 0]), [-q[0], -q[1], -q[2], q[3]])[:3]


def bones(name):
    """World places and turns (rest) of every bone, with the face bones of this head. Metres."""
    r = rigs()['f' if fem(name) else 'm']; own = rigs()['heads'].get(name, {}); P, Q = {}, {}
    def go(i):
        if i in P: return P[i], Q[i]
        t, q = np.array(own.get(r['joints'][i], r['t'][i]), float), np.array(r['q'][i], float)
        if r['parent'][i] >= 0: p, k = go(r['parent'][i]); t = p + qrot(k, t); q = qmul(k, q)
        P[i], Q[i] = t, q; return t, q
    for i in range(len(r['joints'])): go(i)
    return {n: (P[i], Q[i]) for i, n in enumerate(r['joints'])}


class Hoy:
    """A head as the game has it today (unpacked by saca.mjs)."""
    def __init__(s, name, root=None):
        s.name = name; s.dir = f'{root or TALLER + "/hoy"}/h_{name}'; s.meta = json.load(open(s.dir + '/meta.json')); s.fem = fem(name)
        rd = lambda k, t=F32: np.fromfile(f'{s.dir}/{k}.bin', t); s.raw = rd('head_pos').reshape(-1, 3).astype(float); s.uv = rd('head_uv').reshape(-1, 2).astype(float); s.nrm = rd('head_nrm').reshape(-1, 3).astype(float)
        s.tri = rd('head_idx', np.uint32).reshape(-1, 3).astype(int); s.J = rd('head_joints').reshape(-1, 4).astype(int); s.W = rd('head_weights').reshape(-1, 4)
        J = rigs()['f']['joints']; w = np.zeros(len(s.raw)); c = []
        for b in ('Bip01 LEye', 'Bip01 REye'): w = np.maximum(w, (s.W * (s.J == J.index(b))).sum(1))
        u, v = s.uv.T; s.ball = (u > .20) & (u < .352) & (v > .843) & (w > .9)
        for sg in (1, -1): k = s.ball & (s.raw[:, 0] * sg > 0); q = s.raw[k]; A = np.c_[2 * q, np.ones(len(q))]; x = np.linalg.lstsq(A, (q ** 2).sum(1), rcond=None)[0]; c.append(x[:3]); s.R = np.sqrt(x[3] + x[:3] @ x[:3]) * 1000    # the ball: a sphere through its points
        s.eyes = np.array(c); s.o = s.eyes.mean(0); s.pos = (s.raw - s.o) * 1000; s.mouth = ~s.ball & (u < .235) & (v > .60 + .75 * np.maximum(0, u - .13)); s.skin = ~(s.ball | s.mouth)

    def morph(s, k): return np.fromfile(f'{s.dir}/head_m_{k}.bin', F32).reshape(-1, 3).astype(float) * 1000


class Ict:
    """The common mesh. Groups by vertex: see the table in its README."""
    R = dict(face=(0, 9409), head=(9409, 11248), mouth=(11248, 13294), sockL=(13294, 13678), sockR=(13678, 14062), gums=(14062, 17039), teeth=(17039, 21451), eyeL=(21451, 23021), eyeR=(23021, 24591), wetL=(24591, 24795), wetR=(24795, 24999), blendL=(24999, 25023), blendR=(25023, 25047), occL=(25047, 25199), occR=(25199, 25351), lashL=(25351, 26035), lashR=(26035, 26719))
    FACES = dict(face=(0, 9230), head=(9230, 11144), mouth=(11144, 13226), sockL=(13226, 13630), sockR=(13630, 14034), gums=(14034, 17006), teeth=(17006, 21496), scleraL=(21496, 22296), irisL=(22296, 23094), scleraR=(23094, 23894), irisR=(23894, 24692), wetL=(24692, 24855), wetR=(24855, 25018), blendL=(25018, 25033), blendR=(25033, 25048), occL=(25048, 25176), occR=(25176, 25304), lashL=(25304, 25844), lashR=(25844, 26384))
    def __init__(s, f=None):
        z = np.load(f or f'{TALLER}/ict.npz'); s.mean = z['mean'].astype(float) * 10; s.I = z['ident'].astype(float) * 10; s.E = dict(zip(z['names'].tolist(), z['expr'].astype(float) * 10)); s.q = z['quads'].astype(int); s.tq = z['tquads'].astype(int); s.uv = z['uv'].astype(float)
        s.lm = np.array(LM68)

    def of(s, V, k): a, b = s.R[k]; return V[a:b]
    def tris(s, *k):
        f = np.concatenate([np.arange(*s.FACES[x]) for x in k]) if k else np.arange(len(s.q)); q = s.q[f]; t = np.concatenate([q[:, [0, 1, 2]], q[:, [0, 2, 3]]]); return t[(t[:, 0] != t[:, 2]) & (t[:, 1] != t[:, 2])]
    def cut(s, t):
        """The tips of the shoulders do not come: which triangles stay."""
        P = s.mean[t]; return ~((P[..., 1] < -112) & (np.abs(P[..., 0]) > 80)).any(1)
    def shape(s, w, V=None): return (s.mean if V is None else V) + np.tensordot(w, s.I[:len(w)], 1)


LM68 = [1225, 1888, 1052, 367, 1719, 1722, 2199, 1447, 966, 3661, 4390, 3927, 3924, 2608, 3272, 4088, 3443, 268, 493, 1914, 2044, 1401, 3615, 4240, 4114, 2734, 2509, 978, 4527, 4942, 4857, 1140, 2075, 1147, 4269, 3360, 1507, 1542, 1537, 1528, 1518, 1511, 3742, 3751, 3756, 3721, 3725, 3732, 5708, 5695, 2081, 0, 4275, 6200, 6213, 6346, 6461, 5518, 5957, 5841, 5702, 5711, 5533, 6216, 6207, 6470, 5517, 5966]


def normals(V, T):
    n = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]); o = np.zeros_like(V)
    for k in range(3): np.add.at(o, T[:, k], n)
    return o / (np.linalg.norm(o, axis=1, keepdims=True) + 1e-12)


def clay_today(h):
    """What gris.py wants: points, triangles, kind of each, of a head of today."""
    u = h.uv; b = h.ball; T = h.tri; m = np.where(b[T].all(1), 1, np.where(h.mouth[T].all(1), 4, 0)); r = np.linalg.norm((u[T].mean(1) - [.265, .93]) / .0205, axis=1); m[(m == 1) & (r < .8)] = 2; return h.pos, T, m


def clay_ict(I, V, skip=('wetL', 'wetR', 'blendL', 'blendR', 'occL', 'occR')):
    T, M = [], []
    for k, m in dict(face=0, head=0, mouth=4, sockL=0, sockR=0, gums=4, teeth=3, scleraL=1, scleraR=1, lashL=5, lashR=5).items():
        if k in skip: continue
        t = I.tris(k); t = t[I.cut(t)]; q = np.full(len(t), m)
        if m == 1: a = V[slice(*((21451, 22221) if k[-1] == 'L' else (23021, 23791)))]; c = (a.min(0) + a.max(0)) / 2; e = V[t].mean(1) - c; q[(np.hypot(e[:, 0], e[:, 1]) < 5.8) & (e[:, 2] > 0)] = 2
        T.append(t); M.append(q)
    return V, np.concatenate(T), np.concatenate(M)


def save_clay(f, **shapes):
    o = {'names': list(shapes)}
    for n, (v, t, m) in shapes.items(): o[n + '_v'], o[n + '_t'], o[n + '_m'] = v.astype(F32), t.astype(np.int32), m.astype(np.int8)
    np.savez(f, **o)


def glb(f):
    """The meshes of a plain GLB (no compression): {node name: dict(POSITION, indices, JOINTS_0, ...)} and the names of the joints of each."""
    import struct
    b = open(f, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; J = json.loads(b[20:20 + n]); B = b[28 + n:]; T = {5120: np.int8, 5121: np.uint8, 5122: np.int16, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}; K = dict(SCALAR=1, VEC2=2, VEC3=3, VEC4=4, MAT4=16)
    def acc(i):
        a = J['accessors'][i]; v = J['bufferViews'][a['bufferView']]; t = np.dtype(T[a['componentType']]); k = K[a['type']]; o = v.get('byteOffset', 0) + a.get('byteOffset', 0); st = v.get('byteStride', t.itemsize * k)
        x = np.stack([np.frombuffer(B, t, k, o + st * r) for r in range(a['count'])]) if st != t.itemsize * k else np.frombuffer(B, t, a['count'] * k, o).reshape(-1, k)
        return x / np.iinfo(t).max if a.get('normalized') else x
    out = {}
    for nd in J['nodes']:
        if 'mesh' not in nd: continue
        for i, p in enumerate(J['meshes'][nd['mesh']]['primitives']):
            d = {k: acc(v) for k, v in p['attributes'].items()}; d['indices'] = acc(p['indices']).reshape(-1, 3).astype(int); d['joints'] = [J['nodes'][q]['name'] for q in J['skins'][nd['skin']]['joints']] if 'skin' in nd else None; out[nd.get('name', '?') + ('' if not i else f'_{i}')] = d
    return out
