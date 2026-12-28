# python tono.py <dir with cara_<head>.png>: the colour of the skin of every face (linear light), from pictures of the pure colours (tests/people.html ...&ve=color; foto.mjs takes them). Prints the table TONE of js/manos.js.
import numpy as np, sys, glob, os, json
from PIL import Image
lin=lambda c: np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4); T={}
for p in sorted(glob.glob(sys.argv[1]+'/cara_*.png')):
    a=lin(np.asarray(Image.open(p).convert('RGB'))/255.)[125:300,115:285].reshape(-1,3); r,g,b=a.T; a=a[(r>g*1.18)&(g>b*1.05)&(r<g*2.5)&(r>.012)]; l=a@[.3,.6,.1]; a=a[l>.45*np.percentile(l,85)]; l=a@[.3,.6,.1]; q=np.percentile(l,[25,80]); T[os.path.basename(p)[5:-4]]=np.median(a[(l>=q[0])&(l<=q[1])],0)*.96
if len(sys.argv)>2:
    s=json.load(open(sys.argv[2]))['skin']
    for k,v in T.items(): print(f'{k:10s} {v.round(3)} g/r {v[1]/v[0]:.2f} b/r {v[2]/v[0]:.2f}   old {s["h_"+k][:3]}  x{v[0]/s["h_"+k][0]:.2f}')
else: print(', '.join(f"{k}: [{', '.join(('%.3f'%x)[1:].rstrip('0') or '0' for x in v)}]" for k,v in T.items()))
