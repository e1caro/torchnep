# The small set for the low level: every map of assets/mat at 512 px or less, in assets/mat/s.   python chicas.py assets/mat
import sys, os, glob; from PIL import Image
d = sys.argv[1]; os.makedirs(d + '/s', exist_ok=True); t = 0
for f in glob.glob(d + '/*.webp'):
    im = Image.open(f); n = (256 if f.endswith('_r.webp') else 512) * (2 if 'puertas' in f else 1);   # the doors are a sheet of eight
    o = f'{d}/s/{os.path.basename(f)}'; im.resize((min(n, im.width), min(n, im.height)), Image.BOX if im.width % n == 0 else Image.LANCZOS).save(o, quality=78, method=6, use_sharp_yuv=True); t += os.path.getsize(o)
print(len(glob.glob(d + '/s/*.webp')), 'files', t // 1024, 'KB')
