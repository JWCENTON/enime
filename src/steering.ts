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
export function steer(
  t: SteeringThreat,
  dt: number,
  player: Vec,
  velocity: Vec,
  visible: boolean,
  scale: number,
  delayedScout = false,
) {
  t.age += dt;
  t.readable = visible ? t.readable + dt : 0;
  const distance = player.z - t.z;
  if (distance < -0.2) {
    t.state = 'EXIT';
    t.vx = t.x >= 0 ? 3 : -3;
    t.vy = 0.8;
    return;
  }
  if (t.state === 'APPROACH' && distance < (t.kind === 'scout' && delayedScout ? 8.5 : 19))
    t.state = 'ACQUIRE_TARGET';
  if (t.state === 'ACQUIRE_TARGET') t.state = 'TRACK';
  if (t.state === 'TRACK' && distance < 9 && t.readable >= 1.5) {
    t.state = 'ATTACK_TELEGRAPH';
    t.telegraph = t.age;
  }
  if (t.state === 'ATTACK_TELEGRAPH' && t.age - t.telegraph >= 0.9 && t.readable >= 1.5)
    t.state = 'COMMIT_ATTACK';
  if (t.state === 'COMMIT_ATTACK') t.state = 'INTERCEPT';
  const committed = t.state === 'INTERCEPT';
  const tracking = t.state !== 'APPROACH';
  const predict = committed ? 0.12 : clamp(distance / 5, 0, 0.65);
  t.target = {
    x: clamp(player.x + velocity.x * predict, -4.5, 4.5),
    y: clamp(player.y + velocity.y * predict, 0.7, 8),
    z: player.z,
  };
  const speed = Math.min(
    7,
    (t.kind === 'missile'
      ? 4.5
      : t.kind === 'heavy'
        ? committed
          ? 4.8
          : 1.55
        : committed
          ? 2.7
          : 1.0) * scale,
  );
  const desiredX = tracking ? clamp((t.target.x - t.x) * 1.6, -speed * 0.8, speed * 0.8) : t.vx;
  const desiredY = tracking
    ? clamp((t.target.y - t.y) * 1.6, -speed * 0.7, speed * 0.7)
    : Math.sin(t.age * 1.35 + t.x) * 0.12;
  const acceleration = committed ? (t.kind === 'heavy' ? 1.5 : 1.1) : 3.5;
  t.vx += clamp(desiredX - t.vx, -acceleration * dt, acceleration * dt);
  t.vy += clamp(desiredY - t.vy, -acceleration * dt, acceleration * dt);
  t.vz += clamp(speed - t.vz, -acceleration * dt, acceleration * dt);
  t.x = clamp(t.x + t.vx * dt, -5.5, 5.5);
  t.y = clamp(t.y + t.vy * dt, 0.5, 9);
  t.z += t.vz * dt;
}
