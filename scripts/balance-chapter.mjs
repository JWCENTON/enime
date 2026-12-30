import { Ascension } from '../src/ascension.ts';
import { geographicWorld } from '../src/world/geography.ts';
import { initialProgression, category } from '../src/progression.ts';
const strategies = ['idle', 'beginner', 'aggressive', 'defensive', 'balanced', 'advanced'];
const runs = Number(process.argv[2] ?? 100);
for (const strategy of strategies) {
  const rows = [];
  for (let level = 1; level <= 15; level++) {
    let completed = 0,
      kills = 0,
      hp = 0,
      time = 0;
    for (let seed = 1; seed <= runs; seed++) {
      const b = new Ascension(
        'nova',
        seed,
        'HARD',
        {
          version: 2,
          pilot: 'nova',
          level,
          lives: 3,
          progression: initialProgression(),
          lost: false,
          seed,
        },
        geographicWorld,
      );
      let x = 0;
      while (!b.ended && !b.completed && b.time < b.config.length + 45) {
        const choices = b.barriers.filter(
          (t) =>
            t.distanceMeters - b.routeDistanceMeters < 25 &&
            t.distanceMeters >= b.routeDistanceMeters - 1 &&
            !b.claimedPairs.has(t.pair),
        );
        const prefer = strategy === 'defensive' ? 'defense' : 'weapon';
        const target = choices.find((t) => category(t.reward) === prefer) ?? choices[0];
        const boss = b.threats.find((t) => t.bossPart);
        if (strategy === 'idle') x = 0;
        else if (boss && strategy !== 'beginner') x = b.world.toView(b.routeDistanceMeters, boss).x;
        else if (target) x = target.lane;
        else
          x =
            strategy === 'beginner'
              ? 0
              : Math.sin(b.time * (strategy === 'aggressive' ? 2 : 0.9)) * 2.7;
        b.step(1 / 30, x);
      }
      completed += Number(b.completed);
      kills += b.kills;
      hp += b.hp;
      time += b.time;
    }
    rows.push({
      level,
      runs,
      completed,
      meanKills: kills / runs,
      meanHealth: hp / runs,
      meanTime: time / runs,
    });
  }
  console.log(JSON.stringify({ strategy, rows }));
}
