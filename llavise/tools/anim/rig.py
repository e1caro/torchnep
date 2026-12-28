"""The skeleton of the cast, posed in the space of the figure (metres, +Y up, +Z ahead, +X the figure's own left).
Pose has the same verbs as js/people.js (foot, hand, spine, turn, fist), so a pose written here reads like one written there.
Quaternions are [x, y, z, w]. Blender armatures are built with every bone's frame equal to the glTF joint frame, so keys move across unchanged."""
import json, os, math
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); PEOPLE = os.path.join(HERE, '..', '..', 'assets', 'people')
sin, cos, pi, hypot, atan2 = math.sin, math.cos, math.pi, math.hypot, math.atan2
TAU = 2 * pi
A = lambda *v: np.array(v, float)
clamp = lambda x, a=0., b=1.: a if x < a else b if x > b else x
mix = lambda a, b, t: a + (b - a) * t
def smooth(a, b, x): x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x)
def unit(v): n = np.linalg.norm(v); return v / n if n > 1e-12 else v
def qm(a, b): ax, ay, az, aw = a; bx, by, bz, bw = b; return A(aw*bx+ax*bw+ay*bz-az*by, aw*by-ax*bz+ay*bw+az*bx, aw*bz+ax*by-ay*bx+az*bw, aw*bw-ax*bx-ay*by-az*bz)
def qi(q): return A(-q[0], -q[1], -q[2], q[3])
def qv(q, v): u = q[:3]; t = 2 * np.cross(u, v); return v + q[3] * t + np.cross(u, t)
def qa(axis, a): axis = unit(np.asarray(axis, float)); return np.append(axis * sin(a / 2), cos(a / 2))
def eul(x, y, z): return qm(qm(qa((0, 1, 0), y), qa((1, 0, 0), x)), qa((0, 0, 1), z))   # three.js 'YXZ'
def slerp(a, b, t):
    d = float(np.dot(a, b)); b = b if d >= 0 else -b; d = abs(d)
    if d > 0.9995: return unit(a + (b - a) * t)
    w = math.acos(min(1, d)); return (a * sin((1 - t) * w) + b * sin(t * w)) / sin(w)
def qlog(q): q = q if q[3] >= 0 else -q; n = np.linalg.norm(q[:3]); return A(0, 0, 0) if n < 1e-9 else q[:3] / n * 2 * atan2(n, q[3])
def qexp(w): n = np.linalg.norm(w); return A(0, 0, 0, 1) if n < 1e-9 else qa(w / n, n)
def qbasis(x, y, z):
    m = np.stack([x, y, z], 1); t = np.trace(m)
    if t > 0: s = math.sqrt(t + 1) * 2; return A((m[2, 1]-m[1, 2])/s, (m[0, 2]-m[2, 0])/s, (m[1, 0]-m[0, 1])/s, s/4)
    i = int(np.argmax(np.diag(m))); j, k = (i + 1) % 3, (i + 2) % 3; s = math.sqrt(max(1e-12, 1 + m[i, i] - m[j, j] - m[k, k])) * 2; q = np.zeros(4); q[i] = s / 4; q[j] = (m[j, i] + m[i, j]) / s; q[k] = (m[k, i] + m[i, k]) / s; q[3] = (m[k, j] - m[j, k]) / s; return q

class Rig:
    def __init__(self, sex):
        r = json.load(open(os.path.join(PEOPLE, 'rigs.json')))[sex]; self.sex = sex; self.joints = r['joints']; self.parent = r['parent']; self.t = np.array(r['t'], float); self.q = np.array([unit(np.array(x, float)) for x in r['q']])
        self.n = len(self.joints); self.id = {j.replace('Bip01 ', ''): i for i, j in enumerate(self.joints)}; self.kids = [[] for _ in self.joints]
        for i, p in enumerate(self.parent):
            if p >= 0: self.kids[p].append(i)
        self.order = []; st = [self.id['Pelvis']]
        while st: i = st.pop(0); self.order.append(i); st += self.kids[i]
        self.wq = np.zeros((self.n, 4)); self.wp = np.zeros((self.n, 3))
        for i in self.order:
            p = self.parent[i]; self.wq[i] = self.q[i] if p < 0 else qm(self.wq[p], self.q[i]); self.wp[i] = self.t[i] if p < 0 else self.wp[p] + qv(self.wq[p], self.t[i])
        self.limb = {}
        for s in 'LR':
            for k, a, b, c in (('leg', 'Thigh', 'Calf', 'Foot'), ('arm', 'UpperArm', 'Forearm', 'Hand')):
                ia, ib, ic = (self.id[f'{s} {x}'] for x in (a, b, c)); ax = unit(self.wp[ic] - self.wp[ia]); pole = A(0, 0, 1) if k == 'leg' else self.wp[ib] - self.wp[ia]; pole = unit(pole - ax * np.dot(pole, ax)); N = np.cross(ax, pole); L = {}
                for q, i in (('a', ia), ('b', ib)): h = qv(qi(self.wq[i]), N); h[0] = 0; h = unit(h); L[q] = qi(qbasis(A(1, 0, 0), h, np.cross(A(1, 0, 0), h)))
                self.limb[k + s] = dict(A=ia, B=ib, C=ic, la=np.linalg.norm(self.wp[ia] - self.wp[ib]), lb=np.linalg.norm(self.wp[ib] - self.wp[ic]), **L)
        self.restY = self.wp[self.id['Pelvis']][1]; self.an = self.wp[self.id['L Foot']][1]; self.leg = self.limb['legL']['la'] + self.limb['legL']['lb']; f = self.wp[self.id['L Foot']]; self.ball = self.wp[self.id['L Toe0']][2] - f[2]; self.heel = -0.045; self.footZ = f[2]
        self.body = [i for i in self.order if not any(p == self.id['Head'] for p in self.up(i))]
    def up(self, i):
        while self.parent[i] >= 0: i = self.parent[i]; yield i

class Pose:
    def __init__(self, rig, q=None, p=None): self.r = rig; self.q = (rig.q if q is None else q).copy(); self.p = (rig.t[rig.id['Pelvis']] if p is None else p).copy(); self.foots = {}
    def copy(self): c = Pose(self.r, self.q, self.p); c.foots = dict(self.foots); return c
    def ix(self, n): return self.r.id[n] if isinstance(n, str) else n
    def rq(self, n):
        i = self.ix(n); o = self.q[i]
        for p in self.r.up(i): o = qm(self.q[p], o)
        return o
    def pos(self, n):
        i = self.ix(n)
        if self.r.parent[i] < 0: return self.p.copy()
        o = self.r.t[i]
        for p in self.r.up(i): o = qv(self.q[p], o) + (self.p if self.r.parent[p] < 0 else self.r.t[p])
        return o
    def pq(self, i): p = self.r.parent[i]; return self.rq(p) if p >= 0 else A(0, 0, 0, 1)
    def turn(self, n, x=0, y=0, z=0): i = self.ix(n); p = self.pq(i); self.q[i] = qm(qm(qm(qi(p), eul(x, y, z)), p), self.q[i])
    def set(self, n, q, w=1): i = self.ix(n); self.q[i] = slerp(self.q[i], qm(qi(self.pq(i)), q), w)
    def spine(self, x=0, y=0, z=0):
        for n in ('Spine', 'Spine1', 'Spine2'): self.turn(n, x / 3, y / 3, z / 3)
    def ik(self, name, tgt, pole, w=1, soft=0.998):
        L = self.r.limb[name]; a = self.pos(L['A']); d = np.asarray(tgt, float) - a; l = clamp(np.linalg.norm(d), abs(L['la'] - L['lb']) + 0.02, (L['la'] + L['lb']) * soft); d = unit(d); b = unit(np.asarray(pole, float) - d * np.dot(pole, d))
        c = clamp((L['la'] ** 2 + l * l - L['lb'] ** 2) / (2 * L['la'] * l), -1, 1); n = unit(np.cross(d, b)); u = d * c + b * math.sqrt(1 - c * c); m = a + u * L['la']; e = unit(a + d * l - m)
        fr = lambda x, inv: qm(qbasis(x, n, np.cross(x, n)), inv); self.set(L['A'], fr(u, L['a']), w); self.set(L['B'], fr(e, L['b']), w); return l / (L['la'] + L['lb'])
    def foot(self, s, x, y, z, pitch=0, yaw=0, w=1, kx=0, toe=None):
        g = 1 if s == 'L' else -1; e = self.ik('leg' + s, (g * x, y, z), (g * (yaw * 0.9 + kx), 0.05, 1), w); self.set(f'{s} Foot', qm(eul(pitch, g * yaw, 0), self.r.wq[self.r.id[f'{s} Foot']]), w)
        if toe is not None: self.q[self.ix(f'{s} Toe0')] = self.r.q[self.ix(f'{s} Toe0')].copy(); self.turn(f'{s} Toe0', 0, 0, 0); self.set(f'{s} Toe0', qm(eul(pitch + toe, g * yaw, 0), self.r.wq[self.r.id[f'{s} Toe0']]), w)
        self.foots[s] = e; return e
    def hand(self, s, x, y, z, w=1, ex=0.45, ey=-0.7, ez=-0.55): g = 1 if s == 'L' else -1; self.ik('arm' + s, (g * x, y, z), (g * ex, ey, ez), w)
    def aim(self, s, up_, fore, out=0.12, w=1):
        """An arm by its angles, as a pendulum: up_ upper arm ahead of straight down, fore elbow bend, out away from the ribs."""
        g = 1 if s == 'L' else -1; L = self.r.limb['arm' + s]; f = lambda a, o: unit(A(g * sin(o), -cos(a) * cos(o), sin(a) * cos(o))); u, e = f(up_, out), f(up_ + fore, out * (1 - 1.1 * min(1, fore))); a = self.pos(L['A']); m = a + u * L['la']; self.ik('arm' + s, m + e * L['lb'], (m - (a + m + e * L['lb']) / 2) + A(g * 0.02, 0, -0.03), w)
    def wrist(self, s, flex=0, twist=0): i = self.ix(f'{s} Hand'); self.q[i] = qm(qm(self.q[i], qa((1, 0, 0), twist * (1 if s == 'L' else -1))), qa((0, 0, 1), flex))
    def fist(self, s, k, w=1, only=(1, 2, 3, 4), thumb=True):
        for f in only:
            for j in ('', '1', '2'): i = self.ix(f'{s} Finger{f}{j}'); self.q[i] = slerp(self.q[i], qm(self.r.q[i], qa((0, 0, 1), k * (1.25 if j else 0.95))), w)
        if thumb and k > 0.5:
            for j in '12': i = self.ix(f'{s} Finger0{j}'); self.q[i] = slerp(self.q[i], qm(self.r.q[i], qa((0, 0, 1), k * 0.7)), w)
    def lerp(self, o, w): 
        c = self.copy()
        for i in self.r.body: c.q[i] = slerp(self.q[i], o.q[i], w)
        c.p = mix(self.p, o.p, w); return c

class Clips:
    """The captured clips, as poses."""
    def __init__(self, rig, data): self.r = rig; self.c = json.load(open(os.path.join(data, f'clips_{rig.sex}.json')))
    def pose(self, name, t):
        c = self.c[name]; f = clamp(t * 30, 0, c['n'] - 1.001); i = int(f); u = f - i; o = Pose(self.r)
        for k, v in c['tracks'].items():
            n, kind = k.split('|'); j = self.r.joints.index(n) if n in self.r.joints else -1
            if j < 0 or j not in self.r.body: continue
            if kind == 'q': o.q[j] = slerp(np.array(v[i * 4:i * 4 + 4]), np.array(v[i * 4 + 4:i * 4 + 8]), u)
            elif kind == 't' and self.r.parent[j] < 0: o.p = mix(np.array(v[i * 3:i * 3 + 3]), np.array(v[i * 3 + 3:i * 3 + 6]), u)
        return o
