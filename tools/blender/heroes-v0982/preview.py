import bpy as b, math, os
from mathutils import Vector
from pathlib import Path
out=Path(__file__).parent
b.ops.wm.read_factory_settings(use_empty=True)
sc=b.context.scene;sc.render.fps=30
for i,hero in enumerate(['kai','nova']):
    b.ops.import_scene.gltf(filepath=str(out/(hero+'-walk.glb')))
    arm=next(o for o in b.context.selected_objects if o.type=='ARMATURE')
    print(arm.name,[a.name for a in b.data.actions])
    arm.animation_data.action=next(a for a in reversed(list(b.data.actions)) if a.name.startswith('WalkFire') and a.name not in ([] if i==0 else [prev]))
    prev=arm.animation_data.action.name
    arm.location.x=-.42+i*.84
    arm.rotation_mode='XYZ';arm.rotation_euler.z=math.radians(-18 if not i else 18)
    sc.frame_set(3)
    b.context.view_layer.update()
    w=arm.matrix_world@arm.pose.bones['Grip_R'].head
    print('grip',w)
    if os.getenv('PISTOL'):
        b.ops.import_scene.gltf(filepath=os.getenv('PISTOL'))
        for o in list(b.context.selected_objects):
            o.location=w+arm.rotation_euler.to_matrix()@(o.location+Vector((0,-.07,.084)))
            o.rotation_mode='XYZ';o.rotation_euler.z+=arm.rotation_euler.z
sc.world=b.data.worlds.new('Sky');sc.world.color=(.36,.41,.53)
b.ops.mesh.primitive_plane_add(size=200)
ground=b.data.materials.new('floor');ground.diffuse_color=(.21,.23,.26,1);b.context.object.data.materials.append(ground)
def aim(o,p):o.rotation_euler=(Vector(p)-o.location).to_track_quat('-Z','Y').to_euler()
for pos,color,w in [((-3,3,6),(1,.88,.72),600),((2,-4,4),(.53,.71,1),900),((3,4,3),(.8,.87,1),420)]:
    b.ops.object.light_add(type='AREA',location=pos)
    o=b.context.object;o.data.energy=w;o.data.color=color;o.data.shape='DISK';o.data.size=3
    aim(o,(0,0,.7))
b.ops.object.camera_add(location=(0,5,3.8))
sc.camera=b.context.object;aim(sc.camera,(0,0,.86))
sc.camera.data.type='ORTHO';sc.camera.data.ortho_scale=2.44
sc.render.engine='CYCLES';sc.cycles.samples=20;sc.cycles.use_denoising=False
sc.render.resolution_x=720;sc.render.resolution_y=630;sc.render.resolution_percentage=100
sc.render.filepath=str(out/'preview.png');b.ops.render.render(write_still=True)
