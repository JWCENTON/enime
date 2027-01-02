"""Offline Aleja Gwiazd architecture on the approved OSM footprint dataset.
Reuse Wawel's polygon, UV, roof and batched detail primitives without exporting or altering its GLB.
"""
from pathlib import Path
import math
source = Path(__file__).with_name('generate_v0989_wawel.py')
exec(compile(source.read_text(encoding='utf-8-sig').split('selected=[]')[0], str(source), 'exec'))
scene_data=json.loads((ROOT/'assets/world/krakow/aleja-v099.json').read_text(encoding='utf8'))
paint=[material('Facade pale sandstone',(.67,.54,.36),0,.88),material('Facade muted sage',(.36,.48,.39),0,.87),material('Facade warm ochre',(.72,.53,.27),0,.88),material('Facade pale cream',(.72,.68,.57),0,.88)]
slate=material('Slate blue roof',(.105,.18,.23),.28,.72)
frame=material('Dark bronze framework',(.075,.085,.09),.65,.42)
window=material('Blue twilight glass',(.085,.16,.2),.36,.25)
light=material('Warm window illumination',(.98,.59,.22),0,.48)
bs=light.node_tree.nodes['Principled BSDF'];bs.inputs['Emission Color'].default_value=(1,.44,.12,1);bs.inputs['Emission Strength'].default_value=1.1
roof_green=material('Pavilion planted roof',(.19,.27,.11),0,.9)

def castle_part(b, pts):
    n=len(pts);cx=sum(p[0] for p in pts)/n;cz=sum(p[1] for p in pts)/n
    return b['id'] not in ('295376289','85151350') and ((-275<cx<0 and -355<cz<-88 and elev(cx,cz)>20) or b['name'] in ('Baszta Złodziejska','Baszta Sandomierska','Baszta Senatorska'))

def outward_edges(pts):
    area=sum(a[0]*b[1]-b[0]*a[1] for a,b in zip(pts,pts[1:]+pts[:1]))
    for a,b in zip(pts,pts[1:]+pts[:1]):
        dx,dz=b[0]-a[0],b[1]-a[1];length=math.hypot(dx,dz)
        if length<1.6:continue
        sign=1 if area>0 else -1
        normal=(sign*dz/length,-sign*dx/length)
        yield a,b,length,normal,math.atan2(-dz,dx)

def square_front(left,right,length,normal,rot,base,h,count):
    # Art-directed limestone shopfronts on the mapped facades looking into the arena.
    bay=length/count
    def add(t,y,out,width,depth,ht,mat):
        x=left[0]+(right[0]-left[0])*t+normal[0]*out
        z=left[1]+(right[1]-left[1])*t+normal[1]*out
        detail_box('Powisle',xyz(x,z,base+y),(width,depth,ht),mat,rot)
    for y,thick,mat in [(0.15,.42,slate),(3.36,.21,limestone),(3.6,.08,frame),(h-.42,.15,limestone)]:
        add(.5,y,.16,length,.5,thick,mat)
    for n in range(count):
        t=(n+.5)/count
        add(t,1.58,.11,bay-.32,.29,2.68,frame)
        add(t,1.58,.27,bay-.53,.06,2.38,light if n%3 else window)
        for k in (-1,1):
            add(t+k*.208/count,1.56,.32,.052,.09,2.46,frame)
        add(t,2.15,.32,bay-.36,.1,.09,frame)
        add(t,2.87,.55,bay-.07,1.28,.13,patina if n%4 else slate)
        add(t,2.75,1.15,bay-.07,.095,.17,patina if n%4 else slate)
        add(t,2.65,1.15,bay-.07,.1,.032,light)
        add(n/count,1.7,.21,.23,.55,3.3,limestone)
        if n%3==1:
            add(t,3.86,.52,bay-.18,1.06,.14,limestone)
            add(t,4.7,1.02,bay-.24,.055,.06,frame)
            for k in range(9):
                add(t+(k-4)*.1/count,4.29,1.02,.035,.04,.8,frame)
        for floor in range(1,min(5,int(h/3))):
            add(t,floor*3+2.55,.18,1.47,.36,.13,limestone)
            add(t,floor*3+2.12,.255,1.06,.05,.058,frame)
            if floor==1:add(t,floor*3+2.73,.14,.29,.33,.32,limestone)

def facade_detail(b,pts,base,h):
    near=min(math.dist(p,q) for p in pts for q in scene_data['points'][::5])<68
    for edge,a in enumerate(outward_edges(pts)):
        left,right,length,normal,rot=a
        count=max(1,int(length/2.5))
        frontage=b['id'] in ('139578493','139578544') and length>4 and normal[0]*.78+normal[1]*.62>.3
        if frontage:square_front(left,right,length,normal,rot,base,h,count)
        for floor in range(1 if frontage else 0,min(6,max(1,int(h/3)))):
            y=base+1.15+floor*3
            if y+1.35>base+h-.35:continue
            for i in range(count):
                t=(i+.5)/count
                x=left[0]+(right[0]-left[0])*t+normal[0]*.1;z=left[1]+(right[1]-left[1])*t+normal[1]*.1
                loc=xyz(x,z,y+.65)
                w=min(1.05,length/count*.52)
                if near:detail_box('Stone window surround',loc,(w+.23,.24,1.52),limestone,rot)
                detail_box('Historic sash',xyz(x+normal[0]*.15,z+normal[1]*.15,y+.65),(w,.14,1.30),light if (i+floor+edge+int(b['id']))%4==0 else window,rot)
                if near:detail_box('Window mullion',xyz(x+normal[0]*.23,z+normal[1]*.23,y+.65),(.065,.06,1.3),frame,rot)
                if near:detail_box('Projecting sill',xyz(x+normal[0]*.16,z+normal[1]*.16,y-.06),(w+.32,.37,.13),limestone,rot)
            if floor==0 or floor==2:
                x=(left[0]+right[0])/2+normal[0]*.075;z=(left[1]+right[1])/2+normal[1]*.075
                detail_box('Horizontal facade course',xyz(x,z,base+floor*3+.4),(length,.28,.18),limestone,rot)

def pavilion(pts,base,h):
    slab('Powiśle pavilion core',pts,base-.5,h+.5,frame)
    slab('Pavilion planted roof',pts,base+h,.28,roof_green)
    for i,(a,b,length,normal,rot) in enumerate(outward_edges(pts)):
        n=max(1,int(length/1.7))
        for j in range(n):
            t=(j+.5)/n;x=a[0]+(b[0]-a[0])*t+normal[0]*.08;z=a[1]+(b[1]-a[1])*t+normal[1]*.08
            detail_box('Pavilion glazed bay',xyz(x,z,base+h*.48),(length/n-.14,.13,h*.81),light if (i+j)%3==0 else window,rot)
        x=(a[0]+b[0])/2+normal[0]*.12;z=(a[1]+b[1])/2+normal[1]*.12
        detail_box('Pavilion roof coping',xyz(x,z,base+h-.08),(length,.25,.24),frame,rot)

built=[]
for b in scene_data['buildings']:
    pts=b['points'][:-1] if b['points'][0]==b['points'][-1] else b['points']
    if len(pts)<3 or castle_part(b,pts):continue
    cx=sum(p[0] for p in pts)/len(pts);cz=sum(p[1] for p in pts)/len(pts);base=elev(cx,cz);h=max(2.5,b['height']);built.append(b['id'])
    if b['id']=='378540425':pavilion(pts,base,h);continue
    body=paint[int(b['id'])%len(paint)]
    slab('Mapped facade '+b['id'],pts,base-1.6,h+1.6,body)
    slab('Stone crown '+b['id'],[(x+(x-cx)*.016,z+(z-cz)*.016) for x,z in pts],base+h-.18,.26,limestone)
    if h>5:roof('Slate roof '+b['id'],pts,base+h,min(3.2,h*.2),slate)
    facade_detail(b,pts,base,h)
for mat,(verts,faces) in details.items():mesh('Batched Aleja facade details',verts,faces,mat)
for mat in [limestone,patina,slate,frame,window,light,roof_green,*paint]:
    objects=[o for o in bpy.context.scene.objects if o.type=='MESH' and o.data.materials and o.data.materials[0]==mat]
    if not objects:continue
    bpy.ops.object.select_all(action='DESELECT')
    for o in objects:o.select_set(True)
    bpy.context.view_layer.objects.active=objects[0];bpy.ops.object.join()
bpy.ops.export_scene.gltf(filepath=str(MODELS/'aleja-architecture-v099.glb'),export_format='GLB')
print('Aleja mapped building IDs',built,'triangles',sum(len(o.data.loop_triangles) for o in bpy.context.scene.objects if o.type=='MESH'))

