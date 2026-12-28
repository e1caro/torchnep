"""A walk from somewhere else. Reads a BVH (Gait Motion writes one; so does almost everything), takes one cycle of its pelvis, trunk and arms and carries it to the cast's skeleton.
build.py calls it for every walk that gm.py wrote with Gait Motion. For a single file from elsewhere, which then serves for all the gaits:
  python bvh.py walk.bvh <dataDir> f|m [firstFrame lastFrame]
The legs are not taken: gait.py plants the feet itself, so a foreign walk cannot bring sliding with it. Frames default to the first full stride (left heel to left heel)."""
import sys, json, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from stage import *
NAMES = {'Pelvis': 'hips pelvis root', 'Spine': 'spine lowerback abdomen l3', 'Spine1': 'spine1 chest1 lowerchest', 'Spine2': 'spine2 upperchest chest2 chest', 'Neck': 'neck neck1', 'Head': 'head', 'Clavicle': 'shoulder clavicle collar', 'UpperArm': 'arm upperarm shldr', 'Forearm': 'forearm lowerarm', 'Hand': 'hand wrist', 'Foot': 'foot ankle'}
def key(n):
    n = n.lower().replace('mixamorig:', '').replace('bip01', '').strip(' _.'); s = ''
    for w, k in (('left', 'L'), ('right', 'R')):
        if w in n: s = k; n = n.replace(w, '')
        elif n[:2] in (k.lower() + ' ', k.lower() + '_', k.lower() + '.'): s = k; n = n[2:]
        elif n[-2:] in ('.' + k.lower(), '_' + k.lower()): s = k; n = n[:-2]
    return s, n.replace(' ', '').replace('_', '').replace('.', '')
def load(path, r, a=None, b=None):
    bpy.ops.import_anim.bvh(filepath=path, axis_forward='Y', axis_up='Z', update_scene_fps=True, update_scene_duration=True); o = bpy.context.object; s = bpy.context.scene; mp = {}
    for bn in o.pose.bones:
        sd, n = key(bn.name)
        for our, names in NAMES.items():
            if n in names.split(): mp.setdefault((sd + ' ' + our).strip(), bn.name); break
    al = {}   # the two skeletons rest differently (arms hanging here, spread there): turn ours onto theirs first
    for sd in 'LR':
        for x, y in (('UpperArm', 'Forearm'), ('Forearm', 'Hand')):
            a0, b0 = mp.get(f'{sd} {x}'), mp.get(f'{sd} {y}')
            if a0 and b0: u, v = unit(r.wp[r.id[f'{sd} {y}']] - r.wp[r.id[f'{sd} {x}']]), unit(np.array(o.data.bones[b0].head_local) - np.array(o.data.bones[a0].head_local)); c = np.cross(u, v); al[f'{sd} {x}'] = unit(np.append(c, 1 + np.dot(u, v)))
        if f'{sd} Forearm' in al: al[f'{sd} Hand'] = al[f'{sd} Forearm']
    q4 = lambda m: (lambda q: A(q.x, q.y, q.z, q.w))(m.to_quaternion()); need = [k for k in ('Pelvis', 'Spine', 'L UpperArm', 'R UpperArm', 'L Foot') if k not in mp]
    if need: raise SystemExit(f'no bone for {need}; it has {[x.name for x in o.pose.bones]}')
    F = range(s.frame_start, s.frame_end + 1); W = []; z = []
    for f in F: s.frame_set(f); W.append({k: qm(q4(o.pose.bones[n].matrix), qi(q4(o.data.bones[n].matrix_local))) for k, n in mp.items()}); z.append(o.pose.bones[mp['L Foot']].matrix.translation - o.pose.bones[mp['Pelvis']].matrix.translation)
    fw = np.array([v[:] for v in z]); fw = fw[:, 2] if np.ptp(fw[:, 2]) >= np.ptp(fw[:, 0]) else fw[:, 0]
    if a is None: pk = [i for i in range(1, len(fw) - 1) if fw[i] >= fw[i - 1] and fw[i] > fw[i + 1] and fw[i] > fw.mean()]; a, b = (pk[0], pk[1]) if len(pk) > 1 else (0, len(fw) - 1)
    M = 48; mean, wave = {}, {}; P = []
    for k in range(M):
        f = a + (b - a) * k / M; i0 = int(f); w0, w1 = W[i0 % len(W)], W[(i0 + 1) % len(W)]; p = Pose(r); w = {n: slerp(w0[n], w1[n], f - i0) for n in w0}
        for i in r.body:
            n = r.joints[i].replace('Bip01 ', '')
            if n in w and 'Foot' not in n: p.set(i, qm(qm(w[n], al.get(n, A(0, 0, 0, 1))), r.wq[i]))
        P.append(p)
    for i in r.body:
        n = r.joints[i]
        if any(x in n for x in ('Thigh', 'Calf', 'Foot', 'Toe')): continue
        m = P[0].q[i]
        for _ in range(3): m = qm(m, qexp(np.mean([qlog(qm(qi(m), p.q[i])) for p in P], 0)))
        X = np.fft.rfft(np.array([qlog(qm(qi(m), p.q[i])) for p in P]), axis=0) / M; mean[i] = m; wave[i] = X[1:5]
    for x in list(bpy.data.objects):
        if x == o: bpy.data.objects.remove(x)
    return dict(mean={str(i): m.tolist() for i, m in mean.items()}, wave={str(i): [[[c.real, c.imag] for c in h] for h in w] for i, w in wave.items()}, frames=[int(a), int(b)], fps=s.render.fps, bones=mp)
def base(d): w = {int(i): np.zeros((5, 3), complex) for i in d['wave']}; [w[int(i)].__setitem__(slice(1, 5), np.array([[complex(*c) for c in h] for h in v])) for i, v in d['wave'].items()]; return {int(i): np.array(m) for i, m in d['mean'].items()}, w, set(d['bones'])
if __name__ == '__main__':
    clear(); d = load(sys.argv[1], Rig(sys.argv[3]), *(int(x) for x in sys.argv[4:6])); json.dump(d, open(os.path.join(sys.argv[2], f'external_{sys.argv[3]}.json'), 'w')); print('one stride: frames', d['frames'], 'bones matched', len(d['bones']), d['bones'])
