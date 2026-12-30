import bpy as b, math
from mathutils import Vector
from pathlib import Path
root=Path(__file__).resolve().parent
b.ops.wm.read_factory_settings(use_empty=True)
sc=b.context.scene
for name,x,y,z,yaw,size in [('iskra-armored',.61,.14,.67,-.17,.77),('iskra',-1.30,-.42,.51,.31,.64),('iskra',-1.37,.96,1.05,.17,.48)]:
    b.ops.import_scene.gltf(filepath=str(root/'models'/(name+'.glb')))
    items=list(b.context.selected_objects)
    parent=b.data.objects.new('anchor',None);sc.collection.objects.link(parent)
    for obj in items:obj.parent=parent
    parent.location=(x,y,z);parent.rotation_euler.z=yaw;parent.scale=(size,)*3
sc.world=b.data.worlds.new('Studio');sc.world.color=(.09,.135,.21)
b.ops.mesh.primitive_plane_add(size=200)
ground=b.data.materials.new('floor');ground.diffuse_color=(.026,.041,.067,1)
b.context.object.data.materials.append(ground)
def aim(o,p):
    o.rotation_euler=(Vector(p)-o.location).to_track_quat('-Z','Y').to_euler()
for pos,color,w,size in [((-3,-3,6),(1,.8,.67),630,3),((2,4,4),(.38,.68,1),1450,3),((4,-4,4),(.8,.87,1),550,2),((-4,2,2),(1,.36,.15),330,2)]:
    b.ops.object.light_add(type='AREA',location=pos)
    o=b.context.object;o.data.energy=w;o.data.color=color;o.data.shape='DISK';o.data.size=size
    aim(o,(0,0,.7))
b.ops.object.camera_add(location=(0,-8,4.35))
sc.camera=b.context.object;aim(sc.camera,(0,0,.77))
sc.camera.data.type='ORTHO';sc.camera.data.ortho_scale=4.22
sc.render.engine='CYCLES';sc.cycles.samples=48;sc.cycles.use_denoising=False
sc.render.resolution_x=1260;sc.render.resolution_y=696;sc.render.resolution_percentage=100
sc.render.filepath=str(root/'preview.png');b.ops.render.render(write_still=True)
