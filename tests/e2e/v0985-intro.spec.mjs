import { test, expect } from '@playwright/test';
for (const width of [390, 430])
  test(`intro freezes first mission at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: width === 390 ? 844 : 932 });
    await page.addInitScript(() => {
      function sampleIntro() {
        const panel = document.querySelector('#sector-intro');
        if (panel && !panel.hidden && window.enime?.level === 1) {
          window.__firstIntroSample = {
            distance: window.enime.distance,
            bolts: window.enimeSnapshot().bolts.length,
          };
          return;
        }
        requestAnimationFrame(sampleIntro);
      }
      requestAnimationFrame(sampleIntro);
    });
    await page.goto('/');
    await page.click('#start');
    await expect(page.locator('#sector-intro')).toBeVisible();
    await expect(page.locator('#skip-intro')).toBeVisible();
    await page.waitForFunction(() => document.querySelector('#intro-art').naturalWidth > 0);
    await page.screenshot({ path: `artifacts/v0.9.8.5/intro-${width}.png` });
    const frozen = await page.waitForFunction(() => window.__firstIntroSample);
    expect(await frozen.jsonValue()).toEqual({ distance: 0, bolts: 0 });
    await expect(page.locator('#sector-intro')).toBeHidden({ timeout: 60000 });
    await page.waitForFunction(() => window.enime?.distance > 0);
  });
