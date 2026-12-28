"""Numbers for a clip. Gaits: how fast the part of the foot that carries the weight moves over the ground (cm/s), how far it sinks or floats (mm), the sharpest change in the knee's speed
(degrees per frame per frame at 60 fps; a pop shows as a spike). Acts: the same for feet that ought to stand still, and the sharpest turn of any joint."""
from rig import *
def contacts(r, p, s):
    i = r.id[f'{s} Foot']; q = qm(p.rq(i), qi(r.wq[i])); a = p.pos(i); return a + qv(q, A(0, -r.an, r.heel)), a + qv(q, A(0, -r.an, r.ball))
def knee(r, p, s): a, c, e = p.pos(f'{s} Thigh'), p.pos(f'{s} Calf'), p.pos(f'{s} Foot'); return math.degrees(math.acos(clamp(float(np.dot(unit(c - a), unit(e - c))), -1, 1)))
def check(r, P, m, fps):
    n = len(P) - 1; g = m['kind'] == 'gait'; dt = m['T'] / n if g else 1 / fps; v = m['v'] if g else 0; slide, sink, pop = [], [], 0; full = g or m['mask'] == 'full'
    if full:
        for s, o in (('L', 0), ('R', .5)):
            C = [contacts(r, p, s) for p in P]; k = [knee(r, p, s) for p in P]
            for i in range(n):
                h = 0 if C[i][0][1] + C[i + 1][0][1] < C[i][1][1] + C[i + 1][1][1] - .002 else 1; a, b = C[i][h], C[i + 1][h]; ph = ((i + .5) / n + o) % 1
                if (g and .02 < ph < m['duty'] - .02) or (not g and max(a[1], b[1]) < .012): slide.append(hypot(b[0] - a[0], b[2] - a[2] + v * dt) / dt * 100); sink.append(abs(a[1]) * 1000)
            f = (1 / 60 / dt) ** 2; pop = max(pop, max(abs(k[(i + 1) % n if g else i + 1] - 2 * k[i] + k[i - 1]) for i in range(0 if g else 1, n)) * f)
    turn = max(math.degrees(np.linalg.norm(qlog(qm(qi(P[i].q[j]), P[i + 1].q[j])))) / dt for i in range(n) for j in r.body); d = lambda L, q: round(float(np.percentile(L, q)), 1) if L else None
    return dict(slide=d(slide, 50), slide95=d(slide, 95), sink=d(sink, 95), knee=round(pop, 1), turn=round(turn), close=round(float(max(math.degrees(np.linalg.norm(qlog(qm(qi(P[0].q[j]), P[-1].q[j])))) for j in r.body)), 2) if g else None)
def show(R):
    for s, L in R.items():
        print(f'{s}  clip      slide cm/s med/95%   sink mm   knee deg/fr2   fastest joint deg/s')
        for n, c in L.items(): print(f"   {n:9} {str(c['slide']):>7} {str(c['slide95']):>7} {str(c['sink']):>10} {c['knee']:>10} {c['turn']:>10}")
