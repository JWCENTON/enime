import { scenarioSimulation, scenario } from '../fixtures-simulation.mjs';
import assert from 'node:assert/strict';
import playable from '../../assets/world/krakow/wawel-playable-v0981.json' with { type: 'json' };
import fs from 'node:fs';
import { Route } from '../../src/navigation.ts';
import {
  routeLengthMeters,
  routeDurationSeconds,
  TRAVEL_SPEED_METERS_PER_SECOND,
} from '../../src/route-metrics.ts';
import { firstPairs, initialProgression, applyReward } from '../../src/progression.ts';
import { krakow } from '../../src/krakow.ts';
for (let n = 1; n <= 15; n++) {
  assert(
    Math.abs(routeLengthMeters(n) / TRAVEL_SPEED_METERS_PER_SECOND - routeDurationSeconds(n)) <
      1e-8,
  );
  assert.equal(krakow[n - 1].duration, routeDurationSeconds(n));
}
const b = scenarioSimulation();
b.step(1, 0);
assert(Math.abs(b.routeDistanceMeters - 2.2) < 1e-8);
assert(Math.abs(b.routeLengthMeters - playable.length) < 0.001);
assert(!JSON.stringify(firstPairs).includes('growth'));
assert(!JSON.stringify(krakow).includes('growth'));
const p = initialProgression();
applyReward(p, 'tactical', 1);
assert.equal(p.physicalHeight, 1.7);
for (const distance of [5, 10, 20, 30, 40, 50]) {
  const game = scenarioSimulation();
  scenario(game).configureScenario({ threats: [] });
  scenario(game).configureScenario({ barriers: [] });
  scenario(game).spawnThreat('scout', -distance, 0, 1.0);
  const target = game.threats.at(-1);
  target.z = 2.5 - distance;
  target.hp = 10;
  scenario(game).configureScenario({ bolts: [{ x: 0, y: 1, z: 2.5, power: 10, vz: -30 }] });
  for (let i = 0; i < 120 && target.hp > 0; i++) game.step(1 / 60, 0, 0, () => true);
  assert(target.hp <= 0, 'distance ' + distance);
}
console.log(
  'PASS: 15 measured route lengths, fixed human height, removed growth, long-range hits 5–50m',
);

const first = JSON.parse(
  fs.readFileSync('assets/world/krakow/wawel-playable-v0981.json', 'utf8'),
).points;
const chapters = JSON.parse(fs.readFileSync('assets/world/krakow/chapter-sectors.json', 'utf8'));
for (let level = 1; level <= 15; level++) {
  const points = level === 1 ? first : chapters[level - 1].route;
  const route = new Route(points.map(([x, z]) => ({ x, z })));
  assert(Math.abs(route.length - routeLengthMeters(level)) < 0.001);
}
const traversal = scenarioSimulation();
scenario(traversal).configureScenario({ threats: [] });
scenario(traversal).configureScenario({ barriers: [] });
while (!traversal.completed) {
  scenario(traversal).configureScenario({ hp: traversal.maxHp });
  traversal.step(0.25, 0, 0, () => false);
  assert(traversal.time < routeDurationSeconds(1) + 60);
  const guardian = traversal.threats.find((t) => t.bossPart === 'guardian');
  if (guardian && traversal.routeDistanceMeters === traversal.routeLengthMeters) guardian.hp = 0;
}
assert.equal(traversal.routeDistanceMeters, traversal.routeLengthMeters);
console.log('PASS: all measured lengths match source geometry; completion at physical endpoint');

const obstructed = scenarioSimulation();
scenario(obstructed).configureScenario({ threats: [] });
scenario(obstructed).configureScenario({ barriers: [] });
scenario(obstructed).spawnThreat('scout', -20, 0, 1.0);
const protectedTarget = obstructed.threats.at(-1);
protectedTarget.hp = 10;
scenario(obstructed).configureScenario({ bolts: [{ x: 0, y: 1, z: 2.5, power: 10, vz: -30 }] });
for (let step = 0; step < 40; step++)
  obstructed.step(
    1 / 60,
    0,
    0,
    () => true,
    (_x, _y, z) => z > -9 && z < -8,
  );
assert.equal(protectedTarget.hp, 10);
console.log('PASS: an intervening solid obstacle blocks the projectile');

const legacyHuman = scenarioSimulation('nova', 1, 'HARD', {
  version: 2,
  pilot: 'nova',
  level: 20,
  lives: 2,
  progression: { ...initialProgression(), physicalHeight: 3.1 },
  lost: false,
  seed: 1,
});
assert.equal(legacyHuman.physicalHeight, 1.7);
