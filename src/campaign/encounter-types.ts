export type Upgrade =
  | 'boost-shield'
  | 'boost-rate'
  | 'boost-double'
  | 'rate'
  | 'damage'
  | 'armor'
  | 'health'
  | 'repair'
  | 'shield'
  | 'double'
  | 'triple'
  | 'pierce'
  | 'explosive'
  | 'electricity'
  | 'regeneration'
  | 'tactical';
export type Formation =
  'fan' | 'left' | 'right' | 'split' | 'chevron' | 'diagonal' | 'escort' | 'protective';
export type Boss = 'watcher' | 'relay' | 'gatekeeper';
export interface Sector {
  level: number;
  routeId: string;
  location: string;
  title: string;
  radio: string;
  formation: Formation;
  left: Upgrade;
  right: Upgrade;
  boss: Boss | null;
  duration: number;
  trackAfter: number;
  warning: number;
  speed: number;
  activeLimit: number;
  maxHeight: number;
}
export type Event =
  | { at: number; kind: 'wave'; formation: Formation; count: number; spacing: number }
  | { at: number; kind: 'choice'; id: string; offers: readonly [Upgrade, Upgrade] }
  | { at: number; kind: 'heavy' | 'missile' }
  | { at: number; kind: 'boss'; boss: Boss; parts: readonly string[] };
