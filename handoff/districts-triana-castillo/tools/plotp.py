import json,sys,math,re
import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
f0,out=sys.argv[1:3]; box=[float(v) for v in sys.argv[3].split(',')] if len(sys.argv)>3 else [-130,-130,130,130]
s=open(f0).read(); s=s[s.index('{'):s.rindex('}')+1]; m=json.loads(s); ov=sys.argv[4] if len(sys.argv)>4 else None
k=17/max(box[2]-box[0],box[3]-box[1]); f,a=plt.subplots(figsize=(k*(box[2]-box[0]),k*(box[3]-box[1])))
for w in m['water']: a.fill(*zip(*w),color='#9cf')
for o in m['open']: a.fill(*zip(*o['p']),color='#cfc',ec='g')
for b in m['buildings']: a.fill(*zip(*b['p']),color='#ddd',ec='#999')
for r in m['floor']: a.plot(*zip(*(r+[r[0]])),'k',lw=1)
C=dict(house='b',wall='brown',yard='g',end='r')
for kd,x,z,W,y,*_ in m['fronts']:
    c,s=math.cos(math.radians(y)),math.sin(math.radians(y)); a.plot([x-c*W/2,x+c*W/2],[z+s*W/2,z-s*W/2],color=C.get(kd,'m'),lw=2.5)
for s in m['streets']:
    a.plot(*zip(*s['p']),'--',color='orange',lw=1); q=s['p'][len(s['p'])//2]
    if box[0]<q[0]<box[2] and box[1]<q[1]<box[3]: a.text(*q,f"{s['n']} {s['c']} {s['w']}",fontsize=8,color='#a40')
for s in m['signs']: a.text(s[1],s[2],s[0],color='purple',fontsize=8)
if ov: exec(open(ov).read())
a.set_xlim(box[0],box[2]);a.set_ylim(box[3],box[1]);a.set_aspect('equal');a.grid(alpha=.4)
a.set_xticks(range(int(box[0]),int(box[2])+1,5 if k>.09 else 10));a.set_yticks(range(int(box[1]),int(box[3])+1,5 if k>.09 else 10));a.tick_params(labelsize=7)
f.tight_layout();f.savefig(out,dpi=72)
