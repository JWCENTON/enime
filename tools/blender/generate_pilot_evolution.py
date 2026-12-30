import bpy, math, json
from pathlib import Path
src=Path(__file__).with_name('generate_mech.py')
exec(compile(src.read_text(encoding='utf-8-sig').split("for name in ['scout-drone','heavy-drone','missile']:")[0],str(src),'exec'))
PREVIEWS=ROOT/'artifacts/v0.8.4/model-previews'
for name in ['kai','nova']:
    for tier in ['armor','exo','mech']:
        reset();pilot(name)
        rig=next(o for o in bpy.context.scene.objects if o.type=='ARMATURE')
        accent=teal if name=='kai' else violet
        def attach(bone,label,loc,dims,mat,k='box'):
            o=shape(label,loc,dims,mat,k);o.parent=rig;g=o.vertex_groups.new(name=bone);g.add(list(range(len(o.data.vertices))),1,'REPLACE');mod=o.modifiers.new('Skin','ARMATURE');mod.object=rig
        # Both pilot heads and hairstyles remain intact; use distinct silhouettes.
        for side,t in ((-1,'L'),(1,'R')):
            attach('upper'+t,'Ceramic shoulder shell',(side*.34,0,1.22),(.27,.34,.28),ivory,'ellipsoid')
            attach('lower'+t,'Powered glove',(side*.32,-.21,.93),(.23,.36,.19),accent,'ellipsoid')
            attach('shin'+t,'Boot armor',(side*.15,0,.18),(.25,.32,.27),ivory,'ellipsoid')
            if tier!='armor':
                attach('thigh'+t,'Mechanical actuator',(side*.23,.09,.49),(.13,.21,.36),silver,'cylinder')
                attach('upper'+t,'Joint housing',(side*.40,.01,1.15),(.18,.23,.24),steel,'ellipsoid')
                attach('spine','External reactor frame',(side*.25,.37,1.02),(.13,.15,.57),accent)
            if tier=='mech':
                attach('spine','Weapon pod',(side*.47,-.02,1.36),(.24,.58,.24),steel,'ellipsoid')
                attach('spine','Cockpit supports',(side*.31,-.1,1.28),(.16,.3,.62),ivory,'ellipsoid')
                attach('shin'+t,'Reinforced leg shell',(side*.16,.01,.23),(.36,.43,.42),accent,'ellipsoid')
        if tier!='armor':
            attach('spine','Reactor core',(0,.52,1.05),(.29,.12,.32),ion,'ellipsoid')
        if tier=='mech':
            attach('spine','Transparent pilot canopy',(0,-.20,1.49),(.58,.42,.55),glass,'ellipsoid')
            attach('spine','Chest shell',(0,-.22,.96),(.66,.27,.39),accent,'ellipsoid')
        export(name+'-'+tier)
(ROOT/'assets/pilot-evolution-inventory.json').write_text(json.dumps(inventory,indent=2))
