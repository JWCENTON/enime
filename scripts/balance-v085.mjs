import { Ascension } from '../src/ascension.ts';
import { category } from '../src/progression.ts';
const strategies = ['weapon', 'defense', 'evolution', 'balanced', 'none'];
for (const strategy of strategies) {
  let state;
  const rows = [];
  for (let level = 1; level <= 10; level++) {
    const b = new Ascension(
      'nova',
      100 + level,
      'HARD',
      state ?? {
        version: 2,
        pilot: 'nova',
        level,
        lives: 3,
        progression: new Ascension().progression,
        lost: false,
        seed: 100 + level,
      },
    );
    let target = 0;
    while (!b.ended && !b.completed && b.time < 100) {
      const pair = b.barriers.filter((t) => t.z > -21 && t.z < 4 && !b.claimedPairs.has(t.pair));
      if (strategy !== 'none' && pair.length) {
        const desired =
          pair.find((t) => category(t.reward) === strategy) ||
          (strategy === 'balanced'
            ? (pair.find(
                (t) => category(t.reward) === (b.claimedPairs.size % 2 ? 'defense' : 'weapon'),
              ) ?? pair[0])
            : undefined);
        target = desired?.x ?? 0;
      } else target = 0;
      b.step(1 / 20, target);
    }
    rows.push({
      level,
      completed: b.completed,
      health: Math.round(b.hp),
      kills: b.kills,
      rewards: b.claimedPairs.size,
      height: b.physicalHeight,
      damage: b.damage,
      rate: b.progression.fireRate,
      count: b.progression.projectileCount,
      time: b.time,
    });
    // Retain earned upgrades only on successful sector completion; failed sectors use independent entry checkpoints.
    if (b.completed) {
      b.next();
      state = b.persistent();
    } else state = { ...b.persistent(), level: level + 1, lives: 3, lost: false };
  }
  console.log(JSON.stringify({ strategy, rows }));
}
