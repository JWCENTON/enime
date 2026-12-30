import fs from 'node:fs';
import { Ascension } from '../src/ascension.ts';
import { geographicWorld } from '../src/world/geography.ts';
import { iskraAnchor } from '../src/config/iskra.ts';
const strategies = ['idle', 'beginner', 'experienced'];
const trials = Number(process.env.ENIME_TRIALS ?? 20);
const rows = [];
function lane(game, target) {
  return (
    game.x +
    (target.x - game.playerCenter.x) * -game.forward.z +
    (target.z - game.playerCenter.z) * game.forward.x
  );
}
function choose(game, strategy) {
  if (strategy === 'idle') return 0;
  const guardian = game.threats.find((t) => t.bossPart === 'guardian');
  if (guardian) {
    const eye = iskraAnchor(guardian, guardian.headingYaw ?? 0, true, 'Eye');
    if (
      strategy === 'experienced' &&
      guardian.laser?.phase === 'WARNING' &&
      guardian.laser.until - guardian.age < 0.2
    )
      return lane(game, eye) + (game.x < 0 ? 1.5 : -1.5);
    return lane(game, eye);
  }
  const choices = game.barriers.filter(
    (b) =>
      b.distanceMeters - game.routeDistanceMeters > -0.5 &&
      b.distanceMeters - game.routeDistanceMeters < 26,
  );
  const choice =
    choices.find(
      (b) => b.reward === (strategy === 'experienced' ? 'boost-rate' : 'boost-shield'),
    ) ?? choices[0];
  if (choice) return choice.lane;
  if (strategy === 'beginner') return Math.sin(game.time * 0.65) * 2;
  const threats = game.threats
    .filter((t) => !t.resolution && t.hp > 0)
    .map((t) => ({
      t,
      forward:
        (t.x - game.playerCenter.x) * game.forward.x + (t.z - game.playerCenter.z) * game.forward.z,
    }))
    .filter((t) => t.forward > 0 && t.forward < 35)
    .sort((a, b) => a.forward - b.forward);
  return threats.length ? lane(game, threats[0].t) : 0;
}
for (const strategy of strategies)
  for (let seed = 1; seed <= trials; seed++) {
    const game = new Ascension('nova', seed, 'HARD', undefined, geographicWorld);
    let guardianAt, firstDamage, firstReward;
    let target = 0;
    for (let tick = 0; tick < 60 * 200 && !game.ended && !game.completed; tick++) {
      if (tick % 6 === 0) target = choose(game, strategy);
      game.step(1 / 60, target);
      if (game.bossName && guardianAt === undefined) guardianAt = game.time;
      if (game.hp < 100 && firstDamage === undefined) firstDamage = game.time;
      if (game.rewardNotice && firstReward === undefined) firstReward = game.time;
    }
    rows.push({
      strategy,
      seed,
      complete: game.completed,
      ended: game.ended,
      health: game.hp,
      lives: game.lives,
      time: game.time,
      distance: game.routeDistanceMeters,
      kills: game.kills,
      guardianTime: guardianAt === undefined ? null : game.time - guardianAt,
      firstDamage,
      firstReward,
      stats: game.combatStatistics,
    });
  }
const summary = strategies.map((strategy) => {
  const r = rows.filter((x) => x.strategy === strategy);
  return {
    strategy,
    attempts: r.length,
    complete: r.filter((x) => x.complete).length,
    dead: r.filter((x) => x.ended).length,
    meanHealth: r.reduce((a, x) => a + x.health, 0) / r.length,
    meanTime: r.reduce((a, x) => a + x.time, 0) / r.length,
  };
});
fs.mkdirSync('artifacts/v0.9.8.1', { recursive: true });
fs.writeFileSync('artifacts/v0.9.8.1/balance.json', JSON.stringify({ summary, rows }, null, 2));
console.log(summary);
