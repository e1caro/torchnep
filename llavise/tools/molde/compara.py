# python compara.py out.jpg [garment ...]    the dye of each garment before and after rellena.py, side by side
import sys, glb; from pathlib import Path; from PIL import Image, ImageDraw
out, *g = sys.argv[1:]; g = g or sorted(p.stem for p in Path('sale/relleno/ropa').glob('*.glb')); s = 300; c = 6; W = Image.new('RGB', (c * (s + 6), -(-len(g) * 2 // c) * (s + 20)), (18, 18, 18)); D = ImageDraw.Draw(W)
for i, n in enumerate(g):
    for k, r in enumerate(('sale/listo/ropa', 'sale/relleno/ropa')):
        P = glb.pictures(Path(f'{r}/{n}.glb')); m = [v for q, v in P.items() if q.endswith('_m')]; j = i * 2 + k; x, y = j % c * (s + 6), j // c * (s + 20); m and W.paste(m[0].convert('RGB').resize((s, s)), (x, y + 14)); D.text((x + 3, y + 1), n + (' relleno' if k else ''), (255, 230, 190))
W.save(out, quality=86); print(len(g), W.size)
