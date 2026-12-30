import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
const bundles = readdirSync('dist/assets').filter((name) => name.endsWith('.js'));
assert(bundles.length > 0, 'Production build has no JavaScript bundle');
const markers = [
  'enimeTestScenario',
  'enimeBenchmark',
  'enimeShotScenario',
  'enimeTerrainScenario',
  'enimeGuardianLightScenario',
  'enimeInspectWorld',
  'Simulation was not created with diagnostic access',
];
for (const name of bundles) {
  const source = readFileSync(`dist/assets/${name}`, 'utf8');
  for (const marker of markers)
    assert(!source.includes(marker), `Development capability leaked into ${name}: ${marker}`);
}
console.log('PASS: production bundles exclude developer scenario and benchmark entry points');
