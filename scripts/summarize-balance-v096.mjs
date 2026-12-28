import fs from 'node:fs';
const dir = process.argv[2];
if (!dir) throw Error('Balance result directory required');
const strategies = ['idle', 'beginner', 'defensive', 'balanced', 'aggressive', 'advanced'];
const campaigns = new Map(strategies.map((s) => [s, new Map()]));
for (const name of fs.readdirSync(dir).filter((n) => n.endsWith('.jsonl'))) {
  for (const line of fs.readFileSync(`${dir}/${name}`, 'utf8').trim().split('\n')) {
    if (!line) continue;
    const row = JSON.parse(line);
    const seeds = campaigns.get(row.strategy);
    if (!seeds) continue;
    if (seeds.has(row.seed) && JSON.stringify(seeds.get(row.seed)) !== JSON.stringify(row))
      throw Error(`Non-deterministic duplicate ${row.strategy} ${row.seed}`);
    seeds.set(row.seed, row);
  }
}
const median = (a) => {
  const values = [...a].filter((v) => v !== null && Number.isFinite(v)).sort((a, b) => a - b);
  return values.length ? values[Math.floor(values.length / 2)] : null;
};
function aggregateDamage(attempts) {
  const result = {};
  for (const attempt of attempts)
    for (const [kind, values] of Object.entries(attempt.damageSources ?? {})) {
      const totals = (result[kind] ??= { kills: 0, impacts: 0, healthDamage: 0, shieldDamage: 0 });
      for (const key of Object.keys(totals)) totals[key] += values[key] ?? 0;
    }
  return result;
}
function rewards(attempts) {
  const result = {};
  for (const a of attempts) for (const r of a.upgrades) result[r] = (result[r] ?? 0) + 1;
  return result;
}
const summary = strategies.map((strategy) => {
  const runs = [...campaigns.get(strategy).values()];
  const attempts = runs.flatMap((r) => r.attempts);
  const perSector = Array.from({ length: 15 }, (_, i) => {
    const level = i + 1,
      reached = runs.filter((r) => r.attempts.some((a) => a.level === level)),
      completed = reached.filter((r) => r.attempts.some((a) => a.level === level && a.completed));
    const sectorAttempts = attempts.filter((a) => a.level === level);
    return {
      level,
      reached: reached.length,
      completed: completed.length,
      conditionalCompletion: reached.length ? completed.length / reached.length : null,
      medianHealth: median(sectorAttempts.map((a) => a.remainingHealth)),
      medianFirstDamage: median(sectorAttempts.map((a) => a.firstDamage)),
      medianElapsed: median(sectorAttempts.map((a) => a.elapsed)),
      medianDamage: median(sectorAttempts.map((a) => a.damage)),
      medianKills: median(sectorAttempts.map((a) => a.kills)),
      medianNominalDps: median(
        sectorAttempts.map(
          (a) => a.equipment.projectileDamage * a.equipment.fireRate * a.equipment.projectileCount,
        ),
      ),
      medianMaxInactivity: median(sectorAttempts.map((a) => a.maxInactivity)),
      damageSources: aggregateDamage(sectorAttempts),
      rewards: rewards(sectorAttempts),
      medianGuardianSeconds: median(sectorAttempts.map((a) => a.guardianSeconds)),
      medianFirstUpgrade: median(sectorAttempts.map((a) => a.firstUpgrade)),
      deaths: sectorAttempts.filter((a) => a.remainingHealth <= 0).length,
    };
  });
  return {
    strategy,
    runs: runs.length,
    campaignCompletions: runs.filter((r) => r.complete).length,
    medianLives: median(runs.map((r) => r.lives)),
    livesConsumed: runs.reduce((total, r) => total + 3 - r.lives, 0),
    damageSources: aggregateDamage(attempts),
    rewards: rewards(attempts),
    medianDistance: median(attempts.map((a) => a.distance)),
    perSector,
  };
});
fs.writeFileSync(`${dir}/summary.json`, JSON.stringify(summary, null, 2));
console.log(
  summary.map((s) => ({
    strategy: s.strategy,
    runs: s.runs,
    complete: s.campaignCompletions,
    highest: s.perSector.filter((p) => p.reached).at(-1)?.level,
  })),
);
if (process.argv.includes('--strict') && summary.some((s) => s.runs !== 100)) process.exitCode = 1;
