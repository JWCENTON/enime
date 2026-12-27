import bpy, math, json
from pathlib import Path
src=Path(__file__).with_name('generate_mech.py')
exec(compile(src.read_text(encoding='utf-8-sig').split("for name in ['scout-drone','heavy-drone','missile']:")[0],str(src),'exec'))
PREVIEWS=ROOT/'artifacts/v0.8.6/model-previews'
carbon=material('Carbon weave',(.025,.038,.052),.35,.42)
ceramic=material('Pearl ceramic',(.62,.72,.76),.35,.32)
titanium=material('Titanium edge',(.23,.32,.38),.8,.27)
redlight=material('Warning emitter',(.96,.07,.025),.24)
redlight.node_tree.nodes['Principled BSDF'].inputs['Emission Color'].default_value=(1,.025,.005,1)
redlight.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value=2.5
def armor_kit(pilot_name):
    accent=teal if pilot_name=='kai' else violet
    def add(level,bone,name,loc,dims,mat,k='box'):
        return shape(f'A{level:02d}_{bone}_{name}',loc,dims,mat,k,bevel=.022)
    add(1,'spine','backplate',(0,.30,1.04),(.46,.13,.48),carbon,'ellipsoid')
    add(1,'spine','chestplate',(0,-.24,1.04),(.48,.13,.42),ceramic,'ellipsoid')
    for s,t in ((-1,'L'),(1,'R')):
        add(1,'spine','webbing',(s*.17,.39,1.05),(.10,.10,.34),accent)
        add(2,'upper'+t,'pauldron',(s*.36,0,1.23),(.33,.35,.28),ceramic,'ellipsoid')
        add(2,'upper'+t,'pauldron trim',(s*.40,.13,1.25),(.25,.10,.16),accent,'ellipsoid')
        add(3,'lower'+t,'gauntlet',(s*.34,-.16,.94),(.25,.36,.25),carbon,'ellipsoid')
        add(3,'lower'+t,'glove shell',(s*.34,-.29,.94),(.19,.16,.17),accent,'ellipsoid')
        add(4,'shin'+t,'greave',(s*.15,0,.24),(.25,.27,.31),ceramic,'ellipsoid')
        add(4,'shin'+t,'boot shield',(s*.15,-.06,.09),(.26,.37,.18),carbon)
        add(7,'thigh'+t,'actuator',(s*.21,.13,.47),(.14,.20,.35),titanium,'cylinder')
        add(7,'upper'+t,'servo',(s*.40,0,1.11),(.19,.21,.23),titanium,'ellipsoid')
        add(8,'thigh'+t,'powered thigh shell',(s*.17,.02,.47),(.26,.29,.34),accent,'ellipsoid')
        add(8,'lower'+t,'powered wrist',(s*.36,-.16,.94),(.28,.29,.26),ceramic,'ellipsoid')
        add(9,'spine','external rail',(s*.32,.38,1.07),(.13,.21,.67),carbon)
        add(9,'spine','rail light',(s*.32,.50,1.22),(.08,.06,.24),ion)
        add(10,'spine','shoulder pod',(s*.47,-.02,1.38),(.23,.48,.25),accent,'ellipsoid')
        add(10,'spine','pod muzzle',(s*.47,-.28,1.38),(.12,.12,.12),titanium,'ellipsoid')
    add(5,'head','helmet crown',(0,.015,1.65),(.49,.49,.32),accent,'ellipsoid')
    add(5,'head','rear helmet ridge',(0,.19,1.63),(.25,.13,.19),carbon,'ellipsoid')
    add(6,'spine','reactor pack',(0,.40,1.08),(.44,.30,.45),carbon,'ellipsoid')
    add(6,'spine','reactor ring',(0,.57,1.08),(.33,.13,.33),titanium,'ellipsoid')
    add(6,'spine','reactor core',(0,.64,1.08),(.23,.055,.23),ion,'ellipsoid')
    add(8,'spine','power chest',(0,-.29,1.04),(.56,.18,.44),accent,'ellipsoid')
    add(10,'spine','reactor fins',(0,.51,1.10),(.48,.12,.15),ceramic)
def flight_model(heavy=False,lod=0):
    s=1.6 if heavy else 1
    def p(name,pos,dims,mat,k='ellipsoid'):return shape(name,tuple(v*s for v in pos),tuple(v*s for v in dims),mat,k,bevel=.025)
    p('Hull',(0,0,0),(.68,.98,.29),carbon)
    p('Dorsal ceramic shell',(0,-.02,.12),(.57,.72,.18),ceramic)
    p('Sensor housing',(0,-.42,.02),(.38,.22,.21),carbon)
    p('Red targeting eye',(0,-.50,.045),(.21,.10,.11),redlight)
    for side in (-1,1):
        p('Swept wing',(side*.43,.08,0),(.58,.55,.13),titanium)
        for offset in ((-.25,.29) if heavy else (0,)):
            x=side*.73
            p('Engine nacelle',(x,offset,.02),(.37,.39,.29),carbon)
            p('Engine ring',(x,offset,.15),(.31,.31,.10),titanium,'cylinder')
            p('Engine light',(x,offset,-.13),(.23,.23,.09),ion,'cylinder')
            if lod==0:
                for i in range(5):
                    a=i*math.tau/5
                    blade=p('Rotor blade',(x+math.cos(a)*.09,offset+math.sin(a)*.09,.205),(.10,.035,.018),titanium,'box')
                    blade.rotation_euler.z=a
                p('Rotor hub',(x,offset,.21),(.075,.075,.05),carbon,'cylinder')
            if heavy:p('Missile pod',(side*.47,-.45,.02),(.21,.52,.21),carbon)
    if heavy:p('Red reactor',(0,.21,.20),(.30,.30,.09),redlight,'cylinder')
    if lod==2:
        # Keep the actual silhouette; decimate all parts conservatively.
        for o in bpy.context.scene.objects:
            if o.type=='MESH' and len(o.data.polygons)>24:
                bpy.context.view_layer.objects.active=o;m=o.modifiers.new('Mobile LOD','DECIMATE');m.ratio=.22;bpy.ops.object.modifier_apply(modifier=m.name)
for name in ['kai-armor-kit','nova-armor-kit','scout-drone','scout-drone-lod1','scout-drone-lod2','heavy-drone','missile']:
    reset()
    if name.endswith('armor-kit'):armor_kit(name.split('-')[0])
    elif name=='missile':
        missile();shape('Rocket flame',(0,1.12,0),(.22,.85,.22),gold,'ellipsoid');shape('White core',(0,1.04,0),(.12,.52,.12),ion,'ellipsoid')
    else:flight_model(name=='heavy-drone',2 if name.endswith('lod2') else 1 if name.endswith('lod1') else 0)
    export(name)
(ROOT/'assets/visual-overhaul-inventory.json').write_text(json.dumps(inventory,indent=2))
