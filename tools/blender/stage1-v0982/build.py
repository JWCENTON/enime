"""Run blender --background --factory-startup --python build.py"""
import bpy as b, math as m, os
from mathutils import Vector
from pathlib import Path
root=Path(__file__).resolve().parent.parent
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
R=rng.uniform
def bulb(x,y,z,w,d,h,palette,n=8):
    verts=[(x,y,z-h)]
    faces=[]
    for j in [-.55,.09,.68]:
        for i in range(n):
            t=i*m.tau/n+j*.46
            a=m.sqrt(1-j*j)*R(.84,1.15)
            verts.append((x+w*m.cos(t)*a,y+d*m.sin(t)*a,z+h*(j+R(-.12,.12))))
    verts.append((x,y,z+h))
    for i in range(n):
        k=(i+1)%n
        faces.extend([(0,1+k,1+i),(1+2*n+i,1+2*n+k,1+3*n)])
        for off in [1,1+n]:
            a,c=i+off,k+off
            faces.extend([(a,c,c+n),(a,c+n,a+n)])
    for f in faces:
        mid=sum(verts[i][2] for i in f)/3
        idx=max(0,min(len(palette)-1,int(((mid-z)/h+1)*len(palette)*.5+R(-.5,.5))))
        g.part([verts[i] for i in f],[(0,1,2)],palette[idx])
leaf=['23472D','365E34','5D8037','86A443','A5B953']
lime=['2A502D','537634','859535','A0B537','C9C957']
rock=['665D59','817568','9F927B','B8AC96','DACBB8']
def trunk(a,b,r,s):
    g.rod(a,b,r,'624836',7,s)
def shrub(x,y,z,r,pal,low):
    bulb(x,y,z,r,r*.93,r*.93,pal,6)
    if low:return
    for j in range(8):
        t=j*2.399;u=R(-.65,.85);a=r*m.sqrt(1-u*u)
        X=x+a*m.cos(t);Y=y+a*m.sin(t);Z=z+r*u
        bulb(X,Y,Z,r*.34,r*.31,r*.37,pal,4)
        for k in range(2):
            s=t+k*2
            g.rod((X,Y,Z),(X+r*.54*m.cos(s),Y+r*.54*m.sin(s),Z+.23*r),.133*r,rng.choice(pal[1:]),3,.001)
for name,palette,height,width in [('maple',lime,6.6,2.4),('poplar',leaf,8.4,1.3)]:
    for low in [False,True]:
        rng.seed(233 if name=='maple' else 781)
        trunk((0,0,0),(.07,0,2.2),.225,.136)
        trunk((.07,0,2.18),(-.04,.02,height-.75),.14,.043)
        for j in range(8):
            t=j*2.4
            z=3.22+(height-4.1)*j/7
            a=width*(.58-j*.058)
            x=a*m.cos(t);y=a*m.sin(t)
            trunk((0,0,z-1.42),(x,y,z),.095,.035)
            r=width*.51 if name=='maple' else .906
            if low:bulb(x,y,z,r*1.22,r*1.22,r*1.2,palette,5)
            else:shrub(x,y,z,r,palette,False)
        save(name+('-low' if low else ''))
rng.seed(85)
for i in range(3):
    shrub((i-1)*.52,0,.39,.395,leaf,False)
save('hedge')
for i in range(8):
    x=R(-.6,.6);y=R(-.5,.5)
    for j in range(9):
        t=j*2.4
        g.rod((x,y,0),(x+.14*m.cos(t),y+.14*m.sin(t),R(.13,.41)),.025,rng.choice(lime[1:]),3,.001)
save('sedge')
for x in [-.53,.54]:g.box(x,0,.045,.24,.68,.09,base)
for z,w,d,h,c in [(.29,1.66,.72,.44,'B9AC99'),(.53,1.73,.79,.087,cap),(.58,1.59,.66,.03,'473B2D')]:
    g.box(0,0,z,w,d,h,c)
for j in range(5):bulb((j-2)*.314,0,.691,.235,.35,.215,leaf,6)
for i in range(32):
    x=R(-.757,.757);y=R(-.29,.29);z=R(.88,1.076)-abs(y)*.36
    g.rod((x,y,.61),(x,y,z),.012,leaf[1],4)
    bulb(x,y,z,.077,.077,.069,rng.choice([['DCC69A','FFF0BE','FFFDF1'],['C87533','FFB72D','FFE175']]),4)
save('flower-trough')
for i in range(7):
    w=R(.32,.68);bulb(R(-1.3,1.3),R(-.5,.5),.19,w,w*.8,w*.84,rock,6)
save('limestone-bank')
# River fittings and stonework
for z,d,h,c in [(.19,.42,.38,base),(.42,.465,.08,cap)]:
    g.box(0,0,z,2,d,h,c)
save('terrace-edge')
for i in range(5):g.box(0,-1.62+i*.36,.08*(i+1),2,.36,.16*(i+1),[stone,cap][i%2])
save('bank-steps')
for j in range(5):
    for i in range(6):
        g.box((i-2.5)*.8,0,.24+j*.48,.795,.52,.473,rng.choice(rock[1:4]))
g.box(0,0,2.45,4.8,.61,.11,cap)
save('quay-480')
for z,Z,r,R2,c in [(0,.12,.19,.19,iron),(.12,.47,.12,.14,dark),(.47,.56,.19,.19,edge),(.56,.59,.19,.16,iron)]:
    g.rod((0,0,z),(0,0,Z),r,c,12,R2)
g.rod((-.28,0,.41),(.28,0,.41),.058,iron,10)
save('mooring')
for s in [-1,1]:
    g.rod((s*.44,0,0),(s*.44,0,.055),.105,edge,10)
    g.rod((s*.44,0,.055),(s*.44,0,.8),.048,iron)
g.rod((-.44,0,.8),(.44,0,.8),.048,iron)
save('bike-stand')
for z,Z,r,R2,c in [(0,.1,.132,.132,iron),(.1,.75,.084,.066,dark),(.64,.69,.083,.083,amber),(.75,.82,.1,.1,iron),(.82,.86,.1,.054,edge)]:
    g.rod((0,0,z),(0,0,Z),r,c,10,R2)
save('post')
for i in range(2):
    g.rod((-.35,.05*i,.44),(.35,.05*i,.44),.032,edge,6)
g.box(0,0,.22,.115,.11,.44,iron)
g.box(0,0,.57,.99,.47,.09,iron,.34)
g.box(0,-.02,.617,.925,.41,.018,green,.34)
for i in range(4):g.box(-.16,-.116+i*.059,.605+i*.021,.49,.016,.009,cap,.34)
save('plaquette')
# Small tourist vessel, long axis X
for z,w,d,c in [(.08,5.9,1.65,iron),(.24,6.5,1.95,'F2EBD9'),(.38,6.6,1.96,'1B455B')]:
    g.box(0,0,z,w,d,.15,c)
for s in [-1,1]:
    g.rod((-3.25,s*.97,.4),(3.25,s*.97,.4),.065,dark)
    for x in [-2.4,-1.6,-.8,0,.8,1.6,2.4]:
        g.rod((x,s*.81,.38),(x,s*.81,1.73),.035,cap,6)
        g.box(x,s*.81,.68,.79,.04,.47,'F5E9D1')
    g.box(0,s*.82,1.3,4.77,.035,.68,'365563')
g.box(0,0,1.786,5.72,1.94,.127,cap)
g.box(0,0,1.893,5.75,1.99,.09,'8F3925')
for x in [-2.4,2.4]:g.box(x,0,1.29,.041,1.63,.69,glass)
save('river-launch')
# Historic skyline and nearer masonry.
def roof(w,d,h,z):
    a=w*.5;b=d*.5;l=max(.12,a-b*.68)
    g.part([(-a,-b,z),(a,-b,z),(a,b,z),(-a,b,z),(-l,0,z+h),(l,0,z+h)],[(0,1,5,4),(1,2,5),(2,3,4,5),(3,0,4),(0,3,2,1)],tile)
    for s in [-1,1]:
        for t in [-1,1]:g.rod((s*a,t*b,z),(s*l,0,z+h),.081,'853722',6)
    g.rod((-l,0,z+h),(l,0,z+h),.116,'95382B',8)
def bands(width,depth,z,h,c):
    g.box(0,0,z,width,depth,h,c)
def window(x,y,z,w,h):
    g.box(x,y,z,w,h*.068,h,stone)
    g.box(x,y-.08,z,w*.79,.083,h*.87,glass)
    g.box(x,y-.13,z,.046,.026,h*.85,base)
    g.box(x,y-.135,z+h*.11,w*.82,.04,.055,base)
    g.box(x,y-.08,z-h*.5,w*1.12,.3,.119,cap)
bands(7.5,6.6,6.3,12.6,'AC533B')
for z,h,w,c in [(.5,1,7.88,base),(1.05,.17,8,stone),(9.05,.2,7.82,'843827'),(9.3,.29,7.99,'983C2D'),(9.6,.24,8.28,red),(11.09,2.77,8.2,'BC6046'),(12.55,.18,8.54,'77302B')]:
    bands(w,w-.9,z,h,c)
for side in [-1,1]:
    for j in range(10):
        g.box((j-4.5)*.8,side*3.42,8.93,.44,.47,.71,red)
        g.box(side*3.85,(j-4.5)*.7,8.93,.49,.426,.71,red)
    for i in [-2,0,2]:
        for z in [4.1,7.1,10.96]:
            d=3.68 if z>10 else 3.34
            g.box(i,d*side,z,.24,.122,.76,shadow)
            g.box(side*(d+.45),i,z,.118,.24,.76,shadow)
            g.box(i,d*side,z-.42,.39,.24,.11,stone)
            g.box(side*(d+.45),i,z-.42,.24,.39,.11,stone)
for j in range(97):
    x=R(-3.59,3.59)
    if abs(x-round(x/2)*2)>.27:g.box(x,-3.307,1.3+.14*rng.randrange(52),.28,.026,.097,rng.choice(['B95939','9C4633']))
roof(8.99,8.19,3.92,12.64)
g.rod((0,0,16.55),(0,0,17.33),.047,dark,6)
save('brick-watchtower')
for i in range(3):g.box(0,0,.68+i*1.39,1.36-i*.18,2-i*.47,1.36,red)
for i in range(3):g.box(0,0,1.36+i*1.39,1.39-i*.18,2.07-i*.47,.157,stone)
save('buttress')
# open arch. Height to top of opening 4 m. Two side piers + arch spandrel.
for s in [-1,1]:
    g.box(s*2.15,0,2.25,1.3,1.5,4.5,red)
    g.box(s*2.15,0,.3,1.35,1.62,.6,base)
    g.box(s*1.64,-.83,1.25,.31,.23,2.5,stone)
    g.box(s*1.72,-.83,2.46,.57,.34,.15,cap)
for j in range(16):
    t=j*m.pi/16;u=(j+1)*m.pi/16
    x,z=1.5*m.cos(t),2.5+1.5*m.sin(t)
    X,Z=1.5*m.cos(u),2.5+1.5*m.sin(u)
    g.part([(a,y,h) for y in [-.75,.75] for a,h in [(x,z),(x,4.5),(X,4.5),(X,Z)]],[(0,1,2,3),(7,6,5,4),(0,3,7,4),(1,5,6,2)],red)
    g.rim(0,0,2.5,[(1.84,.89,cap if j%2 else stone),(1.5,.89,cap)],2,True,t,u-t)
g.box(0,0,4.58,5.84,1.74,.19,cap)
roof(5.96,2,.81,4.68)
save('side-arch')
for z,h,r,s,c in [(0,.25,1.97,1.97,stone),(.25,1.26,1.78,1.78,'D1B994'),(1.26,1.49,1.86,1.86,cap),(1.49,1.96,1.86,1.76,'A47424'),(1.96,2.4,1.76,1.53,'C48829'),(2.4,2.82,1.53,1.18,'DDA643'),(2.82,3.25,1.18,.39,'E3B955'),(3.25,3.97,.41,.41,stone),(3.97,4.62,.52,.064,gold)]:
    g.rod((0,0,z),(0,0,h),r,c,16,s)
for j in range(16):
    a=j*m.tau/16
    for (r,z),(s,Z) in zip([(1.86,1.49),(1.76,1.96),(1.53,2.4),(1.18,2.82)],[(1.76,1.96),(1.53,2.4),(1.18,2.82),(.39,3.25)]):
        g.rod((r*m.cos(a),r*m.sin(a),z),(s*m.cos(a),s*m.sin(a),Z),.038,'955625',5)
save('golden-cupola')
g.box(0,0,.968,.77,.71,1.935,red)
for z in [1.73,1.92]:g.box(0,0,z,.91,.86,.112,stone)
for s in [-1,1]:g.box(.19*s,0,1.984,.26,.39,.04,dark)
save('chimney')
g.box(0,0,.72,1.42,1.31,1.44,'DEC7A7')
window(0,-.67,.76,.88,1.04)
roof(1.68,1.64,.72,1.41)
save('dormer')
# Street along the far bank
for v,wall in enumerate(['DCB999','E4CDAB']):
    g.box(0,0,5.4,6,5,10.8,wall)
    for z in [.26,3.46,6.78,10.74]:bands(6,5.25,z,.21,cap)
    for row in range(3):
        for x in [-1.89,0,1.89]:
            if row==0 and x==0:g.box(x,-2.57,1.45,1.51,.22,2.9,'624734')
            else:window(x,-2.54,1.92+row*3.31,1.16,1.96)
    roof(6,5.56,2.21,10.86)
    if v:
        g.box(0,-3,6.61,4.92,1.13,.14,base)
        g.box(0,-3.53,7.49,4.92,.046,.076,iron)
        for i in range(18):g.box((i-8.5)*.281,-3.53,7.06,.029,.035,.86,iron)
    save('tenement-'+str(v+1))
# Game effects and finish 
for color,variant in [('3BF5FA','cyan'),('FFA532','amber')]:
    for z,w,d,h,c in [(.09,.49,.57,.18,edge),(.26,.32,.412,.18,dark),(.82,.211,.27,1.04,iron),(1.42,.27,.33,.2,edge),(1.61,.22,.262,.19,color),(1.744,.291,.35,.08,dark)]:
        g.box(0,0,z,w,d,h,c)
    g.box(0,-.143,.875,.065,.028,.84,color)
    save('beacon-'+variant)
g.rod((0,0,0),(0,0,4.2),.043,iron,8)
g.rod((0,0,4.18),(0,0,4.3),.062,gold,8)
for j in range(8):
    for k,c in enumerate(['BE153D','FFFFFF']):
        a=j*.18;end=a+.18
        g.part([(x,.087*m.sin(x*5),3.18+.45*y-.08*x) for x,y in [(a,k),(end,k),(end,k+1),(a,k+1)]],[(0,1,2,3),(3,2,1,0)],c)
save('flag-pl')
for i in range(3):
    g.rod((-.056,0,0),(.061,.014,.024),.04,[edge,bronze,iron][i],4,.012)
    if i:g.box(.02,.012,.048,.042,.083,.012,amber if i==1 else iron,.1)
    save('shard-'+str(i))
