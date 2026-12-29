import { chromium } from '@playwright/test';
import fs from 'node:fs';
const root = 'artifacts/v0.9.7.1';
const browser = await chromium.launch({
  executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: true,
});
const page = await browser.newPage({ viewport: { width: 1600, height: 1000 } });
await page.goto('http://localhost:5173');
const sets = [
  [
    'comparison-fov-225',
    [44, 48, 52, 58].map((fov) => ({
      label: fov + '° — 225 m',
      src: root + '/comparison-final/' + fov + '-225.png',
    })),
  ],
  [
    'environment-before-after',
    [
      { label: 'V0.9.7 — 225 m', src: root + '/before/225.png' },
      { label: 'V0.9.7.1 — 225 m', src: root + '/comparison-final/52-225.png' },
      { label: 'Owner art direction', src: 'references/ENIME-02-Rozgrywka-Wawel.png' },
    ],
  ],
];
for (const [name, items] of sets) {
  await page.evaluate((items) => {
    document.body.innerHTML = '';
    document.body.style.cssText =
      'display:flex;gap:12px;background:#111b26;color:#fff;padding:20px;margin:0;font:18px Arial';
    for (const item of items) {
      const card = document.createElement('section');
      card.style.cssText = 'flex:1;min-width:0;display:grid;align-content:start;gap:12px';
      const title = document.createElement('strong');
      title.textContent = item.label;
      const img = new Image();
      img.src = '/' + item.src;
      img.style.cssText = 'width:100%;height:844px;object-fit:contain;object-position:top';
      card.append(title, img);
      document.body.append(card);
    }
  }, items);
  await page.waitForFunction(() =>
    [...document.images].every((img) => img.complete && img.naturalWidth > 0),
  );
  await page.screenshot({ path: root + '/comparison-final/' + name + '.png' });
}
await browser.close();
