import assert from 'node:assert/strict';
import { scenario, scenarioSimulation } from '../fixtures-simulation.mjs';
import { geographicWorld } from '../../src/world/geography.ts';
import { updateFlight } from '../../src/ai/drone-ai.ts';

for (let level = 1; level < 15; level++) {
  const b = scenarioSimulation('nova', 42, 'HARD', undefined, geographicWorld);
  scenario(b).configureScenario({ level });
  scenario(b).startLevel();
  scenario(b).configureScenario({ hp: 37, shield: 0, completed: true });
  assert.equal(b.next(), true);
  assert.equal(b.hp, 37);
  assert.equal(b.lives, 3);
  const loaded = scenarioSimulation('kai', 33, 'HARD', b.persistent(), geographicWorld);
  assert.equal(loaded.hp, 37);
  assert.equal(loaded.pilot, 'nova');
}
for (const fps of [15, 30, 60, 120]) {
  const threat = {
    x: 0,
    y: 1,
    z: -6,
    vx: 0,
    vy: 0,
    vz: 3,
    kind: 'scout',
    state: 'ATTACK_TELEGRAPH',
    age: 3,
    readable: 3,
    telegraph: 1,
    radius: 0.42,
    target: { x: 0, y: 1, z: 0 },
    startGap: 30,
  };
  const ctx = {
    player: { x: 0, y: 1, z: 0 },
    velocity: { x: 0, y: 0, z: -2.2 },
    forward: { x: 0, y: 0, z: -1 },
    readable: true,
    speedScale: 1,
    trackAfter: 0.68,
    mayTrack: true,
    lockedCharge: true,
  };
  updateFlight(threat, 1 / fps, ctx);
  assert.equal(threat.state, 'INTERCEPT');
  const direction = { ...threat.committedDirection };
  ctx.player.x = 3;
  updateFlight(threat, 1 / fps, ctx);
  assert.deepEqual(threat.committedDirection, direction);
  assert.equal(threat.vx, 0);
}
console.log(
  'PASS: 14 boundaries preserve 37 HP and identity; committed charge retains direction at 15/30/60/120 FPS',
);
