import assert from 'node:assert/strict';
import { scenarioSimulation, scenario } from '../fixtures-simulation.mjs';
import { geographicWorld } from '../../src/world/geography.ts';
import { courtTerrainCap } from '../../src/world/wawel-court.ts';
import { iskra } from '../../src/config/iskra.ts';
import { stageOne } from '../../src/config/stage-one.ts';
const world = geographicWorld(1);
const end = world.route.frame(world.route.length);
const base = world.ground(end.x, end.z);
const cap = courtTerrainCap(world.route, base, Math.hypot(4, 4));
assert.equal(cap(world.offset(world.route.length, 10, 0, 15), base + 1), base);
assert.equal(cap(world.offset(world.route.length, 20, 0, 15), base + 1), base + 1);
assert.equal(cap(end, base - 1), base - 1);
for (const lane of [-3.7, 0, 3.7, 'switch']) {
  const battle = scenarioSimulation('nova', 42, 'HARD', undefined, geographicWorld);
  const controls = scenario(battle);
  controls.configureScenario({ distance: 54 * 2.2, x: typeof lane === 'number' ? lane : -3.7 });
  controls.prepareScenarioTime(54);
  let sawWave = false,
    resumed = false,
    warning,
    pulse,
    seen = 0;
  for (let i = 0; i < 68 * 60; i++) {
    // Isolate timeline and visibility from survival and input skill.
    if (battle.hp < 75) controls.configureScenario({ hp: 100 });
    const target = typeof lane === 'number' ? lane : battle.routeDistanceMeters < 190 ? -3.7 : 3.7;
    battle.step(1 / 60, target);
    const d = battle.routeDistanceMeters;
    const ordinary = battle.threats.filter(
      (t) => !t.environmentFlight && !t.bossPart && !t.resolution && t.hp > 0,
    );
    if (d > 143 && d < 155 && ordinary.some((t) => t.age < 1)) sawWave = true;
    if (d >= 168.5 && d <= 216) {
      seen++;
      assert.equal(ordinary.length, 0, 'Unexpected threat at ' + d + ' lane ' + lane);
    }
    if (d > 216 && d < 230 && ordinary.length) resumed = true;
    const guardian = battle.threats.find((t) => t.bossPart === 'guardian');
    if (guardian?.laser?.phase === 'WARNING') warning ??= guardian.readable;
    if (guardian?.laser?.phase === 'PULSE') {
      pulse = guardian.readable;
      break;
    }
  }
  assert.ok(sawWave && resumed && seen > 1200);
  assert.ok(warning >= stageOne.guardianOpeningSeconds);
  assert.ok(pulse >= warning + iskra.guardianWarning - 1 / 60);
  console.log('PASS', { lane, seen, warning, pulse });
}
