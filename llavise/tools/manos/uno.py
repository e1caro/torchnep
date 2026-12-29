# step 1: the base hand (a woman) on the skeleton, cut 4 cm above the wrist, with the pieces of the picture marked
from mano import *
from scipy.sparse import coo_matrix
m=MHR(0); r=Rig('f'); O,W,T=hand(m,r); H=r.P[r.id['L Hand']]; ax=u_(r.P[r.id['L Forearm']]-H); s=(O-H)@ax
own=np.isin(m.F,np.nonzero(s<.08)[0]).all(1); F,A=clip(m.F[own],np.hstack([O,W,m.V]),s,RING)
g=islands(len(A),F); keep=g==np.bincount(g).argmax(); mp=np.cumsum(keep)-1; F=mp[F[keep[F].all(1)]]; A=A[keep]
def smooth(F,x,n):
    a=np.r_[F[:,0],F[:,1],F[:,2],F[:,1],F[:,2],F[:,0]]; b=np.r_[F[:,1],F[:,2],F[:,0],F[:,0],F[:,1],F[:,2]]; M=coo_matrix((np.ones(len(a)),(a,b)),(len(x),)*2).tocsr(); M.data[:]=1; d=np.asarray(M.sum(1)).ravel()
    for _ in range(n): x=.4*x+.6*(M@x)/d
    return x
x,y,z=local(A[:,:3],A[:,3:24],T); F,A,back=split(F,A,smooth(F,y,60),.0004)
# where a finger leaves the hand: a third of the way along its first bone, less for the thumb
W=A[:,3:24]; x,y,z=local(A[:,:3],W,T); fw=np.stack([W[:,6+3*f:9+3*f].sum(1) for f in range(5)],1); best=fw.argmax(1); al=np.where(fw.max(1)>.02, x[np.arange(len(A)),6+3*best]-np.array([.62,.36,.36,.36,.36])[best],-1.)
al=np.where(fw.max(1)>.02,al,-1.); nb=len(back); A2=np.hstack([A,al[:,None]])
F2,A3,L=split(F,A2,smooth(F,al,12),0.); # sides of the first cut again, by the place of the middle
x,y,z=local(A3[:,:3],A3[:,3:24],T); s2=smooth(F2,y,0); 
from scipy.spatial import cKDTree
c0=A[F][:,:,:3].mean(1); c1=A3[F2][:,:,:3].mean(1); back2=back[cKDTree(c0).query(c1)[1]]
fin=np.where(L==1,1+fw.shape[1]*0+0,0); W=A3[:,3:24]; fw=np.stack([W[:,6+3*f:9+3*f].sum(1) for f in range(5)],1); lab=np.where(L==1,1+fw[F2].mean(1).argmax(1),0)*2+back2
from scipy.sparse.csgraph import connected_components
def adj(F):
    E=np.vstack([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]); E.sort(1); fi=np.tile(np.arange(len(F)),3); o=np.lexsort((E[:,1],E[:,0])); e=E[o]; q=(e[1:]==e[:-1]).all(1); return fi[o[:-1][q]],fi[o[1:][q]]
a,b=adj(F2)
for _ in range(6): # crumbs go to whoever they touch most
    q=lab[a]==lab[b]; c=connected_components(coo_matrix((np.ones(q.sum()),(a[q],b[q])),(len(F2),)*2),directed=False)[1]; n=np.bincount(c); k=0
    for i in np.nonzero(n<150)[0]:
        f=c==i; t=np.r_[lab[b[f[a]&~f[b]]],lab[a[f[b]&~f[a]]]]
        if len(t): lab[f]=np.bincount(t).argmax(); k+=1
    if not k: break
print(np.bincount(lab),len(n))
np.savez(B+'base1.npz',V=A3[:,:3],F=F2,W=W,src=A3[:,24:27],back=back2,lab=lab); print(len(A3),len(F2))
