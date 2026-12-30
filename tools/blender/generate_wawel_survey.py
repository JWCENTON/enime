import bpy, math, json, sys
from pathlib import Path
src=Path(__file__).with_name('generate.py')
exec(compile(src.read_text(encoding='utf-8-sig').split("for name in ['soldier','zombie','heavy-mutant','assault-rifle'")[0],str(src),'exec'))
PREVIEWS=ROOT/'artifacts/v0.9.2/model-previews'
reset()
data=json.loads((ROOT/'assets/world/krakow/sector.json').read_text(encoding='utf8'))
terrain=json.loads((ROOT/'assets/world/krakow/wawel-terrain.json').read_text())
angle=math.radians((19.93210-19)*math.sin(math.radians(50.05265)));c=math.cos(angle);s=math.sin(angle)
def elev(x,z):
 e=terrain['origin'][0]-c*z+s*x;n=terrain['origin'][1]-s*z-c*x
 ix=max(0,min(terrain['width']-1,round((e-terrain['west'])/terrain['stepX'])));iy=max(0,min(terrain['height']-1,round((terrain['north']-n)/terrain['stepY'])))
 return terrain['values'][iy*terrain['width']+ix]
brick=material('Historic brick',(.49,.23,.17),0,.87)
limestone=material('Warm limestone',(.68,.58,.43),0,.93)
tiles=material('Red tile',(.41,.13,.09),0,.82)
patina=material('Patinated copper',(.18,.34,.27),.4,.6)
glass=material('Historic window',(.10,.16,.19),.2,.65)
playable = '--playable' in sys.argv
excluded = set(json.loads((ROOT/'assets/world/krakow/wawel-v098-buildings.json').read_text())) if playable else set()
selected=[]
for b in data['buildings']:
    if b['id'] in excluded:continue
    name=b['name']
    if not any(n.lower() in name.lower() for n in ('Baszta','Katedr','Bazylika','Skarbiec','Dom Katedralny')):continue
    pts=b['points'][:-1];n=len(pts)
    if n<3:continue
    cx=sum(p[0] for p in pts)/n;cz=sum(p[1] for p in pts)/n;base=elev(cx,cz);h=b['height'];selected.append(name)
    verts=[(x+80.32,-(z+54.55),base+y) for y in (0,h) for x,z in pts]
    faces=[tuple(reversed(range(n))),tuple(range(n,n*2))]+[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)]
    mesh=bpy.data.meshes.new(name);mesh.from_pydata(verts,[],faces);mesh.update();o=bpy.data.objects.new(name,mesh);bpy.context.collection.objects.link(o);o.data.materials.append(brick if 'Baszta' in name else limestone)
    # Roof follows surveyed footprint perimeter, original inferred ridge above centroid.
    top=[(x+80.32,-(z+54.55),base+h) for x,z in pts]
    ridge=(cx+80.32,-(cz+54.55),base+h+min(6,max(2,math.sqrt(n))))
    rm=bpy.data.meshes.new(name+' roof');rm.from_pydata(top+[ridge],[],[(i,(i+1)%n,n) for i in range(n)]);rm.update();ro=bpy.data.objects.new(name+' roof',rm);bpy.context.collection.objects.link(ro);ro.data.materials.append(patina if 'Katedr' in name or 'Bazylika' in name else tiles)
    for i in range(n):
        a,bp=pts[i],pts[(i+1)%n];length=math.dist(a,bp)
        if length<3:continue
        for floor in range(1,min(6,int(h/3))):
            for j in range(1,min(7,int(length/2))):
                t=j/max(2,int(length/2));x=a[0]+(bp[0]-a[0])*t;z=a[1]+(bp[1]-a[1])*t
                win=shape('Inset window',(x+80.32,-(z+54.55),base+floor*3),(.55,.18,1.10),glass,'box',.02)
                win.rotation_euler.z=math.atan2(-(bp[1]-a[1]),bp[0]-a[0])
bpy.ops.export_scene.gltf(filepath=str(MODELS/('wawel-survey-v098.glb' if playable else 'wawel-survey.glb')),export_format='GLB')
print('Mapped landmark footprints',selected)
if not playable: (ROOT/'assets/world/krakow/wawel-landmarks.json').write_text(json.dumps(selected,ensure_ascii=False),encoding='utf8')
