import { spatialCellKey } from './spatial-cell-key.ts';
import type { Point } from '../navigation.ts';
interface Segment {
  a: Point;
  dx: number;
  dz: number;
  lengthSquared: number;
}
/** Pre-index the road strip: contact shadows repeatedly sample arbitrary world points. */
export class RoadSurfaceIndex {
  private readonly cells = new Map<number | string, Segment[]>();
  private readonly cellSize = 8;
  private readonly halfWidth: number;
  constructor(points: readonly Point[], halfWidth: number) {
    this.halfWidth = halfWidth;
    if (halfWidth <= 0) return;
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1],
        b = points[i],
        dx = b.x - a.x,
        dz = b.z - a.z;
      const segment = { a, dx, dz, lengthSquared: dx * dx + dz * dz };
      for (
        let x = this.cell(Math.min(a.x, b.x) - halfWidth);
        x <= this.cell(Math.max(a.x, b.x) + halfWidth);
        x++
      )
        for (
          let z = this.cell(Math.min(a.z, b.z) - halfWidth);
          z <= this.cell(Math.max(a.z, b.z) + halfWidth);
          z++
        ) {
          const key = spatialCellKey(x, z);
          const entries = this.cells.get(key);
          if (entries) entries.push(segment);
          else this.cells.set(key, [segment]);
        }
    }
  }
  private cell(n: number) {
    return Math.floor(n / this.cellSize);
  }
  contains(x: number, z: number) {
    const entries = this.cells.get(spatialCellKey(this.cell(x), this.cell(z)));
    if (!entries) return false;
    for (const segment of entries) {
      const { a, dx, dz, lengthSquared } = segment;
      const t = lengthSquared
        ? Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / lengthSquared))
        : 0;
      const offsetX = x - a.x - t * dx,
        offsetZ = z - a.z - t * dz;
      if (Math.abs(offsetX) > this.halfWidth || Math.abs(offsetZ) > this.halfWidth) continue;
      if (Math.hypot(offsetX, offsetZ) <= this.halfWidth) return true;
    }
    return false;
  }
}
