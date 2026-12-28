import { routeDurationSeconds } from './route-metrics.ts';
// ENIME | Kraków 2087. Local campaign director. Time in simulation seconds.
// Authored landmark sequence, not surveyed geometry. Bind routeId to validated OSM paths.
// Use instead of generic spawn timers. Reset director on restart, never on pause.
type Upgrade =
  | 'rate'
  | 'damage'
  | 'armor'
  | 'health'
  | 'shield'
  | 'double'
  | 'triple'
  | 'pierce'
  | 'explosive'
  | 'tactical';
type Formation = 'fan' | 'left' | 'right' | 'split' | 'chevron';
type Boss = 'watcher' | 'relay' | 'gatekeeper';
type ChapterRow = readonly [string, string, string, Formation, Upgrade, Upgrade];
const rows: readonly ChapterRow[] = [
  [
    'Bulwar Czerwieński',
    'Poranek nad Wisłą',
    'Sygnał z Wawelu. Sprawdź lewy i prawy tor.',
    'fan',
    'rate',
    'armor',
  ],
  [
    'Smocza Jama',
    'Cień pod skałą',
    'Czerwone oko oznacza przygotowanie do szarży.',
    'left',
    'double',
    'armor',
  ],
  [
    'Podzamcze',
    'Brama zamku',
    'Osłona pęka po kilku trafieniach. Wybierz jedną kapsułę.',
    'right',
    'damage',
    'shield',
  ],
  [
    'Planty przy Wawelu',
    'Zielony korytarz',
    'Dwie grupy nad koronami drzew. Obserwuj boki.',
    'split',
    'pierce',
    'armor',
  ],
  [
    'Grodzka',
    'Oko NEXUS',
    'Zniszcz oba sensory Strażnika, potem rdzeń.',
    'chevron',
    'rate',
    'shield',
  ],
  [
    'Plac Wszystkich Świętych',
    'Przerwana transmisja',
    'Odebrano fragment wiadomości z północy.',
    'left',
    'explosive',
    'health',
  ],
  [
    'Grodzka przy Rynku',
    'Wąskie przejście',
    'Ciężki dron osłania środek. Szukaj bocznej luki.',
    'right',
    'pierce',
    'rate',
  ],
  [
    'Rynek Główny',
    'Echo Sukiennic',
    'Przechwyć rakietę w środku formacji.',
    'fan',
    'triple',
    'shield',
  ],
  [
    'Floriańska',
    'Czerwony korytarz',
    'Przeciwnicy atakują naprzemiennie. Zachowaj miejsce na unik.',
    'split',
    'armor',
    'damage',
  ],
  [
    'Barbakan',
    'Przekaźnik',
    'Zniszcz anteny zanim przekaźnik wezwie kolejną falę.',
    'chevron',
    'explosive',
    'shield',
  ],
  [
    'Plac Matejki',
    'Sygnał z Warszawy',
    'Ocalał konwój. Jego ostatni sygnał prowadzi na północ.',
    'left',
    'double',
    'health',
  ],
  [
    'Warszawska',
    'Nad torami',
    'Wybierz między odpornością a przebiciem pancerza.',
    'right',
    'armor',
    'pierce',
  ],
  [
    'Aleja 29 Listopada',
    'Pościg',
    'Ciężkie maszyny nadciągają za pierwszą linią.',
    'chevron',
    'rate',
    'shield',
  ],
  [
    'Prądnik Czerwony',
    'Ostatnia transmisja',
    'Przed nami blokada. Przygotuj broń na długą walkę.',
    'split',
    'damage',
    'health',
  ],
  [
    'Wylot na Węgrzce',
    'Północna granica',
    'Zniszcz silniki Strażnika Bramy i otwórz drogę na Miechów.',
    'fan',
    'triple',
    'armor',
  ],
];
export const krakow = rows.map(([location, title, radio, formation, left, right], i) => {
  const level = i + 1;
  const boss: Boss | null =
    level === 5 ? 'watcher' : level === 10 ? 'relay' : level === 15 ? 'gatekeeper' : null;
  return {
    level,
    routeId: 'krk-' + String(level).padStart(2, '0'),
    location,
    title,
    radio,
    formation,
    left,
    right,
    boss,
    duration: routeDurationSeconds(level),
    trackAfter: 0.68 - i * 0.01,
    warning: 1.2 - i * 0.025,
    speed: 1 + i * 0.035,
    activeLimit: 2 + Math.floor(i / 2),
    maxHeight: 2,
  };
});
export type Sector = (typeof krakow)[number];
export type Event =
  | { at: number; kind: 'wave'; formation: Formation; count: number; spacing: number }
  | { at: number; kind: 'choice'; id: string; offers: readonly [Upgrade, Upgrade] }
  | { at: number; kind: 'heavy' | 'missile' }
  | { at: number; kind: 'boss'; boss: Boss; parts: readonly string[] };
const parts = {
  watcher: ['sensorL', 'sensorR'],
  relay: ['antennaL', 'antennaR'],
  gatekeeper: ['engineL', 'engineR'],
};
const formations: Formation[] = ['fan', 'left', 'right', 'split', 'chevron'];
export function director(level: number) {
  const s = krakow[level - 1];
  if (!s) throw new RangeError('Kraków 1–15');
  const events: Event[] = [];
  const pairs: [Upgrade, Upgrade][] = [
    [s.left, s.right],
    level === 1 ? ['armor', 'double'] : ['rate', 'armor'],
    ['damage', 'shield'],
  ];
  pairs.forEach((offers, i) =>
    events.push({
      at: [5, s.duration * 0.35, s.duration * 0.68][i],
      kind: 'choice',
      id: s.routeId + '-' + i,
      offers,
    }),
  );
  // Release visible reserve drones, never spawn at attack distance.
  for (let n = 0, at = 0; at < s.duration - 7; n++, at += Math.max(3, 6 - 0.2 * (level - 1))) {
    events.push({
      at,
      kind: 'wave',
      formation: n % 2 === 0 ? s.formation : formations[(level + n) % 5],
      count: 2 + Math.floor(level / 3) + Math.min(n, 2),
      spacing: 0.85 - 0.025 * level,
    });
  }
  events.push({ at: level === 1 ? 48 : 30, kind: 'heavy' });
  if (level >= 3) events.push({ at: level < 6 ? 42 : 16, kind: 'missile' });
  if (level >= 7) events.push({ at: 48, kind: 'heavy' });
  if (level >= 9) events.push({ at: 55, kind: 'missile' });
  if (s.boss) events.push({ at: s.duration - 5, kind: 'boss', boss: s.boss, parts: parts[s.boss] });
  events.sort((a, b) => a.at - b.at);
  let cursor = 0,
    last = -1,
    core = false;
  const remaining = new Set<string>(s.boss ? parts[s.boss] : []);
  return {
    sector: s,
    advance(t: number) {
      if (!Number.isFinite(t) || t < 0 || t < last)
        throw new RangeError('Invalid simulation clock');
      last = t;
      const start = cursor;
      while (cursor < events.length && events[cursor].at <= t) cursor++;
      return events.slice(start, cursor);
    },
    destroyPart(id: string) {
      if (!s.boss || last < s.duration - 5 || core) return false;
      if (id === 'core' && remaining.size === 0) {
        core = true;
        return true;
      }
      return remaining.delete(id);
    },
    canFinish(routeEnd: boolean) {
      return routeEnd && last >= s.duration && (!s.boss || core);
    },
  };
}
// Pass canReward bound to current save. Never offer unavailable rewards.
export function validPair(offers: readonly Upgrade[], allowed: (r: Upgrade) => boolean) {
  const pool: Upgrade[] = [
    ...offers,
    'rate',
    'armor',
    'damage',
    'shield',
    'health',
    'double',
    'pierce',
    'explosive',
  ];
  const a = [...new Set(pool)].filter(allowed);
  return a.length >= 2 ? ([a[0], a[1]] as const) : null;
}
// Save initial forward gap per drone. Before threshold retain formation, no player steering.
export function canTrack(
  s: Sector,
  startGap: number,
  gap: number,
  visibleSeconds: number,
  active: number,
) {
  return (
    startGap > 0 &&
    gap > 0 &&
    gap <= startGap * (1 - s.trackAfter) &&
    visibleSeconds >= 1.5 &&
    active < s.activeLimit
  );
}
