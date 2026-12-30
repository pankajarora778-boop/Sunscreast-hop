import type {
  BiomePalette,
  BoosterDef,
  BoosterId,
  MissionDef,
  PlayerSave,
  SkinDef,
  TrailDef,
  UpgradeDef,
  UpgradeId,
} from './types';

export const SAVE_KEY = 'suncrest_hop_save_v1';

export const SKINS: SkinDef[] = [
  {
    id: 'suncrest',
    name: 'Suncrest',
    cost: 0,
    tagline: 'Gilded dawn feathers and warm amber crest',
    bodyLight: '#fde68a',
    bodyMid: '#f59e0b',
    bodyDark: '#b45309',
    wingAccent: '#ea580c',
    outline: '#063342',
    trailStart: 'rgba(251, 191, 36, 0.72)',
    trailEnd: 'rgba(234, 88, 12, 0)',
  },
  {
    id: 'coral-swift',
    name: 'Coral Swift',
    cost: 60,
    tagline: 'Bright reef coral wings built for fast glides',
    bodyLight: '#fed7aa',
    bodyMid: '#fb7185',
    bodyDark: '#be123c',
    wingAccent: '#f97316',
    outline: '#3b0a18',
    trailStart: 'rgba(251, 113, 133, 0.72)',
    trailEnd: 'rgba(249, 115, 22, 0)',
  },
  {
    id: 'jade-crane',
    name: 'Jade Crane',
    cost: 120,
    tagline: 'Sea-glass teal plumage with serene mint trim',
    bodyLight: '#a7f3d0',
    bodyMid: '#14b8a6',
    bodyDark: '#0f766e',
    wingAccent: '#facc15',
    outline: '#052e2b',
    trailStart: 'rgba(45, 212, 191, 0.72)',
    trailEnd: 'rgba(167, 243, 208, 0)',
  },
  {
    id: 'obsidian-ember',
    name: 'Ember Kite',
    cost: 220,
    tagline: 'Volcanic slate silhouette edged in molten gold',
    bodyLight: '#fcd34d',
    bodyMid: '#334155',
    bodyDark: '#0f172a',
    wingAccent: '#f97316',
    outline: '#020617',
    trailStart: 'rgba(249, 115, 22, 0.78)',
    trailEnd: 'rgba(252, 211, 77, 0)',
  },
  {
    id: 'aurora-sovereign',
    name: 'Aurora Sovereign',
    cost: 340,
    tagline: 'Iridescent polar crest gleaming emerald and cyan',
    bodyLight: '#f0fdf4',
    bodyMid: '#34d399',
    bodyDark: '#0284c7',
    wingAccent: '#fde047',
    outline: '#042f2e',
    trailStart: 'rgba(52, 211, 153, 0.8)',
    trailEnd: 'rgba(56, 189, 248, 0)',
  },
  {
    id: 'tempest-owl',
    name: 'Tempest Owl',
    cost: 480,
    tagline: 'Storm-blue feathers crowned with electric gold',
    bodyLight: '#e0f2fe',
    bodyMid: '#0284c7',
    bodyDark: '#1e3a8a',
    wingAccent: '#fbbf24',
    outline: '#082f49',
    trailStart: 'rgba(56, 189, 248, 0.8)',
    trailEnd: 'rgba(251, 191, 36, 0)',
  },
  {
    id: 'solar-phoenix',
    name: 'Solar Phoenix',
    cost: 680,
    tagline: 'Radiant crown plumage forged in the stratosphere',
    bodyLight: '#fef9c3',
    bodyMid: '#ef4444',
    bodyDark: '#7c2d12',
    wingAccent: '#facc15',
    outline: '#450a0a',
    trailStart: 'rgba(250, 204, 21, 0.88)',
    trailEnd: 'rgba(239, 68, 68, 0)',
  },
];

export const TRAILS: TrailDef[] = [
  {
    id: 'classic',
    name: 'Skin Silk',
    cost: 0,
    tagline: 'Matches your equipped glider palette',
    colors: [],
    sparkle: false,
  },
  {
    id: 'dawn-gold',
    name: 'Golden Breeze',
    cost: 45,
    tagline: 'Clean sunlit amber slipstream with flecks',
    colors: ['#fef08a', '#f59e0b'],
    sparkle: true,
  },
  {
    id: 'sea-mint',
    name: 'Sea-Glass Wake',
    cost: 90,
    tagline: 'Cool turquoise ribbon ideal for high glides',
    colors: ['#99f6e4', '#0ea5e9'],
    sparkle: false,
  },
  {
    id: 'prism-arc',
    name: 'Prism Arc',
    cost: 160,
    tagline: 'Sunset coral, gold, and cyan shimmer',
    colors: ['#fb7185', '#fbbf24', '#38bdf8'],
    sparkle: true,
  },
  {
    id: 'aurora-ribbon',
    name: 'Aurora Ribbon',
    cost: 260,
    tagline: 'Polar emerald and sky light with star sparks',
    colors: ['#34d399', '#22d3ee', '#fef08a'],
    sparkle: true,
  },
];

export const UPGRADES: UpgradeDef[] = [
  {
    id: 'dash',
    name: 'Wind Reserve',
    tagline: 'Adds extra dash charge and faster refills',
    maxLevel: 3,
    costs: [50, 120, 240],
  },
  {
    id: 'magnet',
    name: 'Magnet Mastery',
    tagline: 'Longer duration and wider shard pull radius',
    maxLevel: 4,
    costs: [35, 75, 140, 220],
  },
  {
    id: 'boost',
    name: 'Storm Gust Engine',
    tagline: 'Extends rocket feather ascent duration',
    maxLevel: 4,
    costs: [40, 85, 150, 240],
  },
  {
    id: 'fortune',
    name: 'Golden Fortune',
    tagline: 'Increases chance of bonus twin shard drops',
    maxLevel: 4,
    costs: [45, 95, 170, 270],
  },
  {
    id: 'duration',
    name: 'Aegis Charm',
    tagline: 'Extends 2× Sun, Slow Glide, and power-up time',
    maxLevel: 4,
    costs: [40, 90, 160, 250],
  },
];

export const BOOSTERS: BoosterDef[] = [
  {
    id: 'startShield',
    name: 'Start Shield',
    tagline: 'Begin your flight wrapped in a Sky Shield',
    cost: 25,
  },
  {
    id: 'startMagnet',
    name: 'Shard Magnet',
    tagline: 'Launch with Sun Magnet active immediately',
    cost: 30,
  },
  {
    id: 'headstart',
    name: 'Headstart Gust',
    tagline: 'Blast upward through the opening climb safely',
    cost: 40,
  },
];

export const BIOMES: BiomePalette[] = [
  {
    level: 1,
    name: 'Dawn Terraces',
    tagline: 'Sunlit sandstone steps above a calm morning sea',
    minAltitude: 0,
    unlockCost: 0,
    shardMultiplier: 1,
    skyTop: '#064559',
    skyMid: '#0e6d87',
    skyHorizon: '#e9b97d',
    sunCore: '#fef3c7',
    sunGlow: 'rgba(251, 191, 36, 0.42)',
    mountainFar: '#165f75',
    mountainNear: '#0b4456',
    cloudFill: 'rgba(255, 248, 236, 0.88)',
    cloudShade: 'rgba(229, 185, 134, 0.55)',
    platformTop: '#f5d093',
    platformSide: '#b8683a',
    platformTrim: '#2d8a7e',
    aurora: false,
    stars: 0,
  },
  {
    level: 2,
    name: 'Jade Highlands',
    tagline: 'Crisp emerald ridges with drifting cloud bridges',
    minAltitude: 180,
    unlockCost: 40,
    shardMultiplier: 1,
    skyTop: '#064e4b',
    skyMid: '#0d7a72',
    skyHorizon: '#cde7c2',
    sunCore: '#ecfdf5',
    sunGlow: 'rgba(52, 211, 153, 0.36)',
    mountainFar: '#115e59',
    mountainNear: '#083c39',
    cloudFill: 'rgba(240, 253, 250, 0.84)',
    cloudShade: 'rgba(134, 200, 180, 0.52)',
    platformTop: '#d7f3e4',
    platformSide: '#2c6e63',
    platformTrim: '#f59e0b',
    aurora: false,
    stars: 0,
  },
  {
    level: 3,
    name: 'Amber Canyon',
    tagline: 'Warm apricot twilight and floating terracotta slabs',
    minAltitude: 380,
    unlockCost: 85,
    shardMultiplier: 1.25,
    skyTop: '#243554',
    skyMid: '#7d4c5e',
    skyHorizon: '#f29f6d',
    sunCore: '#ffedd5',
    sunGlow: 'rgba(249, 115, 22, 0.45)',
    mountainFar: '#5c3c51',
    mountainNear: '#3b2438',
    cloudFill: 'rgba(255, 230, 206, 0.84)',
    cloudShade: 'rgba(181, 101, 79, 0.55)',
    platformTop: '#f4b886',
    platformSide: '#9a432d',
    platformTrim: '#d97706',
    aurora: false,
    embers: true,
    stars: 0.15,
  },
  {
    level: 4,
    name: 'Cloud Citadel',
    tagline: 'High alabaster arches lined with golden wind rings',
    minAltitude: 600,
    unlockCost: 140,
    shardMultiplier: 1.5,
    skyTop: '#1e3a5f',
    skyMid: '#4f6d9a',
    skyHorizon: '#f0dfd1',
    sunCore: '#ffffff',
    sunGlow: 'rgba(254, 240, 138, 0.42)',
    mountainFar: '#3e577c',
    mountainNear: '#273c5c',
    cloudFill: 'rgba(255, 255, 255, 0.90)',
    cloudShade: 'rgba(191, 204, 224, 0.58)',
    platformTop: '#f8fafc',
    platformSide: '#64748b',
    platformTrim: '#eab308',
    aurora: false,
    stars: 0.25,
  },
  {
    level: 5,
    name: 'Twilight Isles',
    tagline: 'Deep sapphire sky where the first bright stars shine',
    minAltitude: 840,
    unlockCost: 210,
    shardMultiplier: 1.75,
    skyTop: '#0c1a30',
    skyMid: '#1f3b5c',
    skyHorizon: '#9e6b78',
    sunCore: '#fde68a',
    sunGlow: 'rgba(250, 204, 21, 0.30)',
    mountainFar: '#1c2f4b',
    mountainNear: '#101f36',
    cloudFill: 'rgba(235, 224, 232, 0.70)',
    cloudShade: 'rgba(67, 79, 112, 0.55)',
    platformTop: '#cbd5e1',
    platformSide: '#475569',
    platformTrim: '#f59e0b',
    aurora: false,
    stars: 0.65,
  },
  {
    level: 6,
    name: 'Monsoon Reef',
    tagline: 'Silver rainstorms sweeping past nimble storm crows',
    minAltitude: 1100,
    unlockCost: 300,
    shardMultiplier: 2,
    skyTop: '#0a1f2d',
    skyMid: '#163c50',
    skyHorizon: '#3c6f7e',
    sunCore: '#e0f2fe',
    sunGlow: 'rgba(56, 189, 248, 0.28)',
    mountainFar: '#133142',
    mountainNear: '#091d28',
    cloudFill: 'rgba(186, 212, 224, 0.56)',
    cloudShade: 'rgba(24, 52, 68, 0.65)',
    platformTop: '#bae6fd',
    platformSide: '#1e4a63',
    platformTrim: '#38bdf8',
    aurora: false,
    rain: true,
    stars: 0.35,
  },
  {
    level: 7,
    name: 'Aurora Zenith',
    tagline: 'Flowing polar light ribbons over quartz ledges',
    minAltitude: 1380,
    unlockCost: 420,
    shardMultiplier: 2.25,
    skyTop: '#04141d',
    skyMid: '#073142',
    skyHorizon: '#16646e',
    sunCore: '#ecfeff',
    sunGlow: 'rgba(52, 211, 153, 0.32)',
    mountainFar: '#0c3f4d',
    mountainNear: '#062630',
    cloudFill: 'rgba(218, 250, 245, 0.58)',
    cloudShade: 'rgba(17, 94, 89, 0.45)',
    platformTop: '#e2f4f0',
    platformSide: '#1b6470',
    platformTrim: '#34d399',
    aurora: true,
    stars: 0.85,
  },
  {
    level: 8,
    name: 'Solar Crown',
    tagline: 'Radiant golden stratosphere and peak shard rewards',
    minAltitude: 1700,
    unlockCost: 580,
    shardMultiplier: 2.75,
    skyTop: '#1f1024',
    skyMid: '#6b2737',
    skyHorizon: '#f59e0b',
    sunCore: '#fef9c3',
    sunGlow: 'rgba(250, 204, 21, 0.58)',
    mountainFar: '#511c2c',
    mountainNear: '#2b0f1b',
    cloudFill: 'rgba(254, 243, 199, 0.78)',
    cloudShade: 'rgba(180, 83, 9, 0.55)',
    platformTop: '#fef08a',
    platformSide: '#9a3412',
    platformTrim: '#ef4444',
    aurora: true,
    embers: true,
    stars: 0.75,
  },
];

export const MISSION_POOL: MissionDef[] = [
  { id: 'alt-200', title: 'Reach Jade Highlands (200m)', metric: 'altitude', target: 200, reward: 30 },
  { id: 'alt-420', title: 'Climb into Amber Canyon (420m)', metric: 'altitude', target: 420, reward: 55 },
  { id: 'shards-30', title: 'Gather 30 sun shards', metric: 'shards', target: 30, reward: 35 },
  { id: 'shards-75', title: 'Gather 75 sun shards', metric: 'shards', target: 75, reward: 65 },
  { id: 'rings-4', title: 'Thread 4 golden wind rings', metric: 'rings', target: 4, reward: 40 },
  { id: 'rings-10', title: 'Thread 10 golden wind rings', metric: 'rings', target: 10, reward: 70 },
  { id: 'stomps-3', title: 'Bounce off 3 storm crows', metric: 'stomps', target: 3, reward: 45 },
  { id: 'powerups-3', title: 'Collect 3 sky power-ups', metric: 'powerups', target: 3, reward: 40 },
  { id: 'score-650', title: 'Score 650 points in one flight', metric: 'score', target: 650, reward: 50 },
  { id: 'score-1200', title: 'Score 1,200 points in one flight', metric: 'score', target: 1200, reward: 85 },
];

export function getTodayKey(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

export function pickDailyMissions(dayKey: string): MissionDef[] {
  let hash = 0;
  for (let i = 0; i < dayKey.length; i++) {
    hash = (hash * 31 + dayKey.charCodeAt(i)) >>> 0;
  }
  const byEasy = [MISSION_POOL[0], MISSION_POOL[2], MISSION_POOL[4], MISSION_POOL[7]];
  const byMed = [MISSION_POOL[3], MISSION_POOL[6], MISSION_POOL[8]];
  const byHard = [MISSION_POOL[1], MISSION_POOL[5], MISSION_POOL[9]];
  return [
    byEasy[hash % byEasy.length],
    byMed[(hash >> 3) % byMed.length],
    byHard[(hash >> 6) % byHard.length],
  ];
}

export function getSkinById(id: string): SkinDef {
  return SKINS.find((s) => s.id === id) ?? SKINS[0];
}

export function getTrailById(id: string): TrailDef {
  return TRAILS.find((t) => t.id === id) ?? TRAILS[0];
}

export function getBiomeByLevel(level: number): BiomePalette {
  return BIOMES.find((b) => b.level === level) ?? BIOMES[0];
}

const DEFAULT_UPGRADES: Record<UpgradeId, number> = {
  dash: 0,
  magnet: 0,
  boost: 0,
  fortune: 0,
  duration: 0,
};

const DEFAULT_BOOSTERS: Record<BoosterId, number> = {
  startShield: 0,
  startMagnet: 0,
  headstart: 0,
};

export function loadPlayerSave(): PlayerSave {
  const today = getTodayKey();
  const daily = pickDailyMissions(today).map((m) => ({
    id: m.id,
    progress: 0,
    claimed: false,
  }));

  const fallback: PlayerSave = {
    bestAltitude: 0,
    bestScore: 0,
    shards: 0,
    totalRuns: 0,
    unlockedSkins: ['suncrest'],
    equippedSkin: 'suncrest',
    unlockedTrails: ['classic'],
    equippedTrail: 'classic',
    unlockedLevels: [1],
    selectedStartLevel: 1,
    upgrades: { ...DEFAULT_UPGRADES },
    boosters: { ...DEFAULT_BOOSTERS },
    muted: false,
    missionsDay: today,
    missions: daily,
  };

  try {
    const raw = window.localStorage.getItem(SAVE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<PlayerSave>;

    const validSkinIds = new Set(SKINS.map((s) => s.id));
    const unlockedSkins = Array.isArray(parsed.unlockedSkins)
      ? parsed.unlockedSkins.filter((id): id is string => typeof id === 'string' && validSkinIds.has(id))
      : ['suncrest'];
    if (!unlockedSkins.includes('suncrest')) unlockedSkins.unshift('suncrest');
    const equippedSkin =
      typeof parsed.equippedSkin === 'string' && unlockedSkins.includes(parsed.equippedSkin)
        ? parsed.equippedSkin
        : 'suncrest';

    const validTrailIds = new Set(TRAILS.map((t) => t.id));
    const unlockedTrails = Array.isArray(parsed.unlockedTrails)
      ? parsed.unlockedTrails.filter((id): id is string => typeof id === 'string' && validTrailIds.has(id))
      : ['classic'];
    if (!unlockedTrails.includes('classic')) unlockedTrails.unshift('classic');
    const equippedTrail =
      typeof parsed.equippedTrail === 'string' && unlockedTrails.includes(parsed.equippedTrail)
        ? parsed.equippedTrail
        : 'classic';

    const unlockedLevels = Array.isArray(parsed.unlockedLevels)
      ? Array.from(new Set([1, ...parsed.unlockedLevels.filter((n) => n >= 1 && n <= BIOMES.length)]))
      : [1];
    const selectedStartLevel =
      typeof parsed.selectedStartLevel === 'number' && unlockedLevels.includes(parsed.selectedStartLevel)
        ? parsed.selectedStartLevel
        : 1;

    const upgrades: Record<UpgradeId, number> = { ...DEFAULT_UPGRADES };
    if (parsed.upgrades && typeof parsed.upgrades === 'object') {
      for (const def of UPGRADES) {
        const val = (parsed.upgrades as Record<string, unknown>)[def.id];
        if (typeof val === 'number' && Number.isFinite(val)) {
          upgrades[def.id] = Math.max(0, Math.min(def.maxLevel, Math.floor(val)));
        }
      }
    }

    const boosters: Record<BoosterId, number> = { ...DEFAULT_BOOSTERS };
    if (parsed.boosters && typeof parsed.boosters === 'object') {
      for (const def of BOOSTERS) {
        const val = (parsed.boosters as Record<string, unknown>)[def.id];
        if (typeof val === 'number' && Number.isFinite(val)) {
          boosters[def.id] = Math.max(0, Math.min(99, Math.floor(val)));
        }
      }
    }

    const missions =
      parsed.missionsDay === today && Array.isArray(parsed.missions) && parsed.missions.length === 3
        ? parsed.missions
        : daily;

    return {
      bestAltitude: Number.isFinite(parsed.bestAltitude) ? Math.max(0, parsed.bestAltitude!) : 0,
      bestScore: Number.isFinite(parsed.bestScore) ? Math.max(0, parsed.bestScore!) : 0,
      shards: Number.isFinite(parsed.shards) ? Math.max(0, parsed.shards!) : 0,
      totalRuns: Number.isFinite(parsed.totalRuns) ? Math.max(0, parsed.totalRuns!) : 0,
      unlockedSkins,
      equippedSkin,
      unlockedTrails,
      equippedTrail,
      unlockedLevels,
      selectedStartLevel,
      upgrades,
      boosters,
      muted: Boolean(parsed.muted),
      missionsDay: today,
      missions,
    };
  } catch {
    return fallback;
  }
}

export function savePlayerSave(save: PlayerSave): void {
  try {
    window.localStorage.setItem(SAVE_KEY, JSON.stringify(save));
  } catch {
    // Ignore storage quota errors.
  }
}
