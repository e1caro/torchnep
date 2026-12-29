# Brings the plaques of pared.py into the game: the pictures as WebP, and js/placas.js, which says where the page writes the number of the chapter.
#   python tools/pared/bandas.py <folder of the wide ones> <folder of the tall ones>
import glob, json, os, re, sys
from PIL import Image
here = os.path.dirname(os.path.abspath(__file__)); root = os.path.join(here, '..', '..'); T = {}
for kind, folder in zip('hv', sys.argv[1:3]):
    for f in sorted(glob.glob(os.path.join(folder, 'ch*.png'))):
        n = os.path.basename(f)[:-4].removesuffix('_v'); im = Image.open(f).convert('RGB'); q = 84
        im.save(os.path.join(root, 'assets', 'placas', n + ('_v' if kind == 'v' else '') + '.webp'), quality=q, method=6)
        j = f[:-4] + '.json'
        if os.path.exists(j) and n != 'ch12b': d = json.load(open(j)); T.setdefault(n, {})[kind] = [*im.size, d['cells'], *[c for p in d['quad'] for c in p]]
s = open(os.path.join(root, 'js', 'placas.js'), encoding='utf8').read(); a, b = s.index('// <bandas>\n') + 12, s.index('// </bandas>')
old = dict(re.findall(r'^  (\w+): (\{ .*\}),\s*$', s[a:b], re.M)); L = {k: '{ ' + ', '.join(f"{o}: [{', '.join(f'{v:g}' for v in T[k][o])}]" for o in T[k]) + ' }' for k in T}; old.update(L)      # the chapters that are not in the folders keep their line
rows = ''.join(f'  {k}: {old[k]},\n' for k in sorted(old))
open(os.path.join(root, 'js', 'placas.js'), 'w', encoding='utf8', newline='\r\n').write(s[:a] + rows + s[b:]); print(len(T), 'chapters')
