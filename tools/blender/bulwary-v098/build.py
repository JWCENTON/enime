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
mat=b.data.materials.new('Boulevard')
mat.use_nodes=True
nodes=mat.node_tree.nodes
bs=nodes.get('Principled BSDF')
attr=nodes.new('ShaderNodeVertexColor');attr.layer_name='Color'
mat.node_tree.links.new(attr.outputs[0],bs.inputs['Base Color'])
bs.inputs['Roughness'].default_value=.55
bs.inputs['Metallic'].default_value=.22
def lamp(detail):
    a=Mesh()
    a.lathe(0,0,[(0,.16,dark),(.12,.16,edge),(.18,.115,iron),(.61,.09,gold),(.65,.09,iron),(.75,.052,iron),(2.64,.038,bronze),(2.72,.085,dark),(2.79,.16,amber),(3.25,.25,iron),(3.30,.29,iron),(3.47,.07,gold),(3.51,.06,dark),(3.61,.012,None)],8 if detail else 6)
    if detail:
        for i in range(8):
            c,s=m.cos(i*m.pi/4),m.sin(i*m.pi/4)
            a.rod((.16*c,.16*s,2.78),(.253*c,.253*s,3.265),.014,dark,5)
            a.rod((.286*c,.286*s,3.30),(.07*c,.07*s,3.47),.009,edge,4)
        for z,r in [(.09,.17),(.56,.10),(.72,.074),(2.55,.058),(2.78,.17),(3.27,.289)]:
            a.rod((0,0,z),(0,0,z+.022),r,bronze,8)
    return a
def bench(detail):
    a=Mesh()
    for x in [-.73,.73]:
        for side in [-1,1]:
            a.rod((x,side*.267,.017),(x,side*.14,.418),.039,iron,6)
            a.box(x,side*.267,.021,.12,.115,.042,dark)
        a.box(x,0,.402,.078,.56,.052,iron)
        a.rod((x,.217,.40),(x,.32,.93),.034,dark,6)
        if detail:
            a.rod((x,-.185,.424),(x,-.18,.652),.026,iron)
            a.rod((x,-.19,.652),(x,.26,.652),.032,iron)
            a.rod((x,-.2,.656),(x,-.166,.656),.034,gold)
    for i in range(5 if detail else 1):
        a.box(0,-.224+.111*i if detail else 0,.454,1.88,.099 if detail else .54,.05,[wood,'B65D30','8B3E23'][i%3])
    for i in range(3 if detail else 1):
        a.box(0,.204+.024*i if detail else .226,.591+.122*i if detail else .716,1.88,.05,.106 if detail else .355,['9E4927','A9502E','BE6736'][i],-.19)
        if detail:
            for x in [-.73,.73]:a.rod((x,.177+.024*i,.591+.122*i),(x,.171+.024*i,.591+.122*i),.011,gold,6)
    return a
def bin_model(detail):
    a=Mesh()
    a.lathe(0,0,[(0,.21,dark),(.085,.225,iron),(.73,.231,bronze),(.77,.245,dark),(.78,.203,'060B11'),(.784,.005,None)],12 if detail else 8)
    for x in [-.207,.207]:a.box(x,0,.84,.042,.063,.20,iron)
    a.lathe(0,.924,[(0,.265,iron),(.055,.265,edge),(.108,.065,None)],12 if detail else 8)
    if detail:
        for i in range(18):
            x,y=.229*m.cos(i*m.tau/18),.229*m.sin(i*m.tau/18)
            a.rod((x,y,.11),(x,y,.71),.018,edge,4)
        for z in [.10,.69]:a.rod((0,0,z),(0,0,z+.023),.248,bronze,12)
    return a
def rail(detail):
    a=Mesh()
    for x in [-1.10,1.10]:
        a.lathe(x,0,[(0,.085,dark),(.105,.085,iron),(.14,.053,iron),(.99,.039,gold),(1.04,.061,iron),(1.13,.052,bronze),(1.20,.008,None)],6)
    a.box(0,0,1.005,2.4,.077,.066,iron)
    a.box(0,0,.148,2.20,.048,.045,iron)
    for i in range(1,16 if detail else 8):
        x=-1.10+2.2*i/(16 if detail else 8)
        a.box(x,0,.57,.022,.026,.841,iron)
    if detail:
        a.box(0,0,.805,2.20,.033,.036,bronze)
        for x in [-.86,-.286,.286,.86]:
            for i in range(4):
                def pt(j):return (x+.137*m.cos(j*m.pi/2),-.031,.49+.237*m.sin(j*m.pi/2))
                a.rod(pt(i),pt(i+1),.015,bronze,4)
    return a
for name,f,loc in [('lamp',lamp,(-1.63,.19,0)),('bench',bench,(-.17,0,0)),('bin',bin_model,(1.27,0,0)),('rail',rail,(1.33,1.55,0))]:
    f(True).export(name,loc)
    f(False).export(name+'-low',loc).hide_render=True
