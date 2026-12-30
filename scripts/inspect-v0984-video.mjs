import { chromium } from '@playwright/test';
import fs from 'node:fs';
const root = 'artifacts/v0.9.8.4/videos';
const tag = process.env.ENIME_RECORD_TAG ?? 'wawel-v0984-final-real-time';
const times = process.env.ENIME_VIDEO_TIMES
  ? process.env.ENIME_VIDEO_TIMES.split(',').map(Number)
  : tag.includes('final-real-time')
    ? [2, 12, 25, 35, 45, 70, 82, 83, 84, 100, 110, 120, 125]
    : tag.includes('real-time')
      ? [2, 12, 25, 35, 45, 70, 82, 84, 85, 100, 110, 125, 136]
      : [2, 12, 35, 70, 85];
const browser = await chromium.launch({
  executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: true,
});
const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
await page.route('http://localhost:5173/__video-inspection', (route) =>
  route.fulfill({ contentType: 'text/html', body: '<!doctype html><html><body></body></html>' }),
);
await page.goto('http://localhost:5173/__video-inspection');
const frames = await page.evaluate(
  async ({ tag, times }) => {
    const video = document.createElement('video');
    video.muted = true;
    video.preload = 'auto';
    video.src = '/artifacts/v0.9.8.4/videos/' + tag + '.webm';
    document.body.replaceChildren(video);
    await new Promise((resolve, reject) => {
      video.onloadedmetadata = resolve;
      video.onerror = () => reject(video.error?.message);
    });
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    const frames = [];
    for (const time of times) {
      await new Promise((resolve) => {
        video.onseeked = resolve;
        video.currentTime = time;
      });
      ctx.drawImage(video, 0, 0);
      frames.push({ time, data: canvas.toDataURL('image/png') });
    }
    return frames;
  },
  { tag, times },
);
for (const f of frames)
  fs.writeFileSync(
    root +
      '/' +
      (tag === 'wawel-v0984-final-real-time' ? '' : tag + '-') +
      'decoded-' +
      f.time +
      '.png',
    Buffer.from(f.data.split(',')[1], 'base64'),
  );
console.log(
  'Decoded actual video frames:',
  frames.map((f) => f.time),
);
await browser.close();
