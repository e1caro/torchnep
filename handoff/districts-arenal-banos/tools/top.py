import json,sys
from PIL import Image,ImageDraw
f,out,x0,z0,x1,z1,S=sys.argv[1],sys.argv[2],*map(float,sys.argv[3:8])
d=json.load(open(f)); im=Image.new('RGB',(int((x1-x0)*S),int((z1-z0)*S)),'black'); g=ImageDraw.Draw(im); T=lambda x,z:((x-x0)*S,(z-z0)*S)
def rot(q,v):
    x,y,z,w=q; a,b,c=v; tx,ty,tz=2*(y*c-z*b),2*(z*a-x*c),2*(x*b-y*a); return (a+w*tx+y*tz-z*ty,b+w*ty+z*tx-x*tz,c+w*tz+x*ty-y*tx)
L=[]
for s,p,q,n in d['b']:
    top=p[1]+s[1]/2; bot=p[1]-s[1]/2; L.append((top,bot,s,p,q,n))
for top,bot,s,p,q,n in sorted(L,key=lambda a:a[0]):
    if top>14 and s[0]*s[2]>900 or bot>2.6: continue
    c=[rot(q,(sx*s[0]/2,0,sz*s[2]/2)) for sx,sz in((-1,-1),(1,-1),(1,1),(-1,1))]
    col='#132a55' if top<-.9 else '#554a38' if top<.45 else '#a08040' if top<1.6 else '#d8d0c0' if n else '#c05050'
    g.polygon([T(p[0]+a[0],p[2]+a[2]) for a in c],fill=col,outline='#333' if top>.45 else None)
for x,z,r in d['l']:
    a,b=T(x,z); g.ellipse((a-2,b-2,a+2,b+2),fill='yellow')
for k,x,y,z in d['p']:
    a,b=T(x,z); g.ellipse((a-2,b-2,a+2,b+2),fill='#0f0'); g.text((a+3,b-5),k,fill='#7f7')
im.save(out)
