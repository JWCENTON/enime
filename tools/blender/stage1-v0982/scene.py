"""Optional review scene with previously supplied Wawel, ISKRA and Bulwary siblings."""
import bpy as b, math as m, os
from mathutils import Vector
from pathlib import Path
root=Path(__file__).resolve().parent.parent
b.ops.wm.read_factory_settings(use_empty=True)
sc=b.context.scene
objects={}
for folder in [root/'models',root.parent/'Wawel/models',root.parent/'Bulwary',root.parent/'ISKRA/models']:
    for path in sorted(folder.glob('*.glb')):
        b.ops.import_scene.gltf(filepath=str(path))
        items=list(b.context.selected_objects)
        for o in items:o.hide_render=True
        objects[path.stem]=items
def put(name,x,y,z=0,a=0,s=1):
    if name not in objects:return
    q=b.data.objects.new('anchor',None);sc.collection.objects.link(q)
    q.location=(x,y,z);q.rotation_euler.z=m.radians(a);q.scale=(s,)*3
    for o in objects[name]:
        if o.type!='MESH':continue
        p=o.copy();p.hide_render=False;sc.collection.objects.link(p);p.parent=q
def plane(name,x,y,z,w,d,period):
    b.ops.mesh.primitive_plane_add(size=1,location=(x,y,z))
    o=b.context.object;o.scale=(w,d,1)
    mat=b.data.materials.new(name);mat.use_nodes=True;o.data.materials.append(mat)
    n=mat.node_tree.nodes;bs=n.get('Principled BSDF')
    tex=n.new('ShaderNodeTexImage');tex.image=b.data.images.load(str(root/'textures'/(name+'.webp')))
    for l in o.data.uv_layers.active.data:
        l.uv[0]*=w/period;l.uv[1]*=d/period
    if name=='river-normal':
        bs.inputs['Base Color'].default_value=(.022,.135,.236,1)
        bs.inputs['Metallic'].default_value=.31;bs.inputs['Roughness'].default_value=.21
        tex.image.colorspace_settings.name='Non-Color'
        nm=n.new('ShaderNodeNormalMap');nm.inputs['Strength'].default_value=.42
        mat.node_tree.links.new(tex.outputs[0],nm.inputs['Color']);mat.node_tree.links.new(nm.outputs[0],bs.inputs['Normal'])
    else:mat.node_tree.links.new(tex.outputs[0],bs.inputs['Base Color'])
plane('river-normal',-40,46,-1.15,87,195,5)
plane('promenade',0,46,0,9.2,116,4.2)
plane('turf',30,46,-.009,51,116,4)
for i in range(-4,36):
    put('wisla-post',-4.32,i*2.83)
    put('wisla-balustrade-240',-4.32,i*2.83+1.415,0,90)
for i in range(-2,21):put('quay-480',-4.31,i*4.8,-2.51,90)
for i in range(-6,51):put('terrace-edge',4.66,i*2,0,90)
for i in range(-1,12):
    put('lamp',-4.28,1+i*8,.99,0,.92)
    put('bench',3.76,5+i*8,0,-90)
    put('flower-trough',3.79,3+i*8,0,-90)
    put('hedge',5.38,4+i*8,0,90)
    put('sedge',5.42,6+i*8)
for i in range(47):
    put('sedge',6.15+(i%3)*.51,i*.97)
for i in range(-1,12):
    put('limestone-bank',8.9,3*i,.02,90)
    put('wawel-wall-6m',10.7,6*i,0,-90)
    put('buttress',10.21,6*i,0,-90)
    put('wawel-gallery-8m',15,8*i,0,-90)
    put('dormer',13.65,8*i,10.05,-90)
    put('chimney',15.44,8*i+2,11.06)
    put("tenement-"+str(1+i%2),6*i-53,78,0,0,(1.06 if i%3 else .96))
for y in (16,45):
    put('brick-watchtower',10.9,y,0,-90)
    put('flag-pl',10.9,y,16.49,-44,.82)
put('golden-cupola',13.4,28,10.1,0,1.34)
put('wawel-spire',16,33,1.4)
put('wawel-spire',17,39,1)
put('wawel-round-tower',10.9,62)
for i,y in enumerate([2,9,24,29,39,53,60]):
    put('maple' if i%2==0 else 'poplar',5.88,y,0,32*i,.91 if i else 1.07)
put('river-launch',-10,18,-1.15,80,1.2)
put('river-launch',-28,32,-1.15,-52)
for i in range(19):put("poplar" if i%3==0 else "maple",-47+3.1*i,67,.08,34*i,1.36 if i%2 else 1.15)
for i in range(5):put('tenement-2',6*i+7,68)
for x,y,z in [(-1.7,11,1.66),(1.6,13,1.88),(.2,17,1.1),(-1.6,19,1.56)]:put('iskra',x,y,z,6,.83)
plane("turf",-22,77,.05,87,27,6)
for i in range(14):put("quay-480",-44+i*4.8,63.5,-2.36)
for i in range(6):put("maple",6.4,42+i*5,0,i*132,1.4)
sc.world=b.data.worlds.new('Sky');sc.world.color=(.48,.69,.98)
sc.world.use_nodes=True; wn=sc.world.node_tree.nodes; links=sc.world.node_tree.links; bg=wn.get("Background"); tex=wn.new("ShaderNodeTexCoord"); sep=wn.new("ShaderNodeSeparateXYZ"); links.new(tex.outputs["Generated"],sep.inputs[0]); ramp=wn.new("ShaderNodeValToRGB"); ramp.color_ramp.elements[0].color=(.73,.86,1,1); ramp.color_ramp.elements[1].color=(.11,.41,.88,1);ramp.color_ramp.elements[1].position=.52;links.new(sep.outputs[2],ramp.inputs[0]);links.new(ramp.outputs[0],bg.inputs[0])
b.ops.object.light_add(type='SUN')
o=b.context.object;o.data.energy=4.5;o.data.angle=.07;o.data.color=(1,.82,.59);o.rotation_euler=Vector((.85,1,-1.33)).to_track_quat('-Z','Y').to_euler()
b.ops.object.camera_add(location=(-2.1,-9.6,5.6))
sc.camera=b.context.object;sc.camera.rotation_euler=(Vector((-.9,13,5.25))-sc.camera.location).to_track_quat('-Z','Y').to_euler()
sc.camera.data.lens=24
sc.render.engine='CYCLES';sc.cycles.samples=int(os.getenv('SAMPLES','3'));sc.cycles.use_denoising=False
sc.render.resolution_x=1216;sc.render.resolution_y=1000;sc.render.resolution_percentage=int(os.getenv('SIZE','50'))
sc.render.filepath=str(root/'scene.png');b.ops.render.render(write_still=True)
