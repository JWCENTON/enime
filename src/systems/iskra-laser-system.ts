import type { Threat } from '../ascension-types.ts';
import type { Vec } from '../steering.ts';
import { iskra, iskraAnchor, iskraCombatActive } from '../config/iskra.ts';
import { stageOne } from '../config/stage-one.ts';
import { LaserCycle } from '../physics/iskra-combat.ts';
import { add, dot, scale, subtract } from '../physics/vector.ts';
import type { WorldSpace } from '../world/world-space.ts';
import { affectedByPulse } from './star-avenue.ts';

import { isStarAvenue, zadloPort } from '../config/star-avenue.ts';
import type { Sector } from '../campaign/encounter-types.ts';
interface LaserFrame {
  sector?: Sector;
  pulse?: boolean;
  playerCenter: Vec;
  forward: Vec;
  world: WorldSpace;
  routeDistanceMeters: number;
  routeLengthMeters: number;
  threats: Threat[];
}
interface Cycle {
  cycle: LaserCycle;
  side: boolean;
  fired: boolean;
}
/** One lock, one pulse, and one damage decision, using the same physical socket as the model. */
export class IskraLaserSystem {
  private readonly cycles = new WeakMap<Threat, Cycle>();
  advance(frame: LaserFrame, onHit: (threat: Threat) => void) {
    let charging = frame.threats.find(
      (t) => t.hp > 0 && !t.resolution && t.laser?.phase === 'WARNING',
    );
    for (const threat of frame.threats) {
      if (isStarAvenue(frame.sector) && threat.bossPart !== 'guardian') continue;
      if (frame.pulse && affectedByPulse(threat)) {
        threat.laser = undefined;
        this.cycles.delete(threat);
        continue;
      }
      if (threat.kind === 'missile' || threat.environmentFlight) continue;
      if (charging && charging !== threat && !threat.laser) continue;
      this.advanceThreat(threat, frame, onHit);
      if (threat.laser?.phase === 'WARNING') charging = threat;
    }
  }
  private eligible(t: Threat, frame: LaserFrame, state: Cycle) {
    const readiness =
      t.bossPart === 'guardian' && !state.fired
        ? stageOne.guardianOpeningSeconds
        : t.initialScout
          ? stageOne.initialScoutReadiness
          : 0.15;
    const ahead = dot(subtract(t, frame.playerCenter), frame.forward);
    return (
      t.hp > 0 &&
      !t.resolution &&
      t.state !== 'EXIT' &&
      t.readable > readiness &&
      ahead > 2 &&
      ahead < 26 &&
      iskraCombatActive(t, frame.world.surfaceHeight(t.x, t.z)) &&
      !t.environmentFlight &&
      (!state.fired || t.bossPart === 'guardian')
    );
  }
  private finishPulse(t: Threat) {
    if (t.laser?.phase === 'PULSE') {
      if (t.age < t.laser.until) return true;
      t.laser = { ...t.laser, phase: 'FADE', until: t.age + 0.16 };
      return true;
    }
    return t.laser?.phase === 'FADE' && t.age < t.laser.until;
  }
  private advanceThreat(t: Threat, frame: LaserFrame, onHit: (threat: Threat) => void) {
    const guardian = t.bossPart === 'guardian';
    const heavy = t.kind === 'heavy';
    const warning = guardian ? iskra.guardianWarning : iskra.scoutWarning;
    let state = this.cycles.get(t);
    if (!state) {
      state = { cycle: new LaserCycle(warning, iskra.cooldown), side: false, fired: false };
      this.cycles.set(t, state);
    }
    if (this.finishPulse(t)) return;
    const clear = this.eligible(t, frame, state);
    const yaw = t.headingYaw ?? Math.atan2(frame.playerCenter.x - t.x, frame.playerCenter.z - t.z);
    const origin = isStarAvenue(frame.sector)
      ? zadloPort(t, yaw, state.side)
      : iskraAnchor(t, yaw, heavy, heavy ? (state.side ? 'Laser_R' : 'Laser_L') : 'Laser_C');
    const travel = Math.min(frame.routeLengthMeters - frame.routeDistanceMeters, 2.2 * warning);
    const target = add(frame.playerCenter, scale(frame.forward, travel));
    const pulse = state.cycle.tick(t.age, origin, target, clear, (_a, b) =>
      frame.world.lineClear(origin, { ...b, y: frame.playerCenter.y }),
    );
    const locked = state.cycle.warningTarget;
    t.laser = locked
      ? {
          phase: 'WARNING',
          origin,
          target: { ...locked, y: frame.playerCenter.y },
          until: state.cycle.warningUntil ?? t.age,
        }
      : undefined;
    if (!pulse) return;
    const endpoint = { ...pulse.target, y: frame.playerCenter.y };
    t.laser = { phase: 'PULSE', origin, target: endpoint, until: t.age + 0.16 };
    state.side = !state.side;
    state.fired = true;
    if (
      laserTouches(origin, endpoint, frame.playerCenter, 0.5) &&
      frame.world.lineClear(origin, frame.playerCenter)
    )
      onHit(t);
  }
}
export function laserTouches(a: Vec, b: Vec, p: Vec, radius: number) {
  const dx = b.x - a.x,
    dz = b.z - a.z;
  const length = dx * dx + dz * dz;
  const q = length ? Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / length)) : 0;
  return Math.hypot(p.x - a.x - dx * q, p.z - a.z - dz * q) <= radius;
}
