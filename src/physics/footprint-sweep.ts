import { blocked, type Footprint, type Point } from '../navigation.ts';
import type { Vec } from '../steering.ts';

function circleEntry(a: Vec, b: Vec, center: Point, radius: number): number {
  const x = a.x - center.x,
    z = a.z - center.z,
    dx = b.x - a.x,
    dz = b.z - a.z;
  const q = x * x + z * z - radius * radius;
  if (q <= 0) return 0;
  const speed = dx * dx + dz * dz;
  if (speed < 1e-12) return Infinity;
  const dot = x * dx + z * dz,
    disc = dot * dot - speed * q;
  if (disc < 0) return Infinity;
  const t = (-dot - Math.sqrt(disc)) / speed;
  return t >= 0 && t <= 1 ? t : Infinity;
}

/** Earliest contact with the perimeter capsule of a polygon edge. */
function edgeEntries(a: Vec, b: Vec, p: Point, q: Point, radius: number): number[] {
  const dx = q.x - p.x,
    dz = q.z - p.z,
    length = Math.hypot(dx, dz);
  const hits = [circleEntry(a, b, p, radius), circleEntry(a, b, q, radius)];
  if (length < 1e-8) return hits;
  const nx = -dz / length,
    nz = dx / length;
  const start = (a.x - p.x) * nx + (a.z - p.z) * nz;
  const change = (b.x - a.x) * nx + (b.z - a.z) * nz;
  if (Math.abs(change) < 1e-10) return hits;
  for (const side of [-radius, radius]) {
    const t = (side - start) / change;
    if (t < 0 || t > 1) continue;
    const x = a.x + (b.x - a.x) * t,
      z = a.z + (b.z - a.z) * t;
    const along = ((x - p.x) * dx + (z - p.z) * dz) / length;
    if (along >= 0 && along <= length) hits.push(t);
  }
  return hits;
}

export function sweptFootprint(
  a: Vec,
  b: Vec,
  radius: number,
  footprint: Footprint,
  ground: (x: number, z: number) => number,
  planar = false,
): number {
  if (blocked(a, radius, planar ? 0 : a.y - ground(a.x, a.z), [footprint])) return 0;
  let first = Infinity;
  for (let i = 0; i < footprint.points.length; i++) {
    const p = footprint.points[i],
      q = footprint.points[(i + 1) % footprint.points.length];
    for (const t of edgeEntries(a, b, p, q, radius)) {
      if (t >= first || !Number.isFinite(t)) continue;
      const x = a.x + (b.x - a.x) * t,
        z = a.z + (b.z - a.z) * t,
        y = a.y + (b.y - a.y) * t,
        h = ground(x, z);
      if (planar || (y - radius <= h + footprint.height && y + radius >= h)) first = t;
    }
  }
  return first;
}
