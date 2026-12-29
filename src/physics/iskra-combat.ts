// Pure simulation helpers. Positions and radii are world metres on the XZ plane.
export type PointXZ = Readonly<{ x: number; z: number }>;
type DamageSource = 'direct' | 'splash' | 'chain' | 'contact' | 'environment';

export function guardianDamage(power: number, source: DamageSource, zone: 'eye' | 'armor'): number {
  return zone === 'eye' && source === 'direct' && Number.isFinite(power) && power > 0 ? power : 0;
}

// Returns time of first contact as a fraction of the current simulation tick.
// Pass the eye centre at each end of the tick, including the model's yaw.
export function eyeContact(
  from: PointXZ,
  to: PointXZ,
  eyeFrom: PointXZ,
  eyeTo: PointXZ,
  radius: number,
): number {
  const x = from.x - eyeFrom.x;
  const z = from.z - eyeFrom.z;
  const dx = to.x - eyeTo.x - x;
  const dz = to.z - eyeTo.z - z;
  const c = x * x + z * z - radius * radius;
  if (c <= 0) return 0;
  const a = dx * dx + dz * dz;
  const b = x * dx + z * dz;
  const d = b * b - a * c;
  if (a === 0 || b >= 0 || d < 0) return Infinity;
  const t = c / (-b + Math.sqrt(d));
  return t <= 1 ? t : Infinity;
}

export type LaserPulse = Readonly<{ origin: PointXZ; target: PointXZ }>;
export class LaserCycle {
  private pending?: { target: PointXZ; fireAt: number };
  private readyAt = 0;
  private readonly warningSeconds: number;
  private readonly cooldownSeconds: number;
  constructor(warningSeconds: number, cooldownSeconds: number) {
    this.warningSeconds = warningSeconds;
    this.cooldownSeconds = cooldownSeconds;
    if (!(warningSeconds > 0 && cooldownSeconds > 0)) throw new RangeError('Invalid laser timing');
  }
  get warningTarget(): PointXZ | undefined {
    return this.pending?.target;
  }
  get warningUntil(): number | undefined {
    return this.pending?.fireAt;
  }
  reset(): void {
    this.pending = undefined;
    this.readyAt = 0;
  }

  // Use simulation time. Recheck line of sight to the locked point before firing.
  tick(
    now: number,
    origin: PointXZ,
    pilot: PointXZ,
    visibleAndArmed: boolean,
    clear: (origin: PointXZ, target: PointXZ) => boolean,
  ): LaserPulse | undefined {
    if (!visibleAndArmed || !clear(origin, this.pending?.target ?? pilot)) {
      this.pending = undefined;
      return;
    }
    if (!this.pending) {
      if (now >= this.readyAt)
        this.pending = { target: Object.freeze({ ...pilot }), fireAt: now + this.warningSeconds };
      return;
    }
    if (now < this.pending.fireAt) return;
    const target = this.pending.target;
    this.pending = undefined;
    this.readyAt = now + this.cooldownSeconds;
    return { origin: { ...origin }, target };
  }
}

// One wave at each threshold. Consume crossed thresholds even if no safe approach exists.
export class EscortWaves {
  private next = 0;
  private static readonly thresholds = [0.7, 0.35] as const;
  update(healthRatio: number, livingEscorts: number, freeSlots: number): number {
    if (healthRatio <= 0 || this.next >= EscortWaves.thresholds.length) return 0;
    const before = this.next;
    while (
      this.next < EscortWaves.thresholds.length &&
      healthRatio <= EscortWaves.thresholds[this.next]
    ) {
      this.next++;
    }
    return this.next === before ? 0 : Math.max(0, Math.min(2 - livingEscorts, freeSlots));
  }
  get consumed(): number {
    return this.next;
  }
  restore(consumed: number): void {
    if (!Number.isInteger(consumed) || consumed < 0 || consumed > EscortWaves.thresholds.length)
      throw new RangeError('Invalid escort checkpoint');
    this.next = consumed;
  }
}
