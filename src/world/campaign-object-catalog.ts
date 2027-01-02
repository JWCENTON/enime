/** Campaign street-object definitions. Placement and lighting belong to sector data. */
export interface CampaignObjectDefinition {
  model: string;
  low?: string;
  material: string;
  anchor: 'ground' | 'water' | 'wall';
  collision: readonly [number, number, number];
  ballistic?: boolean;
  lodDistance?: number;
}
const object = (
  model: string,
  material: string,
  collision: readonly [number, number, number],
  extra: Partial<CampaignObjectDefinition> = {},
): CampaignObjectDefinition => ({ model, material, collision, anchor: 'ground', ...extra });
export const campaignObjects: Readonly<Record<string, CampaignObjectDefinition>> = Object.freeze({
  lamp: object('golden-lamp', 'painted metal and amber glass', [0.3, 0.3, 3.8], {
    low: 'golden-lamp-low',
    lodDistance: 84,
  }),
  bench: object('bench', 'wood and painted metal', [1.05, 0.43, 1.05], { low: 'bench-low' }),
  bin: object('bin', 'painted metal', [0.35, 0.35, 1], { low: 'bin-low' }),
  'flower-trough': object('flower-trough', 'stone and foliage', [0.95, 0.5, 0.8], {
    low: 'flower-trough-low',
  }),
  'wisla-post': object('wisla-post', 'stone', [0.27, 0.27, 1.05], { low: 'wisla-post-low' }),
  'wisla-balustrade-240': object('wisla-balustrade-240', 'metal', [1.2, 0.2, 1], {
    low: 'wisla-balustrade-240-low',
  }),
  'low-quay': object('wawel02/Wall6', 'brick and stone', [1.5, 0.32, 0.95]),
  'retaining-wall': object('wawel02/Wall6', 'brick and stone', [2.83, 0.55, 3.8], {
    low: 'wawel02/Wall6Low',
    ballistic: true,
    anchor: 'wall',
  }),
  'brick-watchtower': object('wawel02/GateTower', 'brick and stone', [3.5, 3.5, 15], {
    ballistic: true,
  }),
  'river-launch': object('campaign-vessels/WaterTram', 'painted hull and glass', [0.3, 0.3, 1], {
    anchor: 'water',
    low: 'campaign-vessels/WaterTram',
  }),
  linden: object('atlas/lipa', 'atlas and bark', [0.35, 0.35, 5.5]),
  maple: object('atlas/klon', 'atlas and bark', [0.35, 0.35, 6]),
  poplar: object('atlas/topola', 'atlas and bark', [0.35, 0.35, 7]),
  shrub: object('atlas/bukszpan', 'understory atlas', [0.3, 0.3, 1]),
  flower: object('atlas/margerytki', 'understory atlas', [0.3, 0.3, 1]),
  ivy: object('atlas/bluszcz-pnacze', 'understory atlas', [0.3, 0.3, 1], { anchor: 'wall' }),
  grass: object('atlas/kostrzewa', 'understory atlas', [0.3, 0.3, 1]),
  window: object('wawel03', 'architectural glazing', [0.3, 0.3, 1], { anchor: 'wall' }),
});
