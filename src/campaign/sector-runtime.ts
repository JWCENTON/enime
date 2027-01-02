import { campaignRegistry, type CampaignRegistry } from './campaign-registry.ts';
import { CampaignEncounterSystem } from './campaign-encounter-system.ts';
import { routeLengthMeters, TRAVEL_SPEED_METERS_PER_SECOND } from '../route-metrics.ts';
import { levelConfig } from '../config/difficulty.ts';
import { straightWorld, type WorldFactory, type WorldSpace } from '../world/world-space.ts';
import { EnvironmentalEventSystem } from '../systems/environmental-event-system.ts';
import { environmentalEvents } from '../config/environmental-events.ts';
import type { SpawnThreat } from './boss-controller.ts';
import { StarAvenue, type StarView } from '../systems/star-avenue.ts';
import { isStarAvenue, avenue } from '../config/star-avenue.ts';
import { isWawelSlice, stageOne } from '../config/stage-one.ts';
/** Owns sector world creation, deterministic random stream and encounter lifecycle. */
export class SectorRuntime {
  readonly environment = new EnvironmentalEventSystem();
  readonly encounters: CampaignEncounterSystem;
  readonly registry: CampaignRegistry;
  private readonly factory: WorldFactory;
  private worldValue!: WorldSpace;
  private seed: number;
  private entrySeedValue = 0;
  private nextIdValue = 0;
  private encounterSource?: () => void;
  private configLevel = 0;
  private configValue?: Readonly<ReturnType<typeof levelConfig>>;
  private readonly avenue = new StarAvenue();
  private pulseWaveSent = false;
  private activeLevel = 1;
  constructor(seed: number, registry: CampaignRegistry, factory?: WorldFactory) {
    this.registry = registry;
    this.seed = seed;
    this.encounters = new CampaignEncounterSystem(registry);
    this.factory =
      factory ??
      ((level) =>
        straightWorld(
          registry === campaignRegistry && registry.isAuthored(level)
            ? routeLengthMeters(level)
            : (registry.sector(level)?.duration ?? levelConfig(level).length) *
                TRAVEL_SPEED_METERS_PER_SECOND,
        ));
  }
  get world() {
    return this.worldValue;
  }
  get entrySeed() {
    return this.entrySeedValue;
  }
  get randomState() {
    return this.seed;
  }
  restoreSeed(seed: number) {
    this.seed = seed;
  }
  begin(level: number) {
    this.activeLevel = level;
    this.avenue.reset();
    this.pulseWaveSent = false;
    this.entrySeedValue = this.seed;
    this.worldValue = this.factory(level);
  }
  get stars(): StarView | undefined {
    return isStarAvenue(this.registry.sector(this.activeLevel)) ? this.avenue : undefined;
  }
  advanceRoute(
    dt: number,
    distance: number,
    lane: number,
    position: { distance: number; lane: number },
  ) {
    if (this.stars) this.avenue.advance(dt, distance, lane, position.distance, position.lane);
  }
  get population() {
    const sector = this.registry.sector(this.activeLevel);
    return isWawelSlice(sector) ? stageOne : isStarAvenue(sector) ? avenue : undefined;
  }
  resetEncounters(level: number) {
    this.encounters.reset(level);
    this.environment.reset(environmentalEvents[this.registry.sector(level)?.routeId ?? ''] ?? []);
  }
  nextId() {
    return ++this.nextIdValue;
  }
  random() {
    this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0;
    return this.seed / 4294967296;
  }
  config(level: number) {
    if (this.configLevel === level && this.configValue) return this.configValue;
    const cfg = levelConfig(level);
    const sector = this.registry.sector(level);
    const difficulty = this.registry.difficulty(level);
    this.configLevel = level;
    this.configValue = sector
      ? {
          ...cfg,
          damage: difficulty.damage,
          health: difficulty.health,
          length: sector.duration,
          speed: sector.speed,
          boss: !!sector.boss,
        }
      : cfg;
    return this.configValue;
  }
  overrideEncounters(source: () => void) {
    this.encounterSource = source;
  }
  advance(time: number, dt: number, difficulty: number, spawn: SpawnThreat) {
    if (this.encounterSource) this.encounterSource();
    else {
      const remaining = this.stars?.remaining ?? 0;
      if (
        !this.pulseWaveSent &&
        remaining > 0 &&
        remaining <= avenue.seconds - avenue.reinforcementDelay + 1e-9
      ) {
        this.pulseWaveSent = true;
        for (const lane of [-3, -1.5, 0, 1.5, 3]) {
          const threat = spawn(
            'scout',
            -24 - Math.abs(lane) * 1.25,
            lane,
            1.6 + Math.abs(lane) * 0.3,
            'scout',
          );
          if (threat) threat.arrivalRemaining = avenue.arrivalSeconds;
        }
      }
      this.encounters.advance(time, dt, difficulty, spawn, () => this.random());
    }
  }
}
