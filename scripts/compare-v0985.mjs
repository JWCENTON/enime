import { chromium } from '@playwright/test';
import fs from 'node:fs';
const width = Number(process.env.ENIME_CAPTURE_WIDTH ?? 390);
const height = Number(process.env.ENIME_CAPTURE_HEIGHT ?? 844);
const suffix = width === 390 ? '' : '-' + width;
const directory = 'artifacts/v0.9.8.5/comparisons' + suffix;
fs.mkdirSync(directory, { recursive: true });
const browser = await chromium.launch({
  executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: true,
});
const page = await browser.newPage({
  viewport: { width: width * 3, height: height + 32 },
  deviceScaleFactor: 1,
});
for (const [name, reference, shot] of [
  ['start', 'ENIME-02-Rozgrywka-Wawel.png', 'route-0.png'],
  ['finale', 'ENIME-02-Rozgrywka-Wawel.png', 'guardian.png'],
  ['menu', 'ENIME-01-Menu-KAI-NOVA.png', 'menu.png'],
  ['promenade', 'ENIME-02-Rozgrywka-Wawel.png', 'route-50.png'],
  ['capsule', 'ENIME-03-ISKRA-Wawel.png', 'capsule.png'],
  ['dragon', 'ENIME-02-Rozgrywka-Wawel.png', 'route-185.png'],
]) {
  const paths = [
    'references/' + reference,
    'artifacts/v0.9.8.4/screenshots' + suffix + '/' + shot,
    'artifacts/v0.9.8.5/screenshots' + suffix + '/' + shot,
  ];
  const images = paths.map((p) => 'data:image/png;base64,' + fs.readFileSync(p).toString('base64'));
  await page.setContent(
    `<style>body{margin:0;display:flex;background:#111;color:#fff;font:14px sans-serif}figure{margin:0;width:${width}px}figcaption{text-align:center;height:32px;line-height:32px}img{width:${width}px;height:${height}px;object-fit:contain}</style>` +
      images
        .map(
          (url, i) =>
            '<figure><figcaption>' +
            ['Original reference', 'V0.9.8.4', 'V0.9.8.5'][i] +
            '</figcaption><img src="' +
            url +
            '"></figure>',
        )
        .join(''),
  );
  await page.screenshot({ path: directory + '/' + name + '.png' });
}
await browser.close();
