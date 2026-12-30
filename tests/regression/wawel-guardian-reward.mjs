import assert from 'node:assert/strict';
import { scenarioSimulation, scenario } from '../fixtures-simulation.mjs';
import { geographicWorld } from '../../src/world/geography.ts';
import { SimulationClock } from '../../src/core/simulation-clock.ts';

for (const reward of ['boost-double', 'boost-rate']) {
  const battle = scenarioSimulation('nova', 42, 'HARD', undefined, geographicWorld);
  const access = scenario(battle);
  const offer = battle.barriers.find((b) => b.activation === 'guardian' && b.reward === reward);
  assert(offer);
  access.configureScenario({
    distance: offer.distanceMeters,
    x: offer.lane,
    threats: [],
    barriers: [{ ...offer, hp: 0, unlocked: true }],
    bolts: [],
  });
  access.prepareScenarioTime(offer.distanceMeters / 2.2);
  battle.step(1 / 60, offer.lane);
  const collected = battle.time;
  assert.equal(battle.temporaryBoosts.pending, reward);
  assert.equal(battle.progression.projectileCount, 1);
  assert.equal(battle.progression.fireRate, 1.5);
  for (let i = 0; i < 600; i++) battle.step(1 / 60, 3.7, 0, () => false);
  assert(battle.threats.some((t) => t.bossPart === 'guardian'));
  assert.equal(battle.temporaryBoosts.pending, reward);
  assert.equal(battle.temporaryBoosts.rateSeconds, 0);
  assert.equal(battle.temporaryBoosts.doubleSeconds, 0);
  assert.equal(battle.persistent().progression.projectileCount, 1);
  assert.equal(battle.persistent().progression.fireRate, 1.5);
  for (let i = 0; i < 120 && battle.temporaryBoosts.pending; i++)
    battle.step(1 / 60, 3.7, 0, () => true);
  const activated = battle.time;
  const duration = reward === 'boost-double' ? 8 : 10;
  const seconds = () =>
    reward === 'boost-double'
      ? battle.temporaryBoosts.doubleSeconds
      : battle.temporaryBoosts.rateSeconds;
  assert.equal(battle.temporaryBoosts.pending, undefined);
  assert(Math.abs(seconds() - duration) < 0.02);
  assert.equal(battle.progression.projectileCount, reward === 'boost-double' ? 2 : 1);
  assert.equal(battle.progression.fireRate, reward === 'boost-rate' ? 1.5 * 1.3 : 1.5);
  const clock = new SimulationClock();
  clock.advance(1, 1, false, () => assert.fail('paused'));
  assert.equal(battle.time, activated);
  for (let i = 0; i < Math.ceil((duration + 0.1) * 60) && !battle.ended && !battle.completed; i++)
    battle.step(1 / 60, 3.7, 0, () => true);
  assert.equal(seconds(), 0);
  assert.equal(battle.temporaryBoosts.pending, undefined);
  assert(battle.restart());
  assert.equal(battle.temporaryBoosts.pending, undefined);
  assert.equal(seconds(), 0);
  assert.equal(battle.progression.projectileCount, 1);
  console.log(reward, { collected, activated, duration, expired: activated + duration });
}
const first = scenarioSimulation('kai', 42, 'HARD', undefined, geographicWorld);
let shown, warning, pulse;
for (let i = 0; i < 600; i++) {
  first.step(1 / 60, 0, 0, () => true);
  const t = first.threats.find((t) => t.initialScout);
  if (!t) continue;
  if (shown === undefined && !t.arrivalRemaining) shown = first.time;
  if (warning === undefined && t.laser?.phase === 'WARNING') warning = first.time;
  if (t.laser?.phase === 'PULSE') {
    pulse = first.time;
    break;
  }
}
assert(pulse - shown >= 2.5);
assert(pulse - warning >= 0.8);
assert(first.hp < 100);
console.log('PASS: first active scout reaction and warning', { shown, warning, pulse });
