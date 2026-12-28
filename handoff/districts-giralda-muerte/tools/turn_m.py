import json,math,sys
deg=-37.16; c,s=math.cos(math.radians(deg)),math.sin(math.radians(deg))
m=json.load(open('/home/user/torchnep/llavise/assets/map/muerte.json'))
R=lambda p:(p[0]*c+p[1]*s,-p[0]*s+p[1]*c)
# side lines of Patio de Banderas
a,b=R((-77,-48)),R((-40.1,1.1)); d,e=R((-88,10)),R((-72.7,29.9)); print('NE',a,b,'SW',d,e,'jud',R((-33.7,15.6)),R((-59.3,29.7)))
gx=(a[0]+d[0])/2; gz=float(sys.argv[1]); ox,oz=47-gx,-53.8-gz; print('ox,oz',ox,oz)
P=lambda p:[round(R(p)[0]+ox,2),round(R(p)[1]+oz,2)]
m['floor']=[[P(p) for p in r] for r in m['floor']]
for k in('buildings','open'): 
    for b in m[k]: b['p']=[P(p) for p in b['p']]
m['water']=[[P(p) for p in r] for r in m['water']]; m['blocks']=[]
m['fronts']=[[f[0],*P(f[1:3]),f[3],f[4]+deg,*f[5:]] for f in m['fronts']]
m['signs']=[[n,*P((x,z)),y+deg] for n,x,z,y in m['signs']]
m['points']=[[n,*P((x,z))] for n,x,z in m['points']]
m['streets']=[{**q,'p':[P(p) for p in q['p']]} for q in m['streets']]
json.dump(m,open('/tmp/claude-0/s/125024575263/scratchpad/map/muerte/turned.json','w'))
