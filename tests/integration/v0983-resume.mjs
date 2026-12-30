import assert from 'node:assert/strict';
import { SaveCoordinator } from '../../src/application/save-coordinator.ts';
import { initialProgression } from '../../src/progression.ts';

const valid = {
  version: 2,
  pilot: 'nova',
  level: 2,
  lives: 2,
  progression: initialProgression(),
  lost: false,
  seed: 42,
  hp: 79,
};
const storage = (value) => ({ getItem: () => value, setItem: () => {} });
assert.equal(new SaveCoordinator(storage(null)).resumable, undefined);
assert.equal(new SaveCoordinator(storage('{}')).resumable, undefined);
assert.equal(
  new SaveCoordinator(storage(JSON.stringify({ ...valid, lives: 0, lost: true }))).resumable,
  undefined,
);
assert.equal(
  new SaveCoordinator(storage(JSON.stringify({ ...valid, level: 15, chapterCompleted: true })))
    .resumable,
  undefined,
);
const resumed = new SaveCoordinator(storage(JSON.stringify(valid))).resumable;
assert.equal(resumed.level, 2);
assert.equal(resumed.hp, 79);
assert.equal(resumed.pilot, 'nova');
assert.equal(resumed.lives, 2);
console.log(
  'PASS: one validated resume predicate, exhausted and completed campaign excluded, active checkpoint preserved',
);
