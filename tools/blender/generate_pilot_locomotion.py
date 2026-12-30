"""Extend the existing pilot rig with articulated feet and a continuous running gait.

Writes a staged asset batch; the original active models remain unchanged until review.
"""
import bpy
import math
import json
from pathlib import Path

source = Path(__file__).with_name('generate_humanoids_weapons.py')
exec(compile(source.read_text(encoding='utf-8-sig').split("for name in ['kai','nova']:")[0], str(source), 'exec'))
MODELS = ROOT / 'artifacts/v0.9.6/model-previews/staged'
PREVIEWS = ROOT / 'artifacts/v0.9.6/model-previews'
MODELS.mkdir(parents=True, exist_ok=True)
PREVIEWS.mkdir(parents=True, exist_ok=True)


def articulate_feet(rig):
    bpy.ops.object.select_all(action='DESELECT')
    rig.select_set(True)
    bpy.context.view_layer.objects.active = rig
    bpy.ops.object.mode_set(mode='EDIT')
    for side, label in ((-1, 'L'), (1, 'R')):
        bone = rig.data.edit_bones.new('ankle' + label)
        bone.head = (side * .15, 0, .12)
        bone.tail = (side * .15, -.15, .06)
        bone.parent = rig.data.edit_bones['shin' + label]
    bpy.ops.object.mode_set(mode='OBJECT')
    for obj in bpy.context.scene.objects:
        if obj.type != 'MESH' or not obj.name.startswith(('Boot toe', 'Boot sole')):
            continue
        for label in ('L', 'R'):
            group = obj.vertex_groups.get('shin' + label)
            if group:
                group.name = 'ankle' + label


def replace_gait(rig):
    animation = rig.animation_data
    for track in list(animation.nla_tracks):
        if track.name == 'Run':
            animation.nla_tracks.remove(track)
        else:
            track.mute = True
    previous = bpy.data.actions.get('Run')
    if previous:
        previous.name = 'Legacy gait'
    action = bpy.data.actions.new('Run')
    animation.action = action
    for frame in range(1, 26, 2):
        phase = (frame - 1) / 24 * math.tau
        for bone in rig.pose.bones:
            bone.rotation_mode = 'XYZ'
            bone.rotation_euler = (0, 0, 0)
            bone.location = (0, 0, 0)
            local_phase = phase + (math.pi if bone.name.endswith('R') else 0)
            swing = max(0, math.sin(local_phase))
            if bone.name.startswith('thigh'):
                bone.rotation_euler.x = .42 * math.sin(local_phase)
            elif bone.name.startswith('shin'):
                bone.rotation_euler.x = .12 + .65 * swing
            elif bone.name.startswith('ankle'):
                bone.rotation_euler.x = -.3 * swing + .1 * math.cos(local_phase)
            elif bone.name.startswith('upper'):
                bone.rotation_euler.x = .25 - .12 * math.sin(local_phase)
            elif bone.name == 'root':
                bone.location.y = .012 * (1 - math.cos(2 * phase))
                bone.rotation_euler.y = .035 * math.sin(phase)
            bone.keyframe_insert(data_path='rotation_euler', frame=frame, group=bone.name)
            if bone.name == 'root':
                bone.keyframe_insert(data_path='location', frame=frame, group=bone.name)
    track = animation.nla_tracks.new()
    track.name = 'Run'
    track.strips.new('Run', 1, action)
    animation.action = None
    for track in animation.nla_tracks:
        track.mute = False
    bpy.context.scene.frame_set(1)


for name in ('kai', 'nova'):
    reset()
    human(name)
    rig = next(obj for obj in bpy.context.scene.objects if obj.type == 'ARMATURE')
    articulate_feet(rig)
    replace_gait(rig)
    export(name)
(PREVIEWS / 'locomotion-inventory.json').write_text(json.dumps(inventory, indent=2))
