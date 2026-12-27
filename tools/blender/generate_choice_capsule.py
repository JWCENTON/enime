import bpy, math, json
from pathlib import Path
src=Path(__file__).with_name('generate.py')
exec(compile(src.read_text(encoding='utf-8-sig').split("for name in ['soldier','zombie','heavy-mutant','assault-rifle'")[0],str(src),'exec'))
PREVIEWS=ROOT/'artifacts/v0.8.5/model-previews'
reset()
shape('Octagonal base',(0,0,.14),(1.6,1.6,.28),steel,'cylinder')
shape('Energy ring',(0,0,.32),(1.45,1.45,.09),cyan,'cylinder')
shape('Protective glass',(0,0,1.16),(1.45,1.45,1.7),glass,'cylinder')
shape('Cap',(0,0,2.03),(1.6,1.6,.18),steel,'cylinder')
for i in range(4):
    a=math.pi/4+i*math.pi/2
    shape('Reinforced strut',(math.cos(a)*.72,math.sin(a)*.72,1.15),(.10,.10,1.8),silver)
shape('Floating technology core',(0,0,1.15),(.55,.55,.55),gold,'ellipsoid')
export('choice-capsule')
(ROOT/'assets/reward-capsule-inventory.json').write_text(json.dumps(inventory,indent=2))
