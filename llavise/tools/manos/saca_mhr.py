# takes one arm end out of the MHR files: base, 45 shapes, weights, uv. python -I saca_mhr.py
import numpy as np, zipfile, sys
B='C:/Users/javic/Apps/llavise-taller/manos/'
rig=np.load(B+'common/rig.npz'); names=[str(x) for x in rig['joint_names']]; print([ (i,n) for i,n in enumerate(names) if n.startswith('l_')])
def arr(path,name,rows=None,cols=None):
    z=zipfile.ZipFile(path)
    with z.open(name+'.npy') as f:
        v=np.lib.format.read_magic(f); sh,fo,dt=(np.lib.format.read_array_header_1_0 if v==(1,0) else np.lib.format.read_array_header_2_0)(f)
        if rows is None: return np.frombuffer(f.read(),dt).reshape(sh)
        n=int(np.prod(sh[1:]))*dt.itemsize; o=[]
        for i in range(rows): o.append(np.frombuffer(f.read(n),dt).reshape(sh[1:])[cols])
        return np.array(o)
for lod in range(7):
    if lod>1:
        import io,os
        if not os.path.exists(B+f'lod{lod}/lod{lod}.npz'): os.makedirs(B+f'lod{lod}',exist_ok=True); open(B+f'lod{lod}/lod{lod}.npz','wb').write(zipfile.ZipFile(B+f'mhr_dl/mhr-assets-v1-lod{lod}.zip').read(f'lod{lod}.npz'))
    p=B+f'lod{lod}/lod{lod}.npz'; V=arr(p,'base_shape'); J=arr(p,'skin_indices'); W=arr(p,'skin_weights'); F=arr(p,'faces'); T=arr(p,'texcoords'); TF=arr(p,'texcoord_faces')
    arm=[i for i,n in enumerate(names) if n.startswith('l_') and any(k in n for k in ('wrist','thumb','index','middle','ring','pinky','lowarm'))]
    w=np.isin(J,arm)*W; keep=np.nonzero(w.sum(1)>.5)[0]; m=-np.ones(len(V),int); m[keep]=np.arange(len(keep)); fk=(m[F]>=0).all(1); f=m[F[fk]]; tf=TF[fk]; ut,inv=np.unique(tf,return_inverse=True)
    S=arr(p,'shape_vectors',45,keep); print(lod,len(V),len(keep),len(f),V[keep].min(0),V[keep].max(0))
    np.savez(B+f'mano{lod}.npz',V=V[keep],S=S,J=J[keep],W=W[keep],F=f,T=T[ut],TF=inv.reshape(-1,3),names=names)
