import { chromium } from '@playwright/test';
import fs from 'node:fs';
const results = [];
for (const backend of process.argv.slice(2).length
  ? process.argv.slice(2)
  : ['swiftshader', 'd3d11']) {
  let browser;
  try {
    browser = await chromium.launch({
      executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
      headless: true,
      args: ['--use-angle=' + backend, '--enable-webgl', '--no-sandbox'],
    });
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    const startup = Date.now();
    await page.goto('http://localhost:5173/');
    await page.waitForFunction(
      () => !document.querySelector('#start').disabled,
      {},
      { timeout: 90000 },
    );
    const startupMs = Date.now() - startup;
    await page.click('#nova');
    await page.click('#start');
    await page.click('#skip-intro');
    await page.waitForFunction(() => window.enime?.time >= 5, {}, { timeout: 180000 });
    const data = await page.evaluate(async () => {
      // Independent wall-clock rAF timestamps, with no simulation clock or clamping.
      const warmupMs = 5000;
      await new Promise((resolve) => setTimeout(resolve, warmupMs));
      const samples = [];
      const entitySamples = [];
      const durationMs = 20000;
      const first = await new Promise((resolve) => requestAnimationFrame(resolve));
      let previous = first;
      await new Promise((resolve) => {
        function sample(now) {
          samples.push(now - previous);
          const metrics = window.enime;
          if (metrics)
            entitySamples.push({
              enemies: metrics.enemies,
              projectiles: metrics.projectiles,
              drawCalls: metrics.drawCalls,
              triangles: metrics.triangles,
            });
          previous = now;
          if (now - first >= durationMs) resolve();
          else requestAnimationFrame(sample);
        }
        requestAnimationFrame(sample);
      });
      const sorted = [...samples].sort((a, b) => a - b);
      const percentile = (p) =>
        sorted[Math.min(sorted.length - 1, Math.ceil(p * sorted.length) - 1)];
      const frameTiming = {
        source: 'browser requestAnimationFrame wall-clock timestamps',
        warmupMs,
        durationMs: previous - first,
        count: samples.length,
        viewport: [innerWidth, innerHeight],
        devicePixelRatio,
        drawingBuffer: [
          document.querySelector('#game canvas').width,
          document.querySelector('#game canvas').height,
        ],
        p50: percentile(0.5),
        p95: percentile(0.95),
        p99: percentile(0.99),
        max: sorted.at(-1),
        samples,
        entitySamples,
      };
      const gl = document.querySelector('#game canvas').getContext('webgl2');
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      return {
        renderer: ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER),
        vendor: ext ? gl.getParameter(ext.UNMASKED_VENDOR_WEBGL) : gl.getParameter(gl.VENDOR),
        metrics: window.enime,
        frameTiming,
        heap: performance.memory?.usedJSHeapSize,
      };
    });
    results.push({ requestedBackend: backend, startupMs, ...data, errors });
    console.log({
      ...results.at(-1),
      frameTiming: results.at(-1).frameTiming && {
        ...results.at(-1).frameTiming,
        samples: undefined,
        entitySamples: undefined,
      },
    });
    await page.screenshot({ path: 'artifacts/v0.9.4/screenshots/performance-' + backend + '.png' });
  } catch (e) {
    results.push({ requestedBackend: backend, error: e.message });
    console.log({
      ...results.at(-1),
      frameTiming: results.at(-1).frameTiming && {
        ...results.at(-1).frameTiming,
        samples: undefined,
        entitySamples: undefined,
      },
    });
  } finally {
    await browser?.close();
  }
}
const output = 'artifacts/v0.9.4/performance-results.json';
const prior =
  process.argv.length > 2 && fs.existsSync(output)
    ? JSON.parse(fs.readFileSync(output, 'utf8'))
    : [];
fs.writeFileSync(
  output,
  JSON.stringify(
    [
      ...prior.filter((item) => !results.some((r) => r.requestedBackend === item.requestedBackend)),
      ...results,
    ],
    null,
    2,
  ),
);
if (results.some((r) => r.error || r.errors?.length)) process.exitCode = 1;
