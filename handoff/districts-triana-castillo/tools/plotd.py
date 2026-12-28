import json,sys,math
import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
f0,out,box=sys.argv[1:4]; y=float(sys.argv[4]) if len(sys.argv)>4 else 0; d=json.load(open(f0)); b=[float(v) for v in box.split(',')]
f,a=plt.subplots(figsize=(17,17*(b[3]-b[1])/(b[2]-b[0])))
n=[p for p in d['nav'] if p[1]==y]; a.scatter([p[0] for p in n],[p[2] for p in n],s=9,c='#8f8',marker='s')
for sx,sy,sz,x,yy,z,r,nv in d['boxes']:
    if yy-sy/2>y+1.5 or yy+sy/2<y+0.45 : continue
    c,s=math.cos(r),math.sin(r); P=[(x+u*sx/2*c+v*sz/2*s, z-u*sx/2*s+v*sz/2*c) for u,v in((-1,-1),(1,-1),(1,1),(-1,1))]; a.fill(*zip(*P),color='#555' if nv else '#c66',alpha=.5)
for x,yy,z,R,i,c in d['lamps']:
    if i: a.add_patch(plt.Circle((x,z),R*.85,color='#fb3' if c==0xffb45e else '#6af',alpha=.09)); a.plot(x,z,'.',color='orange' if c==0xffb45e else 'b')
for k,p in d['points'].items():
    if b[0]<p[0]<b[2] and b[1]<p[2]<b[3] and abs(p[1]-y)<4: a.plot(p[0],p[2],'r.'); a.text(p[0],p[2],k,fontsize=7,color='r')
a.set_xlim(b[0],b[2]); a.set_ylim(b[3],b[1]); a.set_aspect('equal'); a.grid(alpha=.3); f.tight_layout(); f.savefig(out,dpi=68)
