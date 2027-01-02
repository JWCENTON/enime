"""Original ENIME water tram and moored barge, using one shared material palette."""
import bpy, math, sys
from pathlib import Path
bpy.ops.object.select_all(action='SELECT'); bpy.ops.object.delete(use_global=False)

def material(name, color, metallic=0, rough=.5):
    m=bpy.data.materials.new(name);m.diffuse_color=(*color,1);m.use_nodes=True
    bs=m.node_tree.nodes.get('Principled BSDF');bs.inputs['Base Color'].default_value=(*color,1);bs.inputs['Metallic'].default_value=metallic;bs.inputs['Roughness'].default_value=rough
    return m
hull=material('Marine painted steel',(.075,.16,.22),.55,.37);trim=material('Aluminium trim',(.43,.48,.51),.7,.3);deck=material('Weathered teak',(.30,.20,.12),.05,.78);glass=material('Tinted panoramic glass',(.055,.105,.15),.38,.19);roof=material('Cream painted roof',(.66,.62,.48),.25,.42);dark=material('Recessed panel',(.027,.04,.055),.3,.45)

def cube(parent,name,loc,dimensions,mat,bevel=.035):
    bpy.ops.mesh.primitive_cube_add(size=1,location=loc);o=bpy.context.object;o.name=name;o.dimensions=dimensions;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);o.data.materials.append(mat);o.parent=parent
    if bevel:
        m=o.modifiers.new('Rounded fabricated edge','BEVEL');m.width=bevel;m.segments=2;m.affect='EDGES';bpy.ops.object.modifier_apply(modifier=m.name)
    return o

def hull_shape(parent):
    outline=[(-3.3,0),(-2.75,-.78),(-2.2,-1.035),(2.65,-1.035),(3.25,-.68),(3.25,.68),(2.65,1.035),(-2.2,1.035),(-2.75,.78)]
    vertices=[(x*s,y*s,z) for z,s in [(-.22,.72),(.16,1),(.48,1)] for x,y in outline];n=len(outline)
    faces=[tuple(range(n-1,-1,-1)),tuple(range(2*n,3*n))]
    for layer in range(2):
        for i in range(n):j=(i+1)%n;faces.append((layer*n+i,layer*n+j,(layer+1)*n+j,(layer+1)*n+i))
    mesh=bpy.data.meshes.new('Tapered hull');mesh.from_pydata(vertices,[],faces);mesh.update();o=bpy.data.objects.new('Tapered hull',mesh);bpy.context.collection.objects.link(o);o.parent=parent;o.data.materials.append(hull)

def create(name,barge):
    root=bpy.data.objects.new(name,None);bpy.context.collection.objects.link(root);hull_shape(root)
    cube(root,'Main deck',(0,0,.49),(5.5,1.83,.12),deck)
    cabin_len=2.65 if barge else 4.65;cx=.7 if barge else .15
    cube(root,'Cabin structure',(cx,0,1.01),(cabin_len,1.58,.88),roof,.065)
    for side in [-1,1]:
        for i in range(5 if not barge else 3):
            x=cx-cabin_len/2+.39+i*(cabin_len-.7)/(4 if not barge else 2)
            cube(root,'Panoramic window',(x,side*.804,1.10),(.62,.035,.43),glass,.035)
        cube(root,'Window line',(cx,side*.815,.77),(cabin_len,.045,.045),trim,.01)
        for x in [-2.7,-2.05,2.1,2.75]:cube(root,'Rail stanchion',(x,side*.9,.71),(.045,.045,.45),trim,.008)
        cube(root,'Rail',(0,side*.9,.93),(5.5,.04,.04),trim,.008)
    cube(root,'Wheelhouse windshield',(cx-cabin_len/2-.022,0,1.13),(.035,1.35,.43),glass,.045)
    cube(root,'Roof',(cx,0,1.48),(cabin_len+.18,1.75,.16),roof,.065)
    cube(root,'Solar panel',(cx,0,1.58),(cabin_len*.58,1.04,.045),dark,.015)
    for x in [-2.5,2.5]:cube(root,'Mooring bitt',(x,0,.66),(.17,.17,.22),trim,.03)
    return root
for root in [create('WaterTram',False),create('MooredBarge',True)]:
    groups={}
    for child in list(root.children):
        groups.setdefault(child.data.materials[0].name,[]).append(child)
    for name,parts in groups.items():
        bpy.ops.object.select_all(action='DESELECT')
        for part in parts:part.select_set(True)
        bpy.context.view_layer.objects.active=parts[0];bpy.ops.object.join();parts[0].name=root.name+' '+name
# Objects share the same origin; the runtime selects named modules.
output=Path(sys.argv[sys.argv.index('--')+1]);output.parent.mkdir(parents=True,exist_ok=True)
bpy.ops.export_scene.gltf(filepath=str(output),export_format='GLB',export_apply=True)
print('Exported',output)
