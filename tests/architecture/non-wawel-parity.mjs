import { createHash } from 'node:crypto';
import { Ascension } from '../../src/ascension.ts';
import { geographicWorld } from '../../src/world/geography.ts';
import {
  initialProgression,
  canReward,
  applyReward,
  category,
  rewardLabels,
} from '../../src/progression.ts';
import { planRewardPairs } from '../../src/systems/reward-planner.ts';
import assert from 'node:assert/strict';
const snapshots = [];
for (const level of [3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16]) {
  const p = initialProgression();
  for (const reward of Object.keys(rewardLabels).filter((r) => !r.startsWith('boost-'))) {
    const next = structuredClone(p);
    snapshots.push([
      level,
      reward,
      category(reward),
      canReward(next, reward, level),
      applyReward(next, reward, level),
      next,
    ]);
  }
  snapshots.push(planRewardPairs(level, p));
  const b = new Ascension(
    'nova',
    42,
    'HARD',
    { version: 2, pilot: 'nova', level, lives: 3, progression: p, lost: false, seed: 42 },
    geographicWorld,
  );
  for (let i = 0; i < 600; i++) {
    b.step(1 / 30, Math.sin(i / 30) * 2);
    if (i % 60 === 0)
      snapshots.push(
        [
          b.save(),
          b.time,
          b.routeDistanceMeters,
          b.kills,
          b.threats,
          b.barriers,
          b.bolts,
          b.projectileResolutions,
          b.combatStatistics,
        ].map((x) => structuredClone(x)),
      );
  }
}
const digest = createHash('sha256').update(JSON.stringify(snapshots)).digest('hex');
assert.equal(digest, '7a9da8fa524b9a7db1a27586ec83060cdd052eb41c3fe73bbb127d707452a7fc');
console.log(
  'PASS: V0.9.9 isolates the approved sector 2 change; baseline sectors 3–16, full-health reward substitution baseline',
);
