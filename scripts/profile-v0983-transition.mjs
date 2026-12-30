import { chromium } from '@playwright/test';
import fs from 'node:fs';
const browser = await chromium.launch({
  executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: true,
  args: ['--use-angle=d3d11'],
});
try {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 1,
  });
  await page.goto('http://localhost:5173');
  await page.waitForFunction(() => window.enimeTestScenario);
  await page.evaluate(() => window.enimeTestScenario('finish'));
  await page.locator('#complete').waitFor({ state: 'visible', timeout: 60000 });
  const result = await page.evaluate(async () => {
    const start = performance.now();
    let prior = start;
    const raw = [];
    document.querySelector('#next').click();
    await new Promise((resolve) => {
      function tick(now) {
        const m = window.enime;
        raw.push({
          ms: now - prior,
          elapsed: now - start,
          level: m.level,
          renderingMs: m.renderingMs,
          simulationMs: m.simulationMs,
        });
        prior = now;
        if (now - start < 12000) requestAnimationFrame(tick);
        else resolve();
      }
      requestAnimationFrame(tick);
    });
    const switched = raw.find((r) => r.level === 2);
    if (!switched) throw Error('Sector transition did not execute');
    const ms = raw.map((r) => r.ms).sort((a, b) => a - b);
    return {
      firstSector2Ms: switched.elapsed,
      frames: raw.length,
      max: ms.at(-1),
      p95: ms[Math.floor(ms.length * 0.95)],
      p99: ms[Math.floor(ms.length * 0.99)],
      gpu: window.enime.webgl,
      raw,
    };
  });
  fs.mkdirSync('artifacts/v0.9.8.3/transition-verified', { recursive: true });
  fs.writeFileSync(
    'artifacts/v0.9.8.3/transition-verified/trace.json',
    JSON.stringify(result, null, 2),
  );
  console.log(Object.fromEntries(Object.entries(result).filter(([k]) => k !== 'raw')));
} finally {
  await browser.close();
}
