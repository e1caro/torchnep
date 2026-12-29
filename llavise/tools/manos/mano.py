# The hand of MHR on the joints of the game: hand(sex, k) gives points of the dense mesh at rest. Metres, left hand.
import sys, numpy as np; sys.path.insert(0,'C:/Users/javic/github/torchnep-llv-manos/llavise/tools/cuerpos'); from malla import *
B='C:/Users/javic/Apps/llavise-taller/manos/'
u_=lambda v: v/(np.linalg.norm(v,axis=-1,keepdims=True)+1e-12)
def st(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
NAMES=['thumb','index','middle','ring','pinky']; RING=.040
def rotq(q):
    x,y,z,w=q/np.linalg.norm(q); return np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])
class MHR:
    def __init__(s,lod=0):
        d=np.load(B+f'mano{lod}.npz'); s.V=d['V']/100.; s.S=d['S']/100.; s.F=d['F'].astype(np.int64); n=[str(x) for x in d['names']]; r=np.load(B+'common/rig.npz'); ib=r['inverse_bind_pose']; s.P={};s.R={}
        for i,k in enumerate(n):
            if k.startswith('l_'): R=rotq(ib[i,3:7]).T; s.P[k[2:]]=-R@ib[i,:3]/ib[i,7]/100; s.R[k[2:]]=R
        # shares of 17 groups: 0 forearm, 1 palm, 2..16 finger joints; 'c' the root of the thumb goes with the palm but moves with the ball of the thumb
        G=np.zeros((len(s.V),18))
        for i,k in enumerate(n):
            if not k.startswith('l_'): continue
            k=k[2:]; m=((d['J']==i)*d['W']).sum(1)
            if m.max()<=0: continue
            if 'lowarm' in k or k=='uparm' or 'uparm' in k: g=0
            elif k in('wrist','wrist_twist','pinky0'): g=1
            elif k=='thumb0': g=17
            else:
                f=[q for q,x in enumerate(NAMES) if k.startswith(x)]
                if not f: continue
                g=2+f[0]*3+(2 if 'null' in k else int(k[-1])-1)
            G[:,g]+=m
        s.G=G/G.sum(1,keepdims=True)
def frame(x,z):
    x=u_(x); z=u_(z-x*(z@x)); return np.stack([x,np.cross(z,x),z],1)
def joints_src(m):
    return {f:[m.P[f'{n}{j}'] for j in(1,2,3)] for f,n in enumerate(NAMES)}
def segs(wr,el,J,Rz,tip):
    """Frames, starts and lengths of the bones of a hand: 0 forearm, 1..4 metacarpals of the four fingers, 5 of the thumb root, then the three of each finger."""
    lat=u_(J[4][0]-J[1][0]); O=[]; d=wr-el; O.append((wr-u_(d)*.05,frame(d,lat),.05))
    for f in(1,2,3,4): a=J[f][0]-wr; O.append((wr,frame(a,lat),np.linalg.norm(a)))
    a=J[0][0]-wr; O.append((wr,frame(a,lat),np.linalg.norm(a)))
    for f in range(5):
        for j in range(3):
            A=J[f][j]; Bp=J[f][j+1] if j<2 else A+Rz[f][j][:,0]*tip[f]; O.append((A,frame(Bp-A,Rz[f][j][:,2]),np.linalg.norm(Bp-A)))
    return O
def hand(m,rig,coef={},thick=1.,wide=1.,tips=None,fing=None):
    V=m.V+sum(m.S[k]*a for k,a in coef.items()) if coef else m.V.copy()
    Js=joints_src(m); Rs={f:[m.R[f'{n}{j}'] for j in(1,2,3)] for f,n in enumerate(NAMES)}; ts=[]
    for f in range(5): q=V[m.G[:,2+f*3+2]>.5]; ts.append(((q-Js[f][2])@Rs[f][2][:,0]).max())
    S=segs(m.P['wrist'],m.P['lowarm'],Js,Rs,ts)
    i=lambda n: rig.id['L '+n]; Jt={f:[rig.P[i(f'Finger{f}{j}')] for j in('','1','2')] for f in range(5)}; Rt={f:[rig.R[i(f'Finger{f}{j}')] for j in('','1','2')] for f in range(5)}
    tt=tips or [.0265,.0232,.0240,.0225,.0190]; T=segs(rig.P[i('Hand')],rig.P[i('Forearm')],Jt,Rt,tt)
    # each point of the palm belongs to the nearest metacarpals
    wr=m.P['wrist']; D=[]
    for f in(1,2,3,4): a=Js[f][0]-wr; L=a@a; t=np.clip(((V-wr)@a)/L,.35,1); D.append(np.linalg.norm(V-wr-t[:,None]*a,axis=1))
    D=np.array(D).T; w=1/(D**2+.007**2)**2; w/=w.sum(1,keepdims=True)
    W=np.zeros((len(V),21)); W[:,0]=m.G[:,0]; W[:,1:5]=m.G[:,1:2]*w; W[:,5]=m.G[:,17]; W[:,6:]=m.G[:,2:17]
    fg=fing or [1]*5; O=np.zeros_like(V)
    for k in range(21):
        (a,A,la),(b,Bm,lb)=S[k],T[k]; sx=lb/la; y=thick; z=wide
        if k>5: y=z=fg[(k-6)//3]*thick
        q=(V-a)@A; q=q*np.array([sx,y,z]); O+=W[:,k:k+1]*(q@Bm.T+b)
    return O,W,T
def clip(F,A,s,at):
    """Cuts the triangles F at the level s == at and keeps what is below. A: values of each point (n x k), carried along."""
    A=list(A); s=list(s); O=[]; made={}
    def mid(a,b):
        k=(min(a,b),max(a,b))
        if k not in made: t=(at-s[k[0]])/(s[k[1]]-s[k[0]]); made[k]=len(A); A.append(A[k[0]]*(1-t)+A[k[1]]*t); s.append(at)
        return made[k]
    for f in F:
        inn=[s[i]<=at for i in f]; c=sum(inn)
        if c==3: O.append(f)
        elif c==0: continue
        else:
            i=[q for q in range(3) if inn[q]==(c==1)][0]; a,b,d=f[i],f[(i+1)%3],f[(i+2)%3]
            if c==1: O.append([a,mid(a,b),mid(a,d)])
            else: p,q=mid(a,b),mid(a,d); O+= [[p,b,d],[p,d,q]]
    O=np.array(O); u,inv=np.unique(O,return_inverse=True); return inv.reshape(-1,3),np.array(A)[u]
def local(V,W,T):
    """Height over the bones towards the back of the hand, and sideways."""
    y=np.zeros(len(V)); z=np.zeros(len(V)); x=np.zeros((len(V),21))
    for k,(b,Bm,l) in enumerate(T): q=(V-b)@Bm; y-=W[:,k]*q[:,1]; z+=W[:,k]*q[:,2]; x[:,k]=q[:,0]/l
    return x,y,z
def split(F,A,s,at,snap=.12):
    """Cuts the triangles F along the level s == at and keeps both sides: 1 above, 0 below. Points close to the level are taken to it, so that no slivers are made."""
    A=A.copy(); s=s.astype(float)-at; E=np.vstack([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]); a,b=E.T; cr=(s[a]*s[b]<0); a,b=a[cr],b[cr]; t=s[a]/(s[a]-s[b]); D=A[b]-A[a]; mv={}
    for i,j,q in zip(a,b,t):
        if q<snap and (i not in mv or q<mv[i][1]): mv[i]=(j,q)
    B0=A.copy()
    for i,(j,q) in mv.items(): A[i]=B0[i]*(1-q)+B0[j]*q; s[i]=0
    A=list(A); s=list(s); O=[]; L=[]; made={}
    def mid(i,j):
        k=(min(i,j),max(i,j))
        if k not in made: q=s[k[0]]/(s[k[0]]-s[k[1]]); made[k]=len(A); A.append(A[k[0]]*(1-q)+A[k[1]]*q); s.append(0.)
        return made[k]
    for f in F:
        g=[np.sign(s[i]) for i in f]; p=[q for q in range(3) if g[q]>0]; n=[q for q in range(3) if g[q]<0]
        if not p or not n: O.append(list(f)); L.append(1 if p else 0 if n else 1); continue
        if len(p)==1 and len(n)==1:
            z=3-p[0]-n[0]; i=p[0]; f2=[f[(i+q)%3] for q in range(3)]; m=mid(f[p[0]],f[n[0]])
            if (i+1)%3==n[0]: O+=[[f2[0],m,f2[2]],[m,f2[1],f2[2]]]; L+=[1,0]
            else: O+=[[f2[0],f2[1],m],[m,f2[1],f2[2]]]; L+=[1,0]
            continue
        one=p if len(p)==1 else n; i=one[0]; a,b,d=f[i],f[(i+1)%3],f[(i+2)%3]; x,y=mid(a,b),mid(a,d); w=1 if one is p else 0; O+=[[a,x,y],[x,b,d],[x,d,y]]; L+=[w,1-w,1-w]
    return np.array(O),np.array(A),np.array(L)
def loop(F,n):
    """One step of Loop's subdivision: the matrix that makes the new points from the old, the new triangles, and the plain matrix for values."""
    from scipy.sparse import coo_matrix
    E=np.vstack([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]); op=np.r_[F[:,2],F[:,0],F[:,1]]; S=np.sort(E,1); u,inv,ct=np.unique(S,axis=0,return_inverse=True,return_counts=True); inv=inv.ravel(); m=len(u); bd=ct==1
    r=[n+np.arange(m)]*2; c=[u[:,0],u[:,1]]; w=[np.where(bd,.5,.375)]*2; q=~bd[inv]; r.append(n+inv[q]); c.append(op[q]); w.append(np.full(q.sum(),.125))
    ed=np.vstack([u,u[:,::-1]]); val=np.bincount(ed[:,0],minlength=n); isb=np.zeros(n,bool); isb[u[bd].ravel()]=True; be=(5/8-(3/8+np.cos(2*np.pi/np.maximum(val,3))/4)**2)/np.maximum(val,3)
    k=~isb[ed[:,0]]; r.append(ed[k,0]); c.append(ed[k,1]); w.append(be[ed[k,0]]); b2=np.vstack([u[bd],u[bd][:,::-1]]); r.append(b2[:,0]); c.append(b2[:,1]); w.append(np.full(len(b2),.125)); r.append(np.arange(n)); c.append(np.arange(n)); w.append(np.where(isb,.75,1-val*be))
    M=coo_matrix((np.concatenate(w),(np.concatenate(r),np.concatenate(c))),(n+m,n)).tocsr(); e=n+inv.reshape(3,-1).T; G=np.vstack([np.column_stack([F[:,0],e[:,0],e[:,2]]),np.column_stack([F[:,1],e[:,1],e[:,0]]),np.column_stack([F[:,2],e[:,2],e[:,1]]),e])
    r=np.r_[np.arange(n),n+np.arange(m),n+np.arange(m)]; c=np.r_[np.arange(n),u[:,0],u[:,1]]; L=coo_matrix((np.r_[np.ones(n),np.full(2*m,.5)],(r,c)),(n+m,n)).tocsr(); return M,G,L
def cells(P,N,back,big=.0042,small=.00115,seed=1):
    """The net of lines of the skin: 1 on the lines between the cells."""
    from scipy.spatial import cKDTree
    r=np.random.default_rng(seed); o=[]
    for c in(small,big):
        k=r.permutation(len(P))[:min(len(P),400000)]; Q=P[k]; key=np.floor(Q/(c*.92)).astype(np.int64); _,i=np.unique(key,axis=0,return_index=True); S=Q[i]; d,_=cKDTree(S).query(P,k=2); o.append(np.exp(-((d[:,1]-d[:,0])/(c*.17))**2))
    return o
