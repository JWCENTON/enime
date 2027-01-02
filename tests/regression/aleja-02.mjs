import assert from 'node:assert/strict';
import { scenarioSimulation } from '../fixtures-simulation.mjs';
import { geographicWorld } from '../../src/world/geography.ts';
import { avenue } from '../../src/config/star-avenue.ts';
const first = scenarioSimulation('kai', 42, 'HARD', undefined, geographicWorld);
for (const route of ['012', '013', '014', '023', '024', '034', '123', '124', '134', '234', '-']) {
  const b = scenarioSimulation('kai', 42, 'HARD', { ...first.save(), level: 2 }, geographicWorld);
  assert.deepEqual(
    b.barriers.map((t) => t.reward),
    ['rate', 'armor', 'damage', 'health', 'double', 'shield'],
  );
  let max = 0,
    laser = 0,
    wave = 0,
    pulse = 0,
    t = 0,
    shots = 0,
    prior = '',
    arrival = 0;
  for (; t < 60 * 155 && !b.ended && !b.completed; t++) {
    const s = b.stars,
      n = s.next;
    let x = 0;
    if (b.routeDistanceMeters > 66 && n >= 0)
      x = route.includes(String(n)) ? avenue.plates[n].lane : 3.4;
    const guard = b.threats.find((t) => t.bossPart === 'guardian');
    if (guard) {
      assert.equal(b.bossName, 'ŻĄDŁO');
      assert.ok(!b.threats.some((t) => t.kind === 'missile'));
      const v = b.world.toView(b.routeDistanceMeters, guard);
      x = v.x;
      const phase = guard.laser?.phase;
      if (phase === 'WARNING') laser++;
      if (phase === 'PULSE' && prior !== 'PULSE') {
        assert.equal(prior, 'WARNING');
        shots++;
      }
      prior = phase;
    }
    b.step(1 / 60, x);
    if (s.remaining) {
      if (!pulse) wave = b.threats.length;
      pulse++;
      max = Math.max(max, b.threats.length);
      if (pulse === 22) arrival = b.threats.filter((t) => t.age === 0 && t.kind === 'scout').length;
    }
  }
  console.log({
    route,
    pulse,
    wave,
    max,
    arrival,
    laser,
    shots,
    t: t / 60,
    hp: b.hp,
    done: b.completed,
    dist: b.routeDistanceMeters,
  });
  assert.equal(pulse, route === '-' ? 0 : 360);
  assert.ok(route === '-' ? arrival === 0 : arrival > 0 && arrival <= 5);
  assert.ok(max <= avenue.maxThreats);
  assert.ok(shots > 0);
  assert.ok(b.completed);
}
