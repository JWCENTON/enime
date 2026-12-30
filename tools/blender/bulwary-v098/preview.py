import bpy as b, math, json, struct
from mathutils import Vector
from pathlib import Path
root=Path(__file__).resolve().parent
b.ops.wm.read_factory_settings(use_empty=True)
sc=b.context.scene
manifest={}
locs={'lamp':(-1.73,.19,0),'bench':(-.18,-.21,0),'bin':(1.38,-.22,0),'rail':(1.09,1.52,0)}
for file in sorted(root.glob('*.glb')):
    raw=file.read_bytes()
    length=struct.unpack_from('<I',raw,12)[0]
    doc=json.loads(raw[20:20+length])
    prim=doc['meshes'][0]['primitives']
    assert len(prim)==1 and 'COLOR_0' in prim[0]['attributes']
    n=doc['accessors'][prim[0]['indices']]['count']//3
    b.ops.import_scene.gltf(filepath=str(file))
    obj=b.context.selected_objects[0]
    obj.location=locs[file.stem.split('-')[0]]
    obj.hide_render='low' in file.stem
    assert abs(min(v.co.z for v in obj.data.vertices))<.001
    manifest[file.name]=dict(bytes=len(raw),triangles=n,xyzMetersGLTF=[round(obj.dimensions[i],3) for i in [0,2,1]])
(root/'manifest.json').write_text(json.dumps(manifest,indent=2))
sc.world=b.data.worlds.new('Evening');sc.world.color=(.15,.22,.33)
b.ops.mesh.primitive_plane_add(size=200)
ground=b.data.materials.new('Stone');ground.diffuse_color=(.081,.119,.16,1)
b.context.object.data.materials.append(ground)
def aim(o,p):
    o.rotation_euler=(Vector(p)-o.location).to_track_quat('-Z','Y').to_euler()
for pos,color,w in [((-3,-3,6),(1,.73,.45),820),((2,4,5),(.56,.78,1),1200),((4,-4,4),(.7,.82,1),390)]:
    b.ops.object.light_add(type='AREA',location=pos)
    o=b.context.object;o.data.energy=w;o.data.color=color;o.data.shape='DISK';o.data.size=4
    aim(o,(0,0,1))
b.ops.object.camera_add(location=(4,-9,4.95))
sc.camera=b.context.object;aim(sc.camera,(0,.42,1.59))
sc.camera.data.type='ORTHO';sc.camera.data.ortho_scale=6.22
sc.render.engine='CYCLES';sc.cycles.samples=32;sc.cycles.use_denoising=False
sc.render.resolution_x=960;sc.render.resolution_y=720;sc.render.resolution_percentage=100
sc.render.filepath=str(root/'preview.png');b.ops.render.render(write_still=True)
