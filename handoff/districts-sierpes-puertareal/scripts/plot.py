import json,sys
import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt, math
m=json.load(open(sys.argv[1])); fig,ax=plt.subplots(figsize=(14,20))
for b in m['buildings']: ax.fill(*zip(*b['p']),fc='#eee',ec='#bbb',lw=.4)
for i,r in enumerate(m['floor']): ax.fill(*zip(*r),fc='#ffe9a8' if i==0 else '#fff',ec='k',lw=.6)
C={'house':'b','yard':'g','end':'r','wall':'m'}
for k,x,z,W,y,d,fl,s in m['fronts']:
    a=math.radians(y); ax.plot([x-math.cos(a)*W/2,x+math.cos(a)*W/2],[z+math.sin(a)*W/2,z-math.sin(a)*W/2],C[k],lw=1.6)
for n,x,z,y in m['signs']: ax.text(x,z,n[6:],fontsize=6,color='r')
for s in m['streets']: ax.plot(*zip(*s['p']),'k:',lw=.5)
B=[float(v) for v in sys.argv[3:7]] if len(sys.argv)>3 else None
if B: ax.set_xlim(B[0],B[2]); ax.set_ylim(B[3],B[1])
else: ax.invert_yaxis()
ax.set_aspect('equal'); ax.grid(lw=.3); st=float(sys.argv[7]) if len(sys.argv)>7 else 10; import numpy as np
ax.set_xticks(np.arange(ax.get_xlim()[0]//st*st,ax.get_xlim()[1],st)); ax.set_yticks(np.arange(ax.get_ylim()[1]//st*st,ax.get_ylim()[0],st)); plt.tight_layout(); plt.savefig(sys.argv[2],dpi=75)
