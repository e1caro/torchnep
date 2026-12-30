# python solapa.py v1.npz        what of a picture is used twice: overlaps(U, F) -> (times each point is used, {(face, face): points}); apart(U, F, near) tells which piece each face must go to so that no piece lies over itself. Used by desplega.py
import sys, numpy as np
def overlaps(U, F, S=2048):
    n = np.zeros((S, S)); own = np.full((S, S), -1); hit = {}
    for k, f in enumerate(F):
        q = U[f] * S; a, b = np.floor(q.min(0)).astype(int), np.ceil(q.max(0)).astype(int); a = np.clip(a, 0, S - 1); b = np.clip(b, 0, S - 1); xs, ys = np.meshgrid(np.arange(a[0], b[0] + 1), np.arange(a[1], b[1] + 1)); d = (q[1][0] - q[0][0]) * (q[2][1] - q[0][1]) - (q[2][0] - q[0][0]) * (q[1][1] - q[0][1])
        if abs(d) < 1e-9: continue
        px, py = xs + 0.5 - q[0][0], ys + 0.5 - q[0][1]; v = (px * (q[2][1] - q[0][1]) - (q[2][0] - q[0][0]) * py) / d; w = ((q[1][0] - q[0][0]) * py - px * (q[1][1] - q[0][1])) / d; m = (v > 0.02) & (w > 0.02) & (v + w < 0.98); X, Y = xs[m], ys[m]; o = own[Y, X]
        for j in np.unique(o[o >= 0]): hit[(int(j), k)] = int((o == j).sum())
        own[Y, X] = k; n[Y, X] += 1
    return n, hit
def apart(U, F, near):
    """near: pairs of faces that share an edge in the picture. Grows pieces over them and leaves out what would lie over what the piece already has; what is left out makes a piece of its own."""
    _, hit = overlaps(U, F, 4096); foe = {}; nb = [[] for _ in F]
    for a, b in hit: foe.setdefault(a, set()).add(b); foe.setdefault(b, set()).add(a)
    for a, b in near: nb[a].append(b); nb[b].append(a)
    e1, e2 = U[F[:, 1]] - U[F[:, 0]], U[F[:, 2]] - U[F[:, 0]]; area = np.abs(e1[:, 0] * e2[:, 1] - e1[:, 1] * e2[:, 0]); piece = np.full(len(F), -1); k = 0
    for f in np.argsort(-area):
        if piece[f] >= 0: continue
        todo, ban = [f], set(); piece[f] = k; ban |= foe.get(int(f), set()); i = 0
        while i < len(todo):
            for g in nb[todo[i]]:
                if piece[g] < 0 and g not in ban: piece[g] = k; todo.append(g); ban |= foe.get(int(g), set())
            i += 1
        k += 1
    return piece, len(hit)
def charts(V, F, angle=62, small=14):
    """Which piece each face belongs to: pieces grow from the biggest faces while they look the same way (within angle of the piece's mean), and what stays small joins the neighbour with the longest border."""
    import heapq; c = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); A = np.linalg.norm(c, axis=1); n = c / (A[:, None] + 1e-20); ed = {}; nb = [[] for _ in F]
    for f, t in enumerate(F.tolist()):
        for i in range(3): a, b = t[i], t[(i + 1) % 3]; ed.setdefault((a, b) if a < b else (b, a), []).append(f)
    for (a, b), fs in ed.items():
        if len(fs) == 2: l = float(np.linalg.norm(V[a] - V[b])); nb[fs[0]].append((fs[1], l)); nb[fs[1]].append((fs[0], l))
    own = np.full(len(F), -1); lim = np.cos(np.radians(angle)); k = 0
    for f in np.argsort(-A):
        if own[f] >= 0: continue
        m = c[f].copy(); heap = [(0.0, int(f))]
        while heap:
            _, g = heapq.heappop(heap)
            if own[g] >= 0 or (g != f and A[g] > 1e-12 and n[g] @ m < lim * np.linalg.norm(m)): continue
            own[g] = k; m = m + c[g] * (g != f)
            for h, l in nb[g]:
                if own[h] < 0: heapq.heappush(heap, (1 - float(n[h] @ m) / (np.linalg.norm(m) + 1e-20), h))
        k += 1
    for turn in range(12):      # the small ones go to whom they touch most
        num = np.bincount(own, minlength=k); to = {}
        for f in np.where(num[own] < small)[0]:
            for g, l in nb[f]:
                if own[g] != own[f]: q = to.setdefault(int(own[f]), {}); q[int(own[g])] = q.get(int(own[g]), 0) + l
        if not to: break
        new = np.arange(k); done = set()
        for a in sorted(to, key=lambda a: num[a]):
            b = max(to[a], key=to[a].get)
            if a in done or b in done: continue
            new[a] = b; done |= {a, b} if num[b] < small else {a}
        own = new[own]
        while True:
            q = new[own]
            if (q == own).all(): break
            own = q
    return np.unique(own, return_inverse=True)[1].ravel(), ed
if __name__ == '__main__':
    d = np.load(sys.argv[1]); n, hit = overlaps(d['U'], d['F']); print('covered', round(float((n > 0).mean()), 3), 'twice', round(float((n > 1).mean()), 5), 'pairs', len(hit)); big = sorted(hit.items(), key=lambda t: -t[1])[:8]
    for (a, b), c in big: print(c, d['V'][d['F'][a]].mean(0).round(3), d['V'][d['F'][b]].mean(0).round(3))
