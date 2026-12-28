"""FBX captures on the Bip01 skeleton (Microsoft Rocketbox) read through Blender: where every bone is, frame by frame, as the file has it.
    blender -b --factory-startup -P run.py -- volcado.py <folder with .fbx> <out folder> [part of a name] [part k of n, e.g. 0/3]
Writes <name>.npz: names, parent, fps, W (frames, bones, 4, 4: metres, +Z up, as Blender sees it). capturas.py takes it from there."""
import bpy, sys, os, glob, numpy as np
src, out, *rest = sys.argv[1:]; part = rest[0] if rest else ''; k, n = map(int, (rest[1] if len(rest) > 1 else '0/1').split('/')); os.makedirs(out, exist_ok=True)
for f in sorted(x for x in glob.glob(os.path.join(src, '*.fbx')) if part in os.path.basename(x))[k::n]:
    name = os.path.basename(f).split('.')[0]; dst = os.path.join(out, name + '.npz')
    if os.path.exists(dst): continue
    bpy.ops.wm.read_factory_settings(use_empty=True)
    try: bpy.ops.import_scene.fbx(filepath=f, automatic_bone_orientation=False, use_anim=True, ignore_leaf_bones=False)
    except Exception as e: print('FAIL', name, e); continue
    A = [o for o in bpy.data.objects if o.type == 'ARMATURE']; sc = bpy.context.scene
    if not A: print('NO ARMATURE', name, [(o.name, o.type) for o in bpy.data.objects][:12]); continue
    a = A[0]; act = a.animation_data.action if a.animation_data else None; r = act.frame_range if act else (1, 1); f0, f1 = int(round(r[0])), int(round(r[1])); B = list(a.pose.bones); names = [b.name for b in B]; W = np.zeros((f1 - f0 + 1, len(B), 4, 4), np.float32); R = np.array([(a.matrix_world @ b.bone.matrix_local) for b in B], np.float32)
    for i in range(f0, f1 + 1):
        sc.frame_set(i); M = a.matrix_world
        for j, b in enumerate(B): W[i - f0, j] = np.array(M @ b.matrix)
    np.savez_compressed(dst, names=np.array(names), parent=np.array([names.index(b.parent.name) if b.parent else -1 for b in B]), fps=sc.render.fps / sc.render.fps_base, W=W, R=R, obj=np.array(a.matrix_world)); print('OK', name, W.shape, sc.render.fps, 'arm', a.name, [round(float(x), 3) for x in a.scale])
