import { chromium } from '@playwright/test';
import fs from 'node:fs';
const directory = 'artifacts/v0.9.7/comparisons';
fs.mkdirSync(directory, { recursive: true });
const browser = await chromium.launch({
  executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: true,
});
const page = await browser.newPage({ viewport: { width: 1360, height: 940 } });
const data = (path) => 'data:image/png;base64,' + fs.readFileSync(path).toString('base64');
const shots = 'artifacts/v0.9.7/screenshots/';
const rows = [
  [
    'Menu',
    'references/ENIME-01-Menu-KAI-NOVA.png',
    [shots + 'kai-menu.png', shots + 'nova-menu.png'],
  ],
  [
    'Wawel',
    'references/ENIME-02-Rozgrywka-Wawel.png',
    [shots + 'wawel-225.png', shots + 'iskra-swarm.png'],
  ],
  [
    'ISKRA and capsules',
    'references/ENIME-03-ISKRA-Wawel.png',
    ['artifacts/v0.9.7/model-previews/iskra.png', shots + 'stage1-start.png'],
  ],
];
for (const [title, reference, actual] of rows) {
  await page.setContent(
    `<body style="margin:0;background:#122134;color:white;font:18px system-ui"><h1 style="padding:0 20px">ENIME V0.9.7 — ${title}</h1><div style="display:grid;grid-template-columns:52% 48%;gap:10px;padding:0 20px"><div><p>Owner reference</p><img style="width:100%;height:780px;object-fit:contain;object-position:top" src="${data(reference)}"></div><div><p>Actual V0.9.7 render</p><div style="display:flex;gap:8px">${actual.map((p) => `<img style="width:49%;height:780px;object-fit:contain;object-position:top" src="${data(p)}">`).join('')}</div></div></div></body>`,
  );
  await page.screenshot({
    path: directory + '/' + title.toLowerCase().replaceAll(' ', '-') + '.png',
  });
}
await browser.close();
