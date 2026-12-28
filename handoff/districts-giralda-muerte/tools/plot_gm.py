import json,sys
d,x0,z0,x1,z1,sc,out=sys.argv[1],*map(float,sys.argv[2:7]),sys.argv[7]
m=json.load(open(f'/home/user/torchnep/llavise/assets/map/{d}.json'))
X=lambda x:(x-x0)*sc
Z=lambda z:(z-z0)*sc
W,H=(x1-x0)*sc,(z1-z0)*sc
o=[f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" style="background:#ddd;font:10px sans-serif">']
def poly(p,f,s,w=1,op=1): o.append(f'<polygon points="{" ".join(f"{X(a):.1f},{Z(b):.1f}" for a,b in p)}" fill="{f}" stroke="{s}" stroke-width="{w}" fill-opacity="{op}"/>')
fl=m['floor']
path=' '.join('M'+' L'.join(f'{X(a):.1f},{Z(b):.1f}' for a,b in r)+' Z' for r in fl)
for b in m['blocks']: 
    try: poly(b if isinstance(b[0][0],(int,float)) else b[0],'#ccc','#999')
    except Exception as e: pass
for b in m['buildings']: poly(b['p'],'#c9a','#865',1,.6)
o.append(f'<path d="{path}" fill="#ffe" stroke="none" fill-rule="evenodd"/>')
for b in m['open']: poly(b['p'],'#8c8','#383',1,.25)
for b in m['water']: poly(b,'#48f','#00f')
import math
C={'house':'#000','wall':'#a00','yard':'#080','end':'#f0f'}
for f in m['fronts']:
    k,x,z,w,yaw=f[:5];c,s=math.cos(math.radians(yaw)),math.sin(math.radians(yaw))
    o.append(f'<line x1="{X(x-c*w/2)}" y1="{Z(z+s*w/2)}" x2="{X(x+c*w/2)}" y2="{Z(z-s*w/2)}" stroke="{C.get(k,"#00f")}" stroke-width="3"/>')
g=int(sys.argv[8]) if len(sys.argv)>8 else 10
a=math.ceil(x0/g)*g
while a<x1: o.append(f'<line x1="{X(a)}" y1="0" x2="{X(a)}" y2="{H}" stroke="#00f" stroke-opacity=".25"/><text x="{X(a)+1}" y="10" fill="#00f">{a}</text>');a+=g
a=math.ceil(z0/g)*g
while a<z1: o.append(f'<line y1="{Z(a)}" x1="0" y2="{Z(a)}" x2="{W}" stroke="#00f" stroke-opacity=".25"/><text x="1" y="{Z(a)-1}" fill="#00f">{a}</text>');a+=g
for n,x,z,y in m['signs']: o.append(f'<text x="{X(x)}" y="{Z(z)}" fill="#d00">{n}</text>')
for n,x,z in m['points']: o.append(f'<circle cx="{X(x)}" cy="{Z(z)}" r="3" fill="#090"/><text x="{X(x)}" y="{Z(z)}" fill="#090">{n}</text>')
o.append('</svg>');open(out+'.svg','w').write('\n'.join(o))
