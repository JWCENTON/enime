import bpy, math, json
from pathlib import Path
from mathutils import Vector
# Reuse the established material, shape, rig and export helpers without running the old asset batch.
source=Path(__file__).with_name('generate.py')
exec(compile(source.read_text(encoding='utf-8-sig').split("for name in ['soldier','zombie','heavy-mutant','assault-rifle'")[0],str(source),'exec'))
PREVIEWS=ROOT/'artifacts/v0.8.2/model-previews'
teal=material('Arc teal',(.02,.55,.57),.48)
ivory=material('Ceramic ivory',(.76,.83,.85),.16)
violet=material('Nova violet',(.36,.14,.62),.2)
hair=material('Graphite hair',(.07,.035,.025))
copper=material('Copper hair',(.52,.19,.075))
ion=material('Ion core',(.02,.8,1),.2)
p=ion.node_tree.nodes.get('Principled BSDF');p.inputs['Emission Color'].default_value=(.02,.65,1,1);p.inputs['Emission Strength'].default_value=2
hostile=material('Hostile sensor',(.9,.06,.025),.2)
p=hostile.node_tree.nodes.get('Principled BSDF');p.inputs['Emission Color'].default_value=(1,.03,.008,1);p.inputs['Emission Strength'].default_value=2
def pilot(name):
    character('soldier')
    rig=next(o for o in bpy.context.scene.objects if o.type=='ARMATURE')
    obj=next(o for o in bpy.context.scene.objects if o.type=='MESH')
    # Remove helmet vertices by material/height and replace with individually sculpted swept hair.
    import bmesh
    bm=bmesh.new();bm.from_mesh(obj.data)
    matrix=obj.matrix_world
    remove=[v for v in bm.verts if (matrix@v.co).z>1.60 and any(f.material_index<len(obj.data.materials) and obj.data.materials[f.material_index].name=='Cerulean enamel' for f in v.link_faces)]
    bmesh.ops.delete(bm,geom=remove,context='VERTS');bm.to_mesh(obj.data);bm.free()
    for i,m in enumerate(obj.data.materials):
        if m.name=='Cerulean enamel':obj.data.materials[i]=teal if name=='kai' else violet
    for i in range(7):
        x=(i-3)*.06;z=1.72+math.cos(i*.55)*.055
        o=shape('Swept hair lock',(x,.015,z),(.15,.29,.19),hair if name=='kai' else copper,'ellipsoid')
        o.parent=rig;g=o.vertex_groups.new(name='head');g.add(list(range(len(o.data.vertices))),1,'REPLACE');mod=o.modifiers.new('Skin','ARMATURE');mod.object=rig
    if name=='nova':
        o=shape('Hair tail',(0,.20,1.48),(.18,.18,.44),copper,'ellipsoid');o.parent=rig;g=o.vertex_groups.new(name='head');g.add(list(range(len(o.data.vertices))),1,'REPLACE');mod=o.modifiers.new('Skin','ARMATURE');mod.object=rig
def drone(heavy=False):
    s=1.6 if heavy else 1
    shape('Armored central hull',(0,0,0),(.72*s,.92*s,.32*s),steel,'ellipsoid')
    shape('Sensor array',(0,-.40*s,0),(.42*s,.13*s,.15*s),hostile,'box')
    shape('Ceramic dorsal plate',(0,0,.15*s),(.55*s,.55*s,.10*s),ivory,'ellipsoid');shape('Reactor spine',(0,.15*s,.22*s),(.22*s,.42*s,.15*s),ion,'ellipsoid')
    for side in (-1,1):
        shape('Swept wing',(side*.56*s,0,0),(.64*s,.42*s,.12*s),steel,'ellipsoid');shape('Wing armor',(side*.52*s,-.12*s,.055*s),(.38*s,.28*s,.09*s),ivory,'ellipsoid')
        shape('Turbine housing',(side*.78*s,0,0),(.34*s,.34*s,.25*s),silver,'cylinder')
        shape('Turbine glow',(side*.78*s,0,-.13*s),(.24*s,.24*s,.08*s),hostile,'cylinder');shape('Turbine hub',(side*.78*s,0,.14*s),(.10*s,.10*s,.07*s),silver,'cylinder');[shape('Turbine blade',(side*.78*s+math.cos(a)*.09*s,math.sin(a)*.09*s,.145*s),(.07*s,.035*s,.025*s),steel) for a in [i*math.tau/5 for i in range(5)]]
        if heavy:shape('Weapon pod',(side*.45*s,-.4*s,0),(.25*s,.65*s,.24*s),steel,'ellipsoid');shape('Missile tube',(side*.45*s,-.65*s,.02*s),(.17*s,.37*s,.17*s),silver,'ellipsoid')
    bpy.ops.object.empty_add(type='PLAIN_AXES');root=bpy.context.object;root.name='Drone root'
    for o in list(bpy.context.scene.objects):
        if o.type=='MESH':o.parent=root
    for f in (1,13,25):
        root.location.z=.06*math.sin((f-1)*math.tau/24);root.keyframe_insert(data_path='location',frame=f)
    root.animation_data.action.name='Hover'
def missile():
    body=shape('Missile fuselage',(0,0,0),(.42,1.8,.42),ivory,'ellipsoid')
    shape('Warhead',(0,-.68,0),(.40,.48,.40),hostile,'ellipsoid')
    shape('Exhaust nozzle',(0,.82,0),(.32,.23,.32),steel,'box')
    for side in (-1,1):shape('Stabilizer',(side*.30,.56,0),(.31,.38,.07),steel,'box')
    shape('Engine plume',(0,1.13,0),(.26,.64,.26),ion,'ellipsoid');shape('Guidance collar',(0,-.36,0),(.44,.12,.44),steel,'ellipsoid');shape('Panel seam',(0,.39,0),(.43,.11,.43),steel,'ellipsoid')
def mech(light=False):
    # Modular mechanical frame with distinct articulated skinned limbs.
    character('soldier')
    rig=next(o for o in bpy.context.scene.objects if o.type=='ARMATURE')
    def plate(bone,name,loc,dims,mat,k='box'):
        o=shape(name,loc,dims,mat,k);o.parent=rig;g=o.vertex_groups.new(name=bone);g.add(list(range(len(o.data.vertices))),1,'REPLACE');mod=o.modifiers.new('Skin','ARMATURE');mod.object=rig
    plate('spine','Reactor',(0,.42,1.05),(.48,.29,.5),steel)
    plate('spine','Reactor core',(0,.60,1.05),(.26,.08,.28),ion,'ellipsoid')
    for side,t in ((-1,'L'),(1,'R')):
        plate('upper'+t,'Powered shoulder',(side*.39,0,1.24),(.37,.40,.34),ivory)
        plate('lower'+t,'Powered gauntlet',(side*.35,-.18,.92),(.29,.50,.29),teal)
        plate('thigh'+t,'Actuator',(side*.19,.12,.48),(.26,.29,.39),steel)
        plate('shin'+t,'Armored shin',(side*.17,0,.20),(.29,.30,.34),ivory)
        if light:plate('spine','Shoulder cannon',(side*.49,-.13,1.48),(.22,.62,.22),steel)
    if light:
        plate('spine','Cockpit frame',(0,-.20,1.22),(.64,.36,.67),ivory)
        plate('spine','Canopy',(0,-.42,1.30),(.49,.15,.43),glass,'ellipsoid')
        plate('head','Sensor crown',(0,0,1.78),(.58,.42,.18),steel)
        plate('head','Visor',(0,-.24,1.69),(.46,.08,.12),ion)
for name in ['scout-drone','heavy-drone','missile']:
    reset()
    if name in ('kai','nova'):pilot(name)
    elif name in ('scout-drone','heavy-drone'):drone(name=='heavy-drone')
    elif name=='missile':missile()
    else:mech(name=='light-mech')
    export(name)
(ROOT/'assets/mech-inventory.json').write_text(json.dumps(inventory,indent=2))

