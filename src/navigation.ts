export type Point = { x: number; z: number };
export interface Footprint {
  points: Point[];
  id?: string;
  ballistic?: boolean;
  kind?: string;
  height: number;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}
export class Route {
  private lengths: number[] = [0];
  readonly length: number;
  readonly points: Point[];
  constructor(points: Point[]) {
    this.points = points;
    for (let i = 1; i < points.length; i++)
      this.lengths.push(
        this.lengths[i - 1] +
          Math.hypot(points[i].x - points[i - 1].x, points[i].z - points[i - 1].z),
      );
    this.length = this.lengths.at(-1)!;
  }
  at(distance: number) {
    const d = distance;
    let lo = 1,
      hi = this.lengths.length - 1;
    while (lo < hi) {
      const mid = (lo + hi) >>> 1;
      if (this.lengths[mid] < d) lo = mid + 1;
      else hi = mid;
    }
    const i = lo;
    const a = this.points[i - 1],
      b = this.points[i],
      t = (d - this.lengths[i - 1]) / (this.lengths[i] - this.lengths[i - 1]);
    return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t };
  }
  viewAngle(distance: number) {
    const a = this.at(distance - 6),
      b = this.at(distance + 8);
    return Math.atan2(b.x - a.x, -(b.z - a.z));
  }
  frame(distance: number) {
    const p = this.at(distance),
      a = this.at(distance - 3),
      b = this.at(distance + 3),
      angle = Math.atan2(b.x - a.x, -(b.z - a.z));
    return { ...p, angle };
  }
  world(distance: number, x: number, z: number) {
    const f = this.frame(distance),
      c = Math.cos(f.angle),
      s = Math.sin(f.angle);
    return { x: f.x + c * x - s * z, z: f.z + s * x + c * z };
  }
}
export function footprint(points: Point[], height: number): Footprint {
  return {
    points,
    height,
    minX: Math.min(...points.map((p) => p.x)),
    maxX: Math.max(...points.map((p) => p.x)),
    minZ: Math.min(...points.map((p) => p.z)),
    maxZ: Math.max(...points.map((p) => p.z)),
  };
}
export function blocked(p: Point, r: number, y: number, buildings: Footprint[]) {
  for (const b of buildings) {
    if (
      y - r > b.height ||
      p.x + r < b.minX ||
      p.x - r > b.maxX ||
      p.z + r < b.minZ ||
      p.z - r > b.maxZ
    )
      continue;
    let inside = false;
    for (let i = 0, j = b.points.length - 1; i < b.points.length; j = i++) {
      const a = b.points[j],
        c = b.points[i],
        dx = c.x - a.x,
        dz = c.z - a.z,
        len = dx * dx + dz * dz;
      const t = len ? Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / len)) : 0;
      if (Math.hypot(p.x - a.x - t * dx, p.z - a.z - t * dz) < r) return true;
      if (a.z > p.z !== c.z > p.z && p.x < ((c.x - a.x) * (p.z - a.z)) / (c.z - a.z) + a.x)
        inside = !inside;
    }
    if (inside) return true;
  }
  return false;
}
