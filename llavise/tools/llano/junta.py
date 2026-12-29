"""Between mengua.py and mira.mjs: the triangles one after another for the graphics card, and the spots of the camera.

python junta.py <folder>/<place>     reads .malla.npz .json .eyes, writes .tri .cel .spots.npz .aire.json
"""
import json, sys
from pathlib import Path
import numpy as np
from mengua import FROM

AIR = 3.0   # metres of a box of air
SPOT, MOST = 4.0, 48   # metres of a spot; eyes looked from in each at the most


def spread(p, n):
    """n of these points, as far from each other as can be."""
    if len(p) <= n: return p
    got = [int(np.argmin(((p - p.mean(0)) ** 2).sum(1)))]; d = ((p - p[got[0]]) ** 2).sum(1)
    while len(got) < n: got.append(int(d.argmax())); d = np.minimum(d, ((p - p[got[-1]]) ** 2).sum(1))
    return p[got]


def main(w):
    Z = np.load(w + ".malla.npz"); H = json.loads(Path(w + ".json").read_text(encoding="utf8")); U, P, box = Z["unit"], Z["P"], Z["box"]; twin = U[:, 3]; nk, nu = len(FROM), len(U)
    flag = np.array([(1 if m["holes"] else 0) | (2 if m["two"] else 0) for m in H["mats"]], np.uint8); n = Z["ntris"]; at = np.concatenate([[0], np.cumsum(n.reshape(-1))]); T = Z["tris"]; R = np.zeros((nu, nk, 2), np.uint32); I, F, nt = [], [], 0
    for k in range(nk):   # measure by measure, piece by piece
        for u in range(nu): t = U[u, 1]; a = at[t * nk + k]; c = n[t, k]; I.append(T[a:a + c].astype(np.int64) + U[u, 4]); F.append(np.full(c, flag[U[u, 2]], np.uint8)); R[u, k] = nt, c // 3; nt += c // 3
    I, F = np.concatenate(I), np.concatenate(F)
    with open(w + ".tri", "wb") as f:
        np.array([nt, nu, nk], np.uint32).tofile(f); P[I].astype(np.float32).tofile(f); F.tofile(f); f.write(b"\0" * (-len(F) % 4)); R.tofile(f)
    E = np.fromfile(w + ".eyes", np.float32).reshape(-1, 3); key = np.floor(E / SPOT).astype(np.int64); lo = np.floor((E.min(0) - [40, 3, 40]) / AIR) * AIR; Path(w + ".aire.json").write_text(json.dumps({"from": lo.tolist(), "n": np.ceil((E.max(0) + [40, 6, 40] - lo) / AIR).astype(int).tolist(), "size": AIR})); keys, inv = np.unique(key, axis=0, return_inverse=True); inv = inv.reshape(-1); near = np.array(FROM[1:]); spots = []
    with open(w + ".cel", "wb") as f, open(w + ".otros.cel", "wb") as other:   # .otros: one eye of each spot that was not among them, for prueba.py
        np.array([len(keys)], np.uint32).tofile(f); np.array([len(keys)], np.uint32).tofile(other); some = np.random.default_rng(1)
        for i in range(len(keys)):
            e = E[inv == i]; o = keys[i] * SPOT; dm = np.concatenate([np.floor((e.min(0) - o) * 10), np.ceil((e.max(0) - o) * 10)]).clip(0, 255).astype(np.uint8); lo, hi = o + dm[:3] / 10, o + dm[3:] / 10; d = np.sqrt((np.maximum(0, np.maximum(box[:, :3] - hi, lo - box[:, 3:])) ** 2).sum(1)); k = np.searchsorted(near, d, side="right"); real = Z["measure"][U[:, 1], k]; use = np.flatnonzero((d < 125) & ~((twin == 1) & (k == 0)))
            q = spread(e, MOST).astype(np.float32); np.array([len(q), len(use)], np.uint32).tofile(f); q.tofile(f); (use * 8 + real[use]).astype(np.uint32).tofile(f); spots.append(dm)
            rest = e[~(e[:, None] == q[None]).all(2).any(1)]; x = (rest if len(rest) else e)[some.integers(max(1, len(rest)) if len(rest) else len(e))][None].astype(np.float32); np.array([1, len(use)], np.uint32).tofile(other); x.tofile(other); (use * 8 + real[use]).astype(np.uint32).tofile(other)
    np.savez(w + ".spots.npz", keys=keys, eyes=np.array(spots, np.uint8), where=R)
    print(f"{H['place']}: {len(keys)} spots, {len(E)} eyes, {nt / 1e3:.0f}k triangles in all measures")


if __name__ == "__main__":
    for w in sys.argv[1:]: main(w)
