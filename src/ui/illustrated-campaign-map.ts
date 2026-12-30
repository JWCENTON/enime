import layout from '../../assets/menu/v098/maps/layout.json';
import { campaignRegistry } from '../campaign/campaign-registry.ts';
const maps = import.meta.glob('../../assets/menu/v098/maps/*.{webp,png}', {
  eager: true,
  query: '?url',
  import: 'default',
}) as Record<string, string>;
const asset = (name: string) => maps[`../../assets/menu/v098/maps/${name}.webp`];
type MapPoint = {
  id: string;
  name: string;
  x: number;
  y: number;
  routeId?: string;
  boss?: string | null;
};
interface CampaignMapState {
  replayLevel?: number;
  level: number;
  hp: number;
  maxHp: number;
  lives: number;
  completed: boolean;
}
/** Presentation of actual campaign progress on the supplied, authored map layouts. */
export class IllustratedCampaignMap {
  private view = -1;
  private selected?: MapPoint;
  private state!: CampaignMapState;
  private readonly board = document.createElement('div');
  private readonly header = document.createElement('h2');
  private readonly info = document.createElement('p');
  private readonly pageLabel = document.createElement('span');
  private readonly action = document.createElement('button');
  private readonly previous = document.createElement('button');
  private readonly next = document.createElement('button');
  private readonly country = document.createElement('button');
  constructor(
    root: HTMLElement,
    private readonly activateSector: (level: number, replay: boolean) => void,
    signal: AbortSignal,
    private readonly preload: (source: string) => void,
  ) {
    this.board.className = 'campaign-board';
    const paging = document.createElement('nav');
    paging.className = 'campaign-paging';
    this.previous.textContent = '‹';
    this.next.textContent = '›';
    this.country.textContent = 'Polska';
    paging.append(this.country, this.previous, this.pageLabel, this.next);
    this.action.className = 'campaign-action';
    this.info.className = 'campaign-info';
    root.prepend(this.header, paging, this.board, this.info, this.action);
    this.previous.addEventListener('click', () => this.open(Math.max(0, this.view - 1)), {
      signal,
    });
    this.next.addEventListener(
      'click',
      () => this.open(Math.min(layout.sections.length - 1, this.view + 1)),
      { signal },
    );
    this.country.addEventListener('click', () => this.open(-1), { signal });
    this.action.addEventListener(
      'click',
      () => {
        if (this.view < 0) this.open(this.activePage());
        else if (this.selected)
          this.activateSector(this.level(this.selected), this.status(this.selected) === 'done');
      },
      { signal },
    );
  }
  draw(state: CampaignMapState) {
    this.state = state;
    this.open(-1);
  }
  private activePage() {
    return Math.max(
      0,
      layout.sections.findIndex((section) =>
        section.points.some((p) => this.level(p) === this.activeLevel()),
      ),
    );
  }
  private activeLevel() {
    return this.state.level + Number(this.state.completed);
  }
  private level(point: MapPoint) {
    return campaignRegistry.chapter.sectors.find((s) => s.routeId === point.routeId)?.level ?? 0;
  }
  private status(point: MapPoint) {
    if (this.view < 0) return point.id === 'krakow' ? 'active' : 'locked';
    const level = this.level(point);
    return level < this.activeLevel()
      ? 'done'
      : level === this.activeLevel() && this.state.lives > 0
        ? 'active'
        : 'locked';
  }
  private open(view: number) {
    this.view = view;
    const map = view < 0 ? layout.country : layout.sections[view];
    const points: readonly MapPoint[] = map.points;
    this.selected = points.find((p) => this.status(p) === 'active') ?? points[0];
    this.preload(asset(map.image));
    this.board.style.backgroundImage = `url("${asset(map.image)}")`;
    this.header.textContent =
      (view < 0 ? 'Polska · Kampania' : 'Kraków · ' + layout.sections[view].area) +
      (this.state.replayLevel ? ` · Powtórka · sektor ${this.state.replayLevel}` : '');
    this.pageLabel.textContent =
      view < 0
        ? `${Math.min(this.activeLevel(), campaignRegistry.lastLevel)}/${campaignRegistry.lastLevel} odblokowanych sektorów`
        : `${view + 1} / ${layout.sections.length}`;
    this.previous.hidden = view < 0;
    this.next.hidden = view < 0;
    this.country.hidden = view < 0;
    this.previous.disabled = view <= 0;
    this.next.disabled = view < 0 || view === layout.sections.length - 1;
    this.country.disabled = view < 0;
    this.board.replaceChildren();
    for (const point of points) {
      const pin = document.createElement('button');
      pin.type = 'button';
      pin.className = 'campaign-pin ' + this.status(point);
      pin.style.left = (point.x / 764) * 100 + '%';
      pin.style.top = (point.y / 1024) * 100 + '%';
      pin.textContent = view < 0 ? point.name : point.id + (point.boss ? ' ◆' : '');
      pin.title = point.name;
      pin.setAttribute('aria-label', point.name + ' ' + this.status(point));
      pin.addEventListener('click', () => {
        this.selected = point;
        this.update();
      });
      this.board.append(pin);
    }
    this.update();
  }
  private update() {
    const p = this.selected;
    if (!p) return;
    const state = this.status(p);
    const completed = Math.min(
      campaignRegistry.lastLevel,
      this.state.level - 1 + Number(this.state.completed),
    );
    this.info.textContent = `${p.name} · ${state === 'done' ? 'Oczyszczony' : state === 'locked' ? 'Zablokowany' : 'Aktywny'} · ${completed}/${campaignRegistry.lastLevel} sektorów · HP ${Math.round(this.state.hp)}/${this.state.maxHp} · Życia ${this.state.lives}`;
    this.action.disabled = state === 'locked' || (state === 'done' && !!this.state.replayLevel);
    this.action.textContent =
      this.view < 0
        ? 'Zobacz Kraków'
        : state === 'done'
          ? 'Zagraj ponownie'
          : this.state.replayLevel && state === 'active'
            ? `Wróć do sektora ${this.activeLevel()} · ${p.name}`
            : 'Kontynuuj';
  }
}
