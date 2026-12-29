import type { SteeringThreat } from './steering.ts';
export class DroneGrid<T extends SteeringThreat> {
  private cells = new Map<number | string, T[]>();
  private cellSize: number;
  private readonly neighborCache = new Map<number | string, T[]>();
  private readonly cellPool: T[][] = [];
  private readonly neighborPool: T[][] = [];
  private readonly order = new Map<T, number>();
  constructor(cellSize = 2) {
    this.cellSize = cellSize;
  }
  private cell(n: number) {
    return Math.floor(n / this.cellSize);
  }
  private key(x: number, y: number, z: number) {
    const limit = 65536;
    if (Math.abs(x) < limit && Math.abs(y) < limit && Math.abs(z) < limit)
      return ((x + limit) * 131072 + (y + limit)) * 131072 + (z + limit);
    return x + ',' + y + ',' + z;
  }
  rebuild(items: T[]) {
    for (const entries of this.cells.values()) {
      entries.length = 0;
      this.cellPool.push(entries);
    }
    this.cells.clear();
    for (const entries of this.neighborCache.values()) {
      entries.length = 0;
      this.neighborPool.push(entries);
    }
    this.neighborCache.clear();
    for (const t of items) {
      if (t.resolution) continue;
      const key = this.key(this.cell(t.x), this.cell(t.y), this.cell(t.z));
      const cell = this.cells.get(key);
      if (cell) cell.push(t);
      else {
        const entries = this.cellPool.pop() ?? [];
        entries.push(t);
        this.cells.set(key, entries);
      }
    }
  }
  nearby(t: { x: number; y: number; z: number }, out: T[] = []) {
    out.length = 0;
    const x = this.cell(t.x),
      y = this.cell(t.y),
      z = this.cell(t.z);
    for (let i = -1; i <= 1; i++)
      for (let j = -1; j <= 1; j++)
        for (let k = -1; k <= 1; k++) {
          const cell = this.cells.get(this.key(x + i, y + j, z + k));
          if (cell) out.push(...cell);
        }
    return out;
  }
  private nearbyCached(t: T) {
    const key = this.key(this.cell(t.x), this.cell(t.y), this.cell(t.z));
    let candidates = this.neighborCache.get(key);
    if (!candidates) {
      candidates = this.nearby(t, this.neighborPool.pop() ?? []);
      this.neighborCache.set(key, candidates);
    }
    return candidates;
  }
  separate(items: T[], dt: number) {
    const order = this.order;
    order.clear();
    items.forEach((t, i) => order.set(t, i));
    for (let pass = 0; pass < 4; pass++) {
      this.rebuild(items);
      let changed = false;

      for (const a of items) {
        if (a.resolution || a.kind === 'missile') continue;
        const index = order.get(a) ?? 0;
        for (const b of this.nearbyCached(a)) {
          if ((order.get(b) ?? 0) <= index || b.resolution || b.kind === 'missile') continue;
          if (this.separatePair(a, b, dt)) changed = true;
        }
      }
      if (!changed) break;
    }
  }
  private separatePair(a: T, b: T, dt: number) {
    let changed = false;
    let dx = b.x - a.x,
      dy = b.y - a.y,
      dz = b.z - a.z;
    const minimum = a.radius + b.radius;
    const predictedX = dx + (b.vx - a.vx) * dt * 3;
    const predictedY = dy + (b.vy - a.vy) * dt * 3;
    const predictedZ = dz + (b.vz - a.vz) * dt * 3;
    // A component exceeding the spherical bound cannot collide. Preserve hypot for every possible contact.
    if (
      Math.max(Math.abs(dx), Math.abs(dy), Math.abs(dz)) > minimum &&
      Math.max(Math.abs(predictedX), Math.abs(predictedY), Math.abs(predictedZ)) > minimum + 0.15
    )
      return false;
    let distance = Math.hypot(dx, dy, dz);
    if (distance < 0.00001) {
      dx = 1e-5;
      dy = 0;
      dz = 0;
      distance = 1e-5;
    }
    if (distance < minimum) {
      changed = true;
      const ux = dx / distance,
        uy = dy / distance,
        uz = dz / distance;
      const move = (minimum - distance) * 0.5;
      a.x -= ux * move;
      a.y -= uy * move;
      a.z -= uz * move;
      b.x += ux * move;
      b.y += uy * move;
      b.z += uz * move;
    }
    const predicted = Math.hypot(
      dx + (b.vx - a.vx) * dt * 3,
      dy + (b.vy - a.vy) * dt * 3,
      dz + (b.vz - a.vz) * dt * 3,
    );
    if (predicted < minimum + 0.15 && distance > 1e-5) {
      changed = true;
      const force = Math.min(0.35, dt * 4);
      a.vx -= (dx / distance) * force;
      b.vx += (dx / distance) * force;
      a.vy -= (dy / distance) * force;
      b.vy += (dy / distance) * force;
    }
    return changed;
  }
}
