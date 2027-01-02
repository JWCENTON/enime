import { diagnosticAccess, createDiagnosticSimulation } from './simulation-access.ts';
import { type Ascension, type Pilot, type Threat } from '../ascension.ts';
import { type Reward } from '../progression.ts';
import { configureBenchmark } from './benchmark-population.ts';
import { stageGuardianLight } from './guardian-light-scenario.ts';
interface ScenarioHost {
  current(): Ascension;
  selected(): Pilot;
  activate(battle: Ascension, paused: boolean, invulnerable: boolean): Promise<void>;
}
/** Local browser diagnostics, installed only by Vite development entry point. */
export function installDeveloperScenarios(host: ScenarioHost) {
  let shotTestTarget: Threat | undefined,
    shotTestDistance = 0;
  const create = (pilot: Pilot = 'nova') => createDiagnosticSimulation(pilot);
  const activeScenarios = new Map<string, () => void | Promise<void>>([
    ['death', () => diagnosticAccess(host.current()).configureScenario({ hp: 0 })],
    [
      'finish-replay',
      () => {
        const battle = host.current();
        const diagnostics = diagnosticAccess(battle);
        diagnostics.configureScenario({ threats: [], bolts: [] });
        stageFinalEncounter(battle, 'finish');
        diagnostics.resetAim();
        return host.activate(battle, false, false);
      },
    ],
  ]);
  function testScenario(kind: string, value?: string | number) {
    const active = activeScenarios.get(kind);
    if (active) return active();
    if (kind === 'aleja-models') return previewAleja(value);
    const battle = create();
    if (kind === 'boundary') {
      return prepareBoundary(battle, value);
    }
    if (kind === 'projectile-clearance') return prepareClearance(battle);
    prepareBossScenario(battle, kind, value);
    if (kind === 'mixed') {
      diagnosticAccess(battle).configureScenario({ level: 14 });
      diagnosticAccess(battle).startLevel();
      configureBenchmark(battle, 50, 'mixed');
      return host.activate(battle, false, false);
    }
    diagnosticAccess(battle).configureScenario({ threats: [] });
    diagnosticAccess(battle).configureScenario({ bolts: [] });
    switch (kind) {
      case 'reward-dragon':
        diagnosticAccess(battle).configureScenario({ distance: 131, x: 0 });
        diagnosticAccess(battle).prepareScenarioTime(131 / 2.2);
        break;
      case 'reward':
        stageReward(battle, value);
        break;
      case 'turn':
        diagnosticAccess(battle).configureScenario({ distance: 31 });
        diagnosticAccess(battle).spawnThreat('scout', -35, 3, 3);
        diagnosticAccess(battle).configureScenario({ barriers: [] });
        break;
      case 'route':
      case 'route-hold': {
        stageRoute(battle, value);
        break;
      }
      case 'finish':
      case 'guardian':
      case 'boss':
      case 'boss-equipped': {
        stageFinalEncounter(battle, kind);
        break;
      }
    }
    diagnosticAccess(battle).resetAim();
    return host.activate(battle, kind === 'route-hold', false);
  }
  function previewAleja(value?: string | number) {
    const [pilot, tier = '1', count = '1'] = String(value).split(':');
    const battle = create(pilot === 'kai' ? 'kai' : 'nova');
    stageRoute(battle, '205:0:2');
    const diagnostics = diagnosticAccess(battle);
    diagnostics.configureScenarioEquipment({
      armorLevel: 1,
      weaponLevel: Number(tier),
      projectileCount: Number(count),
    });
    for (const [kind, archetype, lane, gap] of [
      ['scout', 'flanker', -2.5, 8],
      ['heavy', 'heavy', 2.5, 10],
    ] as const) {
      const threat = diagnostics.spawnThreat(kind, -gap, lane, 2, archetype);
      if (!threat) throw Error('Unable to stage Aleja model');
      Object.assign(threat, battle.world.offset(battle.routeDistanceMeters, lane, 2, gap));
      threat.arrivalRemaining = undefined;
      threat.headingYaw = Math.atan2(-battle.forward.x, -battle.forward.z);
    }
    diagnostics.resetAim();
    return host.activate(battle, true, false);
  }
  function stageRoute(battle: Ascension, value?: string | number) {
    const [distance, lane = '0', level = '1'] = String(value).split(':');
    const diagnostics = diagnosticAccess(battle);
    if (Number(level) !== battle.level) {
      diagnostics.configureScenario({ level: Number(level) });
      diagnostics.startLevel();
      diagnostics.configureScenario({ threats: [], bolts: [] });
    }
    diagnostics.configureScenario({ distance: Number(distance), x: Number(lane), barriers: [] });
  }
  function stageFinalEncounter(battle: Ascension, kind: string) {
    const gap = kind.startsWith('boss') ? 5.1 : 0.1;
    diagnosticAccess(battle).configureScenario({
      distance: battle.routeLengthMeters - gap * 2.2,
    });
    diagnosticAccess(battle).prepareScenarioTime(battle.config.length - gap);
    diagnosticAccess(battle).configureScenario({ barriers: [] });
    if (kind === 'finish') {
      diagnosticAccess(battle).configureScenarioEquipment({
        projectileDamage: 1000,
        fireRate: 6,
      });
    }
  }
  function stageReward(battle: Ascension, value?: string | number) {
    const final = typeof value === 'string' && value.startsWith('final:');
    const reward = final ? String(value).slice(6) : value;
    prepareRewardSector(battle, reward);
    const original = battle.barriers.find(
      (t) => t.reward === reward && (!final || t.activation === 'guardian'),
    );
    if (!original) throw Error('Missing scenario reward');
    const target = { ...original };
    const authored = battle.level === 2;
    const distance = final
      ? target.distanceMeters - 16
      : authored
        ? target.distanceMeters - 12.5
        : 60;
    diagnosticAccess(battle).configureScenario({ distance });
    if (final) diagnosticAccess(battle).prepareScenarioTime(distance / 2.2);
    else if (!authored) target.distanceMeters = 70;
    Object.assign(target, battle.world.at(target.distanceMeters, target.lane, 1.08));
    diagnosticAccess(battle).configureScenario({ barriers: [target], x: target.lane });
  }
  function prepareClearance(battle: Ascension) {
    diagnosticAccess(battle).configureScenario({ threats: [] });
    diagnosticAccess(battle).configureScenario({ distance: 60, barriers: [] });
    const point = battle.world.offset(60, 0, -0.5, 8);
    const forward = battle.world.forward(60);
    diagnosticAccess(battle).configureScenario({
      bolts: [{ ...point, power: 10, vx: forward.x * 30, vy: 0, vz: forward.z * 30 }],
    });
    return host.activate(battle, true, false);
  }
  function prepareRewardSector(battle: Ascension, value?: string | number) {
    if (battle.barriers.some((t) => t.reward === value)) return;
    for (let level = 2; level <= 15; level++) {
      diagnosticAccess(battle).configureScenario({ level });
      diagnosticAccess(battle).startLevel();
      if (battle.barriers.some((t) => t.reward === value)) break;
    }
    diagnosticAccess(battle).configureScenario({ threats: [], bolts: [] });
  }
  function prepareBoundary(battle: Ascension, value?: string | number) {
    diagnosticAccess(battle).configureScenario({ level: Number(value) });
    if (!Number.isInteger(battle.level) || battle.level < 1 || battle.level > 14)
      throw new RangeError('Boundary');
    diagnosticAccess(battle).startLevel();
    diagnosticAccess(battle).configureScenario({ distance: battle.routeLengthMeters });
    diagnosticAccess(battle).configureScenario({ completed: true });
    diagnosticAccess(battle).configureScenario({ threats: [] });
    diagnosticAccess(battle).configureScenario({ barriers: [] });
    return host.activate(battle, false, false);
  }
  function prepareBossScenario(battle: Ascension, kind: string, value?: string | number) {
    if (kind === 'boss' || kind === 'boss-equipped') {
      diagnosticAccess(battle).configureScenario({
        level: [5, 10, 15].includes(Number(value)) ? Number(value) : 5,
      });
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
        for (const reward of equipment) diagnosticAccess(battle).applyScenarioReward(reward);
      }
      diagnosticAccess(battle).startLevel();
    }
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
        projectileBlocker: diagnosticAccess(battle).lastProjectileBlocker(),
      };
    },
    enimeTestScenario: testScenario,
    enimeGuardianLightScenario: (selection: string, hit: boolean) => {
      const battle = create(host.selected());
      stageGuardianLight(battle, selection, hit);
      return host.activate(battle, true, false);
    },
    enimeBenchmark: (population: number, variant = 'scout') => {
      if (variant === 'boss') {
        return testScenario('boss');
      }
      if (variant === 'transition') {
        return testScenario('finish');
      }
      const battle = create();
      // Wawel has an authored limit of twelve. Higher sustained loads use an existing city sector.
      if (variant === 'aleja' || variant === 'dense' || population > 12) {
        diagnosticAccess(battle).configureScenario({
          level: variant === 'dense' ? 8 : variant === 'aleja' ? 2 : 3,
        });
        diagnosticAccess(battle).startLevel();
      }
      diagnosticAccess(battle).configureScenario({
        distance: Math.min(60, battle.routeLengthMeters / 3),
      });
      configureBenchmark(battle, population, variant);
      return host.activate(battle, false, true);
    },
    enimeShotScenario: async (distance: number) => {
      const battle = create(host.selected());
      diagnosticAccess(battle).configureScenario({ distance: 60 });
      diagnosticAccess(battle).configureScenario({ threats: [] });
      diagnosticAccess(battle).configureScenario({ barriers: [] });
      const target = diagnosticAccess(battle).spawnThreat('scout', -distance, 0, 1.3);
      if (!target) throw Error('Unable to stage shot target');
      shotTestTarget = target;
      shotTestDistance = distance;
      Object.assign(target, battle.world.offset(battle.routeDistanceMeters, 0, 1.3, distance));
      target.startGap = distance;
      diagnosticAccess(battle).resetAim();
      await host.activate(battle, true, false);
      return target.id;
    },
    enimeTerrainScenario: (distance: number) => {
      const battle = create(host.selected());
      diagnosticAccess(battle).configureScenario({ distance: distance });
      diagnosticAccess(battle).configureScenario({ threats: [] });
      diagnosticAccess(battle).configureScenario({ barriers: [] });
      for (const [lane, height] of [
        [-2, 1.3],
        [2, 5],
      ]) {
        const t = diagnosticAccess(battle).spawnThreat('scout', -18, lane, height);
        if (t) Object.assign(t, battle.world.offset(distance, lane, height, 7));
      }
      return host.activate(battle, true, false);
    },
  });
  return () =>
    shotTestTarget
      ? { distance: shotTestDistance, hp: shotTestTarget.hp, resolution: shotTestTarget.resolution }
      : undefined;
}
