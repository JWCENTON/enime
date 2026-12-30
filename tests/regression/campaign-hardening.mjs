import assert from 'node:assert/strict';
import { CampaignEncounterSystem } from '../../src/campaign/campaign-encounter-system.ts';
import { krakow } from '../../src/krakow.ts';
import { CheckpointService } from '../../src/persistence/checkpoint-service.ts';
import { initialProgression } from '../../src/progression.ts';
const encounter = new CampaignEncounterSystem();
encounter.reset(5);
const duration = krakow[4].duration;
let failed = true,
  coreFailed = true;
const parts = [];
const spawn = (kind, z, x) => {
  if (kind !== 'heavy' || ![-25, -15].includes(z)) return;
  if (z === -25 && failed) {
    failed = false;
    return;
  }
  if (z === -15 && coreFailed) {
    coreFailed = false;
    return;
  }
  const t = { kind, z, x };
  parts.push(t);
  return t;
};
encounter.primeScenario(duration - 5.01);
encounter.advance(duration - 5, 0.01, 1, spawn, () => 0.5);
assert.equal(parts.length, 1);
encounter.advance(duration - 4.9, 0.1, 1, spawn, () => 0.5);
assert.equal(parts.length, 2);
assert.equal(new Set(parts.map((p) => p.bossPart)).size, 2);
assert(!encounter.canFinish(true));
for (const part of [...parts]) assert.equal(encounter.destroyPart(part.bossPart, spawn), false);
assert.equal(encounter.destroyPart(parts[0].bossPart, spawn), false);
encounter.advance(duration, 4.9, 1, spawn, () => 0.5);
assert.equal(parts.filter((p) => p.bossPart === 'core').length, 1);
assert(!encounter.canFinish(true));
assert(encounter.destroyPart('core', spawn));
assert(encounter.canFinish(true));
const checkpoints = new CheckpointService();
const save = {
  version: 2,
  pilot: 'nova',
  level: 1,
  lives: 3,
  progression: initialProgression(),
  lost: false,
  seed: 42,
};
checkpoints.capture(save);
save.progression.armorLevel = 9;
assert.equal(checkpoints.restore().progression.armorLevel, 0);
const retry = checkpoints.persistent({ ...save, lives: 2, lost: true }, false, 99);
assert.equal(retry.lives, 2);
assert.equal(retry.progression.armorLevel, 0);
assert.equal(retry.seed, 42);
console.log(
  'PASS: boss components and core retry failed spawn; duplicate death rejected; checkpoint isolation',
);
