import { avenue as street } from '../config/star-avenue.ts';
import { EscortWaves } from '../physics/iskra-combat.ts';
import { stageOne } from '../config/stage-one.ts';
import type { Archetype } from '../config/enemy-archetypes.ts';
import type { SpawnThreat } from './boss-controller.ts';
import type { Threat } from '../ascension-types.ts';
import type { WorldSpace } from '../world/world-space.ts';
import { terrainSlopeDirection } from '../physics/terrain-slope-sampler.ts';
import { add, distance, normalize, rightOf, scale, subtract } from '../physics/vector.ts';

const profiles: Readonly<
  Record<
    number,
    { name: string; archetype: Archetype; hp: number; strafe: number; interval: number }
  >
> = {
  1: { name: 'SENTINEL', archetype: 'heavy', hp: 130, strafe: 0.6, interval: 9 },
  2: { name: 'RAVEN', archetype: 'flanker', hp: 160, strafe: 1.4, interval: 8 },
  3: { name: 'LANCER', archetype: 'sniper', hp: 190, strafe: 0.8, interval: 7 },
  4: { name: 'BASTION', archetype: 'shield', hp: 220, strafe: 0.5, interval: 7 },
  6: { name: 'WRAITH', archetype: 'hunter', hp: 250, strafe: 1.8, interval: 7 },
  7: { name: 'FORGE', archetype: 'carrier', hp: 280, strafe: 0.7, interval: 6 },
  8: { name: 'VORTEX', archetype: 'elite', hp: 320, strafe: 2, interval: 6 },
  9: { name: 'PHANTOM', archetype: 'flanker', hp: 350, strafe: 2.2, interval: 6 },
  11: { name: 'AEGIS', archetype: 'shield', hp: 400, strafe: 1, interval: 5 },
  12: { name: 'BALLISTA', archetype: 'sniper', hp: 440, strafe: 1.5, interval: 5 },
  13: { name: 'HIVE', archetype: 'carrier', hp: 480, strafe: 1.2, interval: 5 },
  14: { name: 'WARDEN', archetype: 'elite', hp: 520, strafe: 2.5, interval: 4 },
};

/** A surviving guardian remains a physical target until its health is exhausted. */
export class SectorGuardianController {
  private profile?: (typeof profiles)[number];
  private threat?: Threat;
  private defeated = false;
  private cooldown = 0;
  private wawel = false;
  private escortsLaunched = false;
  private avenue = false;
  private escorts = new EscortWaves();
  private escortThreats: Threat[] = [];
  reset(level: number, wawel = false, avenue = false) {
    this.avenue = avenue;
    this.wawel = wawel;
    this.escortsLaunched = false;
    this.escorts = new EscortWaves();
    this.escortThreats = [];
    this.profile = wawel
      ? {
          name: 'ISKRA PANCERNA',
          archetype: 'heavy',
          hp: stageOne.guardianHealth,
          strafe: 0.7,
          interval: 8,
        }
      : avenue
        ? { name: 'ŻĄDŁO', archetype: 'flanker', hp: street.guardianHp, strafe: 2.15, interval: 8 }
        : profiles[level];
    this.threat = undefined;
    this.defeated = false;
    this.cooldown = 0;
  }
  get name() {
    return this.threat ? (this.profile?.name ?? '') : '';
  }
  get complete() {
    return this.defeated;
  }
  advance(time: number, duration: number, dt: number, spawn: SpawnThreat) {
    if (!this.profile || this.defeated || time < duration) return;
    if (!this.threat) {
      const threat = spawn(
        'heavy',
        this.avenue ? -16 : -24,
        0,
        this.avenue ? 1.95 : 1.2,
        this.profile.archetype,
      );
      if (!threat) return;
      threat.bossPart = 'guardian';
      threat.guardianStrafe = this.profile.strafe;
      threat.hp = threat.max = this.profile.hp;
      if (this.avenue) {
        threat.radius = 1.6;
        threat.barrierHp = street.shieldHp;
      }
      this.threat = threat;
      this.cooldown = this.profile.interval;
    }
    if (this.wawel) {
      this.advanceWawelEscort(spawn);
      return;
    }
    if (this.avenue) {
      this.advanceAvenueEscort(this.threat, spawn);
      return;
    }
    if (this.threat.readable < 1.5 || (this.cooldown -= dt) > 0) return;
    this.cooldown = this.profile.interval;
    spawn('missile', -28, 0, 1.2);
  }
  private advanceAvenueEscort(threat: Threat, spawn: SpawnThreat) {
    if (threat.hp <= 0 || threat.barrierHp !== 0 || threat.escortRemaining === undefined) return;
    if (!this.escortsLaunched) {
      for (const lane of [-2.7, 2.7]) {
        if (this.escortThreats.some((escort) => escort.escortLane === lane)) continue;
        const scout = spawn('scout', -15.5, lane, 2.1, 'scout');
        if (scout) {
          scout.guardianEscort = true;
          scout.escortGuardianId = threat.id;
          scout.escortLane = lane;
          scout.arrivalRemaining = street.arrivalSeconds;
          this.escortThreats.push(scout);
        }
      }
      this.escortsLaunched = this.escortThreats.length === 2;
    }
    threat.escortRemaining = 2 - this.escortThreats.filter((escort) => escort.hp <= 0).length;
  }
  private advanceWawelEscort(spawn: SpawnThreat) {
    const t = this.threat;
    if (!t || t.hp <= 0) return;
    this.escortThreats = this.escortThreats.filter((escort) => escort.hp > 0 && !escort.resolution);
    const count = this.escorts.update(t.hp / t.max, this.escortThreats.length, 2);
    for (let i = 0; i < count; i++) {
      const escort = spawn('scout', -38 - i * 4, i % 2 ? 3 : -3, 5, 'scout');
      if (escort) {
        escort.guardianEscort = true;
        this.escortThreats.push(escort);
      }
    }
  }
  destroy() {
    if (!this.threat || this.defeated) return false;
    this.defeated = true;
    return true;
  }
}

/** A linked support drone holds a reachable, forward arena lane until destroyed. */
export function moveAvenueEscort(threat: Threat, world: WorldSpace, dt: number) {
  const distanceMeters = world.route.length;
  const target = world.offset(distanceMeters, threat.escortLane ?? 0, 0, 11.5);
  target.y = world.surfaceHeight(target.x, target.z) + 1.8;
  const delta = subtract(target, threat);
  const velocity = scale(normalize(delta), Math.min(4, distance(target, threat) * 2));
  const next = add(threat, scale(velocity, dt));
  if (!world.solid(next, threat.radius)) Object.assign(threat, next);
  else threat.y += 2.5 * dt;
  Object.assign(threat, { vx: velocity.x, vy: velocity.y, vz: velocity.z });
  threat.age += dt;
  threat.headingYaw = Math.atan2(
    -world.forward(distanceMeters).x,
    -world.forward(distanceMeters).z,
  );
  threat.state = 'TRACK';
}

export function moveGuardian(threat: Threat, world: WorldSpace, dt: number) {
  const distanceMeters = world.route.length;
  const player = world.at(distanceMeters, 0, 1.05);
  const forward = terrainSlopeDirection(world, distanceMeters, 0);
  const side = rightOf(forward);
  const target = add(
    add(player, scale(forward, threat.radius > 1.5 ? 12 + 3 * Math.sin(threat.age * 0.5) : 10)),
    scale(
      side,
      (threat.bossPart?.endsWith('L') ? -2 : threat.bossPart?.endsWith('R') ? 2 : 0) +
        Math.sin(threat.age * 0.7) * (threat.guardianStrafe ?? 0.3),
    ),
  );
  if (threat.bossPart === 'guardian' && threat.radius > 1.5)
    target.y = world.surfaceHeight(target.x, target.z) + threat.radius + 0.15;
  const delta = subtract(target, threat);
  const speed = Math.min(3.2, distance(target, threat) * 1.5);
  let velocity = scale(normalize(delta), speed);
  const next = add(threat, scale(velocity, dt));
  if (
    world.solid(next, threat.radius) ||
    world.sweepFootprints(threat, next, threat.radius) !== Infinity
  ) {
    velocity = { x: 0, y: 2.5, z: 0 };
  }
  const position = add(threat, scale(velocity, dt));
  if (!world.solid(position, threat.radius)) Object.assign(threat, position);
  Object.assign(threat, { vx: velocity.x, vy: velocity.y, vz: velocity.z });
}
