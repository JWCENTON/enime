import { isStarAvenue } from '../config/star-avenue.ts';
import { isWawelSlice, stageOne } from '../config/stage-one.ts';
import { usesWalkingPilot } from '../config/pilot-presentation.ts';
import { exitFlight } from '../ai/drone-ai.ts';
import { IskraLaserSystem } from './iskra-laser-system.ts';
import { CombatResolutionSystem } from './combat-resolution-system.ts';
import { CombatStats } from './combat-stats.ts';
import { droneProfile } from '../config/enemy-archetypes.ts';
import { distance } from '../physics/vector.ts';
import type { Resolution } from '../steering.ts';
import type { Threat, Barrier, Bolt, CombatEffectKind } from '../ascension-types.ts';
import type { Progression } from '../progression.ts';
import type { WorldSpace } from '../world/world-space.ts';
import type { Vec } from '../steering.ts';
import type { Sector } from '../campaign/encounter-types.ts';
import { DroneMovementSystem } from '../ai/drone-movement-system.ts';
import { ProjectileCombatSystem } from './projectile-combat-system.ts';
import { WeaponSystem } from './weapon-system.ts';
import { dispatchDronePayloads } from '../ai/drone-payload.ts';
import { prepareAimTargets } from '../physics/aim-targets.ts';
import { terrainSlopeDirection } from '../physics/terrain-slope-sampler.ts';
export interface CombatFrame {
  pulse?: boolean;
  playerCenter: Vec;
  playerFoot: Vec;
  forward: Vec;
  world: WorldSpace;
  config: { speed: number };
  routeDistanceMeters: number;
  routeLengthMeters: number;
  sector?: Sector;
  x: number;
  level: number;
  chapterDifficulty: { initialAttackSlots: number; progressionAttackSlots: number };
  threats: Threat[];
  barriers: Barrier[];
  bolts: Bolt[];
  progression: Progression;
  effect(point: Vec, size?: number, impact?: boolean, kind?: CombatEffectKind): void;
  nextId(): number;
}
interface ContactFrame extends CombatFrame {
  height: number;
  damageScale: number;
  destroyPart(part: string): boolean;
  onBossDefeated(threat: Threat): void;
  onKill(): void;
  takeDamage(impact: number, source?: Vec): { health: number; shield: number };
}
export class CombatCoordinator {
  private readonly lasers = new IskraLaserSystem();
  private readonly combatResolution = new CombatResolutionSystem();
  readonly stats = new CombatStats();
  private readonly resolutionCounts: Record<Resolution, number> = {
    SHOT_DOWN: 0,
    PLAYER_IMPACT: 0,
    MISSED_ATTACK: 0,
    DISENGAGED: 0,
    ENVIRONMENT_COLLISION: 0,
  };

  get resolutions(): Readonly<Record<Resolution, number>> {
    return this.resolutionCounts;
  }

  readonly weapons = new WeaponSystem();
  private readonly droneMovement = new DroneMovementSystem();
  private readonly projectileCombat = new ProjectileCombatSystem();
  advanceDrones(
    frame: CombatFrame,
    dt: number,
    previousPlayer: Vec,
    difficulty: number,
    visible?: (t: Threat) => boolean,
  ) {
    return this.droneMovement.advance(
      frame.threats,
      dt,
      {
        player: frame.playerCenter,
        previousPlayer,
        pulse: frame.pulse,
        forward: frame.forward,
        world: frame.world,
        speedScale: frame.config.speed * difficulty,
        routeDistance: frame.routeDistanceMeters,
        lane: frame.x,
        trackAfter: frame.sector?.trackAfter ?? 0.68,
        guardianLaser: isStarAvenue(frame.sector),
        detonateOnRelease: isStarAvenue(frame.sector),
        lockedCharge: isWawelSlice(frame.sector),
        activeLimit: isWawelSlice(frame.sector)
          ? frame.routeDistanceMeters / frame.routeLengthMeters > 0.55
            ? stageOne.lateAttackSlots
            : stageOne.initialAttackSlots
          : frame.sector
            ? Math.max(frame.chapterDifficulty.initialAttackSlots, frame.sector.activeLimit - 1) +
              Math.floor(
                (frame.chapterDifficulty.progressionAttackSlots * frame.routeDistanceMeters) /
                  frame.routeLengthMeters,
              )
            : 4 + Math.floor((4 * frame.routeDistanceMeters) / frame.routeLengthMeters),
        visible,
      },
      (point, size) => frame.effect(point, size),
    );
  }
  releaseDronePayloads(frame: CombatFrame) {
    if (isWawelSlice(frame.sector) || isStarAvenue(frame.sector) || frame.pulse) return;
    dispatchDronePayloads(
      frame.threats,
      {
        player: frame.playerCenter,
        forward: frame.forward,
        world: frame.world,
        wawel: isWawelSlice(frame.sector),
      },
      frame.nextId,
      (point, size) => frame.effect(point, size),
      isWawelSlice(frame.sector) ? stageOne.maxThreats : undefined,
    );
  }
  get lastProjectileBlocker() {
    return this.projectileCombat.lastBlocker;
  }
  get projectileResolutions() {
    return { ...this.projectileCombat.resolutions };
  }
  aimAndFire(frame: CombatFrame, dt: number) {
    const targets = prepareAimTargets(frame.progression, frame.x, frame.barriers, frame.threats);
    frame.bolts.push(
      ...this.weapons.fire(
        dt,
        frame.playerFoot,
        terrainSlopeDirection(frame.world, frame.routeDistanceMeters, frame.x),
        frame.progression,
        frame.level,
        targets,
        usesWalkingPilot(frame.sector),
      ),
    );
  }
  advanceShots(
    frame: CombatFrame,
    dt: number,
    previous: Map<number, Vec>,
    obstacle?: (x: number, y: number, z: number, radius: number) => boolean,
  ) {
    return this.projectileCombat.advance(frame.bolts, dt, {
      player: frame.playerCenter,
      world: frame.world,
      previous,
      threats: frame.threats,
      barriers: frame.barriers,
      level: frame.level,
      avenue: isStarAvenue(frame.sector),
      wawel: isWawelSlice(frame.sector),
      nearby: (p) => this.droneMovement.nearby(p),
      effect: (point, size, kind) => frame.effect(point, size, false, kind),
      obstacle,
    });
  }
  private resolveDeath(frame: ContactFrame, t: Threat) {
    if (t.bossPart && frame.destroyPart(t.bossPart)) {
      frame.onBossDefeated(t);
    }
    if (t.bossPart === 'guardian')
      for (const escort of frame.threats)
        if (escort.guardianEscort && escort.hp > 0) {
          escort.laser = undefined;
          exitFlight(escort, frame.forward);
        }
    t.resolution = 'SHOT_DOWN';
    t.state = 'DESTROYED';
    if (!t.environmentFlight) {
      frame.onKill();
      this.stats.kill(t);
    }
    frame.effect(t, t.kind === 'scout' ? 0.8 : 2);
    this.missileSplash(frame, t);
  }

  private missileSplash(frame: ContactFrame, t: Threat) {
    if (t.kind === 'missile')
      for (const other of frame.threats)
        if (
          other !== t &&
          !other.resolution &&
          !other.environmentFlight &&
          !other.arrivalRemaining &&
          distance(other, t) < 3 &&
          !other.barrierHp &&
          !other.escortRemaining &&
          !(frame.level === 1 && other.bossPart === 'guardian')
        )
          other.hp -= 35;
  }
  resolveContacts(
    frame: ContactFrame,
    previous: Map<number, Vec>,
    previousPlayer: Vec,
    difficulty: number,
  ) {
    if (isWawelSlice(frame.sector) || isStarAvenue(frame.sector))
      this.lasers.advance(frame, (t) => {
        const damage = frame.takeDamage((t.bossPart ? 10 : 4) * difficulty, t.laser?.origin ?? t);
        this.stats.impact(t, damage.health, damage.shield);
        frame.effect(frame.playerCenter, 0.6, true);
      });
    return this.combatResolution.advance(
      frame.threats,
      {
        player: frame.playerCenter,
        previousPlayer,
        pulse: frame.pulse,
        forward: frame.forward,
        height: frame.height,
        previous,
        nearMiss: isWawelSlice(frame.sector)
          ? (threat, point, factor) => {
              frame.effect(point, 1, true);
              if (frame.world.lineClear(point, frame.playerCenter)) {
                const damage = frame.takeDamage(
                  droneProfile(threat.kind, threat.archetype, threat.definition).impact *
                    frame.damageScale *
                    difficulty *
                    factor,
                );
                this.stats.impact(threat, damage.health, damage.shield);
              }
            }
          : undefined,
      },
      (t) => this.resolveDeath(frame, t),
      (t) => {
        const impact =
          droneProfile(t.kind, t.archetype, t.definition).impact * frame.damageScale * difficulty;
        const damage = frame.takeDamage(impact, previous.get(t.id) ?? t);
        this.stats.impact(t, damage.health, damage.shield);
        frame.effect(t, t.kind === 'scout' ? 1 : 2.4, true);
      },
      this.resolutionCounts,
    );
  }
}
