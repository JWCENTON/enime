import bpy, math, json
from pathlib import Path
src=Path(__file__).with_name('generate_humanoids_weapons.py')
exec(compile(src.read_text(encoding='utf-8-sig').split("for name in ['kai','nova']:")[0],str(src),'exec'))
PREVIEWS=ROOT/'artifacts/v0.9.3/model-previews'
PREVIEWS.mkdir(parents=True,exist_ok=True)
shell=material('Presentation textile',(.095,.12,.15),0,.78)
trim=material('Presentation ceramic',(.29,.34,.38),.2,.46)
def presentation(name):
    human(name)
    rig=next(o for o in bpy.context.scene.objects if o.type=='ARMATURE')
    accent=teal if name=='kai' else violet
    def add(bone,label,loc,dims,mat,kind='box'):
        o=shape(label,loc,dims,mat,kind,bevel=.012)
        o.parent=rig
        g=o.vertex_groups.new(name=bone);g.add(list(range(len(o.data.vertices))),1,'REPLACE')
        mod=o.modifiers.new('Skin','ARMATURE');mod.object=rig
        return o
    for o in list(bpy.context.scene.objects):
        if o.type!='MESH':continue
        if o.name.startswith(('Sculpted head','Continuous')):
            modifier=o.modifiers.new('Presentation subdivision','SUBSURF');modifier.levels=1;modifier.render_levels=1
        if o.name.startswith(('Eye white','Iris','Brow')):
            o.scale.x*=.8;o.scale.z*=.7
        if o.name.startswith('Ear'):
            o.scale.x*=.75;o.scale.z*=.85
        if o.name.startswith('Sweep lock'):
            bpy.data.objects.remove(o,do_unlink=True)
    for i in range(12):
        x=(i-5.5)*.021
        lock=add('head','Swept layered hair',(x,-.045,1.66+.055*math.cos(i*.21)),(.048,.22,.07),hair if name=='kai' else copper,'ellipsoid')
        lock.rotation_euler.y=-.35
        lock.rotation_euler.z=-.22
    add('spine','Jacket front protective panel',(0,-.157,1.03),(.31,.075,.39),shell)
    add('spine','Center zipper',(0,-.201,1.02),(.018,.012,.37),trim)
    for side,t in ((-1,'L'),(1,'R')):
        add('spine','Collar raised edge',(side*.11,-.06,1.25),(.12,.17,.10),shell)
        add('spine','Chest strap',(side*.137,-.203,1.05),(.043,.025,.32),fabric)
        add('spine','Chest equipment pouch',(side*.105,-.205,.89),(.12,.075,.12),shell)
        add('upper'+t,'Shoulder textile insert',(side*.285,-.015,1.20),(.15,.16,.17),shell)
        add('upper'+t,'Sleeve ID strip',(side*.29,-.105,1.18),(.11,.021,.055),accent)
        add('lower'+t,'Forearm cuff',(side*.285,-.25,.93),(.145,.075,.14),trim)
        add('thigh'+t,'Cargo pocket',(side*.22,-.015,.52),(.095,.16,.18),shell)
        add('shin'+t,'Knee reinforcement',(side*.135,-.092,.32),(.13,.05,.11),trim)
        for k in range(3):add('shin'+t,'Boot closure',(side*.135,-.115,.12+k*.025),(.125,.025,.012),trim)
for name in ('kai','nova'):
    reset();presentation(name);export(name+'-preview')
for item in inventory:
    item['clips']=['Idle','Run','Shoot','Attack','Hit','Death','Recruit']
(ROOT/'assets/pilot-preview-inventory.json').write_text(json.dumps(inventory,indent=2))
