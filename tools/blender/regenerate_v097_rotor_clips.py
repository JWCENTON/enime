from pathlib import Path
src=Path('tools/blender/generate_v097_iskra.py').resolve()
exec(compile(src.read_text().split('for armored in (False,True):')[0],str(src),'exec'))
for armored in (False,True):
 for lod in range(3):
  reset();iskra(armored,lod);name='iskra-armored' if armored else 'iskra';export_asset(name+('' if lod==0 else '-lod'+str(lod)),False)
path=ROOT/'assets/v097-iskra-inventory.json';old=json.loads(path.read_text());old=[r for r in old if not r['name'].startswith('iskra')];path.write_text(json.dumps(inventory+old,indent=2))
