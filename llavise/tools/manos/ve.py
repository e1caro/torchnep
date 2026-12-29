# blender -b --factory-startup -P ve.py -- in.npz out.png "az,el,dist,cx,cy,cz" ... ; in: V (m), F, [N] ; one picture per view, in a row
import bpy, sys, numpy as np, math, mathutils
a=sys.argv[sys.argv.index('--')+1:]; import os; src,out,views=a[0],os.path.abspath(a[1]),a[2:]
d=np.load(src); V=d['V'].astype(float); F=d['F'].astype(int)
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene
me=bpy.data.meshes.new('m'); me.from_pydata(V.tolist(),[],F.tolist()); me.update(); me.polygons.foreach_set('use_smooth',np.ones(len(F),bool)); ob=bpy.data.objects.new('m',me); sc.collection.objects.link(ob)
mt=bpy.data.materials.new('s'); mt.use_nodes=True; b=mt.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=(.55,.33,.24,1); b.inputs['Roughness'].default_value=.45
if 'C' in d: 
    ca=me.color_attributes.new('C','FLOAT_COLOR','POINT'); C=np.ones((len(V),4)); C[:,:3]=d['C']; ca.data.foreach_set('color',C.ravel()); n=mt.node_tree.nodes.new('ShaderNodeVertexColor'); n.layer_name='C'; mt.node_tree.links.new(n.outputs[0],b.inputs['Base Color'])
me.materials.append(mt)
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.35,.4,.5,1); w.node_tree.nodes['Background'].inputs[1].default_value=.7
c=V.mean(0)
def sun(rot,e,ang=.15):
    l=bpy.data.lights.new('l','SUN'); l.energy=e; l.angle=ang; o=bpy.data.objects.new('l',l); o.rotation_euler=rot; sc.collection.objects.link(o)
cam=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',cam); sc.collection.objects.link(co); sc.camera=co; cam.lens=85
sc.render.engine='CYCLES'; p=bpy.context.preferences.addons['cycles'].preferences; p.compute_device_type='OPTIX'; p.get_devices(); [setattr(x,'use',x.type=='OPTIX') for x in p.devices]; sc.cycles.device='GPU'; sc.cycles.samples=24; sc.cycles.use_denoising=True; sc.render.resolution_x=sc.render.resolution_y=640; sc.render.film_transparent=False; sc.view_settings.view_transform='Standard'
import os
for i,v in enumerate(views):
    q=[float(x) for x in v.split(',')]; az,el,di=q[0],q[1],q[2]; t=mathutils.Vector(q[3:6]) if len(q)>3 else mathutils.Vector(c)
    # game axes: y up, z forward
    A,E=math.radians(az),math.radians(el); dirv=mathutils.Vector((math.sin(A)*math.cos(E),math.sin(E),math.cos(A)*math.cos(E))); pos=t+dirv*di; f=-dirv; up=mathutils.Vector((0,1,0)) if abs(el)<80 else mathutils.Vector((1,0,0)); r=f.cross(up).normalized(); u=r.cross(f); M=mathutils.Matrix((r,u,-f)).transposed().to_4x4(); M.translation=pos; co.matrix_world=M
    for l in [o for o in sc.objects if o.type=='LIGHT']: bpy.data.objects.remove(l)
    for (x,y,z),e in (((-.7,.7,.5),3.),((.9,.2,-.1),1.2)):
        l=bpy.data.lights.new('l','SUN'); l.energy=e; l.angle=.2; o=bpy.data.objects.new('l',l); dv=(r*x+u*y-f*z).normalized(); o.rotation_mode='QUATERNION'; o.rotation_quaternion=dv.to_track_quat('Z','Y'); sc.collection.objects.link(o)
    sc.render.filepath=f'{out}_{i}.png'; bpy.ops.render.render(write_still=True)
