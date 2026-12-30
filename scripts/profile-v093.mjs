import { chromium } from '@playwright/test';
import fs from 'node:fs';
const results = [];
for (const backend of ['swiftshader', 'd3d11']) {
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
    const data = await page.evaluate(() => {
      const gl = document.querySelector('#game canvas').getContext('webgl2');
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      return {
        renderer: ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER),
        vendor: ext ? gl.getParameter(ext.UNMASKED_VENDOR_WEBGL) : gl.getParameter(gl.VENDOR),
        metrics: window.enime,
        heap: performance.memory?.usedJSHeapSize,
      };
    });
    results.push({ requestedBackend: backend, startupMs, ...data, errors });
    console.log(results.at(-1));
    await page.screenshot({ path: 'artifacts/v0.9.3/screenshots/performance-' + backend + '.png' });
  } catch (e) {
    results.push({ requestedBackend: backend, error: e.message });
    console.log(results.at(-1));
  } finally {
    await browser?.close();
  }
}
fs.writeFileSync('artifacts/v0.9.3/performance-results.json', JSON.stringify(results, null, 2));
