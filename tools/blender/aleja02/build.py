"""Run blender --background --factory-startup --python build.py"""
import bpy as b, math as m, os
from mathutils import Vector
from pathlib import Path
root=Path(__file__).resolve().parents[3]/'assets'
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
scale=1
def save(name):
    b.ops.export_scene.gltf(filepath=str(root/'models'/(name+'.glb')),export_format='GLB',export_animations=False,export_yup=True)
    b.ops.object.select_all(action='SELECT');b.ops.object.delete()
steel=material('Baltic titanium')
light=material('Plasma',(1,.16,.012,1))
ice=material('Ion rail',(.015,.68,.94,1))
silver='C5D2DC';gold='FFB33D';dark='142131';gun='34485C';blue='1EE0FE'
def panel(mesh,pts,z,h,c):
    n=len(pts)
    mesh.part([(x,y,k)for k in (z-h/2,z+h/2) for x,y in pts],[list(reversed(range(n))),list(range(n,n*2))]+[(i,(i+1)%n,n+(i+1)%n,n+i)for i in range(n)],c)
def badge(name,fn):
    mesh=Mesh()
    def line(x,z,X,Z,r=.045):mesh.rod((x,0,1.08+z),(X,0,1.08+Z),r,silver,8)
    fn(line,mesh)
    mesh.emit('Symbol',steel);save('aleja-'+name)
def shield(l,q):
    pts=[(0,.35),(.3,.23),(.24,-.14),(0,-.36),(-.24,-.14),(-.3,.23),(0,.35)]
    for a,c in zip(pts,pts[1:]):l(*a,*c)
    l(0,-.17,0,.18,.028)
def plate(l,q):
    for s in [-1,1]:
        l(.055*s,.21,.23*s,.32,.073);l(.23*s,.32,.34*s,.15,.06)
        for z in [.07,-.08,-.23]:l(.04*s,z-.04,.25*s,z+.02,.05)
def twin(l,q):
    for z in [-.13,.16]:
        l(-.27,z,.27,z,.061);l(-.19,z,-.23,z-.17,.057)
def speed(l,q):
    for dx in [-.21,0,.21]:
        l(dx-.07,-.22,dx+.085,0);l(dx+.085,0,dx-.07,.22)
def bolt(l,q):
    l(.12,.32,-.13,-.01,.066);l(-.13,-.01,.12,.02,.061);l(.12,.02,-.12,-.32,.066)
def heal(l,q):
    q.box(0,0,1.08,.56,.11,.17,silver);q.box(0,0,1.08,.17,.12,.56,silver)
for n,fn in [('shield',shield),('armor',plate),('twin',twin),('power',bolt),('rate',speed),('repair',heal)]:badge(n,fn)
for name,length,num in [('pistol',.32,1),('reinforced-pistol',.43,1),('dual-pistol',.4,2),('triple-pistol',.45,3)]:
    q=Mesh();e=Mesh();marker('Grip',(0,0,0))
    q.box(0,0,0,.067,.088,.2,dark,-.23)
    q.box(0,-.054,.095,.105,.27,.11,gun)
    q.box(0,-.044,.15,.097,.285,.027,silver)
    q.box(0,.062,.18,.079,.04,.044,dark)
    for s in [-1,1]:
        e.box(.054*s,-.072,.097,.008,.105,.023,blue)
        for k in range(3):q.box(.054*s,.036-k*.022,.11,.01,.012,.05,gold,.3)
    if length>.35:q.box(0,-.184,.05,.12,.12,.05,gold)
    for k in range(num):
        x=(k-(num-1)/2)*.077
        q.rod((x,-.12,.1),(x,-length,.1),.043,dark,10)
        q.rod((x,-length+.105,.1),(x,-length+.034,.1),.052,silver,10)
        e.rod((x,-length+.034,.1),(x,-length+.018,.1),.045,blue,10)
        marker('muzzle-'+str(k),(x,-length-.002,.1))
    q.emit('Slide',steel);e.emit('Cells',ice);save('aleja-weapon-'+name)
for lod,n in enumerate([24,14,9]):
    q=Mesh();e=Mesh();f=Mesh()
    q.rod((0,-.55,0),(0,.47,.02),.272,dark,n,.16)
    q.rod((0,.4,.02),(0,.95,.16),.15,gun,n,.017)
    q.rim(0,-.52,0,[(.28,0,gun),(.24,.101,silver),(.18,.12,dark),(.13,.12,gold),(.11,.14,dark)],n,True)
    e.rod((0,-.655,0),(0,-.685,0),.116,amber,n,.083)
    for s in [-1,1]:
        def wing(pts,z,h,c,o=q):
            panel(o,[(x*s,y)for x,y in pts[::s]],z,h,c)
        wing([(.11,-.36),(.44,-.22),(1.39,.68),(.42,.33),(.12,.16)],.025,.105,gun)
        wing([(.17,-.28),(.42,-.19),(1.22,.55),(.41,.18)],.095,.055,silver)
        wing([(.25,-.2),(.41,-.14),(1.11,.48),(.47,.1)],.135,.018,dark)
        wing([(.22,-.33),(.44,-.23),(1.36,.63),(.44,-.14)],.095,.04,gold)
        wing([(.18,.18),(.39,.17),(.67,.89),(.27,.53)],.08,.055,gun)
        wing([(.23,.27),(.32,.23),(.58,.78),(.34,.49)],.114,.011,blue,f)
        x=.84*s
        q.rim(x,.06,.02,[(.37,-.10,dark),(.4,.055,gun),(.36,.14,silver),(.30,.14,gun),(.292,-.1,dark),(.37,-.10,dark)],n)
        e.rim(x,.06,.02,[(.39,.09,gold),(.378,.114,gold)],n)
        q.rod((x,.06,-.05),(x,.06,.14),.106,gun,n,.06)
        f.rod((x,.06,.14),(x,.06,.16),.054,blue,n)
        if lod<2:
            rotor=Mesh()
            for k in range(6):
                a=k*m.pi/3;rotor.rod((0,0,0),(.29*m.cos(a),.29*m.sin(a),0),.04,dark,4,.02)
            rotor.emit('Rotor_'+str(s),steel,(x,.06,.059))
        q.rod((.19*s,.15,0),(.29*s,-.39,-.21),.09,gun,8,.068)
        q.rod((.29*s,-.33,-.21),(.29*s,-.625,-.21),.085,dark,10,.065)
        e.rod((.29*s,-.625,-.21),(.29*s,-.648,-.21),.061,amber,10)
        if lod==0:
            for i in range(4):q.box(s*(.19+.016*i),-.29+.088*i,.193,.058,.042,.042,gold)
            q.rod((.15*s,.02,.16),(.27*s,.42,.42),.037,silver,7,.009)
    q.emit('Zadlo',steel);e.emit('Optics',light);f.emit('Ion',ice)
    save('aleja-zadlo'+('' if not lod else '-lod'+str(lod)))
