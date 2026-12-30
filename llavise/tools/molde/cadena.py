"""python cadena.py gente.json [only,these]     one person after another, from our own pictures to finished garments (sale/listo/ropa) and a sheet of before and after (sale/par_<who>.jpg).

The card works on one person while the processor finishes the one before. What is already there is not made again.
gente.json: [{"w": "paqui", "who": "a woman of ...", "what": "colours and cloths", "cara": true, "torso": true}]
"""
import json, os, re, subprocess as sp, sys, threading, time, traceback
from pathlib import Path
import glb, pix
HERE = Path(__file__).parent; os.chdir(HERE); BASE = os.environ.get('BASE', 'http://127.0.0.1:8846'); GAME = Path(os.environ['GAME']); PY = sys.executable; K = ['front', 'left', 'back', 'right']
SIDE = {'front': 'seen from the front', 'left': 'seen from one side, in profile', 'back': 'seen from behind, no face visible', 'right': 'seen from the other side, in profile'}; PART = {'torso': 'the upper body of ', 'entero': 'the whole figure of '}
SAME = 'Keep exactly the same view, position, size, pose, arms, hands, outline, framing and cut edges, every seam, fold, button and object where it is and no new ones, and the same colours. Plain light grey background, flat even studio light without shadows.'
LISTA = json.load(open(GAME / 'assets/ropa/lista.json', encoding='utf-8')); lock = threading.Lock(); t0 = time.time(); L = HERE / 'sale' / 'listo'; (L / 'ropa/movil').mkdir(parents=True, exist_ok=True); (L / 'hi').mkdir(exist_ok=True)
say = lambda *a: print(f'[{(time.time() - t0) / 60:5.1f}]', *a, flush=True)
def call(*c, **k):
    r = sp.run([str(x) for x in c], capture_output=True, text=True, encoding='utf-8', errors='replace', timeout=k.pop('t', 240), env={**os.environ, 'BASE': BASE, **k}); out = (r.stdout + ('\n' + r.stderr[-900:] if r.returncode else '')).strip()
    if out: say(Path(str(c[1])).name, *c[2:4], '|', out.replace('\n', '\n        '))
    return r.returncode == 0
box = lambda n: (lambda j: [f'claras/{n}', j['centre'], j['size']])(json.load(open(f'fotos/{n}.json')))
sets = lambda p: [] if p.get('solo') else (['torso'] if p.get('torso', True) else []) + ['entero']

def held(info, n, prompt, mp):
    o = 'sale/x_' + n
    if Path(o + '.png').exists(): return
    best = (-1, None)      # now and then the picture is of somebody else: then again, held closer to ours, and the best stays
    for seed, hold in ((41, 0.95), (42, 0.93), (43, 0.9)):
        pix.edit(info, {'images': [f'gris/{n}.png'], 'out': o + '_t', 'seed': seed, 'mp': mp, 'hold': hold, 'steps': 6, 'prompt': prompt}); c = like(f'gris/{n}.png', f'fotos/{n}.png', o + '_t.png')
        if c > best[0]: best = (c, Path(o + '_t.png').read_bytes())
        if c > 0.45: break
        say(o, 'is little like ours:', round(c, 2), 'at', hold)
    Path(o + '.png').write_bytes(best[1]); Path(o + '_t.png').unlink()

def pictures(p, info):
    w = p['w']
    for s in sets(p):
        for k in K:
            held(info, f'{w}_{s}_{k}', f"Photorealistic studio photograph version of this 3D render: {PART[s]}{p['who']}, {SIDE[k]}{', cut off at the hips' if s == 'torso' else ''}. {SAME} {p.get('arriba', p['what']) if s == 'torso' else p['what']}", 2.25)
    if p.get('cara') and not Path(f'claras/{w}_cabeza_right.png').exists():
        for k in p.get('vistas', ('front', 'left', 'right')): held(info, f'{w}_cabeza_{k}', f"Photorealistic studio photograph version of this 3D render: the head of {p['who']}, {SIDE[k]}. Keep exactly the same view, position, size, face, age, expression, hair, clothes, outline, framing and cut edges, and the same colours. Plain light grey background, flat even studio light without shadows. The same make-up and the same complexion. Real human skin with fine pores and soft fine lines, even and clean, without spots; real eyes, real hair. {p.get('rostro', '')}", 1.5)
def like(a, raw, b, q=None):
    import cv2, numpy as np; N = 512; r = lambda f, *m: cv2.resize(cv2.imread(f, *m), (N, N), interpolation=cv2.INTER_AREA); quad = lambda im: im if q is None else im[(q >> 1) * im.shape[0] // 2:((q >> 1) + 1) * im.shape[0] // 2, (q % 2) * im.shape[1] // 2:(q % 2 + 1) * im.shape[1] // 2]; m = r(raw, cv2.IMREAD_UNCHANGED)[..., 3] > 200; G = lambda v, s: cv2.GaussianBlur(v, (0, 0), s)
    def lum(im): L = G(cv2.cvtColor(im, cv2.COLOR_BGR2LAB)[..., 0].astype(np.float32), 1.2); d = L - G(L, 12); return d / (np.sqrt(G(d * d, 12)) + 3)
    A, B = lum(r(a)), lum(cv2.resize(quad(cv2.imread(b)), (N, N), interpolation=cv2.INTER_AREA)); return max(float(np.corrcoef(A[m], np.roll(B, (y, x), (0, 1))[m])[0, 1]) for y in (-4, -2, 0, 2, 4) for x in (-4, -2, 0, 2, 4))
def align(p):
    w = p['w']
    for s in sets(p): Path(f'claras/{w}_{s}_right.png').exists() or call(PY, 'alinea.py', f'gris/{w}_{s}', f'fotos/{w}_{s}', f'claras/{w}_{s}', f'sale/x_{w}_{s}')
    if p.get('cara'): Path(f'claras/{w}_cabeza_right.png').exists() or call(PY, 'alinea.py', f'gris/{w}_cabeza', f'fotos/{w}_cabeza', f'claras/{w}_cabeza', f'sale/x_{w}_cabeza')
def models(p, info):
    for s in sets(p):
        o = f"sale/m_{p['w']}_{s}"
        if not Path(o + '.glb').exists(): pix.model(info, {'do': 'model', 'views': {k: f"claras/{p['w']}_{s}_{k}.png" for k in K}, 'out': o, 'seed': 42, 'res': 1024, 'tris': 400000, 'cut': False, 'bare': True})
def garment(p, g):
    src, S = GAME / f'assets/ropa/{g}.glb', sets(p)
    if not (src.with_suffix('.antes')).exists(): src.with_suffix('.antes').write_bytes(src.read_bytes()); m = GAME / f'assets/ropa/movil/{g}.glb'; m.with_suffix('.antes').write_bytes(m.read_bytes())
    old, oldm = src.with_suffix('.antes'), (GAME / f'assets/ropa/movil/{g}.antes'); pics = glb.pictures(old); n0 = [v for k, v in pics.items() if k.endswith('_n')]; dyed = 'baseColorTexture' in glb.read(old)[0]['materials'][0].get('pbrMetallicRoughness', {}); d = f'listo_{g}'; o = f"pinta/{p['w']}/{g}"
    if not n0: say(g, 'has no relief of its own: left'); return
    n0[0].convert('RGB').save(f'{o}_n0.png')
    if not call(PY, 'tela.py', o, old, f'{o}_c.png', *([] if dyed else ['rel=1']), *(['no=' + p['no'][g]] if g in p.get('no', {}) else [])): return
    if not call(PY, 'molde.py', ','.join(f"sale/m_{p['w']}_{s}.glb" for s in S), ','.join(f"fotos/{p['w']}_{s}.json" for s in S), o, f'{o}_m.npz'): return
    a = json.load(open(o + '_z.json'))['area']; z = [str(i) for i, x in enumerate(a) if x > 0.03 and str(i) not in p.get('no', {}).get(g, '').split(',')]
    if not z or not call(PY, 'relieve.py', o, f'{o}_m.npz', f'{o}_n0.png', f'{o}_nn.png', 'malo=1', 'zonas=' + ','.join(z), *(['dibujo=1'] if dyed else [])): (HERE / f'{o}_nn.png').write_bytes((HERE / f'{o}_n0.png').read_bytes())
    mt = [] if dyed else ['matiz=0.35']; call(PY, 'mete.py', old, L / f'ropa/{g}.glb', f'map={o}_c.png', f'normalMap={o}_nn.png', 'q=88', *mt); call(PY, 'mete.py', oldm, f'{o}_1.glb', f'normalMap={o}_nn.png', 'q=80', 'lado=1024', *mt) and call(PY, 'mete.py', f'{o}_1.glb', L / f'ropa/movil/{g}.glb', f'map={o}_c.png', 'q=78', 'lado=512')
    dyed or call(PY, 'rellena.py', f"pinta/{p['w']}", g)      # what no picture saw goes on with the cloth that was seen
    for f, t in ((L / f'ropa/{g}.glb', src), (L / f'ropa/movil/{g}.glb', oldm.with_suffix('.glb'))):
        if f.exists(): t.write_bytes(f.read_bytes())
def table(p):
    w = p['w']; v = p.get('v', w); G = [] if p.get('solo') else [x if isinstance(x, str) else x[0] for x in LISTA.get(p.get('lista', w), [])]; G = [g for g in G if g not in ('siglo17_zapatos',) and not (L / f'ropa/{g}.glb').exists() and g not in p.get('deja', [])]; pin = Path(f'pinta/{w}'); pin.mkdir(parents=True, exist_ok=True); q = ['az=30', 'az=205'] + (['face&az=20'] if p.get('cara') else []); n0 = 2 if p.get('solo') else 0; big = lambda x: (1000, 1000) if 'face' in x else (1200, 1650)
    T = [threading.Thread(target=call, args=('node', 'retrato.mjs', v, f'{pin}/a{i}', x, '', *big(x))) for i, x in enumerate(q) if i >= n0 and not (pin / f'a{i}_a.png').exists()]; [t.start() for t in T]; [t.join() for t in T]
    plan = {g: [box(f'{w}_{s}') for s in sets(p)] for g in G}; cab = p.get('cab', w); head = GAME / f'assets/people/hi/h_{cab}.glb'
    if p.get('cara') and head.exists(): plan['head'] = [box(f'{w}_cabeza')]
    if not all((pin / f'{g}_new.u16').exists() for g in plan): call('node', 'pinta.mjs', v, json.dumps(plan), pin, 2048, HIDE=p.get('hide', ''))
    T = [threading.Thread(target=garment, args=(p, g)) for g in G if (pin / f'{g}_new.u16').exists()]
    for i in range(0, len(T), 2): [t.start() for t in T[i:i + 2]]; [t.join() for t in T[i:i + 2]]
    if 'head' in plan:
        old = head.with_suffix('.antes'); old.exists() or old.write_bytes(head.read_bytes())
        if call(PY, 'cara.py', old, cab, pin / 'head', pin / 'cara.png') and call(PY, 'mete.py', old, L / f'hi/h_{cab}.glb', f'map={pin}/cara.png', 'q=90'): head.write_bytes((L / f'hi/h_{cab}.glb').read_bytes())
    T = [threading.Thread(target=call, args=('node', 'retrato.mjs', v, f'{pin}/b{i}', x, '', *big(x))) for i, x in enumerate(q) if i >= n0]; [t.start() for t in T]; [t.join() for t in T]
    p.get('cara') and call('node', 'parejas.mjs', f'sale/cara_{w}.jpg', p.get('n', w), '120,60,760,840', 0.9, f'{pin}/a2_a.png', f'{pin}/b2_a.png'); n0 or call('node', 'parejas.mjs', f'sale/par_{w}.jpg', p.get('n', w), '240,280,660,1330', 0.8, *[f'{pin}/{c}{i}_a.png' for i in range(2) for c in 'ab']); [f.unlink() for f in (*pin.glob('*.u16'), *pin.glob('*.npz'), *pin.glob('*_W.npy'))] if not os.environ.get('KEEP') else 0; say('READY', w)
def safe(f, *a):
    try: f(*a)
    except Exception: say('FAILED', f.__name__, a[0]['w'], traceback.format_exc()[-1200:])

if __name__ == '__main__':
    P = [p for p in json.load(open(sys.argv[1], encoding='utf-8')) if len(sys.argv) < 3 or p['w'] in sys.argv[2].split(',')]; pix.start(); info = pix.get('/object_info'); al, last, mesa = None, None, None
    def close(q):      # the model of the one before, then its table work behind
        global mesa
        al.join(); safe(models, q, info)
        if mesa: mesa.join()
        mesa = threading.Thread(target=safe, args=(table, q)); mesa.start()
    for p in P:
        if not Path(f"gris/{p['w']}_{'cabeza' if p.get('solo') else 'entero'}_right.png").exists(): say('no pictures of', p['w']); continue
        say(p['w']); safe(pictures, p, info); a = threading.Thread(target=safe, args=(align, p)); a.start()
        if last: close(last)
        al, last = a, p
    if last: close(last)
    if mesa: mesa.join()
    say('done')
