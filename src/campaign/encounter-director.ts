import type { Boss, Event, Formation, Sector, Upgrade } from './encounter-types.ts';
import { isWawelSlice } from '../config/stage-one.ts';
import { combatConfig } from '../config/combat.ts';

const parts: Record<Boss, readonly string[]> = {
  watcher: ['sensorL', 'sensorR'],
  relay: ['antennaL', 'antennaR'],
  gatekeeper: ['engineL', 'engineR'],
};
const formations: readonly Formation[] = [
  'fan',
  'left',
  'right',
  'split',
  'chevron',
  'diagonal',
  'escort',
  'protective',
];

function wawelSchedule(sector: Sector): Event[] {
  const duration = sector.duration;
  const offers: [Upgrade, Upgrade][] = [
    ['boost-shield', 'boost-rate'],
    ['boost-rate', 'boost-double'],
    ['boost-double', 'boost-rate'],
  ];
  const events: Event[] = offers.map((pair, i) => ({
    at: [25, duration * 0.48, duration * 0.9][i],
    kind: 'choice',
    id: sector.routeId + '-' + i,
    offers: pair,
  }));
  // Three scouts in a fan occupy the left half (-3.10, -1.55, 0 m).
  // Launch at 143 m, then resume after the 216 m dragon camera cue.
  const waveSeconds = [12, 21, 30, 36, 42, 48, 54, 60, 65, 99];
  for (const [wave, at] of waveSeconds.entries()) {
    if (at >= duration) break;
    const progress = at / duration;
    events.push({
      at,
      kind: 'wave',
      formation: wave < formations.length ? formations[wave] : 'fan',
      count: progress < 0.25 ? 2 : 3,
      spacing: 1.55,
    });
  }
  return events.sort((a, b) => a.at - b.at);
}

export function encounterSchedule(sector: Sector): Event[] {
  return isWawelSlice(sector) ? wawelSchedule(sector) : standardSchedule(sector);
}
function standardSchedule(sector: Sector): Event[] {
  const { level, duration } = sector;
  const pairs: [Upgrade, Upgrade][] = [
    [sector.left, level >= 2 ? 'repair' : sector.right],
    level === 1 ? ['armor', 'double'] : ['rate', 'repair'],
    level >= 8 ? ['electricity', 'regeneration'] : ['damage', 'shield'],
  ];
  if (duration >= 75) pairs.push(['repair', 'armor']);
  const events: Event[] = pairs.map((offers, i) => ({
    at: [level === 1 ? 5 : 0, duration * 0.35, duration * 0.68, duration * 0.76][i],
    kind: 'choice',
    id: sector.routeId + '-' + i,
    offers,
  }));
  for (
    let n = 0, at = 0;
    at < duration - 10;
    n++, at += Math.max(4, combatConfig.spawnInterval - 0.12 * (level - 1))
  ) {
    const progress = at / duration;
    const count =
      (progress < 0.1 ? 3 : progress < 0.25 ? 5 : progress < 0.55 ? 7 : progress < 0.85 ? 8 : 10) +
      Math.floor(level / 4);
    events.push({
      at,
      kind: 'wave',
      formation: n % 3 === 0 ? sector.formation : formations[(level + n) % formations.length],
      count,
      spacing: 1.6,
    });
  }
  events.push({ at: duration * 0.44, kind: 'heavy' });
  if (level >= 3) events.push({ at: duration * 0.35, kind: 'missile' });
  if (level >= 7) events.push({ at: duration * 0.7, kind: 'heavy' });
  if (level >= 9) events.push({ at: duration * 0.8, kind: 'missile' });
  if (sector.boss)
    events.push({ at: duration - 5, kind: 'boss', boss: sector.boss, parts: parts[sector.boss] });
  else
    events.push({
      at: Math.max(0, duration - 14),
      kind: 'wave',
      formation: 'split',
      count: 10 + Math.floor(level / 3),
      spacing: 1.2,
    });
  return events.sort((a, b) => a.at - b.at);
}

export class EncounterDirector {
  readonly sector: Sector;
  private readonly events: Event[];
  private readonly remaining: Set<string>;
  private cursor = 0;
  private last = -1;
  private core = false;
  constructor(sector: Sector) {
    this.sector = sector;
    this.events = encounterSchedule(sector);
    this.remaining = new Set(sector.boss ? parts[sector.boss] : []);
  }
  advance(time: number) {
    if (!Number.isFinite(time) || time < 0 || time < this.last)
      throw new RangeError('Invalid simulation clock');
    this.last = time;
    const start = this.cursor;
    while (this.cursor < this.events.length && this.events[this.cursor].at <= time) this.cursor++;
    return this.events.slice(start, this.cursor);
  }
  destroyPart(id: string) {
    if (!this.sector.boss || this.last < this.sector.duration - 5 || this.core) return false;
    if (id === 'core' && this.remaining.size === 0) {
      this.core = true;
      return true;
    }
    return this.remaining.delete(id);
  }
  canFinish(routeEnd: boolean) {
    return routeEnd && this.last >= this.sector.duration && (!this.sector.boss || this.core);
  }
}
