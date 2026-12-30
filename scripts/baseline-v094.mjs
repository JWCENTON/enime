import { Ascension } from '../src/ascension.ts';
import fs from 'node:fs';
const result = [];
for (const seed of [1, 17, 12345]) {
  const b = new Ascension('nova', seed, 'HARD');
  let empty = 0,
    maxEmpty = 0,
    streak = 0;
  while (!b.ended && !b.completed && b.time < b.config.length + 30) {
    b.step(1 / 30, Math.sin(b.time * 0.9) * 2.5, 0, () => true);
    const close = b.threats.filter((t) => t.z > -25 && t.z < 2.5).length;
    streak = close ? 0 : streak + 1 / 30;
    empty += close ? 0 : 1 / 30;
    maxEmpty = Math.max(maxEmpty, streak);
  }
  result.push({
    seed,
    time: b.time,
    kills: b.kills,
    hp: b.hp,
    completed: b.completed,
    empty,
    maxEmpty,
  });
}
console.log(JSON.stringify(result, null, 2));
fs.writeFileSync('artifacts/v0.9.4/baseline/simulation.json', JSON.stringify(result, null, 2));
