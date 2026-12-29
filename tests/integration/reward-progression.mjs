import { scenarioSimulation, scenario } from '../fixtures-simulation.mjs';
import assert from 'node:assert/strict';
import { applyReward, heightLimit, initialProgression } from '../../src/progression.ts';
const b = scenarioSimulation('nova');
scenario(b).configureScenario({ barriers: [] });
scenario(b).configureScenario({ threats: [] });
for (let i = 0; i < 1000; i++) {
  scenario(b).configureScenario({ threats: [] });
  scenario(b).configureScenario({ bolts: [] });
  scenario(b).spawnThreat('scout');
  b.threats.at(-1).hp = 0;
  b.step(1 / 600, 0);
}
assert.equal(b.kills, 1000);
assert.equal(b.physicalHeight, 1.7);
assert.equal(b.damage, 10);
assert.equal(b.progression.fireRate, 1.5);
const p = initialProgression();
applyReward(p, 'rate', 1);
assert.equal(p.physicalHeight, 1.7);
const rate = p.fireRate;
applyReward(p, 'tactical', 1);
assert.equal(p.fireRate, rate);
assert.equal(p.physicalHeight, 1.7);
assert.equal(applyReward(p, 'exo', 1), false);
const c = scenarioSimulation('nova');
c.step(5.01, 0);
const a = c.barriers.find((t) => t.reward === 'boost-rate'),
  other = c.barriers.find((t) => t.pair === a.pair && t !== a);
a.unlocked = true;
other.unlocked = true;
assert(scenario(c).collectReward(a));
assert(!scenario(c).collectReward(other));
assert.equal(c.progression.fireRate, 1.5 * 1.3);
assert.equal(c.temporaryBoosts.rateSeconds, 10);
assert.equal(c.save().progression.fireRate, 1.5);
scenario(c).configureScenario({ completed: true });
c.next();
const restored = scenarioSimulation('kai', 1, 'HARD', c.persistent());
assert.equal(restored.pilot, 'nova');
assert.equal(restored.progression.fireRate, 1.5);
assert.equal(restored.level, 2);
scenario(restored).configureScenario({ hp: 0 });
restored.step(0.01, 0);
assert(restored.retry());
assert.equal(restored.progression.fireRate, 1.5);
const skipped = scenarioSimulation();
skipped.step(5.01, 0);
skipped.barriers.forEach((t) => (t.z = 5));
skipped.step(0.01, 0);
assert.equal(skipped.claimedPairs.size, 0);
const migrated = scenarioSimulation('kai', 1, 'HARD', {
  version: 1,
  pilot: 'nova',
  level: 1,
  lives: 2,
  stage: 6,
  energy: 100,
  damage: 50,
  lost: false,
  seed: 1,
});
assert.equal(migrated.physicalHeight, 1.7);
assert.equal(migrated.damage, 10);
assert.equal(migrated.lives, 2);
assert.equal(migrated.pilot, 'nova');
console.log(
  'PASS: 1000 kills without growth or damage, independent upgrades, cap, exclusive rewards, skip, checkpoint, migration',
);
