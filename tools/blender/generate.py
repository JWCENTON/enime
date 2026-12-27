import bpy, math, json
from pathlib import Path
from mathutils import Vector
ROOT=Path(__file__).resolve().parents[2]
MODELS=ROOT/'assets/models'
PREVIEWS=ROOT/'artifacts/model-previews'
inventory=[]
def reset():
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.object.delete(use_global=False)
def material(name,color,metal=0,rough=.52):
    m=bpy.data.materials.get(name) or bpy.data.materials.new(name)
    m.diffuse_color=(*color,1)
    m.use_nodes=True
    p=m.node_tree.nodes.get('Principled BSDF')
    p.inputs['Base Color'].default_value=(*color,1)
    p.inputs['Metallic'].default_value=metal
    p.inputs['Roughness'].default_value=rough
    return m
blue=material('Cerulean enamel',(.035,.22,.53),.18)
navy=material('Midnight textile',(.018,.045,.075),0,.8)
steel=material('Gunmetal',(.09,.13,.17),.7)
silver=material('Brushed alloy',(.35,.47,.54),.7)
tan=material('Leather',(.47,.24,.12))
skin=material('Skin',(.64,.39,.26))
gold=material('Signal amber',(.95,.39,.035),.25)
cyan=material('Ion blue',(.025,.65,.95),.2)
olive=material('Webbing',(.25,.30,.18))
infected=material('Infected skin',(.36,.43,.20))
red=material('Torn oxblood',(.32,.08,.07))
black=material('Black rubber',(.025,.026,.031))
eye=material('Amber eyes',(1,.45,.04))
glass=material('Reinforced cyan glazing',(.06,.48,.72),.05,.15)
glass.diffuse_color=(.06,.48,.72,.24)
glass.node_tree.nodes['Principled BSDF'].inputs['Alpha'].default_value=.24
def shape(name,loc,dimensions,mat,kind='box',bevel=.035):
    if kind=='ellipsoid': bpy.ops.mesh.primitive_uv_sphere_add(segments=16,ring_count=10,location=loc)
    elif kind=='cylinder': bpy.ops.mesh.primitive_cylinder_add(vertices=16,location=loc)
    else: bpy.ops.mesh.primitive_cube_add(size=2,location=loc)
    o=bpy.context.object;o.name=name;o.scale=tuple(v/2 for v in dimensions)
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    o.data.materials.append(mat)
    if kind=='box' and bevel:
        mod=o.modifiers.new('Machined edges','BEVEL');mod.width=bevel;mod.segments=2
        bpy.ops.object.modifier_apply(modifier=mod.name)
    if kind!='box':
        for p in o.data.polygons:p.use_smooth=True
    return o
def rifle(loc=(0,0,0),minigun=False):
    x,y,z=loc
    def p(n,a,d,m,k='box'):return shape(n,(x+a[0],y+a[1],z+a[2]),d,m,k)
    parts=[p('Receiver',(0,0,0),(.18,.65,.22),steel),p('Stock',(0,.43,0),(.18,.3,.19),navy),p('Magazine',(0,.03,-.17),(.13,.21,.25),steel),p('Optic',(0,-.08,.16),(.12,.22,.11),silver)]
    for i in range(3 if minigun else 1):
        a=(i-1)*.07 if minigun else 0
        barrel=p('Barrel',(a,-.54,.02),(.065,.55,.065),silver,'box');parts.append(barrel)
    parts.append(p('Muzzle',(0,-.83,.02),(.13,.12,.12),black))
    return parts
def character(kind):
    brute=kind=='heavy-mutant'; soldier=kind=='soldier'; width=1.35 if brute else 1
    cloth=blue if soldier else red
    flesh=skin if soldier else infected
    groups={}
    def add(bone,name,loc,dims,mat,k='ellipsoid'):
        o=shape(name,loc,dims,mat,k);groups.setdefault(bone,[]).append(o);return o
    add('spine','Torso',(0,0,1.02),(.52*width,.37,.62),cloth)
    add('spine','Vest',(0,-.16,1.06),(.47*width,.15,.43),navy if soldier else flesh,'box')
    add('spine','Pelvis',(0,0,.68),(.44,.31,.23),navy if soldier else cloth)
    add('head','Neck',(0,0,1.35),(.20,.20,.25),flesh)
    add('head','Face',(0,0,1.53),(.43,.39,.43),flesh)
    add('head','Nose',(0,-.205,1.51),(.09,.09,.10),flesh)
    for side in (-1,1):
        add('head','Ear',(side*.21,0,1.52),(.095,.12,.15),flesh)
        add('head','Eye',(side*.085,-.18,1.57),(.075,.035,.05),black if soldier else eye)
        add('head','Brow',(side*.085,-.19,1.63),(.11,.04,.04),navy if soldier else red,'box')
        tag='L' if side<0 else 'R'
        x=side*.15
        add('thigh'+tag,'Thigh',(x,0,.49),(.22,.25,.37),cloth)
        add('shin'+tag,'Shin',(x,0,.24),(.18,.21,.28),navy if soldier else cloth)
        add('shin'+tag,'Boot',(x,-.06,.09),(.22,.34,.17),black,'box')
        a=side*.32*width
        add('upper'+tag,'Shoulder',(a,0,1.22),(.27,.29,.26),cloth if soldier else flesh)
        add('upper'+tag,'Upper arm',(a,0,1.04),(.2*width,.21,.29),cloth if soldier else flesh)
        add('lower'+tag,'Forearm',(a,-.14,.91),(.18,.33,.18),cloth if soldier else flesh)
        add('lower'+tag,'Hand',(a,-.30,.91),(.15,.16,.15),black if soldier else flesh)
        if soldier:
            add('spine','Pouch',(side*.15,-.26,.94),(.13,.10,.23),olive,'box')
            add('head','Chin strap',(side*.18,-.02,1.48),(.045,.07,.24),navy,'box')
    if soldier:
        add('head','Helmet shell',(0,0,1.66),(.52,.51,.36),blue)
        add('head','Helmet rim',(0,-.015,1.57),(.51,.52,.085),steel)
        add('spine','Pack',(0,.25,1.06),(.42,.26,.45),navy,'box')
        add('spine','Pack panel',(0,.4,1.06),(.35,.07,.31),olive,'box')
        for i in range(5):add('spine','Cartridge',(-.15+i*.075,.45,.89),(.045,.05,.12),gold,'cylinder')
        groups['spine']+=rifle((0,-.38,1.0))
    else:
        add('head','Jaw',(0,-.12,1.39),(.25,.22,.15),red)
        add('spine','Torn fabric',(0,.18,.93),(.27,.08,.4),flesh,'box')
        if brute:
            for side in (-1,1):add('spine','Pectoral',(side*.21,-.19,1.13),(.36,.23,.33),flesh)
    bpy.ops.object.armature_add(location=(0,0,0));rig=bpy.context.object;rig.name=kind+' rig'
    bpy.ops.object.mode_set(mode='EDIT');eb=rig.data.edit_bones;eb.remove(eb[0])
    def bone(name,head,tail,parent=None):
        b=eb.new(name);b.head=head;b.tail=tail
        if parent:b.parent=eb[parent]
    bone('root',(0,0,0),(0,0,.35))
    bone('spine',(0,0,.68),(0,0,1.33),'root');bone('head',(0,0,1.33),(0,0,1.75),'spine')
    for s,t in ((-1,'L'),(1,'R')):
        bone('thigh'+t,(s*.15,0,.68),(s*.15,0,.34),'root');bone('shin'+t,(s*.15,0,.34),(s*.15,0,.05),'thigh'+t)
        bone('upper'+t,(s*.32*width,0,1.22),(s*.32*width,0,.96),'spine');bone('lower'+t,(s*.32*width,0,.96),(s*.32*width,-.3,.91),'upper'+t)
    bpy.ops.object.mode_set(mode='OBJECT')
    for bone_name,objects in groups.items():
        for o in objects:
            o.parent=rig;g=o.vertex_groups.new(name=bone_name);g.add(list(range(len(o.data.vertices))),1,'REPLACE')
            m=o.modifiers.new('Skin','ARMATURE');m.object=rig
    # Merge skinned pieces; retain material slots and bone weights.
    bpy.ops.object.select_all(action='DESELECT')
    for obj in [o for group in groups.values() for o in group]:obj.select_set(True)
    bpy.context.view_layer.objects.active=groups['spine'][0];bpy.ops.object.join();bpy.context.object.name=kind+' skinned mesh'
    for name in ['Idle','Run','Shoot','Attack','Hit','Death','Recruit']:
        action=bpy.data.actions.new(name);rig.animation_data_create();rig.animation_data.action=action
        for frame in (1,9,17,25):
            phase=(frame-1)/24*math.tau
            for pb in rig.pose.bones:
                pb.rotation_mode='XYZ';pb.rotation_euler=(0,0,0)
                if name in ('Run','Shoot','Attack'):
                    if pb.name.startswith('thigh'):pb.rotation_euler.x=math.sin(phase+(math.pi if pb.name.endswith('R') else 0))*.55
                    if pb.name.startswith('shin'):pb.rotation_euler.x=max(0,math.sin(phase+(math.pi if pb.name.endswith('R') else 0)))*.5
                    if pb.name.startswith('upper'):pb.rotation_euler.x=(.25 if soldier else -.65)+math.sin(phase)*.12
                    if name=='Attack' and pb.name.startswith('lower'):pb.rotation_euler.x=math.sin(phase)*.65
                if pb.name=='spine' and name=='Hit':pb.rotation_euler.x=math.sin(phase)*.18
                if pb.name=='root' and name=='Death':pb.rotation_euler.x=(frame-1)/24*1.5
                if pb.name=='spine' and name=='Shoot':pb.rotation_euler.x=math.sin(phase)*.035
                pb.keyframe_insert(data_path='rotation_euler',frame=frame,group=pb.name)
        track=rig.animation_data.nla_tracks.new();track.name=name;track.strips.new(name,1,action);track.mute=True
    rig.animation_data.action=None
    for track in rig.animation_data.nla_tracks:track.mute=False
    bpy.context.scene.frame_set(1)
def prop(kind):
    if kind in ('assault-rifle','minigun'):rifle(minigun=kind=='minigun');return
    if kind=='military-container':
        shape('Armored cargo shell',(0,0,.65),(1.8,1.4,1.3),gold)
        for i in range(9):shape('Corrugation',(-.8+i*.2,-.73,.65),(.07,.08,1.18),silver)
        for x in (-.85,.85):shape('Corner post',(x,0,.65),(.08,1.5,1.34),steel)
    elif kind=='recruitment-barrier':
        shape('Field',(0,0,.7),(1.8,.18,1.3),cyan)
        for x in (-.9,.9):shape('Emitter',(x,0,.7),(.16,.3,1.45),steel)
    else:
        shape('Base',(0,0,.13),(1.65,1.65,.26),steel,'cylinder')
        shape('Energy platform',(0,0,.28),(1.48,1.48,.10),cyan,'cylinder')
        shape('Glass',(0,0,1.2),(1.5,1.5,1.85),glass,'cylinder')
        shape('Cap',(0,0,2.15),(1.6,1.6,.18),steel,'cylinder')
        for x in (-.7,.7):shape('Support',(x,0,1.2),(.10,.12,1.85),silver)
def export(name):
    bpy.ops.export_scene.gltf(filepath=str(MODELS/(name+'.glb')),export_format='GLB',export_animations=True,export_animation_mode='NLA_TRACKS')
    meshes=[o for o in bpy.context.scene.objects if o.type=='MESH']
    triangles=0
    for o in meshes:o.data.calc_loop_triangles();triangles+=len(o.data.loop_triangles)
    inventory.append(dict(name=name,triangles=triangles,bytes=(MODELS/(name+'.glb')).stat().st_size,clips=['Idle','Run','Shoot','Attack','Hit','Death','Recruit'] if name in ('soldier','zombie','heavy-mutant') else []))
    scene=bpy.context.scene
    bpy.ops.object.camera_add(location=(3.3,-4.5,2.7));cam=bpy.context.object;cam.rotation_euler=(Vector((0,0,.85))-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.type='ORTHO';cam.data.ortho_scale=2.8;scene.camera=cam
    for pos,power,size in [((3,-4,5),700,4),((-3,2,4),500,3)]:
        bpy.ops.object.light_add(type='AREA',location=pos);o=bpy.context.object;o.data.energy=power;o.data.shape='DISK';o.data.size=size;o.rotation_euler=(Vector((0,0,1))-o.location).to_track_quat('-Z','Y').to_euler()
    scene.render.engine='CYCLES';scene.cycles.device='CPU';scene.cycles.samples=8;scene.render.resolution_x=320;scene.render.resolution_y=320;scene.render.resolution_percentage=100
    scene.world.color=(.15,.18,.22);scene.render.filepath=str(PREVIEWS/(name+'.png'));bpy.ops.render.render(write_still=True)
for name in ['soldier','zombie','heavy-mutant','assault-rifle','minigun','military-container','recruitment-barrier','rescue-capsule']:
    reset()
    if name in ('soldier','zombie','heavy-mutant'):character(name)
    else:prop(name)
    export(name)
(ROOT/'assets/model-inventory.json').write_text(json.dumps(inventory,indent=2))

