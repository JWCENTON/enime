import bpy, math, json
from pathlib import Path
src=Path(__file__).with_name('generate_mech.py')
exec(compile(src.read_text(encoding='utf-8-sig').split("for name in ['scout-drone','heavy-drone','missile']:")[0],str(src),'exec'))
PREVIEWS=ROOT/'artifacts/v0.9.1/model-previews'
fabric=material('Pilot softshell',(.045,.065,.09),0,.86)
seam=material('Seam stitching',(.18,.22,.26),0,.8)
warm=material('Pilot skin',(.65,.39,.25),0,.6)
def human(name):
    character('soldier')
    rig=next(o for o in bpy.context.scene.objects if o.type=='ARMATURE')
    for o in list(bpy.context.scene.objects):
        if o.type=='MESH':bpy.data.objects.remove(o,do_unlink=True)
    accent=teal if name=='kai' else violet
    def skin_part(o,bone):
        o.parent=rig;g=o.vertex_groups.new(name=bone);g.add(list(range(len(o.data.vertices))),1,'REPLACE')
        mod=o.modifiers.new('Skin','ARMATURE');mod.object=rig;return o
    def p(bone,label,loc,dims,mat,k='box'):return skin_part(shape(label,loc,dims,mat,k,bevel=.018),bone)
    # Continuous tapered garment mesh with smoothly blended weights at the joint rings.
    def loft(label,rings,mat,weights):
        n=12;verts=[];faces=[]
        for x,y,z,rx,ry in rings:
            for i in range(n):
                a=i*math.tau/n;verts.append((x+math.cos(a)*rx,y+math.sin(a)*ry,z))
        for j in range(len(rings)-1):
            for i in range(n):faces.append((j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i))
        faces.append(tuple(reversed(range(n))));faces.append(tuple((len(rings)-1)*n+i for i in range(n)))
        mesh=bpy.data.meshes.new(label);mesh.from_pydata(verts,[],faces);mesh.update();o=bpy.data.objects.new(label,mesh);bpy.context.collection.objects.link(o);o.data.materials.append(mat);o.parent=rig
        groups={b:o.vertex_groups.new(name=b) for b in sorted({b for row in weights for b,w in row})}
        for j,row in enumerate(weights):
            for b,w in row:groups[b].add(list(range(j*n,(j+1)*n)),w,'REPLACE')
        for f in mesh.polygons:f.use_smooth=True
        mod=o.modifiers.new('Skin','ARMATURE');mod.object=rig;return o
    waist=.185 if name=='nova' else .21;shoulder=.245 if name=='nova' else .27
    rings=[(0,0,.62,.20,.14),(0,0,.73,waist,.14),(0,0,.86,waist*.91,.15),(0,0,1.04,shoulder,.18),(0,0,1.18,shoulder,.15),(0,0,1.29,.12,.105)]
    loft('Continuous protective jacket',rings,accent,[[('spine',1)]]*len(rings))
    p('spine','Utility belt',(0,0,.72),(.43,.31,.075),carbon if 'carbon' in globals() else steel)
    p('spine','Back utility harness',(0,.17,1.03),(.30,.09,.38),fabric)
    for side,t in ((-1,'L'),(1,'R')):
        x=side*.135
        rings=[(x,0,.67,.12,.13),(x,0,.55,.105,.12),(x,-.018,.36,.078,.09),(x,-.02,.30,.078,.09),(x,0,.13,.073,.085),(x,0,.08,.075,.09)]
        loft('Continuous fitted cargo trousers '+t,rings,fabric,[[('thigh'+t,1)],[('thigh'+t,1)],[('thigh'+t,.55),('shin'+t,.45)],[('thigh'+t,.25),('shin'+t,.75)],[('shin'+t,1)],[('shin'+t,1)]])
        p('shin'+t,'Boot upper',(x,0,.16),(.17,.21,.23),fabric)
        p('shin'+t,'Boot toe',(x,-.075,.075),(.19,.31,.13),steel)
        p('shin'+t,'Boot sole',(x,-.07,.025),(.20,.33,.045),black)
        a=side*.285
        rings=[(a,0,1.24,.09,.10),(a,0,1.17,.095,.105),(a,-.04,1.04,.074,.08),(a,-.13,.97,.072,.077),(a,-.24,.93,.067,.067),(a,-.30,.92,.058,.06)]
        loft('Continuous sleeve '+t,rings,accent,[[('upper'+t,1)],[('upper'+t,1)],[('upper'+t,.6),('lower'+t,.4)],[('lower'+t,1)],[('lower'+t,1)],[('lower'+t,1)]])
        p('lower'+t,'Glove palm',(a,-.35,.93),(.12,.12,.10),fabric)
        for k in range(4):p('lower'+t,'Glove digit',(a+(k-1.5)*.025,-.405,.93),(.024,.075,.035),fabric,'ellipsoid')
        p('spine','Pouch',(side*.17,.14,.83),(.12,.10,.17),fabric)
    p('head','Neck',(0,0,1.34),(.13,.14,.17),warm,'ellipsoid')
    rings=[(0,0,1.33,.075,.075),(0,-.015,1.39,.105,.105),(0,-.01,1.48,.145,.12),(0,0,1.58,.15,.13),(0,.015,1.67,.12,.1),(0,.02,1.70,.055,.05)]
    loft('Sculpted head silhouette',rings,warm,[[('head',1)]]*len(rings))
    p('head','Nose',(0,-.128,1.49),(.055,.058,.065),warm,'ellipsoid')
    p('head','Mouth',(0,-.112,1.43),(.075,.018,.018),tan,'ellipsoid')
    for side in (-1,1):
        p('head','Ear',(side*.148,0,1.48),(.055,.065,.10),warm,'ellipsoid')
        p('head','Eye white',(side*.061,-.113,1.54),(.068,.025,.033),ivory,'ellipsoid')
        p('head','Iris',(side*.061,-.127,1.54),(.028,.014,.026),navy,'ellipsoid')
        p('head','Brow',(side*.061,-.12,1.575),(.07,.018,.018),hair,'ellipsoid')
    hc=hair if name=='kai' else copper
    p('head','Hair base',(0,.035,1.65),(.32,.28,.18),hc,'ellipsoid')
    for i in range(6):p('head','Sweep lock',((i-2.5)*.045,-.025,1.70+math.cos(i*.5)*.035),(.085,.18,.08),hc,'ellipsoid')
    if name=='nova':p('head','Tied ponytail',(0,.16,1.52),(.11,.12,.29),hc,'ellipsoid')
    # The independent weapon system supplies the firearm, so no baked rifle geometry.
def weapon(name):
    sizes={'pistol':(.12,.32,.13,1),'reinforced-pistol':(.15,.43,.16,1),'dual-pistol':(.22,.40,.15,2),'triple-pistol':(.32,.45,.16,3),'smg':(.20,.58,.20,1),'assault':(.22,.76,.22,1),'railgun':(.25,.95,.24,1),'minigun':(.30,.82,.30,3),'plasma':(.30,.8,.32,1)}
    w,l,h,count=sizes[name]
    shape('Receiver',(0,0,0),(w,l,h),steel)
    shape('Grip',(0,.07,-h*.65),(.10,.15,.22),navy)
    shape('Energy core',(0,0,h*.53),(w*.65,l*.32,.055),ion,'ellipsoid')
    shape('Cooling rail',(0,-l*.18,h*.5),(w*.9,l*.32,.06),silver)
    for i in range(count):
        x=(i-(count-1)/2)*.09
        shape('Barrel',(x,-l*.62,0),(.055,l*.45,.055),silver)
        shape('Muzzle',(x,-l*.85,0),(.08,.09,.08),navy)
        bpy.ops.object.empty_add(type='PLAIN_AXES',location=(x,-l*.91,0));bpy.context.object.name='muzzle-'+str(i)
    if l>.5:shape('Stock',(0,l*.6,0),(.13,.26,.15),navy)
for name in ['kai','nova']:
    reset();human(name);export(name)
for name in ['pistol','reinforced-pistol','dual-pistol','triple-pistol','smg','assault','railgun','minigun','plasma']:
    reset();weapon(name);export('weapon-'+name)
(ROOT/'assets/v091-model-inventory.json').write_text(json.dumps(inventory,indent=2))

