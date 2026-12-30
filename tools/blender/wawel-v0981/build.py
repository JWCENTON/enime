"""Run blender --background --factory-startup --python build.py"""
import bpy as b, math as m, os
from mathutils import Vector
from pathlib import Path
root=Path(__file__).resolve().parent
b.ops.wm.read_factory_settings(use_empty=True)
sc=b.context.scene
iron='203343'; dark='11202C'; edge='455966'; gold='C88A46'; bronze='956038'; wood='9A4829'; amber='FFCA66'
def rgb(h):
    return tuple((int(h[i:i+2],16)/255)**2.2 for i in [0,2,4])+(1,)
class Mesh:
    def __init__(self):
        self.v=[];self.f=[];self.colors=[]
    def part(self,v,f,color):
        index=len(self.v)
        self.v.extend(v)
        self.colors.extend([rgb(color)]*len(v))
        self.f.extend([[i+index for i in face] for face in f])
    def box(self,x,y,z,w,d,h,col,angle=0):
        c,s=m.cos(angle),m.sin(angle)
        self.part([(x+i*w/2,y+j*d*c/2-k*h*s/2,z+j*d*s/2+k*h*c/2) for i in [-1,1] for j in [-1,1] for k in [-1,1]],[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)],col)
    def rod(self,a,b,r,c,n=8,end=None):
        A,B=Vector(a),Vector(b)
        w=(B-A).normalized()
        u=w.cross(Vector((0,0,1)) if abs(w.z)<.95 else Vector((1,0,0))).normalized()
        v=w.cross(u)
        ring=[u*m.cos(i*m.tau/n)+v*m.sin(i*m.tau/n) for i in range(n)]
        self.part([p+t*rad for p,rad in [(A,r),(B,end if end is not None else r)] for t in ring],[list(reversed(range(n))),list(range(n,2*n))]+[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)],c)
    def emit(self,name,mat,pos=(0,0,0)):
        geo=b.data.meshes.new(name)
        geo.from_pydata([Vector(p)*scale for p in self.v],[],self.f)
        colors=geo.color_attributes.new(name='Color',type='BYTE_COLOR',domain='POINT')
        for d,c in zip(colors.data,self.colors):d.color=c
        obj=b.data.objects.new(name,geo)
        sc.collection.objects.link(obj)
        geo.materials.append(mat)
        obj.location=Vector(pos)*scale
    def rim(self,x,y,z,profile,n,face=False,start=0,arc=m.tau):
        def xyz(i,r,h):
            a=start+arc*i/n
            u,v=r*m.cos(a),r*m.sin(a)
            return (x+u,y-h,z+v) if face else (x+u,y+v,z+h)
        for (r,h,c),(R,H,_) in zip(profile,profile[1:]):
            vertices=[xyz(i,d,t) for d,t in [(r,h),(R,H)] for i in range(n+1)]
            self.part(vertices,[(i,i+1,i+n+2,i+n+1) for i in range(n)],c)
def material(name,emission=None):
    a=b.data.materials.new(name);a.use_nodes=True
    n=a.node_tree.nodes;bs=n.get('Principled BSDF')
    attr=n.new('ShaderNodeVertexColor');attr.layer_name='Color'
    a.node_tree.links.new(attr.outputs[0],bs.inputs['Base Color'])
    bs.inputs['Metallic'].default_value=.68 if not emission else .15
    bs.inputs['Roughness'].default_value=.34
    if emission:
        bs.inputs['Emission Color'].default_value=emission
        bs.inputs['Emission Strength'].default_value=3.0
    return a
def marker(name,pos):
    o=b.data.objects.new(name,None);sc.collection.objects.link(o);o.location=Vector(pos)*scale
def hull(rows,n):
    for (y,r,h,z,c),(Y,R,H,Z,_) in zip(rows,rows[1:]):
        def loop(y,r,h,z):
            return [(r*m.sin((i+.5)*m.tau/n),y,z+h*m.cos((i+.5)*m.tau/n)) for i in range(n)]
        body.part(loop(y,r,h,z)+loop(Y,R,H,Z),[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)],c)
import random
rng=random.Random(44)
scale=1
metal=material('Stone');bs=metal.node_tree.nodes.get('Principled BSDF');bs.inputs['Metallic'].default_value=0;bs.inputs['Roughness'].default_value=.82
stone='CBC0AB';cap='E3D8C1';base='978C82';red='AF5439';tile='B45233';shadow='492E2C';glass='294355';green='527963'
def save(name):
    global g
    g.emit(name,metal)
    b.ops.export_scene.gltf(filepath=str(root/'models'/(name+'.glb')),export_yup=True,export_texcoords=False,export_animations=False,export_vertex_color='ACTIVE')
    b.ops.object.select_all(action='SELECT');b.ops.object.delete();g=Mesh()
g=Mesh()
for z,w,h,c in [(.1,.34,.2,base),(.24,.31,.08,stone),(.847,.32,.11,stone),(.944,.4,.084,cap)]:
    g.box(0,0,z,2.4,w,h,c)
for i in range(8):
    x=-1.05+i*.3
    for z,w,h,c in [(.31,.185,.07,base),(.39,.125,.11,stone),(.5,.152,.12,stone),(.64,.099,.2,stone),(.759,.158,.067,cap)]:
        g.box(x,0,z,w,w,h,c)
save('wisla-balustrade-240')
for z,w,h,c in [(.08,.51,.16,base),(.525,.414,.75,stone),(.923,.465,.06,base),(1,.54,.10,cap)]:
    g.box(0,0,z,w,w,h,c)
save('wisla-post')
for i in range(4):
    for j in range(8):
        g.box(-1.5+i,-1.75+j*.5,-.05,.994,.494,.1,rng.choice(['C7B7A0','CEBEA9','C3B39F','CAB8A1']))
save('promenade-4x4')
for z,d,h,c in [(2.5,.85,5,red),(.36,1.04,.72,base),(.77,1.09,.12,stone),(4.86,.94,.18,'89412E'),(5.05,1,.21,cap)]:
    g.box(0,0,z,6,d,h,c)
for x in [-2,0,2]:
    g.box(x,-.44,3.8,.15,.06,.6,shadow)
    g.box(x,-.49,3.46,.27,.15,.08,stone)
for i in range(45):
    x=rng.uniform(-2.87,2.87);z=.94+.13*rng.randrange(29)
    if abs(x-round(x/2)*2)>.22:g.box(x,-.436,z,.24,.026,.09,rng.choice(['99422C','BC6041']))
save('wawel-wall-6m')
for a,z,r,R,c in [(0,.75,3.15,3.13,base),(.75,1,3.2,3.2,stone),(1,8.5,3.04,2.93,red),(8.5,8.75,3.05,3.05,stone),(8.75,10,3.04,3.04,'9C442F'),(10,10.22,3.28,3.28,shadow),(10.22,14.61,3.45,.07,tile),(14.6,15.51,.091,.044,dark)]:
    g.rod((0,0,a),(0,0,z),r,c,24,R)
for i in range(24):
    a=i*m.tau/24
    def at(r,z):return r*m.sin(a),-r*m.cos(a),z
    g.rod(at(3.43,10.23),at(.06,14.61),.043,'813626',5,.016)
    if i%2==0:
        g.rod(at(3.03,9.04),at(3.03,9.61),.112,shadow,6)
        g.rod(at(2.983,5.25),at(2.98,5.99),.098,shadow,6)
save('wawel-round-tower')
g.box(0,0,4.7,8,4,9.4,'E1C597')
for z in [.38,3.5,6.42,9.3]:
    g.box(0,0,z,8,4.2,.17,cap)
for side in [-1,1]:
    g.box(0,side*1.07,10.51,8,3.14,.19,tile,-side*.802)
    for i in range(4):
        x=-3+2*i
        for z in [2,4.96,7.88]:
            g.box(x,side*2.03,z,1.09,.106,1.93,cap)
            g.box(x,side*2.1,z,.8,.06,1.72,glass)
            g.box(x,side*2.14,z,.06,.08,1.72,base)
            g.box(x,side*2.14,z+.26,.84,.08,.063,base)
            g.box(x,side*2.11,z-.98,1.2,.27,.11,stone)
g.part([(x,y,z) for x in [-4,4] for y,z in [(-2,9.38),(2,9.38),(0,11.56)]],[(0,2,1),(3,4,5)],'E1C597')
save('wawel-gallery-8m')
for z,w,h,c in [(6,3.6,12,'DFC69F'),(11.9,3.92,.33,cap),(9,3.85,.22,cap)]:
    g.box(0,0,z,w,w,h,c)
for s in [-1,1]:
    for x in [-.6,.6]:
        g.box(x,s*1.81,10.54,.56,.11,1.76,glass)
        g.box(s*1.81,x,10.54,.11,.56,1.76,glass)
for z,Z,r,R in [(12,13,2.62,1.03),(13,14,1.03,1.51),(14,15.26,1.51,.58),(15.26,16.67,.66,.66),(16.67,17.2,.97,.45),(17.2,18.75,.45,.04)]:
    g.rod((0,0,z),(0,0,Z),r,green,8,R)
g.rod((0,0,18.71),(0,0,19.1),.124,gold,8)
save('wawel-spire')
for j in range(2):
    g.rod((0,0,0),(.09,0,3.75),.19,'624333',8,.07)
    for i in range(11 if not j else 5):
        a=i*2.4;x,y=1.03*m.cos(a),1.03*m.sin(a);z=3.12+i*(.55 if j else .22)
        g.rod((0,0,2.1+i*.15),(x,y,z),.066,'624333',5,.018)
        b.ops.mesh.primitive_ico_sphere_add(subdivisions=2 if not j else 1)
        o=b.context.object
        verts=[(x+v.co.x*1.53,y+v.co.y*1.39,z+v.co.z*1.39) for v in o.data.vertices]
        for face in o.data.polygons:
            col=rng.choice(['638643','7D9741','517633'] if face.normal.z>.15 else ['355B38','486532','3B5D2F'])
            g.part([verts[k] for k in face.vertices],[(0,1,2)],col)
        b.data.objects.remove(o,do_unlink=True)
    save('linden'+('-low' if j else ''))
# Horizontal water patch. Orient local +Z toward the river, -Z toward shore.
g.part([(-6,-12,0),(6,-12,0),(6,0,0),(-6,0,0)],[(0,1,2,3)],'32738D')
for i in range(160):
    x=rng.uniform(-5.4,5.4);y=rng.uniform(-11.9,-.1)
    w=rng.uniform(.09,.55);h=rng.uniform(.01,.06)
    g.part([(x-w,y,.012),(x,y-h,.012),(x+w,y,.012),(x,y+h,.012)],[(0,1,2,3)],rng.choice(['49899E','3D809B','508EA4','2C6782']))
save('wisla-water-12m')
