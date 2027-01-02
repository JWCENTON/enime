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
  let protectedFrames = 0;
  for (let i = 0; i < 60 * 155 && !b.ended && !b.completed; i++) {
    const h = b.threats.find((t) => t.kind === 'heavy' && !t.bossPart);
    if (h && !heavy) {
      heavy = h;
      assert.equal(h.max, 50);
      assert.ok(b.routeDistanceMeters > 183);
    }
    const boss = b.threats.find((t) => t.bossPart === 'guardian');
    if (boss?.barrierHp) {
      if (!shield) assert.equal(boss.barrierHp, 100);
      shield = true;
      assert.equal(boss.hp, boss.max);
    }
    if (boss?.barrierHp === 0) {
      assert.ok(shield);
      broken = true;
    }
    if (boss?.escortRemaining) assert.equal(boss.hp, boss.max);
    for (const t of b.threats)
      if (t.guardianEscort) {
        assert.ok(broken);
        escorts.add(t.id);
      }
    const target =
      (boss?.escortRemaining && protectedFrames++ < 60 ? boss : undefined) ??
      b.threats.find(
        (t) =>
          t.escortGuardianId === boss?.id &&
          t.escortGuardianId !== undefined &&
          !t.arrivalRemaining &&
          t.hp > 0,
      ) ??
      boss ??
      h;
    b.step(1 / 60, target ? b.world.toView(b.routeDistanceMeters, target).x : 0);
  }
  assert.equal(heavy?.resolution, 'SHOT_DOWN');
  assert.ok(shield && broken);
  assert.equal(escorts.size, 2);
  assert.ok(protectedFrames >= 60);
  assert.ok(b.completed);
  console.log(pilot, heavy.resolution, escorts.size, b.hp, b.completed);
}
import { scenario } from '../fixtures-simulation.mjs';
const retry = scenarioSimulation('kai', 42, 'HARD', { ...start.save(), level: 2 }, geographicWorld);
function advanceToEscort(battle) {
  for (let i = 0; i < 60 * 155 && !battle.ended && !battle.completed; i++) {
    const target =
      battle.threats.find((t) => t.bossPart === 'guardian') ??
      battle.threats.find((t) => t.kind === 'heavy');
    battle.step(1 / 60, target ? battle.world.toView(battle.routeDistanceMeters, target).x : 0);
    if (battle.threats.filter((t) => t.guardianEscort).length === 2) return;
  }
  assert.fail('Guardian did not release its escort pair');
}
advanceToEscort(retry);
scenario(retry).configureScenario({ hp: 0 });
retry.step(1 / 60, 0);
assert.equal(retry.lives, 2);
assert.ok(retry.ended);
assert.ok(retry.retry());
assert.equal(retry.lives, 2);
assert.ok(retry.threats.every((t) => !t.guardianEscort && !t.barrierHp));
advanceToEscort(retry);
assert.equal(retry.threats.filter((t) => t.guardianEscort).length, 2);
assert.ok(retry.restart());
assert.equal(retry.lives, 1);
assert.ok(retry.threats.every((t) => !t.guardianEscort && !t.barrierHp));
console.log(
  'PASS: shield-break escorts reset on death, retry and explicit restart without restoring lives',
);
