"""Original Wawel architecture from OSM footprints and NMT heights."""
import bpy, bmesh, math, json, xml.etree.ElementTree as ET
from pathlib import Path
from mathutils import Vector
from mathutils.geometry import tessellate_polygon
src=Path(__file__).with_name('generate.py')
exec(compile(src.read_text(encoding='utf-8-sig').split("for name in ['soldier','zombie','heavy-mutant','assault-rifle'")[0],str(src),'exec'))
data=json.loads((ROOT/'assets/world/krakow/sector.json').read_text(encoding='utf8'))
terrain=json.loads((ROOT/'assets/world/krakow/wawel-terrain.json').read_text())
angle=math.radians((19.93210-19)*math.sin(math.radians(50.05265)));c=math.cos(angle);s=math.sin(angle)
def elev(x,z):
 e=terrain['origin'][0]-c*z+s*x;n=terrain['origin'][1]-s*z-c*x
 ix=max(0,min(terrain['width']-1,round((e-terrain['west'])/terrain['stepX'])));iy=max(0,min(terrain['height']-1,round((terrain['north']-n)/terrain['stepY'])))
 return terrain['values'][iy*terrain['width']+ix]
def xyz(x,z,y):return (x+80.32,-(z+54.55),y)
reset()
brick=material('Wawel fired brick',(.47,.21,.13),0,.87)
limestone=material('Wawel warm limestone',(.68,.58,.43),0,.93)
tiles=material('Wawel red tile',(.42,.12,.065),0,.82)
patina=material('Patinated copper',(.13,.29,.21),.55,.6)
glass=material('Deep historic window',(.05,.075,.09),.2,.65)
def textured(mat,name):
 tree=mat.node_tree;bs=tree.nodes['Principled BSDF']
 for suffix,inp in [('Diffuse','Base Color'),('Rough','Roughness'),('nor_gl','Normal')]:
  image=tree.nodes.new('ShaderNodeTexImage');image.image=bpy.data.images.load(str(ROOT/'assets/textures/v097'/f'{name}-{suffix}.jpg'),check_existing=True)
  if suffix!='Diffuse':image.image.colorspace_settings.name='Non-Color'
  if suffix=='nor_gl':
   normal=tree.nodes.new('ShaderNodeNormalMap');normal.inputs['Strength'].default_value=.55;tree.links.new(image.outputs['Color'],normal.inputs['Color']);tree.links.new(normal.outputs['Normal'],bs.inputs[inp])
  else:tree.links.new(image.outputs['Color'],bs.inputs[inp])
textured(brick,'brick_wall_006')
textured(tiles,'brick_wall_006')
# Original tile tint; the licensed masonry normal and roughness retain surface relief.
bs=tiles.node_tree.nodes['Principled BSDF']; diffuse=bs.inputs['Base Color'].links[0].from_socket
color=tiles.node_tree.nodes.new('ShaderNodeMixRGB');color.blend_type='MULTIPLY';color.inputs[0].default_value=1;color.inputs[2].default_value=(.85,.44,.28,1);tiles.node_tree.links.new(diffuse,color.inputs[1]);tiles.node_tree.links.new(color.outputs[0],bs.inputs['Base Color'])
def mesh(name,verts,faces,mat):
 m=bpy.data.meshes.new(name);m.from_pydata(verts,[],faces);m.update();o=bpy.data.objects.new(name,m);bpy.context.collection.objects.link(o);o.data.materials.append(mat)
 bm=bmesh.new();bm.from_mesh(m);bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces));bm.to_mesh(m);bm.free();m.update()
 uv=m.uv_layers.new(name='SurfaceUV')
 for p in m.polygons:
  axis=p.normal;horizontal=abs(axis.z)>.7
  for i in p.loop_indices:
   v=m.vertices[m.loops[i].vertex_index].co
   uv.data[i].uv=(v.x/2.5,v.y/2.5) if horizontal else ((v.x if abs(axis.y)>abs(axis.x) else v.y)/2.5,v.z/2.5)
 return o
def slab(name,pts,base,h,mat):
 n=len(pts);verts=[xyz(x,z,base+y) for y in (0,h) for x,z in pts];faces=[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)]
 faces.append(tuple(range(n,n*2)));return mesh(name,verts,faces,mat)
def roof(name,pts,base,h,mat,tower=False):
 """A continuous gable over each exact footprint; tower roofs use a polygonal hip."""
 cx=sum(p[0] for p in pts)/len(pts);cz=sum(p[1] for p in pts)/len(pts);n=len(pts)
 verts=[];faces=[]
 if tower:
  verts=[xyz(x,z,base) for x,z in pts]+[xyz(cx,cz,base+h)]
  faces=[(i,(i+1)%n,n) for i in range(n)]
 else:
  # Select the longest facade as the ridge direction. Clip each footprint triangle at the ridge.
  a,b=max(zip(pts,pts[1:]+pts[:1]),key=lambda edge:math.dist(*edge))
  dx=b[0]-a[0];dz=b[1]-a[1];length=max(.001,math.hypot(dx,dz));nx=-dz/length;nz=dx/length
  projections=[p[0]*nx+p[1]*nz for p in pts];mid=(min(projections)+max(projections))/2
  half=max(.1,(max(projections)-min(projections))/2)
  def side(p):return p[0]*nx+p[1]*nz-mid
  def clip(poly,sign):
   result=[]
   for a,b in zip(poly,poly[1:]+poly[:1]):
    da=side(a)*sign;db=side(b)*sign
    if da>=0:result.append(a)
    if (da>=0)!=(db>=0):
     t=da/(da-db);result.append((a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t))
   return result
  planar=[Vector((x,z,0)) for x,z in pts]
  for tri in tessellate_polygon([planar]):
   poly=[(planar[p].x,planar[p].y) if isinstance(p,int) else (p.x,p.y) for p in tri]
   for sign in (-1,1):
    part=clip(poly,sign)
    if len(part)<3:continue
    k=len(verts);verts.extend([xyz(x,z,base+h*(1-min(1,abs(side((x,z)))/half))) for x,z in part])
    faces.extend([(k,k+i,k+i+1) for i in range(1,len(part)-1)])
  # Close the facade beneath the two sloped roof planes along every outer edge.
  gable_verts=[];gable_faces=[]
  def roof_height(p):return base+h*(1-min(1,abs(side(p))/half))
  for a,b in zip(pts,pts[1:]+pts[:1]):
   da=side(a);db=side(b);segments=[a,b]
   if da*db<0:
    t=da/(da-db);segments.insert(1,(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t))
   for left,right in zip(segments,segments[1:]):
    if max(roof_height(left),roof_height(right))<=base+.001:continue
    k=len(gable_verts);gable_verts.extend([xyz(*left,base),xyz(*right,base),xyz(*right,roof_height(right)),xyz(*left,roof_height(left))]);gable_faces.append((k,k+1,k+2,k+3))
  if gable_faces:mesh('Historic enclosed gables',gable_verts,gable_faces,limestone)
 return mesh(name,verts,faces,mat)
details={}
def detail_box(label,loc,dims,mat,rot):
 verts,faces=details.setdefault(mat,([],[]));k=len(verts);c=math.cos(rot);s=math.sin(rot)
 for x,y,z in [(-1,-1,-1),(1,-1,-1),(1,1,-1),(-1,1,-1),(-1,-1,1),(1,-1,1),(1,1,1),(-1,1,1)]:
  a=x*dims[0]/2;b=y*dims[1]/2;verts.append((loc[0]+a*c-b*s,loc[1]+a*s+b*c,loc[2]+z*dims[2]/2))
 faces.extend(tuple(k+i for i in f) for f in [(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)])
selected=[]
for b in data['buildings']:
 pts=b['points'][:-1];n=len(pts)
 if n<3:continue
 cx=sum(p[0] for p in pts)/n;cz=sum(p[1] for p in pts)/n;base=elev(cx,cz);name=b['name'];h=b['height']
 if not ((-275<cx<0 and -355<cz<-88 and base>20) or name in ('Baszta Złodziejska','Baszta Sandomierska','Baszta Senatorska')):continue
 # Preserve traversable gate collision/rendering from the baseline.
 if b['id'] in ('295376289','85151350'):continue
 selected.append(b['id']);tower='Baszta' in name or 'Wieża' in name
 if 'Zygmuntowska' in name:h=35
 slab(name or b['id'],pts,base-1,h+1,brick if tower else limestone)
 slab('Stone cornice',pts,base+h-.30,.36,limestone)
 slab('Limestone foundation',pts,base-1,1.8,limestone)
 if tower: slab('Tower string course',pts,base+h*.72,.22,limestone)
 roof('Historic roof',pts,base+h, min(8,max(2,math.sqrt(n)*1.5)),patina if 'Wieża' in name else tiles,tower)
 for i in range(n):
  a,bp=pts[i],pts[(i+1)%n];length=math.dist(a,bp)
  if length<3:continue
  count=min(18,max(2,int(length/2.8)))
  for floor in range(1,min(11,int(h/3))):
   if tower and floor<3:continue
   for j in range(1,count):
    t=j/count;x=a[0]+(bp[0]-a[0])*t;z=a[1]+(bp[1]-a[1])*t;loc=xyz(x,z,base+floor*3)
    detail_box('Carved sill',loc,(.81,.20,.16),limestone,math.atan2(-(bp[1]-a[1]),bp[0]-a[0]))
    rotation=math.atan2(-(bp[1]-a[1]),bp[0]-a[0])
    detail_box('Window lintel',(loc[0],loc[1],loc[2]+1.42),(.91,.25,.19),limestone,rotation)
    for side in (-1,1):
     detail_box('Cut stone reveal',(loc[0]+side*.37*math.cos(rotation),loc[1]+side*.37*math.sin(rotation),loc[2]+.72),(.15,.23,1.32),limestone,rotation)
    detail_box('Recessed historic window',(loc[0],loc[1],loc[2]+.71),(.62,.20,1.3),glass,rotation)
# Retaining walls are sourced only from mapped OSM wall centerlines on the castle hill.
tree=ET.parse(ROOT/'assets/world/krakow/osm-source.osm').getroot()
nodes={n.attrib['id']:(-(float(n.attrib['lat'])-50.05265)*111195,-(float(n.attrib['lon'])-19.93210)*111195*math.cos(math.radians(50.05265))) for n in tree.findall('node')}
wall_count=0
for way in tree.findall('way'):
 tags={t.attrib['k']:t.attrib['v'] for t in way.findall('tag')}
 if tags.get('barrier') not in ('wall','retaining_wall') and tags.get('historic')!='citywalls':continue
 pts=[nodes.get(n.attrib['ref']) for n in way.findall('nd')]
 for a,b in zip(pts,pts[1:]):
  if not a or not b:continue
  x=(a[0]+b[0])/2;z=(a[1]+b[1])/2
  if not (-275<x<5 and -360<z<-90 and elev(x,z)>15):continue
  length=math.dist(a,b);h=3.0
  try:h=max(1,min(9,float(tags.get('height',3))))
  except ValueError:pass
  if length<.1:continue
  loc=xyz(x,z,elev(x,z)+h/2);rot=math.atan2(-(b[1]-a[1]),b[0]-a[0])
  for label,dims,mat,dz in [('Mapped brick curtain wall',(length+.08,.8,h),brick,0),('Wall limestone coping',(length+.12,.94,.18),limestone,h/2)]:
   detail_box(label,(loc[0],loc[1],loc[2]+dz),dims,mat,rot)
  wall_count+=1
for mat,(verts,faces) in details.items():mesh('Batched facade details',verts,faces,mat)
# Bake modifiers and join by material for affordable scene submission.
for mat in (brick,limestone,tiles,patina,glass):
 meshes=[o for o in bpy.context.scene.objects if o.type=='MESH' and o.data.materials and o.data.materials[0]==mat]
 if not meshes:continue
 bpy.ops.object.select_all(action='DESELECT')
 for o in meshes:
  bpy.context.view_layer.objects.active=o;o.select_set(True)
  for mod in list(o.modifiers):bpy.ops.object.modifier_apply(modifier=mod.name)
  o.select_set(False)
 for o in meshes:o.select_set(True)
 bpy.context.view_layer.objects.active=meshes[0];bpy.ops.object.join()
bpy.ops.export_scene.gltf(filepath=str(MODELS/'wawel-v0971.glb'),export_format='GLB')
(ROOT/'assets/world/krakow/wawel-v0971-buildings.json').write_text(json.dumps(selected,indent=2))
print('Mapped building IDs',selected,'wall segments',wall_count)

