"""Tiny blurred copies of the photographs behind the loading screens, written into css/borrosas.css: what is seen in the first instant, until the photograph itself is there.   python -I tools/borrosas.py   (from llavise/, after changing assets/placas or assets/ui/muro*)"""
import base64, glob, io, os
from PIL import Image, ImageFilter


def tiny(f, w):
    i = Image.open(f).convert('RGB'); h = max(1, round(i.height * w / i.width)); i = i.filter(ImageFilter.GaussianBlur(i.width / w * .6)).resize((w, h), Image.LANCZOS); o = io.BytesIO(); i.save(o, 'WEBP', quality=38, method=6)
    return f'url(data:image/webp;base64,{base64.b64encode(o.getvalue()).decode()})'


L = ['/* made by tools/borrosas.py: tiny blurred copies of the photographs of the loading screens, for the first instant */']
L.append(f"#boot.foto {{ background: {tiny('assets/ui/muro.webp', 40)} 20% 10% / cover, var(--night); }}")
L.append(f"@media (orientation: portrait) {{ #boot.foto {{ background: {tiny('assets/ui/muro_v.webp', 24)} 50% 0 / cover, var(--night); }} }}")
L.append(f"@media (orientation: landscape) and (max-height: 480px) {{ #boot.foto {{ background: {tiny('assets/ui/muro_l.webp', 40)} 0 30% / cover, var(--night); }} }}")
P = sorted(os.path.basename(f)[:-5] for f in glob.glob('assets/placas/*.webp'))
for n in P:
    if not n.endswith('_v'): L.append(f"#loading.espera[data-ch='{n}'] {{ background: {tiny(f'assets/placas/{n}.webp', 24)} 50% 50% / cover, var(--night); }}")
L.append('@media (orientation: portrait) {')
for n in P:
    if n.endswith('_v'): L.append(f"  #loading.espera[data-ch='{n[:-2]}'] {{ background: {tiny(f'assets/placas/{n}.webp', 16)} 50% 50% / cover, var(--night); }}")
L.append('}')
open('css/borrosas.css', 'w', encoding='utf-8', newline='\n').write('\n'.join(L) + '\n'); print(len(P), 'plates,', os.path.getsize('css/borrosas.css'), 'bytes')
