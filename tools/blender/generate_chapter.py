import bpy, math, json
from pathlib import Path
src=Path(__file__).with_name('generate.py')
exec(compile(src.read_text(encoding='utf-8-sig').split("for name in ['soldier','zombie','heavy-mutant','assault-rifle'")[0],str(src),'exec'))
PREVIEWS=ROOT/'artifacts/v0.9.0/model-previews'
brick=material('Krakow brick',(.52,.19,.12))
stone=material('Limestone',(.72,.62,.48))
roof=material('Copper roof',(.20,.36,.25),.35)
glass=material('Window',(.10,.19,.23),.3)
def tower(x,y,h):
    shape('Masonry tower',(x,y,h/2),(2.3,2.3,h),brick)
    shape('Stone trim',(x,y,h-.15),(2.55,2.55,.3),stone)
    bpy.ops.mesh.primitive_cone_add(vertices=8,radius1=1.5,depth=2.3,location=(x,y,h+1.15));bpy.context.object.data.materials.append(roof)
    for z in range(2,int(h),2):shape('Arched window',(x,y-1.17,z),(.4,.08,.8),glass,'ellipsoid')
def landmark(name):
    if name=='wawel-castle':
        shape('Castle base',(0,0,.4),(8,5,.8),stone);shape('Palace',(0,0,2.2),(6,3,3.8),stone);shape('Roof',(0,0,4.2),(6.4,3.4,.4),brick)
        for x,y,h in [(-3,-2,4.8),(3,-2,6),(-2.6,2,5.5)]:tower(x,y,h)
    elif name=='smok':
        shape('Dragon body',(0,0,.9),(1.2,2.2,1.3),roof,'ellipsoid');shape('Neck',(0,-.8,1.7),(.6,.65,1.6),roof,'ellipsoid');shape('Head',(0,-1.1,2.4),(.75,1,.65),roof,'ellipsoid')
        for side in (-1,1):shape('Wing',(side*.7,.2,1.55),(1.6,.38,.9),roof,'ellipsoid');shape('Eye',(side*.30,-1.40,2.48),(.12,.12,.12),gold,'ellipsoid')
    elif name=='sukiennice':
        shape('Cloth Hall',(0,0,1.7),(7,3.5,3.4),stone);shape('Roof',(0,0,3.6),(7.2,3.7,.4),roof)
        for i in range(7):
            x=-3+i;shape('Arcade',(x,-1.78,1.2),(.55,.12,1.9),glass,'ellipsoid');shape('Pillar',(x+.45,-1.9,1.2),(.16,.18,2.2),stone)
        for i in range(8):shape('Attic crest',(-3.4+i*.9,-1.5,3.9),(.45,.2,.6),stone,'ellipsoid')
    elif name=='mariacki':
        shape('Basilica',(0,0,2),(4,5,4),brick);tower(-1.35,-1.9,8);tower(1.35,-1.9,6.2)
        for x in [-1,0,1]:shape('Gothic window',(x,-2.52,2.2),(.5,.12,1.6),glass,'ellipsoid')
    elif name=='florian-gate':
        tower(0,0,6);shape('Gateway',(0,-1.17,.85),(1.25,.12,1.7),glass,'ellipsoid')
    elif name=='barbican':
        shape('Circular walls',(0,0,1.6),(5,5,3.2),brick,'cylinder')
        for i in range(7):
            a=i*math.tau/7;tower(math.cos(a)*2.1,math.sin(a)*2.1,3.5)
    elif name=='tram':
        shape('Tram chassis',(0,0,.6),(1.4,4,.9),teal if 'teal' in globals() else blue)
        shape('Cabin',(0,0,1.2),(1.3,3.8,.65),glass)
        shape('Roof',(0,0,1.57),(1.4,3.9,.15),stone)
        for y in [-1.4,0,1.4]:shape('Door',(0,y,1.1),(1.43,.12,.7),silver)
    else:
        shape('Townhouse',(0,0,2),(3,3,4),stone);shape('Roof',(0,0,4.15),(3.2,3.2,.3),roof)
        for z in [1.4,2.5,3.5]:
            for x in [-.9,0,.9]:shape('Window',(x,-1.51,z),(.48,.08,.7),glass)
def boss(name):
    shape('Armored body',(0,0,0),(2.5,1.8,.75),steel,'ellipsoid')
    shape('Core',(0,-.8,0),(.7,.5,.5),cyan,'ellipsoid')
    for s in (-1,1):
        shape('Wing',(s*1.6,0,0),(1.3,.8,.25),silver,'ellipsoid')
        shape('Engine',(s*1.9,.2,0),(.65,.65,.6),steel,'cylinder')
        if name=='relay':shape('Antenna',(s*1.4,0,.65),(.16,.16,1.4),silver)
        elif name=='watcher':shape('Sensor',(s*.9,-.7,.15),(.55,.3,.45),gold,'ellipsoid')
        else:shape('Weapon mount',(s*1.1,-.65,.15),(.5,.9,.4),gold,'ellipsoid')
for name in ['wawel-castle','smok','sukiennice','mariacki','florian-gate','barbican','tram','townhouse','watcher','relay','gatekeeper']:
    reset()
    if name in ('watcher','relay','gatekeeper'):boss(name)
    else:landmark(name)
    export(name)
(ROOT/'assets/chapter-model-inventory.json').write_text(json.dumps(inventory,indent=2))
