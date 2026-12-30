export type AttackState =
  | 'FORMATION'
  | 'REPOSITION'
  | 'ATTACK'
  | 'EVADE'
  | 'EXIT'
  | 'APPROACH'
  | 'ACQUIRE_TARGET'
  | 'TRACK'
  | 'ATTACK_TELEGRAPH'
  | 'COMMIT_ATTACK'
  | 'INTERCEPT'
  | 'IMPACT'
  | 'EXPLODE'
  | 'DESTROYED'
  | 'DISENGAGE';
export type Resolution =
  'SHOT_DOWN' | 'PLAYER_IMPACT' | 'MISSED_ATTACK' | 'DISENGAGED' | 'ENVIRONMENT_COLLISION';
export interface Vec {
  x: number;
  y: number;
  z: number;
}
export interface SteeringThreat extends Vec {
  vx: number;
  vy: number;
  vz: number;
  kind: 'scout' | 'heavy' | 'missile';
  state: AttackState;
  age: number;
  readable: number;
  telegraph: number;
  radius: number;
  target: Vec;
  resolution?: Resolution;
}
const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));
export function sweptContact(a: Vec, b: Vec, p: Vec, q: Vec, radius: number) {
  const x = a.x - p.x,
    y = a.y - p.y,
    z = a.z - p.z,
    dx = b.x - q.x - x,
    dy = b.y - q.y - y,
    dz = b.z - q.z - z;
  const length = dx * dx + dy * dy + dz * dz;
  const t = length ? clamp(-(x * dx + y * dy + z * dz) / length, 0, 1) : 0;
  return x * x + y * y + z * z >= 0 && Math.hypot(x + t * dx, y + t * dy, z + t * dz) <= radius;
}
