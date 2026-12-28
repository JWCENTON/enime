"""Generate original specialized NEXUS drone hulls from the shared ENIME Blender pipeline."""
import bpy, math, json
from pathlib import Path
source = Path(__file__).with_name('generate_visual_overhaul.py')
exec(compile(source.read_text(encoding='utf-8-sig').split("for name in ['kai-armor-kit'")[0], str(source), 'exec'))
PREVIEWS = ROOT / 'artifacts/v0.9.5/model-previews'
PREVIEWS.mkdir(parents=True, exist_ok=True)

VARIANTS = {
    'flanker': (False, (.04, .85, .72)),
    'kamikaze': (False, (.95, .19, .035)),
    'hunter': (False, (.96, .65, .04)),
    'shield': (True, (.04, .42, .95)),
    'sniper': (False, (.48, .16, .95)),
    'carrier': (True, (.18, .72, .12)),
    'elite': (True, (.86, .39, .03)),
}

def component(name, location, size, material_, kind='box', angle=0):
    obj = shape(name, location, size, material_, kind, bevel=.016)
    obj.rotation_euler.z = angle
    return obj

def variant_model(name, heavy, color):
    flight_model(heavy, 1)
    accent = material(name + ' alloy', color, .65, .27)
    glow = material(name + ' emitter', color, .2, .3)
    shader = glow.node_tree.nodes['Principled BSDF']
    shader.inputs['Emission Color'].default_value = (*color, 1)
    shader.inputs['Emission Strength'].default_value = 1.8
    for side in (-1, 1):
        if name == 'flanker':
            component('Swept interception fin', (side*.72,.37,.11),(.27,.72,.10),accent,angle=side*.45)
            component('Trim light', (side*.91,.38,.14),(.05,.46,.05),glow)
        elif name == 'kamikaze':
            component('Armored explosive charge',(side*.39,-.06,.22),(.27,.48,.29),accent,'ellipsoid')
            component('Arming rail',(side*.39,-.09,.38),(.09,.34,.05),glow)
        elif name == 'hunter':
            component('High-thrust intake',(side*.46,.48,.02),(.24,.52,.23),accent,'ellipsoid')
            component('Ventral sensor',(side*.42,-.34,-.11),(.18,.21,.08),glow,'ellipsoid')
        elif name == 'shield':
            component('Shield capacitor',(side*.65,.05,.29),(.38,.57,.27),accent,'ellipsoid')
            for i in range(3): component('Field emitter',(side*.65,-.19+i*.20,.44),(.22,.08,.08),glow)
        elif name == 'sniper':
            component('Railgun receiver',(side*.32,-.38,.13),(.23,.63,.24),accent)
            component('Long barrel',(side*.32,-.82,.13),(.10,.51,.10),titanium)
            component('Coil',(side*.32,-.63,.19),(.17,.28,.05),glow)
        elif name == 'carrier':
            component('Deployment rack',(side*.82,.06,-.22),(.35,.84,.27),accent)
            for i in range(3): component('Launch bay',(side*.82,-.22+i*.25,-.36),(.24,.18,.07),glow)
        elif name == 'elite':
            component('Layered assault armor',(side*.59,-.34,.25),(.48,.60,.25),accent,'box',side*.24)
            component('Reinforced cannon',(side*.53,-.76,.14),(.20,.60,.22),carbon)
            component('Cannon core',(side*.53,-1.03,.14),(.11,.09,.11),glow)
    bpy.ops.object.empty_add(type='PLAIN_AXES')
    root = bpy.context.object
    root.name = name + ' flight root'
    for obj in list(bpy.context.scene.objects):
        if obj.type == 'MESH': obj.parent = root
    for frame, height, bank in [(1,0,0),(13,.05,.035),(25,0,0)]:
        root.location.z = height
        root.rotation_euler.y = bank
        root.keyframe_insert(data_path='location', frame=frame)
        root.keyframe_insert(data_path='rotation_euler', frame=frame)
    action = root.animation_data.action
    action.name = 'Hover'
    track = root.animation_data.nla_tracks.new()
    track.name = 'Hover'
    track.strips.new('Hover', 1, action)
    root.animation_data.action = None
    bpy.context.scene.frame_set(1)

for name, (heavy, color) in VARIANTS.items():
    reset()
    variant_model(name, heavy, color)
    model_name = 'drone-' + name
    bpy.ops.export_scene.gltf(filepath=str(MODELS / (model_name + '.glb')), export_format='GLB', export_animations=True, export_animation_mode='NLA_TRACKS')
    meshes = [obj for obj in bpy.context.scene.objects if obj.type == 'MESH']
    for obj in meshes: obj.data.calc_loop_triangles()
    inventory.append(dict(name=model_name, triangles=sum(len(obj.data.loop_triangles) for obj in meshes), bytes=(MODELS / (model_name + '.glb')).stat().st_size, clips=['Hover']))
    scene = bpy.context.scene
    bpy.ops.object.camera_add(location=(3.3, -4.5, 2.7))
    camera = bpy.context.object
    camera.rotation_euler = (-camera.location).to_track_quat('-Z', 'Y').to_euler()
    camera.data.type = 'ORTHO'
    camera.data.ortho_scale = 4.2 if heavy else 2.8
    scene.camera = camera
    for pos, power in [((3,-4,5),700),((-3,2,4),500)]:
        bpy.ops.object.light_add(type='AREA', location=pos)
        light = bpy.context.object
        light.data.energy = power
        light.data.size = 4
        light.rotation_euler = (-light.location).to_track_quat('-Z','Y').to_euler()
    scene.render.engine = 'CYCLES'
    scene.cycles.device = 'CPU'
    scene.cycles.samples = 8
    scene.render.resolution_x = scene.render.resolution_y = 320
    scene.render.resolution_percentage = 100
    scene.world.color = (.15,.18,.22)
    scene.render.filepath = str(PREVIEWS / (model_name + '.png'))
    bpy.ops.render.render(write_still=True)
(ROOT / 'assets/drone-archetypes-inventory.json').write_text(json.dumps(inventory, indent=2))
