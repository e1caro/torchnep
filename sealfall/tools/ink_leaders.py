"""ink_leaders.py - every leader drawn straight on the duel map: the figure on a torn patch of its own paper, no frame.

usage: python ink_leaders.py [--only ID,ID] [--out FOLDER]

  --only ID,ID   work on these pictures only, for example ch_vael,ch_vael_alt (default: all)
  --out FOLDER   where to write (default: ../ui/ld)

reads  ../art/ch_NAME.jpg and ch_NAME_alt.jpg (800x1120), and the clan of each leader from the CARDS table of ../index.html
writes ID.webp    the leader at rest, 600x472 with alpha
       ID_w.webp  the leader awakened, same size and place, the edge of the paper smouldering in the light of the clan
the lower left corner of each picture is empty paper: the page prints the power number there

table CUT, one row for each picture:
  scale, left, top    size of the source picture on the 600x472 canvas, its left side in canvas px, its first row as a part of the height
  dab                 place and size of the empty paper: middle x, middle y, half width, half height, in canvas px
  keep                what must stay whole (face, hands, held things) in px of the source picture: x, y, radius or x, y, x, y, radius
  outline             corners of the torn patch in canvas px, clockwise from the upper left
"""
import argparse
import io
import os
import re
import sys
import numpy as np
from PIL import Image, ImageDraw
from ink_lib import noise, grain, smooth, hexc, lum, load, resize, blank_mask, ndi

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(HERE, "..")
W, H, K = 600, 472, 1.5
LIMIT = 75000
PAPER = hexc("#f4ead3")
CORE = hexc("#e8dabb")
TAN = hexc("#a98a5e")
DAB = (102, 378, 88, 82)
GLOW = {
    "cinder": ("#ffc25a", "#ff7a1f", "#d8380f"),
    "tide": ("#eafaf6", "#86c9dc", "#2f7ea8"),
    "grove": ("#f1f7b4", "#a5cc48", "#3f7f2c"),
    "dusk": ("#efdcff", "#ab7ce6", "#5f3aa6"),
    "storm": ("#fffbd0", "#ffd83a", "#c98a10"),
    "stone": ("#ffffff", "#cbdce6", "#6f8798"),
}
DEEP = {"stone": 0.55}
CUT = {
    "ch_ashka": (0.62, 100, 0.105, None,
        [(362, 300, 120), (275, 553, 47), (625, 300, 625, 483, 47), (642, 563, 57)],
        [(150, 60), (215, 24), (320, 14), (400, 30), (425, 48), (470, 16), (545, 30), (572, 110), (560, 210), (578, 300), (566, 380), (575, 442), (480, 455), (330, 447), (190, 457), (110, 300), (124, 220), (138, 140)]),
    "ch_ashka_alt": (0.76, 55, 0.01, None,
        [(425, 208, 100), (215, 147, 37), (210, 233, 210, 370, 43), (617, 460, 33)],
        [(130, 60), (165, 22), (240, 16), (290, 50), (335, 45), (400, 36), (460, 58), (500, 50), (560, 30), (578, 100), (566, 200), (578, 300), (570, 400), (577, 445), (430, 455), (300, 446), (190, 457), (70, 290), (66, 200), (92, 130)]),
    "ch_brokk": (0.65, 70, 0.043, None,
        [(417, 167, 417, 250, 75), (358, 603, 80)],
        [(120, 40), (210, 22), (330, 14), (430, 24), (520, 18), (574, 60), (560, 160), (576, 260), (568, 350), (578, 440), (440, 454), (300, 446), (190, 457), (100, 290), (88, 200), (106, 110)]),
    "ch_brokk_alt": (0.73, 10, -0.012, None,
        [(342, 95, 73), (275, 150, 133, 317, 17), (192, 258, 37), (437, 358, 70), (650, 523, 40)],
        [(82, 160), (108, 100), (170, 70), (205, 16), (300, 14), (345, 60), (390, 120), (450, 140), (520, 70), (574, 100), (566, 200), (580, 300), (574, 400), (580, 445), (450, 456), (300, 447), (190, 457), (26, 290), (26, 200), (56, 178)]),
    "ch_dagna": (0.70, 36, 0.013, None,
        [(375, 147, 75), (385, 110, 45), (437, 508, 42), (362, 597, 40), (682, 113, 30)],
        [(60, 124), (110, 100), (160, 134), (215, 98), (235, 40), (300, 14), (370, 24), (425, 84), (456, 98), (474, 44), (505, 16), (555, 18), (582, 100), (566, 220), (580, 320), (570, 400), (578, 447), (430, 456), (300, 448), (190, 457), (60, 290), (72, 200)]),
    "ch_hollin": (0.86, 65, 0.045, None,
        [(378, 163, 77), (300, 408, 467, 408, 83)],
        [(250, 130), (300, 70), (318, 18), (400, 12), (470, 24), (482, 110), (545, 165), (572, 240), (564, 330), (580, 400), (574, 448), (430, 456), (300, 447), (190, 457), (60, 295), (150, 285), (215, 250), (228, 180)]),
    "ch_kestra": (0.65, 72, 0.022, None,
        [(610, 145, 77), (408, 375, 70), (483, 408, 567, 420, 17), (242, 483, 37), (350, 642, 442, 637, 27), (542, 153, 247, 458, 7)],
        [(95, 225), (165, 200), (225, 215), (268, 160), (330, 115), (395, 62), (420, 16), (510, 12), (562, 60), (556, 135), (505, 175), (520, 230), (572, 260), (564, 350), (578, 440), (440, 456), (300, 447), (190, 457), (74, 290)]),
    "ch_lazar": (0.72, 45, 0.04, None,
        [(420, 163, 70), (263, 200, 263, 292, 37), (253, 267, 33), (513, 617, 40)],
        [(110, 115), (170, 65), (235, 52), (290, 24), (370, 14), (440, 32), (500, 72), (540, 130), (555, 220), (578, 270), (568, 360), (580, 445), (430, 456), (300, 447), (190, 457), (60, 285), (72, 240), (100, 190)]),
    "ch_lazar_alt": (0.74, 15, 0.055, None,
        [(513, 192, 73), (162, 353, 47), (700, 300, 700, 392, 33), (708, 383, 30)],
        [(26, 120), (40, 44), (90, 18), (190, 16), (235, 62), (290, 88), (325, 32), (390, 18), (450, 42), (470, 90), (520, 66), (576, 105), (568, 200), (580, 300), (570, 400), (578, 447), (430, 456), (300, 447), (190, 457), (24, 285), (30, 200)]),
    "ch_liora": (0.62, 102, 0.065, None,
        [(405, 220, 100), (208, 533, 358, 575, 40)],
        [(140, 55), (200, 24), (280, 32), (340, 14), (410, 20), (470, 52), (530, 24), (570, 75), (560, 180), (576, 270), (566, 370), (576, 445), (440, 456), (300, 447), (190, 457), (118, 290), (110, 180)]),
    "ch_marga": (0.72, 80, 0.045, None,
        [(400, 187, 77), (292, 408, 517, 400, 50), (425, 550, 517, 617, 33)],
        [(120, 60), (200, 24), (300, 28), (370, 14), (440, 24), (520, 18), (576, 60), (562, 160), (578, 250), (568, 340), (580, 445), (430, 456), (300, 447), (190, 457), (92, 290), (106, 200), (94, 120)]),
    "ch_marga_alt": (0.72, 8, 0.03, None,
        [(412, 192, 77), (658, 250, 742, 187, 27), (697, 313, 30)],
        [(34, 150), (74, 84), (130, 54), (200, 62), (260, 34), (330, 24), (370, 16), (470, 18), (540, 32), (572, 80), (568, 180), (575, 280), (566, 370), (572, 447), (430, 456), (300, 447), (190, 457), (24, 285), (36, 220)]),
    "ch_nereo": (0.72, 80, 0.018, None,
        [(397, 175, 63), (167, 73, 200, 333, 13), (197, 327, 30), (200, 333, 220, 617, 12), (567, 542, 553, 592, 23)],
        [(172, 70), (178, 16), (225, 14), (250, 80), (290, 88), (322, 46), (375, 34), (430, 60), (470, 140), (520, 220), (556, 300), (580, 350), (572, 447), (430, 456), (300, 447), (190, 457), (60, 300), (110, 284), (150, 232), (160, 150)]),
    "ch_nereo_alt": (0.72, 65, -0.025, None,
        [(400, 192, 70), (163, 30, 197, 333, 15), (197, 333, 233, 550, 15), (192, 325, 33), (662, 495, 37)],
        [(120, 80), (138, 22), (195, 12), (228, 60), (290, 74), (350, 60), (430, 92), (500, 130), (545, 112), (578, 170), (568, 260), (580, 350), (570, 447), (430, 456), (300, 447), (190, 457), (72, 285), (86, 180)]),
    "ch_oma": (0.66, 75, 0.045, None,
        [(425, 250, 103), (658, 113, 642, 417, 20), (642, 467, 637, 667, 20), (642, 483, 45)],
        [(150, 75), (210, 44), (270, 60), (320, 42), (400, 46), (450, 72), (468, 22), (530, 14), (556, 60), (572, 150), (560, 250), (578, 330), (568, 447), (430, 456), (300, 447), (190, 457), (100, 290), (118, 180)]),
    "ch_oma_alt": (0.70, 56, 0.010, (96, 378, 78, 82),
        [(392, 208, 75), (325, 167, 458, 158, 30), (120, 90, 32), (137, 87, 175, 333, 22), (175, 333, 215, 560, 17), (172, 292, 37), (675, 563, 48)],
        [(80, 72), (100, 22), (180, 14), (218, 60), (270, 50), (330, 34), (390, 48), (440, 64), (500, 44), (560, 64), (578, 150), (566, 250), (580, 340), (572, 447), (430, 456), (300, 447), (190, 457), (68, 290), (78, 180)]),
    "ch_oren": (0.74, 18, 0.034, None,
        [(392, 175, 83), (380, 130, 45), (520, 463, 30), (517, 483, 514, 600, 12), (690, 290, 690, 560, 44)],
        [(110, 104), (170, 54), (250, 32), (340, 16), (430, 22), (500, 52), (560, 72), (578, 160), (566, 260), (580, 350), (570, 447), (430, 456), (300, 447), (190, 457), (80, 285), (92, 190)]),
    "ch_ravik": (0.8, 55, -0.025, None,
        [(378, 103, 77), (325, 242, 37), (450, 242, 37)],
        [(120, 92), (180, 62), (250, 52), (310, 24), (380, 18), (430, 46), (520, 42), (572, 92), (560, 180), (578, 270), (568, 360), (580, 447), (430, 456), (300, 447), (190, 457), (84, 290), (96, 180)]),
    "ch_ravik_alt": (0.66, 50, 0.012, None,
        [(417, 163, 103), (175, 283, 63), (642, 225, 67)],
        [(70, 66), (130, 34), (200, 62), (260, 32), (330, 14), (390, 32), (440, 62), (520, 34), (566, 62), (560, 150), (571, 250), (562, 350), (570, 447), (430, 456), (300, 447), (190, 457), (68, 290), (62, 180)]),
    "ch_rowan": (0.76, 75, 0.01, (98, 378, 80, 82),
        [(400, 130, 70), (163, 330, 33), (163, 358, 192, 575, 13), (603, 530, 37)],
        [(120, 64), (180, 24), (250, 52), (300, 42), (350, 16), (430, 16), (480, 52), (550, 32), (578, 110), (568, 200), (583, 290), (580, 447), (430, 456), (300, 447), (190, 457), (92, 290), (100, 170)]),
    "ch_rowan_alt": (0.76, 56, 0.0, (98, 378, 80, 82),
        [(437, 192, 70), (440, 140, 40), (212, 378, 40), (45, 75, 200, 58, 25), (75, 200, 155, 130, 25), (158, 233, 212, 378, 15), (212, 378, 334, 617, 13), (483, 475, 37)],
        [(66, 96), (74, 36), (130, 16), (200, 18), (252, 40), (310, 62), (370, 54), (440, 60), (500, 78), (548, 70), (578, 110), (564, 220), (580, 320), (570, 447), (430, 456), (300, 447), (190, 457), (70, 300), (62, 240), (70, 170)]),
    "ch_seren": (0.68, 60, -0.018, None,
        [(200, 117, 70), (203, 217, 43), (458, 130, 87), (570, 550, 567, 583, 23)],
        [(114, 110), (128, 48), (184, 18), (248, 30), (292, 74), (340, 34), (400, 14), (462, 42), (500, 110), (540, 160), (560, 240), (548, 330), (572, 420), (565, 450), (430, 456), (300, 447), (190, 457), (60, 292), (118, 250), (100, 180)]),
    "ch_seren_alt": (0.72, 32, -0.014, None,
        [(208, 80, 60), (233, 125, 283, 200, 23), (463, 225, 63), (645, 558, 37)],
        [(60, 140), (106, 76), (126, 26), (180, 14), (230, 42), (260, 100), (310, 110), (350, 96), (410, 88), (470, 120), (530, 130), (572, 180), (562, 270), (580, 350), (570, 447), (430, 456), (300, 447), (190, 457), (50, 290), (44, 210)]),
    "ch_teodor": (0.56, 128, 0.009, None,
        [(387, 200, 117), (405, 135, 60), (720, 677, 60), (233, 367, 350, 392, 43), (275, 317, 30)],
        [(200, 64), (260, 30), (330, 14), (430, 14), (500, 42), (540, 110), (566, 200), (574, 300), (572, 400), (562, 447), (430, 456), (300, 447), (190, 457), (160, 300), (152, 200), (176, 110)]),
    "ch_vael": (0.66, 62, 0.036, None,
        [(487, 217, 100), (92, 275, 63), (130, 125, 125, 217, 20)],
        [(46, 120), (74, 74), (116, 26), (170, 20), (198, 80), (222, 142), (260, 132), (306, 74), (338, 30), (420, 24), (500, 14), (560, 42), (572, 140), (562, 230), (578, 320), (570, 447), (430, 456), (300, 447), (190, 457), (74, 292), (66, 220)]),
    "ch_vael_alt": (0.74, 70, -0.02, None,
        [(458, 108, 83), (187, 133, 63), (187, 208, 242, 500, 20), (217, 392, 37), (522, 480, 40)],
        [(100, 114), (130, 54), (180, 24), (240, 26), (290, 60), (340, 24), (420, 14), (480, 32), (540, 62), (578, 120), (566, 220), (582, 310), (572, 447), (430, 456), (300, 447), (190, 457), (78, 285), (90, 190)]),
    "ch_vesper": (0.62, 85, 0.01, None,
        [(388, 158, 80), (350, 642, 437, 663, 43)],
        [(140, 84), (190, 34), (260, 20), (330, 12), (400, 20), (480, 28), (540, 62), (566, 140), (556, 240), (574, 330), (566, 447), (430, 456), (300, 447), (190, 457), (100, 285), (108, 180)]),
    "ch_vesper_alt": (0.56, 154, -0.004, (96, 378, 78, 82),
        [(417, 150, 83), (425, 105, 48), (125, 658, 43), (683, 700, 45)],
        [(172, 74), (220, 26), (300, 36), (370, 14), (440, 16), (520, 32), (570, 82), (580, 180), (568, 280), (582, 360), (574, 447), (430, 456), (300, 450), (190, 460), (90, 330), (112, 268), (146, 236), (158, 170)]),
    "ch_zeph": (0.73, 65, -0.02, None,
        [(203, 30, 230, 100, 20), (230, 100, 313, 333, 12), (263, 210, 33), (483, 150, 63), (508, 525, 37)],
        [(110, 154), (158, 104), (180, 22), (230, 16), (258, 80), (300, 108), (350, 72), (420, 52), (480, 82), (545, 110), (580, 180), (566, 270), (580, 360), (570, 447), (430, 456), (300, 447), (190, 457), (60, 295), (96, 230)]),
    "ch_zeph_alt": (0.8, 15, -0.058, None,
        [(163, 23, 50), (140, 0, 32), (175, 50, 325, 333, 13), (258, 242, 33), (447, 125, 83), (525, 430, 37)],
        [(32, 94), (58, 30), (110, 12), (165, 26), (205, 72), (250, 104), (320, 76), (380, 56), (460, 64), (540, 92), (578, 170), (566, 260), (580, 350), (572, 447), (430, 456), (300, 447), (190, 457), (24, 285), (34, 190)]),
}


def clans():
    with open(os.path.join(ROOT, "index.html"), encoding="utf8") as f:
        return dict(re.findall(r"def\('(ch_\w+)','(\w+)'", f.read()))


def flat_paper(a):
    small = resize(a, 200, 280)
    bl = ndi.binary_erosion(blank_mask(np.clip(small / np.percentile(small.reshape(-1, 3), 97, axis=0), 0, 1.03), 0.95), iterations=2)
    w = bl.astype(np.float32) + 1e-5
    top = np.percentile(small[bl], 60, axis=0) if bl.sum() > 200 else np.percentile(small.reshape(-1, 3), 97, axis=0)
    den = ndi.gaussian_filter(w, 26) + 0.02
    p = np.stack([(ndi.gaussian_filter(small[..., k] * w, 26) + 0.02 * top[k]) / den for k in range(3)], -1)
    return np.clip(a / resize(p, a.shape[1], a.shape[0]), 0, 1.0)


def longer_brush(a, up):
    w = a.shape[1]
    x0, x1, deep = 84, 184, 44
    row = a[1:7].mean(0)
    t = np.linspace(0, 1, x1 - x0)[:, None]
    row[x0:x1] = a[1:30, x0 - 10:x0].mean((0, 1)) * (1 - t) + a[1:30, x1:x1 + 10].mean((0, 1)) * t
    far = np.stack([ndi.gaussian_filter(np.concatenate([np.repeat(row[None], 40, 0), a[:80]], 0)[..., k], (16, 26)) for k in range(3)], -1)[36]
    sky = np.empty((up, w, 3), np.float32)
    for n in range(up):
        q = up - n
        soft = np.stack([ndi.gaussian_filter1d(row[:, k], 1.5 + 0.7 * q) for k in range(3)], -1)
        m = float(smooth(0, 45, np.float32(q)))
        sky[n] = soft * (1 - m) + far * m
    sky *= (1 + 0.07 * (noise(up, w, 34, 21, 3) - 0.5) * smooth(0, 14, np.arange(up, 0, -1, dtype=np.float32))[:, None])[..., None]
    sky += (grain(up, w, 5) * 0.012)[..., None]
    under = a.copy()
    cols = np.arange(w, dtype=np.float32)
    mix = smooth(16, 0, np.arange(16, dtype=np.float32))[:, None] * np.maximum(smooth(92, 84, cols), smooth(174, 184, cols))[None]
    under[:16] = under[:16] * (1 - mix[..., None]) + sky[-1:] * mix[..., None]
    out = np.concatenate([np.clip(sky, 0, 1), under], 0)
    z, hh = 6, up + deep
    rng = np.random.default_rng(11)
    cx, cy = 165.0, up + 70.0
    for pale in (0, 1):
        im = Image.new("L", (w * z, hh * z), 0)
        d = ImageDraw.Draw(im)
        for n in range(34 if pale else 120):
            x = rng.uniform(102, 164)
            dx, dy = x - cx, -70.0
            r = float(np.hypot(dx, dy))
            ux, uy = dx / r, dy / r
            first = r - rng.uniform(12, 34)
            last = 81 + 13 * smooth(160, 105, np.float32(x)) + rng.uniform(-8, 7) - (6 if pale else 0)
            if last < r + 3:
                continue
            bend, thick = rng.normal(0, 1.5), rng.uniform(0.5, 0.8) if pale else rng.uniform(1.6, 2.9)
            for m in range(24):
                q = m / 23
                v = first + (last - first) * q
                side = bend * q * q
                px, py = cx + ux * v - uy * side, cy + uy * v + ux * side
                rad = z * 0.5 * thick * min(1.0, 0.35 + 2.4 * q) * (1 - q ** 2.6) + 0.8
                qx, qy = (px, py) if m == 0 else (lx, ly)
                d.line([(qx * z, qy * z), (px * z, py * z)], fill=255, width=max(1, int(2 * rad)))
                lx, ly = px, py
        ink = np.asarray(im.resize((w, hh), Image.LANCZOS)).astype(np.float32)[..., None] / 255
        ink *= smooth(hh, hh - 26, np.arange(hh, dtype=np.float32))[:, None, None]
        tone = np.array([0.34, 0.42, 0.52] if pale else [0.045, 0.06, 0.09], np.float32)
        out[:hh] = out[:hh] * (1 - ink * (0.75 if pale else 0.97)) + tone * ink * (0.75 if pale else 0.97)
    return out


def place(i):
    sc, left, top, dab, keep, line = CUT[i]
    a = load(os.path.join(ROOT, "art", i + ".jpg"))
    alt = i.endswith("_alt")
    y0 = top * a.shape[0]
    if not alt:
        a = flat_paper(a)
    up = 0
    if alt and top < 0:
        up = int(round(-y0)) + 2
        a = longer_brush(a, up) if i == "ch_zeph_alt" else np.concatenate([np.repeat(a[:1], up, 0), a], 0)
    h, w = a.shape[:2]
    f = sc * K
    b = resize(a, int(w * f), int(h * f))
    hh, ww = int(H * K), int(W * K)
    out = np.ones((hh, ww, 3), np.float32)
    inside = np.full((hh, ww), -99.0, np.float32)
    ox, oy = int(round(left * K)), int(round((-y0 - up) * f))
    bh, bw = b.shape[:2]
    yy, xx = np.mgrid[0:bh, 0:bw].astype(np.float32)
    dist = np.minimum(np.minimum(xx, bw - 1 - xx), np.minimum(yy, bh - 1 - yy) if not alt else bh - 1 - yy) / K
    cy0, cy1, cx0, cx1 = max(0, oy), min(hh, oy + bh), max(0, ox), min(ww, ox + bw)
    out[cy0:cy1, cx0:cx1] = b[cy0 - oy:cy1 - oy, cx0 - ox:cx1 - ox]
    inside[cy0:cy1, cx0:cx1] = dist[cy0 - oy:cy1 - oy, cx0 - ox:cx1 - ox]
    zones = [tuple(v * sc + (left, -y0 * sc)[n % 2] if n < len(z) - 1 else v * sc for n, v in enumerate(z)) for z in keep]
    return out, inside, line, dab or DAB, zones, alt


def zone_distance(zones, X, Y):
    best = np.full(X.shape, 999.0, np.float32)
    for z in zones:
        x0, y0, x1, y1 = z[:4] if len(z) == 5 else z[:2] * 2
        dx, dy = x1 - x0, y1 - y0
        t = np.clip(((X - x0) * dx + (Y - y0) * dy) / max(dx * dx + dy * dy, 1e-6), 0, 1)
        best = np.minimum(best, np.hypot(X - x0 - t * dx, Y - y0 - t * dy) - z[-1])
    return best


def check(i, zones, dab):
    for z in zones:
        for x, y in [z[:2], z[2:4]] if len(z) == 5 else [z[:2]]:
            room = min(x, W - x, y, H - y) - z[-1]
            over = max(abs(x - dab[0]) / (dab[2] + z[-1]), abs(y - dab[1]) / (dab[3] + z[-1]))
            if room < 26 or over < 0.98:
                print(f"  {i}: {x:.0f},{y:.0f} radius {z[-1]:.0f} has {room:.0f} px to the border, number {over:.2f}")


def distance(line, dab, zones):
    hh, ww = int(H * K), int(W * K)
    im = Image.new("L", (ww, hh), 0)
    d = ImageDraw.Draw(im)
    d.polygon([(x * K, y * K) for x, y in line], fill=255)
    m = np.asarray(im) > 0
    Y, X = np.mgrid[0:hh, 0:ww].astype(np.float32) / K
    cx, cy, rx, ry = dab
    m |= (np.abs((X - cx) / rx) ** 3.2 + np.abs((Y - cy) / ry) ** 3.2) < 1
    e = (ndi.distance_transform_edt(~m) - ndi.distance_transform_edt(m)) / K
    z = zone_distance(zones, X, Y)
    e = ndi.gaussian_filter(np.minimum(e, z - 25).astype(np.float32), 7 * K)
    return e, z, X, Y


def one_piece(e):
    e = ndi.grey_opening(e, footprint=np.hypot(*np.mgrid[-2:3, -2:3]) < 2.4)
    lab, n = ndi.label(e < 0)
    if n > 1:
        big = 1 + int(np.argmax(ndi.sum(e < 0, lab, range(1, n + 1))))
        far = ndi.distance_transform_edt(~((lab > 0) & (lab != big))).astype(np.float32) / K
        own = ndi.distance_transform_edt(lab != big).astype(np.float32) / K
        gone = smooth(7, 2, far) * smooth(0, 3, own)
        e = e * (1 - gone) + 9.0 * gone
    m = e < 1.5
    holes = ndi.binary_fill_holes(m) & ~m
    if holes.any():
        near = smooth(9 * K, 0, ndi.distance_transform_edt(~holes).astype(np.float32))
        deep = ndi.distance_transform_edt(m | holes).astype(np.float32) / K
        e = e * (1 - near) - deep * near
    return e.astype(np.float32)


def no_scraps(e_in, dabm):
    lab, n = ndi.label(smooth(0.8, -0.8, e_in) * (1 - dabm) > 0.25)
    if n < 2:
        return e_in
    main = lab == 1 + int(np.argmax(ndi.sum(lab > 0, lab, range(1, n + 1))))
    near = ndi.binary_dilation(main, iterations=5)
    scraps = ndi.gaussian_filter((ndi.binary_dilation((lab > 0) & ~main, iterations=8) & ~near).astype(np.float32), 1.0) * ~main
    return e_in * (1 - scraps) + 12 * scraps


def leader(i, clan, out_dir):
    pic, inside, line, dab, zones, alt = place(i)
    check(i, zones, dab)
    h, w = inside.shape
    s = sum(map(ord, i)) * 7
    d, z, X, Y = distance(line, dab, zones)
    k = K
    n0, n1 = noise(h, w, 62 * k, s, 3), noise(h, w, 20 * k, s + 1, 3)
    n2, n3 = noise(h, w, 7 * k, s + 2, 3), noise(h, w, 2.6 * k, s + 3, 2)
    wild = smooth(0.30, 0.80, noise(h, w, 75 * k, s + 9, 2))
    e = d + (n0 - 0.5) * 24 + (np.abs(n1 - 0.5) * 2 - 0.35) * (2 + 10 * wild) + (n2 - 0.5) * (1.8 + 4.4 * wild) + (n3 - 0.5) * 2.0
    border = np.minimum(np.minimum(X, W - X), np.minimum(Y, H - Y))
    e = np.maximum(e, 13 - border + (n1 - 0.5) * 7 + (n2 - 0.5) * 4)
    e = one_piece(e)
    fibre = grain(h, w, s + 4, 0.8)
    cloud = noise(h, w, 90 * k, s + 5, 3)
    streak = noise(h, w, 9 * k, s + 6, 3, (0.30, 8.0))
    sheet = PAPER * (0.985 + 0.03 * (cloud - 0.5) + 0.006 * fibre)[..., None]
    q = np.sqrt(np.clip((X - dab[0]) / (dab[2] + 2), 0, None) ** 2.6 + np.clip((dab[1] - Y) / (dab[3] + 2), 0, None) ** 2.6)
    dabm = smooth(1.12, 0.90, q + (streak - 0.5) * 0.42 + (n1 - 0.5) * 0.16) * smooth(0, 5, z)
    if alt:
        rim = 1.8 + 15.0 * noise(h, w, 38 * k, s + 7, 3) ** 2.4 * smooth(2, 16, z) + 3.0 * (n2 - 0.4)
        side = 15 - inside + (n0 - 0.5) * 26 + (n1 - 0.5) * 16 + (n2 - 0.5) * 8
        e_in = np.maximum(e + rim, np.minimum(side, z - 4))
        e_in = no_scraps(e_in, dabm)
        paint = smooth(0.8, -0.8, e_in)
        c = sheet * (1 - paint[..., None]) + pic * paint[..., None]
        lip = np.exp(-(np.clip(e_in, 0, None) / 1.6)) * (1 - paint)
        c = c * (1 - lip[..., None] * np.array([0.34, 0.42, 0.52]))
        c = c * (1 - (np.exp(-np.clip(-e_in, 0, None) / 5.0) * paint * 0.30)[..., None])
    else:
        T = 1 + (pic - 1) * smooth(2, 26, inside)[..., None]
        low = smooth(385, 435, Y)
        calm = 1 - low
        dark = smooth(0.70, 0.42, ndi.gaussian_filter(lum(T), 4 * K)) * smooth(330, 390, Y)
        low = low * (1 - dark)
        wet = e - 12 * low + (streak - 0.5) * (4 + 15 * low) + (n1 - 0.5) * 20 * (1 - 0.6 * low) + (n2 - 0.5) * 6 + (n3 - 0.5) * 4 + (n0 - 0.5) * 16
        fade = smooth(-24, -11, wet) * smooth(1, 12, z) * (1 - dark)
        pool = np.exp(-((wet + 25) / 5.0) ** 2) * (1 - fade) * calm * smooth(4, 20, z)
        T = np.maximum(T, 1e-3) ** (1 + 0.9 * pool[..., None])
        T = T * (1 - fade[..., None]) + fade[..., None]
        c = T * sheet
    brushed = sheet * (0.985 + 0.05 * (streak - 0.5))[..., None]
    c = c * (1 - dabm[..., None]) + brushed * dabm[..., None]
    base = c
    A = smooth(0.8, -0.8, e)
    worn = np.exp(-np.clip(-e, 0, None) / 2.6) * (0.35 + 0.65 * n1) + 0.36 * np.exp(-np.clip(-e, 0, None) / 10.0)
    c = base * (1 - np.clip(worn, 0, 1)[..., None] * (1 - TAN) * 0.62)
    write(c, A, os.path.join(out_dir, i + ".webp"))
    g0, g1, g2 = [hexc(x) for x in GLOW[clan]]
    v = noise(h, w, 24 * k, s + 8, 4)
    live = smooth(0.22, 0.62, 0.62 * noise(h, w, 40 * k, s + 10, 2) + 0.38 * v)
    by_dab = smooth(1.45, 0.95, np.sqrt(np.abs((X - dab[0]) / dab[2]) ** 2.6 + np.abs((Y - dab[1]) / dab[3]) ** 2.6))
    thin = ndi.gaussian_filter(np.maximum(0.8 * by_dab, smooth(20, 2, z)), 4 * k)
    e2 = one_piece(e + (6 + (v - 0.5) * 17) * (1 - 0.75 * thin) - 7 * smooth(16, 0, z))
    e3 = e2 * (1 + 1.1 * thin)
    e4 = e2 * (1 + 0.9 * by_dab)
    more = DEEP.get(clan, 0.0)
    scorch = smooth(-46 - 26 * more, -7 - 10 * more, e4) * (1 - 0.6 * more * dabm)
    burnt = np.array([0.44, 0.58, 0.70]) * (1 - more) + np.array([0.70, 0.68, 0.64]) * more
    c = base * (1 - scorch[..., None] * burnt)
    lit = np.exp(-np.clip(-e3 - 8, 0, None) / 22.0) * (e2 < 0) * (0.35 + 0.65 * live)
    c = c + g1 * (lit * 0.42)[..., None] * (0.30 + 0.70 * lum(base))[..., None]
    char = smooth(-18 - 7 * more, -10 - 5 * more, e3 + (n2 - 0.5) * 8)
    c = c * (1 - char[..., None]) + hexc("#160d0a") * char[..., None]
    vein = np.clip(1 - np.abs(n1 - 0.5) * 8, 0, 1) * smooth(-24, -12, e3) * live * 0.85
    c = c * (1 - vein[..., None]) + g1 * vein[..., None]
    dull = smooth(-6, -2, e2 + (n2 - 0.5) * 5)
    c = c * (1 - dull[..., None]) + g2 * dull[..., None]
    ember = np.clip(smooth(-11, -4, e2 + (n2 - 0.5) * 8) * live * (0.80 + 0.5 * v), 0, 1)
    c = c * (1 - ember[..., None]) + g1 * ember[..., None]
    white = np.clip(np.exp(-((e2 + 3.4) / 3.2) ** 2) * live * (0.35 + 0.9 * n1), 0, 1)
    c = c * (1 - white[..., None]) + g0 * white[..., None]
    A2 = smooth(1.4, -0.8, e2)
    glow = np.exp(-np.clip(e2, 0, None) / (9.0 + 4 * more)) * (0.22 + 0.62 * live + 0.14 * more) * smooth(1, 12 + 14 * more, border)
    At = A2 + glow * (1 - A2)
    halo = g2 * 0.55 + g1 * 0.45
    c = (c * A2[..., None] + halo * (glow * (1 - A2))[..., None]) / np.maximum(At, 1e-3)[..., None]
    write(c, At, os.path.join(out_dir, i + "_w.webp"))


def write(c, A, path):
    A = np.where(A < 0.012, 0, A)
    pm = resize(np.concatenate([np.clip(c, 0, 1) * A[..., None], A[..., None]], -1), W, H)
    al = np.clip(pm[..., 3], 0, 1)
    rgb = np.clip(pm[..., :3] / np.maximum(al, 1e-3)[..., None], 0, 1)
    al = np.where(al < 0.015, 0, al)
    lab, n = ndi.label(al > 0.05)
    if n > 1:
        body = lab == 1 + int(np.argmax(ndi.sum(al > 0.05, lab, range(1, n + 1))))
        al = al * ndi.binary_dilation(body, iterations=3) * ((lab == 0) | body)
    out = np.concatenate([rgb, al[..., None]], -1)
    im = Image.fromarray((np.clip(out, 0, 1) * 255 + 0.5).astype(np.uint8))
    for q in range(92, 40, -3):
        b = io.BytesIO()
        im.save(b, "WEBP", quality=q, method=4, alpha_quality=74)
        if len(b.getvalue()) <= LIMIT:
            break
    with open(path, "wb") as f:
        f.write(b.getvalue())
    print(os.path.basename(path), "quality", q, len(b.getvalue()) // 1000, "KB", flush=True)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--only", default="", metavar="ID,ID")
    ap.add_argument("--out", default=os.path.join(ROOT, "ui", "ld"), metavar="FOLDER")
    o = ap.parse_args()
    ids = [x for x in o.only.split(",") if x] or list(CUT)
    bad = [x for x in ids if x not in CUT]
    if bad:
        sys.exit("not in the table: " + ", ".join(bad))
    os.makedirs(o.out, exist_ok=True)
    who = clans()
    for i in ids:
        leader(i, who[i.replace("_alt", "")], o.out)


if __name__ == "__main__":
    main()
