import type { Ascension } from '../ascension.ts';
import { guardianLights, lightPosition } from '../config/guardian-lights.ts';
import { ProjectileCombatSystem } from '../systems/projectile-combat-system.ts';
import { diagnosticAccess } from './simulation-access.ts';

/** Exercise a real weak-point collision and retain the frame for visual inspection. */
export function stageGuardianLight(battle: Ascension, selection: string, hit: boolean) {
  const diagnostics = diagnosticAccess(battle);
  diagnostics.configureScenario({
    distance: battle.routeLengthMeters,
    barriers: [],
    threats: [],
    bolts: [],
  });
  const t = diagnostics.spawnThreat('heavy', -8, 0, 1.8);
  if (!t) throw new Error('Guardian scenario population');
  const light = guardianLights.find((item) => item.id === selection);
  if (!light && selection !== 'armor') throw new Error('Unknown weak point');
  const forward = battle.forward;
  const yaw = Math.atan2(-forward.x, -forward.z);
  const turn = light?.id.startsWith('rear') ? Math.sign(light.x) * 0.31 : 0;
  Object.assign(t, battle.world.offset(battle.routeLengthMeters, 0, 1.8, 8), {
    bossPart: 'guardian',
    headingYaw: yaw + turn,
    hp: 240,
    max: 240,
    age: 10,
    arrivalRemaining: 0,
  });
  const point = lightPosition(
    t,
    t.headingYaw ?? yaw,
    light ?? { id: 'armor', x: 0.55, y: 0, z: 0, radius: 0 },
  );
  const origin = { x: point.x - forward.x * 5, y: point.y, z: point.z - forward.z * 5 };
  if (hit) {
    new ProjectileCombatSystem().advance(
      [{ ...origin, power: 10, vx: forward.x * 30, vy: 0, vz: forward.z * 30, remainingRange: 65 }],
      0.25,
      {
        player: battle.playerCenter,
        world: battle.world,
        previous: new Map(),
        threats: [t],
        barriers: [],
        level: 1,
        wawel: true,
        nearby: () => [],
        effect: () => {},
      },
    );
  }
  diagnostics.resetAim();
}
