import assert from 'node:assert/strict';
import { Battle, levelConfig } from '../../src/battle.ts';
const b = new Battle();
assert.equal(b.squad, 1);
assert.equal(b.lives, 3);
assert.equal(b.enemies.length, 180);
assert.equal(b.enemies[0].hp, 30);
b.step(1 / 60, 0);
assert.equal(b.shots[0].power, 10);
b.recruit(1);
b.soldiers[0].hp = 0;
b.step(1 / 60, 0);
assert.equal(b.lives, 3);
b.soldiers[0].hp = 0;
b.step(1 / 60, 0);
assert.equal(b.lives, 2);
b.step(1 / 60, 0);
assert.equal(b.lives, 2);
const restored = new Battle('HARD', 12345, b.save());
assert.equal(restored.lives, 2);
assert.equal(restored.ended, true);
assert(restored.retry());
assert.equal(restored.squad, 1);
assert.equal(restored.lives, 2);
for (let i = 0; i < 2; i++) {
  restored.soldiers[0].hp = 0;
  restored.step(1 / 60, 0);
  restored.retry();
}
assert.equal(restored.lives, 0);
assert.equal(restored.retry(), false);
const p = new Battle();
p.apply('weapon', 1);
p.completed = true;
p.chooseReward(0);
assert.equal(p.level, 2);
assert.equal(p.weapon, 1);
assert.equal(p.lives, 3);
for (const n of [1, 2, 5, 10, 25, 50, 100, 500, 1000, 10000, Number.MAX_SAFE_INTEGER]) {
  const c = levelConfig(n);
  for (const v of Object.values(c)) if (typeof v === 'number') assert(Number.isFinite(v));
  assert.equal(c.boss, n % 5 === 0);
}
assert(levelConfig(2).health > levelConfig(1).health);
assert(levelConfig(2).throughput > levelConfig(1).throughput);
console.log(
  'PASS: baseline, lives, individual casualty, retry, reload, equipment, unlimited generation',
);
