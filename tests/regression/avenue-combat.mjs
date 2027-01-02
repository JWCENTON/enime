import assert from 'node:assert/strict';
import { scenarioSimulation } from '../fixtures-simulation.mjs';
import { geographicWorld } from '../../src/world/geography.ts';
const start = scenarioSimulation('kai', 42, 'HARD', undefined, geographicWorld);
for (const pilot of ['kai', 'nova']) {
  const b = scenarioSimulation(
    pilot,
    42,
    'HARD',
    { ...start.save(), pilot, level: 2 },
    geographicWorld,
  );
  let heavy,
    shield = false,
    broken = false;
  const escorts = new Set();
  for (let i = 0; i < 60 * 155 && !b.ended && !b.completed; i++) {
    const h = b.threats.find((t) => t.kind === 'heavy' && !t.bossPart);
    if (h && !heavy) {
      heavy = h;
      assert.equal(h.max, 50);
      assert.ok(b.routeDistanceMeters > 183);
    }
    const boss = b.threats.find((t) => t.bossPart === 'guardian');
    if (boss?.barrierHp) {
      shield = true;
      assert.equal(boss.hp, boss.max);
    }
    if (boss?.barrierHp === 0) {
      assert.ok(shield);
      broken = true;
    }
    for (const t of b.threats)
      if (t.guardianEscort) {
        assert.ok(broken);
        escorts.add(t.id);
      }
    const target = boss ?? h;
    b.step(1 / 60, target ? b.world.toView(b.routeDistanceMeters, target).x : 0);
  }
  assert.equal(heavy?.resolution, 'SHOT_DOWN');
  assert.ok(shield && broken);
  assert.equal(escorts.size, 2);
  assert.ok(b.completed);
  console.log(pilot, heavy.resolution, escorts.size, b.hp, b.completed);
}
