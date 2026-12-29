import assert from 'node:assert/strict';
import { StageOneBoosts } from '../../src/systems/stage-one-boosts.ts';
import { initialProgression } from '../../src/progression.ts';
import { scenarioSimulation, scenario } from '../fixtures-simulation.mjs';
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
assert.equal(boosts.firstClear(base), false);
assert.equal(base.projectileDamage, 10.5);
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
