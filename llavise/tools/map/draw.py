# Draws a district's map file: python draw.py <file.json> <out.png> [x0 z0 x1 z1] [name,x,z ...]
import json,sys,math
import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
d=json.load(open(sys.argv[1],encoding='utf8')); out=sys.argv[2]
fig,ax=plt.subplots(figsize=(16,16)); box=[float(v) for v in sys.argv[3:7]] if len(sys.argv)>6 else [d['at'][0]-d['r'],d['at'][1]-d['r'],d['at'][0]+d['r'],d['at'][1]+d['r']]
for b in d['blocks']: ax.fill(*zip(*b[0]),color='#ddd')
for b in d['buildings']: ax.fill(*zip(*b['p']),fc='#e8d2ac',ec='#97713c',lw=.4)
inb=lambda x,z: box[0]<x<box[2] and box[1]<z<box[3]
for i,r in enumerate(d['floor']): ax.fill(*zip(*r),fc='#cfe3ff' if i==0 else '#fff3',ec='b',lw=.5,zorder=0 if i==0 else 1)
col={'house':'g','yard':'orange','end':'r','wall':'k'}
for k,x,z,w,f,dd,fl,s in d['fronts']:
    u=(math.cos(math.radians(f)),-math.sin(math.radians(f))); n=(math.sin(math.radians(f)),math.cos(math.radians(f)))
    ax.plot([x-u[0]*w/2,x+u[0]*w/2],[z-u[1]*w/2,z+u[1]*w/2],color=col[k],lw=2.2); ax.plot([x,x-n[0]*dd],[z,z-n[1]*dd],color=col[k],lw=.6)
for s in d['streets']:
    ax.plot(*zip(*s['p']),color='navy',lw=.5)
    m=s['p'][len(s['p'])//2]
    if s['n'] and inb(*m): ax.text(*m,s['n']+' %.1f'%s['w'],fontsize=6,color='navy')
for s in d['signs']:
    if inb(s[1],s[2]): ax.text(s[1],s[2],s[0],fontsize=5,color='m')
for o in d['open']:
    if o['n']:
        c=[sum(v)/len(o['p']) for v in zip(*o['p'])]
        if inb(*c): ax.text(*c,o['n'],fontsize=7,color='green')
for p in d['points']:
    if p[0] in('fountain','gate') and inb(p[1],p[2]): ax.plot(p[1],p[2],'r^'); 
for a in sys.argv[7:]:
    n,x,z=a.split(','); ax.plot(float(x),float(z),'mo',ms=5); ax.text(float(x),float(z),n,fontsize=8,color='k',weight='bold')
ax.set_xlim(box[0],box[2]);ax.set_ylim(box[3],box[1]);ax.set_aspect('equal');ax.grid(alpha=.4)
st=10 if box[2]-box[0]<201 else 20
ax.set_xticks(range(int(box[0]//st*st),int(box[2])+1,st));ax.set_yticks(range(int(box[1]//st*st),int(box[3])+1,st));plt.tight_layout();plt.savefig(out,dpi=95)
