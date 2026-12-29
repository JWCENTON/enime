export const evolutionHeights = [1.7, 2, 2.8, 4, 7, 12, 18, 30, 50, 80, 120, 200] as const;
export const stageHeight = (stage: number) =>
  evolutionHeights[Math.max(0, Math.min(evolutionHeights.length - 1, stage - 1))];
export const regions = [
  'Kraków Wawel',
  'Kraków centrum',
  'Północ Krakowa',
  'Miechów',
  'Jędrzejów',
  'Kielce',
  'Radom',
  'Grójec',
  'Piaseczno',
  'Warszawa',
] as const;
export const plannedCampaignSectors = 100;
export const regionForLevel = (level: number) =>
  regions[Math.min(regions.length - 1, Math.floor((Math.max(1, level) - 1) / 10))];
