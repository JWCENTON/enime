import { campaignRegistry, type CampaignRegistry } from './campaign/campaign-registry.ts';
import { playerConfig, rewardConfig } from './config/combat.ts';
import { stageHeight } from './campaign.ts';
export type Reward =
  | 'boost-shield'
  | 'boost-rate'
  | 'boost-double'
  | 'rate'
  | 'damage'
  | 'double'
  | 'triple'
  | 'pierce'
  | 'explosive'
  | 'electricity'
  | 'regeneration'
  | 'armor'
  | 'health'
  | 'repair'
  | 'shield'
  | 'tactical'
  | 'exo'
  | 'mech'
  | 'flight';
export interface Progression {
  evolutionStage: number;
  physicalHeight: number;
  weaponType: string;
  weaponLevel: number;
  fireRate: number;
  projectileDamage: number;
  projectileCount: number;
  armorLevel: number;
  maxHealth: number;
  shieldLevel: number;
  technologyLevel: number;
  flightUnlocked: boolean;
  unlockedAbilities: string[];
}
export type ProgressionView = Readonly<Omit<Progression, 'unlockedAbilities'>> & {
  readonly unlockedAbilities: readonly string[];
};
export const initialProgression = (): Progression => ({
  evolutionStage: 1,
  physicalHeight: playerConfig.humanHeight,
  weaponType: 'Pistolet energ.',
  weaponLevel: 1,
  fireRate: playerConfig.initialFireRate,
  projectileDamage: playerConfig.initialDamage,
  projectileCount: playerConfig.initialProjectiles,
  armorLevel: 0,
  maxHealth: playerConfig.initialHealth,
  shieldLevel: 0,
  technologyLevel: 0,
  flightUnlocked: false,
  unlockedAbilities: [],
});
const caps = [2, 2.5, 3, 4, 5, 7, 10, 15, 25, 40, 60, 100];
export const heightLimit = (level: number, campaign: CampaignRegistry = campaignRegistry) =>
  campaign.isAuthored(level) ? 2 : (caps[Math.floor((Math.max(1, level) - 1) / 5)] ?? 200);
export const rewardLabels: Record<Reward, string> = {
  'boost-shield': 'OSŁONA',
  'boost-rate': 'SZYBKOSTRZELNOŚĆ',
  'boost-double': 'PODWÓJNY STRZAŁ',
  rate: 'SZYBKOSTRZELNOŚĆ',
  damage: 'SILNIEJSZE POCISKI',
  double: 'PODWÓJNY STRZAŁ',
  triple: 'POTRÓJNY STRZAŁ',
  pierce: 'PRZEBICIE',
  explosive: 'AMUNICJA WYBUCHOWA',
  electricity: 'ŁUK ELEKTRYCZNY',
  regeneration: 'REGENERACJA TARCZY',
  armor: 'PANCERZ',
  health: 'ZDROWIE',
  repair: 'NAPRAWA',
  shield: 'TARCZA ENERGETYCZNA',
  tactical: 'PANCERZ BOJOWY',
  exo: 'EGZOSZKIELET',
  mech: 'LEKKI MECH',
  flight: 'LOT',
};
export type RewardCategory = 'weapon' | 'defense' | 'evolution' | 'technology';
export interface RewardDefinition {
  category: RewardCategory;
  reserve: boolean;
  available: (p: Progression, level: number, campaign: CampaignRegistry) => boolean;
  apply: (p: Progression) => void;
}
export class RewardRegistry<K extends string> {
  private readonly definitions: Readonly<Record<K, RewardDefinition>>;
  constructor(definitions: Readonly<Record<K, RewardDefinition>>) {
    this.definitions = definitions;
  }
  definition(id: K): RewardDefinition {
    return this.definitions[id];
  }
  available(p: Progression, id: K, level: number, campaign = campaignRegistry) {
    return this.definition(id).available(p, level, campaign);
  }
  apply(p: Progression, id: K, level: number, campaign = campaignRegistry) {
    if (!this.available(p, id, level, campaign)) return false;
    this.definition(id).apply(p);
    return true;
  }
}
const always = () => true;
const weapon = (
  available: RewardDefinition['available'],
  apply: RewardDefinition['apply'],
): RewardDefinition => ({
  category: 'weapon',
  reserve: true,
  available,
  apply: (p) => {
    apply(p);
    p.weaponLevel++;
  },
});
const defense = (apply: RewardDefinition['apply']): RewardDefinition => ({
  category: 'defense',
  reserve: false,
  available: always,
  apply,
});
const ability = (id: string) =>
  weapon(
    (p) => !p.unlockedAbilities.includes(id),
    (p) => {
      p.unlockedAbilities.push(id);
    },
  );
const form = (stage: number, height: number): RewardDefinition => ({
  category: 'evolution',
  reserve: false,
  available: (p, l, campaign) => p.evolutionStage < stage && heightLimit(l, campaign) >= height,
  apply: (p) => {
    p.evolutionStage = stage;
    p.physicalHeight =
      stage <= 2 ? playerConfig.humanHeight : Math.max(p.physicalHeight, stageHeight(stage));
  },
});
export const rewardRegistry = new RewardRegistry<Reward>({
  'boost-shield': {
    category: 'defense',
    reserve: false,
    available: (_p, l, campaign) =>
      ['krk-01', 'krk-02'].includes(campaign.sector(l)?.routeId ?? ''),
    apply: () => {},
  },
  'boost-rate': {
    category: 'weapon',
    reserve: false,
    available: (_p, l, campaign) => campaign.sector(l)?.routeId === 'krk-01',
    apply: () => {},
  },
  'boost-double': {
    category: 'weapon',
    reserve: false,
    available: (_p, l, campaign) => campaign.sector(l)?.routeId === 'krk-01',
    apply: () => {},
  },
  rate: weapon(
    (p, l, campaign) =>
      p.fireRate * rewardConfig.rateMultiplier <=
      (campaign.isAuthored(l) ? rewardConfig.chapterMaxRate : rewardConfig.maxRate),
    (p) => {
      p.fireRate *= rewardConfig.rateMultiplier;
    },
  ),
  damage: weapon(
    (p, l, campaign) =>
      p.projectileDamage * rewardConfig.damageMultiplier <=
      (campaign.isAuthored(l) ? rewardConfig.chapterMaxDamage : rewardConfig.maxDamage),
    (p) => {
      p.projectileDamage *= rewardConfig.damageMultiplier;
    },
  ),
  double: weapon(
    (p) => p.projectileCount < 2,
    (p) => {
      p.projectileCount = 2;
    },
  ),
  triple: weapon(
    (p) => p.projectileCount < 3,
    (p) => {
      p.projectileCount = 3;
    },
  ),
  pierce: ability('pierce'),
  explosive: ability('explosive'),
  electricity: ability('electricity'),
  regeneration: {
    category: 'defense',
    reserve: true,
    available: (p) => p.shieldLevel > 0 && !p.unlockedAbilities.includes('regeneration'),
    apply: (p) => {
      p.unlockedAbilities.push('regeneration');
      p.technologyLevel++;
    },
  },
  armor: defense((p) => {
    p.armorLevel++;
    p.maxHealth += rewardConfig.armorHealth;
  }),
  health: defense((p) => {
    p.maxHealth += rewardConfig.armorHealth;
  }),
  repair: defense(() => {}),
  shield: defense((p) => {
    p.shieldLevel += rewardConfig.shieldStrength;
  }),
  tactical: form(2, 2),
  exo: form(3, 2.8),
  mech: form(4, 4),
  flight: {
    category: 'technology',
    reserve: false,
    available: (p, l, campaign) => !p.flightUnlocked && heightLimit(l, campaign) >= 18,
    apply: (p) => {
      p.flightUnlocked = true;
      p.technologyLevel++;
    },
  },
});
export const category = (r: Reward) => rewardRegistry.definition(r).category;
export const reservesReward = (r: Reward) => rewardRegistry.definition(r).reserve;
export const canReward = (p: Progression, r: Reward, level: number, campaign = campaignRegistry) =>
  rewardRegistry.available(p, r, level, campaign);
export const applyReward = (
  p: Progression,
  r: Reward,
  level: number,
  campaign = campaignRegistry,
) => rewardRegistry.apply(p, r, level, campaign);
export const firstPairs: readonly [Reward, Reward][] = [
  ['rate', 'armor'],
  ['armor', 'double'],
  ['damage', 'shield'],
  ['tactical', 'repair'],
  ['triple', 'health'],
  ['pierce', 'shield'],
];

export const rewardDetails: Record<Reward, string> = {
  'boost-shield': 'Blokuje 1 trafienie',
  'boost-rate': '+30% przez 10 s',
  'boost-double': '2 pociski przez 8 s',
  rate: '+25% strzałów/s',
  damage: '+20% obrażeń',
  double: '2 pociski naraz',
  triple: '3 pociski z rozrzutem',
  pierce: 'Przebija 1 cel',
  explosive: '50% obrażeń bliskim dronom',
  electricity: 'Łuk: 40% obrażeń sąsiadowi',
  regeneration: 'Odnawia 2 pkt tarczy/s',
  armor: '+20 HP · -5% obrażeń (maks. 50%)',
  health: '+20 maks. HP',
  repair: '+35 HP',
  shield: 'Pochłania 30 obrażeń',
  tactical: 'Pancerz bojowy',
  exo: 'Egzoszkielet',
  mech: 'Lekki mech',
  flight: 'Odblokowanie lotu',
};

export function rewardPresentation(reward: Reward, level: number) {
  return level === 2 && reward === 'shield'
    ? { label: 'TARCZA MAGNETYCZNA', detail: 'Pochłania 30 obrażeń z przodu' }
    : { label: rewardLabels[reward], detail: rewardDetails[reward] };
}
