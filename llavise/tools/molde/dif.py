import json,struct,io,sys; from pathlib import Path; from PIL import Image; import numpy as np
def pics(f):
    b=f.read_bytes(); n=struct.unpack('<I',b[12:16])[0]; j=json.loads(b[20:20+n]); o=28+n; r={}
    for im in j.get('images',[]):
        v=j['bufferViews'][im['bufferView']]; r[im.get('name','')]=b[o+v.get('byteOffset',0):o+v.get('byteOffset',0)+v['byteLength']]
    return r
def get(d,e): k=[x for x in d if x.endswith(e) and len(d[x])>9]; return np.asarray(Image.open(io.BytesIO(d[k[0]])).convert('RGBA').resize((512,512),Image.BOX),float) if k else None
rows=[]
for f in sorted(Path('sale/relleno/ropa').glob('*.glb')):
    g=f.stem; src=sorted(Path('pinta').glob(f'*/{g}_c.png'),key=lambda p:p.stat().st_mtime); l=Path('../pix/sale/listo/ropa')/f.name
    if not src or not l.exists(): print(g,'no source',bool(src),l.exists()); continue
    a=get(pics(l),'_m'); c=np.asarray(Image.open(src[-1]).convert('RGBA').resize((512,512),Image.BOX),float); n=get(pics(f),'_m')
    s=np.abs(a[...,:3]-c[...,:3]).mean(-1); t=np.abs(a[...,:3]-n[...,:3]).mean(-1); rows.append((round(float(np.median(s)),1),round(float(np.percentile(s,90)),1),round(float((t>6).mean()),2),g,src[-1].parent.name,int(l.stat().st_mtime-src[-1].stat().st_mtime)))
for r in sorted(rows,reverse=True): print(*r)
