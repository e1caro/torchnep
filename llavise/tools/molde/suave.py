# python suave.py <llavise folder> h_x [k=0.6]      a new face that went too far: k of the new skin over the one the game has now (run it once, before aplica.py)
import sys, subprocess; from pathlib import Path; import glb; from PIL import Image
G, h, k = Path(sys.argv[1]), sys.argv[2], float(sys.argv[3]) if len(sys.argv) > 3 else 0.6; n = Path(f'sale/listo/hi/{h}.glb'); pic = lambda f: [v for q, v in glb.pictures(f).items() if q.endswith('_m') or q.endswith('_color')][0].convert('RGB')
a, b = pic(n), pic(G / f'assets/people/hi/{h}.glb').resize(pic(n).size, Image.LANCZOS); Image.blend(b, a, k).save('suave.png'); print(subprocess.run([sys.executable, 'mete.py', str(n), str(n) + '.t', 'map=suave.png', 'q=90'], capture_output=True, text=True)); Path(str(n) + '.t').replace(n)
