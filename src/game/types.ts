export type GameState = 'TITLE_MENU' | 'PLAYING' | 'PAUSED' | 'GAME_OVER';

export type PlatformKind = 'solid' | 'moving' | 'fragile' | 'spring' | 'boost';

export type PowerUpKind = 'feather' | 'shield' | 'magnet' | 'double' | 'slow';

export type MissionMetric = 'altitude' | 'shards' | 'rings' | 'stomps' | 'score' | 'powerups';

export type UpgradeId = 'magnet' | 'boost' | 'dash' | 'fortune' | 'duration';

export type BoosterId = 'startShield' | 'headstart' | 'startMagnet';

export interface MissionDef {
  id: string;
  title: string;
  metric: MissionMetric;
  target: number;
  reward: number;
}

export interface MissionProgress {
  id: string;
  progress: number;
  claimed: boolean;
}

export interface SkinDef {
  id: string;
  name: string;
  cost: number;
  tagline: string;
  bodyLight: string;
  bodyMid: string;
  bodyDark: string;
  wingAccent: string;
  outline: string;
  trailStart: string;
  trailEnd: string;
}

export interface TrailDef {
  id: string;
  name: string;
  cost: number;
  tagline: string;
  colors: string[];
  sparkle: boolean;
}

export interface UpgradeDef {
  id: UpgradeId;
  name: string;
  tagline: string;
  maxLevel: number;
  costs: number[];
}

export interface BoosterDef {
  id: BoosterId;
  name: string;
  tagline: string;
  cost: number;
}

export interface PlayerSave {
  bestAltitude: number;
  bestScore: number;
  shards: number;
  totalRuns: number;
  unlockedSkins: string[];
  equippedSkin: string;
  unlockedTrails: string[];
  equippedTrail: string;
  unlockedLevels: number[];
  selectedStartLevel: number;
  upgrades: Record<UpgradeId, number>;
  boosters: Record<BoosterId, number>;
  muted: boolean;
  missionsDay: string;
  missions: MissionProgress[];
}

export interface RunSummary {
  score: number;
  altitude: number;
  shardsEarned: number;
  ringsPassed: number;
  stomps: number;
  powerUpsCollected: number;
  maxCombo: number;
  isNewBestScore: boolean;
  isNewBestAltitude: boolean;
  biomeName: string;
  levelNumber: number;
  canRevive: boolean;
  reviveCost: number;
}

export interface ActivePowerUpHud {
  kind: Exclude<PowerUpKind, 'feather'>;
  remaining: number;
  total: number;
}

export interface HudSnapshot {
  score: number;
  altitude: number;
  runShards: number;
  combo: number;
  dashCharges: number;
  maxDashCharges: number;
  dashRechargeRatio: number;
  boostTimer: number;
  hasShield: boolean;
  activePowerUps: ActivePowerUpHud[];
  biomeName: string;
  levelNumber: number;
  bestScore: number;
}

export interface BiomePalette {
  level: number;
  name: string;
  tagline: string;
  minAltitude: number;
  unlockCost: number;
  shardMultiplier: number;
  skyTop: string;
  skyMid: string;
  skyHorizon: string;
  sunCore: string;
  sunGlow: string;
  mountainFar: string;
  mountainNear: string;
  cloudFill: string;
  cloudShade: string;
  platformTop: string;
  platformSide: string;
  platformTrim: string;
  aurora: boolean;
  rain?: boolean;
  embers?: boolean;
  stars?: number;
}
