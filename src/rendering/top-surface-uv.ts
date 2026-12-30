import type { BufferGeometry } from 'three';

/** Only upward-facing vertices belong to the atlas region of a flat authored surface. */
export function topSurfaceUvBounds(geometry: BufferGeometry) {
  const { position, normal, uv } = geometry.attributes;
  geometry.computeBoundingBox();
  const top = geometry.boundingBox?.max.y ?? 0;
  let u0 = Infinity,
    v0 = Infinity,
    u1 = -Infinity,
    v1 = -Infinity;
  for (let i = 0; i < position.count; i++) {
    if (position.getY(i) < top - 0.02 || normal.getY(i) < 0.9) continue;
    u0 = Math.min(u0, uv.getX(i));
    u1 = Math.max(u1, uv.getX(i));
    v0 = Math.min(v0, uv.getY(i));
    v1 = Math.max(v1, uv.getY(i));
  }
  if (!(u0 < u1 && v0 < v1)) throw new Error('Missing authored top surface UV region');
  return { u0, v0, u1, v1 };
}
