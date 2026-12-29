"""Second step of tools/llano.mjs: every piece of the still world in four measures, each coarser than the one before.

python mengua.py <folder>/<place>      reads .json and .bin (saca.mjs), writes .malla.npz
What stands in many places (a window, a chair) is one kind, cut once.

The simplifying is done by meshoptimizer (Arseny Kapoulkine, MIT), taken from the Blender that is already on this PC (BLENDER=its folder).
"""
import ctypes, hashlib, json, os, sys, time
from pathlib import Path
import numpy as np

# from how many metres each measure is used, and how far (metres) it may stray: about one point of the picture of a phone (470 points to the radian)
FROM = [0.0, 4.0, 12.0, 28.0]
STRAY = [0.008, 0.018, 0.045, 0.08]
NORMAL = [4, 3, 1.5, 1]   # how much a bent normal counts: with less, the light runs over the edge of a clock case
LOCK, ABSOLUTE, PRUNE, PERMISSIVE = 1, 4, 8, 32
u32p, f32p = ctypes.POINTER(ctypes.c_uint32), ctypes.POINTER(ctypes.c_float)


def library():
    d = ctypes.CDLL(str(Path(os.environ.get("BLENDER", Path.home() / "Apps/Blender-5.3.1")) / "blender.shared/meshoptimizer.dll"))
    s = ctypes.c_size_t
    d.meshopt_simplifyWithAttributes.restype = s
    d.meshopt_simplifyWithAttributes.argtypes = [u32p, u32p, s, f32p, s, s, f32p, s, f32p, s, ctypes.c_void_p, s, ctypes.c_float, ctypes.c_uint, f32p]
    d.meshopt_encodeIndexBuffer.restype = s
    d.meshopt_encodeIndexBuffer.argtypes = [ctypes.c_void_p, s, u32p, s]
    d.meshopt_optimizeVertexCache.restype = None
    d.meshopt_optimizeVertexCache.argtypes = [u32p, u32p, s, s]
    d.meshopt_generateVertexRemap.restype = s
    d.meshopt_generateVertexRemap.argtypes = [u32p, u32p, s, ctypes.c_void_p, s, s]
    return d


M = library()
ptr = lambda a, t: a.ctypes.data_as(t)


def simplify(I, P, A, w, err, options):
    out, e = np.empty(len(I), np.uint32), ctypes.c_float()
    n = M.meshopt_simplifyWithAttributes(ptr(out, u32p), ptr(I, u32p), len(I), ptr(P, f32p), len(P), 12, ptr(A, f32p), A.shape[1] * 4, ptr(w, f32p), A.shape[1], None, 0, err, options, ctypes.byref(e))
    return out[:n].copy()


def clean(I, P):
    """Without the triangles that have no surface."""
    T = I.reshape(-1, 3); a, b, c = P[T[:, 0]], P[T[:, 1]], P[T[:, 2]]
    return T[(np.linalg.norm(np.cross(b - a, c - a), axis=1) > 1e-9)].reshape(-1).astype(np.uint32)


def units(where):
    H = json.loads(Path(where + ".json").read_text(encoding="utf8")); B = np.fromfile(where + ".bin", np.uint32); F = B.view(np.float32); o = 0
    for mat, step, nv, ni, col, twin, _ in H["units"]:
        P = F[o:o + nv * 3].reshape(-1, 3); o += nv * 3
        N = F[o:o + nv * 3].reshape(-1, 3); o += nv * 3
        U = F[o:o + nv * 2].reshape(-1, 2); o += nv * 2
        C = np.ones((nv, 3), np.float32)
        if col: C = F[o:o + nv * 3].reshape(-1, 3); o += nv * 3
        I = B[o:o + ni] if ni else np.arange(nv, dtype=np.uint32); o += ni
        yield mat, step, twin, P, N, U, C, I
    assert o == len(B), (o, len(B))


def same(P, Q, C, D):
    """The same thing in another place, turned as it may be, and perhaps a little wider or taller: made of the same triangles (that was looked at before), every corner about as far from the middle and from the corner before.
    And painted alike: one may be of another colour as a whole, but not one with a gilded foot and the other without."""
    d = np.sqrt(np.maximum(C, 0)) - np.sqrt(np.maximum(D, 0))
    if np.abs(d - d.mean(0)).max(initial=0) > 0.1: return False
    p, q = P - P.mean(0), Q - Q.mean(0); near = 0.15 * np.linalg.norm(p, axis=1).max() + 2e-3
    return np.abs(np.linalg.norm(p, axis=1) - np.linalg.norm(q, axis=1)).max() < near and np.abs(np.linalg.norm(np.diff(P, axis=0), axis=1) - np.linalg.norm(np.diff(Q, axis=0), axis=1)).max(initial=0) < near


def main(where):
    t0 = time.time(); H = json.loads(Path(where + ".json").read_text(encoding="utf8")); mats = H["mats"]; known, kinds = {}, []; U_, P_ = [], []; base = 0
    for n, (mat, step, twin, P, N, U, C, I) in enumerate(units(where)):
        m = mats[mat]
        if step == 2 and not twin: continue
        key = hashlib.md5(I.tobytes() + np.round(U * 256).astype(np.int32).tobytes() + repr((mat, twin, len(P))).encode()).digest(); T = next((k for k in known.get(key, []) if same(kinds[k]["P"], P, kinds[k]["C"], C)), None)
        if T is None:
            K = kind(m, P, N, U, C, I)
            if K is None: continue
            T = len(kinds); kinds.append(K); known.setdefault(key, []).append(T)
        p = P[kinds[T]["src"]]; U_.append([n, T, mat, twin, base]); P_.append(p); base += len(p)
    # kinds that came out the same in the end are one; a measure that is no smaller than the one before is that one
    one, to, keep = {}, [], []
    for K in kinds:
        h = hashlib.md5(K["src"].tobytes() + b"".join(len(x).to_bytes(4, "little") + x.tobytes() for x in K["I"])).digest()
        if h not in one: one[h] = len(keep); keep.append(K); K["as"] = [next(j for j in range(k + 1) if K["I"][j] is K["I"][k]) for k in range(len(FROM))]
        to.append(one[h])
    kinds = keep; U_ = np.array(U_, np.int64); U_[:, 1] = np.array(to)[U_[:, 1]]; P_ = np.vstack(P_).astype(np.float32); cut = np.append(U_[:, 4], len(P_)); box = np.array([[*P_[a:b].min(0), *P_[a:b].max(0)] for a, b in zip(cut[:-1], cut[1:])], np.float32)
    np.savez(where + ".malla.npz", unit=U_, P=P_, box=box, src=np.concatenate([K["src"] for K in kinds]), nsrc=[len(K["src"]) for K in kinds], measure=[K["as"] for K in kinds],
             tris=np.concatenate([x for K in kinds for k, x in enumerate(K["I"]) if K["as"][k] == k]), ntris=[[len(x) if K["as"][k] == k else 0 for k, x in enumerate(K["I"])] for K in kinds])
    n = np.array([[len(x) // 3 for x in K["I"]] for K in kinds]); all_ = n[U_[:, 1]]
    print(f"{H['place']}: {len(U_)} pieces of {len(kinds)} kinds, {len(P_) / 1e3:.0f}k corners; triangles at each measure {(all_.sum(0) / 1e3).round().astype(int).tolist()}k, {sum(len(x) for K in kinds for k, x in enumerate(K['I']) if K['as'][k] == k) / 3e3:.0f}k to be kept; {time.time() - t0:.0f} s")
    tally = np.zeros((len(mats), len(FROM)), np.int64); np.add.at(tally, U_[:, 2], all_); print("   ", ", ".join(f"{mats[i]['name']}{'*' if mats[i]['holes'] else ''} {'/'.join(str(round(v / 1e3)) for v in tally[i])}" for i in np.argsort(-tally[:, 0])[:16]))


def bits(I, p):
    """For each triangle, the number of the loose bit that it belongs to: what hangs together by its corners."""
    _, w = np.unique(np.round(p * 2000).astype(np.int64), axis=0, return_inverse=True); T = w.reshape(-1)[I.reshape(-1, 3)]; lab = np.arange(T.max() + 1)
    while True:
        m = lab[T].min(1); new = lab.copy()
        for a in range(3): np.minimum.at(new, T[:, a], m)
        new = new[new]
        if (new == lab).all(): break
        lab = new
    return np.unique(lab[T[:, 0]], return_inverse=True)[1].reshape(-1)


def surface(I, p, of, n):
    T = I.reshape(-1, 3); a, b, c = p[T[:, 0]], p[T[:, 1]], p[T[:, 2]]
    return np.bincount(of, np.linalg.norm(np.cross(b - a, c - a), axis=1) / 2, n)


def kind(m, P, N, U, C, I):
    I = clean(I, P)
    if not len(I): return None
    X = np.hstack([P, N, U, C]).astype(np.float32); X[:, 3:6] = np.round(X[:, 3:6] * 64) / 64; X[:, 8:11] = np.round(X[:, 8:11] * 128) / 128; X = np.ascontiguousarray(X + 0.0)
    r = np.empty(len(X), np.uint32); n = M.meshopt_generateVertexRemap(ptr(r, u32p), ptr(I, u32p), len(I), X.ctypes.data, len(X), X.shape[1] * 4); src = np.zeros(n, np.int64); used = np.flatnonzero(r != 0xFFFFFFFF)[::-1]; src[r[used]] = used
    Y = X[src]; p, A = np.ascontiguousarray(Y[:, :3]), np.ascontiguousarray(Y[:, 3:]); A[:, 5:] = np.sqrt(np.maximum(A[:, 5:], 0)); q = r[I]; long = (p.max(0) - p.min(0)).max(); out = []
    metres = 0.6 if m["rep"] and max(U.max(0) - U.min(0)) > 1.2 else 3.0   # pictures laid in metres, or a sheet of many small pictures
    if not m["holes"]:   # its loose bits: how much surface each has, and about how wide it is
        of = bits(q, p); many = of.max() + 1; whole = surface(q, p, of, many); T = q.reshape(-1, 3); lo, hi = np.full((many, 3), 1e9), np.full((many, 3), -1e9)
        for a in range(3): np.minimum.at(lo, of, p[T[:, a]]); np.maximum.at(hi, of, p[T[:, a]])
        wide = whole / (3 * np.maximum(np.linalg.norm(hi - lo, axis=1), 1e-3)); corner = np.zeros(len(p), np.int64); corner[T] = of[:, None]
    for k, e in enumerate(STRAY):
        if m["holes"] or not len(q): s = q   # leaves: simplifying cards leaves no leaf
        else:
            # a bar, a rail or a slat would be gone if it strayed by more than it is wide: a bit that loses a third of its surface (a ball: half) is cut again with half the freedom, unless it is less than a third of a point of the picture anyway
            T = q.reshape(-1, 3); of = corner[T[:, 0]]; done = np.zeros(many, bool); parts = []; matters = wide * 470 / max(FROM[k], 2) > 0.33; least = np.where(np.linalg.norm(hi - lo, axis=1) > 10 * wide, 0.67, np.where(wide * 470 / max(FROM[k], 2) > 2.5, 0.5, 0.3))   # a ball of few faces has less surface than a round one, and looks well
            for turn in range(5):
                f = e / 2 ** turn; now = ~done[of]
                if not now.any(): break
                w = np.array([f * NORMAL[k]] * 3 + [metres] * 2 + [f * (8 if k < 2 else 5)] * 3, np.float32); s = simplify(np.ascontiguousarray(T[now].reshape(-1)), p, A, w, f, ABSOLUTE | PERMISSIVE | (0 if turn else PRUNE)); mine = corner[s.reshape(-1, 3)[:, 0]]
                good = ~done & (~matters | (surface(s, p, mine, many) > least * whole)) if turn < 4 else ~done; parts.append(s.reshape(-1, 3)[good[mine]].reshape(-1)); done |= good
            s = np.concatenate(parts).astype(np.uint32)
            if not len(s) and long > e * 25 or len(s) > 0.8 * len(q): s = q   # not worth another list
        out.append(s); q = s
    return {"P": P, "C": C, "src": src, "I": out}


if __name__ == "__main__":
    for w in sys.argv[1:]: main(w)
