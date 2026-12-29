import type { Pilot } from '../ascension-types.ts';
const images = import.meta.glob('../../assets/menu/v098/pilots/*.png', {
  eager: true,
  query: '?url',
  import: 'default',
}) as Record<string, string>;
const angles = Array.from({ length: 8 }, (_, index) => index * 45);
function url(pilot: Pilot, angle: number) {
  return images[`../../assets/menu/v098/pilots/${pilot}-${angle}.png`];
}
/** Discrete owner-approved photographs. Only the displayed image changes. */
export class PilotTurntable {
  private index = 0;
  private pilot: Pilot;
  private pointer?: { id: number; x: number; index: number };
  private readonly image: HTMLImageElement;
  private readonly status: HTMLElement;
  constructor(
    private readonly root: HTMLElement,
    pilot: Pilot,
    signal: AbortSignal,
    preload: (source: string) => void,
  ) {
    this.pilot = pilot;
    this.image = document.createElement('img');
    this.image.draggable = false;
    this.image.className = 'pilot-frame';
    this.status = document.createElement('output');
    const left = document.createElement('button'),
      right = document.createElement('button');
    left.textContent = '‹';
    right.textContent = '›';
    left.setAttribute('aria-label', 'Obróć w lewo');
    right.setAttribute('aria-label', 'Obróć w prawo');
    const controls = document.createElement('div');
    controls.className = 'pilot-dial';
    controls.append(left, this.status, right);
    root.append(this.image, controls);
    left.addEventListener('click', () => this.move(-1), { signal });
    right.addEventListener('click', () => this.move(1), { signal });
    root.addEventListener(
      'pointerdown',
      (e) => {
        if ((e.target as HTMLElement).closest('button')) return;
        e.stopPropagation();
        root.setPointerCapture(e.pointerId);
        this.pointer = { id: e.pointerId, x: e.clientX, index: this.index };
      },
      { signal },
    );
    root.addEventListener(
      'pointermove',
      (e) => {
        if (this.pointer?.id !== e.pointerId) return;
        e.stopPropagation();
        this.index =
          this.pointer.index +
          Math.round((e.clientX - this.pointer.x) / Math.max(32, root.clientWidth / 7));
        this.show();
      },
      { signal },
    );
    const release = (e: PointerEvent) => {
      if (this.pointer?.id === e.pointerId) this.pointer = undefined;
    };
    root.addEventListener('pointerup', release, { signal });
    root.addEventListener('pointercancel', release, { signal });
    window.addEventListener(
      'keydown',
      (e) => {
        if (
          root.offsetParent === null ||
          !document.querySelector('#campaign-map')?.hasAttribute('hidden')
        )
          return;
        if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
          e.preventDefault();
          this.move(e.key === 'ArrowRight' ? 1 : -1);
        }
      },
      { signal },
    );
    this.show();
    for (const name of ['kai', 'nova'] as const)
      for (const angle of angles) {
        preload(url(name, angle));
      }
    signal.addEventListener(
      'abort',
      () => {
        this.root.replaceChildren();
      },
      { once: true },
    );
  }
  select(pilot: Pilot) {
    this.pilot = pilot;
    this.index = 0;
    this.show();
  }
  private move(delta: number) {
    this.index += delta;
    this.show();
  }
  private show() {
    const angle = angles[((this.index % 8) + 8) % 8];
    this.image.src = url(this.pilot, angle);
    this.image.alt = this.pilot.toUpperCase() + ' • ' + angle + '°';
    this.root.dataset.angle = String(angle);
    this.status.textContent = angle + '° / 360°';
  }
}
