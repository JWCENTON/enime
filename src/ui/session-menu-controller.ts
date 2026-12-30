import type { GameSessionController } from '../core/game-session-controller';
interface MenuHost {
  blocked?(): boolean;
  drawMap(): void;
  restart(): void;
  exit(): void | boolean;
}
/** Bind modal, pause and settings controls to an explicit application lifecycle. */
export function bindSessionMenu(
  session: GameSessionController,
  host: MenuHost,
  signal: AbortSignal,
) {
  const el = (id: string) => {
    const node = document.getElementById(id);
    if (!node) throw Error('Missing menu element ' + id);
    return node;
  };
  const onClick = (id: string, action: () => void) =>
    el(id).addEventListener(
      'click',
      () => {
        if (!host.blocked?.()) action();
      },
      { signal },
    );
  onClick('map', () => {
    el('campaign-map').hidden = false;
    session.openModal();
    host.drawMap();
  });
  onClick('close-map', () => {
    el('campaign-map').hidden = true;
    session.closeModal();
    el('pause-menu').hidden = !session.paused;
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
    if (host.exit() === false) return;
    session.menu();
    el('pause-menu').hidden = true;
    el('selection').hidden = false;
  });
  onClick('pause-map', () => el('map').click());
  onClick('menu-map', () => el('map').click());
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
