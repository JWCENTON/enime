import { scenarioSimulation, scenario } from '../fixtures-simulation.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { director, krakow } from '../../src/krakow.ts';
import { heightLimit, initialProgression, canReward } from '../../src/progression.ts';
import { Route } from '../../src/navigation.ts';
const data = JSON.parse(fs.readFileSync('assets/world/krakow/chapter-sectors.json', 'utf8'));
assert.equal(data.length, 15);
for (let i = 1; i <= 15; i++) {
  const d = director(i),
    sector = krakow[i - 1],
    r = new Route(data[i - 1].route.map((p) => ({ x: p[0], z: p[1] })));
  assert(r.length > 30);
  assert(data[i - 1].buildings.length > 0);
  assert.equal(heightLimit(i), 2);
  assert(!canReward(initialProgression(), 'exo', i));
  assert(!canReward(initialProgression(), 'flight', i));
  const events = d.advance(sector.duration);
  assert(events.some((e) => e.kind === 'choice'));
  assert.equal(d.advance(sector.duration).length, 0);
  if (sector.boss) {
    assert(!d.canFinish(true));
    const boss = events.find((e) => e.kind === 'boss');
    assert(boss);
    assert(!d.destroyPart('core'));
    for (const p of boss.parts) assert(d.destroyPart(p));
    assert(d.destroyPart('core'));
    assert(d.canFinish(true));
  } else assert(d.canFinish(true));
}
for (const level of [5, 10, 15]) {
  const b = scenarioSimulation('nova', 1, 'HARD', {
    version: 2,
    pilot: 'nova',
    level,
    lives: 3,
    progression: initialProgression(),
    lost: false,
    seed: 1,
  });
  scenario(b).configureScenario({ time: b.config.length - 4.9 });
  b.step(0.01, 0, 0, () => false);
  assert.equal(b.threats.filter((t) => t.bossPart).length, 2);
  scenario(b).configureScenario({ time: b.config.length });
  scenario(b).configureScenario({ distance: b.routeLengthMeters });
  b.step(0.01, 0, 0, () => false);
  assert(!b.completed);
  for (const t of b.threats) if (t.bossPart) t.hp = 0;
  b.step(0.01, 0, 0, () => false);
  const core = b.threats.find((t) => t.bossPart === 'core');
  assert(core);
  core.hp = 0;
  b.step(0.01, 0, 0, () => false);
  assert(b.completed);
}
console.log(
  'PASS: all 15 OSM routes, director, unique waves, Krakow height cap, three multipart boss completion gates',
);
