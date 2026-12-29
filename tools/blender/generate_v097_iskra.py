import bpy, math, json
from pathlib import Path
from mathutils import Vector
src=Path(__file__).with_name('generate_pilot_locomotion.py')
exec(compile(src.read_text(encoding='utf-8-sig').split("for name in ('kai', 'nova'):")[0],str(src),'exec'))
MODELS=ROOT/'assets/models'
PREVIEWS=ROOT/'artifacts/v0.9.7/model-previews'
PREVIEWS.mkdir(parents=True,exist_ok=True)
inventory=[]
graphite=material('ISKRA · graphite composite',(.045,.055,.07),.65,.3)
edge=material('ISKRA · brushed nickel',(.46,.51,.55),.86,.24)
panel=material('ISKRA · armored graphite',(.12,.14,.17),.7,.34)
white=material('Ceramic enamel',(.72,.76,.8),.25,.36)
rubber=material('Dark elastomer',(.017,.022,.031),0,.76)
def luminous(name,color,strength):
 m=material(name,color,.24,.25);p=m.node_tree.nodes['Principled BSDF'];p.inputs['Emission Color'].default_value=(*color,1);p.inputs['Emission Strength'].default_value=strength;return m
amber=luminous('ISKRA · amber warning',(1,.24,.006),4)
core=luminous('ISKRA · optical core',(1,.62,.045),6)
blueglow=luminous('Shield cyan',(.015,.8,1),3)
orangeglow=luminous('Weapon amber',(1,.38,.015),3)
def mesh(name,verts,faces,mat,smooth=False):
 data=bpy.data.meshes.new(name);data.from_pydata(verts,[],faces);data.update();o=bpy.data.objects.new(name,data);bpy.context.collection.objects.link(o);o.data.materials.append(mat)
 for p in data.polygons:p.use_smooth=smooth
 return o
def bevel(o,width=.015,segments=2):
 bpy.context.view_layer.objects.active=o;m=o.modifiers.new('Machined bevel','BEVEL');m.width=width;m.segments=segments;bpy.ops.object.modifier_apply(modifier=m.name)
def ring(name,x,y,z,profile,mat,n=32):
 verts=[(x+r*math.cos(i*math.tau/n),y+r*math.sin(i*math.tau/n),z+h) for r,h in profile for i in range(n)]
 faces=[(j*n+i,j*n+(i+1)%n,((j+1)%len(profile))*n+(i+1)%n,((j+1)%len(profile))*n+i) for j in range(len(profile)) for i in range(n)]
 return mesh(name,verts,faces,mat,True)
def bulb(name,loc,dimensions,mat):
 bpy.ops.mesh.primitive_uv_sphere_add(segments=32,ring_count=20,location=loc);o=bpy.context.object;o.name=name;o.scale=tuple(v/2 for v in dimensions);bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);o.data.materials.append(mat)
 for p in o.data.polygons:p.use_smooth=True
 return o
def cylinder(name,loc,r,depth,mat,n=32):
 bpy.ops.mesh.primitive_cylinder_add(vertices=n,radius=r,depth=depth,location=loc);o=bpy.context.object;o.name=name;o.data.materials.append(mat);bevel(o,min(.012,r*.15))
 for p in o.data.polygons:p.use_smooth=len(p.vertices)==4
 return o
def line(name,points,radius,mat,closed=False):
 c=bpy.data.curves.new(name,'CURVE');c.dimensions='3D';c.resolution_u=1;c.bevel_depth=radius;c.bevel_resolution=2
 sp=c.splines.new('POLY');sp.points.add(len(points)-1)
 for p,co in zip(sp.points,points):p.co=(*co,1)
 sp.use_cyclic_u=closed;o=bpy.data.objects.new(name,c);bpy.context.collection.objects.link(o);o.data.materials.append(mat);bpy.ops.object.select_all(action='DESELECT');bpy.context.view_layer.objects.active=o;o.select_set(True);bpy.ops.object.convert(target='MESH');o.select_set(False);return o
def iskra(armored=False,lod=0):
 n=[40,24,16][lod];size=1.35 if armored else 1
 sections=[(-.47,.10,.045,.02),(-.35,.24,.15,.025),(-.10,.28,.19,.05),(.22,.23,.17,.06),(.40,.12,.08,.04)]
 verts=[]
 for y,w,h,base in sections:
  for x,z in [(-w,-h*.55),(-w,-h*.1),(-w*.68,h*.66),(0,h), (w*.68,h*.66),(w,-h*.1),(w,-h*.55),(0,-h*.8)]:
   verts.append((x,y,z+base))
 faces=[tuple(reversed(range(8))),tuple(range((len(sections)-1)*8,len(sections)*8))]+[(j*8+i,j*8+(i+1)%8,(j+1)*8+(i+1)%8,(j+1)*8+i) for j in range(len(sections)-1) for i in range(8)]
 hull=mesh('Layered faceted monocoque',verts,faces,graphite);bevel(hull,.026)
 for sx in (-1,1):
  stripe=mesh('Ceramic racing stripe',[(sx*.065,y,z+h) for y,w,h,z in sections[1:-1]]+[(sx*.11,y,z+h-.012) for y,w,h,z in reversed(sections[1:-1])],[tuple(range(6))],white)
  for sy in (-1,1):
   x=sx*.5;y=sy*.35
   arm=shape('Tapered rotor arm',(sx*.30,sy*.20,0),(.46,.21,.115),panel,'box',.027);arm.rotation_euler.z=math.atan2(sy*.30,sx*.50)
   ring('Machined duct',x,y,0,[(.315,-.075),(.335,-.045),(.335,.064),(.32,.09),(.275,.09),(.265,.07),(.265,-.05),(.28,-.075)],graphite,n)
   ring('Polished inlet lip',x,y,0,[(.335,.055),(.342,.075),(.332,.096),(.278,.096),(.270,.082),(.278,.069)],edge,n)
   ring('Inner turbine lining',x,y,0,[(.263,-.05),(.269,-.05),(.269,.065),(.263,.065)],edge,n)
   ring('Orange engine light',x,y,-.035,[(.337,-.016),(.339,-.016),(.339,.016),(.337,.016)],amber,n)
   cylinder('Brushless rotor hub',(x,y,.025),.067,.105,edge,n)
   # A single curved rotor mesh uses its local origin as the exact spin pivot.
   rv=[];rf=[]
   for k in range(4):
    a=k*math.tau/4
    local=[(.045,-.025,.045),(.12,-.055,.046),(.245,-.065,.038),(.255,.002,.014),(.14,.032,.02),(.045,.026,.032)]
    off=len(rv)
    for vx,vy,vz in local:rv.append((vx*math.cos(a)-vy*math.sin(a),vx*math.sin(a)+vy*math.cos(a),vz))
    rf.append(tuple(range(off,off+6)))
   rotor=mesh('Rotor_'+str(sx)+'_'+str(sy),rv,rf,panel,True);rotor.location=(x,y,.018)
   m=rotor.modifiers.new('Twisted blade thickness','SOLIDIFY');m.thickness=.018;bpy.context.view_layer.objects.active=rotor;bpy.ops.object.modifier_apply(modifier=m.name)
   for f in (1,9,17,25):
    rotor.rotation_euler.z=(f-1)*math.tau/24;rotor.keyframe_insert(data_path='rotation_euler',frame=f)
   action=rotor.animation_data.action;action.name='Rotor spin '+rotor.name
   track=rotor.animation_data.nla_tracks.new();track.name='Rotor spin';track.strips.new(action.name,1,action);rotor.animation_data.action=None
   if lod==0:
    for i in range(6):
     a=i*math.tau/6;cylinder('Duct fastener',(x+.305*math.cos(a),y+.305*math.sin(a),.101),.012,.011,edge,12)
 for name,r,depth,mat,yy in [('Optics housing',.158,.085,graphite,-.436),('Optical retainer',.132,.045,edge,-.489),('Sensor glass',.111,.05,amber,-.516),('Focal lens',.056,.03,core,-.547)]:
  o=cylinder(name,(0,yy,.02),r,depth,mat,n);o.rotation_euler.x=math.pi/2
 bulb('Convex optical surface',(0,-.55,.02),(.155,.055,.155),amber)
 for sx in (-1,1):
  for k in range(3 if lod==0 else 1):shape('Cooling aperture',(sx*.235,.02+k*.07,.04),(.025,.045,.095),rubber,'box',.006)
  shape('Cheek light',(sx*.13,-.39,-.07),(.07,.08,.032),amber,'box',.012)
 if armored:
  for sx in (-1,1):
   a=shape('Reinforced cheek armor',(sx*.19,-.12,.08),(.20,.46,.17),edge,'box',.029);a.rotation_euler.z=sx*.19
  shape('Dorsal armor plate',(0,.05,.22),(.40,.50,.08),panel,'box',.023)
 for o in bpy.context.scene.objects:
  if o.type=='MESH':o.scale*=size;o.location*=size
def capsule(glow=blueglow):
 n=48
 for z in (.12,1.93):
  ring('Machined endcap',0,0,z,[(.0,-.10),(.45,-.10),(.50,-.07),(.50,.07),(.455,.12),(.0,.12)],edge,n)
  ring('Protective outer rim',0,0,z,[(.49,-.06),(.515,-.03),(.515,.04),(.495,.065)],graphite,n)
  ring('Power gasket',0,0,z+(.11 if z<1 else -.11),[(.39,-.018),(.438,-.018),(.438,.018),(.39,.018)],glow,n)
 glassmat=material('Capsule transparent coated glass',(.22,.64,.74),.03,.12);glassmat.node_tree.nodes['Principled BSDF'].inputs['Alpha'].default_value=.17;glassmat.diffuse_color=(.22,.64,.74,.17)
 ring('Reinforced glass',0,0,0,[(.43,.24),(.445,.24),(.445,1.81),(.43,1.81)],glassmat,n)
 for k in range(8):
  a=k*math.tau/8
  for z in (.1,1.93):cylinder('Machined fastener',(.47*math.cos(a),.47*math.sin(a),z+.11),.014,.017,graphite,12)
def icon(kind):
 if kind=='shield':
  points=[(-.32,0,.26),(-.16,0,.30),(0,0,.39),(.16,0,.30),(.32,0,.26),(.30,0,-.09),(.19,0,-.25),(0,0,-.38),(-.19,0,-.25),(-.30,0,-.09)]
  line('Shield hologram',points,.023,blueglow,True)
 elif kind=='rate':
  line('Lightning hologram',[(-.10,0,.4),(.23,0,.4),(.04,0,.06),(.27,0,.06),(-.15,0,-.4),(-.01,0,-.07),(-.27,0,-.07)],.023,orangeglow,True)
 else:
  for z in (-.18,.18):
   p=[(-.34,0,.09),(.34,0,.09),(.34,0,-.025),(-.06,0,-.025),(-.15,0,-.17),(-.29,0,-.17),(-.22,0,-.025),(-.34,0,-.025)]
   line('Pistol hologram',[(x,y,h+z) for x,y,h in p],.017,orangeglow,True)
def export_asset(name,preview=True,angle=(2.7,-3.6,2.1),target=(0,0,.4),ortho=2.3):
 bpy.ops.export_scene.gltf(filepath=str(MODELS/(name+'.glb')),export_format='GLB',export_animations=True,export_animation_mode='NLA_TRACKS')
 tri=0
 for o in bpy.context.scene.objects:
  if o.type=='MESH':o.data.calc_loop_triangles();tri+=len(o.data.loop_triangles)
 inventory.append({'name':name,'triangles':tri,'bytes':(MODELS/(name+'.glb')).stat().st_size})
 if not preview:return
 scene=bpy.context.scene;bpy.ops.object.camera_add(location=angle);cam=bpy.context.object;cam.rotation_euler=(Vector(target)-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.type='ORTHO';cam.data.ortho_scale=ortho;scene.camera=cam
 for pos,power,size,color in [((3,-4,5),850,4,(1,.82,.65)),((-3,2,4),650,3,(.52,.72,1))]:
  bpy.ops.object.light_add(type='AREA',location=pos);o=bpy.context.object;o.data.energy=power;o.data.shape='DISK';o.data.size=size;o.data.color=color;o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
 scene.render.engine='CYCLES';scene.cycles.samples=12;scene.render.resolution_x=720;scene.render.resolution_y=720;scene.render.resolution_percentage=100;scene.world.color=(.10,.13,.18);scene.render.filepath=str(PREVIEWS/(name+'.png'));bpy.ops.render.render(write_still=True)
for armored in (False,True):
 for lod in range(3):
  reset();iskra(armored,lod);name='iskra-armored' if armored else 'iskra';export_asset(name+('' if lod==0 else '-lod'+str(lod)),lod==0,ortho=3.0 if armored else 2.3,target=(0,0,.04))
reset();capsule();export_asset('wawel-capsule',True,angle=(3,-4,2.9),target=(0,0,1.02),ortho=2.6)
reset();capsule(orangeglow);export_asset('wawel-capsule-weapon',False)
for kind in ('shield','rate','double'):
 reset();icon(kind);export_asset('wawel-icon-'+kind,False)
(ROOT/'assets/v097-iskra-inventory.json').write_text(json.dumps(inventory,indent=2))
