export type SessionState =
  | 'MAIN_MENU'
  | 'CHARACTER_SELECTION'
  | 'READY'
  | 'PLAYING'
  | 'PAUSED'
  | 'GUARDIAN_FIGHT'
  | 'SECTOR_COMPLETED'
  | 'GAME_OVER';

/** Owns pause and modal restoration independently of the DOM and simulation. */
export class GameSessionController {
  private current: SessionState = 'MAIN_MENU';
  private resumeState: SessionState = 'PLAYING';
  private modalState?: SessionState;
  get state() {
    return this.current;
  }
  get playing() {
    return !['MAIN_MENU', 'CHARACTER_SELECTION'].includes(this.current);
  }
  get paused() {
    return this.current === 'PAUSED' || this.modalState !== undefined;
  }
  ready() {
    this.modalState = undefined;
    this.current = 'READY';
  }
  start() {
    this.modalState = undefined;
    this.current = 'PLAYING';
  }
  menu() {
    this.modalState = undefined;
    this.current = 'MAIN_MENU';
  }
  select() {
    this.current = 'CHARACTER_SELECTION';
  }
  pause() {
    if (this.current !== 'PLAYING' && this.current !== 'GUARDIAN_FIGHT' && this.current !== 'READY')
      return;
    this.resumeState = this.current;
    this.current = 'PAUSED';
  }
  resume() {
    if (this.current === 'PAUSED' && this.modalState === undefined) this.current = this.resumeState;
  }
  openModal() {
    if (this.modalState === undefined) this.modalState = this.current;
  }
  closeModal() {
    if (this.modalState !== undefined) {
      this.current = this.modalState;
      this.modalState = undefined;
    }
  }
  synchronize(ended: boolean, completed: boolean, guardian: boolean) {
    if (ended) this.current = 'GAME_OVER';
    else if (completed) this.current = 'SECTOR_COMPLETED';
    else if (this.current === 'PLAYING' || this.current === 'GUARDIAN_FIGHT')
      this.current = guardian ? 'GUARDIAN_FIGHT' : 'PLAYING';
  }
}
