import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { availableParallelism } from 'node:os';
const strategies = ['idle', 'beginner', 'defensive', 'balanced', 'aggressive', 'advanced'];
const count = Number(process.argv[2] ?? 100),
  mode = process.argv[3] ?? 'continuous';
const directory = process.argv[4] ?? `artifacts/v0.9.6/balance/${mode}-${Date.now()}`;
const parallel = Math.max(
  1,
  Math.min(availableParallelism() - 1, Number(process.env.ENIME_BALANCE_WORKERS ?? 6)),
);
mkdirSync(directory, { recursive: true });
const jobs = [];
const chunk = Math.min(25, count);
for (let start = 1; start <= count; start += chunk)
  for (const strategy of strategies)
    jobs.push({ strategy, start, count: Math.min(chunk, count - start + 1) });
async function worker() {
  for (let job = jobs.shift(); job; job = jobs.shift()) {
    const { strategy, start, count } = job;
    await new Promise((resolve, reject) => {
      const path = `${directory}/${strategy}-${start}.jsonl`;
      const child = spawn(
        process.execPath,
        ['scripts/balance-v096.mjs', String(count), mode, path, strategy, String(start)],
        { stdio: 'inherit' },
      );
      child.on('error', reject);
      child.on('exit', (code) =>
        code === 0 ? resolve() : reject(new Error(`${strategy} ${start}: exit ${code}`)),
      );
    });
  }
}
await Promise.all(Array.from({ length: Math.min(parallel, jobs.length) }, () => worker()));
console.log(`Completed ${count * strategies.length} campaigns: ${directory}`);
