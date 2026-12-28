"""Step 2: build every clip in Blender, check it, write it out.
  (gm.py first, for the walks from Gait Motion)
  python build.py <dataDir> <outDir> [--sheet]     (dataDir from prep.mjs; needs the `bpy` module)
Leaves moves_<f|m>.json (tracks for pack.mjs), report.json (numbers), cast_<f|m>.blend (every action, to open and edit) and contact sheets."""
import sys, json, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from stage import *; import gait, acts, measure, bvh
data, out = sys.argv[1], sys.argv[2]; sheet = '--sheet' in sys.argv; only = next((a[7:].split(',') for a in sys.argv if a.startswith('--only=')), None); os.makedirs(out, exist_ok=True); REPORT = {}
def controls(name):
    """The take's controls as animated properties of an empty: move a key there and build again."""
    e = bpy.data.objects.new('ctl_' + name, None); bpy.context.scene.collection.objects.link(e); T = acts.tracks(name); e.animation_data_create(); a = bpy.data.actions.new('ctl_' + name); a.use_fake_user = True; e.animation_data.action = a; C = {}
    for k, ks in T.items():
        n = len(ks[0][1]); e[k] = [0.0] * n if n > 1 else 0.0
        for i in range(n):
            f = a.fcurve_ensure_for_datablock(e, f'["{k}"]', index=i if n > 1 else 0); f.keyframe_points.add(len(ks)); f.keyframe_points.foreach_set('co', np.array([(t * FPS, v[i]) for t, v in ks], np.float32).ravel())
            for p in f.keyframe_points: p.interpolation = 'BEZIER'; p.handle_left_type = p.handle_right_type = 'AUTO_CLAMPED'
            f.update(); C[k, i] = f
    return lambda c, i, t: C[c, i].evaluate(max(0, t) * FPS)
for sex in 'fm':
    clear(); r = Rig(sex); C = Clips(r, data); o = armature(r); base = gait.trunk(r, C); M = {}; A_ = {}
    ext = os.path.join(data, f'external_{sex}.json')
    if os.path.exists(ext): own = bvh.base(json.load(open(ext))); bases = {n: gait.blend(r, base, own, 1) for n in gait.GAITS}; info = {}; print(sex, 'trunk from', ext)
    else: info = json.load(open(f'{data}/gm/info.json')); bases = {n: gait.blend(r, base, bvh.base(bvh.load(f"{data}/gm/{gait.GAITS[n]['gm']}.bvh", r, 0, info[gait.GAITS[n]['gm']]['frames'])), gait.GAITS[n]['mix']) for n in gait.GAITS}
    bpy.context.scene.render.fps = FPS; bpy.context.scene.render.fps_base = 1
    for n in (gait.MALE if sex == 'm' else gait.FEMALE):
        if only and n not in only: continue
        P, m = gait.make(r, C, n, bases[n]); A_[n] = (action(o, r, n, P, cyclic=True), len(P)); M[n] = dict(kind='gait', **m)
    idle = C.pose('idle_breathe', .4)
    for n in (acts.WOMEN if sex == 'f' else acts.TAKES):
        if only and n not in only: continue
        K = acts.TAKES[n]; get = controls(n); end = K['keys'][-1][0]; cnt = int(round(end * FPS)) + 1; P = [acts.pose(r, idle, n, get, i / FPS) for i in range(cnt)]
        if K['loop']: a, b = (int(round(x * FPS)) for x in K['loop']); P[b] = P[a].copy(); [P.__setitem__(b - k, P[b - k].lerp(P[a], smooth(0, 1, 1 - k / 5))) for k in range(1, 5)]
        A_[n] = (action(o, r, n, P), cnt); M[n] = dict(kind='act', mask=K['mask'], dur=(cnt - 1) / FPS, **({'loop': [round(x, 3) for x in K['loop']]} if K['loop'] else {}))
    # what Blender has is what is measured and exported
    J = {}
    for n, (a, cnt) in A_.items():
        o.animation_data.action = a; P = [read(o, r, i) for i in range(cnt)]; REPORT.setdefault(sex, {})[n] = measure.check(r, P, M[n], FPS); step = 1 if M[n]['kind'] == 'gait' else 2; idx = list(range(0, cnt, step)) + ([cnt - 1] if (cnt - 1) % step else [])
        use = r.body if M[n]['mask' if 'mask' in M[n] else 'kind'] in ('gait', 'full') else [i for i in r.body if r.joints[i] in ('Bip01 Neck', 'Bip01 Head')] if M[n]['mask'] == 'head' else [i for i in r.body if not any(x in r.joints[i] for x in ('Thigh', 'Calf', 'Foot', 'Toe'))]
        J[n] = dict(t=[i / (cnt - 1) if M[n]['kind'] == 'gait' else i / FPS for i in idx], q={r.joints[i]: [round(float(x), 6) for k in idx for x in P[k].q[i]] for i in use}, p=[round(float(x), 6) for k in idx for x in P[k].p] if len(use) > 2 else None)
    json.dump(dict(meta=M, clips=J), open(f'{out}/moves_{sex}.json', 'w')); bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(f'{out}/cast_{sex}.blend'), compress=True)
    if sheet:
        part = {'m': 'b_m3', 'f': 'b_f3'}[sex]; g = [n for n in A_ if M[n]['kind'] == 'gait']; t = [n for n in A_ if M[n]['kind'] == 'act']
        for tag, L, az in (('gait', g, 90), ('actsA', t[:len(t) // 2], 28), ('actsB', t[len(t) // 2:], 28)):
            if L: strips(o, r, data, {part: (.45, .38, .32) if sex == 'm' else (.35, .4, .5)}, [(A_[n][0], [part], range(0, 32, 4) if M[n]['kind'] == 'gait' else np.linspace(0, A_[n][1] - 1, 9).astype(int)) for n in L], f'{out}/sheet_{sex}_{tag}.png', az=az, tile=95); print('sheet', sex, tag, L)
            for x in list(bpy.data.objects):
                if x.type != 'ARMATURE': bpy.data.objects.remove(x)
json.dump(REPORT, open(f'{out}/report.json', 'w'), indent=1); measure.show(REPORT)
