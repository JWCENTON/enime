import { Ascension } from '../src/ascension.ts';
import { geographicWorld } from '../src/world/geography.ts';
import { category } from '../src/progression.ts';
import fs from 'node:fs';
const results = [];
for (const seed of [1, 17, 12345]) {
  for (const strategy of ['balanced', 'defensive']) {
    const battle = new Ascension('nova', seed, 'HARD', undefined, geographicWorld);
    const dt = 1 / 30;
    let empty = 0,
      maxEmpty = 0,
      streak = 0,
      visibleSum = 0,
      attackingSum = 0,
      frames = 0;
    while (!battle.ended && !battle.completed && battle.time < battle.config.length + 30) {
      const choices = battle.barriers.filter(
        (t) =>
          t.distanceMeters - battle.routeDistanceMeters < 18 &&
          t.distanceMeters > battle.routeDistanceMeters - 1,
      );
      const target = choices.find(
        (t) => category(t.reward) === (strategy === 'defensive' ? 'defense' : 'weapon'),
      );
      const lane = target?.lane ?? Math.sin(battle.time * 0.9) * 2.5;
      battle.step(dt, lane);
      const count = battle.threats.filter((t) => {
        const p = battle.world.toView(battle.routeDistanceMeters, t);
        return p.z > -25 && p.z < 2.5 && Math.abs(p.x) < 12;
      }).length;
      const attacking = battle.threats.filter((t) =>
        ['ATTACK_TELEGRAPH', 'INTERCEPT'].includes(t.state),
      ).length;
      streak = count ? 0 : streak + dt;
      empty += count ? 0 : dt;
      maxEmpty = Math.max(maxEmpty, streak);
      visibleSum += count;
      attackingSum += attacking;
      frames++;
    }
    results.push({
      seed,
      strategy,
      time: battle.time,
      kills: battle.kills,
      hp: battle.hp,
      completed: battle.completed,
      empty,
      maxEmpty,
      meanVisible: visibleSum / frames,
      meanAttacking: attackingSum / frames,
      armor: battle.progression.armorLevel,
      shots: battle.progression.projectileCount,
      damageTaken: battle.maxHp - battle.hp,
    });
    console.log(results.at(-1));
  }
}
fs.writeFileSync('artifacts/v0.9.4.1/encounter-results.json', JSON.stringify(results, null, 2));
