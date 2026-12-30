import assert from 'node:assert/strict';
import fs from 'node:fs';

function readModel(path) {
  const file = fs.readFileSync(path);
  const length = file.readUInt32LE(12);
  return { json: JSON.parse(file.subarray(20, 20 + length)), data: file.subarray(28 + length) };
}

function accessor(model, index) {
  const { json, data } = model;
  const a = json.accessors[index];
  const view = json.bufferViews[a.bufferView];
  const width = { SCALAR: 1, VEC2: 2, VEC3: 3 }[a.type];
  const bytes = a.componentType === 5123 ? 2 : 4;
  const read =
    a.componentType === 5126 ? 'readFloatLE' : bytes === 2 ? 'readUInt16LE' : 'readUInt32LE';
  const offset = (view.byteOffset ?? 0) + (a.byteOffset ?? 0);
  const stride = view.byteStride ?? width * bytes;
  return Array.from({ length: a.count }, (_, i) =>
    Array.from({ length: width }, (_, j) => data[read](offset + i * stride + j * bytes)),
  );
}

function wallIntervals(model, materialName) {
  const result = new Map();
  for (const mesh of model.json.meshes) {
    for (const p of mesh.primitives) {
      if (model.json.materials[p.material].name !== materialName) continue;
      const positions = accessor(model, p.attributes.POSITION);
      const normals = accessor(model, p.attributes.NORMAL);
      const uv = accessor(model, p.attributes.TEXCOORD_0);
      assert(uv.every((v) => v.every(Number.isFinite)));
      const indices = accessor(model, p.indices).flat();
      for (let i = 0; i < indices.length; i += 3) {
        const vertices = indices.slice(i, i + 3).map((j) => positions[j]);
        const edge = [...new Set(vertices.map(([x, , z]) => `${x.toFixed(3)},${z.toFixed(3)}`))];
        if (edge.length !== 2) continue;
        const normal = normals[indices[i]];
        const key = `${edge.sort().join('|')}:${normal.map((n) => n.toFixed(2)).join(',')}`;
        const ys = vertices.map((v) => v[1]);
        const interval = [Math.min(...ys), Math.max(...ys)];
        const list = result.get(key) ?? [];
        list.push(interval);
        result.set(key, list);
      }
    }
  }
  return result;
}

function overlaps(a, b) {
  let count = 0;
  for (const [key, intervals] of a) {
    for (const [low, high] of intervals) {
      for (const [otherLow, otherHigh] of b.get(key) ?? []) {
        if (Math.min(high, otherHigh) - Math.max(low, otherLow) > 0.001) count++;
      }
    }
  }
  return count;
}

const before = readModel('assets/models/wawel-v0981.glb');
const after = readModel('assets/models/wawel-v09810.glb');
const brick = 'Wawel fired brick';
const limestone = 'Wawel warm limestone';
const beforeOverlap = overlaps(wallIntervals(before, brick), wallIntervals(before, limestone));
const afterOverlap = overlaps(wallIntervals(after, brick), wallIntervals(after, limestone));
assert(beforeOverlap > 0);
assert.equal(afterOverlap, 0);
assert.equal(
  overlaps(wallIntervals(after, brick), wallIntervals(after, 'Tower foundation limestone')),
  0,
);
console.log(
  `PASS: coplanar brick/limestone wall triangle pairs ${beforeOverlap} → ${afterOverlap}; finite UVs`,
);
const roofMeshes = after.json.meshes.filter((mesh) => /^Historic roof/.test(mesh.name));
assert(roofMeshes.length > 0);
for (const mesh of roofMeshes) {
  for (const primitive of mesh.primitives) {
    const normals = accessor(after, primitive.attributes.NORMAL);
    assert(normals.every((normal) => normal.every(Number.isFinite) && normal[1] >= -0.001));
  }
}
console.log('PASS: exported open roof faces point toward the sky');
