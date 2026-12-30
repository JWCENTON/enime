from pathlib import Path
src=Path('tools/blender/generate_v097_iskra.py').resolve()
exec(compile(src.read_text().split('for armored in (False,True):')[0],str(src),'exec'))
reset();capsule(orangeglow);export_asset('wawel-capsule-weapon',False)
path=ROOT/'assets/v097-iskra-inventory.json';old=json.loads(path.read_text());old=[r for r in old if r['name']!='wawel-capsule-weapon'];path.write_text(json.dumps(old+inventory,indent=2))
