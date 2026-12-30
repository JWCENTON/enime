import { test, expect } from '@playwright/test';
import fs from 'node:fs';

test('original sixteen Crisp views retain a shared bottom alpha fade', async ({ page }) => {
  await page.goto('/');
  const target = 'artifacts/v0.9.8.6/menu-angles';
  fs.mkdirSync(target, { recursive: true });
  for (const pilot of ['kai', 'nova']) {
    await page.click('#' + pilot);
    for (let i = 0; i < 8; i++) {
      const angle = i * 45;
      const frame = page.locator('.pilot-frame');
      await expect(page.locator('#pilot-turntable')).toHaveAttribute('data-angle', String(angle));
      await page.waitForFunction(
        ({ pilot, angle }) => {
          const image = document.querySelector('.pilot-frame');
          return (
            image.complete &&
            image.naturalWidth > 0 &&
            image.src.includes(`/v098/pilots/${pilot}-${angle}.png`)
          );
        },
        { pilot, angle },
      );
      expect(await frame.evaluate((e) => getComputedStyle(e).maskImage)).toContain('76%');
      await page.screenshot({ path: `${target}/${pilot}-${angle}.png` });
      await page.keyboard.press('ArrowRight');
    }
  }
});
