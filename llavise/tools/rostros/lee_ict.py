"""Step 0: ICT-FaceKit (MIT) from its OBJ files to one array file.
    python -I lee_ict.py <FaceXModel folder> <out.npz>
mean (V,3) cm, ident (100,V,3), expr (53,V,3) as differences, quads (F,4; triangles repeat the last), uv faces and uvs, groups."""
import sys, os, json, numpy as np
from concurrent.futures import ProcessPoolExecutor

def verts(f):
    return np.array([l.split()[1:4] for l in open(f) if l.startswith('v ')], np.float32)

def main(src, out):
    n = 'generic_neutral_mesh.obj'; V, T, F, FT, M, mat, mats = [], [], [], [], [], -1, []
    for l in open(f'{src}/{n}'):
        p = l.split()
        if not p: continue
        if p[0] == 'v': V.append(p[1:4])
        elif p[0] == 'vt': T.append(p[1:3])
        elif p[0] == 'usemtl':
            if p[1] not in mats: mats.append(p[1])
            mat = mats.index(p[1])
        elif p[0] == 'f':
            q = [x.split('/') for x in p[1:]]; assert len(q) in (3, 4), len(q)
            a = [int(x[0]) - 1 for x in q]; b = [int(x[1]) - 1 for x in q]
            F.append(a + a[-1:] * (4 - len(a))); FT.append(b + b[-1:] * (4 - len(b))); M.append(mat)
    V = np.array(V, np.float32); idx = json.load(open(f'{src}/vertex_indices.json'))
    files = sorted(os.listdir(src)); ids = [f for f in files if f.startswith('identity')]; ex = [f for f in files if f.endswith('.obj') and f not in ids and f != n]
    with ProcessPoolExecutor(8) as P: A = list(P.map(verts, [f'{src}/{f}' for f in ids + ex]))
    I = np.stack(A[:len(ids)]) - V; E = np.stack(A[len(ids):]) - V
    np.savez(out, mean=V, ident=I, expr=E, names=[f[:-4] for f in ex], quads=np.array(F, np.int32), tquads=np.array(FT, np.int32), uv=np.array(T, np.float32), mat=np.array(M, np.int8), mats=mats)
    print('verts', V.shape, 'uv', len(T), 'faces', len(F), 'box', V.min(0), V.max(0)); print('mats', mats, np.bincount(M)); print({k: (len(v) if hasattr(v, '__len__') else v) for k, v in idx.items()})
    print('ident rms (cm)', np.sqrt((I[:, :9409] ** 2).sum(2).mean(1))[:12].round(3), '...', np.sqrt((I[-1, :9409] ** 2).sum(1).mean()).round(4)); print([f[:-4] for f in ex])

if __name__ == '__main__': main(*sys.argv[1:3])
