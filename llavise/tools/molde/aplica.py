# python aplica.py <llavise folder> [names left as they were]      the finished files of sale/listo go into the game: garments, their phone copies, heads, and the same skin at the phone's size
import sys, shutil, subprocess, tempfile; from pathlib import Path; import glb
G, L, NO = Path(sys.argv[1]), Path('sale/listo'), set(sys.argv[2:]); n = 0
for f in [*L.glob('ropa/*.glb'), *L.glob('ropa/movil/*.glb')]:
    if f.stem in NO: continue
    t = G / 'assets' / f.relative_to(L); assert t.exists(), t; n += f.read_bytes() != t.read_bytes(); shutil.copyfile(f, t)
for f in L.glob('hi/h_*.glb'):
    if f.stem in NO: continue
    t = G / 'assets/people' / f.relative_to(L); assert t.exists(), t
    if f.read_bytes() == t.read_bytes(): continue
    n += 1; shutil.copyfile(f, t); m = G / 'assets/people' / f.name; old = glb.pictures(m); c = [v for k, v in old.items() if k.endswith('_color') or k.endswith('_m')]
    if not c: print(f.name, 'phone head without picture'); continue
    new = [v for k, v in glb.pictures(f).items() if k.endswith('_m')][0].convert('RGB'); d = Path(tempfile.mkdtemp()); new.save(d / 'c.png'); src = d / m.name; shutil.copyfile(m, src)
    r = subprocess.run([sys.executable, 'mete.py', str(src), str(d / 'o.glb'), f"map={d / 'c.png'}", 'q=78', f'lado={c[0].size[0]}'], capture_output=True, text=True); assert r.returncode == 0, r.stderr; print(f.name, m.stat().st_size // 1000, '->', (d / 'o.glb').stat().st_size // 1000, 'KB'); shutil.copyfile(d / 'o.glb', m); shutil.rmtree(d)
print(n, 'files new')
