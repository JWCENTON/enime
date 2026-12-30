import fs from 'node:fs';

// Project the original untextured survey meshes onto metric planes offline.
const source = fs.readFileSync('assets/models/wawel-survey-v098.glb');
const jsonLength = source.readUInt32LE(12);
const gltf = JSON.parse(source.subarray(20, 20 + jsonLength));
const binary = source.subarray(28 + jsonLength);
const buffers = [binary];
let offset = binary.length;
function vector(accessor, index) {
  const a = gltf.accessors[accessor],
    view = gltf.bufferViews[a.bufferView];
  const base = (view.byteOffset ?? 0) + (a.byteOffset ?? 0) + index * (view.byteStride ?? 12);
  return [binary.readFloatLE(base), binary.readFloatLE(base + 4), binary.readFloatLE(base + 8)];
}
for (const mesh of gltf.meshes) {
  for (const primitive of mesh.primitives) {
    const attrs = primitive.attributes;
    if (attrs.TEXCOORD_0 !== undefined || attrs.NORMAL === undefined) continue;
    const count = gltf.accessors[attrs.POSITION].count;
    const uv = Buffer.alloc(count * 8);
    for (let i = 0; i < count; i++) {
      const p = vector(attrs.POSITION, i),
        n = vector(attrs.NORMAL, i).map(Math.abs);
      const axis = n.indexOf(Math.max(...n));
      const u = axis === 0 ? p[2] : p[0];
      const v = axis === 1 ? p[2] : p[1];
      uv.writeFloatLE(u / 3, 8 * i);
      uv.writeFloatLE(v / 3, 8 * i + 4);
    }
    const view = gltf.bufferViews.length;
    gltf.bufferViews.push({ buffer: 0, byteOffset: offset, byteLength: uv.length, target: 34962 });
    attrs.TEXCOORD_0 = gltf.accessors.length;
    gltf.accessors.push({ bufferView: view, componentType: 5126, count, type: 'VEC2' });
    buffers.push(uv);
    offset += uv.length;
  }
}
gltf.buffers[0].byteLength = offset;
const json = Buffer.from(JSON.stringify(gltf));
const padded = Buffer.concat([json, Buffer.alloc((4 - (json.length % 4)) % 4, 32)]);
const head = Buffer.alloc(12);
head.write('glTF');
head.writeUInt32LE(2, 4);
head.writeUInt32LE(28 + padded.length + offset, 8);
const chunk = (length, type) => {
  const h = Buffer.alloc(8);
  h.writeUInt32LE(length);
  h.write(type, 4);
  return h;
};
fs.writeFileSync(
  'assets/models/wawel-survey-v0986.glb',
  Buffer.concat([head, chunk(padded.length, 'JSON'), padded, chunk(offset, 'BIN\0'), ...buffers]),
);
