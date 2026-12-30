import assert from 'node:assert/strict';
import { cruise } from 'dependency-cruiser';
import config from '../../.dependency-cruiser.cjs';
const rule = config.forbidden.find((entry) => entry.name === 'domain-no-presentation');
const result = await cruise(['tests/architecture/fixtures/domain-import.ts'], {
  ...config.options,
  ruleSet: { forbidden: [{ ...rule, from: { path: '^tests/architecture/fixtures/' } }] },
  validate: true,
  outputType: 'json',
});
const report = JSON.parse(result.output);
assert(report.summary.violations.some((entry) => entry.rule.name === rule.name));
console.log('PASS: forbidden domain-to-presentation dependency detected');
