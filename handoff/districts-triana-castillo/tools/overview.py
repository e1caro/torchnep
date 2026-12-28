# overview in unrotated metres around the Altozano
import json,math
import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
S='/tmp/claude-0/s/125024575263/scratchpad/map/'; A=(37.3852,-6.0033)
T=lambda p:((p[0]-A[1])*111320*math.cos(math.radians(A[0])),(A[0]-p[1])*110950)
f,a=plt.subplots(figsize=(17,17))
def rings(g):
    if g['type']=='Polygon': yield g['coordinates'][0]
    elif g['type']=='MultiPolygon':
        for p in g['coordinates']: yield p[0]
for k,c in (('water','#9cf'),('land_use','#cfc'),('building','#ddd')):
    for l in open(S+k+'.jsonl'):
        o=json.loads(l)
        if k=='land_use' and o['p'].get('class') not in('pedestrian','plaza','park','garden','grass'):continue
        for r in rings(o['g']):
            q=[T(p) for p in r]
            if min(math.hypot(*p) for p in q)>210 and k!='water':continue
            a.fill(*zip(*q),color=c,ec='#888',lw=.6)
            n=o['p'].get('name'); cx=sum(p[0] for p in q)/len(q);cz=sum(p[1] for p in q)/len(q)
            if n and k!='water' and abs(cx)<200 and abs(cz)<200:a.text(cx,cz,n,fontsize=6,ha='center')
for l in open(S+'segment.jsonl'):
    o=json.loads(l)
    if o['p'].get('subtype')!='road':continue
    q=[T(p) for p in o['g']['coordinates']]
    if min(math.hypot(*p) for p in q)>220:continue
    a.plot(*zip(*q),lw=1,color='r' if o['p'].get('name') else '#c90'); m=q[len(q)//2]
    if o['p'].get('name') and abs(m[0])<200 and abs(m[1])<200:a.text(*m,o['p']['name'],fontsize=7,color='#900')
a.set_xlim(-200,130);a.set_ylim(150,-180);a.set_aspect('equal');a.grid(alpha=.4);a.set_xticks(range(-200,131,10));a.set_yticks(range(-180,151,10));a.tick_params(labelsize=6)
f.tight_layout();f.savefig(S+'triana/overview.png',dpi=75)
