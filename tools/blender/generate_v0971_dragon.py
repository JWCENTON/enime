import bpy, math, json
from pathlib import Path
from mathutils import Vector
src=Path(__file__).with_name('generate.py')
exec(compile(src.read_text(encoding='utf-8-sig').split("for name in ['soldier','zombie','heavy-mutant','assault-rifle'")[0],str(src),'exec'))
reset()
bronze=material('Weathered dark bronze',(.12,.22,.16),.72,.5)
patina=material('Raised oxidized bronze',(.24,.34,.23),.65,.53)
stone=material('Limestone plinth',(.36,.34,.28),0,.92)
def organic(name,points,radii,mat,n=12):
 verts=[];faces=[]
 for i,(p,r) in enumerate(zip(points,radii)):
  p=Vector(p);t=(Vector(points[min(i+1,len(points)-1)])-Vector(points[max(0,i-1)])).normalized()
  u=t.cross(Vector((0,0,1)));u=u.normalized() if u.length>.01 else Vector((1,0,0));v=t.cross(u).normalized()
  verts.extend([tuple(p+r*(math.cos(k*math.tau/n)*u+math.sin(k*math.tau/n)*v)) for k in range(n)])
 for i in range(len(points)-1):
  faces.extend([(i*n+k,i*n+(k+1)%n,(i+1)*n+(k+1)%n,(i+1)*n+k) for k in range(n)])
 faces.extend([tuple(reversed(range(n))),tuple(range((len(points)-1)*n,len(points)*n))])
 m=bpy.data.meshes.new(name);m.from_pydata(verts,[],faces);m.update();o=bpy.data.objects.new(name,m);bpy.context.collection.objects.link(o);o.data.materials.append(mat)
 for p in m.polygons:p.use_smooth=True
 return o
def body(name,loc,dimensions,mat):return shape(name,loc,dimensions,mat,'ellipsoid')
bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=3,radius=1,location=(0,0,.24))
rock=bpy.context.object;rock.name='Eroded limestone boulder';rock.scale=(.83,.72,.28);rock.data.materials.append(stone)
for v in rock.data.vertices:
 p=v.co;factor=1+.12*math.sin(p.x*11+p.z*8)*math.cos(p.y*9);v.co*=factor
organic('Sinuous body',[(0,.18,.52),(0,.1,.76),(0,.03,1.15),(0,-.04,1.58),(0,-.06,1.93),(0,-.17,2.25),(0,-.26,2.52)],[.24,.34,.35,.26,.23,.20,.16],bronze)
organic('Coiling tail',[(0,.24,.68),(0,.68,.44),(.25,.97,.45),(.7,1.0,.62),(.95,.74,.91),(1.05,.5,1.0)],[.29,.21,.15,.1,.055,.006],bronze)
body('Dragon head',(0,-.36,2.55),(.39,.54,.35),bronze)
organic('Angular muzzle',[(0,-.48,2.55),(0,-.73,2.57),(0,-.87,2.58)],[.17,.12,.08],bronze)
organic('Open lower jaw',[(0,-.42,2.42),(0,-.68,2.38),(0,-.82,2.44)],[.12,.08,.04],patina)
for sign in [-1,1]:
 organic('Sculpted hind leg',[(sign*.19,.12,1.08),(sign*.38,-.04,.80),(sign*.40,.12,.54),(sign*.43,-.13,.45)],[.24,.18,.12,.105],bronze)
 for k in [-1,0,1]:
  organic('Talons',[(sign*.43+k*.055,-.13,.45),(sign*.43+k*.082,-.30,.42),(sign*.43+k*.095,-.37,.39)],[.05,.027,.005],patina,8)
 organic('Forelimb',[(sign*.20,-.06,1.71),(sign*.42,-.19,1.38),(sign*.46,-.46,1.52),(sign*.44,-.58,1.64)],[.13,.09,.07,.045],bronze)
 for k in [-1,0,1]:
  organic('Fore talons',[(sign*.44+k*.035,-.58,1.64),(sign*.44+k*.048,-.71,1.72)],[.025,.002],patina,8)
 organic('Crown horn',[(sign*.13,-.24,2.67),(sign*.22,-.12,2.83),(sign*.27,-.04,3.04)],[.08,.04,.002],patina,10)
 body('Eye ridge',(sign*.15,-.49,2.62),(.10,.12,.065),patina)
 rib=[(sign*.15,.1,1.69),(sign*.71,.18,2.20),(sign*1.17,.22,2.04),(sign*.91,.38,1.46),(sign*.62,.34,1.6),(sign*.23,.2,1.34)]
 organic('Wing spars',rib,[.09,.07,.04,.03,.045,.02],bronze,8)
 # Faceted membrane held by multiple distinct rib paths.
 m=bpy.data.meshes.new('Wing membrane');m.from_pydata(rib,[],[(0,1,2),(0,2,3),(0,3,4),(0,4,5)]);m.update();o=bpy.data.objects.new('Cast bronze wing',m);bpy.context.collection.objects.link(o);o.data.materials.append(patina);mod=o.modifiers.new('Metal thickness','SOLIDIFY');mod.thickness=.035
for i in range(6):
 z=.92+i*.24;organic('Spine relief',[(0,.24,z),(0,.43,z+.105),(0,.18,z+.19)],[.075,.008,.035],patina,8)
for side in (-1,1):
 for i in range(5):
  y=-.52-i*.058
  organic('Cast bronze teeth',[(side*.075,y,2.50),(side*.071,y,2.455)],[.018,.002],patina,7)
 for i in range(7):
  z=1.03+i*.17
  organic('Raised neck scale',[(side*.15,.03,z),(side*.24,.07,z+.07),(side*.16,.12,z+.14)],[.047,.042,.005],patina,8)
bpy.ops.export_scene.gltf(filepath=str(MODELS/'smok-v0971.glb'),export_format='GLB')
print('Original dragon exported')
