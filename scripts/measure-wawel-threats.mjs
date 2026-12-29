import { chromium } from '@playwright/test';
import fs from 'node:fs';
const dir = 'artifacts/v0.9.7.2/visibility';
fs.mkdirSync(dir, { recursive: true });
const browser = await chromium.launch({
  executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: true,
  args: ['--use-angle=d3d11'],
});
const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
await page.goto('http://localhost:5173');
await page.waitForFunction(
  () => !document.querySelector('#start').disabled,
  {},
  { timeout: 90000 },
);
const results = [];
for (const [kind, key, distance] of [
  ['heavy', 'F6', 60],
  ['missile', 'F7', 110],
]) {
  await page.evaluate((d) => window.enimeTestScenario('route', d), distance);
  await page.waitForFunction((d) => window.enime?.distance >= d, distance);
  await page.keyboard.press(key);
  const samples = [];
  let id;
  for (let i = 0; i < 130; i++) {
    const row = await page.evaluate(
      ({ kind, id }) => {
        const s = window.enimeSnapshot();
        const t = s.threats.find((t) => (id ? t.id === id : t.kind === kind));
        return {
          distance: s.distance,
          time: window.enime.time,
          hp: window.enime.hp,
          impacts: window.enime.impacts,
          target: t
            ? { id: t.id, age: t.age, readable: t.readable, state: t.state, x: t.x, y: t.y, z: t.z }
            : null,
        };
      },
      { kind, id },
    );
    if (row.target && !id) id = row.target.id;
    samples.push(row);
    if (
      i === 2 ||
      (row.target?.state === 'ATTACK_TELEGRAPH' &&
        !samples.slice(0, -1).some((v) => v.target?.state === 'ATTACK_TELEGRAPH'))
    )
      await page.screenshot({ path: dir + '/' + kind + '-' + i + '.png' });
    if (id && !row.target) break;
    await page.waitForTimeout(100);
  }
  results.push({ kind, id, samples });
  console.log(
    kind,
    samples.find((r) => r.target?.readable > 0),
    samples.at(-1),
    Math.max(...samples.map((r) => r.target?.readable ?? 0)),
  );
}
fs.writeFileSync(dir + '/results.json', JSON.stringify(results, null, 2));
await browser.close();
