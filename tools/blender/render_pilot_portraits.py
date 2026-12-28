import bpy, math
from pathlib import Path
from mathutils import Vector
ROOT=Path(__file__).resolve().parents[2]
for name in ('kai','nova'):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(ROOT/'assets/models'/f'{name}.glb'))
    scene=bpy.context.scene
    scene.render.engine='CYCLES'
    scene.cycles.device='CPU'
    scene.cycles.samples=12
    scene.cycles.use_denoising=True
    scene.render.resolution_x=512
    scene.render.resolution_y=640
    scene.render.resolution_percentage=100
    scene.world=bpy.data.worlds.new('Studio')
    scene.world.color=(.045,.065,.09)
    def light(label,location,power,color,size):
        bpy.ops.object.light_add(type='AREA',location=location)
        obj=bpy.context.object;obj.name=label;obj.data.energy=power;obj.data.color=color;obj.data.shape='DISK';obj.data.size=size
        obj.rotation_euler=(Vector((0,0,1.35))-obj.location).to_track_quat('-Z','Y').to_euler()
    light('Key',(2,-3,3),500,(.85,.94,1),3)
    light('Fill',(-2,-2,2),280,(.5,.75,1),2)
    light('Rim',(1,2,2.7),650,(1,.46,.17),2)
    bpy.ops.object.camera_add(location=(.35,-3,1.57))
    cam=bpy.context.object;cam.rotation_euler=(Vector((0,0,1.30))-cam.location).to_track_quat('-Z','Y').to_euler()
    cam.data.type='ORTHO';cam.data.ortho_scale=1.05;scene.camera=cam
    scene.render.image_settings.file_format='PNG'
    scene.render.filepath=str(ROOT/'assets/portraits'/f'{name}.png')
    bpy.ops.render.render(write_still=True)
