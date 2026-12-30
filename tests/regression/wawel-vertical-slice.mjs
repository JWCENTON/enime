import assert from 'node:assert/strict';
import { StageOneBoosts } from '../../src/systems/stage-one-boosts.ts';
import { initialProgression } from '../../src/progression.ts';
import { scenarioSimulation, scenario } from '../fixtures-simulation.mjs';
import { iskraAnchor } from '../../src/config/iskra.ts';
import { walkingWeaponMount } from '../../src/config/weapons.ts';
import { geographicWorld } from '../../src/world/geography.ts';

const boosts = new StageOneBoosts();
const base = initialProgression();
boosts.activate('boost-shield');
assert.equal(boosts.blockImpact(), true);
assert.equal(boosts.blockImpact(), false);
boosts.advance(2);
boosts.activate('boost-rate');
boosts.activate('boost-double');
assert.equal(boosts.effective(base).fireRate, 1.5 * 1.3);
assert.equal(boosts.effective(base).projectileCount, 2);
boosts.advance(10);
assert.equal(boosts.effective(base).projectileCount, 1);
assert.equal(boosts.effective(base).fireRate, 1.5 * 1.3);
boosts.advance(12);
assert.equal(boosts.effective(base), base);
assert.equal(boosts.firstClear(base), true);
assert.equal(base.projectileDamage, 10.5);
assert.equal(boosts.status.firstClearGranted, true);
boosts.reset();
assert.equal(boosts.firstClear(base), false);
assert.equal(boosts.status.firstClearGranted, false);
assert.equal(base.projectileDamage, 10.5);
for (const pilot of ['kai', 'nova']) {
  for (const seed of [1, 42, 12345]) {
    const idle = scenarioSimulation(pilot, seed, 'HARD', undefined, geographicWorld);
    for (let i = 0; i < 181; i++) idle.step(1 / 60, 0);
    assert.equal(idle.kills, 0);
    assert.equal(idle.threats.length, 1);
    assert.equal(idle.threats[0].hp, 10);
    assert.equal(idle.threats[0].arrivalRemaining, 0);
    assert(idle.world.toView(idle.routeDistanceMeters, idle.threats[0]).x < -1);
  }
}
console.log('PASS: both stationary pilots must deliberately align with the first active ISKRA');
const battle = scenarioSimulation('nova', 42, 'HARD', undefined, geographicWorld);
assert.equal(battle.hp, 100);
assert.equal(battle.lives, 3);
assert.equal(battle.damage, 10);
assert.equal(battle.progression.projectileCount, 1);
assert(battle.barriers.every((b) => b.reward.startsWith('boost-')));
for (let i = 0; i < 20; i++) scenario(battle).spawnThreat('scout');
assert.equal(battle.threats.length, 12);
assert(battle.threats.every((t) => t.hp === 10));
for (let i = 0; i < 1200 && !battle.ended; i++) {
  battle.step(1 / 30, Math.sin(i / 30) * 2.4);
  assert(battle.threats.length <= 12);
}
console.log(
  'PASS: ISKRA population, one-hit HP, temporary boost lifetimes, one-use shield and permanent first-clear idempotence',
);

function finishFirstSector(saved) {
  const b = scenarioSimulation('nova', 42, 'HARD', saved, geographicWorld);
  const diagnostics = scenario(b);
  diagnostics.configureScenario({
    distance: b.routeLengthMeters - 0.1,
    threats: [],
    barriers: [],
    bolts: [],
  });
  diagnostics.prepareScenarioTime(b.config.length - 0.05);
  diagnostics.resetAim();
  for (let i = 0; i < 1500 && !b.completed && !b.ended; i++) {
    const guardian = b.threats.find((t) => t.bossPart === 'guardian');
    const eye = guardian && iskraAnchor(guardian, guardian.headingYaw ?? 0, true, 'Eye');
    const lane = eye
      ? b.x -
        walkingWeaponMount.lateral +
        (eye.x - b.playerCenter.x) * -b.forward.z +
        (eye.z - b.playerCenter.z) * b.forward.x
      : 0;
    b.step(1 / 30, lane);
  }
  assert(b.completed, 'The actual guardian must be defeated by ordinary shots');
  return b;
}
const clear = finishFirstSector();
assert.equal(clear.damage, 10.5);
assert.equal(clear.temporaryBoosts.firstClearGranted, true);
const checkpoint = clear.persistent();
assert.equal(checkpoint.level, 2);
assert.equal(checkpoint.progression.projectileDamage, 10.5);
const restored = scenarioSimulation('kai', 33, 'HARD', checkpoint, geographicWorld);
assert.equal(restored.pilot, 'nova');
assert.equal(restored.damage, 10.5);
const replay = finishFirstSector({ ...checkpoint, level: 1 });
assert.equal(replay.damage, 10.5);
assert.equal(replay.temporaryBoosts.firstClearGranted, false);
console.log(
  'PASS: physical guardian defeat awards permanent bonus exactly once across reload and replay',
);
