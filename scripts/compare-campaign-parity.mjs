import fs from 'node:fs';
import { isDeepStrictEqual } from 'node:util';
const base = process.argv[2] ?? 'artifacts/v0.9.6/balance/owner-reserved-600';
const after = process.argv[3] ?? 'artifacts/v0.9.6.1/parity';
function records(directory) {
  const out = new Map();
  for (const name of fs.readdirSync(directory).filter((x) => x.endsWith('.jsonl')))
    for (const line of fs.readFileSync(`${directory}/${name}`, 'utf8').trim().split(/\r?\n/)) {
      if (!line) continue;
      const row = JSON.parse(line),
        key = `${row.strategy}:${row.seed}`;
      if (out.has(key)) throw Error(`Duplicate ${key}`);
      out.set(key, row);
    }
  return out;
}
const old = records(base),
  current = records(after),
  differences = [];
for (const [key, row] of current) {
  const prior = old.get(key);
  if (!isDeepStrictEqual(prior, row)) {
    const fields = [];
    for (const field of Object.keys(row))
      if (!isDeepStrictEqual(row[field], prior?.[field])) fields.push(field);
    differences.push({ key, fields, prior, row });
  }
}
const report = {
  baseline: old.size,
  current: current.size,
  identical: current.size - differences.length,
  differences,
};
fs.writeFileSync(`${after}/comparison.json`, JSON.stringify(report, null, 2));
console.log({
  baseline: report.baseline,
  current: report.current,
  identical: report.identical,
  differences: differences.length,
});
if (differences.length || current.size !== 600 || old.size !== 600) process.exitCode = 1;
