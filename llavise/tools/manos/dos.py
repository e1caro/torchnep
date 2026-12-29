# step 2: the carved base, its light mesh in three levels, and what each point weighs. python dos.py
from talla import *
import subprocess,json,os
TIPS=[.0265,.0232,.0240,.0225,.0190]; BONES=['Forearm','Hand']+[f'Finger{f}{j}' for f in range(5) for j in('','1','2')]
def game_weights(W,n=4):
    G=np.zeros((len(W),17)); G[:,0]=W[:,0]; G[:,1]=W[:,1:6].sum(1); G[:,2:]=W[:,6:]; o=np.argsort(-G,1)[:,:n]; w=np.take_along_axis(G,o,1); w[w<.012]=0; w/=w.sum(1,keepdims=True); return o,w
def axis(z,a): c,s=np.cos(a),np.sin(a); return np.array([[c,-s,0],[s,c,0],[0,0,1.]])
def pose(rig,P,J,Wt,ang,N=None,hand=None):
    """The points with the fingers bent: ang[f] = (a, b, c) about each joint's z. Left hand."""
    X=[]; 
    for b in BONES:
        i=rig.id['L '+b]; X.append((rig.R[i],rig.P[i]))
    M=[None]*17; I=(np.eye(3),np.zeros(3)); M[0]=I; h=np.eye(3) if hand is None else hand; R,p=X[1]; Q=R@h@R.T; M[1]=(Q,p-Q@p)
    for f in range(5):
        par=M[1]
        for j in range(3):
            k=2+f*3+j; R,p=X[k]; a=ang[f][j]; L=axis(None,a) if np.isscalar(a) else a; Q=R@L@R.T; q=(par[0]@Q,par[0]@(p-Q@p)+par[1]); M[k]=q; par=q
    A=np.array([m[0] for m in M]); t=np.array([m[1] for m in M]); o=np.zeros_like(P)
    for d in range(J.shape[1]): o+=Wt[:,d:d+1]*(np.einsum('nij,nj->ni',A[J[:,d]],P)+t[J[:,d]])
    return o
FIST=[(0,.75,.75)]+[(1.05,1.35,1.35)]*4
def base():
    d=np.load(B+'base1.npz'); V,F,W=d['V'],d['F'],d['W']; uv=np.load(B+'base1_uv.npy'); rig=Rig('f'); _,_,T=hand(MHR(4),rig); return V,F,W,uv,d['src'],rig,T
def fine(V,F,W,uv,src,n=1):
    """Divided once, corners of the picture too."""
    U=uv.reshape(-1,2); FU=np.arange(len(U)).reshape(-1,3); _,i,inv=np.unique(np.round(U*1e6),axis=0,return_index=True,return_inverse=True); U=U[i]; FU=inv.ravel()[FU]
    for _ in range(n): M,F2,L=loop(F,len(V)); V=M@V; W=L@W; src=L@src; _,FU2,LU=loop(FU,len(U)); U=LU@U; F,FU=F2,FU2
    return V,F,W,U,FU,src
if __name__=='__main__':
    V,F,W,uv,src,rig,T=base(); V,F,W,U,FU,src=fine(V,F,W,uv,src); N=vnormals(V,F); q=Sitio(V,N,W,T,TIPS); t=Talla(veins=False); P=t.put(q,TIPS); N2=vnormals(P,F); J,Wt=game_weights(W); fist=pose(rig,P,J,Wt,FIST)
    key=np.stack([F.ravel(),FU.ravel()],1); u,inv=np.unique(key,axis=0,return_inverse=True); I=inv.ravel().reshape(-1,3); print('corners',len(u),len(I))
    out=C=B+'red'; os.makedirs(out,exist_ok=True); v=u[:,0]; att=np.hstack([N2[v]*.004,(fist-P)[v]*.7]); P[v].astype(F32).tofile(out+'/pos.bin'); att.astype(F32).tofile(out+'/att.bin'); I.astype(np.uint32).tofile(out+'/idx.bin')
    r=subprocess.run(['node','C:/Users/javic/Apps/llavise-tools/manos_reduce.mjs',out,str(att.shape[1]),'2600,700,150'],capture_output=True,text=True); print(r.stdout,r.stderr[:500]); info=json.loads(r.stdout)
    L=[np.fromfile(out+f'/lod{i}.bin',np.uint32).reshape(-1,3) for i in range(3)]; keep=np.unique(L[0]); mp=np.zeros(len(u),int); mp[keep]=np.arange(len(keep)); L=[mp[l] for l in L]; print('points',len(keep),[len(np.unique(l)) for l in L])
    np.savez(B+'base2.npz',at=v[keep],uv=U[u[keep,1]],l0=L[0],l1=L[1],l2=L[2],err=[i[1] for i in info]); np.savez(B+'fino.npz',V=V,F=F,W=W,U=U,FU=FU,src=src)
    k=v[keep]; X=P[k]; i=0; o=[]; 
    for ang in(None,[(0,.2,.25)]+[(.35,.5,.4)]*4,FIST):
        for l in L: o.append((X if ang is None else pose(rig,X,J[k],Wt[k],ang),l,np.array([(i%3)*.17,-(i//3)*.24,0]))); i+=1
    np.savez(B+'out/l.npz',V=np.vstack([a+c for a,_,c in o]),F=np.vstack([b+j*len(X) for j,(_,b,_) in enumerate(o)]))
