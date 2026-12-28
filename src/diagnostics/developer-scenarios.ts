import { Ascension, type Pilot, type Threat } from '../ascension.ts';
import { applyReward, type Reward } from '../progression.ts';
import { geographicWorld } from '../world/geography.ts';
interface ScenarioHost {
  current(): Ascension;
  selected(): Pilot;
  activate(battle: Ascension, paused: boolean, invulnerable: boolean): void;
}
/** Local browser diagnostics, installed only by Vite development entry point. */
export function installDeveloperScenarios(host: ScenarioHost) {
  let shotTestTarget: Threat | undefined,
    shotTestDistance = 0;
  const create = (pilot: Pilot = 'nova') =>
    new Ascension(pilot, 12345, 'HARD', undefined, geographicWorld);
  function testScenario(kind: string, value?: string | number) {
    if (kind === 'death') {
      host.current().hp = 0;
      return;
    }
    const battle = create();
    if (kind === 'boundary') {
      battle.level = Number(value);
      if (!Number.isInteger(battle.level) || battle.level < 1 || battle.level > 14)
        throw new RangeError('Boundary');
      battle.startLevel();
      battle.routeDistanceMeters = battle.routeLengthMeters;
      battle.completed = true;
      battle.threats = [];
      battle.barriers = [];
      host.activate(battle, false, false);
      return;
    }
    if (kind === 'boss' || kind === 'boss-equipped') {
      battle.level = [5, 10, 15].includes(Number(value)) ? Number(value) : 5;
      if (kind === 'boss-equipped') {
        const equipment: Reward[] = [
          'rate',
          'damage',
          'double',
          'armor',
          'shield',
          'rate',
          'damage',
          'armor',
          'pierce',
        ];
        if (battle.level >= 10)
          equipment.push('triple', 'explosive', 'rate', 'armor', 'shield', 'damage');
        if (battle.level >= 15)
          equipment.push('electricity', 'regeneration', 'rate', 'armor', 'damage');
        for (const reward of equipment) applyReward(battle.progression, reward, battle.level);
      }
      battle.startLevel();
    }
    if (kind === 'mixed') {
      battle.level = 14;
      battle.startLevel();
      battle.configureBenchmark(50, 'mixed');
      host.activate(battle, false, false);
      return;
    }
    battle.threats = [];
    battle.bolts = [];
    switch (kind) {
      case 'reward': {
        const target = battle.barriers.find((t) => t.reward === value);
        if (!target) throw Error('Missing scenario reward');
        battle.routeDistanceMeters = 60;
        target.distanceMeters = 70;
        Object.assign(target, battle.world.at(70, target.lane, 1.08));
        battle.barriers = [target];
        battle.x = target.lane;
        break;
      }
      case 'turn':
        battle.routeDistanceMeters = 31;
        battle.spawnThreat('scout', -35, 3, 3);
        battle.barriers = [];
        break;
      case 'route':
        battle.routeDistanceMeters = Number(value);
        battle.barriers = [];
        break;
      case 'finish':
      case 'boss':
      case 'boss-equipped': {
        const gap = kind.startsWith('boss') ? 5.1 : 0.1;
        battle.routeDistanceMeters = battle.routeLengthMeters - gap * 2.2;
        battle.prepareScenarioTime(battle.config.length - gap);
        battle.barriers = [];
        if (kind === 'finish') {
          battle.progression.projectileDamage = 1000;
          battle.progression.fireRate = 6;
        }
        break;
      }
    }
    battle.aim.reset(battle.forward);
    host.activate(battle, false, false);
  }
  Object.assign(window, {
    enimeSnapshot: () => {
      const battle = host.current();
      return {
        distance: battle.routeDistanceMeters,
        forward: battle.forward,
        lane: battle.x,
        barriers: battle.barriers.map((t) => ({ ...t })),
        bolts: battle.bolts.map((b) => ({ ...b })),
        threats: battle.threats.map((t) => ({ ...t })),
        playerBlocked: battle.world.solid(battle.playerCenter, 0.45),
      };
    },
    enimeTestScenario: testScenario,
    enimeBenchmark: (population: number, variant = 'scout') => {
      if (variant === 'boss') {
        testScenario('boss');
        return;
      }
      if (variant === 'transition') {
        testScenario('finish');
        return;
      }
      const battle = create();
      if (variant === 'dense') {
        battle.level = 8;
        battle.startLevel();
      }
      battle.routeDistanceMeters = Math.min(60, battle.routeLengthMeters / 3);
      battle.configureBenchmark(population, variant);
      host.activate(battle, false, true);
    },
    enimeShotScenario: (distance: number) => {
      const battle = create(host.selected());
      battle.routeDistanceMeters = 60;
      battle.threats = [];
      battle.barriers = [];
      const target = battle.spawnThreat('scout', -distance, 0, 1.3);
      if (!target) throw Error('Unable to stage shot target');
      shotTestTarget = target;
      shotTestDistance = distance;
      Object.assign(target, battle.world.offset(battle.routeDistanceMeters, 0, 1.3, distance));
      target.startGap = distance;
      battle.aim.reset(battle.forward);
      host.activate(battle, true, false);
      return target.id;
    },
    enimeTerrainScenario: (distance: number) => {
      const battle = create(host.selected());
      battle.routeDistanceMeters = distance;
      battle.threats = [];
      battle.barriers = [];
      for (const [lane, height] of [
        [-2, 1.3],
        [2, 5],
      ]) {
        const t = battle.spawnThreat('scout', -18, lane, height);
        if (t) Object.assign(t, battle.world.offset(distance, lane, height, 7));
      }
      host.activate(battle, true, false);
    },
  });
  return () =>
    shotTestTarget
      ? { distance: shotTestDistance, hp: shotTestTarget.hp, resolution: shotTestTarget.resolution }
      : undefined;
}
