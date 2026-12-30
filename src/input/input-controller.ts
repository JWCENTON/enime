import { combatConfig } from '../config/combat';
import { clamp } from '../physics/vector';

export class InputController {
  x = 0;
  y = 0;
  private readonly keys = new Set<string>();
  private readonly abort = new AbortController();
  private drag = false;
  private keyDirection = 0;
  private pointerDirection = 0;
  private actualLane = 0;
  private lastX = 0;
  private lastY = 0;
  constructor(game: HTMLElement, isPlaying: () => boolean, onKey: (event: KeyboardEvent) => void) {
    const options = { signal: this.abort.signal };
    window.addEventListener(
      'keydown',
      (e) => {
        this.keys.add(e.key.toLowerCase());
        onKey(e);
      },
      options,
    );
    window.addEventListener('keyup', (e) => this.keys.delete(e.key.toLowerCase()), options);
    window.addEventListener('blur', () => this.keys.clear(), options);
    game.addEventListener(
      'pointerdown',
      (e) => {
        if (!isPlaying() || (e.target as HTMLElement).closest('button')) return;
        this.drag = true;
        this.pointerDirection = 0;
        this.lastX = e.clientX;
        this.lastY = e.clientY;
        game.setPointerCapture(e.pointerId);
      },
      options,
    );
    game.addEventListener(
      'pointermove',
      (e) => {
        if (!this.drag) return;
        if (isPlaying()) {
          const delta = (e.clientX - this.lastX) * 0.022;
          const direction = Math.sign(delta);
          if (direction && direction !== this.pointerDirection) this.x = this.actualLane;
          if (direction) this.pointerDirection = direction;
          this.x = clamp(this.x + delta, -combatConfig.maxLane, combatConfig.maxLane);
          this.y -= (e.clientY - this.lastY) * 0.025;
        }
        this.lastX = e.clientX;
        this.lastY = e.clientY;
      },
      options,
    );
    game.addEventListener('pointerup', () => (this.drag = false), options);
    game.addEventListener('pointercancel', () => (this.drag = false), options);
  }
  advance(dt: number, actualLane: number) {
    this.actualLane = actualLane;
    const left = this.keys.has('a') || this.keys.has('arrowleft');
    const right = this.keys.has('d') || this.keys.has('arrowright');
    const direction = Number(right) - Number(left);
    if (direction !== this.keyDirection) this.x = actualLane;
    this.keyDirection = direction;
    this.x += direction * dt * 7;
    if (this.keys.has('arrowup')) this.y += dt * 5;
    if (this.keys.has('arrowdown')) this.y -= dt * 5;
    this.x = clamp(this.x, -combatConfig.maxLane, combatConfig.maxLane);
    this.y = clamp(this.y, 0, 5);
  }
  reset(lane: number) {
    this.keys.clear();
    this.drag = false;
    this.keyDirection = 0;
    this.x = lane;
    this.y = 0;
  }
  dispose() {
    this.abort.abort();
    this.keys.clear();
  }
}
