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
  readonly ready: Promise<void>;
  constructor(
    private readonly root: HTMLElement,
    pilot: Pilot,
    signal: AbortSignal,
    private readonly preload: (source: string) => void,
  ) {
    this.pilot = pilot;
    this.image = document.createElement('img');
    this.image.draggable = false;
    this.image.className = 'pilot-frame';
    this.image.fetchPriority = 'high';
    const retry = document.createElement('button');
    retry.textContent = 'Ponów zdjęcie pilota';
    retry.className = 'portrait-retry';
    retry.hidden = true;
    root.append(retry);
    this.ready = new Promise((resolve) => {
      this.image.addEventListener(
        'load',
        () => {
          if (this.image.currentSrc !== this.image.src) return;
          root.dataset.portraitReady = 'true';
          this.image.style.visibility = '';
          retry.hidden = true;
          resolve();
        },
        { signal },
      );
      this.image.addEventListener(
        'error',
        () => {
          root.dataset.portraitReady = 'true';
          retry.hidden = false;
          resolve();
        },
        { signal },
      );
    });
    retry.addEventListener(
      'click',
      () => {
        this.image.removeAttribute('src');
        this.show();
      },
      { signal },
    );
    const left = document.createElement('button'),
      right = document.createElement('button');
    left.textContent = '‹';
    right.textContent = '›';
    left.setAttribute('aria-label', 'Obróć w lewo');
    right.setAttribute('aria-label', 'Obróć w prawo');
    const controls = document.createElement('div');
    controls.className = 'pilot-dial';
    controls.append(left, right);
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
    signal.addEventListener(
      'abort',
      () => {
        this.root.replaceChildren();
      },
      { once: true },
    );
  }
  select(pilot: Pilot) {
    if (pilot !== this.pilot) this.image.style.visibility = 'hidden';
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
    const source = url(this.pilot, angle);
    this.preload(source);
    if (this.image.src !== new URL(source, document.baseURI).href) {
      this.image.style.visibility = 'hidden';
      this.image.src = source;
    } else if (this.image.complete && this.image.naturalWidth) {
      this.image.style.visibility = '';
    }
    this.image.alt = this.pilot.toUpperCase();
    this.root.dataset.angle = String(angle);
  }
}
