import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
const strategies = ['idle', 'beginner', 'aggressive', 'defensive', 'balanced', 'advanced'];
const count = process.argv[2] ?? '100';
const mode = process.argv[3] ?? 'isolated';
const directory = `artifacts/v0.9.5/balance/${mode}-${Date.now()}`;
mkdirSync(directory, { recursive: true });
await Promise.all(
  strategies.map(
    (strategy) =>
      new Promise((resolve, reject) => {
        const child = spawn(
          process.execPath,
          ['scripts/balance-v095.mjs', count, mode, `${directory}/${strategy}.jsonl`, strategy],
          { stdio: 'inherit' },
        );
        child.on('error', reject);
        child.on('exit', (code) =>
          code === 0 ? resolve() : reject(new Error(`${strategy}: exit ${code}`)),
        );
      }),
  ),
);
console.log(`Completed ${mode} in ${directory}`);
