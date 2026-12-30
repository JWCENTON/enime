import { readdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
const groups = process.argv.slice(2);
for (const group of groups.length
  ? groups
  : ['unit', 'integration', 'regression', 'architecture']) {
  const directory = join('tests', group);
  const discovered = readdirSync(directory, { recursive: true })
    .filter((x) => x.endsWith('.mjs'))
    .sort()
    .map((x) => join(directory, x));
  for (const file of discovered) {
    const result = spawnSync(process.execPath, [file], { stdio: 'inherit' });
    if (result.status !== 0) process.exit(result.status ?? 1);
  }
}
