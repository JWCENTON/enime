import { chromium } from '@playwright/test';
import fs from 'node:fs';
const duration = Number(process.env.ENIME_BENCHMARK_SECONDS ?? 60) * 1000;
const populations = (process.env.ENIME_BENCHMARK_COUNTS ?? '0,10,25,50,100,150,200,300')
  .split(',')
  .map(Number);
const variant = process.env.ENIME_BENCHMARK_VARIANT ?? 'scout';
const dpr = Number(process.env.ENIME_BENCHMARK_DPR ?? 1);
const backend = process.env.ENIME_BENCHMARK_BACKEND ?? 'd3d11';
const profiles = (process.env.ENIME_BENCHMARK_PROFILES ?? 'MEDIUM').split(',');
const runId = new Date().toISOString().replaceAll(':', '-');
const output = process.env.ENIME_BENCHMARK_OUTPUT ?? 'artifacts/v0.9.4.1/benchmark-runs/' + runId;
fs.mkdirSync(output, { recursive: true });
const browser = await chromium.launch({
  executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: true,
  args: [
    `--use-angle=${backend}`,
    '--enable-webgl',
    ...(backend === 'swiftshader' ? ['--enable-unsafe-swiftshader'] : []),
  ],
});
try {
  for (const profile of profiles)
    for (const population of populations) {
      const page = await browser.newPage({
        viewport: { width: 390, height: 844 },
        deviceScaleFactor: dpr,
      });
      await page.addInitScript((p) => localStorage.setItem('enime-quality', p), profile);
      await page.goto(process.env.ENIME_BENCHMARK_URL ?? 'http://localhost:5173/');
      await page.waitForFunction(
        () => !document.querySelector('#start').disabled,
        {},
        { timeout: 90000 },
      );
      await page.evaluate(([n, v]) => window.enimeBenchmark(n, v), [population, variant]);
      await page.waitForTimeout(5000);
      const trace =
        process.env.ENIME_BENCHMARK_TRACE === '1'
          ? await page.context().newCDPSession(page)
          : undefined;
      if (trace)
        await trace.send('Tracing.start', {
          categories:
            'devtools.timeline,v8,gpu,blink.user_timing,cc,disabled-by-default-gpu.service',
          transferMode: 'ReturnAsStream',
        });
      const result = await page.evaluate(
        async ([duration, variant]) => {
          if (variant === 'transition')
            setTimeout(() => document.querySelector('#next')?.click(), 1000);
          const first = await new Promise((r) => requestAnimationFrame(r));
          let prior = first;
          const frames = [];
          await new Promise((resolve) => {
            function tick(now) {
              const m = window.enime;
              frames.push({
                ms: now - prior,
                enemies: m.enemies,
                visible: m.visibleEnemies ?? m.lod.reduce((a, b) => a + b, 0),
                simulationMs: m.simulationMs,
                renderingMs: m.renderingMs,
                drawCalls: m.drawCalls,
                triangles: m.triangles,
                geometries: m.geometries,
                textures: m.textures,
                projectiles: m.projectiles,
                explosions: m.explosions ?? 0,
              });
              prior = now;
              if (now - first >= duration) resolve();
              else requestAnimationFrame(tick);
            }
            requestAnimationFrame(tick);
          });
          const ms = frames.map((f) => f.ms).sort((a, b) => a - b),
            p = (n) => ms[Math.min(ms.length - 1, Math.ceil(ms.length * n) - 1)],
            stats = (k) => ({
              min: Math.min(...frames.map((f) => f[k])),
              max: Math.max(...frames.map((f) => f[k])),
              mean: frames.reduce((s, f) => s + f[k], 0) / frames.length,
            });
          return {
            durationMs: prior - first,
            frames: frames.length,
            p50: p(0.5),
            p95: p(0.95),
            p99: p(0.99),
            max: ms.at(-1),
            fps: (frames.length * 1000) / (prior - first),
            onePercentLow:
              1000 /
              (ms.slice(-Math.max(1, Math.ceil(ms.length * 0.01))).reduce((a, b) => a + b, 0) /
                Math.max(1, Math.ceil(ms.length * 0.01))),
            long33: ms.filter((x) => x > 33).length,
            long50: ms.filter((x) => x > 50).length,
            long100: ms.filter((x) => x > 100).length,
            enemies: stats('enemies'),
            visible: stats('visible'),
            simulation: stats('simulationMs'),
            rendering: stats('renderingMs'),
            drawCalls: stats('drawCalls'),
            triangles: stats('triangles'),
            geometry: stats('geometries'),
            textures: stats('textures'),
            projectiles: stats('projectiles'),
            explosions: stats('explosions'),
            heap: performance.memory?.usedJSHeapSize,
            gpu: window.enime.webgl,
            dpr: devicePixelRatio,
            buffer: [
              document.querySelector('canvas').width,
              document.querySelector('canvas').height,
            ],
            raw: frames,
          };
        },
        [duration, variant],
      );
      const name = `BENCHMARK_${String(population).padStart(3, '0')}-${profile}`;
      if (trace) {
        const complete = new Promise((resolve) => trace.once('Tracing.tracingComplete', resolve));
        await trace.send('Tracing.end');
        const { stream } = await complete;
        const data = [];
        for (;;) {
          const chunk = await trace.send('IO.read', { handle: stream });
          data.push(chunk.data);
          if (chunk.eof) break;
        }
        await trace.send('IO.close', { handle: stream });
        fs.writeFileSync(`${output}/${name}.trace.json`, data.join(''));
        await trace.detach();
      }
      fs.writeFileSync(
        `${output}/${name}.json`,
        JSON.stringify({ name, population, profile, variant, warmupMs: 5000, ...result }, null, 2),
      );
      console.log(name, JSON.stringify({ ...result, raw: undefined }));
      await page.screenshot({ path: `${output}/${name}.png` });
      await page.close();
    }
} finally {
  await browser.close();
}
