import { chromium } from '@playwright/test';
import fs from 'node:fs';
const directory = 'artifacts/v0.9.8.3/comparisons';
fs.mkdirSync(directory, { recursive: true });
const browser = await chromium.launch({
  executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: true,
});
const page = await browser.newPage({
  viewport: { width: 1170, height: 876 },
  deviceScaleFactor: 1,
});
for (const [name, reference, shot] of [
  ['menu', 'ENIME-01-Menu-KAI-NOVA.png', 'menu.png'],
  ['promenade', 'ENIME-02-Rozgrywka-Wawel.png', 'route-50.png'],
  ['capsule', 'ENIME-03-ISKRA-Wawel.png', 'capsule.png'],
  ['dragon', 'ENIME-02-Rozgrywka-Wawel.png', 'route-185.png'],
]) {
  const paths = [
    'references/' + reference,
    'artifacts/v0.9.8.2/screenshots/' + shot,
    'artifacts/v0.9.8.3/screenshots/' + shot,
  ];
  const images = paths.map((p) => 'data:image/png;base64,' + fs.readFileSync(p).toString('base64'));
  await page.setContent(
    '<style>body{margin:0;display:flex;background:#111;color:#fff;font:14px sans-serif}figure{margin:0;width:390px}figcaption{text-align:center;height:32px;line-height:32px}img{width:390px;height:844px;object-fit:contain}</style>' +
      images
        .map(
          (url, i) =>
            '<figure><figcaption>' +
            ['Original reference', 'V0.9.8.2', 'V0.9.8.3'][i] +
            '</figcaption><img src="' +
            url +
            '"></figure>',
        )
        .join(''),
  );
  await page.screenshot({ path: directory + '/' + name + '.png' });
}
await browser.close();
