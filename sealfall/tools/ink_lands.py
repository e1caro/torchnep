"""ink_lands.py - paint the dark lands of the duel table: the landscape of each clan in ink, relit for the night, with a torn dry-brush edge.

usage: python ink_lands.py [--only CLAN,CLAN] [--side top|bot] [--size phone|pc] [--out FOLDER]
  --only   cinder tide grove dusk storm stone (default: all six)
  --side   top (land of the rival) or bot (land of the player) (default: both)
  --size   phone or pc (default: both)
  --out    folder for the pictures (default: ../ui)
  --edges  make only the shades and the bare paper (shade_*.webp, shadew_*.webp, gap.jpg, gapw.jpg)
  --lands  make only the lands (default: lands, shades and paper)

pictures: land_CLAN_top.webp 780x700, land_CLAN_bot.webp 780x960, landw_CLAN_top.webp 1600x376, landw_CLAN_bot.webp 1600x532
sources: ../ui/CLAN.jpg (landscapes 960x528), ../ui/table.jpg and ../ui/table_wide.jpg (parchment; painted here when they are missing)
"""
import argparse
import io
import os
import sys
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as ndi

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from ink_lib import noise, grain, smooth, hexc, lum, load, resize, ink_map, blank_mask

UI = os.path.join(HERE, "..", "ui")
CLANS = ["cinder", "tide", "grove", "dusk", "storm", "stone"]
SIZE = {"phone": dict(top=(780, 700), bot=(780, 960)), "pc": dict(top=(1600, 376), bot=(1600, 532))}
LIMIT = {"phone": 95 * 1024, "pc": 130 * 1024}
EDGE = {("top", "phone"): 518, ("bot", "phone"): 542, ("top", "pc"): 577, ("bot", "pc"): 611}
MEAN = 0.050
BLOCK = 0.116

LOOK = {
    "cinder": dict(light="#b48a74", pale="#7d5244", ink="#0b0605", high="#2b1714", low="#5d3428", fog="#583023", ground="#170c0a", sat=0.85, seed=23),
    "tide": dict(light="#7d9aa8", pale="#86a5b0", ink="#04080d", high="#132738", low="#38586a", fog="#385a68", ground="#0a1620", sat=0.85, seed=11, line=(1, 18, 0.45, 0.6)),
    "grove": dict(light="#84a077", pale="#76917a", ink="#050805", high="#3d563f", low="#3b573a", fog="#3a563b", ground="#0b130c", sat=0.80, seed=31),
    "dusk": dict(light="#928c9c", pale="#9690a3", ink="#07060a", high="#1b1527", low="#463c5b", fog="#3e3551", ground="#181322", sat=0.54, seed=41),
    "storm": dict(light="#a69064", pale="#8b959b", ink="#070706", high="#1b222b", low="#4c565d", fog="#4b565f", ground="#121210", sat=0.62, seed=53),
    "stone": dict(light="#8f8074", pale="#aeb9c4", ink="#080707", high="#2d2e33", low="#5d5957", fog="#5c636b", ground="#151313", sat=0.70, seed=61),
}

CUT = {
    "cinder": dict(th=0.52, drop=26, open=[(340, 150, 363, 185, 0.72)], deep=[(378, 486, 56), (320, 332, 40), (690, 960, 4)], top=[(0, 318), (52, 312), (130, 262), (200, 228), (278, 194), (282, 192), (308, 172), (330, 152), (345, 152), (362, 136), (384, 136), (392, 166), (440, 168), (455, 168), (470, 192), (500, 222), (530, 245), (560, 278), (620, 297), (700, 338), (740, 332), (775, 318), (840, 340), (905, 360), (960, 370)]),
    "tide": dict(th=0.80, drop=16, top=[(0, 180), (50, 180), (120, 192), (180, 196), (255, 214), (258, 194), (280, 190), (284, 170), (300, 146), (312, 146), (332, 172), (338, 222), (420, 232), (530, 244), (556, 258), (562, 262), (960, 262)],
                 solid=[(258, 198), (270, 195), (272, 200), (279, 200), (278, 193), (285, 192), (284, 186), (281, 183), (286, 180), (288, 172), (294, 164), (301, 158), (304, 154), (307, 152), (307, 147), (310, 147), (310, 153), (314, 156), (316, 160), (323, 164), (328, 171), (330, 180), (334, 183), (331, 187), (331, 192), (338, 193), (338, 201), (335, 204), (336, 220), (338, 232), (338, 242), (256, 242), (256, 216)]),
    "dusk": dict(th=0.42, drop=36, cap=372, top=[(0, 372), (300, 372), (302, 304), (330, 300), (336, 255), (345, 218), (358, 258), (372, 208), (400, 196), (412, 168), (436, 148), (490, 130), (520, 146), (634, 202), (640, 252), (656, 248), (700, 284), (708, 372), (960, 372)]),
    "storm": dict(th=0.58, drop=16, top=[(0, 196), (40, 196), (66, 190), (88, 180), (120, 178), (150, 188), (172, 196), (186, 184), (200, 150), (222, 120), (250, 100), (262, 103), (285, 126), (305, 160), (330, 188), (352, 198), (376, 186), (398, 200), (412, 190), (424, 180), (450, 202), (480, 200), (500, 190), (534, 172), (570, 200), (600, 206), (625, 198), (650, 204), (676, 184), (700, 156), (722, 176), (746, 198), (766, 188), (786, 168), (800, 156), (824, 180), (850, 200), (876, 188), (900, 204), (930, 220), (960, 224)]),
    "stone": dict(th=0.70, drop=22, deep=[(556, 960, 2)], top=[(0, 0), (470, 0), (490, 60), (520, 78), (540, 86), (549, 95), (551, 112), (557, 114), (562, 121), (568, 136), (580, 133), (590, 126), (598, 124), (606, 127), (613, 134), (620, 143), (630, 150), (636, 157), (642, 161), (648, 157), (660, 148), (672, 150), (681, 145), (690, 151), (698, 156), (710, 162), (722, 170), (736, 179), (746, 183), (758, 179), (768, 181), (780, 189), (792, 197), (803, 201), (808, 199), (822, 190), (830, 179), (840, 170), (854, 161), (858, 149), (866, 137), (880, 129), (892, 121), (908, 110), (960, 80)]),
}

LAMPS = {
    "tide": [(302, 183, 309, 193, 1.0), (312, 183, 319, 193, 1.0), (271, 209, 279, 221, 0.9), (321, 214, 328, 230, 0.9), (313, 214, 317, 220, 0.8)],
    "grove": [(203, 280, 217, 299, 1.0), (260, 282, 272, 300, 1.0), (248, 328, 260, 348, 1.0), (277, 329, 285, 347, 1.0), (706, 318, 722, 338, 0.5)],
    "dusk": [(388, 254, 426, 324, 0.55), (442, 186, 470, 246, 0.45), (574, 222, 592, 290, 0.35)],
    "storm": [(154, 233, 172, 254, 1.0), (98, 230, 111, 252, 0.8), (121, 232, 131, 252, 0.8), (344, 300, 352, 313, 1.0), (358, 302, 368, 314, 0.8)],
    "stone": [(418, 236, 470, 331, 0.62), (301, 176, 334, 226, 0.4), (554, 256, 580, 330, 0.5), (610, 288, 626, 332, 0.4), (301, 110, 322, 134, 0.4)],
}

SPECKS = {
    "storm": [(88, 409, 97, 418)],
}

LIGHTS = {
    "dusk": [(645, 404, 661, 420), (530, 410, 546, 437)],
}

CLEAN = {
    "cinder": [[(90, 0), (322, 0), (322, 60), (312, 100), (314, 140), (90, 140)]],
}

FAR_PEAK = dict(of="storm", poly=[(440, 276), (452, 250), (486, 226), (512, 200), (534, 172), (548, 184), (576, 212), (606, 240), (636, 262), (632, 276)], plain=1)
FAR_TWO = dict(of="storm", poly=[(640, 268), (668, 246), (712, 226), (752, 204), (776, 178), (800, 158), (822, 178), (850, 206), (880, 240), (906, 262), (900, 276), (780, 256), (740, 240), (700, 262)], plain=1)
FLANK = dict(poly=[(30, 136), (60, 146), (100, 164), (145, 210), (180, 220), (220, 250), (256, 288), (284, 330), (310, 364), (332, 388), (332, 506), (30, 506)], plain=1, crisp=5)
CLIFF = dict(poly=[(56, 20), (252, 20), (262, 75), (270, 110), (277, 150), (283, 240), (278, 262), (285, 306), (240, 264), (200, 240), (175, 221), (150, 202), (145, 212), (100, 164), (56, 110)], plain=1, crisp=4)
SNOWS = dict(poly=[(641, 163), (660, 147), (681, 144), (710, 161), (746, 182), (768, 180), (804, 201), (770, 235), (738, 262), (712, 228), (699, 206), (690, 193), (660, 180), (646, 172)], plain=1, crisp=5)
SLOPE = dict(poly=[(38, 300), (100, 280), (150, 260), (200, 236), (250, 208), (277, 194), (282, 300), (277, 446), (44, 446)], plain=1, crisp=5)
HILL = dict(poly=[(712, 344), (750, 326), (775, 316), (840, 336), (912, 356), (912, 384), (840, 366), (775, 350)], plain=1, crisp=5)
WOOD = dict(box=(300, 10, 512, 430), plain=1)
SEA = dict(box=(560, 236, 754, 420), plain=1)
OPEN_SEA = dict(box=(660, 236, 948, 352), plain=1)
FERNS = dict(box=(30, 424, 940, 516), plain=1)
TRUNK = dict(cut=[(0, 0), (216, 0), (213, 30), (207, 88), (240, 68), (262, 52), (278, 40), (295, 22), (318, 22), (290, 45), (330, 55), (330, 68), (305, 62), (282, 56), (262, 66), (240, 82), (220, 96), (206, 112), (203, 130), (196, 148), (190, 170), (186, 190), (180, 215), (177, 240), (174, 270), (173, 300), (176, 330), (182, 350), (194, 378), (212, 405), (225, 430), (225, 520), (0, 520)], plain=1)
ROCKS = dict(box=(430, 414, 930, 512), plain=1)
HOMES = dict(cut=[(0, 0), (898, 0), (898, 20), (908, 22), (900, 40), (885, 62), (877, 75), (874, 95), (875, 112), (882, 116), (895, 104), (910, 97), (925, 74), (929, 74), (918, 95), (932, 95), (932, 101), (915, 104), (900, 109), (886, 125), (882, 135), (880, 160), (879, 180), (882, 200), (883, 225), (886, 240), (887, 262), (891, 285), (897, 305), (904, 330), (915, 352), (925, 370), (934, 386), (960, 388), (960, 528), (0, 528)], crisp=8)
ELM = dict(poly=[(598, 26), (874, 26), (874, 196), (850, 200), (822, 226), (810, 236), (814, 262), (824, 276), (832, 310), (840, 340), (846, 370), (858, 392), (874, 398), (874, 408), (850, 414), (836, 424), (800, 424), (770, 414), (735, 422), (728, 416), (765, 396), (788, 384), (797, 366), (800, 340), (797, 310), (791, 284), (780, 262), (760, 246), (738, 232), (724, 226), (716, 212), (700, 213), (696, 224), (690, 246), (652, 232), (642, 188), (604, 170)], plain=1, crisp=4,
           body=[(781, 262), (793, 285), (800, 310), (804, 340), (804, 364), (792, 385), (765, 396), (735, 413), (730, 421), (770, 414), (800, 424), (834, 420), (842, 408), (852, 404), (866, 401), (856, 393), (845, 370), (839, 340), (832, 310), (822, 275), (812, 260), (807, 238), (788, 238)])
OLD_ELM = dict(poly=[(80, 40), (360, 40), (360, 205), (300, 262), (232, 236), (214, 256), (186, 262), (172, 290), (165, 330), (166, 372), (172, 390), (188, 402), (212, 416), (224, 432), (196, 434), (160, 434), (124, 424), (98, 420), (94, 410), (110, 398), (118, 372), (127, 340), (138, 306), (150, 264), (130, 238), (80, 222)], plain=1, crisp=4,
               body=[(152, 268), (140, 305), (129, 340), (119, 372), (111, 397), (95, 410), (100, 418), (124, 422), (160, 432), (195, 432), (222, 430), (212, 417), (188, 402), (172, 390), (165, 372), (164, 330), (170, 290), (174, 268)])
FAR_TREES = dict(poly=[(706, 236), (740, 228), (792, 262), (792, 352), (706, 352)], plain=1)
STONE_A = dict(cut=[(225, 367), (233, 357), (242, 353), (250, 353), (257, 360), (259, 385), (260, 402), (269, 403), (271, 416), (264, 422), (221, 422), (221, 404), (226, 402)], plain=1)
STONE_B = dict(cut=[(274, 392), (284, 382), (293, 387), (298, 400), (299, 415), (311, 418), (312, 425), (307, 427), (308, 444), (271, 446), (270, 425), (262, 420), (262, 415), (273, 414)], plain=1)
STONE_C = dict(cut=[(355, 373), (359, 366), (358, 359), (364, 356), (365, 351), (371, 352), (373, 357), (377, 361), (376, 367), (379, 373), (380, 400), (384, 430), (394, 437), (396, 444), (351, 444), (351, 432), (355, 428)], plain=1)
STONE_D = dict(cut=[(723, 376), (731, 366), (737, 364), (744, 370), (743, 385), (742, 402), (723, 402)], plain=1)
LANTERN = dict(cut=[(650, 391), (656, 391), (664, 403), (662, 420), (665, 426), (641, 426), (644, 420), (643, 403)])
SHIPS = [(803, 248, 842, 326, -88), (842, 248, 882, 326, -127), (763, 248, 804, 294, -48)]

SCENE = {
    ("cinder", "top", "phone"): [
        dict(do="ground", y0=430, y1=560, k=0.55),
        dict(s=1.22, x=-334, y=-78, fade=44)],
    ("tide", "top", "phone"): [dict(s=1.65, x=-342, y=-124)],
    ("grove", "top", "phone"): [
        dict(FERNS, s=2.3, x=-725, y=-612, flip=1, gain=0.7),
        dict(s=1.45, x=-194, y=-278)],
    ("dusk", "top", "phone"): [
        dict(FAR_TREES, s=1.0, x=-150, y=-52, haze=0.55, sink=(250, 310)),
        dict(do="meadow", y=316, amp=14, size=0.9, reach=150, light="#342c42"),
        dict(OLD_ELM, s=1.1, x=-206, y=-122, flip=1, haze=0.2),
        dict(STONE_A, s=1.0, x=370, y=-58, crisp=3, haze=0.12),
        dict(s=1.05, x=-357, y=-86),
        dict(do="meadow", y=378, amp=26, size=1.25, reach=230, light="#2e273a")],
    ("storm", "top", "phone"): [
        dict(do="bolt", seed=5, a=(668, -20), b=(578, 104), width=2.2),
        dict(s=1.12, x=-50, y=-132)],
    ("stone", "top", "phone"): [
        dict(SNOWS, s=1.5, x=-560, y=-110, haze=0.4),
        dict(box=(40, 30, 330, 440), s=1.25, x=-227, y=23, flip=1, haze=0.2, plain=1),
        dict(ROCKS, s=1.7, x=-90, y=-262, flip=1, gain=0.75),
        dict(s=1.15, x=-392, y=-58)],
    ("cinder", "bot", "phone"): [
        dict(do="ground", y0=770, y1=930, k=0.6),
        dict(s=1.30, x=-93, y=262, flip=1, fade=44, sink=(800, 890))],
    ("tide", "bot", "phone"): [dict(s=1.65, x=-435, y=221, flip=1)],
    ("grove", "bot", "phone"): [
        dict(FERNS, s=2.6, x=-860, y=-330, gain=0.7),
        dict(s=1.55, x=-459, y=64, flip=1)],
    ("dusk", "bot", "phone"): [
        dict(FAR_TREES, s=1.0, x=-560, y=322, haze=0.5, sink=(620, 680)),
        dict(do="meadow", y=684, amp=14, size=0.9, reach=150, light="#342c42"),
        dict(ELM, s=0.95, x=-86, y=303, flip=1, haze=0.2),
        dict(STONE_A, s=0.95, x=-70, y=305, crisp=3, haze=0.1),
        dict(s=1.0, x=145, y=298),
        dict(do="meadow", y=744, amp=22, size=1.1, reach=170, light="#2e273a"),
        dict(STONE_C, s=1.45, x=-440, y=200, crisp=3, gain=0.6),
        dict(STONE_A, s=1.7, x=222, y=134, flip=0, crisp=3),
        dict(do="meadow", y=838, amp=30, size=1.5, reach=260, light="#292232")],
    ("storm", "bot", "phone"): [
        dict(do="bolt", seed=9, a=(778, 60), b=(708, 470)),
        dict(s=1.12, x=-254, y=208, flip=1, sink=(728, 792)),
        dict(do="fog", y0=715, y1=850, k=0.8, tint="#39434b"),
        dict(do="meadow", y=866, amp=52, wide=420, size=1.3, reach=120, light="#2c2b22", slope=0.05)],
    ("stone", "bot", "phone"): [
        dict(SNOWS, s=1.6, x=-830, y=180, haze=0.4),
        dict(box=(40, 30, 330, 440), s=1.2, x=-110, y=370, haze=0.2, plain=1),
        dict(ROCKS, s=1.9, x=-760, y=0, gain=0.75),
        dict(s=1.15, x=69, y=270, flip=1)],
    ("cinder", "top", "pc"): [
        dict(HILL, s=1.9, x=-930, y=-370, haze=0.4),
        dict(SLOPE, s=1.35, x=-924, y=-124, flip=1, haze=0.2),
        dict(s=1.35, x=664, y=-107, flip=1)],
    ("tide", "top", "pc"): [
        dict(OPEN_SEA, s=1.35, x=-690, y=-94, haze=0.2, patch=SHIPS),
        dict(SEA, s=1.6, x=-940, y=-160),
        dict(s=1.60, x=402, y=-160, flip=1, patch=SHIPS[:2])],
    ("grove", "top", "pc"): [
        dict(WOOD, s=1.9, x=-480, y=-460, haze=0.2),
        dict(TRUNK, s=1.6, x=-90, y=-330, haze=0.25),
        dict(HOMES, s=1.50, x=280, y=-285, flip=1)],
    ("dusk", "top", "pc"): [
        dict(FAR_TREES, s=1.0, x=-90, y=-80, haze=0.5, sink=(240, 285)),
        dict(FAR_TREES, s=0.8, x=230, y=-14, flip=1, haze=0.6, sink=(240, 285)),
        dict(do="meadow", y=284, amp=12, size=0.8, reach=120, light="#342c42"),
        dict(ELM, s=1.0, x=-396, y=-112, haze=0.12),
        dict(STONE_A, s=0.95, x=290, y=-98, crisp=3, haze=0.1),
        dict(STONE_D, s=1.1, x=130, y=-135, crisp=3, haze=0.1),
        dict(s=0.85, x=985, y=-39),
        dict(do="meadow", y=318, amp=16, size=1.0, reach=120, light="#2e273a")],
    ("storm", "top", "pc"): [
        dict(FAR_TWO, s=1.7, sy=1.2, x=-1240, y=-40, haze=0.5, sink=(180, 280)),
        dict(FAR_PEAK, s=2.2, sy=1.7, x=-735, y=-180, haze=0.25, sink=(220, 310)),
        dict(do="bolt", seed=5, a=(405, -20), b=(436, 170)),
        dict(s=0.95, x=717, y=-111, flip=1, left=(740, 880))],
    ("stone", "top", "pc"): [
        dict(SNOWS, s=1.7, x=262, y=-84, flip=1, haze=0.4, sink=(190, 285)),
        dict(CLIFF, s=1.3, x=-140, y=-66, haze=0.25, sink=(220, 330)),
        dict(do="fog", y0=230, y1=420, k=0.6, x0=-200, x1=700, tint="#4b5258"),
        dict(s=1.08, x=880, y=-52, flip=1, fade=30),
        dict(FLANK, s=1.08, x=-50, y=-88, flip=1),
        dict(do="crack", a=(937, 78), b=(931, 376), size=1.0)],
    ("cinder", "bot", "pc"): [
        dict(SLOPE, s=1.6, right=(290, 390), x=-1094, y=-44, flip=1, haze=0.35),
        dict(s=1.62, x=520, y=-120, flip=1, left=(590, 760), wash=0.3),
        dict(do="fog", y0=420, y1=680, k=0.75, x0=250, x1=860, tint="#4a261c")],
    ("tide", "bot", "pc"): [
        dict(SEA, s=2.0, x=-1180, y=-144),
        dict(s=2.0, x=142, y=-144, flip=1)],
    ("grove", "bot", "pc"): [
        dict(WOOD, s=2.2, x=-810, y=-410, haze=0.15),
        dict(TRUNK, s=2.0, x=-205, y=-400, haze=0.25),
        dict(HOMES, s=1.85, x=80, y=-262, flip=1)],
    ("dusk", "bot", "pc"): [
        dict(FAR_TREES, s=1.3, x=-330, y=-80, haze=0.5, sink=(330, 390)),
        dict(FAR_TREES, s=1.0, x=60, y=26, flip=1, haze=0.6, sink=(330, 390)),
        dict(do="meadow", y=392, amp=14, size=1.0, reach=150, light="#342c42"),
        dict(ELM, s=1.2, x=-540, y=-76, haze=0.1),
        dict(STONE_A, s=1.2, x=400, y=-90, crisp=3, haze=0.08),
        dict(STONE_D, s=1.4, x=-900, y=-140, crisp=3, haze=0.08),
        dict(STONE_B, s=1.2, x=-190, y=-92, flip=1, crisp=3, haze=0.05),
        dict(LANTERN, s=1.1, x=-170, y=-36, crisp=3),
        dict(s=1.1, x=870, y=-27),
        dict(do="meadow", y=452, amp=18, size=1.3, reach=130, light="#2e273a")],
    ("storm", "bot", "pc"): [
        dict(FAR_TWO, s=2.2, sy=1.6, x=-1450, y=-10, haze=0.5, sink=(320, 440)),
        dict(FAR_PEAK, s=2.6, sy=2.0, x=-1190, y=-90, haze=0.3, sink=(350, 490)),
        dict(do="bolt", seed=9, a=(425, 40), b=(482, 250)),
        dict(s=1.4, x=330, y=-142, flip=1, left=(375, 445), rough=40)],
    ("stone", "bot", "pc"): [
        dict(SNOWS, s=2.3, sy=2.0, x=-142, y=-60, flip=1, haze=0.4, sink=(310, 420)),
        dict(CLIFF, s=1.55, x=-170, y=2, haze=0.3, sink=(320, 470)),
        dict(do="fog", y0=350, y1=560, k=0.6, x0=-200, x1=620, tint="#4b5258"),
        dict(s=1.45, x=660, y=-20, flip=1, fade=30),
        dict(FLANK, s=1.45, x=-578, y=-68, flip=1, left=(330, 400), rough=50),
        dict(do="crack", a=(748, 156), b=(738, 540), size=1.3)],
}


def linear(c):
    return np.where(c <= 0.04045, c / 12.92, ((np.clip(c, 0, None) + 0.055) / 1.055) ** 2.4)


def light_of(c):
    return linear(c) @ np.array([0.2126, 0.7152, 0.0722], np.float32)


def polygon(h, w, pts):
    im = Image.new("L", (w, h), 0)
    ImageDraw.Draw(im).polygon([tuple(p) for p in pts], fill=255)
    return np.asarray(im) > 0


KEEP = {}


def source(clan):
    if clan in KEEP:
        return KEEP[clan]
    raw = load(os.path.join(UI, clan + ".jpg"))
    T = ink_map(raw)
    for x0, y0, x1, y1 in SPECKS.get(clan, []):
        T[y0:y1, x0:x1] = np.minimum(T[y0:y1, x0:x1], 0.10)
    h, w = T.shape[:2]
    drawn = ~ndi.binary_opening(blank_mask(T), iterations=2)
    pad = np.pad(drawn, 40)
    body = ndi.binary_fill_holes(ndi.binary_closing(pad, iterations=26 if clan == "stone" else 9))[40:-40, 40:-40]
    body = ndi.binary_opening(body, iterations=5)
    if clan == "grove":
        solid = np.ones((h, w), np.float32)
    else:
        q = CUT[clan]
        xs, ys = zip(*q["top"])
        line = np.interp(np.arange(w), xs, ys)[None]
        Y = np.arange(h)[:, None]
        sure = Y < line
        drop = np.full((1, w), q["drop"], np.float32)
        for x0, x1, k in q.get("deep", []):
            drop[0, x0:x1] = k
        ok = (ndi.gaussian_filter(lum(T), 0.6) > q["th"]) & (Y < np.minimum(line + drop, q.get("cap", 9999)))
        lab, n = ndi.label(ok | sure)
        ids = np.unique(lab[sure])
        sky = np.isin(lab, ids[ids > 0])
        for x0, y0, x1, y1, th in q.get("open", []):
            sky[y0:y1, x0:x1] |= lum(T)[y0:y1, x0:x1] > th
        if "solid" in q:
            wall = polygon(h, w, q["solid"])
            sky &= ~(wall & ((ndi.distance_transform_edt(wall) > 2.6) | (lum(T) < 0.66)))
            sky |= wall & (ndi.distance_transform_edt(wall) <= 1.6) & (lum(T) > 0.80) & (np.arange(h)[:, None] < 212)
        solid = ndi.gaussian_filter((~sky).astype(np.float32), 0.7)
        if "cap" in q:
            low = np.linspace(0, 1, 34, dtype=np.float32)[:, None]
            open_ = sure[q["cap"] - 1:q["cap"]].astype(np.float32)
            solid[q["cap"]:q["cap"] + 34] = np.minimum(solid[q["cap"]:q["cap"] + 34], 1 - open_ * (1 - low))
    if clan == "storm":
        solid = solid * (1 - smooth(0.76, 0.93, ndi.gaussian_filter(lum(T), 1.2)))
    air = (np.clip(1 - solid, 0, 1) * body)[..., None].astype(np.float32)
    tone = ndi.gaussian_filter(T * air, (20, 20, 0)) / np.maximum(ndi.gaussian_filter(air, (20, 20, 0)), 0.02)
    tone = np.clip(tone, 0.12, 1.0)
    marks = np.clip(T / tone, 0, 1.0)
    if clan == "dusk":
        marks = marks * (0.06 + 0.94 * smooth(0.05, 0.34, lum(T)))[..., None]
    if "solid" in CUT.get(clan, {}):
        body = body | ndi.binary_dilation(polygon(h, w, CUT[clan]["solid"]), iterations=4)
    if clan in CLEAN:
        wipe = np.zeros((h, w), np.float32)
        for pts in CLEAN[clan]:
            wipe = np.maximum(wipe, polygon(h, w, pts).astype(np.float32))
        wipe = ndi.gaussian_filter(wipe, 9)
        marks = marks * (1 - wipe[..., None]) + wipe[..., None]
        tone = tone * (1 - wipe[..., None]) + wipe[..., None]
        solid = solid * (1 - wipe)
    r, g, b = raw[..., 0], raw[..., 1], raw[..., 2]
    fire = np.zeros((h, w), np.float32)
    if clan in ("cinder", "dusk"):
        fire = smooth(0.30, 0.62, r - b) * smooth(0.55, 0.85, r) * smooth(0.22, 0.42, g)
    L = lum(T)
    for x0, y0, x1, y1 in LIGHTS.get(clan, []):
        m = np.zeros((h, w), np.float32)
        m[y0:y1, x0:x1] = 1
        fire = np.maximum(fire, 0.75 * ndi.gaussian_filter(m, 0.7) * smooth(0.45, 0.75, L))
    lamp = np.zeros((h, w), np.float32)
    for x0, y0, x1, y1, k in LAMPS.get(clan, []):
        m = np.zeros((h, w), np.float32)
        m[y0:y1, x0:x1] = 1 if y1 - y0 < 30 else np.linspace(0.25, 1, y1 - y0, dtype=np.float32)[:, None]
        lamp = np.maximum(lamp, ndi.gaussian_filter(m, 0.8) * smooth(0.52, 0.22, L) * k)
    inside = ndi.distance_transform_edt(body).astype(np.float32)
    firm = ndi.distance_transform_edt(body | (solid < 0.5)).astype(np.float32)
    KEEP[clan] = dict(T=T, raw=raw, solid=solid, fire=fire, lamp=lamp, inside=inside, firm=firm, tone=tone, marks=marks)
    return KEEP[clan]


def grow(T, s, sw, sh, line=(2, 45, 0.75, 0.95)):
    times, push, sharp, reach = line
    r = np.clip(resize(T, sw, sh), 0, 1.02)
    L = np.clip(lum(r), 0.01, 1)
    M = L
    for i in range(times):
        curve = ndi.laplace(ndi.gaussian_filter(M, 0.75 * s))
        k = np.tanh(curve * push * s)
        up = ndi.maximum_filter(M, 3) - M
        dn = M - ndi.minimum_filter(M, 3)
        M = M + 0.22 * np.where(k < 0, -k * up, -k * dn)
    M = M + sharp * (M - ndi.gaussian_filter(M, reach * s))
    M = np.clip(M, 0, 1)
    return np.clip(r * (M / L)[..., None], 0, 1.05), M


def sky(h, w, look, seed, level):
    Y, X = np.meshgrid(np.arange(h, dtype=np.float32), np.arange(w, dtype=np.float32), indexing="ij")
    u = min(w, 1000)
    wx = (noise(h, w, u * 0.30, seed + 1, 3) - 0.5) * u * 0.24
    wy = (noise(h, w, u * 0.30, seed + 2, 3) - 0.5) * u * 0.12

    def warp(a, k=1.0):
        return ndi.map_coordinates(a, [np.clip(Y + wy * k, 0, h - 1), np.clip(X + wx * k, 0, w - 1)], order=1)

    t = np.clip(Y / (h * level) + (noise(h, w, u * 0.4, seed + 3, 3, (0.6, 1.5)) - 0.5) * 0.45, 0, 1) ** 1.2
    c = hexc(look["high"]) * (1 - t[..., None]) + hexc(look["low"]) * t[..., None]
    a = warp(noise(h, w, u * 0.34, seed + 4, 6, (0.50, 1.5)))
    b = warp(noise(h, w, u * 0.20, seed + 5, 6, (0.55, 1.4)), 0.7)
    body = smooth(0.30, 0.78, a)
    k = 0.72 + 0.50 * body
    for f, lev, dark in ((a, 0.44, 0.16), (a, 0.62, 0.12), (b, 0.56, 0.13)):
        step = smooth(lev - 0.012, lev + 0.035, f)
        rim = np.exp(-((f - lev) / 0.010) ** 2)
        k = k * (1 - dark * (1 - step)) * (1 - 0.10 * rim)
    k = k * (0.92 + 0.16 * noise(h, w, 9, seed + 6, 3))
    return c * k[..., None]


def crop_soft(shape, box):
    h, w = shape
    x0, y0, x1, y1 = box
    Y, X = np.mgrid[0:h, 0:w].astype(np.float32)
    d = np.minimum(np.minimum(X - x0, x1 - X), np.minimum(Y - y0, y1 - Y))
    return d


def lay(canvas, glow, land, clan, look, q, seed):
    h, w = canvas.shape[:2]
    o = dict(source(q.get("of", clan)))
    s, sv = q["s"], q.get("sy", q["s"])
    H, W = o["T"].shape[:2]
    for x0, y0, x1, y1, dx in q.get("patch", []):
        m = np.zeros((H, W), np.float32)
        m[y0:y1, x0:x1] = 1
        m = ndi.gaussian_filter(m, 1.5)
        for k in ("T", "solid", "inside", "firm", "fire", "lamp", "tone", "marks", "raw"):
            a = o[k]
            f = m[..., None] if a.ndim == 3 else m
            o[k] = a * (1 - f) + np.roll(a, -dx, 1) * f
    names = ("T", "solid", "inside", "firm", "fire", "lamp", "tone", "marks", "raw")
    if "box" in q:
        rim = np.clip(crop_soft((H, W), q["box"]), 0, None)
        o["inside"], o["firm"] = np.minimum(o["inside"], rim), np.minimum(o["firm"], rim)
    if "poly" in q:
        rim = ndi.distance_transform_edt(polygon(H, W, q["poly"])).astype(np.float32)
        o["inside"], o["firm"] = np.minimum(o["inside"], rim), np.minimum(o["firm"], rim)
    if "body" in q:
        bark = ndi.gaussian_filter(polygon(H, W, q["body"]).astype(np.float32), 0.6)
        o["solid"] = np.maximum(np.maximum(o["solid"], bark), smooth(0.36, 0.16, lum(o["T"])))
    if q.get("plain"):
        o["fire"], o["lamp"] = o["fire"] * 0, o["lamp"] * 0
    if "cut" in q:
        big = polygon(H * 3, W * 3, [(x * 3, y * 3) for x, y in q["cut"]])
        o["knife"] = (ndi.distance_transform_edt(np.pad(big, 3, mode="edge"))[3:-3, 3:-3][1::3, 1::3] / 3).astype(np.float32)
        names += ("knife",)
    if q.get("flip"):
        for k in names:
            o[k] = o[k][:, ::-1]
    sx0, sy0 = max(0, int(-q["x"] / s) - 4), max(0, int(-q["y"] / sv) - 4)
    sx1, sy1 = min(W, int((w - q["x"]) / s) + 5), min(H, int((h - q["y"]) / sv) + 5)
    if sx1 - sx0 < 4 or sy1 - sy0 < 4:
        return canvas, glow, land
    cut = (slice(sy0, sy1), slice(sx0, sx1))
    for k in names:
        o[k] = o[k][cut]
    X0, Y0 = int(round(q["x"] + sx0 * s)), int(round(q["y"] + sy0 * sv))
    sw, sh = int(round((sx1 - sx0) * s)), int(round((sy1 - sy0) * sv))
    T, L = grow(o["T"], s, sw, sh, look.get("line", (2, 45, 0.75, 0.95)))
    if q.get("sat", 1.0) == 0:
        T = np.repeat(L[..., None], 3, -1)
    solid, inside, firm, fire, lamp = [np.clip(resize(o[k].astype(np.float32), sw, sh), 0, None) for k in ("solid", "inside", "firm", "fire", "lamp")]
    solid = np.clip(solid, 0, 1)
    n = noise(sh, sw, 70 * s, seed + 7, 5, (0.7, 1.4))
    fade = q.get("fade", 34)

    def melt(d, fade):
        return smooth(0, 1, d / fade + (n - 0.5) * 1.1 * smooth(fade * 1.6, 0, d)) * smooth(0, min(5, fade), d)

    edge = melt(firm, q.get("crisp", fade)) * solid + melt(inside, fade) * (1 - solid)
    if clan in ("storm", "dusk", "cinder") and not q.get("plain"):
        edge = edge * (1 - smooth(0.70, 0.90, L) * smooth(20, 7, inside))
    base = ndi.gaussian_filter(L, 10 * s)
    v = 0.45 * L + 0.55 * L * L * (3 - 2 * L)
    v = v * ((0.18 + 0.82 * base) / 0.62) ** (-q.get("even", 0.55))
    if "cut" in q:
        knife = np.clip(resize(o["knife"], sw, sh), 0, None)
        edge = edge * smooth(0.15, 0.95, knife)
        v = v * (1 - 0.85 * smooth(2.3, 0.9, knife))
    hue = np.clip(T / np.maximum(L, 0.10)[..., None], 0.3, 2.2)
    hue = np.clip(1 + (hue - 1) * look["sat"] * q.get("sat", 1.0), 0.3, 2.2)
    ink = hexc(look["ink"])
    pale = smooth(0.78, 0.96, ndi.gaussian_filter(L, 2.2 * s))[..., None]
    tint = hexc(q.get("light", look["light"])) * (1 - pale) + hexc(q.get("pale", look["pale"])) * pale
    v = v * (0.45 + 0.55 * smooth(0.25, 0.95, solid))
    lit = ink + v[..., None] * hue * tint * q.get("gain", 0.9)
    if clan == "cinder" and q.get("of", clan) == "cinder":
        red = smooth(0.12, 0.40, T[..., 0] - T[..., 2])
        lit = lit * (1 + 0.25 * red[..., None] * np.array([1.0, 0.1, -0.1]))
    a0, b0, a1, b1 = max(0, Y0), max(0, X0), min(h, Y0 + sh), min(w, X0 + sw)
    sl = (slice(a0 - Y0, a1 - Y0), slice(b0 - X0, b1 - X0))
    to = (slice(a0, a1), slice(b0, b1))
    edge = edge[sl] * q.get("op", 1.0)
    row = np.arange(a0, a1, dtype=np.float32)[:, None] + (n[sl] - 0.5) * q.get("rough", 90)
    col = np.arange(b0, b1, dtype=np.float32)[None, :] + (n[sl] - 0.5) * q.get("rough", 90)
    if "sink" in q:
        edge = edge * smooth(q["sink"][1], q["sink"][0], row)
    if "left" in q:
        edge = edge * smooth(q["left"][0], q["left"][1], col)
    if "right" in q:
        edge = edge * smooth(q["right"][1], q["right"][0], col)
    E = edge[..., None]
    A = solid[sl][..., None]
    under = canvas[to]
    deep = smooth(8, 150, inside[sl])[..., None] * (0 if q.get("plain") else q.get("wash", 0.8))
    wash = np.clip(resize(o["marks"], sw, sh)[sl], 0.05, 1) * np.clip(resize(o["tone"], sw, sh)[sl], 0.1, 1) ** deep
    mixed = under * wash * (1 - A) + lit[sl] * A
    haze = q.get("haze", 0)
    if haze:
        mixed = mixed * (1 - haze) + ndi.gaussian_filter(under, (34, 34, 0), mode="nearest") * haze
    canvas[to] = under * (1 - E) + mixed * E
    glow[to] = glow[to] * (1 - E * A)
    land[to] = np.maximum(land[to], (E * A)[..., 0])
    f = (fire[sl] * edge)[..., None]
    m = (lamp[sl] * edge)[..., None]
    hot = np.clip(resize(o["raw"], sw, sh), 0, 1)[sl]
    canvas[to] = canvas[to] * (1 - np.clip(f + m * 0.9, 0, 1))
    spill = ndi.gaussian_filter(f[..., 0], 9 * s) * 0.55 + ndi.gaussian_filter(f[..., 0], 26 * s) * 0.45
    near = ndi.gaussian_filter(m[..., 0], 5 * s)
    grit = 0.6 + 0.8 * noise(a1 - a0, b1 - b0, 12 * s, seed + 8, 3)
    dim = 1.0 if clan == "cinder" else 0.8
    glow[to] = glow[to] + hot * np.array([1.08, 0.98, 0.78]) * f * dim
    glow[to] = glow[to] + m * np.array([0.94, 0.62, 0.27]) * (0.80 + 0.6 * L[sl][..., None])
    glow[to] = glow[to] + (spill * grit)[..., None] * np.array([0.62, 0.21, 0.05]) * (0.95 if clan == "cinder" else 0.5)
    glow[to] = glow[to] + (near * grit)[..., None] * np.array([0.42, 0.25, 0.09]) * 0.8
    return canvas, glow, land


def meadow(canvas, glow, land, look, seed, q):
    h, w = canvas.shape[:2]
    rng = np.random.default_rng(seed)
    size = q.get("size", 1.0)
    wave = noise(4, w, q.get("wide", 260), seed, 3)[1]
    ridge = q["y"] + (wave - 0.5) * q.get("amp", 24) + q.get("slope", 0.0) * (np.arange(w) - w / 2)
    Y, X = np.meshgrid(np.arange(h, dtype=np.float32), np.arange(w, dtype=np.float32), indexing="ij")
    deep = Y - ridge[None, :]
    n = noise(h, w, 90, seed + 1, 5, (0.35, 2.4))
    far = np.clip(deep / q.get("reach", 160), 0, 1)
    a, b = hexc(q.get("light", look["fog"])), hexc(look["ground"])
    t = np.clip(0.95 - far * 0.9 + (n - 0.5) * 0.9, 0, 1)[..., None]
    c = (b * (1 - t) + a * t) * q.get("gain", 1.0)
    big = 2
    dark, pale = Image.new("L", (w * big, h * big), 0), Image.new("L", (w * big, h * big), 0)
    pen, chalk = ImageDraw.Draw(dark), ImageDraw.Draw(pale)
    clump = noise(h, w, 60, seed + 2, 4, (0.4, 1.6))
    spots = []
    d = -1.0
    while ridge.min() + d < h + 20:
        near = min(1.0, max(d, 0) / 190)
        for x in np.arange(rng.uniform(0, 9), w, (5.5 + 9 * near) * size):
            x = x + rng.uniform(-5, 5)
            k = int(np.clip(x, 0, w - 1))
            y = ridge[k] + d + rng.uniform(-2.5, 2.5)
            if 0 <= y < h + 20 and rng.random() < 2.4 * (clump[int(min(y, h - 1)), k] - 0.36):
                spots.append((y, x, near))
        d += (3.2 + 8 * near) * size
    for y, x, near in spots:
        tall = (7 + 15 * near) * size * rng.uniform(0.6, 1.35)
        for i in range(rng.integers(3, 6)):
            lean = rng.normal(0.0, 0.42)
            tip = tall * rng.uniform(0.6, 1.1)
            bx = x + rng.uniform(-3, 3) * (1 + near) * size
            tx, ty = bx + np.sin(lean) * tip, y - np.cos(lean) * tip
            mx, my = (bx + tx) / 2 - np.sin(lean) * tip * 0.22, (y + ty) / 2 - tip * 0.04
            r = (0.55 + 0.75 * near) * size
            pts = [(bx - r, y), (mx - r * 0.7, my), (tx, ty), (mx + r * 0.7, my), (bx + r, y)]
            (chalk if rng.random() < q.get("shine", 0.07) else pen).polygon([(px * big, py * big) for px, py in pts], fill=255)
    pen, chalk = [np.asarray(m.resize((w, h), Image.LANCZOS)).astype(np.float32) / 255 for m in (dark, pale)]
    body = smooth(-1.5, 2.5, deep + (n - 0.5) * 5)
    c = c * (1 - 0.86 * pen[..., None]) + hexc(look["ink"]) * 0.86 * pen[..., None]
    c = c * (1 - 0.55 * chalk[..., None]) + hexc(look["light"]) * 0.42 * chalk[..., None]
    cover = np.maximum(body, np.maximum(pen, chalk))
    if "sink" in q:
        cover = cover * smooth(q["sink"][1], q["sink"][0], Y + (n - 0.5) * 60)
    if "left" in q:
        cover = cover * smooth(q["left"][0], q["left"][1], X + (n - 0.5) * 80)
    if "right" in q:
        cover = cover * smooth(q["right"][1], q["right"][0], X + (n - 0.5) * 80)
    m = (cover * q.get("op", 1.0))[..., None]
    return canvas * (1 - m) + c * m, glow * (1 - m), np.maximum(land, m[..., 0])


def fog(canvas, look, seed, y0, y1, amount, x0=None, x1=None, tint=None):
    h, w = canvas.shape[:2]
    Y, X = np.meshgrid(np.arange(h, dtype=np.float32), np.arange(w, dtype=np.float32), indexing="ij")
    n = noise(h, w, 210, seed, 5, (0.45, 1.7))
    mid, half = (y0 + y1) / 2, (y1 - y0) / 2
    d = np.abs(Y + (n - 0.5) * half * 0.9 - mid) / half
    m = smooth(1.0, 0.25, d) * (0.45 + 0.75 * n)
    if x0 is not None:
        reach = (x1 - x0) * 0.35
        m = m * smooth(x0, x0 + reach, X + (n - 0.5) * 120) * smooth(x1, x1 - reach, X + (n - 0.5) * 120)
    m = np.clip(m * amount, 0, 1)[..., None]
    return canvas * (1 - m) + hexc(tint or look["fog"]) * m


def ground(canvas, look, seed, y0, y1, amount, slope=0.0):
    h, w = canvas.shape[:2]
    Y, X = np.meshgrid(np.arange(h, dtype=np.float32), np.arange(w, dtype=np.float32), indexing="ij")
    n = noise(h, w, 240, seed, 5, (0.5, 1.6))
    m = smooth(y0, y1, Y + (n - 0.5) * (y1 - y0) * 1.1 + slope * (X - w / 2)) * amount
    tone = 0.75 + 0.7 * noise(h, w, 120, seed + 1, 5, (0.35, 2.0))
    g = hexc(look["ground"]) * tone[..., None] * 1.35
    m = m[..., None]
    return canvas * (1 - m) + g * m


def crack(canvas, look, seed, q):
    h, w = canvas.shape[:2]
    rng = np.random.default_rng(seed)
    im = Image.new("L", (w * 2, h * 2), 0)
    pen = ImageDraw.Draw(im)
    (x0, y0), (x1, y1) = q["a"], q["b"]
    count = max(6, int(abs(y1 - y0) / 13))
    t = np.linspace(0, 1, count)
    xs = x0 + (x1 - x0) * t + rng.uniform(-1, 1, count) * q.get("rough", 9) * np.minimum(1, t * 6)
    ys = y0 + (y1 - y0) * t
    for i in range(count - 1):
        wide = rng.uniform(1.4, 3.6) * q.get("size", 1.0)
        pen.line([(xs[i] * 2, ys[i] * 2), (xs[i + 1] * 2, ys[i + 1] * 2)], fill=255, width=int(round(wide * 2)))
        for k in range(rng.integers(2, 5)):
            u = rng.random()
            x, y = xs[i] * (1 - u) + xs[i + 1] * u, ys[i] * (1 - u) + ys[i + 1] * u
            far = rng.uniform(8, 34) * q.get("size", 1.0) * rng.choice([1, 1, 1, -0.5])
            pen.line([(x * 2, y * 2), ((x + far) * 2, (y + abs(far) * rng.uniform(1.0, 1.5)) * 2)], fill=int(rng.uniform(150, 255)), width=rng.integers(2, 4))
    m = np.asarray(im.resize((w, h), Image.LANCZOS)).astype(np.float32)[..., None] / 255 * q.get("k", 0.9)
    return canvas * (1 - m) + hexc(look["ink"]) * m


def bolt(shape, seed, a, b, width=2.6):
    h, w = shape
    rng = np.random.default_rng(seed)
    im = Image.new("L", (w * 2, h * 2), 0)
    dr = ImageDraw.Draw(im)

    def run(p, q, wide, deep):
        pts = [np.array(p, float), np.array(q, float)]
        span = np.hypot(*(pts[1] - pts[0]))
        amp = span * 0.17
        for i in range(6):
            new = [pts[0]]
            for u, v in zip(pts[:-1], pts[1:]):
                side = np.array([-(v - u)[1], (v - u)[0]])
                side = side / max(np.hypot(*side), 1e-6)
                new += [(u + v) / 2 + side * rng.uniform(-amp, amp), v]
            pts = new
            amp *= 0.52
        n = len(pts) - 1
        for i in range(n):
            f = 1 - 0.72 * i / n
            k = max(1, int(round(wide * 2 * f * rng.uniform(0.8, 1.2))))
            dr.line([tuple(pts[i] * 2), tuple(pts[i + 1] * 2)], fill=int(255 * (0.55 + 0.45 * f)), width=k)
            if deep and rng.random() < 0.13 and i > 2:
                go = (pts[min(i + 3, n)] - pts[i])
                ang = np.arctan2(*(np.array(q) - np.array(p))[::-1]) + rng.choice([-1, 1]) * rng.uniform(0.5, 1.0)
                far = span * rng.uniform(0.16, 0.42) * (1 - 0.5 * i / n)
                run(pts[i], pts[i] + far * np.array([np.cos(ang), np.sin(ang)]), wide * f * 0.55, deep - 1)

    run(a, b, width, 2)
    return np.asarray(im.resize((w, h), Image.LANCZOS)).astype(np.float32) / 255


def torn(side, size):
    w, h = SIZE[size][side]
    k = 2.0 if size == "phone" else 1.35
    seed = EDGE[(side, size)]
    b1 = noise(4, w, 150 * k, seed, 2)[1]
    y = np.arange(h, dtype=np.float32)[:, None]
    margin = 40 * k
    line = (b1 - 0.5) * 34 * k
    extra = 0
    if (side, size) == ("top", "pc"):
        x = np.arange(w, dtype=np.float32)
        far = smooth(1080, 1330, x)
        line = line + far * ((noise(4, w, 118, seed + 21, 3)[1] - 0.5) * 28 + 4)
        extra = (noise(4, w, 190, seed + 22, 3)[1] - 0.5)[None, :] * 26 * far[None, :]
    d = (h - margin + line[None, :]) - y if side == "top" else y - (margin + line[None, :])
    n1 = noise(h, w, 46 * k, seed + 1, 5, (0.7, 1.5))
    n2 = noise(h, w, 11 * k, seed + 2, 4, (0.55, 2.0))
    hair = noise(h, w, 3.6 * k, seed + 3, 2, (0.34, 15.0))
    fine = noise(h, w, 2.0 * k, seed + 4, 2, (0.45, 7.0))
    gap = noise(h, w, 1.0 * k, seed + 6, 1, (1.0, 3.0))
    if np.ndim(extra):
        at = [np.clip(y + extra, 0, h - 1), np.broadcast_to(np.arange(w, dtype=np.float32)[None, :], (h, w))]
        hair, fine, n2 = [ndi.map_coordinates(a, at, order=1) for a in (hair, fine, n2)]
    f = d + (n1 - 0.5) * 34 * k + (n2 - 0.5) * 13 * k + (hair - 0.5) * 7 * k
    hard = smooth(-0.7 * k, 0.9 * k, f)
    deep = noise(h, w, 80 * k, seed + 5, 5, (0.6, 1.8))
    load_ = np.clip(f / (38 * k) + (deep - 0.45) * 0.9, 0, 2)
    bristle = 0.62 * hair + 0.26 * fine + 0.12 * gap
    streak = smooth(-0.05, 0.07, 0.34 + 0.62 * load_ - bristle)
    body = smooth(0.0, 1.1, load_)
    A = hard * streak * (0.72 + 0.28 * body)
    A = np.maximum(A, hard * smooth(0.75, 1.15, load_))
    rim = np.exp(-np.clip(f, 0, None) / (4.0 * k)) * hard
    return np.clip(A, 0, 1).astype(np.float32), rim.astype(np.float32), f


def calm(c, side, size):
    h, w = c.shape[:2]
    y = np.arange(h, dtype=np.float32)[:, None] / h
    x = np.arange(w, dtype=np.float32)[None, :] / w
    inner = 1 - y if side == "top" else y
    if size == "phone":
        m = smooth(0.52, 0.38, inner) * 0.55 * np.ones_like(x)
    else:
        m = smooth(0.80, 0.62, x) * smooth(0.10, 0.28, x) * 0.42 * np.ones_like(y)
    turn = ndi.gaussian_gradient_magnitude(lum(c), 5)
    keep = ndi.gaussian_filter(ndi.maximum_filter(smooth(0.005, 0.013, turn), 17), 6)
    m = (m * (1 - 0.9 * keep))[..., None]
    soft = ndi.gaussian_filter(c, (13, 13, 0))
    return c * (1 - m) + soft * m


def settle(c, A):
    ok = A > 0.9
    part = (A > 0.5).astype(np.float32)
    Y = light_of(np.clip(c, 0, 1))
    wide = ndi.gaussian_filter(Y * part, 75, mode="nearest") / np.maximum(ndi.gaussian_filter(part, 75, mode="nearest"), 0.02)
    c = c * (((MEAN + 0.004) / (wide + 0.004)) ** (0.55 / 2.3))[..., None]
    for i in range(3):
        Y = light_of(np.clip(c, 0, 1))
        c = c * (MEAN / max(Y[ok].mean(), 1e-4)) ** (1 / 2.3)
        Y = light_of(np.clip(c, 0, 1))
        wide = np.maximum(ndi.uniform_filter(Y, 60, mode="nearest"), ndi.uniform_filter(Y, 30, mode="nearest") * 0.8)
        gain = np.minimum(1, BLOCK / np.maximum(ndi.maximum_filter(wide, 21), 1e-4)) ** (1 / 2.3)
        gain = ndi.gaussian_filter(gain, 14)
        c = c * gain[..., None]
    return c


def paint(clan, side, size):
    look = LOOK[clan]
    w, h = SIZE[size][side]
    seed = look["seed"] * 7 + {"top": 0, "bot": 100}[side] + {"phone": 0, "pc": 50}[size]
    c = sky(h, w, look, seed, 0.62 if side == "top" else 0.70)
    glow = np.zeros_like(c)
    land = np.zeros((h, w), np.float32)
    bolts = []
    for i, q in enumerate(SCENE[(clan, side, size)]):
        kind = q.get("do", "lay")
        if kind == "lay":
            c, glow, land = lay(c, glow, land, clan, look, q, seed + 11 * i)
        elif kind == "meadow":
            c, glow, land = meadow(c, glow, land, look, seed + 400 + i, q)
        elif kind == "crack":
            c = crack(c, look, seed + 500 + i, q)
        elif kind == "bolt":
            bolts.append(q)
        elif kind == "fog":
            c = fog(c, look, seed + 200 + i, q["y0"], q["y1"], q["k"], q.get("x0"), q.get("x1"), q.get("tint"))
        elif kind == "ground":
            c = ground(c, look, seed + 300 + i, q["y0"], q["y1"], q["k"], q.get("slope", 0.0))
    if bolts:
        ridge = np.maximum.accumulate(ndi.grey_opening(land, (9, 9)), 0)
        free = 1 - smooth(0.12, 0.45, ndi.gaussian_filter(ridge, 0.6))
        for q in bolts:
            m = (bolt((h, w), q["seed"], q["a"], q["b"], q.get("width", 2.6)) * free)[..., None]
            halo = ndi.gaussian_filter(m, (7, 7, 0)) * np.array([0.42, 0.40, 0.34]) + ndi.gaussian_filter(m, (30, 30, 0)) * np.array([0.40, 0.36, 0.26])
            glow = glow + m * np.array([1.0, 0.95, 0.80]) + halo * (0.25 + 0.75 * free[..., None])
    A, rim, f = torn(side, size)
    c = calm(np.clip(c, 0, 1), side, size)
    x = np.linspace(-1, 1, w, dtype=np.float32)[None, :]
    c = c * (1 - 0.18 * smooth(0.70, 1.05, np.abs(x)))[..., None]
    c = settle(c, A)
    c = c + np.clip(glow, 0, 1.1)
    c = c * (1 - 0.45 * rim[..., None])
    paper = grain(h, w, seed + 30, 0.8) * 0.014 + (noise(h, w, 5, seed + 31, 3) - 0.5) * 0.05
    c = np.clip(c * (1 + paper[..., None]), 0, 1)
    return c, A, f


def write(c, A, path, limit):
    hide = A <= 0.002
    if hide.any():
        near = ndi.distance_transform_edt(hide, return_distances=False, return_indices=True)
        c = c[near[0], near[1]]
    a = np.concatenate([c, A[..., None]], -1)
    im = Image.fromarray((np.clip(a, 0, 1) * 255 + 0.5).astype(np.uint8), "RGBA")
    for q in range(92, 40, -3):
        buf = io.BytesIO()
        im.save(buf, "WEBP", quality=q, method=6, alpha_quality=90)
        if buf.tell() <= limit:
            break
    with open(path, "wb") as fh:
        fh.write(buf.getvalue())
    print(f"{os.path.basename(path)} {im.size[0]}x{im.size[1]} {buf.tell() / 1024:.0f} KB (quality {q})", flush=True)


def shades(out, sides, sizes):
    for size in sizes:
        for side in sides:
            A, rim, f = torn(side, size)
            c = np.broadcast_to(hexc("#06070a"), A.shape + (3,))
            write(c, A, os.path.join(out, ("shade_" if size == "phone" else "shadew_") + side + ".webp"), 40 * 1024)


def gaps(out):
    for name, w, h, src, seed in (("gap.jpg", 780, 760, "table.jpg", 5), ("gapw.jpg", 1600, 500, "table_wide.jpg", 7)):
        path = os.path.join(UI, src)
        if os.path.exists(path):
            t = load(path)
            H, W = t.shape[:2]
            cw = min(W, int(H * w / h))
            ch = min(H, int(cw * h / w))
            t = t[(H - ch) // 2:(H - ch) // 2 + ch, (W - cw) // 2:(W - cw) // 2 + cw]
            L = lum(t)
            small = resize(t, cw // 3, ch // 3)
            clean = resize(np.stack([ndi.median_filter(small[..., k], 15) for k in range(3)], -1), cw, ch)
            fibre = np.clip(L / np.maximum(ndi.gaussian_filter(L, 2.5), 0.05), 0.96, 1.04)
            spot = ndi.binary_dilation(np.abs(ndi.gaussian_filter(L, 0.8) - lum(clean)) > 0.022, iterations=9)
            fibre = 1 + (fibre - 1) * (1 - ndi.gaussian_filter(spot.astype(np.float32), 2.5))
            t = resize(clean * fibre[..., None], w, h)
            wide = ndi.gaussian_filter(t, (60, 60, 0), mode="nearest")
            t = t / wide * (wide / wide.mean((0, 1))) ** 0.4
        else:
            t = np.ones((h, w, 3), np.float32)
        a = noise(h, w, 260, seed, 5, (0.6, 1.6))
        b = noise(h, w, 90, seed + 1, 5, (0.7, 1.3))
        fib = noise(h, w, 4, seed + 2, 3, (0.5, 7))
        warm = 1 - (0.050 * smooth(0.35, 0.85, a) + 0.022 * b)[..., None] * np.array([0.75, 1.0, 1.75])
        tide = np.exp(-((a - 0.60) / 0.010) ** 2) * 0.014 * smooth(0.3, 0.7, b)
        c = hexc("#f5ead2") * t * warm * (1 - tide[..., None]) * (0.985 + 0.03 * fib + 0.006 * grain(h, w, seed + 3, 0.8))[..., None]
        rng = np.random.default_rng(seed)
        for i in range(5):
            y, x, r = rng.uniform(0.08, 0.92) * h, rng.uniform(0.02, 0.98) * w, rng.uniform(1.0, 2.8)
            Y, X = np.ogrid[:h, :w]
            d = np.hypot((Y - y) * rng.uniform(0.8, 1.3), X - x) + (b - 0.5) * 6
            c = c * (1 - (smooth(r + 1.2, r - 0.8, d) * rng.uniform(0.05, 0.16))[..., None] * np.array([0.7, 1.0, 1.5]))
        im = Image.fromarray((np.clip(c, 0, 1) * 255 + 0.5).astype(np.uint8))
        im.save(os.path.join(out, name), quality=86, optimize=True, progressive=True)
        print(f"{name} {w}x{h} {os.path.getsize(os.path.join(out, name)) / 1024:.0f} KB mean {c.mean((0, 1)).round(3)}", flush=True)


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("--only", default=",".join(CLANS))
    p.add_argument("--side", choices=["top", "bot"])
    p.add_argument("--size", choices=["phone", "pc"])
    p.add_argument("--out", default=UI)
    p.add_argument("--edges", action="store_true")
    p.add_argument("--lands", action="store_true")
    a = p.parse_args()
    os.makedirs(a.out, exist_ok=True)
    sides = [a.side] if a.side else ["top", "bot"]
    sizes = [a.size] if a.size else ["phone", "pc"]
    if not a.lands:
        shades(a.out, sides, sizes)
        gaps(a.out)
    if a.edges:
        return
    for clan in a.only.split(","):
        for size in sizes:
            for side in sides:
                c, A, f = paint(clan, side, size)
                write(c, A, os.path.join(a.out, f"{'land' if size == 'phone' else 'landw'}_{clan}_{side}.webp"), LIMIT[size])


if __name__ == "__main__":
    main()
