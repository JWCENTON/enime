import { scenarioSimulation, scenario } from '../fixtures-simulation.mjs';
import assert from 'node:assert/strict';
import { sweptContact } from '../../src/steering.ts';
const fresh = (kind) => {
  const b = scenarioSimulation();
  scenario(b).configureScenario({ threats: [] });
  scenario(b).configureScenario({ barriers: [] });
  scenario(b).configureScenarioEquipment({ projectileDamage: 0 });
  scenario(b).spawnThreat(kind, -15, 2.5, 2);
  return b;
};
for (const kind of ['scout', 'heavy']) {
  const b = fresh(kind);
  let committed = false;
  const id = b.threats[0].id;
  for (let i = 0; i < 1800 && b.threats.some((t) => t.id === id); i++) {
    b.step(1 / 30, 0, 0, () => true);
    committed ||= b.threats.some((t) => t.id === id && t.state === 'INTERCEPT');
  }
  assert(committed, kind + ' commits');
  assert.equal(b.resolutions.PLAYER_IMPACT, 1);
  assert.equal(b.kills, 0);
  assert(b.hp < 100);
}
const invisible = fresh('heavy');
for (let i = 0; i < 1200; i++) invisible.step(1 / 30, 0, 0, () => false);
assert.equal(invisible.hp, 100);
const shot = fresh('heavy');
shot.threats[0].hp = 0;
shot.step(0.1, 0, 0, () => true);
assert.equal(shot.kills, 1);
assert.equal(shot.resolutions.PLAYER_IMPACT, 0);
const missed = fresh('scout');
missed.threats[0].z = 4;
for (let i = 0; i < 60; i++) missed.step(0.1, 0, 0, () => true);
assert(missed.resolutions.MISSED_ATTACK >= 1);
assert.equal(missed.kills, 0);
assert(
  sweptContact(
    { x: 0, y: 1, z: 0 },
    { x: 0, y: 1, z: 5 },
    { x: 0, y: 1, z: 2.5 },
    { x: 0, y: 1, z: 2.5 },
    0.6,
  ),
);
assert(
  !sweptContact(
    { x: 0, y: 1, z: 0 },
    { x: 0, y: 1, z: 5 },
    { x: 3, y: 1, z: 2.5 },
    { x: 3, y: 1, z: 2.5 },
    0.6,
  ),
);
assert(
  sweptContact(
    { x: 0, y: 5, z: 0 },
    { x: 0, y: 5, z: 5 },
    { x: 0, y: 5, z: 2.5 },
    { x: 0, y: 5, z: 2.5 },
    0.6,
  ),
);
console.log(
  'PASS: scout/heavy commitment and single damage, invisible threat, shot-down, missed attack, swept collision, flight',
);
