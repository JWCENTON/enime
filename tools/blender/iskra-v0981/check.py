"""Run with python check.py after exporting the drones."""
from pathlib import Path
import json, struct
root = Path(__file__).parent
manifest = {}
for variant in ['iskra','iskra-armored']:
    boss = variant.endswith('armored')
    ref = None
    for level in range(3):
        file = variant + (f'-lod{level}' if level else '')+'.glb'
        data = (root/'models'/file).read_bytes()
        magic, version, size, length, kind = struct.unpack_from('<4sIII4s',data)
        assert magic == b'glTF' and version == 2 and size == len(data) and kind == b'JSON'
        model = json.loads(data[20:20+length])
        anchors = {node['name']:node['translation'] for node in model['nodes'] if node['name'].startswith(('Laser_', 'Eye'))}
        assert set(anchors) == ({'Eye','Laser_L','Laser_R'} if boss else {'Eye','Laser_C'})
        assert anchors['Eye'][2]>0 and (ref is None or anchors==ref)
        ref = anchors
        rotors = [node for node in model['nodes'] if node['name'].startswith('Rotor_')]
        assert len(rotors)==(0 if level==2 else 4)
        triangles = 0
        for mesh in model['meshes']:
            assert len(mesh['primitives'])==1
            p = mesh['primitives'][0]
            assert 'COLOR_0' in p['attributes']
            triangles += model['accessors'][p['indices']]['count']//3
        assert level==0 or triangles<prev
        prev=triangles
        print(file,triangles,anchors if level==0 else '')
        manifest[file] = dict(triangles=triangles,bytes=size,localAnchors=anchors,eyeRadius=.085*(1.95 if boss else 1))
(root/'manifest.json').write_text(json.dumps(manifest,indent=2))
