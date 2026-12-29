"""How much is missing: from an eye of every spot that was not used to work out what is seen (.otros.vis, by mira.mjs <place> otros), the part of the picture where the file has nothing to draw.

python prueba.py <folder>/<place>
"""
import sys
import numpy as np

for w in sys.argv[1:]:
    X = np.load(w + ".visto.npz"); v = np.fromfile(w + ".otros.vis", np.uint32); S = np.load(w + ".spots.npz"); o = 0; miss = []
    for i in range(len(S["keys"])):
        c = int(v[o]); t, px = v[o + 1:o + 1 + c], v[o + 1 + c:o + 1 + 2 * c]; o += 1 + 2 * c; have = np.isin(X["of"][t], X["seen"][X["at"][i]:X["at"][i + 1]]); b = np.bincount(X["of"][t[~have]], px[~have]) if (~have).any() else np.zeros(1); miss.append([px[~have].sum() / (6 * 512 * 512) * 1e6, b.max()])
    m = np.array(miss); top = np.argsort(-m[:, 0])[:6]
    print(f"{w}: missing from one eye {m[:, 0].mean():.0f} millionths of the picture in the mean, {np.percentile(m[:, 0], 95):.0f} in the worst twentieth, {m[:, 0].max():.0f} at most; the largest hole in points of 512 to a right angle: {np.median(m[:, 1]):.0f}, {np.percentile(m[:, 1], 95):.0f}, {m[:, 1].max():.0f}; worst spots", [(S["keys"][i].tolist(), int(m[i, 0]), int(m[i, 1])) for i in top])
