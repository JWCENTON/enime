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
    # Tapered slide, top sight and twin ceramic cheek plates. Keep certified sockets.
    w=.066+(num-1)*.028
    q.box(0,-.065,.104,w*2,.294,.10,dark)
    q.box(0,-.058,.151,w*1.9,.27,.021,gun)
    q.box(0,.086,.102,w*1.6,.049,.079,gun)
    for s in [-1,1]:
        q.box(s*w,.041,.108,.023,.091,.073,silver)
        q.box(s*w,-.118,.116,.026,.188,.064,'98AEBE',-.08)
        e.box(s*(w+.014),-.106,.113,.009,.132,.016,blue)
        q.box(s*(w+.009),-.017,.107,.026,.032,.08,gold,-.15)
        q.box(s*.042,.049,.181,.019,.053,.056,dark)
        for k in range(3):q.box(s*w*.65,-.18+k*.032,.17,.029,.012,.013,dark)
    e.box(0,.081,.166,.057,.012,.027,blue)
    e.box(0,-.099,.166,.028,.125,.01,blue)
    q.box(0,-.135,.015,.038,.036,.088,gun)
    q.box(0,-.075,-.025,.036,.114,.018,gun)
    if length>.35:
        q.box(0,-.228,.045,w*1.9,.107,.076,gun)
        q.box(0,-.251,.039,w*2,.035,.065,gold)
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

# Bone-local armour. glTF +Y up, -Z rear, player faces +Z.
def shell(mesh,points,y,thickness,color):
    n=len(points)
    mesh.part([(x,j,z) for j in (y-thickness/2,y+thickness/2) for x,z in points],
      [list(range(n)),list(reversed(range(n,2*n)))]+[(i,i+n,(i+1)%n+n,(i+1)%n) for i in range(n)],color)
def face(mesh,points,y,thickness,color):
    area=sum(x*b-z*a for (x,z),(a,b) in zip(points,points[1:]+points[:1]))
    shell(mesh,points if area>0 else points[::-1],y,thickness,color)
for pilot in ['kai','nova']:
    q=Mesh();e=Mesh()
    accent=ice if pilot=='kai' else material('Ultraviolet',(.52,.09,1,1))
    q.box(0,.125,.285,.28,.112,.235,dark)
    for s in (-1,1):
        def plate(o,pts,y,d,c):face(o,[(s*x,z) for x,z in pts],y,d,c)
        plate(q,[(.014,.434),(.156,.422),(.207,.365),(.168,.302),(.036,.235)],.161,.075,gun)
        plate(q,[(.037,.413),(.16,.396),(.182,.355),(.052,.302)],.203,.024,'A9BBCD')
        plate(q,[(.12,.315),(.167,.344),(.135,.202),(.055,.147),(.046,.18)],.162,.052,'647B92')
        plate(e,[(.036,.257),(.148,.32),(.133,.29),(.036,.225)],.205,.01,blue)
        q.box(s*.106,.177,.212,.031,.03,.044,gold)
        for j in range(3):
            q.box(s*.058,.151,.117+j*.033,.091,.066,.023,gun)
    q.box(0,.198,.332,.075,.05,.175,dark)
    e.box(0,.229,.338,.025,.014,.101,blue)
    q.emit('spine_Plate',steel);e.emit('spine_Cell',accent)
    for s,bone in [(-1,'upperR'),(1,'upperL')]:
        q=Mesh();e=Mesh()
        def pad(o,pts,y,d,c):face(o,[(s*x,z) for x,z in pts],y,d,c)
        pad(q,[(-.07,.043),(.022,.082),(.101,.04),(.122,-.056),(.068,-.093),(-.057,-.048)],0,.184,gun)
        pad(q,[(-.064,.061),(.013,.085),(.094,.044),(.109,-.018),(.012,.008),(-.065,-.011)],.012,.202,silver)
        pad(q,[(0,-.053),(.093,-.061),(.086,-.126),(.021,-.15)],0,.161,dark)
        e.box(s*.045,.098,-.04,.086,.01,.012,blue)
        q.box(s*.092,.008,-.078,.014,.095,.023,gold)
        q.emit(bone+'_Pauldron',steel);e.emit(bone+'_Strip',accent)
    save('aleja-'+pilot+'-plates')

for heavy in [False,True]:
    for lod,n in enumerate([20,12,8]):
        q=Mesh();e=Mesh();f=Mesh()
        width=.71 if heavy else .65
        q.rod((0,-.43,0),(0,.48,.06),.29 if heavy else .195,dark,n,.16 if heavy else .065)
        q.rim(0,-.405,0,[(.254,0,gun),(.21,.08,silver),(.18,.1,gold),(.119,.112,dark)],n,True)
        e.rod((0,-.49,0),(0,-.54,0),.115,amber,n,.081)
        for s in [-1,1]:
            def wing(pts,z,d,c):panel(q,[(x*s,y)for x,y in pts[::s]],z,d,c)
            wing([(.11,-.28),(.42,-.19),(1.05,.34),(.21,.18)],.046,.102,gun)
            wing([(.12,-.33),(.27,-.23),(.64,.23),(.11,.18)],.142,.074,'ADBCC6')
            wing([(.18,-.21),(.25,-.17),(.57,.24),(.22,.15)],.191,.025,gold)
            if heavy:
                wing([(.21,.08),(.81,.22),(.94,.64),(.25,.42)],.01,.108,dark)
                q.rod((s*.31,-.42,-.135),(s*.31,.22,-.135),.115,gun,n)
                e.rod((s*.31,-.44,-.135),(s*.31,-.42,-.135),.063,amber,n)
            else:
                wing([(.3,.04),(.84,.24),(1,.73),(.73,.52)],.02,.067,dark)
            x=s*width;r=.385 if heavy else .29
            q.rim(x,0,0,[(r,-.097,dark),(r,.076,gun),(r*.9,.14,silver),(r*.74,.139,dark),(r*.74,-.08,dark),(r,-.097,dark)],n)
            f.rim(x,0,0,[(r,.077,blue),(r*.964,.102,blue)],n)
            q.rod((x,0,-.06),(x,0,.117),.074,gun,n,.05)
            if lod<2:
                rot=Mesh()
                for k in range(5):
                    a=m.tau*k/5;rot.rod((0,0,0),(r*.72*m.cos(a),r*.72*m.sin(a),0),.033,dark,4,.02)
                rot.emit('Rotor_'+str(s),steel,(x,0,.051))
        q.emit('Frame',steel);e.emit('Lens',light);f.emit('Rings',light if heavy else ice)
        save(('aleja-bastion' if heavy else 'aleja-wing')+('' if not lod else '-lod'+str(lod)))

# Distant, non-interactive streets beyond the authored arena. Local +Y points up the avenue.
wall=material('Dusk masonry')
wall.node_tree.nodes.get('Principled BSDF').inputs['Metallic'].default_value=0
lanterns=material('Distant rooms',(.42,.17,.035,1))
q=Mesh();e=Mesh()
for i in range(-10,11):
    x=i*7.9;y=51+4*m.cos(i*1.9);h=11+(i*19)%8
    q.box(x,y,h/2-2,7.86,8,h+4,['96756B','7A8584','AD947A','776573'][i%4])
    q.box(x,y,h,8.05,8.4,.42,'C3B6A1')
    q.part([(x+a,y+d,h+.2) for a,d in [(-4,-4.1),(4,-4.1),(4,4.1),(-4,4.1)]]+[(x-2.7,y,h+3.1),(x+2.7,y,h+3.1)],[(0,1,5,4),(1,2,5),(2,3,4,5),(3,0,4)],'3E4858')
    q.box(x+1.6,y-1.6,h+2.3,.54,.67,2.4,'794942')
    for row in range(1,int(h/3)+1):
        for j in [-1,0,1]:
            lit=(i*17+row*7+j)%5==0
            (e if lit else q).box(x+j*2.15,y-4.04,row*2.76,1.04,.12,1.53,'FFBD75' if lit else '283644')
    if i%2==0:
        q.rod((x,33,-2),(x,33,3),.19,'493B35',5)
        for k in range(3):q.rod((x+k-1,33,1.8),(x+k-1,33,5.5+k%2),1.85,'284447',7,.6)
for x in [-24,31]:
    q.box(x,54,10,4.2,5.2,23,'B09883')
    q.rod((x,54,21.5),(x,54,24),3.22,'28565F',8,.92)
    q.rod((x,54,24),(x,54,29),1.22,'39746C',8,.04)
    e.box(x,51.35,19.5,1.23,.17,2.15,'FFD586')
q.emit('DistantTown',wall);e.emit('Windows',lanterns);save('aleja-horizon')
