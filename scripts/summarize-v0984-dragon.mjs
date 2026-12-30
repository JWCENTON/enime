import fs from 'node:fs';
const dir = 'artifacts/v0.9.8.4/pre-dragon';
const samples = fs
  .readdirSync(dir)
  .filter((name) => name.endsWith('.json') && name !== 'summary.json');
const result = samples.map((name) => {
  const { rows } = JSON.parse(fs.readFileSync(`${dir}/${name}`, 'utf8'));
  const anchor = rows.find((r) => r.claimed > 0) ?? rows.find((r) => r.distance >= 155);
  const finish = rows.find((r) => r.event?.some((e) => e.phase === 'COMPLETE'));
  if (!anchor || !finish) return { name, incomplete: true };
  const window = rows.filter(
    (r) => r.elapsed >= anchor.elapsed - 5000 && r.elapsed <= finish.elapsed,
  );
  const ordered = window.map((r) => r.frameMs).sort((a, b) => a - b);
  const percentile = (p) => ordered[Math.floor(ordered.length * p)];
  return {
    name,
    frames: ordered.length,
    p95: percentile(0.95),
    p99: percentile(0.99),
    max: ordered.at(-1),
    over50: ordered.filter((x) => x > 50).length,
    claimed: finish.claimed,
    dragonKills: finish.event[0].kills,
  };
});
fs.writeFileSync(`${dir}/summary.json`, JSON.stringify(result, null, 2));
console.table(result);
