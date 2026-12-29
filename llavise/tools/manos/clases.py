# all kinds in a row, to look at: python clases.py f|m [relief]
from cuatro import *
A=Todas(); s=sys.argv[1]; ks=[k for k in KINDS if KINDS[k]['sex']==s]; V=[];F=[];C=[]; n=0
for i,k in enumerate(ks):
    P,N,rig=A.kind(k); H=rig.P[rig.id['L Hand']]
    if len(sys.argv)>2: # with the fine relief
        F1=A.F; W=A.W; M,F2,L=loop(F1,len(P)); P=M@P; W=L@W; N=vnormals(P,F2); K=KINDS[k]; _,_,T=hand(A.m,rig,K.get('coef',{}),K['thick'],K['wide'],K['tips'],K['fing']); q=Sitio(P,N,W,T,K['tips']); t=Talla(k=np.mean(K['tips'])/np.mean(F_),**K['t']); t.geo(q,K['tips']); h=t.fino(q,K['tips'],cells(P,N,q.back)); P=P+N*h[:,None]; c=np.where(t.inn[:,None]>.5,[.62,.40,.32],np.ones((len(P),3))*[.56,.33,.23]*(1-.3*np.clip(t.cre,0,1)[:,None])); FF=F2
    else: FF=A.F; c=np.ones((len(P),3))*[.56,.33,.23]
    a=np.array([(i%3)*.0,-(i//3)*.24,-(i%3)*.17]); V.append(P-H+a); F.append(FF+n); C.append(c); n+=len(P)
print(ks); np.savez(B+f'out/k_{s}.npz',V=np.vstack(V),F=np.vstack(F),C=np.vstack(C))
