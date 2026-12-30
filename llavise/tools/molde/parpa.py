# python parpa.py <painted folder> name …      the heads photographed before cara.py cleaned the lids: sale/listo/hi/h_<name>.glb once more, with parpados.py
import sys, subprocess, tempfile; from pathlib import Path; sys.path.insert(0, '.'); import glb, parpados; from PIL import Image
for w in sys.argv[2:]:
    f = Path(f'sale/listo/hi/h_{w}.glb'); q = Path(sys.argv[1]) / w / 'color.png'
    if not f.exists() or not q.exists(): print('missing', w); continue
    im = [v for k, v in glb.pictures(f).items() if k.endswith('_m')][0].convert('RGB'); d = Path(tempfile.mkdtemp()); parpados.clean(im, Image.open(q), brow_from=0.088).save(d / 'm_color.png'); subprocess.run([sys.executable, 'mete.py', f, d / 'o.glb', f'map={d}/m_color.png', 'q=91'], check=True); f.write_bytes((d / 'o.glb').read_bytes()); print(w, im.size)
