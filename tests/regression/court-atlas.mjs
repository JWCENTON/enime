import assert from 'node:assert/strict';
import { BoxGeometry } from 'three';
import { topSurfaceUvBounds } from '../../src/rendering/top-surface-uv.ts';

const geometry = new BoxGeometry(18, 0.3, 24);
const { normal, uv } = geometry.attributes;
for (let i = 0; i < uv.count; i++) {
  if (normal.getY(i) > 0.9) uv.setXY(i, uv.getX(i) * 0.5, uv.getY(i));
  else uv.setXY(i, 0.75 + uv.getX(i) * 0.25, uv.getY(i));
}
assert.deepEqual(topSurfaceUvBounds(geometry), { u0: 0, v0: 0, u1: 0.5, v1: 1 });
geometry.dispose();
console.log('PASS: court top UVs exclude side-face atlas regions');
