import assert from 'node:assert/strict';
import { scenarioSimulation, scenario } from '../fixtures-simulation.mjs';
import { geographicWorld } from '../../src/world/geography.ts';
import { footprint, Route } from '../../src/navigation.ts';
import { WorldSpace } from '../../src/world/world-space.ts';
const polygon = [
  { x: -1, z: -5 },
  { x: 1, z: -5 },
  { x: 1, z: -4 },
  { x: -1, z: -4 },
];
const route = new Route([
  { x: 0, z: 0 },
  { x: 0, z: -20 },
]);
const rail = { ...footprint(polygon, 1), id: 'rail', kind: 'rail', ballistic: false };
const wall = { ...footprint(polygon, 5), id: 'wall', kind: 'wall' };
const a = { x: 0, y: 1, z: 0 },
  b = { x: 0, y: 1, z: -10 };
const w = new WorldSpace(route, () => 0, [rail]);
assert(w.sweepFootprints(a, b, 0.1) < Infinity);
assert(w.ballisticClear(a, b));
const solid = new WorldSpace(route, () => 0, [wall]);
assert(!solid.ballisticClear(a, b));
assert.equal(solid.footprintImpact(a, b, 0.04, true).blocker.id, 'wall');
const original = scenarioSimulation('nova', 12345, 'HARD', undefined, geographicWorld);
for (const offer of original.barriers)
  for (const start of [0, -Math.sign(offer.lane) * 3.7]) {
    let latest = 0;
    for (let phase = 0; phase < 40; phase += 5) {
      const game = scenarioSimulation('nova', 12345, 'HARD', undefined, geographicWorld),
        d = scenario(game);
      d.setEncounterSource(() => {});
      d.configureScenario({ threats: [], barriers: [] });
      for (let i = 0; i < phase; i++) game.step(1 / 60, start);
      const began = game.time;
      d.configureScenario({
        distance: offer.distanceMeters - 29,
        threats: [],
        barriers: [{ ...offer }],
        x: start,
      });
      let openedAt;
      for (
        let i = 0;
        i < 800 && game.routeDistanceMeters < offer.distanceMeters + 1.6 && !game.ended;
        i++
      ) {
        game.step(1 / 60, i < 48 ? start : offer.lane);
        if (openedAt === undefined && game.barriers[0]?.unlocked) openedAt = game.time - began;
      }
      assert.equal(game.claimedPairs.size, 1, `${offer.distanceMeters} ${offer.reward}`);
      assert(openedAt !== undefined);
      latest = Math.max(latest, openedAt);
    }
    console.log(
      offer.distanceMeters,
      offer.lane,
      offer.reward,
      'hits required',
      Math.ceil(offer.hp / 10),
      'start',
      start,
      'opens at',
      latest.toFixed(2),
    );
  }
console.log(
  `PASS: movement-only rail, full ballistic wall, ${original.barriers.length} independently reachable actual reward paths`,
);
