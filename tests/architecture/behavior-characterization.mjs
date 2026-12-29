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
import fs from 'node:fs';
import assert from 'node:assert/strict';
const snapshots = [];
for (const level of [1, 5, 10, 15, 16]) {
  const p = initialProgression();
  for (const reward of Object.keys(rewardLabels)) {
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
const path = new URL('./behavior-baseline.json', import.meta.url);
if (process.argv.includes('--record'))
  fs.writeFileSync(path, JSON.stringify({ digest }, null, 2) + '\n');
else assert.equal(digest, JSON.parse(fs.readFileSync(path, 'utf8')).digest);
console.log('Characterization:', digest);
