import { scenarioSimulation, scenario } from '../fixtures-simulation.mjs';
import assert from 'node:assert/strict';
import { scoutHealth } from '../../src/ai/threat-factory.ts';
import { pilotModel } from '../../src/pilot-model.ts';
import { DroneGrid } from '../../src/drone-grid.ts';
import { Route, blocked, footprint } from '../../src/navigation.ts';
const battle = scenarioSimulation();
scenario(battle).configureScenario({ threats: [] });
scenario(battle).configureScenario({ barriers: [] });
for (const x of [0, 1.1, 2.2]) scenario(battle).spawnThreat('scout', -15, x, 1);
scenario(battle).configureScenario({ bolts: [{ x: 0, y: 1, z: -14.8, power: 10 }] });
battle.step(0.02, 0);
assert.equal(battle.kills, 2);
assert(battle.threats.some((t) => t.x > 1.8 && t.hp === 10));
assert.equal(scoutHealth(1), 10);
assert.equal(scoutHealth(2), 15);
assert.equal(scoutHealth(3), 20);
const heavy = scenarioSimulation();
scenario(heavy).spawnThreat('scout');
scenario(heavy).spawnThreat('heavy');
assert.equal(heavy.threats.at(-1).hp, 300);
const a = heavy.threats[0],
  b = heavy.threats[1];
b.x = a.x;
b.y = a.y;
b.z = a.z;
const grid = new DroneGrid();
grid.separate([a, b], 1 / 60);
assert(Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) >= a.radius + b.radius - 0.001);
for (const pilot of ['kai', 'nova']) {
  const game = scenarioSimulation(pilot);
  for (let stage = 1; stage <= 12; stage++) {
    scenario(game).evolve(stage);
    assert(pilotModel(game.pilot, stage).startsWith(pilot));
  }
  const restored = scenarioSimulation('kai', 1, 'HARD', game.persistent());
  assert.equal(restored.pilot, pilot);
  scenario(restored).configureScenario({ hp: 0 });
  restored.step(0.01, 0);
  assert(restored.retry());
  assert.equal(restored.pilot, pilot);
}
const route = new Route([
  { x: 0, z: 0 },
  { x: 0, z: -20 },
  { x: 10, z: -30 },
]);
assert(route.frame(25).angle > 0);
assert.equal(route.at(route.length).x, 10);
const building = footprint(
  [
    { x: 2, z: 0 },
    { x: 4, z: 0 },
    { x: 4, z: -4 },
    { x: 2, z: -4 },
  ],
  10,
);
assert(blocked({ x: 1.9, z: -2 }, 0.3, 1, [building]));
assert(!blocked({ x: 0, z: -2 }, 0.3, 1, [building]));
console.log(
  'PASS: one shot, bounded splash, heavy HP, separation, pilot identity/checkpoints, route and collision',
);
