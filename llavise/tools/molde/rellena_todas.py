# all garments made before: filled into sale/relleno, to be looked at first
import subprocess, sys, json; from pathlib import Path; from concurrent.futures import ThreadPoolExecutor as T
L = sorted((p.stat().st_mtime, p) for p in Path('pinta').glob('*/*_c.png')); G = {p.name[:-6]: p.parent for _, p in L if (p.parent / (p.name[:-6] + '_nn.png')).exists() and Path(f'sale/listo/ropa/{p.name[:-6]}.glb').exists()}; G = {g: d for g, d in G.items() if not Path(f'sale/relleno/ropa/movil/{g}.glb').exists() or g in sys.argv[1:]}; G = {g: d for g, d in G.items() if not sys.argv[1:] or g in sys.argv[1:]}
def one(x): r = subprocess.run([sys.executable, 'rellena.py', x[1].as_posix(), x[0], 'a=sale/relleno'], capture_output=True, text=True); return x, (r.stdout + r.stderr[-400:]).strip()
with T(2) as ex:
    for (g, d), s in ex.map(one, G.items()): print('==', d.name, g, '|', ' ; '.join(l for l in s.splitlines() if not l.startswith('sale/')), flush=True)
