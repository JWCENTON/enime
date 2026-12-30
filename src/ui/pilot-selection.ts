import type { Pilot } from '../ascension-types.ts';

export function presentPilotSelection(game: HTMLElement, pilot: Pilot) {
  game.dataset.pilot = pilot;
  for (const id of ['kai', 'nova']) {
    const button = document.getElementById(id)!;
    button.classList.toggle('selected', id === pilot);
    button.setAttribute('aria-pressed', String(id === pilot));
  }
}
