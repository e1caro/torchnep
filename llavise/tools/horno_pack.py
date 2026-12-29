"""Third step of the menus' pictures: what Blender drew becomes the small files the game loads.

    python tools/horno_pack.py <renders> <llavise/assets/ui> [names]

1 tools/horno_export.mjs   the kiln paints the tiles and writes their maps
2 tools/horno_blender.py   Blender models the pieces and photographs them
3 this                     cleans the shadows' edges, sets the size and writes WebP
"""
import os
import sys

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, percentile_filter

SRC, OUT = sys.argv[1:3]
# name: (quality, size as a part of the render, fade of the shadow at the border in px; None = the piece fills its picture)
WALL = {'muro': 90, 'muro_v': 88, 'muro_l': 90, 'cal': 86, 'cal_v': 84, 'nogal': 82, 'laton': 86}
FULL = {'atlas': 84, 'tinta': 86, 'marco_azulejo': 84, 'tramos': 88}
CUT = {'visor': 86, 'ganzua': 90, 'losa': 86, 'losa_on': 86, 'emblemas': 82, 'bizcochos': 78, 'iconos': 86, 'perra': 86, 'estrella': 88, 'insignia': 88, 'perilla': 88, 'palanca_on': 88, 'palanca_off': 88, 'carril': 86, 'carril_lleno': 86, 'placa': 84,
       'aro': 86, 'aro_on': 86, 'marco_laton': 82, 'cartel': 86, 'carta': 86, 'tira': 82, 'etiqueta': 80, 'libro': 86, 'libro_v': 86, 'llaves': 84, 'barra': 82, 'gancho': 86,
       **{f'boton_{c}{s}': 86 for c in ('azul', 'miel', 'blanco') for s in ('', '_p', '_on')}}
OPEN = {'marco_laton': (), 'libro_v': ('l',), 'carril': (), 'carril_lleno': ()}   # borders where the piece itself touches the edge


def clean(a, name):
    """The shadow must end before the picture does: no faint square round the piece."""
    a = a.astype(np.float32) / 255
    al = a[..., 3]
    soft = np.clip((al - .045) / .955, 0, 1)
    h, w = al.shape
    n = max(6, round(min(h, w) * .07))
    y, x = np.mgrid[:h, :w]
    d = np.full((h, w), 1e9)
    sides = {'l': x, 'r': w - 1 - x, 't': y, 'b': h - 1 - y}
    skip = OPEN.get(name)
    for k, v in sides.items():
        if skip is None or (skip and k not in skip):
            d = np.minimum(d, v)
    f = np.clip(d / n, 0, 1)
    f = f * f * (3 - 2 * f)
    solid = np.clip((al - .86) / .12, 0, 1)      # the piece itself is left alone
    a[..., 3] = soft * (solid + (1 - solid) * f)
    a[a[..., 3] <= 0] = 0
    return Image.fromarray((a * 255 + .5).astype(np.uint8), 'RGBA')


def bare(im):
    """The letters without their ground: the white glaze becomes plain white, so that multiplying them onto any slab leaves only the ink."""
    a = np.asarray(im, np.float32) / 255
    g = np.stack([gaussian_filter(percentile_filter(a[::4, ::4, c], 80, 23), 5) for c in range(3)], -1)
    g = np.asarray(Image.fromarray((g * 255).astype(np.uint8)).resize(im.size, Image.BICUBIC), np.float32) / 255
    v = np.clip(a / np.maximum(g, .05), 0, 1) ** 1.6    # and a little deeper, so that small words keep their contrast
    k = np.clip((1 - v.min(-1, keepdims=True) - .10) / .18, 0, 1)
    return Image.fromarray(((1 - k + k * v) * 255 + .5).astype(np.uint8))


os.makedirs(OUT, exist_ok=True)
want = sys.argv[3].split(',') if len(sys.argv) > 3 else [*WALL, *FULL, *CUT]
total = 0
for n in want:
    p = os.path.join(SRC, n + '.png')
    if not os.path.exists(p):
        print('missing', n)
        continue
    im = Image.open(p)
    q = WALL.get(n) or FULL.get(n) or CUT[n]
    im = clean(np.array(im.convert('RGBA')), n) if n in CUT else im.convert('RGB')
    if n == 'tinta':
        im = bare(im)
    if n == 'carril_lleno':                      # a stretch of two stars, to repeat along a slider of any length
        k = im.width / 192
        im.crop((round(24 * k), 0, round(56 * k), im.height)).save(os.path.join(OUT, 'carril_tramo.webp'), quality=q, method=6, alpha_quality=90)
    f = os.path.join(OUT, n + '.webp')
    im.save(f, quality=q, method=6, alpha_quality=88)
    total += os.path.getsize(f)
    print(f'{n:14} {im.width}x{im.height} {os.path.getsize(f) / 1024:7.1f} kB')
print(f'total {total / 1e6:.2f} MB')
