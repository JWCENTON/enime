import bpy as b, math
from mathutils import Vector
from pathlib import Path
root=Path(__file__).resolve().parent
b.ops.wm.read_factory_settings(use_empty=True)
sc=b.context.scene
objects={}
for path in sorted((root/'models').glob('*.glb')):
    b.ops.import_scene.gltf(filepath=str(path))
    o=b.context.selected_objects[0];o.hide_render=True;objects[path.stem]=o
def put(name,x,y,z=0):
    o=objects[name].copy();sc.collection.objects.link(o);o.hide_render=False;o.location=(x,y,z)
def floor(y,z,d,col):
    b.ops.mesh.primitive_cube_add(size=1,location=(0,y,z-.5))
    o=b.context.object;o.scale=(150,d,1)
    mat=b.data.materials.new('floor');mat.diffuse_color=col+(1,);o.data.materials.append(mat)
floor(-30,-.44,60,(.034,.177,.29))
floor(38,-.085,76,(.164,.28,.085))
for i in range(-4,5):put("wisla-water-12m",i*12,0,-.413)
for i in range(-10,11):
    for y in [2,6]:put('promenade-4x4',i*4,y)
    put('wisla-balustrade-240',i*2.83,.24)
    put('wisla-post',i*2.83+1.415,.24)
for i in range(-7,8):put('wawel-wall-6m',i*6,15)
for i in range(-4,5):put('wawel-gallery-8m',i*8,19)
for x in [-12,9]:put('wawel-round-tower',x,14.4)
for x in [-6,-1]:put('wawel-spire',x,22)
for x in [-16,-8,2,6,14,20]:put('linden',x,10)
sc.world=b.data.worlds.new('Sky');sc.world.color=(.52,.68,.94)
b.ops.object.light_add(type='SUN',location=(10,-20,25))
o=b.context.object;o.data.energy=3.5;o.data.angle=.11;o.data.color=(1,.82,.59);o.rotation_euler=Vector((-1,1,-1.4)).to_track_quat('-Z','Y').to_euler()
b.ops.object.camera_add(location=(22,-36,20))
sc.camera=b.context.object;sc.camera.rotation_euler=(Vector((0,11,7.9))-sc.camera.location).to_track_quat('-Z','Y').to_euler()
sc.camera.data.type='ORTHO';sc.camera.data.ortho_scale=49
sc.render.engine='CYCLES';sc.cycles.samples=24;sc.cycles.use_denoising=False
sc.render.resolution_x=1130;sc.render.resolution_y=680;sc.render.resolution_percentage=100
sc.render.filepath=str(root/'preview.png');b.ops.render.render(write_still=True)
