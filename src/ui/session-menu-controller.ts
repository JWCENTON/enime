import type { GameSessionController } from '../core/game-session-controller';
interface MenuHost {
  drawMap(): void;
  restart(): void;
  exit(): void;
  setPixelRatio(value: number): void;
}
/** Bind modal, pause and settings controls to an explicit application lifecycle. */
export function bindSessionMenu(
  session: GameSessionController,
  host: MenuHost,
  quality: string,
  signal: AbortSignal,
) {
  const el = (id: string) => {
    const node = document.getElementById(id);
    if (!node) throw Error('Missing menu element ' + id);
    return node;
  };
  const onClick = (id: string, action: () => void) =>
    el(id).addEventListener('click', action, { signal });
  onClick('map', () => {
    el('campaign-map').hidden = false;
    session.openModal();
    host.drawMap();
  });
  onClick('close-map', () => {
    el('campaign-map').hidden = true;
    session.closeModal();
  });
  onClick('pause', () => {
    if (session.paused) session.resume();
    else session.pause();
    el('pause-menu').hidden = !session.paused;
  });
  onClick('resume-game', () => {
    session.resume();
    el('pause-menu').hidden = true;
  });
  onClick('restart-sector', () => {
    if (!confirm('Rozpocząć sektor od punktu kontrolnego? Utracisz jedno życie.')) return;
    host.restart();
    el('pause-menu').hidden = true;
  });
  onClick('exit-game', () => {
    host.exit();
    session.menu();
    el('pause-menu').hidden = true;
    el('selection').hidden = false;
  });
  onClick('pause-map', () => el('map').click());
  onClick('menu-map', () => el('map').click());
  for (const id of ['menu-settings', 'pause-settings'])
    onClick(id, () => {
      session.openModal();
      el('settings-menu').hidden = false;
    });
  onClick('close-settings', () => {
    session.closeModal();
    el('settings-menu').hidden = true;
  });
  const qualitySelect = el('quality-select') as HTMLSelectElement;
  qualitySelect.value = quality;
  qualitySelect.addEventListener(
    'change',
    () => {
      localStorage.setItem('enime-quality', qualitySelect.value);
      host.setPixelRatio(
        Math.min(
          devicePixelRatio,
          { LOW: 1, MEDIUM: 1.25, HIGH: 1.5, ULTRA: 2 }[qualitySelect.value] ?? 1.25,
        ),
      );
    },
    { signal: signal },
  );
  function pauseOnFocusLoss() {
    if (session.playing) {
      session.pause();
      el('pause-menu').hidden = !session.paused;
    }
  }
  document.addEventListener(
    'visibilitychange',
    () => {
      if (document.hidden) pauseOnFocusLoss();
    },
    { signal: signal },
  );
  window.addEventListener('blur', pauseOnFocusLoss, { signal: signal });
}
