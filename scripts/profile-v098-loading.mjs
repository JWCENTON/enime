import { chromium } from '@playwright/test';
import fs from 'node:fs';
const browser = await chromium.launch({
  executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: true,
  args: ['--use-angle=d3d11'],
});
const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
const start = Date.now();
await page.goto('http://localhost:5173');
await page.waitForFunction(
  () => !document.querySelector('#start').disabled,
  {},
  { timeout: 90000 },
);
const ready = Date.now() - start;
const result = await page.evaluate(() => {
  const entries = performance.getEntriesByType('resource');
  const size = entries.reduce((s, e) => s + (e.encodedBodySize ?? 0), 0);
  const transfer = entries.reduce((s, e) => s + (e.transferSize ?? 0), 0);
  return {
    resources: entries.length,
    encodedBytes: size,
    transferBytes: transfer,
    glb: entries
      .filter((e) => e.name.includes('.glb'))
      .map((e) => ({ path: new URL(e.name).pathname, bytes: e.encodedBodySize })),
    heap: performance.memory?.usedJSHeapSize,
    menuImage: document.querySelector('.pilot-frame').complete,
  };
});
const data = {
  readyMs: ready,
  resolution: [390, 844],
  dpr: 1,
  backend: 'Chrome dev Vite cold browser context',
  ...result,
};
fs.writeFileSync('docs/evidence/v0.9.8/load-profile.json', JSON.stringify(data, null, 2));
console.log({
  readyMs: ready,
  resources: data.resources,
  encodedBytes: data.encodedBytes,
  transferBytes: data.transferBytes,
  glb: data.glb.length,
  heap: data.heap,
});
await browser.close();
