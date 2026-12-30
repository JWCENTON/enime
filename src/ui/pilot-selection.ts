import type { Pilot, Save, LegacySave } from '../ascension-types.ts';

export function presentPilotSelection(game: HTMLElement, pilot: Pilot) {
  game.dataset.pilot = pilot;
  for (const id of ['kai', 'nova']) {
    const button = document.getElementById(id)!;
    button.classList.toggle('selected', id === pilot);
    button.setAttribute('aria-pressed', String(id === pilot));
  }
}

export function presentResume(checkpoint: Save | LegacySave | undefined, selected: Pilot) {
  const button = document.getElementById('continue')!;
  button.hidden = !checkpoint;
  if (checkpoint) {
    const pilot = checkpoint.pilot === selected ? '' : ` · ${checkpoint.pilot.toUpperCase()}`;
    button.textContent = `Wznów · Sektor ${checkpoint.level}${pilot}`;
  }
}
