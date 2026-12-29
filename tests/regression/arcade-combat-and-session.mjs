import { scenarioSimulation, scenario } from '../fixtures-simulation.mjs';
import assert from 'node:assert/strict';
import { Route, footprint } from '../../src/navigation.ts';
import { RouteValidator } from '../../src/world/route-validator.ts';
import { geographicWorld } from '../../src/world/geography.ts';
import { WorldSpace } from '../../src/world/world-space.ts';
import { terrainSlopeDirection } from '../../src/physics/terrain-slope-sampler.ts';
import { WeaponSystem } from '../../src/systems/weapon-system.ts';
import { ProjectileCombatSystem } from '../../src/systems/projectile-combat-system.ts';
import { initialProgression, applyReward, canReward } from '../../src/progression.ts';
import { capsuleHealth } from '../../src/config/reward-durability.ts';
import { GameSessionController } from '../../src/core/game-session-controller.ts';
import { CampaignEncounterSystem } from '../../src/campaign/campaign-encounter-system.ts';
import { krakow } from '../../src/krakow.ts';
import { playerConfig } from '../../src/config/combat.ts';
import fs from 'node:fs';
const validator = new RouteValidator();
const a = { x: 0, z: 0 },
  b = { x: 0, z: -10 },
  c = { x: 10, z: -10 };
assert(validator.inspect([a, b, a]).some((i) => i.kind === 'BACKTRACK'));
assert(validator.inspect([a, a, b]).some((i) => i.kind === 'DUPLICATE'));
assert(!validator.inspect([a, b, c]).some((i) => i.kind === 'BACKTRACK'));
assert(validator.connection(a, b));
assert(
  validator.inspect([a, b], (d) => d > 3 && d < 4).some((i) => i.kind === 'BUILDING_COLLISION'),
);
for (let level = 1; level <= 15; level++) {
  const world = geographicWorld(level);
  assert.deepEqual(
    validator.inspect(
      world.route.points,
      (d) => world.solidKind(world.at(d, 0, 0.9), 0.45) === 'BUILDING_HIT',
    ),
    [],
  );
}
const route = new Route([a, { x: 0, z: -100 }]);
for (const slope of [-0.2, 0, 0.2]) {
  const world = new WorldSpace(route, (_x, z) => -z * slope);
  const direction = terrainSlopeDirection(world, 0, 0);
  assert(Math.abs(direction.y / -direction.z - slope) < 1e-8);
  for (const fps of [15, 30, 60, 120]) {
    const progression = initialProgression();
    const foot = world.at(0);
    const shot = new WeaponSystem().fire(1, foot, direction, progression, 1, [])[0];
    const target = {
      ...world.at(10, 0, 1.05),
      id: 1,
      kind: 'scout',
      radius: 0.42,
      hp: 10,
      max: 10,
      vx: 0,
      vz: 1,
    };
    const high = { ...target, id: 2, y: target.y + 3 };
    const frame = {
      player: foot,
      world,
      previous: new Map(),
      threats: [high, target],
      barriers: [],
      level: 1,
      nearby: () => [],
      effect: () => {},
    };
    const combat = new ProjectileCombatSystem();
    let bolts = [shot];
    for (let i = 0; i < fps && bolts.length; i++) bolts = combat.advance(bolts, 1 / fps, frame);
    assert.equal(target.hp, 10);
    assert.equal(high.hp, 0);
    assert.equal(combat.resolutions.DRONE_HIT, 1);
  }
}
const timing = [];
for (const rewards of [
  [],
  ['rate'],
  ['damage'],
  ['double'],
  ['triple'],
  ['rate', 'double'],
  ['damage', 'triple'],
  ['rate', 'damage', 'triple', 'pierce', 'explosive'],
]) {
  const p = initialProgression();
  rewards.forEach((r) => applyReward(p, r, 1));
  for (let pair = 0; pair < 4; pair++) {
    const hp = capsuleHealth(1, pair, 'armor');
    const world = new WorldSpace(route);
    const capsule = { ...world.at(8, 0, 1.08), id: 1, hp, max: hp };
    const weapon = new WeaponSystem();
    const combat = new ProjectileCombatSystem();
    let bolts = [],
      elapsed = 0;
    const frame = {
      player: world.at(0),
      world,
      previous: new Map(),
      threats: [],
      barriers: [capsule],
      level: 1,
      nearby: () => [],
      effect: () => {},
    };
    while (capsule.hp > 0 && elapsed < 15) {
      bolts.push(...weapon.fire(1 / 60, world.at(0), world.forward(0), p, 1, []));
      bolts = combat.advance(bolts, 1 / 60, frame);
      elapsed += 1 / 60;
    }
    assert(capsule.hp <= 0);
    timing.push({ rewards, pair: pair + 1, hp, seconds: +elapsed.toFixed(3) });
  }
}
fs.mkdirSync('artifacts/v0.9.6', { recursive: true });
fs.writeFileSync('artifacts/v0.9.6/capsule-timing.json', JSON.stringify(timing, null, 2));
const session = new GameSessionController();
session.start();
session.pause();
session.openModal();
session.closeModal();
assert.equal(session.state, 'PAUSED');
session.resume();
assert.equal(session.state, 'PLAYING');
session.synchronize(false, false, true);
assert.equal(session.state, 'GUARDIAN_FIGHT');
for (const sector of krakow.filter((s) => !s.boss)) {
  const encounter = new CampaignEncounterSystem();
  encounter.reset(sector.level);
  const threats = [];
  const spawn = (kind) => {
    const t = { kind, hp: 100, max: 100, readable: 0 };
    threats.push(t);
    return t;
  };
  encounter.advance(sector.duration, 1, 1, spawn, () => 0.5);
  const guardian = threats.find((t) => t.bossPart === 'guardian');
  assert(guardian);
  assert(!encounter.canFinish(true));
  assert(!encounter.destroyPart('unknown', spawn));
  assert(encounter.destroyPart('guardian', spawn));
  assert(encounter.canFinish(true));
  assert(!encounter.destroyPart('guardian', spawn));
}
assert.equal(playerConfig.humanHeight, 1.7);
console.log(
  'PASS: 15 route audits, slope and height at 4 frame rates, 32 capsule trials, modal state and 12 guardian gates',
);
import { decodeSave } from '../../src/persistence/save-game-service.ts';
const last = scenarioSimulation('nova', 123, 'HARD', {
  version: 2,
  pilot: 'nova',
  level: 15,
  lives: 2,
  seed: 123,
  lost: false,
  progression: initialProgression(),
});
scenario(last).configureScenario({ completed: true });
const checkpoint = last.persistent();
assert.equal(checkpoint.level, 15);
assert.equal(checkpoint.chapterCompleted, true);
assert.equal(decodeSave(JSON.stringify(checkpoint)).status, 'valid');
const restored = scenarioSimulation('kai', 1, 'HARD', checkpoint);
assert(restored.completed);
assert.equal(restored.pilot, 'nova');
assert.equal(restored.lives, 2);
assert.equal(restored.threats.length, 0);
assert(restored.next());
assert.equal(restored.level, 16);
assert.equal(restored.sector, undefined);
for (let level = 1; level <= 15; level++) {
  const world = geographicWorld(level);
  const d = world.route.length * 0.42;
  const p = world.at(d, 1, 1.2);
  const q = world.fromView(d, world.toView(d, p));
  assert(Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z) < 1e-8);
}
console.log('PASS: explicit endless-mode confirmation survives reload; inverse view transform');

// An intervening hill is presentation terrain; a mapped solid footprint is still an obstacle.
for (const wall of [false, true]) {
  const ridge = new WorldSpace(
    route,
    (_x, z) => (z < -4 && z > -8 ? 12 : 0),
    wall
      ? [
          footprint(
            [
              { x: -2, z: -5 },
              { x: 2, z: -5 },
              { x: 2, z: -6 },
              { x: -2, z: -6 },
            ],
            5,
          ),
        ]
      : [],
  );
  const target = { ...ridge.at(12, 0, 7), id: 100, kind: 'scout', hp: 10, max: 10, vx: 0, vz: 1 };
  const shot = new WeaponSystem().fire(
    1,
    ridge.at(0),
    ridge.forward(0),
    initialProgression(),
    1,
    [],
  )[0];
  const effects = [];
  const combat = new ProjectileCombatSystem();
  const remaining = combat.advance([shot], 1, {
    player: ridge.at(0),
    world: ridge,
    previous: new Map(),
    threats: [target],
    barriers: [],
    level: 1,
    nearby: () => [],
    effect: (point) => effects.push(point),
  });
  assert.equal(remaining.length, 0);
  assert.equal(target.hp, wall ? 10 : 0);
  assert.equal(combat.resolutions[wall ? 'BUILDING_HIT' : 'DRONE_HIT'], 1);
  if (!wall) assert.equal(effects[0].y, target.y);
}
const capped = initialProgression();
for (let i = 0; i < 30; i++) {
  applyReward(capped, 'rate', 1);
  applyReward(capped, 'damage', 1);
}
assert(capped.fireRate <= 3.7 && capped.projectileDamage <= 36);
assert(applyReward(capped, 'rate', 16));
console.log('PASS: XZ ridge and solid footprint, altitude-aligned impact, chapter upgrade budget');

import { planRewardPairs } from '../../src/systems/reward-planner.ts';
for (let level = 1; level <= 15; level++) {
  const entry = initialProgression();
  for (let i = 0; i < 3; i++) applyReward(entry, 'rate', 1);
  const plan = planRewardPairs(level, entry);
  let branches = [entry];
  for (const pair of plan) {
    const next = [];
    for (const state of branches) {
      next.push(state);
      for (const reward of pair.offers) {
        assert(
          canReward(state, reward, level),
          'planned reward remains valid on every earlier path',
        );
        const choice = structuredClone(state);
        applyReward(choice, reward, level);
        next.push(choice);
      }
    }
    branches = next;
  }
}
console.log('PASS: all planned capsule choices remain valid across prior paths');
