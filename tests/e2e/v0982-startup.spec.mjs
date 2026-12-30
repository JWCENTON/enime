import { test, expect } from '@playwright/test';

test('first portrait controls readiness before mission GLBs', async ({ page }) => {
  let release;
  const gate = new Promise((r) => {
    release = r;
  });
  let waiting = false;
  const requests = [];
  page.on('request', (r) => {
    if (r.resourceType() === 'fetch' && /\.glb(?:\?.*)?$/.test(r.url())) requests.push(r.url());
  });
  await page.route(/kai-0\.png(?:\?.*)?$/, async (route) => {
    if (route.request().resourceType() !== 'image') return route.continue();
    waiting = true;
    await gate;
    await route.continue();
  });
  try {
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await expect.poll(() => waiting).toBe(true);
    await expect(page.locator('#start')).toBeHidden();
    await expect(page.locator('#selection .brand')).toBeHidden();
    await expect(page.locator('#selection .dragon-crest')).toBeHidden();
    expect(requests).toHaveLength(0);
    release();
    await expect(page.locator('#pilot-turntable')).toHaveAttribute('data-portrait-ready', 'true');
    await expect(page.locator('#start')).toBeVisible();
  } finally {
    release();
  }
});

test('continue is offered only for a valid checkpoint with lives', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#continue')).toBeHidden();
  await page.click('#nova');
  await expect(page.locator('#continue')).toBeHidden();
  const key = 'enime-mech-v1';
  for (const value of [
    'invalid-json',
    JSON.stringify({
      version: 1,
      pilot: 'nova',
      level: 1,
      lives: 0,
      stage: 1,
      energy: 0,
      damage: 10,
      lost: true,
      seed: 42,
    }),
  ]) {
    await page.evaluate(([k, v]) => localStorage.setItem(k, v), [key, value]);
    await page.reload();
    await expect(page.locator('#continue')).toBeHidden();
  }
  await page.evaluate(
    (k) =>
      localStorage.setItem(
        k,
        JSON.stringify({
          version: 1,
          pilot: 'nova',
          level: 1,
          lives: 2,
          stage: 1,
          energy: 0,
          damage: 10,
          lost: false,
          seed: 42,
        }),
      ),
    key,
  );
  await page.reload();
  await expect(page.locator('#continue')).toBeVisible();
});
