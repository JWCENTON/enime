import type { SteeringThreat } from './steering.ts';
export class DroneGrid<T extends SteeringThreat> {
  private cells = new Map<string, T[]>();
  private cellSize: number;
  constructor(cellSize = 2) {
    this.cellSize = cellSize;
  }
  private cell(n: number) {
    return Math.floor(n / this.cellSize);
  }
  private key(x: number, y: number, z: number) {
    return x + ',' + y + ',' + z;
  }
  rebuild(items: T[]) {
    this.cells.clear();
    for (const t of items) {
      if (t.resolution) continue;
      const key = this.key(this.cell(t.x), this.cell(t.y), this.cell(t.z));
      const cell = this.cells.get(key);
      if (cell) cell.push(t);
      else this.cells.set(key, [t]);
    }
  }
  nearby(t: { x: number; y: number; z: number }) {
    const x = this.cell(t.x),
      y = this.cell(t.y),
      z = this.cell(t.z),
      out: T[] = [];
    for (let i = -1; i <= 1; i++)
      for (let j = -1; j <= 1; j++)
        for (let k = -1; k <= 1; k++) {
          const cell = this.cells.get(this.key(x + i, y + j, z + k));
          if (cell) out.push(...cell);
        }
    return out;
  }
  separate(items: T[], dt: number) {
    for (let pass = 0; pass < 4; pass++) {
      this.rebuild(items);
      const order = new Map(items.map((t, i) => [t, i]));
      for (const a of items) {
        if (a.resolution || a.kind === 'missile') continue;
        for (const b of this.nearby(a)) {
          if ((order.get(b) ?? 0) <= (order.get(a) ?? 0) || b.resolution || b.kind === 'missile')
            continue;
          let dx = b.x - a.x,
            dy = b.y - a.y,
            dz = b.z - a.z;
          let distance = Math.hypot(dx, dy, dz);
          const minimum = a.radius + b.radius;
          if (distance < 0.00001) {
            dx = 1e-5;
            dy = 0;
            dz = 0;
            distance = 1e-5;
          }
          if (distance < minimum) {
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
            const force = Math.min(0.35, dt * 4);
            a.vx -= (dx / distance) * force;
            b.vx += (dx / distance) * force;
            a.vy -= (dy / distance) * force;
            b.vy += (dy / distance) * force;
          }
        }
      }
    }
    for (const t of items) {
      t.x = Math.max(-5.5, Math.min(5.5, t.x));
      t.y = Math.max(0.5, Math.min(9, t.y));
    }
  }
}
