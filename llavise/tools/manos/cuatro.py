# step 4: every kind of hand on the same points, and the files of the game. python cuatro.py [kind ...]  -> pub/manos.bin (computer), pub/movil/manos.bin (phone: the first points of the same), pictures
# file: u32 length of the head, head (JSON), and then: joints u8x4, weights u8x4, picture u16x2, triangles u16 of each level, and for each kind places i16x3 (from the wrist, 1/32767 of `span`) and normals i8x3
from dos import *
from PIL import Image
import json,struct,sys
from scipy.spatial import cKDTree
OUT=B+'pub/'; SPAN=.32
# coef: shape of the donor (40 thick..44), thick/wide: of the palm, fing: of each finger, tips: how far past the last joint (m), and the rest is talla.py
F_=[.0265,.0232,.0240,.0225,.0190]; M_=[.0290,.0250,.0258,.0244,.0208]
KINDS=dict(
 espe=dict(sex='f',thick=.98,wide=.945,fing=[1,.98,.98,.98,.98],tips=F_,t=dict(joint=1.6,tendon=.55,vein=.22,pad=1.,mound=1.,age=.1,slim=.7)),
 mujer=dict(sex='f',thick=1.01,wide=.98,fing=[1.03]*5,tips=F_,t=dict(joint=.95,tendon=.36,vein=.2,pad=1.1,mound=1.1,age=.2,slim=.2)),
 fina=dict(sex='f',thick=.93,wide=.90,fing=[.93,.90,.90,.90,.90],tips=[.0272,.0240,.0248,.0233,.0197],t=dict(joint=.6,tendon=.35,vein=.12,pad=.8,mound=.8,age=.0,slim=.35)),
 vieja=dict(sex='f',thick=.95,wide=.96,fing=[.98,.95,.95,.95,.96],tips=F_,t=dict(joint=1.6,tendon=.8,vein=.8,pad=.8,mound=.85,age=1.,slim=.65)),
 hombre=dict(sex='m',thick=1.14,wide=1.10,fing=[1.13,1.10,1.10,1.10,1.10],tips=M_,t=dict(joint=1.2,tendon=.6,vein=.55,pad=1.,mound=1.1,age=.25,slim=.45)),
 fuerte=dict(sex='m',thick=1.28,wide=1.20,fing=[1.28,1.27,1.27,1.27,1.27],tips=M_,t=dict(joint=1.2,tendon=.6,vein=.9,pad=1.5,mound=1.7,age=.5,slim=.35)),
 viejo=dict(sex='m',thick=1.06,wide=1.07,fing=[1.09,1.05,1.05,1.05,1.06],tips=M_,t=dict(joint=1.75,tendon=.85,vein=.95,pad=.8,mound=.8,age=1.,slim=.7)),
 fino=dict(sex='m',thick=1.03,wide=1.0,fing=[1.03,.99,.99,.99,.99],tips=[.0295,.0256,.0264,.0250,.0213],t=dict(joint=.9,tendon=.7,vein=.45,pad=.8,mound=.8,age=.15,slim=.55)),
 gordo=dict(sex='m',thick=1.30,wide=1.17,fing=[1.33,1.33,1.33,1.33,1.33],tips=M_,t=dict(joint=.15,tendon=.0,vein=.0,pad=1.7,mound=1.9,age=.2,slim=0.,dimple=.8)),
 nino=dict(sex='m',thick=1.02,wide=.98,fing=[1.02,1.0,1.0,1.0,1.0],tips=[.0268,.0232,.0240,.0226,.0192],t=dict(joint=.45,tendon=.1,vein=.0,pad=1.2,mound=1.,age=.0,slim=.0,dimple=.15)),
)
def carry(m,src):
    """Which triangle of the donor each point of the base lies on, and where in it."""
    c=m.V[m.F].mean(1); k=cKDTree(c).query(src,k=24)[1]; a,b,d=[m.V[m.F[k][:,:,i]] for i in range(3)]; v0,v1,v2=b-a,d-a,src[:,None]-a; d00,d01,d11=(v0*v0).sum(2),(v0*v1).sum(2),(v1*v1).sum(2); d20,d21=(v2*v0).sum(2),(v2*v1).sum(2); q=d00*d11-d01*d01+1e-30; v=(d11*d20-d01*d21)/q; w=(d00*d21-d01*d20)/q
    B3=np.stack([1-v-w,v,w],2).clip(0,1); B3/=B3.sum(2,keepdims=True); e=np.linalg.norm((a*B3[...,:1]+b*B3[...,1:2]+d*B3[...,2:])-src[:,None],axis=2); j=e.argmin(1); r=np.arange(len(src)); print('off the donor, worst mm',e[r,j].max()*10); return m.F[k[r,j]],B3[r,j]
class Todas:
    def __init__(s):
        d=np.load(B+'base1.npz'); s.m=MHR(0); s.tri,s.bar=carry(s.m,d['src']); s.W0=d['W']; s.F0=d['F']; s.M,s.F,L=loop(s.F0,len(d['V'])); s.W=L@s.W0; s.b=np.load(B+'base2.npz'); s.r={k:Rig(k) for k in 'fm'}
    def kind(s,name,**over):
        k={**KINDS[name],**over}; rig=s.r[k['sex']]; O,_,T=hand(s.m,rig,k.get('coef',{}),k['thick'],k['wide'],k['tips'],k['fing']); V=(O[s.tri]*s.bar[:,:,None]).sum(1); V=s.M@V; N=vnormals(V,s.F); q=Sitio(V,N,s.W,T,k['tips']); t=Talla(k=np.mean(k['tips'])/np.mean(F_),veins=False,**k['t']); P=t.put(q,k['tips']); return P,blur(s.F,vnormals(P,s.F)),rig
if __name__=='__main__':
    A=Todas(); names=sys.argv[1:] or list(KINDS); b=A.b; at=b['at']; L=[b['l2'],b['l1'],b['l0']]; seen=np.full(len(at),-1); n=0; cut=[]
    for l in L:
        for i in np.unique(l):
            if seen[i]<0: seen[i]=n; n+=1
        cut.append(n)
    o=np.argsort(seen); at=at[o]; uv=b['uv'][o]; L=[seen[l] for l in L]; print('points',cut); J,Wt=game_weights(A.W[at]); Wq=np.round(Wt*255).astype(int); Wq[:,0]+=255-Wq.sum(1); d={}
    ring=np.linalg.norm(0*A.W[at][:,:1],axis=1)
    for k in names: P,N,rig=A.kind(k); H=rig.P[rig.id['L Hand']]; d[k]=((P[at]-H)/SPAN,N[at],KINDS[k]['sex'])
    os.makedirs(OUT+'movil',exist_ok=True)
    def save(f,n,L,err):
        body=[J[:n].astype(np.uint8).tobytes(),Wq[:n].astype(np.uint8).tobytes(),np.round(uv[:n]*65535).astype(np.uint16).tobytes()]+[l.astype(np.uint16).tobytes() for l in L]
        for k in names: p,q,_=d[k]; body+= [np.round(p[:n]*32767).astype(np.int16).tobytes(),np.round(q[:n]*127).astype(np.int8).tobytes()]
        h=json.dumps(dict(n=n,span=SPAN,bones=BONES,tris=[len(l) for l in L],err=err,kinds={k:d[k][2] for k in names}),separators=(',',':')).encode(); h+=b' '*((-len(h))%4); open(f,'wb').write(struct.pack('<I',len(h))+h+b''.join(body)); print(f,os.path.getsize(f))
    e=[float(x) for x in b['err']]; save(OUT+'manos.bin',cut[2],L[::-1],e); save(OUT+'movil/manos.bin',cut[1],L[:2][::-1],e[1:])
    # pictures: colour + (nail / veins and spots) in alpha, relief + dirt in alpha
    c,m,nn,v=[np.asarray(Image.open(B+f'img/mano_{x}.png')).astype(float) for x in 'cmnv']; al=np.where(m[...,0]>127,255,m[...,2]*.6); nailp=m[...,0]; al=np.maximum(nailp*(nailp>90),m[...,2]*.6*(nailp<=90)); lift=lambda a: np.round(90+a*165/255)
    for nm,rgb,a in(('c',c,al),('n',nn,m[...,1]),('v',v,m[...,1])):
        im=Image.fromarray(np.dstack([rgb,lift(a)]).astype(np.uint8)); im.save(OUT+f'mano_{nm}.webp',quality=90 if nm=='c' else 93,method=6,exact=True,alpha_quality=80); im.resize((512,512),Image.BOX).save(OUT+f'movil/mano_{nm}.webp',quality=84 if nm=='c' else 88,method=6,exact=True,alpha_quality=60); print(nm,os.path.getsize(OUT+f'mano_{nm}.webp'),os.path.getsize(OUT+f'movil/mano_{nm}.webp'))
