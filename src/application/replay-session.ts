import { savedMapState } from '../ui/campaign-map-state.ts';
import type { Ascension } from '../ascension';
import type { Save, LegacySave } from '../ascension-types';
import type { GameSessionController } from '../core/game-session-controller';
import type { IllustratedCampaignMap } from '../ui/illustrated-campaign-map';
import type { InputController } from '../input/input-controller';
import type { WorldManager } from '../rendering/world-manager';
import type { ReplayHistory } from './replay-history';

interface Host {
  current(): Ascension;
  replace(battle: Ascension): void;
  saved(): Save | LegacySave | undefined;
  prepare(entry: Save): Promise<void>;
  create(entry: Save): Ascension;
  world(): WorldManager;
  input(): InputController;
  intro(): void;
  ready(): void;
  cancelIntro(): void;
}
export class ReplaySession {
  active = false;
  private returning?: Ascension;
  private loading = false;
  private readonly host: Host;
  private readonly history: ReplayHistory;
  private readonly session: GameSessionController;
  private readonly map: IllustratedCampaignMap;
  get campaignBattle() {
    return this.returning;
  }
  constructor(
    host: Host,
    history: ReplayHistory,
    session: GameSessionController,
    map: IllustratedCampaignMap,
  ) {
    this.host = host;
    this.history = history;
    this.session = session;
    this.map = map;
  }
  async begin(level: number) {
    const active = this.host.saved();
    if (!active || this.loading || level < 1 || !Number.isInteger(level)) return;
    const campaign = this.active
      ? this.returning
      : this.session.playing
        ? this.host.current()
        : undefined;
    const unlocked = campaign
      ? campaign.level + Number(campaign.completed)
      : active.level + Number(active.version === 2 && !!active.chapterCompleted);
    if (level >= unlocked) return;
    this.loading = true;
    try {
      const entry = this.history.entry(level, active);
      if (level === 1) this.host.intro();
      await this.host.prepare(entry);
      const next = this.host.create(entry);
      this.host.world().switch(level);
      this.returning = campaign;
      this.active = true;
      this.host.replace(next);
      this.host.input().reset(0);
      this.session.start();
      this.host.ready();
      for (const id of ['campaign-map', 'selection', 'pause-menu'])
        document.getElementById(id)!.hidden = true;
    } catch (error) {
      this.host.cancelIntro();
      console.error('Replay preparation failed', error);
      document.getElementById('notice')!.textContent = 'Nie udało się przygotować powtórki.';
    } finally {
      this.loading = false;
    }
  }
  returnToCampaign() {
    if (this.loading) return true;
    if (!this.active) return false;
    this.finish();
    document.getElementById('campaign-map')!.hidden = true;
    this.session.closeModal();
    this.session.resume();
    return this.session.playing;
  }
  finish(destination: 'map' | 'menu' = 'map') {
    const campaign = this.returning;
    this.active = false;
    if (this.returning) {
      this.host.replace(this.returning);
      this.host.world().switch(this.returning.level);
      this.host.input().reset(this.returning.x);
      this.returning = undefined;
      this.session.start();
      this.session.pause();
    } else {
      this.session.menu();
      document.getElementById('selection')!.hidden = false;
    }
    for (const id of ['complete', 'defeat', 'pause-menu'])
      document.getElementById(id)!.hidden = true;
    if (destination === 'menu') {
      document.getElementById('campaign-map')!.hidden = true;
      document.getElementById('selection')!.hidden = false;
      this.session.menu();
      return;
    }
    document.getElementById('campaign-map')!.hidden = false;
    this.session.openModal();
    const saved = this.host.saved();
    if (campaign) {
      this.map.draw({
        level: campaign.level,
        hp: campaign.hp,
        maxHp: campaign.maxHp,
        lives: campaign.lives,
        completed: campaign.completed,
      });
    } else if (saved) this.map.draw(savedMapState(saved));
  }
}
