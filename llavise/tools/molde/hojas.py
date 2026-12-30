# python hojas.py out.jpg [names]     the new skins of all heads, one sheet
import sys, glb, numpy as np; from pathlib import Path; from PIL import Image, ImageDraw
L = sys.argv[2:] or [f.stem for f in sorted(Path('sale/listo/hi').glob('h_*.glb'))]; n = 6; S = Image.new('RGB', (n * 330, -(-len(L) // n) * 345), (17, 17, 17)); D = ImageDraw.Draw(S)
for i, w in enumerate(L): P = glb.pictures(Path(f'sale/listo/hi/{w}.glb')); im = P[[k for k in P if k.endswith('_m')][0]].convert('RGB'); s = im.size[0] / 2048; S.paste(im.crop((0, 0, int(1480 * s), int(1480 * s))).resize((328, 328)), (i % n * 330, i // n * 345)); D.text((i % n * 330 + 3, i // n * 345 + 330), w, fill=(255, 255, 255))
S.save(sys.argv[1], quality=90)
