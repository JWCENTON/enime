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
    def lathe(self,x,z,rings,n=8,y=0):
        for (h,r,col),(h2,r2,_) in zip(rings,rings[1:]):
            self.rod((x,y,z+h),(x,y,z+h2),r,col,n,r2)
    def export(self,name,loc):
        mesh=b.data.meshes.new(name)
        mesh.from_pydata(self.v,[],self.f)
        colors=mesh.color_attributes.new(name='Color',type='BYTE_COLOR',domain='POINT')
        for d,c in zip(colors.data,self.colors):d.color=c
        obj=b.data.objects.new(name,mesh)
        sc.collection.objects.link(obj)
        mesh.materials.append(mat)
        b.ops.object.select_all(action='DESELECT')
        obj.select_set(True);b.context.view_layer.objects.active=obj
        b.ops.export_scene.gltf(filepath=str(root/(name+'.glb')),use_selection=True,export_yup=True,export_texcoords=False,export_animations=False,export_materials='EXPORT',export_vertex_color='ACTIVE')
        obj.location=loc
        return obj
def material(name,alpha=1,glow=0):
    a=b.data.materials.new(name);a.use_nodes=True
    n=a.node_tree.nodes;bs=n.get('Principled BSDF')
    attr=n.new('ShaderNodeVertexColor');attr.layer_name='Color'
    a.node_tree.links.new(attr.outputs[0],bs.inputs['Base Color'])
    bs.inputs['Metallic'].default_value=.44 if alpha==1 else 0
    bs.inputs['Roughness'].default_value=.31
    bs.inputs['Alpha'].default_value=alpha
    if glow:
        a.node_tree.links.new(attr.outputs[0],bs.inputs['Emission Color'])
        bs.inputs['Emission Strength'].default_value=glow
    if alpha<1:a.surface_render_method='BLENDED';a.use_backface_culling=True
    return a
mat=material('Titanium')
steel='859BA8';cyan='39F5FF';white='D2FFFF';orange='FF962B'
body=Mesh()
for z,sign in [(0,1),(1.72,-1)]:
    for h,k,r,R,col in [(0,.05,.435,.48,dark),(.05,.13,.48,.48,iron),(.13,.175,.48,.43,steel),(.175,.21,.43,.43,dark),(.21,.235,.43,.41,cyan),(.235,.26,.41,.39,iron)]:
        body.rod((0,0,z+sign*h),(0,0,z+sign*k),r,col,16,R)
    for i in range(8):
        t=i*m.pi/4
        def pos(a,h,r):return (m.sin(a)*r,-m.cos(a)*r,z+sign*h)
        body.rod(pos(t-.21,.086,.467),pos(t+.21,.086,.467),.044,edge,5)
        body.rod(pos(t-.13,.086,.505),pos(t+.13,.086,.505),.017,orange if i%2 else cyan,5)
for i in [-1,1]:
    body.box(.386*i,0,.86,.06,.085,1.3,edge)
    for z in [.315,1.405]:body.box(.406*i,0,z,.075,.16,.22,iron)
body.export('shell',(0,0,0))
mat=material('Tint',.22)
glass=Mesh()
def polar(t,h,r=.39):return (r*m.sin(t),-r*m.cos(t),h)
for j in range(32):
    t=j*m.tau/32;u=t+m.tau/32
    glass.part([polar(t,.245),polar(u,.245),polar(u,1.475),polar(t,1.475)],[(0,1,2,3)],'37CFE6')
glass.export('glass',(0,0,0))
mat=material('Light',1,1.4)
for kind in ['shield','burst','double']:
    icon=Mesh()
    def stroke(points,r=.023,col=cyan,y=-.025):
        vs=[(x,y,.86+z) for x,z in points]
        for a,bp in zip(vs,vs[1:]):icon.rod(a,bp,r,col,6)
    if kind=='shield':
        stroke([(0,.3),(.25,.2),(.215,-.09),(.15,-.21),(0,-.32),(-.15,-.21),(-.215,-.09),(-.25,.2),(0,.3)],.036)
        stroke([(-.13,0),(-.03,-.104),(.14,.11)],.029,white)
    else:
        for i in ([-.14,.11] if kind=='double' else [0]):
            icon.box(0,0,.92+i,.49,.11,.105,orange)
            icon.box(-.125,0,.80+i,.103,.096,.2,orange,-.2)
            icon.box(.195,0,1+i,.06,.07,.058,amber)
            icon.box(.02,-.06,.92+i,.26,.02,.025,'FFF2C1')
        if kind=='burst':
            for j in [0,.12]:stroke([(.02,-.19+j),(.12,-.11+j),(.22,-.19+j)],.018,white)
    icon.export(kind,(0,0,0))
import random
rng=random.Random(82);lines=Mesh()
def split(x,z,a,d,w,steps):
    for i in range(steps):
        angle=a+rng.uniform(-.48,.48)
        xx=x+d*m.cos(angle);zz=z+d*m.sin(angle)
        if not .27<zz<1.45 or abs(xx)>.52:break
        u=w*m.sin(angle);v=w*m.cos(angle)
        lines.part([polar((X+U)/.39,Z-V,.397) for X,Z,U,V in [(x,z,u,v),(x,z,-u,-v),(xx,zz,-u*.8,-v*.8),(xx,zz,u*.8,v*.8)]],[(0,1,2,3)],'AEF9FF')
        if i==1 and steps>=4:split(xx,zz,angle+1,.04,w*.55,3)
        x,z=xx,zz;w*=.84
for i,(x,z) in enumerate([(-.21,1.14),(.205,.63),(-.17,.54)],1):
    for j in range(8):split(x,z,j*m.pi/4,.061,.009,3+i)
    lines.export('crack-'+str(i),(0,0,0))
