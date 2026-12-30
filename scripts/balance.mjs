import { Battle } from '../src/battle.ts';
const strategies = {
  idle: (b) => 0,
  center: (b) => Math.sin(b.time * 1.1) * 1.6,
  recruit: (b) => (b.time < 2 ? 0 : 2.7),
  weapons: (b) => (b.time < 2 ? 0 : -2.7),
  balanced: (b) =>
    b.time < 3
      ? 0
      : b.time < 8
        ? 2.7
        : b.time < 13
          ? -2.7
          : b.time < 18
            ? 2.7
            : b.time < 26
              ? -2.7
              : Math.sin(b.time * 1.2) * 2.5,
  advanced: (b) => {
    const t = b.targets.filter((t) => t.z < 1 && t.z > -18).sort((a, c) => c.z - a.z)[0];
    return t && b.time < 40 ? t.x : Math.sin(b.time * 1.7) * 2;
  },
};
const median = (a) => {
  a.sort((x, y) => x - y);
  return (a[49] + a[50]) / 2;
};
for (const [name, choose] of Object.entries(strategies)) {
  const samples = [10, 20, 30, 60, 120].map((time) => ({ time, rows: [] }));
  let completed = 0,
    firstWeapon = [],
    firstCasualty = [];
  for (let seed = 1; seed <= 100; seed++) {
    const b = new Battle('HARD', seed);
    let fw = 0,
      fc = 0,
      ids = new Set(b.soldiers.map((s) => s.id));
    let index = 0;
    for (let t = 0; t < 120; t += 1 / 20) {
      if (!b.ended && !b.victory) {
        b.step(1 / 20, choose(b));
        if (b.weapon && !fw) fw = t;
        if (!fc && [...ids].some((id) => !b.soldiers.some((s) => s.id === id))) fc = t;
        ids = new Set(b.soldiers.map((s) => s.id));
        if (b.completed) {
          if (b.level === 1) completed++;
          if (!b.victory) b.chooseReward(0);
        }
      }
      if (index < samples.length && t + 1 / 20 >= samples[index].time - 1e-6) {
        samples[index++].rows.push([
          b.squad,
          b.enemies.length,
          b.kills,
          b.weapon,
          b.dps,
          b.defense,
          b.ended ? 0 : 1,
        ]);
      }
    }
    if (fw) firstWeapon.push(fw);
    if (fc) firstCasualty.push(fc);
  }
  console.log(
    JSON.stringify({
      name,
      completion: completed,
      firstWeapon: firstWeapon.length
        ? firstWeapon.sort((a, b) => a - b)[Math.floor(firstWeapon.length / 2)]
        : null,
      firstCasualty: firstCasualty.length
        ? firstCasualty.sort((a, b) => a - b)[Math.floor(firstCasualty.length / 2)]
        : null,
      samples: samples.map((s) => ({
        time: s.time,
        medians: [0, 1, 2, 3, 4, 5].map((i) => median(s.rows.map((r) => r[i]))),
        survival: s.rows.reduce((a, r) => a + r[6], 0),
      })),
    }),
  );
}
