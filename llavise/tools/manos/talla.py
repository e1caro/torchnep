# What is carved on the smooth hand. All heights in metres, along the normal. Points come with their shares W (21 bones, mano.py) and the bones T.
from mano import *
from zapatos import noise3
from scipy.spatial import cKDTree
g=lambda x,w: np.exp(-(x/w)**2)
def curve(P,n=60):
    """Points along a soft line through P."""
    P=np.array(P,float); Q=np.vstack([2*P[0]-P[1],P,2*P[-1]-P[-2]]); o=[]
    for i in range(1,len(Q)-2):
        t=np.linspace(0,1,n,endpoint=False)[:,None]; a,b,c,d=Q[i-1:i+3]; o.append(.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
    return np.vstack(o+[P[-1:]])
class Sitio:
    """Where each point is: finger f (-1 none), how far along it (0 knuckle, 1, 2 joints, 3 tip), y towards the back, z sideways; u, v on the palm (0 wrist .. 1 knuckles, 0 index .. 1 little finger)."""
    def __init__(s,P,N,W,T,tips):
        s.P,s.N,s.W,s.T=P,N,W,T; n=len(P); fw=np.stack([W[:,6+3*f:9+3*f].sum(1) for f in range(5)],1); s.f=np.where(fw.max(1)>.03,fw.argmax(1),-1); s.fw=fw.max(1); s.t=np.zeros(n); s.y=np.zeros(n); s.z=np.zeros(n); s.L=np.ones(n); s.x=np.zeros(n); s.dn=np.zeros(n)
        for f in range(5):
            k=np.nonzero(s.f==f)[0]; best=np.full(len(k),9.)
            for a in range(3):
                b,B_,l=T[6+3*f+a]; q=(P[k]-b)@B_; t=q[:,0]/l; c=np.clip(t,-.6 if a==0 else 0,1); r=np.linalg.norm(q-np.stack([c*l,0*c,0*c],1),axis=1); m=r<best-1e-9; j=k[m]; best[m]=r[m]; s.t[j]=a+(c[m] if a<2 else np.minimum(t[m],1)); s.y[j]=-q[m,1]; s.z[j]=q[m,2]; s.L[j]=l; s.x[j]=q[m,0]
            # the share of the normal that looks to the back
        d=np.zeros((n,3))
        for k_ in range(21): d-=W[:,k_:k_+1]*T[k_][1][:,1]
        s.up=u_(d); s.dn=(N*s.up).sum(1); s.back=st(-.05,.45,s.dn); s.palm=st(.0,.45,-s.dn)
        wr=T[1][0]; K=[T[6+3*f][0] for f in range(5)]; s.wr=wr; s.K=K; lat=u_(K[4]-K[1]); mid=(K[1]+K[2]+K[3]+K[4])/4; ax=u_(mid-wr); lat=u_(lat-ax*(lat@ax)); s.lat,s.ax=lat,ax; s.width=abs((K[4]-K[1])@lat); q=P-wr; X=q@ax; Z=q@lat
        # the knuckles stand on an arch: u is 1 on it
        kz=np.array([(k-wr)@lat for k in K[1:]]); kx=np.array([(k-wr)@ax for k in K[1:]]); s.lon=np.interp(Z,kz,kx); s.u=X/s.lon; s.v=(Z-kz[0])/(kz[3]-kz[0]); s.X,s.Z=X,Z
        fa=T[0]; s.fx=(P-T[0][0]-T[0][1][:,0]*T[0][2])@(-T[0][1][:,0])   # up the forearm from the wrist
        s.hand=np.clip(1-s.fw,0,1)
    def way(s,L,wob=.0006):
        """Distance to a line drawn on the palm or the back, and how far along it (0..1). The line is not quite straight."""
        c=curve(L)*np.array([.092,s.width]); Q=np.stack([s.u*.092,s.v*s.width],1); Q=Q+wob*np.stack([noise3(s.P,.009,61),noise3(s.P,.009,62)],1); d,i=cKDTree(c).query(Q); return d,i/len(c)
VEINS=[[(1.02,.5),(.86,.47),(.68,.38),(.48,.40),(.24,.50),(-.05,.55),(-.45,.50)],[(1.02,.85),(.88,.80),(.72,.64),(.58,.50),(.48,.40)],[(1.0,.16),(.86,.20),(.74,.31),(.68,.38)],[(.72,.64),(.54,.78),(.30,.90),(.02,.95),(-.45,.88)],[(.74,.02),(.52,-.05),(.28,.02),(.02,.10),(-.45,.12)]]
PALM=[([(.70,1.12),(.77,.88),(.82,.62),(.87,.40),(.96,.22)],.00085,1.0),([(.76,-.22),(.735,.08),(.70,.34),(.61,.60),(.47,.90)],.0008,.9),([(.76,-.22),(.71,.08),(.60,.27),(.44,.39),(.26,.43),(.09,.42)],.0009,1.1),([(.30,.55),(.55,.52),(.80,.55)],.0006,.35),([(.92,.42),(.955,.55),(.945,.72),(.965,.80)],.0005,.3),([(.45,.12),(.36,.27),(.22,.34)],.0006,.3),([(.55,.02),(.47,.18),(.38,.30)],.0005,.3),([(.35,.78),(.44,.92),(.52,1.05)],.0005,.35)]
class Talla:
    # joint: knuckles, tendon, vein, pad: flesh of the pads, mound: thumb and little finger, edge: length of the free edge of the nails (mm), age: 0..1, slim: hollows between the bones
    D=dict(joint=.6,tendon=.36,vein=.22,pad=1.,mound=1.,edge=.8,age=.1,slim=.3,k=1.,dimple=0.,nw=1.,veins=True)
    def __init__(s,**o): s.__dict__.update({**s.D,**o})
    def nail(s,q,tips):
        """Distance to the edge of the nail (inside is negative), place along it (0 root .. 1 edge), and the plane it wants to lie on."""
        f=q.f; Lt=np.array(tips)[np.maximum(f,0)]; k=np.array([1.28,1.,1.04,.98,.80])[np.maximum(f,0)]*s.k; w=.0043*k*s.nw; ln=.0100*k; xe=Lt-.0026+s.edge*.001-np.where(f==0,.0008,0); xp=xe-ln; cx=(xe+xp)/2; x=q.x-cx; a=np.abs(q.z)-w*.50; hl=ln/2
        r=w*.72; dx=np.abs(x)-(hl-r*np.where(x>0,.75,.95)); a=np.abs(q.z)-(w-r); rr=np.where(x>0,r*.75,r*.95); dz=np.abs(q.z)-(w-rr); d=np.hypot(np.maximum(dx,0),np.maximum(dz,0))+np.minimum(np.maximum(dx,dz),0)-rr
        on=(f>=0)&(q.t>2.001)&(q.y>-.0035); return np.where(on,d,.02),(q.x-xp)/ln,w,xp,ln
    def geo(s,q,tips):
        """The broad shapes, that the light mesh can carry."""
        P=q.P; f,t,y,z,L=q.f,q.t,q.y,q.z,q.L; on=(f>=0)*st(.03,.4,q.fw); four=(f>0); h=np.zeros(len(P)); B_,V_=q.back,q.palm
        # pads of the fingers, and the joints that part them
        th=np.where(f==0,1.25,1.)
        h+=on*V_*s.pad*th*(.00075*g(t-2.52,.30)+.0006*g(t-1.5,.26)*np.where(f==0,.6,1)+.0006*g(t-.68,.20)*four); h-=on*V_*(.00050*g((t-1)*L,.0021)+.00045*g((t-2)*L,.0019))*(.6+.4*s.pad); h-=on*V_*four*.0004*g((t-.42)*L,.0024)
        side=1-np.abs(q.dn); h+=on*side*s.joint*(.00045*g((t-1)*L,.0065)+.0003*g((t-2)*L,.005)); h+=on*B_*s.joint*(.0007*g((t-1)*L,.006)+.0003*g((t-2)*L,.0042)); h-=on*B_*.00025*(1-s.dimple)*(g(t-1.5,.22)+g(t-.55,.25)*four)
        # knuckles
        for i in(1,2,3,4):
            e=P-q.K[i]; r=np.hypot(e@q.lat,(e@q.ax-.001)*.8); h+=B_*(s.joint*1.5-s.dimple*2.6)*.0010*g(r,.0078)
            if i<4: M=(q.K[i]+q.K[i+1])/2; e=P-M; h-=B_*s.slim*.0017*g(np.hypot(e@q.lat,(e@q.ax+.006)*.45),.0052)
            d=np.abs((P-q.wr)@q.lat-q.u*((q.K[i]-q.wr)@q.lat)); h+=B_*s.tendon*.00085*g(d,.0023)*st(.16,.42,q.u)*st(1.02,.86,q.u)*q.hand**.5
            if i<4: a=((q.K[i]+q.K[i+1])/2-q.wr)@q.lat; d=np.abs((P-q.wr)@q.lat-q.u*a); h-=B_*s.slim*.0011*g(d,.0042)*st(.30,.6,q.u)*st(1.0,.8,q.u)
        for i,Ln in enumerate(VEINS if s.veins else []):
            d,a=q.way(Ln); w=.0014*(1.15 if i in(0,3) else .95); h+=B_*s.vein*.00085*g(d,w)*st(0,.12,a)*(.75+.3*noise3(P,.018,50+i))
        # palm: ball of the thumb, of the little finger, the row under the fingers
        c=np.stack([q.u*.092,q.v*q.width],1); gp=lambda u,v,a,b: np.exp(-((q.u-u)*.092/a)**2-((q.v-v)*q.width/b)**2)
        pal=st(.0,.5,-q.dn); h+=pal*s.mound*(.0022*gp(.36,.12,.024,.015)+.0018*gp(.34,.92,.030,.012)+.0011*(gp(.93,.10,.009,.012)+gp(.94,.50,.008,.012)+gp(.92,.88,.009,.012))-.0010*gp(.55,.52,.018,.011))
        h-=pal*.0005*g(q.fx-.001,.0035)
        # little cushions of a fat hand: a dimple over each knuckle, rings at the joints
        if s.dimple: h+=on*s.dimple*(.0009*g(t-.55,.3)*four+.0008*g(t-1.5,.25)); h+=B_*s.dimple*.0016*g(q.u-.6,.35)*g(q.v-.5,.7)*q.hand
        # the nail lies flat on its bed and ends in an edge
        d,a,w,xp,ln=s.nail(q,tips); inn=st(.0005,-.0004,d); base=np.zeros(5); sl=np.zeros(5)
        for i in range(5):
            m=(f==i)&(np.abs(z)<.0016)&(np.abs(q.x-xp-.0015)<.0013)&(q.dn>.3); m2=(f==i)&(np.abs(z)<.0016)&(np.abs(q.x-xp-.0052)<.0013)&(q.dn>.3); base[i]=y[m].mean() if m.any() else .006; sl[i]=np.clip((y[m2].mean()-base[i])/.0037,-.16,.02) if m2.any() and m.any() else -.08
        ff=np.maximum(f,0); R=np.array([.0088,.0066,.0070,.0066,.0055])[ff]*s.k; want=base[ff]+.00005+sl[ff]*.75*(q.x-xp-.0015)-R+np.sqrt(np.maximum(R*R-z*z,1e-9)); s.want=want; s.par=(base,sl,R); s.dy=inn*(want-y)*st(-.05,.25,a); s.dy=np.clip(s.dy,-.0008,.0026)*st(-.0014,.0012,y)
        rim=g(d-.0009,.0008)*st(.92,.6,a)*on*st(-.001,.0012,y)*st(1.9,2.1,t); h+=.00028*rim; h*=1-.8*inn; return h
    def put(s,q,tips): # the points moved
        h=s.geo(q,tips); return q.P+q.N*h[:,None]+q.up*s.dy[:,None]
    def fino(s,q,tips,cells=None):
        """The small relief for the picture. Returns height, and what the colours need: depth of the creases, nail."""
        P=q.P; f,t,y,z,L=q.f,q.t,q.y,q.z,q.L; on=(f>=0)*st(.03,.4,q.fw); four=f>0; B_,V_=q.back,q.palm; A=s.age; wob=.0007*noise3(P,.007,21)+.0003*noise3(P,.0026,22); nz=.5+.5*np.clip(noise3(P,.0030,3),-1,1); cre=np.zeros(len(P)); h=np.zeros(len(P))
        arch=np.abs(z)**2*28   # the folds over a joint bow
        for j,cs,dp,len_ in((1,(-.0052,-.0034,-.0019,-.0006,.0007,.0021,.0037,.0054),.00030,.0062),(2,(-.0026,-.0012,.0001,.0014,.0028),.00020,.0054)):
            e=(t-j)*L+wob
            for i,c in enumerate(cs):
                bow=arch*np.sign(c+1e-9)*min(1,abs(c)/.003)*.9; k=(1-.45*abs(c)/abs(cs[0])); d=on*B_*g(e-c-bow,.00042+.00012*A)*g(z,len_)*k*(.45+.75*nz)*(1.25 if f is None else 1); cre+=d*(.8+.6*A); h-=dp*(1+1.1*A)*d
        for j,cs in((1,(-.0012,.0011)),(2,(0.,))):
            for c in cs: d=on*V_*g((t-j)*L+wob*1.1-c,.00068)*(.55+.5*nz); cre+=d*.62; h-=.00030*d
        for c in(-.0014,.0013): d=on*four*V_*g((t-.42)*L+wob*1.1-c-z*z*20,.00068)*(.5+.5*nz); cre+=d*.55; h-=.00027*d
        # fine cross lines of the pads
        # nails
        d,a,w,xp,ln=s.nail(q,tips); base,sl,_=s.par; ff=np.maximum(f,0); R=np.array([.0088,.0066,.0070,.0066,.0055])[ff]*s.k; want=base[ff]+.00005+sl[ff]*.75*(q.x-xp-.0015)-R+np.sqrt(np.maximum(R*R-z*z,1e-9)); inn=st(.00015,-.00015,d)*(on>0)*st(.0013,.0007,np.abs(y-want)); h=h*(1-inn); cre=cre*(1-inn); e=st(1.02,.86,a); h-=on*.00042*g(d+.00005,.00034)*e*st(-.001,.0012,y); h-=on*st(.55,.7,a)*st(-.0012,.001,y)*.0004*g(d-.0002,.0003)*st(.8,.95,a); h+=inn*(.00001*np.sin(z*9000+3*noise3(P,.004,9))*(.3+1.6*A)); s.d,s.a,s.inn=d,a,inn
        cut=on*g(d-.00055,.0005)*st(.1,-.12,a-.05)*st(-.001,.001,y); h+=.00012*cut
        # palm lines
        for i,(Ln,w_,k) in enumerate(PALM): dd,al=q.way(Ln); c=V_*q.hand**.5*g(dd,w_*(.7+.3*nz))*k*st(0,.08,al)*st(1,.9,al); cre+=c*.6; h-=.00033*c
        for c,k in((.0012,1.),(.0085,.8),(.0150,.25)): x=V_*g(q.fx-c+.0007*noise3(P,.012,23)-.0012*np.cos(q.v*3.1),.00075)*k*(.6+.4*nz); cre+=x*.6; h-=.00026*x
        # the net of small lines of the skin: long cells across the hand, larger with the years
        if cells is not None:
            net,big=cells; fine=B_*(1-inn); h-=fine*.000050*(1+.8*A)*net*(.6+.6*nz); h-=fine*.00010*A*big; cre+=fine*(.10*net+.35*A*big)
            h-=V_*(1-inn)*.000042*net
        lw=B_*q.hand*(1-on)*A; e=np.abs(noise3(np.stack([q.X,q.Z*3.2,0*q.X],1),.011,77)); h-=lw*.00022*g(e,.16); cre+=lw*.4*g(e,.16)
        h+=.00002*noise3(P,.0011,5)*(1-inn); s.cre=cre; return h

def blur(F,N,n=9):
    """The way a surface faces, without what is smaller than some 3 mm: what the light mesh can carry between its points."""
    from scipy.sparse import coo_matrix
    a=np.r_[F[:,0],F[:,1],F[:,2],F[:,1],F[:,2],F[:,0]]; b=np.r_[F[:,1],F[:,2],F[:,0],F[:,0],F[:,1],F[:,2]]; M=coo_matrix((np.ones(len(a)),(a,b)),(len(N),)*2).tocsr(); M.data[:]=1; d=np.asarray(M.sum(1)).ravel()[:,None]
    for _ in range(n): N=u_(.35*N+.65*(M@N)/d)
    return N
