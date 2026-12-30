/** Fixed simulation step and independently measured render-frame timing. */
export class SimulationClock {
  readonly stepSeconds = 1 / 60;
  private previous = 0;
  rawFrameMs = 0;
  steps = 0;
  private accumulator = 0;
  private readonly samples = new Float64Array(240);
  private index = 0;
  private count = 0;
  private cached = { p50: 0, p95: 0, p99: 0 };
  frame(now: number) {
    const raw = this.previous ? Math.max(0, (now - this.previous) / 1000) : 0;
    this.previous = now;
    this.rawFrameMs = raw * 1000;
    if (raw > 0) {
      this.samples[this.index] = raw * 1000;
      this.index = (this.index + 1) % this.samples.length;
      this.count = Math.min(this.count + 1, this.samples.length);
    }
    return Math.min(0.15, raw);
  }
  advance(dt: number, rate: number, enabled: boolean, step: (seconds: number) => void | false) {
    this.steps = 0;
    if (!enabled) {
      this.accumulator = 0;
      return;
    }
    this.accumulator += dt * rate;
    while (this.accumulator >= this.stepSeconds) {
      const keepGoing = step(this.stepSeconds);
      this.steps++;
      if (keepGoing === false) {
        this.accumulator = 0;
        break;
      }
      this.accumulator -= this.stepSeconds;
    }
  }
  percentiles() {
    if (this.index % 10 === 0 || !this.cached.p50) {
      const sorted = Array.from(this.samples.subarray(0, this.count)).sort((a, b) => a - b);
      const p = (n: number) =>
        sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * n))] ?? 0;
      this.cached = { p50: p(0.5), p95: p(0.95), p99: p(0.99) };
    }
    return this.cached;
  }
}
