"""Generate conservative silhouette-preserving LODs from original ENIME drone GLBs."""
import bpy
from pathlib import Path
import json

ROOT = Path(__file__).resolve().parents[2]
MODELS = ROOT / 'assets/models'
STAGE = ROOT / 'artifacts/v0.9.6/model-previews/staged'
STAGE.mkdir(parents=True, exist_ok=True)
results = []
for model in ('heavy-drone', 'missile', 'drone-flanker', 'drone-kamikaze', 'drone-hunter', 'drone-shield', 'drone-sniper', 'drone-carrier', 'drone-elite'):
    for index, ratio in ((1, .45), (2, .22)):
        bpy.ops.object.select_all(action='SELECT')
        bpy.ops.object.delete(use_global=False)
        bpy.ops.import_scene.gltf(filepath=str(MODELS / (model + '.glb')))
        original = 0
        final = 0
        for obj in bpy.context.scene.objects:
            if obj.type != 'MESH':
                continue
            obj.data.calc_loop_triangles()
            original += len(obj.data.loop_triangles)
            if len(obj.data.loop_triangles) > 40 and not any(word in obj.name.lower() for word in ('sensor', 'eye', 'light', 'emission')):
                bpy.context.view_layer.objects.active = obj
                modifier = obj.modifiers.new('Silhouette LOD', 'DECIMATE')
                modifier.ratio = ratio
                bpy.ops.object.modifier_apply(modifier=modifier.name)
            obj.data.calc_loop_triangles()
            final += len(obj.data.loop_triangles)
        name = f'{model}-lod{index}'
        path = STAGE / (name + '.glb')
        bpy.ops.export_scene.gltf(filepath=str(path), export_format='GLB', export_animations=True, export_animation_mode='NLA_TRACKS')
        results.append({'name': name, 'source': model, 'trianglesBefore': original, 'triangles': final, 'bytes': path.stat().st_size})
(STAGE / 'drone-lod-inventory.json').write_text(json.dumps(results, indent=2))
