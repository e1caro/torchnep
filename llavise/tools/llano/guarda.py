"""Last step of tools/llano.mjs: what is seen from each spot, in bunches of some 30 triangles, and the file that the game reads.

python guarda.py <folder>/<place> <file>     reads what the other steps wrote, writes assets/llano/<place>.bin (js/llano.js reads it)

The file holds no corners: the game makes the pieces as always, and here is which of their corners and triangles are used from where.
"""
import json, os, sys, zlib
from pathlib import Path
import numpy as np
from mengua import FROM, M, ptr, u32p, units
from junta import SPOT

BUNCH, LEAST = int(os.environ.get("BUNCH", 28)), int(os.environ.get("LEAST", 6))   # triangles of a bunch; points of the picture (512 to a right angle) that a bunch must take up from somewhere in the spot; one that glows (a paper lantern, a flame) is seen however small it is
ENOUGH, MOST = 85000, 24   # a spot with more triangles than this all round (a market, a workshop) does without the least seen bunches of its small things, up to so many points


def zig(a): a = np.asarray(a, np.int64); return np.where(a < 0, -2 * a - 1, 2 * a).astype(np.uint64)


def pack(a):
    """Whole numbers from 0 up, seven bits to a byte."""
    a = np.asarray(a, np.uint64).reshape(-1); n = np.ones(len(a), np.int64)
    for k in range(1, 5): n += a >= (1 << (7 * k))
    at = np.cumsum(n) - n; out = np.zeros(int(n.sum()), np.uint8)
    for k in range(5): m = n > k; out[at[m] + k] = ((a[m] >> np.uint64(7 * k)) & np.uint64(127)) | np.where(n[m] > k + 1, 128, 0).astype(np.uint64)
    return out.tobytes()


def bunches(P, T, holes):
    """Order the triangles so that those together in place and in the way they look come together; where each bunch begins."""
    c = P[T].mean(1); n = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]); d = np.abs(n).argmax(1); side = np.zeros(len(T), int) if holes else d * 2 + (n[np.arange(len(T)), d] < 0)
    lo, hi = P.min(0), P.max(0); s = max(1e-6, (hi - lo).max()); q = np.minimum(1023, (c - lo) / s * 1023).astype(np.int64); m = np.zeros(len(T), np.int64)
    for b in range(10):
        for a in range(3): m |= ((q[:, a] >> b) & 1) << (3 * b + a)
    # a face of the thing that is wide is one side; what is small is not worth parting
    o = np.lexsort((m, side)); cut, n0 = [0], 0
    for i in range(1, len(T)):
        n0 += 1
        if n0 >= BUNCH or n0 >= 6 and side[o[i]] != side[o[i - 1]]: cut.append(i); n0 = 0
    return o, np.array(cut + [len(T)])


def tidy(I, n):
    """The triangles of a bunch, neighbours one after another: that is short to write."""
    I = np.ascontiguousarray(I, np.uint32); o = np.empty(len(I), np.uint32); M.meshopt_optimizeVertexCache(ptr(o, u32p), ptr(I, u32p), len(I), n); return o


def index(I):
    """Lists of triangles as meshoptimizer writes them, 60000 triangles at a time (vendor/three-addons/libs/meshopt_decoder.module.js reads them)."""
    out = []
    for i in range(0, len(I), 180000): a = np.ascontiguousarray(I[i:i + 180000], np.uint32); b = np.empty(len(a) * 6 + 64, np.uint8); n = M.meshopt_encodeIndexBuffer(b.ctypes.data, len(b), ptr(a, u32p), len(a)); out.append(b[:n].tobytes())
    return out


def main(w, out):
    Z = np.load(w + ".malla.npz"); S = np.load(w + ".spots.npz"); H = json.loads(Path(w + ".json").read_text(encoding="utf8")); U, P, R, keys = Z["unit"], Z["P"], S["where"], S["keys"]; nk = len(FROM); mats = H["mats"]
    n = Z["ntris"]; at = np.concatenate([[0], np.cumsum(n.reshape(-1))]); sat = np.concatenate([[0], np.cumsum(Z["nsrc"])]); T = Z["tris"]; total = int(R[..., 1].sum())
    first = {}   # one piece of each kind stands for all
    for u, t in enumerate(U[:, 1]): first.setdefault(int(t), u)
    order, cuts = {}, {}
    for t, u in first.items():
        p = P[U[u, 4]:U[u, 4] + sat[t + 1] - sat[t]]
        for k in range(nk):
            a = at[t * nk + k]; q = T[a:a + n[t, k]].reshape(-1, 3)
            if len(q): order[t, k], cuts[t, k] = bunches(p, q, mats[U[u, 2]]["holes"])
    # each triangle of the picture -> its bunch; the bunches are counted piece by piece and measure by measure
    of = np.zeros(total, np.int64); base = np.zeros((len(U), nk), np.int64); size = []; small = []; glow = []; nb = 0; little = np.linalg.norm(Z["box"][:, 3:] - Z["box"][:, :3], axis=1) < 1.5
    for u in range(len(U)):
        for k in range(nk):
            base[u, k] = nb; c = R[u, k, 1]
            if not c: continue
            o, cut = order[U[u, 1], k], cuts[U[u, 1], k]; g = np.repeat(np.arange(len(cut) - 1), np.diff(cut)); of[R[u, k, 0] + o] = nb + g; size.append(np.diff(cut)); small.append(np.full(len(cut) - 1, little[u] and not mats[U[u, 2]]["glow"])); glow.append(np.full(len(cut) - 1, mats[U[u, 2]]["glow"])); nb += len(cut) - 1
    size = np.concatenate(size); small = np.concatenate(small); least = np.where(np.concatenate(glow), 1, LEAST); seen = []; exact = []; test = []; v, v2 = (np.fromfile(w + e, np.uint32) for e in (".vis", ".otros.vis")); o = o2 = 0
    def look(v, o): c = int(v[o]); return o + 1 + 2 * c, np.bincount(of[v[o + 1:o + 1 + c]], v[o + 1 + c:o + 1 + 2 * c], nb), c
    for i in range(len(keys)):   # test: without the eye that prueba.py looks from; the file has that one too
        o, s, c = look(v, o); o2, s2, _ = look(v2, o2); test.append(np.flatnonzero(s >= least)); s = np.maximum(s, s2); L = np.flatnonzero(s >= least); over = size[L].sum() - ENOUGH; exact.append(c)
        if over > 0: q = L[small[L] & (s[L] < MOST)]; q = q[np.argsort(s[q], kind="stable")]; L = np.setdiff1d(L, q[:np.searchsorted(np.cumsum(size[q]), over) + 1])
        seen.append(L)
    assert o == len(v) and o2 == len(v2); each = np.array([size[s].sum() for s in seen]); ever = np.zeros(nb, bool)
    for s in seen: ever[s] = True
    print(f"{H['place']}: {nb} bunches, {ever.sum()} ever seen with {size[ever].sum() / 1e3:.0f}k triangles; from a spot {each.mean() / 1e3:.1f}k in the mean, {np.median(each) / 1e3:.1f}k, {each.max() / 1e3:.1f}k at most ({np.mean(exact) / 1e3:.1f}k triangles really seen), {np.mean([len(s) for s in seen]):.0f} bunches; {keys[each.argmax()].tolist()}")
    np.savez(w + ".visto.npz", of=of, seen=np.concatenate(test), at=np.cumsum([0] + [len(s) for s in test]))
    # a kind: the bunches that some piece of it shows somewhere
    use = {}
    for u in range(len(U)):
        t = U[u, 1]
        for k in range(nk):
            if (t, k) in cuts: m = ever[base[u, k]:base[u, k] + len(cuts[t, k]) - 1]; use[t, k] = m | use.get((t, k), False)
    kinds, num, pick_, idx_, len_ = {}, {}, [], [], []; corners = 0; nt = 0; cc = 0
    for t in range(len(sat) - 1):
        if not any(use[t, k].any() for k in range(nk) if (t, k) in use): continue
        kinds[t] = len(kinds); ns = int(sat[t + 1] - sat[t]); new = np.full(ns, -1, np.int64); nxt = 0; codes = []; lens = []
        for k in range(nk):
            if (t, k) not in use: lens.append([]); continue
            a = at[t * nk + k]; q = T[a:a + n[t, k]].reshape(-1, 3)[order[t, k]]; cut = cuts[t, k]; L = []; num[t, k] = np.cumsum(use[t, k]) - 1
            for g in np.flatnonzero(use[t, k]):
                L.append(cut[g + 1] - cut[g])
                for i in tidy(q[cut[g]:cut[g + 1]].reshape(-1), ns).tolist():
                    if new[i] < 0: new[i] = nxt; nxt += 1
                    codes.append(cc + new[i])
            lens.append(L)
        inv = np.zeros(nxt, np.int64); m = new >= 0; inv[new[m]] = np.flatnonzero(m); src = Z["src"][sat[t]:sat[t + 1]][inv]; pick_.append((nxt, zig(np.diff(src, prepend=0)))); idx_.append(np.array(codes)); cc += nxt; len_.append(lens); nt += sum(map(sum, lens))
    here = [u for u in range(len(U)) if int(U[u, 1]) in kinds and ever[base[u, 0]:base[u, 0] + sum(len(cuts[U[u, 1], k]) - 1 for k in range(nk) if (U[u, 1], k) in cuts)].any()]
    # the bunches as the game counts them: piece by piece, measure by measure, only those of its kind that are kept
    name = np.full(nb, -1, np.int64); c = 0
    for u in here:
        t = U[u, 1]
        for k in range(nk):
            if (t, k) in use: m = use[t, k]; b = base[u, k]; name[b:b + len(m)][m] = c + np.arange(m.sum()); c += int(m.sum())
    corners = sum(pick_[kinds[int(U[u, 1])]][0] for u in here)
    marks = mark(w, mats); print(f"    {len(marks) - len(np.unique(marks))} pieces look like another")
    # a spot is written as what is new and what is gone since the spot before it, a neighbour whenever there is one
    path, left = [0], set(range(1, len(keys)))
    while left: L = np.array(sorted(left)); d = np.abs(keys[L] - keys[path[-1]]) @ np.array([1, 2, 1]); path.append(int(L[d.argmin()])); left.discard(path[-1])
    was = np.zeros(0, np.int64); turns = []; sizes = []
    for i in path: s = np.sort(name[seen[i]]); x = np.setxor1d(was, s); turns.append(np.diff(x, prepend=-1) - 1); sizes.append(len(x)); was = s
    # the boxes of air, each spot as what changes since the spot before: how many alike, how many not, and so on
    Y = json.loads(Path(w + ".aire.json").read_text()); nb = (int(np.prod(Y["n"])) + 7) // 8; A = np.fromfile(w + ".aire", np.uint8).reshape(len(keys), nb)[path]; B = np.unpackbits(A, axis=1, bitorder="little"); X = B.copy(); X[1:] ^= B[:-1]; runs = np.diff(np.concatenate([[0], np.flatnonzero(np.diff(X.reshape(-1), prepend=0)), [X.size]])); print(f"    air: {Y['n']} boxes, {B.mean() * 100:.0f} % seen from a spot")
    lists = index(np.concatenate(idx_)); head = {"v": 1, "lists": [len(b) for b in lists], "spot": SPOT, "near": FROM[1], "air": Y, "measures": nk, "units": len(H["units"]), "kinds": len(kinds), "pieces": len(here), "bunches": c, "spots": len(keys), "corners": int(corners), "triangles": int(nt)}
    parts = {"kinds": pack([p[0] for p in pick_]), "pick": pack(np.concatenate([p[1] for p in pick_])), "measure": Z["measure"][list(kinds)].astype(np.uint8).tobytes(), "sizes": pack([v for L in len_ for l in L for v in [len(l), *l]]), "index": b"".join(lists), "marks": marks[U[here, 0]].tobytes(), "rest": pack(np.diff(np.sort(np.delete(marks, U[here, 0])).astype(np.int64), prepend=0)), "pieces": pack([kinds[int(U[u, 1])] for u in here]), "keys": pack(zig(np.diff(keys[path], axis=0, prepend=0))), "air": pack(runs), "eyes": S["eyes"][path].tobytes(), "turns": pack(sizes), "seen": pack(np.concatenate(turns))}
    head["parts"] = {k: len(b) for k, b in parts.items()}; h = json.dumps(head, separators=(",", ":"), ensure_ascii=False).encode(); z = lambda b: (lambda c: c.compress(b) + c.flush())(zlib.compressobj(9, zlib.DEFLATED, 31)); body = z(len(h).to_bytes(4, "little") + h + b"".join(parts.values())); Path(out).parent.mkdir(parents=True, exist_ok=True); Path(out).write_bytes(body)
    print(f"    {len(kinds)} kinds, {len(here)} pieces, {corners / 1e3:.0f}k corners on the card, {nt / 1e3:.0f}k triangles in the file; {len(body) / 1e6:.2f} MB: " + ", ".join(f"{k} {len(z(b)) / 1e3:.0f}" for k, b in parts.items()) + " kB")


def mark(w, mats):
    """What the game knows each piece by (js/llano.js, mark): the name of its material, step, corners, numbers, and where the first, the middle and the last corner lie, to 2 cm."""
    out = []; names = []
    for m in mats:
        h = 2166136261
        for c in m["name"]: h = ((h ^ ord(c)) * 16777619) & 0xFFFFFFFF
        names.append(h)
    ni = [u[3] for u in json.loads(Path(w + ".json").read_text(encoding="utf8"))["units"]]
    for i, (mat, step, _, p, *_r) in enumerate(units(w)):
        h = names[mat]
        for x in (step, len(p), ni[i], *np.floor(p[[0, len(p) >> 1, len(p) - 1]].astype(float) * 50 + 0.5).astype(np.int64).reshape(-1).tolist()): h = ((h ^ (x & 0xFFFFFFFF)) * 16777619) & 0xFFFFFFFF
        out.append(h)
    return np.array(out, np.uint32)


if __name__ == "__main__": main(*sys.argv[1:3])
