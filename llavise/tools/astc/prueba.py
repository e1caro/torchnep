"""python prueba.py out_dir picture[:block] ...   encodes at 1024 px, prints the error, leaves NAME.astc (raw) and NAME.png (what the card should show) to compare with a real decoder."""
import sys, os, time, json, numpy as np; from PIL import Image; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import astc
out = sys.argv[1]; os.makedirs(out, exist_ok=True); L = []
for a in sys.argv[2:]:
    f, b = (a.rsplit(':', 1) + ['4'])[:2] if ':' in a[2:] else (a, '4'); b = int(b); im = np.array(Image.open(f).convert('RGBA').resize((int(os.environ.get('N', 512)),) * 2, Image.LANCZOS)); n = os.path.basename(f)[:-5] + f'_{b}'; t = time.time(); nor = '_n.' in f
    d, s = astc.encode(im, (b, b), not nor and "_r." not in f, (1, 1, 0.3, 1) if nor else (1, 1.5, 0.8, 1)); print(f"{n:24} {astc.psnr(im, s):6.2f} dB  xy {astc.psnr(im, s, slice(0, 2)):6.2f}  alpha {astc.psnr(im, s, slice(3, 4)):6.2f}  {len(d)//1024} kB  {time.time()-t:.1f} s", flush=True); open(f"{out}/{n}.astc", "wb").write(d); Image.fromarray(np.round(s).astype(np.uint8)).save(f"{out}/{n}.png"); L.append(dict(n=n, b=b, N=im.shape[0], srgb=not nor and "_r." not in f, alpha=bool((im[..., 3] < 255).any())))
json.dump(L, open(f'{out}/lista.json', 'w'))
sys.stdout.flush(); os._exit(0)
