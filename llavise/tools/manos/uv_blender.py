import bpy,sys,os,numpy as np,math
a=sys.argv[sys.argv.index('--')+1:]; d=np.load(a[0]); V,F,back=d['V'],d['F'],d['lab']
bpy.ops.wm.read_factory_settings(use_empty=True); me=bpy.data.meshes.new('m'); me.from_pydata(V.tolist(),[],F.tolist()); me.update(); ob=bpy.data.objects.new('m',me); bpy.context.scene.collection.objects.link(ob); bpy.context.view_layer.objects.active=ob; ob.select_set(True)
fe={}
for i,p in enumerate(me.polygons):
    for k in p.edge_keys: fe.setdefault(k,[]).append(i)
for e in me.edges:
    f=fe[e.key]; e.use_seam=bool(len(f)==2 and back[f[0]]!=back[f[1]])
me.uv_layers.new(name='uv'); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.uv.unwrap(method='ANGLE_BASED',margin=.0)
try: bpy.ops.uv.minimize_stretch(iterations=60)
except Exception as e: print('stretch',e)
bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.average_islands_scale(); bpy.ops.uv.pack_islands(rotate=True,rotate_method='ANY',shape_method='CONCAVE',margin_method='FRACTION',margin=.012)
bpy.ops.object.mode_set(mode='OBJECT'); u=np.zeros(len(me.loops)*2); me.uv_layers[0].data.foreach_get('uv',u); np.save(a[1],u.reshape(-1,3,2)); print('uv',u.min(),u.max())
