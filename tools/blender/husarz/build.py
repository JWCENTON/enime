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
import random
# Smooth elliptical cross-sections, defined in local Blender space.
def loft(q,rings,color,axis='z',n=16):
    v=[];faces=[]
    for x,y,z,a,h in rings:
        for i in range(n):
            u=i*m.tau/n
            v.append((x+a*m.cos(u),y+h*m.sin(u),z) if axis=='z' else (x+a*m.cos(u),y,z+h*m.sin(u)))
    for i in range(len(rings)-1):
        for j in range(n):
            k=i*n+j;l=i*n+(j+1)%n
            faces.append((k,l,l+n,k+n))
    faces.extend([list(reversed(range(n))), list(range(len(v)-n,len(v)))])
    q.part(v,faces,color)
def smooth(q,name,mat):
    q.emit(name,mat)
    for p in sc.objects[name].data.polygons:
        if len(p.vertices)==4:p.use_smooth=True
def dome(q,x,y,z,w,d,h,c,n=12):
    loft(q,[(x,y,z+h*m.sin(u),w*m.cos(u),d*m.cos(u)) for u in (-1.53,-.87,-.36,.27,.87,1.53)],c,n=n)
def sleeve(q,x,profile,c,n=16):
    loft(q,[(x,-y,.10,w,h) for y,w,h in profile],c,'y',n)
violet=material('Amethyst',(.56,.035,1.,1))
dark='182231';gun='465062';silver='C3C6CC'
for pilot in ['kai','nova']:
    nova=pilot=='nova'
    glow=violet if nova else ice
    color='E4A4FF' if nova else '74F6FF'
    for name,length,num in [('pistol',.32,1),('reinforced-pistol',.43,1),('dual-pistol',.4,2),('triple-pistol',.45,3)]:
        q=Mesh();e=Mesh();marker('Grip',(0,0,0))
        loft(q,[(0,y,z,w,d) for z,y,w,d in [(-.117,.04,.027,.039),(-.11,.04,.038,.049),(-.09,.035,.038,.046),(-.035,.007,.033,.039),(.02,.002,.034,.045),(.073,.008,.049,.081)]],dark)
        for i in range(4):dome(q,0,.033-i*.006,-.084+i*.017,.038,.043,.005,gun,8)
        w=.054+.023*(num-1)
        sleeve(q,0,[(-.104,.018,.014),(-.085,w*.7,.044),(-.035,w,.061),(.04,w,.054),(.133,w*.94,.048),(.167,w*.82,.033)],dark)
        for s in (-1,1):
            loft(q,[(s*w*f,-y,z,w*r,h) for y,f,z,r,h in [(-.106,.02,.128,.045,.005),(-.082,.27,.14,.4,.013),(-.032,.57,.135,.52,.034),(.035,.76,.119,.37,.042),(.091,.83,.093,.26,.034),(.15,.81,.079,.17,.019),(.209,.76,.078,.04,.002)]],silver,'y',12)
            q.rod((s*w,-.037,.091),(s*w,.045,.109),.004,'C82429',8)
        dome(e,0,.002,.159,.014,.042,.007,color)
        for a,bp in [((0,-.041,-.028),(0,-.11,-.014)),((0,-.11,-.014),(0,-.127,.057)),((0,-.052,.05),(0,-.075,.008))]:q.rod(a,bp,.009,gun)
        for k in range(num):
            x=(k-(num-1)/2)*.077
            rr=.026 if num>1 else .034
            sleeve(q,x,[(.107,rr,rr),(.155,rr*1.07,rr*1.07),(length-.029,rr,rr),(length,rr,rr)],dark)
            for y in (.16,length-.042,length-.013):
                q.rod((x,-y,.1),(x,-y-.01,.1),rr+.002,gun,16)
            e.rod((x,-.154,.1+rr),(x,-length+.046,.1+rr),.006,color)
            for s in (-1,1):e.rod((x+s*rr,-.155,.10),(x+s*rr,-length+.046,.10),.004,color,6)
            e.rim(x,0,.1,[(rr*.85,length+.001,color),(rr*.58,length+.001,color)],16,True)
            marker('muzzle-'+str(k),(x,-length-.002,.1))
        smooth(q,'Shell',steel);smooth(e,'Cells',glow)
        save('aleja-'+('nova-' if nova else '')+'weapon-'+name)
    q=Mesh();e=Mesh()
    for s in [-1,1]:
        for ax,az,bx,bz in [(.02,.23,.145,.431),(.016,.23,.13,.087)]:
            q.rod((s*ax,.141,az),(s*bx,.115,bz),.019,dark,8)
        q.rod((s*.062,.144,.303),(s*.074,.144,.325),.023,gun)
    for y,w,h,c in [(.137,.063,.149,dark),(.159,.048,.12,gun),(.174,.032,.093,'10141D')]:
        loft(q,[(0,y,.31+z*h,w*r,.024*r) for z,r in [(-1,.38),(-.72,.94),(-.45,1),(.48,1),(.8,.87),(1,.42)]],c,n=12)
    dome(e,0,.198,.31,.017,.011,.077,color)
    smooth(q,'spine_Plate',steel);smooth(e,'spine_Cell',glow)
    for s,bone in [(-1,'upperR'),(1,'upperL')]:
        q=Mesh();e=Mesh();f=.92 if nova else 1.
        for dz,shrink,c in [(-.034,.94,dark),(-.008,1.018,gun),(0,1,silver)]:
            rings=[]
            for z,x,w,d in [(-.049,.039,.096,.116),(-.038,.036,.101,.12),(.01,.017,.106,.121),(.052,.002,.082,.103),(.083,-.018,.047,.068),(.093,-.035,.014,.017)]:
                rings.append((s*x*f,0,z+dz,w*shrink*f,d*shrink*f))
            loft(q,rings,c,n=20)
        dome(e,s*.013,.089,.056,.032,.015,.009,color)
        for z,c in [(.013,'FAFAFA'),(-.012,'DC1528')]:
            q.box(s*.085,.099,z,.062,.012,.025,c)
        for mesh in (q,e):mesh.v=[(x+s*.225,y,z+.402) for x,y,z in mesh.v]
        smooth(q,'spine_'+bone+'Pauldron',steel);smooth(e,'spine_'+bone+'Strip',glow)
    save('aleja-'+pilot+'-plates')
# Clustered deciduous crowns with common branch positions at both detail levels.
leaf=material('Canopy')
bs=leaf.node_tree.nodes.get('Principled BSDF')
bs.inputs['Metallic'].default_value=0;bs.inputs['Roughness'].default_value=.92
for i,(name,h,r,palette) in enumerate([('Lipa',5.6,1.86,['355934','547E3E','779846','9EBF59']),('Klon',4.55,1.74,['483823','79411D','975426','C87D38']),('Topola',7.4,1.18,['283F32','3D6541','5F8346','92A751']),('Kasztan',6.2,2.1,['2C472A','456B29','68963E','A4B946'])]):
    for low in [False,True]:
        rng=random.Random(310+i);q=Mesh()
        q.rod((0,0,-.2),(0,0,h*.88),.153,'574838',8,.036)
        for j in range(16):
            u=j/16;a=j*2.4+i
            rr=r*(.44+.36*rng.random())*(1-u**3)
            x=rr*m.cos(a);y=rr*m.sin(a);z=h*(.49+.43*u)+rng.uniform(-.13,.13)
            q.rod((0,0,z-h*.22),(x,y,z),.063,'54412F',5,.017)
            w=r*(.38+.14*rng.random())*(1-.31*u)
            height=w*(1.9 if i==2 else .96)
            def crown(x,y,z,w,h,col,n):
                loft(q,[(x,y,z+h*t,w*f,w*f*.94) for t,f in [(-.96,.21),(-.23,1),(.44,.9),(1,.15)]],col,n=n)
            crown(x,y,z,w,height,palette[int(1.7*u)],5 if low else 8)
            for k in range(7):
                angle=k*2.4;off=.57*w
                xx=x+off*m.cos(angle);yy=y+off*m.sin(angle);zz=z+height*rng.uniform(-.32,.81)
                c=palette[min(3,int(1.5*u+(zz-z)/height+1.15+rng.random()*.65))]
                if not low:
                    crown(xx,yy,zz,w*.58,height*.53,c,5)
                    # Tilted leafy sprays interrupt the crown silhouette without alpha overdraw.
                    detail=random.Random(i*6000+j*300+k)
                    for bough in range(4):
                        a=detail.random()*m.tau
                        v=detail.uniform(-.72,.88)
                        U=Vector((m.cos(a),m.sin(a),v))
                        V=Vector((-m.sin(a),m.cos(a),0))
                        base=Vector((xx,yy,zz))+U*w*.42
                        d=w*detail.uniform(.13,.25)
                        top=base+U*1.6*d
                        tip=top+Vector((0,0,d*.72))
                        q.part([base,top+V*d,tip+U*d,top-V*d,top+Vector((0,0,d*.6))],[(0,1,4),(1,2,4),(2,3,4),(3,0,4)],palette[detail.choice([1,2,2,3])])
        smooth(q,name+('Low' if low else ''),leaf)
save('aleja-trees')
