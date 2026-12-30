import { Ascension } from '../src/ascension.ts';
import { WorldSpace } from '../src/world/world-space.ts';
import { Route } from '../src/navigation.ts';
import { archetypes } from '../src/config/enemy-archetypes.ts';
import fs from 'node:fs';
const results = [];
for (const slope of [-0.2, 0, 0.2])
  for (const altitude of [1, 3, 5])
    for (const [archetype, profile] of [
      ...Object.entries(archetypes),
      ['missile', { body: 'missile' }],
    ]) {
      const world = new WorldSpace(
        new Route([
          { x: 0, z: 0 },
          { x: 0, z: -576 },
        ]),
        (_x, z) => -z * slope,
      );
      let diagnostics;
      const b = new Ascension(
        'kai',
        123,
        'HARD',
        undefined,
        () => world,
        undefined,
        (value) => {
          diagnostics = value;
        },
      );
      diagnostics.configureScenario({ threats: [] });
      diagnostics.configureScenario({ barriers: [] });
      diagnostics.prepareScenarioTime(0.01);
      const t = diagnostics.spawnThreat(
        profile.body,
        -35,
        0,
        altitude,
        archetype === 'missile' ? undefined : archetype,
      );
      const hp = t.hp;
      for (let i = 0; i < 1200 && !t.resolution && t.hp === hp; i++) {
        b.step(1 / 60, 0, 0, () => true);
        diagnostics.configureScenario({ threats: b.threats.filter((x) => x === t) });
      }
      results.push({
        slope,
        altitude,
        archetype,
        hit: t.hp < hp,
        resolution: t.resolution,
        time: b.time,
      });
    }
fs.writeFileSync(
  'artifacts/v0.9.6/drone-reachability-after.json',
  JSON.stringify(results, null, 2),
);
console.log(
  'hit',
  results.filter((x) => x.hit).length,
  'of',
  results.length,
  results.filter((x) => !x.hit),
);
