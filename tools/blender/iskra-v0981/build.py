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
def duct(s,rear):
    x=s*(.555 if not rear else .495)
    y=.357 if rear else -.291
    z=.138 if rear else .005
    r=.269 if rear else .287
    body.rod((.09*s,0,.03),(x,y,z),.082,iron,6,.062)
    if level<2:
        body.rod((.09*s,0,.079),(x,y,z+.04),.038,steel,5,.029)
    p=[(r-.028,-.071,iron),(r,-.045,iron),(r,.04,edge),(r-.012,.062,silver),(r-.033,.062,dark),(r-.04,.038,iron),(r-.04,-.055,dark),(r-.028,-.071,iron)]
    if level==2:p=[(r,-.061,iron),(r,.061,silver),(r-.04,.061,dark),(r-.04,-.061,iron),(r,-.061,iron)]
    body.rim(x,y,z,p,[32,18,10][level])
    if not level:
        body.rim(x,y,z,[(r+.001,-.031,black),(r+.001,.023,dark)],8,False,-1.99,.84)
        body.rim(x,y,z,[(r-.039,.041,brass),(r-.039,.05,brass)],28)
    led.rim(x,y,z,[(r+.004,-.016,orange),(r+.004,.01,orange)],5,False,-1.86,.58)
    body.rod((x,y,z-.058),(x,y,z+.055),.052,steel,10,.044)
    if level<2:
        body.rod((x,y,z+.055),(x,y,z+.064),.033,black,8)
        blades=Mesh()
        for i in range(3):
            a=i*m.tau/3+rear*.52
            def pt(u,v,w):return (m.cos(a)*u-m.sin(a)*v,m.sin(a)*u+m.cos(a)*v,w)
            blades.part([pt(u,v,w) for w in [-.006,.006] for u,v in [(.02,-.021),(r-.059,-.075),(r-.046,-.016),(.04,.023)]],[(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],iron)
        blades.emit('Rotor_'+('R' if s>0 else 'L')+('Back' if rear else 'Front'),metal,(x,y,z))
    else:
        body.rod((x,y,z-.01),(x,y,z),r-.042,black,10)
def gun(x,z,tag):
    body.rod((x,-.15,z),(x,-.43,z),.066,iron,10,.058)
    body.rod((x,-.43,z),(x,-.46,z),.06,steel,10,.047)
    led.rod((x,-.46,z),(x,-.465,z),.032,orange,10)
    marker('Laser_'+tag,(x,-.467,z))
def create():
    n=[16,12,8][level]
    hull([(-.418,.139,.144,0,steel),(-.32,.196,.199,.014,iron),(-.13,.207,.216,.022,edge),(.26,.177,.176,.052,iron),(.452,.124,.119,.052,dark),(.452,0,0,.052,dark)],n)
    for s in [-1,1]:
        duct(s,False);duct(s,True)
        body.box(s*.037,.056,.237,.036,.38,.008,ivory,-.023)
        body.box(s*.037,-.216,.223,.036,.187,.008,ivory,.13)
        if level<2:
            for j in range(4):
                body.box(s*.141,-.185+j*.043,.17,.041,.018,.02,black,.05)
            for j in range(3):
                body.box(s*.167,-.354,-.046+j*.04,.013,.047,.015,brass,.2)
        if boss:
            body.rod((s*.115,.33,.13),(s*.204,.511,.327),.073,iron,5,.022)
            body.rod((s*.204,.511,.327),(s*.211,.524,.343),.022,red,5,.019)
            body.rod((s*.175,-.36,-.012),(s*.205,.205,.048),.086,red,6,.074)
            body.rod((s*.157,-.197,.02),(s*.211,-.246,-.15),.062,steel,6)
            gun(s*.21,-.155,'R' if s>0 else 'L')
            body.rod((s*.021,-.389,.142),(s*.181,-.373,.1),.033,red,5,.044)
    if not boss:
        body.box(0,-.254,-.176,.108,.125,.139,iron)
        gun(0,-.218,'C')
    q=[(.14,0,dark),(.143,.018,steel),(.124,.035,black),(.108,.036,brass),(.092,.044,dark),(.085,.041,dark)]
    body.rim(0,-.418,0,q,n*2,True)
    led.rim(0,-.418,0,[(.085,.041,orange),(.071,.061,orange),(.04,.071,amber)],n,True)
    core.rod((0,-.487,0),(0,-.492,0),.041,ivory,n)
    marker('Eye',(0,-.492,0))
    if boss:
        for i in range(4):
            body.rim(0,-.418,0,[(.149,.043,red),(.123,.044,red)],6,True,i*m.pi/2+.1,1.37)
    body.emit('Hull',metal);led.emit('Signal',light);core.emit('Lens',hot)
black='0F1119';dark='161821';iron='303441';edge='555D70';steel='727987';silver='C3CCDD';brass='BC723D';orange='FF730A';red='AF3721';ivory='F4EED6'
metal=material('Graphite');light=material('Amber',(1,.115,.002,1));hot=material('EyeCore',(1,.63,.1,1))
for boss in [False,True]:
    scale=1.95 if boss else 1
    for level in range(3):
        b.ops.object.select_all(action='SELECT');b.ops.object.delete()
        body,led,core=Mesh(),Mesh(),Mesh()
        create()
        name='iskra'+('-armored' if boss else '')+('-lod'+str(level) if level else '')
        b.ops.export_scene.gltf(filepath=str(root/'models'/(name+'.glb')),export_yup=True,export_texcoords=False,export_animations=False,export_vertex_color='ACTIVE')
