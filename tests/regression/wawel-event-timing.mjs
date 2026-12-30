import assert from 'node:assert/strict';
import { SimulationClock } from '../../src/core/simulation-clock.ts';
import { scenarioSimulation, scenario } from '../fixtures-simulation.mjs';
import { geographicWorld } from '../../src/world/geography.ts';

function playEvent(battle, fps) {
  const diagnostics = scenario(battle);
  diagnostics.setEncounterSource(() => {});
  diagnostics.configureScenario({ distance: 174, threats: [], barriers: [], bolts: [], x: 0 });
  diagnostics.prepareScenarioTime(174 / 2.2);
  diagnostics.resetAim();
  const initialKills = battle.kills;
  const initialResolved = battle.resolutions.SHOT_DOWN;
  const clock = new SimulationClock();
  let paused = false;
  for (let frame = 0; frame < 20 * fps; frame++) {
    if (!paused && battle.environmentEvents[0]?.phase === 'TELEGRAPH') {
      assert.ok(Math.abs(battle.routeDistanceMeters - 190.5) < 0.25);
      const elapsed = battle.environmentEvents[0].elapsed;
      const time = battle.time;
      for (let i = 0; i < fps; i++)
        clock.advance(1 / fps, 1, false, () => assert.fail('Paused step'));
      assert.equal(battle.time, time);
      assert.equal(battle.environmentEvents[0].elapsed, elapsed);
      paused = true;
    }
    clock.advance(1 / fps, 1, true, (dt) => battle.step(dt, 0));
    if (battle.environmentEvents[0]?.phase === 'COMPLETE') break;
  }
  assert(paused);
  assert.equal(battle.environmentEvents[0]?.phase, 'COMPLETE');
  assert.equal(battle.environmentEvents[0]?.kills, 3);
  assert.equal(battle.hp, 100);
  const kills = battle.kills;
  // Scenic destruction is attributed to the environmental event, not to the pilot.
  assert.equal(kills, initialKills);
  assert.equal(battle.resolutions.SHOT_DOWN, initialResolved + 3);
  for (let i = 0; i < fps; i++) clock.advance(1 / fps, 1, true, (dt) => battle.step(dt, 0));
  assert.equal(battle.kills, kills);
  assert.equal(battle.resolutions.SHOT_DOWN, initialResolved + 3);
}

for (const fps of [15, 30, 60, 120]) {
  const battle = scenarioSimulation('nova', 42, 'HARD', undefined, geographicWorld);
  playEvent(battle, fps);
  assert(battle.restart());
  assert.equal(battle.lives, 2);
  assert.equal(battle.environmentEvents.length, 0);
  playEvent(battle, fps);
}
console.log(
  'PASS: Dragon fixed-step 15/30/60/120 FPS, pause, restart and exactly three scenic kills',
);
