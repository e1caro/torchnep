"""Textures as a phone's graphics card reads them (ASTC), made from the WebP pictures of assets/. See LEEME.md.

  python tools/astc/hornea.py            makes those that are missing or whose picture has changed, and writes js/astc_lista.js
  python tools/astc/hornea.py --mira     only says which ones are out of date
  python tools/astc/hornea.py --pintado DIR   also those that the game paints by itself, as tools/astc/pintado.mjs left them in DIR
"""
import sys, os, re, json, time, zlib, hashlib, numpy as np
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(HERE, '..', '..'); sys.path.insert(0, HERE); Image.MAX_IMAGE_PIXELS = None
A = os.path.join(ROOT, 'assets'); OUT = os.path.join(A, 'astc'); LIST = os.path.join(ROOT, 'js', 'astc_lista.js'); WAY = 4      # WAY: goes up when the encoder changes what it writes

# name as the game asks for it (without the s/ of the small ones), pixels on low, pixels on medium, points to a block, colour
T = []
def add(n, low, med, block, srgb, src=None): T.append((n, low, med, block, srgb, src or n))
SMALL = {'hierro', 'bronce', 'marmol', 'yeso', 'maderaClara', 'tierra', 'piedraHumeda'}; SOFT = SMALL | {'cal', 'albero', 'madera', 'piedra', 'teja', 'losa'}; BIG = {'cal', 'albero', 'almagra', 'piedra', 'piedraHumeda', 'adoquin', 'losa'}; HALF = {'hierro', 'bronce'}      # as LOW_MAP, LOW_NORMAL and `big` in js/mats.js
for k in 'cal albero almagra yeso ladrillo piedra piedraHumeda adoquin losa tierra teja madera maderaClara hierro bronce marmol'.split():
    med = 256 if k in HALF else 1024 if k in BIG else 512; low = 256 if k in SMALL else 512; add('mat/' + k, low, med, 6, True)
    if os.path.exists(f'{A}/mat/{k}_n.webp'): lo = 256 if k in SOFT else 512; add(f'mat/{k}_n', lo, med, 5 if k == 'losa' else 4, False)
    if os.path.exists(f'{A}/mat/{k}_r.webp'): lo = 256 if k in SOFT else 512; add(f'mat/{k}_r', lo >> 1, med >> 1, 6, False)
add('mat/puertas', 1024, 1024, 4, True); add('mat/puertas_n', 512, 1024, 4, False); add('mat/puertas_r', 256, 1024, 6, False)
add('props/hojas', 1024, 2048, 5, True); add('props/hojas_n', 256, 1024, 6, False); add('props/ventanas', 512, 1024, 6, True)
add('props/enseres', 1024, 1024, 4, True); add('props/enseres_n', 512, 1024, 4, False); add('props/enseres_r', 256, 512, 6, False)
for k in ('enseres2', 'enseres3', 'enseres4'): add('props/' + k, 1024, 1024, 4, True, 'props/s/' + k); add(f'props/{k}_n', 1024, 1024, 4, False, f'props/s/{k}_n'); add(f'props/{k}_r', 512, 512, 6, False, f'props/s/{k}_r')

to = lambda v: np.where(v <= 0.04045, v / 12.92, ((v + 0.055) / 1.055) ** 2.4); fro = lambda v: np.where(v <= 0.0031308, v * 12.92, 1.055 * np.maximum(v, 1e-9) ** (1 / 2.4) - 0.055)
def chain(im, top, srgb):
    """The picture at `top` pixels and all its halves, made in linear light."""
    a = np.asarray(im.convert('RGBA'), np.float32) / 255; W, H = im.size
    if srgb: a[..., :3] = to(a[..., :3])
    if W > top: h = round(top * H / W); a = np.stack([np.asarray(Image.fromarray(a[..., c], 'F').resize((top, h), Image.LANCZOS)) for c in range(4)], -1).clip(0, 1)
    return halves(a[::-1], srgb)                                         # the first row is v = 0
def halves(a, srgb):
    out = []
    while True:
        b = a.copy()
        if srgb: b[..., :3] = fro(b[..., :3])
        out.append(np.round(b.clip(0, 1) * 255).astype(np.uint8)); h, w = a.shape[:2]
        if h == 1 and w == 1: return out
        if w > 1: a = (a[:, 0:w - w % 2:2] + a[:, 1:w:2]) / 2
        if h > 1: a = (a[0:h - h % 2:2] + a[1:h:2]) / 2
class Painted:
    """What the game painted: NAME.bin, red green blue alpha, the first row is v = 0."""
    def __init__(s, d, e): s.d, s.e = d, e
    def chain(s): e = s.e; a = np.frombuffer(open(f"{s.d}/{e['f']}", 'rb').read(), np.uint8).reshape(e['h'], e['w'], 4).astype(np.float32) / 255; a[..., :3] = to(a[..., :3]) if e['s'] else a[..., :3]; a[..., 3] = 1 if e.get('solid') else a[..., 3]; return halves(a, e['s'])
def key(src, *o): return hashlib.sha1(open(f'{A}/{src}.webp', 'rb').read() + repr((WAY, *o)).encode()).hexdigest()[:10]
def worst(a, b, vis, n=32):
    """The worst square of n points: a mean would hide a word that has been spoilt."""
    e = (((a.astype(np.float32) - b) ** 2) * vis).mean(-1); h, w = e.shape; n = min(n, h, w); return 10 * np.log10(65025 / max(e[:h - h % n, :w - w % n].reshape(h // n, n, w // n, n).mean((1, 3)).max(), 1e-3))
# a bigger block is taken where the whole picture stays above so many dB and its worst corner above so many, up to a block of so many points. Normals are held tighter: a slanting light shows the squares
ENOUGH = {'normal': (39, 29, 6), 'rough': (35, 26, 8), 'colour': (43, 34, 8)}; THRIFT = 8
def main():
    old = {}
    if os.path.exists(LIST): t = open(LIST, encoding='utf8').read(); old = json.loads(t[t.index('{'):t.rindex('}') + 1])
    os.makedirs(OUT, exist_ok=True); new, raw, zipped, todo = {}, 0, 0, []
    if '--pintado' in sys.argv: D = sys.argv[sys.argv.index('--pintado') + 1]; own = [(e['n'], e['low'], e['w'], e['b'], bool(e['s']), Painted(D, e)) for e in json.load(open(f'{D}/lista.json'))]
    else: own = []; new.update({n: e for n, e in old.items() if n.startswith('pintado/')})      # those stay as they were
    for n, low, med, b, srgb, src in T + own:
        mine = isinstance(src, Painted); k = src.e['k'] if mine else key(src, low, med, b, srgb); f = n.replace('/', '_'); e = old.get(n)
        if e and e['k'] == k and (not mine or e.get('v') == WAY) and all(os.path.exists(f'{OUT}/{f}{x}.astc') for x in (('', '_g') if med > low else ('',))): new[n] = e; continue
        todo.append(n)
        if '--mira' in sys.argv: continue
        import astc; t0 = time.time(); L = src.chain() if mine else chain(Image.open(f'{A}/{src}.webp'), med, srgb); err = []; o = dict(srgb=srgb, chan=(1, 1.5, 0.8, 1) if srgb else (1, 1, 0.4, 1) if n.endswith('_n') else (1, 1, 1, 1), cut=not mine or src.e.get('cut', False), thrift=THRIFT); good, least, big = ENOUGH['normal' if n.endswith('_n') or 'detalle' in n else 'rough' if n.endswith('_r') else 'colour']; seen = (L[0][..., 3:] > 0) | mine; use = 3 if (L[0][..., 3] == 255).all() else 4
        for B in (8, 6, 5, 4):
            if B <= b: break
            if B > big: continue
            s = astc.encode(L[0], (B, B), **o)[1][..., :use]; l = L[0][..., :use]
            if astc.psnr(l * seen, s * seen, slice(None)) > good and worst(l, s, seen) > least: b = B; break
        parts = {'_g': b'', '': b''}
        for l, (d, s) in zip(L, astc.encode_all(L, (b, b), **o)):
            parts['_g' if l.shape[1] > low else ''] += d
            if not err: vis = seen; err = [astc.psnr(l * vis, s * vis), astc.psnr(l, s, slice(3, 4))]
        for x, d in parts.items():
            p = f'{OUT}/{f}{x}.astc'
            if d: open(p, 'wb').write(d)
            elif os.path.exists(p): os.remove(p)
        new[n] = dict(k=k, w=L[0].shape[1], h=L[0].shape[0], b=b, s=int(srgb), top=sum(1 for l in L if l.shape[1] > low)); new[n].update(({'m': 1} if src.e.get('m') else {}) | {'v': WAY} if mine else {}); print(f'{n:22} {L[0].shape[1]:5} px  {b}x{b}  {err[0]:5.1f} dB  alpha {err[1]:5.1f}  {sum(map(len, parts.values())) // 1024:5} kB  {time.time() - t0:.0f} s', flush=True)
        write(new | {q: v for q, v in old.items() if q not in new})
    if '--mira' in sys.argv: print('out of date:', ' '.join(todo) or 'none'); return
    write(new); keep = {n.replace('/', '_') + x + '.astc' for n, e in new.items() for x in (('', '_g') if e['top'] else ('',))}
    for f in os.listdir(OUT):
        if f not in keep: os.remove(f'{OUT}/{f}'); print('gone:', f)
        else: d = open(f'{OUT}/{f}', 'rb').read(); raw += len(d); zipped += len(zlib.compress(d, 9))
    print(f'{len(new)} textures, {raw / 1048576:.1f} MB, {zipped / 1048576:.1f} MB zipped')
def write(new): open(LIST, 'w', encoding='utf8', newline='\n').write('// Written by tools/astc/hornea.py: the textures that a phone finds ready in assets/astc. k: of which picture; b: points to a block; s: colour; top: how many of its sizes are in the second file, that low does not read.\nexport default {\n' + ',\n'.join(f'  {json.dumps(n)}: {json.dumps(e)}' for n, e in new.items()) + '\n};\n')
if __name__ == '__main__': main(); sys.stdout.flush(); os._exit(0)
