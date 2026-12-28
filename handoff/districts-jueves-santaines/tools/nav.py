import json,sys,math
from PIL import Image,ImageDraw,ImageFont
d=json.load(open(sys.argv[1]));x0,z0,x1,z1=map(float,sys.argv[3].split(','));S=float(sys.argv[4]);ylo,yhi=(map(float,sys.argv[5].split(',')) if len(sys.argv)>5 else (0.3,1.7))
im=Image.new('RGB',(int((x1-x0)*S),int((z1-z0)*S)),'#fff');D=ImageDraw.Draw(im,'RGBA');T=lambda x,z:((x-x0)*S,(z-z0)*S);f=ImageFont.load_default(10)
for x,y,z in d['nav']:
    a,b=T(x-.4,z-.4);D.rectangle([a,b,a+.8*S,b+.8*S],fill=(150,220,150,255) if y<1 else (240,220,120,200))
for l in d['lamps']:
    if l[1]>-10: 
        r=l[3]*.85*S;a,b=T(l[0],l[2]);D.ellipse([a-r,b-r,a+r,b+r],outline=(255,150,0,60) if l[5]!=0xfff1d0 else (60,120,255,90))
for b in d['boxes']:
    sx,sy,sz,px,py,pz,r,_=b
    if py+sy/2<ylo or py-sy/2>yhi: continue
    c,s=math.cos(r),math.sin(r);P=[T(px+u*c+v*s,pz-u*s+v*c) for u,v in((-sx/2,-sz/2),(sx/2,-sz/2),(sx/2,sz/2),(-sx/2,sz/2))];D.polygon(P,fill=(120,60,60,110),outline=(80,0,0,255))
for k,p in d['points'].items():
    a,b=T(p[0],p[2]);D.ellipse([a-2,b-2,a+2,b+2],fill=(0,0,255,255));D.text((a+2,b-4),k,fill=(0,0,160,255),font=f)
im.save(sys.argv[2])
