import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
const base = process.argv[2];
if (!base) throw new Error('Specify result directory');
const records = readdirSync(base)
  .filter((f) => f.endsWith('.jsonl'))
  .flatMap((f) =>
    readFileSync(`${base}/${f}`, 'utf8').trim().split('\n').filter(Boolean).map(JSON.parse),
  );
const mean = (rows, key) =>
  rows.length ? rows.reduce((s, r) => s + (r[key] ?? 0), 0) / rows.length : null;
function counts(values) {
  const result = {};
  for (const value of values) result[value] = (result[value] ?? 0) + 1;
  return result;
}
function sourceTotals(rows) {
  const result = {};
  for (const row of rows)
    for (const [kind, values] of Object.entries(row.damageSources ?? {})) {
      const item = (result[kind] ??= { kills: 0, impacts: 0, healthDamage: 0, shieldDamage: 0 });
      for (const field of Object.keys(item)) item[field] += values[field] ?? 0;
    }
  return result;
}
const summary = [];
for (const strategy of [...new Set(records.map((r) => r.strategy))]) {
  const attempts = records.filter((r) => r.strategy === strategy);
  for (let level = 1; level <= 15; level++) {
    const rows = attempts.flatMap((r) => r.attempts ?? [r]).filter((r) => r.level === level);
    if (!rows.length) continue;
    const reached = attempts.filter((r) =>
      (r.attempts ?? [r]).some((a) => a.level === level),
    ).length;
    const successful = attempts.filter((r) =>
      (r.attempts ?? [r]).some((a) => a.level === level && a.completed),
    ).length;
    summary.push({
      strategy,
      level,
      attempts: rows.length,
      reached,
      successful,
      conditionalCompletion: successful / reached,
      meanHealth: mean(rows, 'remainingHealth'),
      meanKills: mean(rows, 'kills'),
      meanDamage: mean(rows, 'damage'),
      meanTime: mean(rows, 'elapsed'),
      meanLives: mean(rows, 'lives'),
      maxInactivity: Math.max(...rows.map((r) => r.maxInactivity)),
      firstDamage: mean(
        rows.filter((r) => r.firstDamage !== null),
        'firstDamage',
      ),
      firstUpgrade: mean(
        rows.filter((r) => r.firstUpgrade !== null),
        'firstUpgrade',
      ),
      rewards: [...new Set(rows.flatMap((r) => r.upgrades))],
      rewardCounts: counts(rows.flatMap((r) => r.upgrades)),
      abilityCounts: counts(rows.flatMap((r) => r.equipment?.unlockedAbilities ?? [])),
      damageSources: sourceTotals(rows),
      deaths: rows.filter((r) => !r.completed && r.remainingHealth <= 0).length,
      timedOut: rows.filter((r) => !r.completed && r.remainingHealth > 0).length,
    });
  }
}
writeFileSync(
  `${base}/summary.json`,
  JSON.stringify({ records: records.length, summary }, null, 2),
);
console.log(`Summarized ${records.length} records`);
