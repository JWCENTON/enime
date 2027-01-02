import type { Vec } from '../steering.ts';

export function add(a: Vec, b: Vec): Vec {
  return { x: a.x + b.x, y: a.y + b.y, z: a.z + b.z };
}
export function subtract(a: Vec, b: Vec): Vec {
  return { x: a.x - b.x, y: a.y - b.y, z: a.z - b.z };
}
export function scale(a: Vec, k: number): Vec {
  return { x: a.x * k, y: a.y * k, z: a.z * k };
}
export function dot(a: Vec, b: Vec): number {
  return a.x * b.x + a.y * b.y + a.z * b.z;
}
export function magnitude(a: Vec): number {
  return Math.hypot(a.x, a.y, a.z);
}
export function normalize(a: Vec): Vec {
  const length = magnitude(a);
  return length > 1e-8 ? scale(a, 1 / length) : { x: 0, y: 0, z: 0 };
}
export function distance(a: Vec, b: Vec): number {
  return magnitude(subtract(a, b));
}
export function rightOf(forward: Vec): Vec {
  return { x: -forward.z, y: 0, z: forward.x };
}
export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}
export function approach(current: Vec, target: Vec, maxDelta: number): Vec {
  const delta = subtract(target, current),
    length = magnitude(delta);
  return length <= maxDelta ? target : add(current, scale(delta, maxDelta / length));
}

/** The forward magnetic panel covers a sixty-degree half-angle. */
export function isFrontalSource(source: Vec, center: Vec, forward: Vec) {
  const dx = source.x - center.x,
    dz = source.z - center.z;
  return dx * forward.x + dz * forward.z >= Math.hypot(dx, dz) * 0.5;
}
