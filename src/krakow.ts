import { routeDurationSeconds } from './route-metrics.ts';
// ENIME | Kraków 2087. Local campaign director. Time in simulation seconds.
// Authored landmark sequence, not surveyed geometry. Bind routeId to validated OSM paths.
// Use instead of generic spawn timers. Reset director on restart, never on pause.
import { EncounterDirector } from './campaign/encounter-director.ts';
import type { Upgrade, Formation, Boss, Sector } from './campaign/encounter-types.ts';
export type { Sector } from './campaign/encounter-types.ts';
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
export function director(level: number) {
  const sector: Sector | undefined = krakow[level - 1];
  if (!sector) throw new RangeError('Kraków 1–15');
  return new EncounterDirector(sector);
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
