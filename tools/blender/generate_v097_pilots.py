import bpy, math, json, random
from pathlib import Path
from mathutils import Vector
src=Path(__file__).with_name('generate_pilot_locomotion.py')
exec(compile(src.read_text(encoding='utf-8-sig').split("for name in ('kai', 'nova'):")[0],str(src),'exec'))
MODELS=ROOT/'assets/models'
PREVIEWS=ROOT/'artifacts/v0.9.7/model-previews'
PREVIEWS.mkdir(parents=True,exist_ok=True)
inventory=[]
suit=material('Woven charcoal pilot suit',(.035,.045,.055),.02,.76)
plate=material('Ceramic composite armor',(.62,.65,.66),.25,.4)
edge=material('Charcoal structural trim',(.028,.035,.045),.45,.45)
webbing=material('Warm slate harness',(.12,.125,.13),.04,.82)
polish_white=material('Polish flag white',(.9,.9,.88),0,.8)
polish_red=material('Polish flag red',(.67,.022,.035),0,.76)
skin_kai=material('Kai warm skin',(.54,.30,.19),0,.56)
skin_nova=material('Nova complexion',(.68,.40,.28),0,.55)
lip=material('Natural lip tone',(.37,.13,.10),0,.58)
eye_white=material('Eye porcelain',(.75,.72,.68),0,.34)
iris_kai=material('Kai brown iris',(.10,.055,.025),0,.28)
iris_nova=material('Nova green iris',(.17,.30,.115),0,.24)
darkhair=material('Kai chestnut hair',(.048,.025,.017),0,.43)
auburn=material('Nova copper hair',(.32,.08,.032),0,.42)
darkhair_lit=material('Kai hair highlight',(.095,.052,.025),0,.46)
auburn_lit=material('Nova auburn highlights',(.46,.13,.04),0,.44)
def skin_part(o,rig,bone):
 o.parent=rig;g=o.vertex_groups.new(name=bone);g.add(list(range(len(o.data.vertices))),1,'REPLACE')
 mod=o.modifiers.new('Skin','ARMATURE');mod.object=rig;return o
def mesh(name,verts,faces,mat,rig,bone):
 d=bpy.data.meshes.new(name);d.from_pydata(verts,[],faces);d.update();o=bpy.data.objects.new(name,d);bpy.context.collection.objects.link(o);o.data.materials.append(mat)
 for p in d.polygons:p.use_smooth=True
 return skin_part(o,rig,bone)
def panel(rig,bone,name,center,outline,depth,mat):
 x,y,z=center;n=len(outline)
 v=[(x+u,y+dy,z+w) for dy in (-depth/2,depth/2) for u,w in outline]
 f=[tuple(reversed(range(n))),tuple(range(n,n*2))]+[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)]
 o=mesh(name,v,f,mat,rig,bone)
 bevel=o.modifiers.new('Soft chamfered armor edges','BEVEL');bevel.width=.009;bevel.segments=2
 return o
def curve_tube(rig,bone,name,points,radii,mat,segments=8):
 # Each tapered cross section is perpendicular to the local path.
 verts=[];faces=[]
 for i,(p,r) in enumerate(zip(points,radii)):
  p=Vector(p);t=Vector(points[min(i+1,len(points)-1)])-Vector(points[max(0,i-1)]);t.normalize()
  side=t.cross(Vector((0,0,1)))
  if side.length<.05:side=t.cross(Vector((1,0,0)))
  side.normalize();up=t.cross(side).normalized()
  for j in range(segments):
   a=j*math.tau/segments;verts.append(tuple(p+r*(side*math.cos(a)+up*math.sin(a))))
 for i in range(len(points)-1):
  for j in range(segments):faces.append((i*segments+j,i*segments+(j+1)%segments,(i+1)*segments+(j+1)%segments,(i+1)*segments+j))
 faces.append(tuple(reversed(range(segments))));faces.append(tuple(range((len(points)-1)*segments,len(points)*segments)))
 return mesh(name,verts,faces,mat,rig,bone)
def face(rig,name,high):
 # CC0 MakeHuman HM08 anatomy, crop only the head and neck; retain actual facial topology.
 src=ROOT/'assets/source/cc0/makehuman-base.obj'
 verts=[];faces=[];group=''
 for l in src.read_text().splitlines():
  if l.startswith('v '):verts.append(tuple(float(v) for v in l.split()[1:4]))
  elif l.startswith('g '):group=l[2:].strip()
  elif l.startswith('f ') and group=='body':
   idx=tuple(int(v.split('/')[0])-1 for v in l.split()[1:])
   if all(verts[i][1]>=5.76 for i in idx):faces.append(idx)
 used=sorted({i for f in faces for i in f});index={i:k for k,i in enumerate(used)}
 def transform(v):
  x,y,z=v
  narrow=.93 if name=='nova' else 1
  jaw=1-.10*max(0,1-abs(y-6.55)/.6) if name=='nova' else 1
  return (x*.125*narrow*jaw,-(z-.55)*.12,1.285+(y-5.75)*.15)
 mat=skin_kai if name=='kai' else skin_nova
 o=mesh('CC0-derived anatomical face and neck',[transform(verts[i]) for i in used],[tuple(index[i] for i in f) for f in faces],mat,rig,'head')
 colors=o.data.color_attributes.new(name='Skin microtone',type='BYTE_COLOR',domain='POINT')
 rng=random.Random(82 if name=='kai' else 83)
 for i,v in enumerate(o.data.vertices):
  x,y,z=v.co
  blush=math.exp(-((abs(x)-.055)/.055)**2-((z-1.54)/.046)**2)*max(0,min(1,-y/.13))
  tint=.97+rng.random()*.025
  colors.data[i].color=(tint,min(1,tint-.10*blush),min(1,tint-.14*blush),1)
 if high:
  sub=o.modifiers.new('Facial subdivision','SUBSURF');sub.levels=1;sub.render_levels=1
 def p(label,loc,dims,m):
  o=shape(label,loc,dims,m,'ellipsoid');return skin_part(o,rig,'head')
 for side in (-1,1):
  x,y,z=transform((side*.30775,7.28415,1.24535))
  p('Anatomical eyeball',(x,y,z),(.032,.032,.032),eye_white)
  p('Iris',(x,y-.015,z),(.014,.006,.014),iris_kai if name=='kai' else iris_nova)
  p('Pupil',(x,y-.019,z),(.007,.003,.008),edge)
  curve_tube(rig,'head','Swept brow',[(x-.025,y-.018,z+.035),(x,y-.026,z+.044),(x+.025,y-.017,z+.035)],[.002,.003,.002],darkhair if name=='kai' else auburn,6)
def hair_style(rig,name,high):
 base=darkhair if name=='kai' else auburn;light=darkhair_lit if name=='kai' else auburn_lit
 o=shape('Sculpted scalp hair',(0,.025,1.615),(.245,.23,.145),base,'ellipsoid');skin_part(o,rig,'head')
 rng=random.Random(107 if name=='kai' else 108)
 count=22 if high else 12
 for i in range(count):
  x=-.105+.21*i/max(1,count-1);d=1-abs(x)/.14;h=1.65+.025*d+rng.random()*.015
  points=[(x,-.065+rng.uniform(-.027,.023),1.636+.020*d),(x-.018,-.078,h),(x+.026,-.015,h+.016),(x+.045,.045,h-.012),(x+.035,.085,1.627)]
  curve_tube(rig,'head','Swept tapered hair lock',points,[.006,.015,.017,.014,.002],light if i%5==0 else base,8 if high else 6)
 if name=='nova':
  for i in range(15 if high else 8):
   a=i*math.tau/(15 if high else 8);x=math.cos(a)*.045;y=math.sin(a)*.05
   points=[(x,.099+y,1.67),(x*.9,.18+y,1.65),(x*1.25,.23+y,1.56),(x*1.5+.035,.24+y,1.44),(x*.5+.07,.17+y*.5,1.33)]
   curve_tube(rig,'head','Layered ponytail strand',points,[.021,.038,.034,.02,.004],light if i%4==0 else base,8)
  p=shape('Ponytail clasp',(0,.13,1.67),(.13,.14,.045),edge,'ellipsoid');skin_part(p,rig,'head')
def suit_details(rig,name,high):
 accent=teal if name=='kai' else violet
 def p(bone,label,loc,dims,mat,k='box'):
  return skin_part(shape(label,loc,dims,mat,k,bevel=.008),rig,bone)
 for o in bpy.context.scene.objects:
  if o.type=='MESH' and o.name.startswith(('Continuous protective jacket','Continuous sleeve')):
   o.data.materials.clear();o.data.materials.append(suit)
 for side,t in ((-1,'L'),(1,'R')):
  # Layered shaped armor plates rather than box shoulders.
  x=side*.27
  outline=[(-.11,-.06),(-.08,.085),(.03,.13),(.15,.06),(.13,-.08),(.03,-.12)]
  shape_outline=[(u*side*.78,v*.82) for u,v in outline]
  panel(rig,'upper'+t,'Ceramic shoulder shield',(x,-.025,1.205),shape_outline,.105,plate)
  panel(rig,'upper'+t,'Inset shoulder seam',(x,-.106,1.205),[(u*.7,v*.7) for u,v in shape_outline],.012,edge)
  p('upper'+t,'National patch backing',(side*.29,-.121,1.19),(.084,.014,.056),edge)
  p('upper'+t,'Polish flag white',(side*.29,-.130,1.204),(.072,.012,.023),polish_white)
  p('upper'+t,'Polish flag red',(side*.29,-.130,1.181),(.072,.012,.023),polish_red)
  panel(rig,'lower'+t,'Ceramic forearm panel',(side*.285,-.13,.955),[(-.075,-.075),(-.075,.055),(-.045,.085),(.075,.06),(.065,-.075)],.12,plate)
  p('spine','Cloth shoulder harness',(side*.145,-.191,1.046),(.044,.018,.36),webbing)
  p('spine','Harness buckle',(side*.145,-.213,1.00),(.06,.018,.06),plate)
  p('spine','Back harness',(side*.13,.184,1.045),(.035,.018,.40),webbing)
  curve_tube(rig,'spine','Colored torso piping',[(side*.17,-.16,.77),(side*.19,-.17,.92),(side*.23,-.15,1.08),(side*.2,-.12,1.22)],[.006]*4,accent)
  curve_tube(rig,'spine','Back piping',[(side*.15,.15,.78),(side*.17,.18,1.0),(side*.22,.15,1.19)],[.006]*3,accent)
  curve_tube(rig,'thigh'+t,'Tactical leg piping',[(side*.23,.01,.64),(side*.21,.01,.49),(side*.20,.01,.36)],[.009]*3,accent)
  p('thigh'+t,'Cargo pouch',(side*.214,.035,.52),(.095,.14,.155),webbing)
  p('shin'+t,'Knee inset',(side*.135,-.081,.32),(.126,.046,.112),plate)
  p('shin'+t,'Boot colored clasp',(side*.135,-.102,.14),(.115,.015,.025),accent)
 # Layered chest and belt equipment attached to the existing torso rig.
 for sign in (-1,1):
  panel(rig,'spine','Tactical chest plate',(sign*.095,-.177,1.10),[(-.075,-.09),(-.095,.055),(-.06,.105),(.065,.085),(.09,.025),(.06,-.085)],.042,plate)
  panel(rig,'spine','Segmented lower vest',(sign*.085,-.174,.94),[(-.066,-.045),(-.076,.042),(.065,.065),(.074,-.04)],.032,edge)
  p('spine','Equipment belt utility pouch',(sign*.14,-.138,.735),(.075,.07,.092),webbing)
 p('spine','Standing collar',(0,0,1.28),(.25,.22,.07),edge,'ellipsoid')
 p('spine','Collar luminous accent',(0,-.125,1.275),(.038,.022,.045),accent)
 p('spine','Belt clasp',(0,-.165,.72),(.09,.025,.055),plate)
 # Original heraldic dragon relief, made as a recognizable small winged silhouette.
 paths=[[(0,.16,1.12),(.04,.18,1.16),(.055,.185,1.21),(.02,.185,1.236),(-.035,.18,1.223),(-.025,.18,1.20),(.015,.18,1.194),(.03,.18,1.16),(-.04,.18,1.105)],
        [(.012,.182,1.16),(-.09,.18,1.22),(-.06,.18,1.15),(-.10,.178,1.11),(-.02,.18,1.13),(.03,.18,1.105)]]
 for path in paths:curve_tube(rig,'spine','Original dragon back insignia',path,[.006]*len(path),white if 'white' in globals() else polish_white,6)
def make_pilot(name,high):
 human(name);rig=next(o for o in bpy.context.scene.objects if o.type=='ARMATURE')
 for o in list(bpy.context.scene.objects):
  if o.type=='MESH' and o.name.startswith(('Sculpted head','Nose','Mouth','Ear','Eye white','Iris','Brow','Hair base','Sweep lock','Tied ponytail')):
   bpy.data.objects.remove(o,do_unlink=True)
 face(rig,name,high);hair_style(rig,name,high);suit_details(rig,name,high)
 articulate_feet(rig);replace_gait(rig)
 if high:
  # Fixed pistol held near the right hand, part of the presentation rig.
  previous=set(bpy.context.scene.objects);weapon('pistol')
  for o in set(bpy.context.scene.objects)-previous:
   if o.type=='MESH':
    o.scale*=.68;o.location*=.68;o.location+=Vector((.285,-.41,.94));skin_part(o,rig,'lowerR')
   elif o.type=='EMPTY':bpy.data.objects.remove(o,do_unlink=True)
  for o in bpy.context.scene.objects:
   if o.type=='MESH' and o.name.startswith('Continuous'):
    mod=o.modifiers.new('Smooth fabric form','SUBSURF');mod.levels=1;mod.render_levels=1
def export_v097(name,high):
 # Bake non-skin geometry modifiers, then combine the many material-matched parts into one skinned mesh.
 meshes=[o for o in bpy.context.scene.objects if o.type=='MESH']
 bpy.ops.object.select_all(action='DESELECT')
 for o in meshes:
  bpy.context.view_layer.objects.active=o;o.select_set(True)
  for mod in list(o.modifiers):
   if mod.type=='ARMATURE':continue
   while o.modifiers.find(mod.name)>0:bpy.ops.object.modifier_move_up(modifier=mod.name)
   bpy.ops.object.modifier_apply(modifier=mod.name)
  o.select_set(False)
 for o in meshes:o.select_set(True)
 bpy.context.view_layer.objects.active=meshes[0]
 bpy.ops.object.join()
 bpy.ops.export_scene.gltf(filepath=str(MODELS/(name+'.glb')),export_format='GLB',export_animations=True,export_animation_mode='NLA_TRACKS')
 tri=0
 for o in bpy.context.scene.objects:
  if o.type=='MESH':o.data.calc_loop_triangles();tri+=len(o.data.loop_triangles)
 inventory.append({'name':name,'triangles':tri,'bytes':(MODELS/(name+'.glb')).stat().st_size,'clips':['Idle','Run','Shoot','Attack','Hit','Death','Recruit']})
 if not high:return
 scene=bpy.context.scene
 bpy.ops.object.camera_add(location=(1.75,-4,1.68));cam=bpy.context.object;cam.rotation_euler=(Vector((0,0,1.19))-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.type='ORTHO';cam.data.ortho_scale=1.27;scene.camera=cam
 for pos,power,size,color in [((2,-4,4),450,2,(1,.82,.62)),((-3,2,3),380,2,(.55,.72,1)),((0,-2,2),90,3,(1,1,1))]:
  bpy.ops.object.light_add(type='AREA',location=pos);o=bpy.context.object;o.data.energy=power;o.data.size=size;o.data.color=color;o.rotation_euler=(Vector((0,0,1.2))-o.location).to_track_quat('-Z','Y').to_euler()
 scene.render.engine='CYCLES';scene.cycles.samples=16;scene.render.resolution_x=720;scene.render.resolution_y=900;scene.render.resolution_percentage=100;scene.world.color=(.10,.13,.18);scene.render.filepath=str(PREVIEWS/(name+'.png'));bpy.ops.render.render(write_still=True)
for name in ('kai','nova'):
 for high in (False,True):
  reset();make_pilot(name,high);export_v097(name+'-v097'+('-preview' if high else ''),high)
(ROOT/'assets/v097-pilot-inventory.json').write_text(json.dumps(inventory,indent=2))
