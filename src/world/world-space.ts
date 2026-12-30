import { spatialCellKey } from './spatial-cell-key.ts';
import { RoadSurfaceIndex } from './road-surface-index.ts';
import { Route, blocked, type Footprint } from '../navigation.ts';
import type { Vec } from '../steering.ts';
import { sweptFootprint } from '../physics/footprint-sweep.ts';

export const VIEW_PLAYER_Z = 2.5;
export type GroundSampler = (x: number, z: number) => number;
export interface WorldFactory {
  (level: number): WorldSpace;
}

/** Fixed sector coordinates; the view transform is a rigid translation and rotation. */
export class WorldSpace {
  private readonly cells = new Map<number | string, Footprint[]>();
  private readonly cellSize = 16;
  private cachedDistance = NaN;
  private cachedFrame = { x: 0, z: 0, angle: 0, height: 0, c: 1, s: 0 };
  readonly route: Route;
  readonly ground: GroundSampler;
  private readonly roadSurface: RoadSurfaceIndex;
  private readonly roadRise: number;

  constructor(
    route: Route,
    ground: GroundSampler = () => 0,
    footprints: readonly Footprint[] = [],
    roadHalfWidth = 0,
    roadRise = 0,
    surfacePoints = route.points,
  ) {
    this.route = route;
    this.ground = ground;
    this.roadSurface = new RoadSurfaceIndex(surfacePoints, roadHalfWidth);
    this.roadRise = roadRise;
    for (const footprint of footprints) {
      for (let x = this.cell(footprint.minX); x <= this.cell(footprint.maxX); x++) {
        for (let z = this.cell(footprint.minZ); z <= this.cell(footprint.maxZ); z++) {
          const key = spatialCellKey(x, z);
          const entries = this.cells.get(key) ?? [];
          entries.push(footprint);
          this.cells.set(key, entries);
        }
      }
    }
  }

  private cell(value: number) {
    return Math.floor(value / this.cellSize);
  }

  forward(distance: number): Vec {
    const { angle } = this.route.frame(distance);
    return { x: Math.sin(angle), y: 0, z: -Math.cos(angle) };
  }

  at(distance: number, lane = 0, height = 0): Vec {
    const point = this.route.world(distance, lane, 0);
    return { ...point, y: this.surfaceHeight(point.x, point.z) + height };
  }

  // The offset is rigid in the local tangent frame, never a new route sample.
  offset(distance: number, lane: number, height: number, forward: number): Vec {
    const point = this.at(distance, lane, height);
    const direction = this.forward(distance);
    return { x: point.x + direction.x * forward, y: point.y, z: point.z + direction.z * forward };
  }

  private frame(distance: number) {
    if (distance !== this.cachedDistance) {
      const f = { ...this.route.frame(distance), angle: this.route.viewAngle(distance) };
      this.cachedFrame = {
        ...f,
        height: this.ground(f.x, f.z),
        c: Math.cos(f.angle),
        s: Math.sin(f.angle),
      };
      this.cachedDistance = distance;
    }
    return this.cachedFrame;
  }
  toView(distance: number, point: Vec): Vec {
    return this.toViewInto(distance, point.x, point.y, point.z, { x: 0, y: 0, z: 0 });
  }
  toViewInto(distance: number, x: number, y: number, z: number, out: Vec): Vec {
    const f = this.frame(distance),
      dx = x - f.x,
      dz = z - f.z;
    out.x = f.c * dx + f.s * dz;
    out.y = y - f.height;
    out.z = -f.s * dx + f.c * dz + VIEW_PLAYER_Z;
    return out;
  }
  fromView(distance: number, point: Vec): Vec {
    const f = this.frame(distance),
      z = point.z - VIEW_PLAYER_Z;
    return {
      x: f.x + f.c * point.x - f.s * z,
      y: f.height + point.y,
      z: f.z + f.s * point.x + f.c * z,
    };
  }
  vectorToView(distance: number, vector: Vec): Vec {
    const f = this.frame(distance);
    return { x: f.c * vector.x + f.s * vector.z, y: vector.y, z: -f.s * vector.x + f.c * vector.z };
  }
  surfaceHeight(x: number, z: number) {
    const terrain = this.ground(x, z);
    if (this.roadRise === 0) return terrain;
    if (this.roadSurface.contains(x, z)) return terrain + this.roadRise;
    return terrain;
  }
  sweepFootprints(a: Vec, b: Vec, radius: number, planar = false): number {
    return this.footprintImpact(a, b, radius, planar).time;
  }
  footprintImpact(a: Vec, b: Vec, radius: number, ballistic = false) {
    let first = Infinity;
    let blocker: Footprint | undefined;
    const visited = new Set<Footprint>();
    for (
      let x = this.cell(Math.min(a.x, b.x) - radius);
      x <= this.cell(Math.max(a.x, b.x) + radius);
      x++
    ) {
      for (
        let z = this.cell(Math.min(a.z, b.z) - radius);
        z <= this.cell(Math.max(a.z, b.z) + radius);
        z++
      ) {
        const entries = this.cells.get(spatialCellKey(x, z));
        if (!entries) continue;
        for (const footprint of entries) {
          if (visited.has(footprint)) continue;
          visited.add(footprint);
          if (ballistic && footprint.ballistic === false) continue;
          const time = sweptFootprint(a, b, radius, footprint, this.ground, ballistic);
          if (time < first) {
            first = time;
            blocker = footprint;
          }
        }
      }
    }
    return { time: first, blocker };
  }
  ballisticClear(a: Vec, b: Vec) {
    return this.footprintImpact(a, b, 0.02, true).time === Infinity;
  }
  lineClear(a: Vec, b: Vec): boolean {
    const dx = b.x - a.x,
      dy = b.y - a.y,
      dz = b.z - a.z,
      count = Math.max(2, Math.ceil(Math.hypot(dx, dy, dz)));
    for (let i = 1; i < count; i++) {
      const t = i / count;
      if (this.solid({ x: a.x + dx * t, y: a.y + dy * t, z: a.z + dz * t }, 0.02)) return false;
    }
    return true;
  }
  solidKind(point: Vec, radius: number): 'TERRAIN_HIT' | 'BUILDING_HIT' | undefined {
    const height = this.ground(point.x, point.z);
    if (point.y - radius < height) return 'TERRAIN_HIT';
    if (
      point.y - radius < height + this.roadRise &&
      point.y - radius < this.surfaceHeight(point.x, point.z)
    )
      return 'TERRAIN_HIT';
    for (let x = this.cell(point.x - radius); x <= this.cell(point.x + radius); x++) {
      for (let z = this.cell(point.z - radius); z <= this.cell(point.z + radius); z++) {
        const entries = this.cells.get(spatialCellKey(x, z));
        if (entries && blocked(point, radius, point.y - height, entries)) return 'BUILDING_HIT';
      }
    }
    return undefined;
  }
  solid(point: Vec, radius: number): boolean {
    return this.solidKind(point, radius) !== undefined;
  }
}

/** Explicit flat test fixture and fallback beyond the authored chapter. */
export function straightWorld(length: number) {
  return new WorldSpace(
    new Route([
      { x: 0, z: VIEW_PLAYER_Z },
      { x: 0, z: VIEW_PLAYER_Z - length },
    ]),
  );
}
