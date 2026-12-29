# step 3: the pictures: mano_c (how much of the skin's colour comes back, linear / 1.6, sRGB), mano_n (small relief, young), mano_v (the same with the years), mano_m (r nail, g where dirt stays, b veins and spots of age). python tres.py
from dos import *
from PIL import Image
S=2048
def grads(P,uv,FU,F,tri):
    e1,e2=P[F[:,1]]-P[F[:,0]],P[F[:,2]]-P[F[:,0]]; d1,d2=uv[FU[:,1]]-uv[FU[:,0]],uv[FU[:,2]]-uv[FU[:,0]]; det=d1[:,0]*d2[:,1]-d2[:,0]*d1[:,1]; det=np.where(abs(det)<1e-14,1e-14,det)
    fn=np.cross(e1,e2); A2=(fn*fn).sum(1)[:,None]+1e-30; a=np.cross(e2,fn)/A2; b=np.cross(fn,e1)/A2   # gradients of the two places in the triangle
    return (a*d1[:,:1]+b*d2[:,:1])[tri],(a*d1[:,1:]+b*d2[:,1:])[tri]
def col(q,t,A=0.):
    """What the skin gives back, against its mean colour: linear."""
    P=q.P; f,on=q.f,(q.f>=0)*st(.03,.4,q.fw); c=np.ones((len(P),3)); mul=lambda k,rgb: c.__imul__(1+np.clip(k,0,1)[:,None]*(np.array(rgb)-1)); n1=noise3(P,.013,11,2); n2=noise3(P,.0042,12,2); n3=noise3(P,.030,13)
    c*=1+np.stack([.03*n1+.02*n3,.055*n1+.03*n2+.03*n3,.06*n1+.03*n2+.03*n3],1)
    pal=q.palm*st(.0,.35,-q.dn+.1); mul(pal,(1.22,1.13,1.10)); pads=pal*(on*(g(q.t-2.5,.32)+.35*g(q.t-1.5,.3)+.3*g(q.t-.6,.25))+q.hand*(.8*g(q.u-.36,.26)*g(q.v-.10,.33)+.8*g(q.u-.34,.34)*g(q.v-.95,.22)+.7*g(q.u-.93,.10))*(q.fx<.004)); mul(pads*(.75+.25*n1),(1.02,.80,.78))
    tip=on*st(2.35,2.95,q.t); mul(tip*.8,(1.04,.84,.82)); b=q.back; j=on*b*(g(q.t-1,.17)*1.+g(q.t-2,.14)*.8); mul(j*(.8+.3*n2),(.97,.80,.76))
    for i in(1,2,3,4): e=P-q.K[i]; mul(b*g(np.hypot(e@q.lat,e@q.ax),.0085)*.8*(.8+.3*n2),(1.0,.82,.78))
    web=np.zeros(len(P))
    for i in(1,2,3): M=(q.K[i]+q.K[i+1])/2+q.ax*.017; web+=g(np.linalg.norm(P-M,axis=1),.010)
    mul(web*.7,(1.02,.86,.82)); ve=np.zeros(len(P))
    for i,Ln in enumerate(VEINS): d,a=q.way(Ln); ve=np.maximum(ve,g(d,.0019)*st(0,.12,a)*b*q.hand)
    d,a=q.way([(1.0,.05),(1.04,.5),(1.0,.95)]) if 0 else (None,None)
    mul(ve*.55,(.86,.95,1.0)); mul(np.clip(t.cre,0,1.2)*.75,(.74,.55,.50)); fr=st(1.15,1.7,noise3(P,.0024,15))*b*(1-t.inn); mul(fr*.35,(.80,.70,.62)); spots=.8*st(.75,1.9,noise3(P,.0055,16)+.45*noise3(P,.0021,17))*b*(1-on*.6)
    inn=t.inn; a=t.a; nail=np.array([1.20,1.02,1.00])*np.ones((len(P),3)); lun=st(.26,.10,a+(q.z/.0060)**2*.10); nail=nail*(1+lun[:,None]*(np.array([1.13,1.24,1.26])-1)); free=st(.86,.91,a+(q.z/.0062)**2*.05); nail=nail*(1+free[:,None]*(np.array([1.22,1.50,1.55])-1)); nail*=1+.03*np.sin(q.z*7000)[:,None]*0+.04*n2[:,None]; band=g(a-.86,.03); nail*=1-band[:,None]*np.array([.05,.16,.15])
    c=c*(1-inn[:,None])+nail*inn[:,None]; rim=on*g(t.d,.00035)*(1-.6*st(.8,.95,a)); mul(rim*.75,(.62,.46,.42)); mul(on*g(t.d-.0012,.0009)*(t.a<.7)*(1-inn)*.5*st(1.9,2.1,q.t),(1.06,.90,.88))
    dirt=np.clip(.75*np.clip(t.cre,0,1)*(on*1.+.6*pal)+1.0*rim+on*inn*st(.88,.97,a)*.9+on*.25*st(2.2,2.8,q.t)*pal*st(-.2,.9,n2)+.10*on*b*st(.3,1.2,n1),0,1)
    return np.clip(c,.05,1.6),inn,dirt,np.clip(np.maximum(ve*.7*(1-inn),spots),0,1),spots
if __name__=='__main__':
    import sys; which=sys.argv[1]   # n (young) or v (old)
    d=np.load(B+'fino.npz'); V,F,W,U,FU=[d[k] for k in('V','F','W','U','FU')]; b=np.load(B+'base2.npz'); rig=Rig('f'); _,_,T=hand(MHR(4),rig); N=vnormals(V,F); q0=Sitio(V,N,W,T,TIPS); o=dict(n=dict(joint=.85,tendon=.4,vein=.42,slim=.3,age=.1),v=dict(joint=1.6,tendon=.85,vein=1.05,pad=.8,mound=.85,age=1.,slim=.65))[which]
    t=Talla(veins=False,**o); P0=t.put(q0,TIPS); N0=blur(F,vnormals(P0,F)); t.veins=True; Pg=t.put(q0,TIPS); Ng=vnormals(Pg,F)
    tri,bar=raster(U,FU,S,pad=2.5); on=np.nonzero(tri>=0)[0]; tr,br=tri[on],bar[on]; P=mixv(Pg,F,tr,br); n=u_(mixv(Ng,F,tr,br)); w=mixv(W,F,tr,br); w/=w.sum(1,keepdims=True)
    # the light mesh at the same pixels
    lu,lf=b['uv'],b['l0']; lt,lb=raster(lu,lf,S,pad=3.5); lt,lb=lt[on],lb[on]; ok=lt>=0; nl=u_(mixv(N0,F,tr,br)); nl[ok]=u_(mixv(N0[b['at']],lf,lt[ok],lb[ok]))
    gu,gv=grads(Pg,U,FU,F,tr); inner=((bar[on]>=0).all(1)&(bar[on].sum(1)<=1)); q=Sitio(P,n,w,T,TIPS); cl=cells(P,n,q.back); lad=np.full(S*S,-1); lab=islands(len(U),FU); lad[on]=lab[FU[tr,0]]
    h=t.fino(q,TIPS,cl); H=np.zeros(S*S); H[on]=h; D=[]
    for st_ in(1,S):
        r=[]
        for sg in(1,-1): j=np.clip(on+sg*st_,0,S*S-1); m=lad[j]==lad[on]; r.append((np.where(m,sg*(H[j]-h),0),m))
        (a,ma),(c,mc)=r; D.append((a+c)/np.maximum(ma.astype(int)+mc,1)*S)
    gr=D[0][:,None]*gu+D[1][:,None]*gv; gr=gr-n*(gr*n).sum(1,keepdims=True); l=np.linalg.norm(gr,axis=1,keepdims=True); gr*=np.minimum(1,1.1/(l+1e-9)); want=u_(n-gr)
    TT=gu-nl*(gu*nl).sum(1,keepdims=True); BB=gv-nl*(gv*nl).sum(1,keepdims=True); k=np.sqrt(np.maximum((TT*TT).sum(1),(BB*BB).sum(1)))[:,None]+1e-20; rel=encode(want,TT/k,BB/k,nl)
    got=np.zeros(S*S,bool); got[on]=True
    def img(v,back): a=np.tile(np.array(back,float),(S*S,1)); a[on]=v; a=spread(a.reshape(S,S,-1),got.reshape(S,S)); return a.reshape(S//2,2,S//2,2,-1).mean((1,3))
    # how round the surface is there, for the light that spreads in the skin: in the blue, whose place the other two can work out
    E=np.vstack([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]); E.sort(1); E=np.unique(E,axis=0); kv=np.linalg.norm(N0[E[:,0]]-N0[E[:,1]],axis=1)/(np.linalg.norm(P0[E[:,0]]-P0[E[:,1]],axis=1)+1e-9); from scipy.sparse import coo_matrix
    A=coo_matrix((np.ones(2*len(E)),(np.r_[E[:,0],E[:,1]],np.r_[E[:,1],E[:,0]])),(len(P0),)*2).tocsr(); dg=np.asarray(A.sum(1)).ravel(); c=np.bincount(np.r_[E[:,0],E[:,1]],np.r_[kv,kv],len(P0))/dg
    for _ in range(14): c=.3*c+.7*(A@c)/dg
    round_=np.clip(c*.07/6,0,1); print('round',np.percentile(round_*6,[5,50,95]).round(2)); cv=img(mixv(round_[:,None],F,tr,br),(.3,))[...,0]
    os.makedirs(B+'img',exist_ok=True); a=img(rel,(0,0,1)); a/=np.linalg.norm(a,axis=2,keepdims=True); a=np.dstack([a[...,:2],cv*2-1]); Image.fromarray(np.round((a*.5+.5)*255).astype(np.uint8)).save(B+f'img/mano_{which}.png')
    if which=='n':
        c,inn,dirt,ven,sp=col(q,t); a=np.clip(img(c,(1,1,1))/1.6,0,1); a=np.where(a<.0031308,a*12.92,1.055*a**(1/2.4)-.055); Image.fromarray(np.round(a*255).astype(np.uint8)).save(B+'img/mano_c.png'); a=img(np.stack([inn,dirt,ven],1),(0,0,0)); Image.fromarray(np.round(np.clip(a,0,1)*255).astype(np.uint8)).save(B+'img/mano_m.png'); print('mean colour',c[inner].mean(0))
    print('done',which)
