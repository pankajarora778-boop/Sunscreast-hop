import { SoundEngine } from './audio';
import { BIOMES, getBiomeByLevel, getSkinById, getTrailById } from './data';
import type {
  ActivePowerUpHud,
  BiomePalette,
  BoosterId,
  GameState,
  HudSnapshot,
  PlatformKind,
  PowerUpKind,
  RunSummary,
  SkinDef,
  TrailDef,
  UpgradeId,
} from './types';

const WORLD_W = 440;
const GRAVITY = 1520;
const JUMP_VY = -735;
const SPRING_VY = -1140;
const RING_VY = -910;
const DASH_VY = -820;
const STOMP_VY = -940;
const BOOST_VY = -960;
const MAX_FALL_VY = 980;
const BIRD_RADIUS = 16;

interface Platform {
  id: number;
  x: number;
  y: number;
  w: number;
  h: number;
  kind: PlatformKind;
  vx: number;
  broken: boolean;
  breakTimer: number;
  springBounce: number;
  visited: boolean;
  seed: number;
}

interface Shard {
  id: number;
  x: number;
  y: number;
  collected: boolean;
  bobPhase: number;
  powerUp?: PowerUpKind;
}

interface WindRing {
  id: number;
  x: number;
  y: number;
  rx: number;
  ry: number;
  passed: boolean;
  spin: number;
}

interface Crow {
  id: number;
  x: number;
  y: number;
  vx: number;
  wingPhase: number;
  defeated: boolean;
  bobSeed: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  shape: 'circle' | 'diamond' | 'chunk' | 'ring';
  rot: number;
  vrot: number;
}

interface FloatingText {
  x: number;
  y: number;
  vy: number;
  life: number;
  maxLife: number;
  text: string;
  color: string;
  scale: number;
}

interface CloudBg {
  x: number;
  y: number;
  w: number;
  h: number;
  speed: number;
  depth: number;
  seed: number;
}

interface TrailPoint {
  x: number;
  y: number;
  age: number;
}

interface AmbientDrop {
  x: number;
  y: number;
  len: number;
  speed: number;
}

export interface EngineLoadout {
  skinId: string;
  trailId: string;
  upgrades: Record<UpgradeId, number>;
  startLevel: number;
}

export interface RunStartBoosters {
  startShield: boolean;
  startMagnet: boolean;
  headstart: boolean;
}

export interface EngineCallbacks {
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onGameOver: (summary: RunSummary) => void;
  onLevelReached: (level: number) => void;
  onFirstMove?: () => void;
}

function parseHex(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const num = parseInt(clean, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function lerpColor(a: string, b: string, t: number): string {
  const c1 = parseHex(a);
  const c2 = parseHex(b);
  const r = Math.round(c1[0] + (c2[0] - c1[0]) * t);
  const g = Math.round(c1[1] + (c2[1] - c1[1]) * t);
  const bl = Math.round(c1[2] + (c2[2] - c1[2]) * t);
  return `rgb(${r},${g},${bl})`;
}

function vibrate(pattern: number | number[]) {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(pattern);
    }
  } catch {
    // Ignore unsupported vibration APIs.
  }
}

export class SuncrestEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private callbacks: EngineCallbacks;
  public sound: SoundEngine;

  private rafId: number | null = null;
  private lastTs = 0;
  private hudTimer = 0;

  private viewW = 800;
  private viewH = 600;
  private dpr = 1;
  private worldScale = 1;
  private corridorLeft = 0;
  private visibleWorldH = 720;

  private state: GameState = 'TITLE_MENU';
  private skin: SkinDef = getSkinById('suncrest');
  private trailDef: TrailDef = getTrailById('classic');
  private upgrades: Record<UpgradeId, number> = {
    dash: 0,
    magnet: 0,
    boost: 0,
    fortune: 0,
    duration: 0,
  };
  private startLevel = 1;
  private baseAltitudeOffset = 0;
  private bestScore = 0;
  private bestAltitude = 0;

  // Player state
  private px = WORLD_W / 2;
  private py = 0;
  private pvx = 0;
  private pvy = 0;
  private facing = 1;
  private squashX = 1;
  private squashY = 1;
  private wingPhase = 0;
  private dashCharges = 2;
  private maxDashCharges = 2;
  private dashRechargeSteps = 0;
  private dashActiveTimer = 0;
  private invulnTimer = 0;
  private trail: TrailPoint[] = [];

  // Power-up timers
  private boostTimer = 0;
  private hasShield = false;
  private magnetTimer = 0;
  private magnetTotal = 7;
  private doubleTimer = 0;
  private doubleTotal = 9;
  private slowTimer = 0;
  private slowTotal = 8;

  // Revive tracking
  private usedRevive = false;
  private powerUpsCollected = 0;

  // Camera & Juice
  private camY = -480;
  private startY = 0;
  private maxAltitude = 0;
  private score = 0;
  private bonusScore = 0;
  private runShards = 0;
  private shardStreak = 0;
  private shardStreakTimer = 0;
  private ringsPassed = 0;
  private stomps = 0;
  private combo = 0;
  private maxCombo = 0;
  private comboTimer = 0;
  private shakeTimer = 0;
  private shakeMag = 0;
  private hitstopTimer = 0;
  private celebratedNewBest = false;
  private lastBiomeIdx = 0;
  private globalTime = 0;
  private movedYet = false;

  // World entities
  private nextId = 1;
  private highestY = 0;
  private platforms: Platform[] = [];
  private shards: Shard[] = [];
  private rings: WindRing[] = [];
  private crows: Crow[] = [];
  private particles: Particle[] = [];
  private popups: FloatingText[] = [];
  private clouds: CloudBg[] = [];
  private rainDrops: AmbientDrop[] = [];
  private embers: AmbientDrop[] = [];

  // Input state
  private keys = new Set<string>();
  private pointerActive = false;
  private pointerId: number | null = null;
  private pointerLastX = 0;
  private pointerTargetX: number | null = null;
  private lastTapTs = 0;
  private dragDist = 0;

  constructor(canvas: HTMLCanvasElement, callbacks: EngineCallbacks, sound: SoundEngine) {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('Could not acquire 2D canvas context');
    }
    this.ctx = context;
    this.callbacks = callbacks;
    this.sound = sound;

    this.initClouds();
    this.initAmbient();
    this.handleResize();
    this.resetWorld(true);
    this.bindEvents();
    this.lastTs = performance.now();
    this.loop(this.lastTs);
  }

  public setLoadout(loadout: EngineLoadout) {
    this.skin = getSkinById(loadout.skinId);
    this.trailDef = getTrailById(loadout.trailId);
    this.upgrades = { ...loadout.upgrades };
    this.startLevel = loadout.startLevel;
    this.maxDashCharges = 2 + Math.min(2, this.upgrades.dash);
    if (this.state === 'TITLE_MENU') {
      this.baseAltitudeOffset = getBiomeByLevel(this.startLevel).minAltitude;
      this.maxAltitude = this.baseAltitudeOffset;
      this.lastBiomeIdx = Math.max(0, this.startLevel - 1);
    }
  }

  public setRecords(bestScore: number, bestAltitude: number) {
    this.bestScore = bestScore;
    this.bestAltitude = bestAltitude;
  }

  public startNewRun(boosters?: Partial<Record<BoosterId, boolean>>) {
    this.sound.unlock();
    this.sound.click();
    this.movedYet = false;
    this.resetWorld(false);

    if (boosters?.startShield) {
      this.hasShield = true;
      this.addPopup(this.px, this.py - 46, 'Shield Ready!', '#7dd3fc', 1.05);
    }
    if (boosters?.startMagnet) {
      this.activatePowerUp('magnet', true);
    }
    if (boosters?.headstart) {
      this.boostTimer = Math.max(this.boostTimer, 2.8 + this.upgrades.boost * 0.45);
      this.invulnTimer = this.boostTimer + 0.5;
      this.sound.boost();
      this.addPopup(this.px, this.py - 68, 'Headstart!', '#fde047', 1.2);
    }

    this.state = 'PLAYING';
    this.emitHud();
  }

  public reviveRun() {
    if (this.state !== 'GAME_OVER' || this.usedRevive) return;
    this.usedRevive = true;
    this.sound.unlock();
    this.sound.revive();
    vibrate([20, 30, 30]);

    // Place bird safely in the middle of the current camera frame and soar upward.
    const rescueY = this.camY + this.visibleWorldH * 0.58;
    this.px = WORLD_W / 2;
    this.py = rescueY;
    this.pvx = 0;
    this.pvy = BOOST_VY;
    this.boostTimer = 2.1;
    this.invulnTimer = 2.9;
    this.dashCharges = this.maxDashCharges;
    this.hasShield = false;
    this.trail = [];

    // Ensure a wide safety terrace waits just under the rescue ascent.
    this.platforms.push({
      id: this.nextId++,
      x: WORLD_W / 2 - 80,
      y: rescueY + 90,
      w: 160,
      h: 20,
      kind: 'solid',
      vx: 0,
      broken: false,
      breakTimer: 0,
      springBounce: 0,
      visited: true,
      seed: 0.5,
    });

    this.spawnRingBurst(this.px, this.py, '#fde047', 52);
    this.spawnParticles(this.px, this.py, '#fef08a', 20, 'diamond', 240);
    this.addPopup(this.px, this.py - 28, 'Revived!', '#fde047', 1.3);
    this.state = 'PLAYING';
    this.lastTs = performance.now();
    this.emitHud();
  }

  public returnToTitle() {
    this.resetWorld(true);
    this.state = 'TITLE_MENU';
    this.emitHud();
  }

  public togglePause(): GameState {
    if (this.state === 'PLAYING') {
      this.state = 'PAUSED';
    } else if (this.state === 'PAUSED') {
      this.state = 'PLAYING';
      this.lastTs = performance.now();
    }
    return this.state;
  }

  public triggerDash() {
    if (this.state !== 'PLAYING') return;
    if (this.dashCharges <= 0 && this.boostTimer <= 0) return;
    this.sound.unlock();
    this.dashCharges = Math.max(0, this.dashCharges - 1);
    this.pvy = Math.min(this.pvy, 0) * 0.2 + DASH_VY;
    this.dashActiveTimer = 0.28;
    this.invulnTimer = Math.max(this.invulnTimer, 0.34);
    this.squashX = 0.72;
    this.squashY = 1.38;
    this.triggerShake(0.14, 5.5);
    this.sound.dash();
    vibrate(18);
    this.spawnRingBurst(this.px, this.py + 8, this.skin.bodyLight, 26);
    this.spawnParticles(this.px, this.py + 12, this.skin.bodyMid, 12, 'diamond', 190);
    this.addPopup(this.px, this.py - 28, 'Dash!', this.skin.bodyLight, 1.0);
    this.markMoved();
    this.emitHud();
  }

  private markMoved() {
    if (!this.movedYet && this.state === 'PLAYING') {
      this.movedYet = true;
      this.callbacks.onFirstMove?.();
    }
  }

  private initClouds() {
    this.clouds = [];
    for (let i = 0; i < 16; i++) {
      this.clouds.push({
        x: Math.random(),
        y: Math.random() * 1400 - 400,
        w: 90 + Math.random() * 140,
        h: 28 + Math.random() * 34,
        speed: (0.008 + Math.random() * 0.014) * (i % 2 === 0 ? 1 : -1),
        depth: 0.14 + (i % 4) * 0.08,
        seed: Math.random() * 100,
      });
    }
  }

  private initAmbient() {
    this.rainDrops = Array.from({ length: 46 }, () => ({
      x: Math.random(),
      y: Math.random(),
      len: 14 + Math.random() * 18,
      speed: 0.85 + Math.random() * 0.55,
    }));
    this.embers = Array.from({ length: 28 }, () => ({
      x: Math.random(),
      y: Math.random(),
      len: 2 + Math.random() * 3,
      speed: 0.07 + Math.random() * 0.11,
    }));
  }

  private resetWorld(isTitleAttract: boolean) {
    const startBiome = getBiomeByLevel(this.startLevel);
    this.baseAltitudeOffset = isTitleAttract ? 0 : startBiome.minAltitude;

    this.px = WORLD_W / 2;
    this.py = -24;
    this.startY = -24;
    this.pvx = isTitleAttract ? 40 : 0;
    this.pvy = JUMP_VY;
    this.facing = 1;
    this.squashX = 0.86;
    this.squashY = 1.18;
    this.wingPhase = 0;
    this.maxDashCharges = 2 + Math.min(2, this.upgrades.dash);
    this.dashCharges = this.maxDashCharges;
    this.dashRechargeSteps = 0;
    this.dashActiveTimer = 0;
    this.invulnTimer = 0;
    this.trail = [];

    this.boostTimer = 0;
    this.hasShield = false;
    this.magnetTimer = 0;
    this.doubleTimer = 0;
    this.slowTimer = 0;
    this.usedRevive = false;
    this.powerUpsCollected = 0;

    this.maxAltitude = this.baseAltitudeOffset;
    this.score = this.baseAltitudeOffset;
    this.bonusScore = 0;
    this.runShards = 0;
    this.shardStreak = 0;
    this.shardStreakTimer = 0;
    this.ringsPassed = 0;
    this.stomps = 0;
    this.combo = 0;
    this.maxCombo = 0;
    this.comboTimer = 0;
    this.shakeTimer = 0;
    this.hitstopTimer = 0;
    this.celebratedNewBest = false;
    this.lastBiomeIdx = isTitleAttract ? 0 : Math.max(0, startBiome.level - 1);

    this.platforms = [];
    this.shards = [];
    this.rings = [];
    this.crows = [];
    this.particles = [];
    this.popups = [];
    this.nextId = 1;

    this.platforms.push({
      id: this.nextId++,
      x: WORLD_W / 2 - 92,
      y: 26,
      w: 184,
      h: 22,
      kind: 'solid',
      vx: 0,
      broken: false,
      breakTimer: 0,
      springBounce: 0,
      visited: true,
      seed: 0.4,
    });

    this.highestY = 26;
    this.camY = -this.visibleWorldH * 0.72;
    this.generateAbove(this.camY - 900);
  }

  private getAltitudeAtY(y: number): number {
    return this.baseAltitudeOffset + Math.max(0, Math.floor((this.startY - y) / 9));
  }

  private generateAbove(targetY: number) {
    while (this.highestY > targetY) {
      const alt = this.getAltitudeAtY(this.highestY);
      const difficulty = Math.min(1, alt / 1600);

      // Strictly keep vertical gaps below 75% of max jump apex (~180u).
      const minGap = 62 + difficulty * 24;
      const maxGap = Math.min(134, 96 + difficulty * 40);
      const gap = minGap + Math.random() * (maxGap - minGap);
      const nextY = this.highestY - gap;

      const w = Math.round(92 - difficulty * 26 + Math.random() * 14);
      const margin = 18;
      const x = margin + Math.random() * (WORLD_W - w - margin * 2);

      let kind: PlatformKind = 'solid';
      const roll = Math.random();
      if (alt > 40 && roll < 0.085) {
        kind = 'spring';
      } else if (alt > 160 && roll < 0.12) {
        kind = 'boost';
      } else if (alt > 30 && roll < 0.19 + difficulty * 0.24) {
        kind = 'moving';
      } else if (alt > 70 && roll < 0.27 + difficulty * 0.25) {
        kind = 'fragile';
      }

      const prev = this.platforms[this.platforms.length - 1];
      if (kind === 'fragile' && prev && prev.kind === 'fragile') {
        kind = 'solid';
      }

      const speed = kind === 'moving' ? (60 + difficulty * 76) * (Math.random() < 0.5 ? 1 : -1) : 0;

      const plat: Platform = {
        id: this.nextId++,
        x,
        y: nextY,
        w,
        h: 18,
        kind,
        vx: speed,
        broken: false,
        breakTimer: 0,
        springBounce: 0,
        visited: false,
        seed: Math.random(),
      };
      this.platforms.push(plat);

      // Inviting arcs of Sun Shards.
      const shardRoll = Math.random();
      if (shardRoll < 0.46) {
        const count = shardRoll < 0.16 ? 3 : 1;
        const cx = x + w / 2;
        for (let i = 0; i < count; i++) {
          const offset = count === 1 ? 0 : (i - 1) * 26;
          const arcY = count === 3 && i === 1 ? -54 : -34;
          this.shards.push({
            id: this.nextId++,
            x: Math.max(24, Math.min(WORLD_W - 24, cx + offset)),
            y: nextY + arcY,
            collected: false,
            bobPhase: Math.random() * Math.PI * 2,
          });
        }
      }

      // 5 distinct power-ups!
      const puRoll = Math.random();
      if (alt > 35 && puRoll < 0.082) {
        let powerUp: PowerUpKind = 'magnet';
        const pick = Math.random();
        if (pick < 0.22 && alt > 100) powerUp = 'feather';
        else if (pick < 0.44) powerUp = 'shield';
        else if (pick < 0.66) powerUp = 'magnet';
        else if (pick < 0.84) powerUp = 'double';
        else powerUp = 'slow';

        this.shards.push({
          id: this.nextId++,
          x: x + w / 2,
          y: nextY - 50,
          collected: false,
          bobPhase: Math.random() * Math.PI * 2,
          powerUp,
        });
      }

      // Golden Wind Ring mid-air.
      if (alt > 20 && Math.random() < 0.15 + difficulty * 0.05) {
        const rx = 64 + Math.random() * (WORLD_W - 128);
        this.rings.push({
          id: this.nextId++,
          x: rx,
          y: nextY + gap * 0.42,
          rx: 34,
          ry: 13,
          passed: false,
          spin: Math.random() * Math.PI * 2,
        });
      }

      // Storm Crows patrolling above 160m.
      if (alt > 160 && Math.random() < 0.07 + difficulty * 0.1) {
        const crowSpeed = (68 + difficulty * 82) * (Math.random() < 0.5 ? 1 : -1);
        this.crows.push({
          id: this.nextId++,
          x: 40 + Math.random() * (WORLD_W - 80),
          y: nextY + gap * 0.48,
          vx: crowSpeed,
          wingPhase: Math.random() * Math.PI * 2,
          defeated: false,
          bobSeed: Math.random() * Math.PI * 2,
        });
      }

      this.highestY = nextY;
    }
  }

  private activatePowerUp(kind: PowerUpKind, silent = false) {
    const durBonus = this.upgrades.duration * 1.4;
    if (kind === 'feather') {
      this.boostTimer = 2.6 + this.upgrades.boost * 0.55;
      this.invulnTimer = this.boostTimer + 0.35;
      this.dashCharges = this.maxDashCharges;
      this.triggerShake(0.24, 6.5);
      this.spawnRingBurst(this.px, this.py, '#fde047', 48);
      this.spawnParticles(this.px, this.py, '#fef08a', 18, 'diamond', 240);
      if (!silent) {
        this.sound.boost();
        vibrate([20, 25, 35]);
        this.bonusScore += 40;
        this.addPopup(this.px, this.py - 28, 'Storm Gust!', '#fef08a', 1.2);
      }
    } else if (kind === 'shield') {
      this.hasShield = true;
      this.spawnRingBurst(this.px, this.py, '#7dd3fc', 38);
      this.spawnParticles(this.px, this.py, '#bae6fd', 12, 'circle', 160);
      if (!silent) {
        this.sound.powerUp();
        vibrate(18);
        this.bonusScore += 25;
        this.addPopup(this.px, this.py - 28, 'Sky Shield!', '#7dd3fc', 1.12);
      }
    } else if (kind === 'magnet') {
      this.magnetTotal = 7 + this.upgrades.magnet * 1.8;
      this.magnetTimer = this.magnetTotal;
      this.spawnRingBurst(this.px, this.py, '#fb7185', 38);
      if (!silent) {
        this.sound.powerUp();
        vibrate(18);
        this.bonusScore += 25;
        this.addPopup(this.px, this.py - 28, 'Sun Magnet!', '#fda4af', 1.12);
      }
    } else if (kind === 'double') {
      this.doubleTotal = 9 + durBonus;
      this.doubleTimer = this.doubleTotal;
      this.spawnRingBurst(this.px, this.py, '#facc15', 38);
      if (!silent) {
        this.sound.powerUp();
        vibrate(18);
        this.bonusScore += 30;
        this.addPopup(this.px, this.py - 28, '2× Sun Shards!', '#fde047', 1.15);
      }
    } else if (kind === 'slow') {
      this.slowTotal = 8 + durBonus;
      this.slowTimer = this.slowTotal;
      this.spawnRingBurst(this.px, this.py, '#5eead4', 38);
      if (!silent) {
        this.sound.powerUp();
        vibrate(18);
        this.bonusScore += 25;
        this.addPopup(this.px, this.py - 28, 'Slow Glide!', '#99f6e4', 1.12);
      }
    }
  }

  private handleResize = () => {
    const parent = this.canvas.parentElement;
    const width = parent ? parent.clientWidth : window.innerWidth;
    const height = parent ? parent.clientHeight : window.innerHeight;
    this.viewW = Math.max(300, width);
    this.viewH = Math.max(400, height);
    this.dpr = Math.min(2, window.devicePixelRatio || 1);

    this.canvas.width = Math.round(this.viewW * this.dpr);
    this.canvas.height = Math.round(this.viewH * this.dpr);
    this.canvas.style.width = `${this.viewW}px`;
    this.canvas.style.height = `${this.viewH}px`;

    const widthScale = this.viewW / WORLD_W;
    const heightScale = this.viewH / 760;
    if (this.viewW <= 520) {
      this.worldScale = widthScale;
    } else {
      this.worldScale = Math.min(1.18, Math.max(0.88, Math.min(widthScale * 0.72, heightScale * 1.05)));
    }
    const corridorPixelW = WORLD_W * this.worldScale;
    this.corridorLeft = (this.viewW - corridorPixelW) / 2;
    this.visibleWorldH = this.viewH / this.worldScale;
  };

  private handleKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
      this.keys.add('left');
      this.markMoved();
    } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
      this.keys.add('right');
      this.markMoved();
    } else if (e.key === ' ' || e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
      e.preventDefault();
      if (this.state === 'PLAYING') {
        this.triggerDash();
      }
    }
  };

  private handleKeyUp = (e: KeyboardEvent) => {
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
      this.keys.delete('left');
    } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
      this.keys.delete('right');
    }
  };

  private clientToWorldX(clientX: number): number {
    const rect = this.canvas.getBoundingClientRect();
    const localX = clientX - rect.left;
    return (localX - this.corridorLeft) / this.worldScale;
  }

  private handlePointerDown = (e: PointerEvent) => {
    if (this.state !== 'PLAYING') return;
    this.sound.unlock();
    this.pointerActive = true;
    this.pointerId = e.pointerId;
    this.pointerLastX = this.clientToWorldX(e.clientX);
    this.pointerTargetX = this.pointerLastX;
    this.dragDist = 0;

    const now = performance.now();
    if (now - this.lastTapTs < 260) {
      this.triggerDash();
      this.lastTapTs = 0;
    } else {
      this.lastTapTs = now;
    }
    this.canvas.setPointerCapture?.(e.pointerId);
  };

  private handlePointerMove = (e: PointerEvent) => {
    if (!this.pointerActive || this.pointerId !== e.pointerId) return;
    const wx = this.clientToWorldX(e.clientX);
    const dx = wx - this.pointerLastX;
    this.dragDist += Math.abs(dx);
    this.pointerLastX = wx;
    this.pointerTargetX = wx;
    if (this.dragDist > 6) {
      this.markMoved();
    }
  };

  private handlePointerUp = (e: PointerEvent) => {
    if (this.pointerId !== e.pointerId) return;
    this.pointerActive = false;
    this.pointerId = null;
    this.pointerTargetX = null;
  };

  private bindEvents() {
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    this.canvas.addEventListener('pointerdown', this.handlePointerDown);
    this.canvas.addEventListener('pointermove', this.handlePointerMove);
    this.canvas.addEventListener('pointerup', this.handlePointerUp);
    this.canvas.addEventListener('pointercancel', this.handlePointerUp);
  }

  public destroy() {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    this.canvas.removeEventListener('pointerdown', this.handlePointerDown);
    this.canvas.removeEventListener('pointermove', this.handlePointerMove);
    this.canvas.removeEventListener('pointerup', this.handlePointerUp);
    this.canvas.removeEventListener('pointercancel', this.handlePointerUp);
  }

  private triggerShake(duration: number, mag: number) {
    this.shakeTimer = Math.max(this.shakeTimer, duration);
    this.shakeMag = Math.max(this.shakeMag, mag);
  }

  private spawnParticles(
    x: number,
    y: number,
    color: string,
    count: number,
    shape: Particle['shape'],
    speed: number
  ) {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = speed * (0.35 + Math.random() * 0.75);
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - (shape === 'chunk' ? 90 : 30),
        life: 0,
        maxLife: shape === 'chunk' ? 0.55 + Math.random() * 0.25 : 0.35 + Math.random() * 0.25,
        size: shape === 'chunk' ? 5 + Math.random() * 5 : 3 + Math.random() * 4,
        color,
        shape,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 10,
      });
    }
  }

  private spawnRingBurst(x: number, y: number, color: string, size: number) {
    this.particles.push({
      x,
      y,
      vx: 0,
      vy: 0,
      life: 0,
      maxLife: 0.36,
      size,
      color,
      shape: 'ring',
      rot: 0,
      vrot: 0,
    });
  }

  private addPopup(x: number, y: number, text: string, color: string, scale = 1) {
    this.popups.push({
      x,
      y,
      vy: -58,
      life: 0,
      maxLife: 0.85,
      text,
      color,
      scale,
    });
  }

  private getCurrentBiome(): { palette: BiomePalette; index: number } {
    let idx = 0;
    for (let i = 0; i < BIOMES.length; i++) {
      if (this.maxAltitude >= BIOMES[i].minAltitude) idx = i;
    }
    const current = BIOMES[idx];
    const next = BIOMES[idx + 1];
    if (!next) return { palette: current, index: idx };

    const span = next.minAltitude - current.minAltitude;
    const progress = Math.max(0, Math.min(1, (this.maxAltitude - current.minAltitude) / span));
    const blendStart = 0.65;
    if (progress <= blendStart) return { palette: current, index: idx };

    const t = (progress - blendStart) / (1 - blendStart);
    return {
      index: idx,
      palette: {
        ...current,
        name: t > 0.5 ? next.name : current.name,
        level: t > 0.5 ? next.level : current.level,
        shardMultiplier: t > 0.5 ? next.shardMultiplier : current.shardMultiplier,
        skyTop: lerpColor(current.skyTop, next.skyTop, t),
        skyMid: lerpColor(current.skyMid, next.skyMid, t),
        skyHorizon: lerpColor(current.skyHorizon, next.skyHorizon, t),
        sunCore: lerpColor(current.sunCore, next.sunCore, t),
        sunGlow: t > 0.5 ? next.sunGlow : current.sunGlow,
        mountainFar: lerpColor(current.mountainFar, next.mountainFar, t),
        mountainNear: lerpColor(current.mountainNear, next.mountainNear, t),
        cloudFill: t > 0.5 ? next.cloudFill : current.cloudFill,
        cloudShade: t > 0.5 ? next.cloudShade : current.cloudShade,
        platformTop: lerpColor(current.platformTop, next.platformTop, t),
        platformSide: lerpColor(current.platformSide, next.platformSide, t),
        platformTrim: lerpColor(current.platformTrim, next.platformTrim, t),
        aurora: t > 0.45 ? next.aurora : current.aurora,
        rain: t > 0.45 ? next.rain : current.rain,
        embers: t > 0.45 ? next.embers : current.embers,
        stars: (current.stars ?? 0) + ((next.stars ?? 0) - (current.stars ?? 0)) * t,
      },
    };
  }

  private loop = (ts: number) => {
    const rawDt = (ts - this.lastTs) / 1000;
    this.lastTs = ts;
    const dt = Math.min(0.05, Math.max(0, rawDt));

    if (this.state !== 'PAUSED') {
      this.globalTime += dt;
      if (this.hitstopTimer > 0) {
        this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
      } else {
        this.update(dt);
      }
    }

    this.render();
    this.rafId = requestAnimationFrame(this.loop);
  };

  private update(dt: number) {
    for (const c of this.clouds) {
      c.x += c.speed * dt;
      if (c.x > 1.25) c.x = -0.25;
      if (c.x < -0.25) c.x = 1.25;
    }

    this.updateEffects(dt);

    if (this.state === 'GAME_OVER') return;

    const isAttract = this.state === 'TITLE_MENU';

    if (this.dashActiveTimer > 0) this.dashActiveTimer = Math.max(0, this.dashActiveTimer - dt);
    if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    if (this.boostTimer > 0) this.boostTimer = Math.max(0, this.boostTimer - dt);
    if (this.magnetTimer > 0) this.magnetTimer = Math.max(0, this.magnetTimer - dt);
    if (this.doubleTimer > 0) this.doubleTimer = Math.max(0, this.doubleTimer - dt);
    if (this.slowTimer > 0) this.slowTimer = Math.max(0, this.slowTimer - dt);
    if (this.shakeTimer > 0) this.shakeTimer = Math.max(0, this.shakeTimer - dt);
    if (this.shardStreakTimer > 0) {
      this.shardStreakTimer = Math.max(0, this.shardStreakTimer - dt);
      if (this.shardStreakTimer === 0) this.shardStreak = 0;
    }
    if (this.comboTimer > 0) {
      this.comboTimer = Math.max(0, this.comboTimer - dt);
      if (this.comboTimer === 0) this.combo = 0;
    }

    if (isAttract) {
      let target: Platform | null = null;
      let bestDist = Infinity;
      for (const p of this.platforms) {
        if (p.broken || p.y < this.py - 180 || (p.y < this.py - 20 && this.pvy > 0)) continue;
        if (p.y >= this.py - 10 && p.y <= this.py + 260) {
          const dist = Math.abs(p.y - (this.py + 60));
          if (dist < bestDist) {
            bestDist = dist;
            target = p;
          }
        }
      }
      const aimX = target ? target.x + target.w / 2 : WORLD_W / 2;
      const diff = aimX - this.px;
      this.pvx += (Math.max(-240, Math.min(240, diff * 4.2)) - this.pvx) * Math.min(1, dt * 8);
    } else {
      let inputDir = 0;
      if (this.keys.has('left')) inputDir -= 1;
      if (this.keys.has('right')) inputDir += 1;

      const controlBoost = this.slowTimer > 0 ? 1.18 : 1;
      if (this.pointerActive && this.pointerTargetX !== null) {
        const clampedTarget = Math.max(12, Math.min(WORLD_W - 12, this.pointerTargetX));
        const diff = clampedTarget - this.px;
        const desiredVx = Math.max(-540, Math.min(540, diff * 9.8 * controlBoost));
        this.pvx += (desiredVx - this.pvx) * Math.min(1, dt * 16);
      } else if (inputDir !== 0) {
        const targetVx = inputDir * 395 * controlBoost;
        this.pvx += (targetVx - this.pvx) * Math.min(1, dt * 13);
      } else {
        this.pvx *= Math.pow(0.015, dt);
      }
    }

    if (Math.abs(this.pvx) > 18) {
      this.facing = this.pvx > 0 ? 1 : -1;
    }

    const prevY = this.py;
    if (this.boostTimer > 0) {
      this.pvy = BOOST_VY;
      this.invulnTimer = Math.max(this.invulnTimer, 0.25);
      if (Math.random() < 0.7) {
        this.spawnParticles(this.px, this.py + 14, '#fde68a', 1, 'diamond', 140);
      }
    } else {
      const gravityScale = this.slowTimer > 0 && this.pvy > 0 ? 0.56 : 1;
      this.pvy = Math.min(MAX_FALL_VY * (this.slowTimer > 0 ? 0.7 : 1), this.pvy + GRAVITY * gravityScale * dt);
    }

    this.px += this.pvx * dt;
    this.py += this.pvy * dt;

    if (this.px < -BIRD_RADIUS) {
      this.px += WORLD_W + BIRD_RADIUS * 2;
      this.trail = [];
    } else if (this.px > WORLD_W + BIRD_RADIUS) {
      this.px -= WORLD_W + BIRD_RADIUS * 2;
      this.trail = [];
    }

    this.squashX += (1 - this.squashX) * Math.min(1, dt * 12);
    this.squashY += (1 - this.squashY) * Math.min(1, dt * 12);

    const flapSpeed = this.pvy < 0 ? 19 : this.slowTimer > 0 ? 13 : 8;
    this.wingPhase += dt * flapSpeed;

    this.trail.push({ x: this.px, y: this.py + 4, age: 0 });
    for (let i = this.trail.length - 1; i >= 0; i--) {
      this.trail[i].age += dt;
      if (this.trail[i].age > 0.28) this.trail.splice(i, 1);
    }

    if (this.trailDef.sparkle && Math.random() < 0.28 && this.state === 'PLAYING') {
      const c = this.trailDef.colors[Math.floor(Math.random() * this.trailDef.colors.length)] ?? this.skin.bodyLight;
      this.spawnParticles(this.px + (Math.random() - 0.5) * 10, this.py + 8, c, 1, 'diamond', 45);
    }

    const biome = this.getCurrentBiome();
    for (const p of this.platforms) {
      if (p.kind === 'moving' && !p.broken) {
        p.x += p.vx * dt;
        if (p.x < 12) {
          p.x = 12;
          p.vx = Math.abs(p.vx);
        } else if (p.x + p.w > WORLD_W - 12) {
          p.x = WORLD_W - 12 - p.w;
          p.vx = -Math.abs(p.vx);
        }
      }
      if (p.springBounce > 0) p.springBounce = Math.max(0, p.springBounce - dt * 5);
      if (p.broken) p.breakTimer += dt;
    }

    if (this.pvy > 0 && this.boostTimer <= 0) {
      const footPrev = prevY + BIRD_RADIUS;
      const footNow = this.py + BIRD_RADIUS;
      for (const p of this.platforms) {
        if (p.broken) continue;
        const withinX = this.px + BIRD_RADIUS * 0.72 >= p.x && this.px - BIRD_RADIUS * 0.72 <= p.x + p.w;
        const crossedTop = footPrev <= p.y + 10 && footNow >= p.y;
        if (withinX && crossedTop) {
          this.py = p.y - BIRD_RADIUS;
          if (p.kind === 'spring') {
            this.pvy = SPRING_VY;
            p.springBounce = 1;
            this.squashX = 0.68;
            this.squashY = 1.42;
            this.hitstopTimer = 0.022;
            this.triggerShake(0.14, 5);
            this.spawnRingBurst(this.px, p.y, '#fbbf24', 32);
            this.spawnParticles(this.px, p.y, '#fde68a', 10, 'diamond', 170);
            if (!isAttract) {
              this.sound.spring();
              vibrate(20);
              this.bonusScore += 15;
              this.addPopup(this.px, p.y - 24, 'Soar! +15', '#fde68a', 1.05);
              this.refillDashStep(2);
            }
          } else if (p.kind === 'boost') {
            this.boostTimer = Math.max(this.boostTimer, 1.5 + this.upgrades.boost * 0.28);
            this.pvy = BOOST_VY;
            this.squashX = 0.66;
            this.squashY = 1.45;
            this.triggerShake(0.2, 6);
            this.spawnRingBurst(this.px, p.y, '#34d399', 42);
            if (!isAttract) {
              this.sound.boost();
              vibrate([16, 20, 26]);
              this.bonusScore += 25;
              this.addPopup(this.px, p.y - 26, 'Updraft! +25', '#a7f3d0', 1.12);
              this.refillDashStep(2);
            }
          } else if (p.kind === 'fragile') {
            this.pvy = JUMP_VY * 0.98;
            p.broken = true;
            this.squashX = 1.24;
            this.squashY = 0.78;
            this.spawnParticles(p.x + p.w / 2, p.y + 8, '#c25e38', 11, 'chunk', 165);
            if (!isAttract) {
              this.sound.fragile();
              vibrate(10);
            }
          } else {
            this.pvy = JUMP_VY;
            this.squashX = 1.26;
            this.squashY = 0.76;
            this.spawnParticles(this.px, p.y + 2, biome.palette.platformTop, 5, 'circle', 90);
            if (!isAttract) {
              this.sound.bounce(this.combo);
              if (!p.visited) {
                p.visited = true;
                this.refillDashStep(1);
              }
            }
          }
          break;
        }
      }
    }

    // Collect Sun Shards & all 5 Power-Ups.
    const magnetRange = this.boostTimer > 0 ? 220 : this.magnetTimer > 0 ? 185 + this.upgrades.magnet * 28 : 0;
    for (const s of this.shards) {
      if (s.collected) continue;
      s.bobPhase += dt * 4;
      const sy = s.y + Math.sin(s.bobPhase) * 4.5;
      const dx = this.px - s.x;
      const dy = this.py - sy;
      const dist = Math.hypot(dx, dy);

      if (!s.powerUp && magnetRange > 0 && dist < magnetRange) {
        s.x += (dx / Math.max(1, dist)) * 520 * dt;
        s.y += (dy / Math.max(1, dist)) * 520 * dt;
      }

      if (dist < (s.powerUp ? 33 : 27)) {
        s.collected = true;
        if (s.powerUp) {
          this.activatePowerUp(s.powerUp, isAttract);
          if (!isAttract) this.powerUpsCollected += 1;
        } else {
          this.spawnParticles(s.x, sy, '#fbbf24', 7, 'diamond', 140);
          if (!isAttract) {
            const fortuneChance = this.upgrades.fortune * 0.2;
            const bonusTwin = Math.random() < fortuneChance ? 1 : 0;
            const mult = this.doubleTimer > 0 ? 2 : 1;
            const earned = (1 + bonusTwin) * mult;
            this.runShards += earned;
            this.bonusScore += 8 * earned;
            this.shardStreak += 1;
            this.shardStreakTimer = 1.4;
            this.sound.shard(this.shardStreak);
            vibrate(8);
            if (earned > 1) {
              this.addPopup(s.x, sy - 16, `+${earned}`, '#fde047', 0.92);
            }
          }
        }
      }
    }

    // Golden Wind Rings.
    for (const r of this.rings) {
      r.spin += dt * 3.1;
      if (r.passed) continue;
      const dx = Math.abs(this.px - r.x);
      const dy = Math.abs(this.py - r.y);
      if (dx < r.rx + 10 && dy < r.ry + 16) {
        r.passed = true;
        this.pvy = Math.min(this.pvy, RING_VY);
        this.dashCharges = this.maxDashCharges;
        this.dashRechargeSteps = 0;
        this.squashX = 0.72;
        this.squashY = 1.35;
        this.hitstopTimer = 0.025;
        this.triggerShake(0.12, 4);
        this.spawnRingBurst(r.x, r.y, '#fde68a', 46);
        this.spawnParticles(r.x, r.y, '#fbbf24', 12, 'diamond', 200);
        if (!isAttract) {
          this.ringsPassed += 1;
          this.combo += 1;
          this.maxCombo = Math.max(this.maxCombo, this.combo);
          this.comboTimer = 4.2;
          const mult = this.doubleTimer > 0 ? 2 : 1;
          const pts = (20 + this.combo * 10) * mult;
          this.bonusScore += pts;
          this.sound.ring(this.combo);
          vibrate(15);
          this.addPopup(
            r.x,
            r.y - 20,
            this.combo > 1 ? `Ring ×${this.combo} +${pts}` : `Ring +${pts}`,
            '#fef3c7',
            1.1
          );
        }
      }
    }

    // Storm Crows.
    for (const c of this.crows) {
      if (c.defeated) continue;
      c.x += c.vx * dt;
      c.wingPhase += dt * 11;
      if (c.x < 28) {
        c.x = 28;
        c.vx = Math.abs(c.vx);
      } else if (c.x > WORLD_W - 28) {
        c.x = WORLD_W - 28;
        c.vx = -Math.abs(c.vx);
      }
      if (isAttract) continue;

      const cy = c.y + Math.sin(this.globalTime * 4 + c.bobSeed) * 6;
      const dx = Math.abs(this.px - c.x);
      const dy = this.py - cy;
      if (dx < 29 && Math.abs(dy) < 22) {
        const isStomp = this.pvy > 0 && prevY < cy - 2;
        if (isStomp || this.boostTimer > 0 || this.dashActiveTimer > 0 || this.invulnTimer > 0) {
          c.defeated = true;
          this.stomps += 1;
          this.bonusScore += 30;
          this.combo += 1;
          this.maxCombo = Math.max(this.maxCombo, this.combo);
          this.comboTimer = 4.2;
          if (this.boostTimer <= 0) this.pvy = STOMP_VY;
          this.dashCharges = Math.min(this.maxDashCharges, this.dashCharges + 1);
          this.hitstopTimer = 0.032;
          this.triggerShake(0.16, 6);
          this.spawnParticles(c.x, cy, '#475569', 14, 'chunk', 210);
          this.spawnRingBurst(c.x, cy, '#fde68a', 34);
          this.sound.stomp();
          vibrate(24);
          this.addPopup(c.x, cy - 24, 'Stomp! +30', '#fde68a', 1.15);
        } else if (this.hasShield) {
          this.hasShield = false;
          c.defeated = true;
          this.invulnTimer = 1.2;
          this.pvy = STOMP_VY * 0.85;
          this.triggerShake(0.18, 6);
          this.spawnRingBurst(this.px, this.py, '#7dd3fc', 48);
          this.spawnParticles(this.px, this.py, '#bae6fd', 14, 'diamond', 200);
          this.sound.shieldBreak();
          vibrate([20, 20]);
          this.addPopup(this.px, this.py - 28, 'Shield Saved!', '#bae6fd', 1.18);
        } else {
          this.finishRun();
          return;
        }
      }
    }

    const currentAlt = this.getAltitudeAtY(this.py);
    if (currentAlt > this.maxAltitude) this.maxAltitude = currentAlt;
    this.score = this.maxAltitude + this.bonusScore;

    if (!isAttract) {
      if (biome.index > this.lastBiomeIdx) {
        this.lastBiomeIdx = biome.index;
        const realmBonus = biome.palette.level * 5;
        this.runShards += realmBonus;
        this.bonusScore += biome.palette.level * 30;
        this.sound.milestone();
        this.callbacks.onLevelReached(biome.palette.level);
        this.addPopup(
          WORLD_W / 2,
          this.camY + 128,
          `Level ${biome.palette.level} · ${biome.palette.name}`,
          '#fef3c7',
          1.25
        );
        this.addPopup(
          WORLD_W / 2,
          this.camY + 158,
          `+${realmBonus} shards`,
          '#fde047',
          1.0
        );
      }
      if (!this.celebratedNewBest && this.bestScore > 0 && this.score > this.bestScore) {
        this.celebratedNewBest = true;
        this.sound.milestone();
        this.addPopup(this.px, this.py - 46, 'New Best!', '#fde047', 1.25);
      }
    }

    const desiredCamY = this.py - this.visibleWorldH * 0.44;
    if (desiredCamY < this.camY) {
      this.camY += (desiredCamY - this.camY) * Math.min(1, dt * 8.5);
    }

    this.generateAbove(this.camY - 680);
    const pruneY = this.camY + this.visibleWorldH + 140;
    if (this.platforms.length > 42) {
      this.platforms = this.platforms.filter((p) => p.y < pruneY && (!p.broken || p.breakTimer < 0.4));
    }
    if (this.shards.length > 50) {
      this.shards = this.shards.filter((s) => s.y < pruneY && !s.collected);
    }
    if (this.rings.length > 18) {
      this.rings = this.rings.filter((r) => r.y < pruneY);
    }
    if (this.crows.length > 14) {
      this.crows = this.crows.filter((c) => c.y < pruneY && !c.defeated);
    }

    // Bottom fall check — Sky Shield grants an emergency rescue bounce!
    if (this.py > this.camY + this.visibleWorldH + 64) {
      if (isAttract) {
        this.resetWorld(true);
      } else if (this.hasShield) {
        this.hasShield = false;
        this.py = this.camY + this.visibleWorldH - 20;
        this.pvy = BOOST_VY;
        this.boostTimer = 1.65;
        this.invulnTimer = 2.1;
        this.sound.shieldBreak();
        vibrate([22, 26]);
        this.spawnRingBurst(this.px, this.py, '#7dd3fc', 54);
        this.addPopup(this.px, this.py - 38, 'Shield Rescue!', '#bae6fd', 1.2);
      } else {
        this.finishRun();
        return;
      }
    }

    this.hudTimer += dt;
    if (this.hudTimer >= 0.08) {
      this.hudTimer = 0;
      if (!isAttract) this.emitHud();
    }
  }

  private refillDashStep(steps: number) {
    if (this.dashCharges >= this.maxDashCharges) {
      this.dashRechargeSteps = 0;
      return;
    }
    const needed = this.upgrades.dash >= 3 ? 1 : 2;
    this.dashRechargeSteps += steps;
    if (this.dashRechargeSteps >= needed) {
      this.dashRechargeSteps = 0;
      this.dashCharges = Math.min(this.maxDashCharges, this.dashCharges + 1);
    }
  }

  private updateEffects(dt: number) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vrot * dt;
      if (p.shape === 'chunk') {
        p.vy += 680 * dt;
      } else {
        p.vx *= 0.96;
        p.vy *= 0.96;
      }
    }

    for (let i = this.popups.length - 1; i >= 0; i--) {
      const pop = this.popups[i];
      pop.life += dt;
      if (pop.life >= pop.maxLife) {
        this.popups.splice(i, 1);
        continue;
      }
      pop.y += pop.vy * dt;
      pop.vy *= 0.94;
    }
  }

  private finishRun() {
    this.state = 'GAME_OVER';
    this.sound.gameOver();
    vibrate([30, 40, 20]);
    this.triggerShake(0.24, 7);
    const biome = this.getCurrentBiome().palette;
    const isNewBestScore = this.score > this.bestScore;
    const isNewBestAltitude = this.maxAltitude > this.bestAltitude;
    if (isNewBestScore) this.bestScore = this.score;
    if (isNewBestAltitude) this.bestAltitude = this.maxAltitude;

    this.emitHud();
    this.callbacks.onGameOver({
      score: this.score,
      altitude: this.maxAltitude,
      shardsEarned: this.runShards,
      ringsPassed: this.ringsPassed,
      stomps: this.stomps,
      powerUpsCollected: this.powerUpsCollected,
      maxCombo: this.maxCombo,
      isNewBestScore,
      isNewBestAltitude,
      biomeName: biome.name,
      levelNumber: biome.level,
      canRevive: !this.usedRevive,
      reviveCost: 25 + Math.max(0, biome.level - 1) * 10,
    });
  }

  private emitHud() {
    const activePowerUps: ActivePowerUpHud[] = [];
    if (this.magnetTimer > 0) {
      activePowerUps.push({ kind: 'magnet', remaining: this.magnetTimer, total: this.magnetTotal });
    }
    if (this.doubleTimer > 0) {
      activePowerUps.push({ kind: 'double', remaining: this.doubleTimer, total: this.doubleTotal });
    }
    if (this.slowTimer > 0) {
      activePowerUps.push({ kind: 'slow', remaining: this.slowTimer, total: this.slowTotal });
    }

    const needed = this.upgrades.dash >= 3 ? 1 : 2;
    const biome = this.getCurrentBiome().palette;
    this.callbacks.onHudUpdate({
      score: this.score,
      altitude: this.maxAltitude,
      runShards: this.runShards,
      combo: this.combo,
      dashCharges: this.dashCharges,
      maxDashCharges: this.maxDashCharges,
      dashRechargeRatio: this.dashCharges >= this.maxDashCharges ? 1 : this.dashRechargeSteps / needed,
      boostTimer: this.boostTimer,
      hasShield: this.hasShield,
      activePowerUps,
      biomeName: biome.name,
      levelNumber: biome.level,
      bestScore: this.bestScore,
    });
  }

  // ==================== RENDERING ====================

  private render() {
    const ctx = this.ctx;
    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    const { palette } = this.getCurrentBiome();

    const skyGrad = ctx.createLinearGradient(0, 0, 0, this.viewH);
    skyGrad.addColorStop(0, palette.skyTop);
    skyGrad.addColorStop(0.55, palette.skyMid);
    skyGrad.addColorStop(1, palette.skyHorizon);
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, this.viewW, this.viewH);

    const starAlpha = palette.stars ?? 0;
    if (starAlpha > 0.02) {
      ctx.fillStyle = '#fff9e6';
      for (let i = 0; i < 46; i++) {
        const sx = ((i * 197.3) % 1) * this.viewW;
        const sy = (((i * 83.7 - this.camY * 0.03) % this.viewH) + this.viewH) % this.viewH;
        const twinkle = 0.65 + 0.35 * Math.sin(this.globalTime * 2 + i);
        ctx.globalAlpha = starAlpha * twinkle;
        ctx.beginPath();
        ctx.arc(sx, sy, i % 5 === 0 ? 1.8 : 1.1, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    if (palette.aurora) this.drawAurora(ctx);

    const sunX = this.viewW * 0.56;
    const sunY = this.viewH * 0.34 + Math.min(this.viewH * 0.45, Math.max(0, -(this.camY + this.baseAltitudeOffset * 0.4) * 0.03));
    const sunRadius = Math.min(this.viewW, this.viewH) * 0.14;
    const glow = ctx.createRadialGradient(sunX, sunY, sunRadius * 0.35, sunX, sunY, sunRadius * 2.5);
    glow.addColorStop(0, palette.sunGlow);
    glow.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(sunX, sunY, sunRadius * 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = palette.sunCore;
    ctx.globalAlpha = 0.9;
    ctx.beginPath();
    ctx.arc(sunX, sunY, sunRadius, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    for (const c of this.clouds) {
      const cx = c.x * this.viewW;
      const cy = (((c.y - this.camY * c.depth) % (this.viewH + 180)) + (this.viewH + 180)) % (this.viewH + 180) - 90;
      this.drawAngularCloud(ctx, cx, cy, c.w, c.h, palette.cloudFill, palette.cloudShade);
    }

    const mountainOffset = Math.max(0, -this.camY * 0.18);
    if (mountainOffset < this.viewH + 220) {
      this.drawMesas(ctx, this.viewH - 40 + mountainOffset * 0.55, palette.mountainFar, 1);
      this.drawMesas(ctx, this.viewH + 12 + mountainOffset * 0.85, palette.mountainNear, 0.72);
    }

    if (palette.rain) this.drawRain(ctx);
    if (palette.embers) this.drawEmbers(ctx);

    let shakeX = 0;
    let shakeY = 0;
    if (this.shakeTimer > 0) {
      const decay = this.shakeTimer * 4;
      shakeX = (Math.random() - 0.5) * 2 * this.shakeMag * Math.min(1, decay);
      shakeY = (Math.random() - 0.5) * 2 * this.shakeMag * Math.min(1, decay);
    }

    if (this.corridorLeft > 16) {
      ctx.strokeStyle = 'rgba(255, 248, 232, 0.12)';
      ctx.lineWidth = 1;
      ctx.setLineDash([6, 10]);
      ctx.beginPath();
      ctx.moveTo(this.corridorLeft, 0);
      ctx.lineTo(this.corridorLeft, this.viewH);
      ctx.moveTo(this.corridorLeft + WORLD_W * this.worldScale, 0);
      ctx.lineTo(this.corridorLeft + WORLD_W * this.worldScale, this.viewH);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    ctx.save();
    ctx.translate(this.corridorLeft + shakeX, shakeY);
    ctx.scale(this.worldScale, this.worldScale);
    ctx.translate(0, -this.camY);

    for (const p of this.platforms) {
      if (p.broken || p.y < this.camY - 60 || p.y > this.camY + this.visibleWorldH + 60) continue;
      this.drawPlatform(ctx, p, palette);
    }

    for (const r of this.rings) {
      if (r.y < this.camY - 60 || r.y > this.camY + this.visibleWorldH + 60) continue;
      this.drawWindRing(ctx, r, 'back');
    }

    for (const s of this.shards) {
      if (s.collected || s.y < this.camY - 60 || s.y > this.camY + this.visibleWorldH + 60) continue;
      this.drawCollectible(ctx, s);
    }

    for (const c of this.crows) {
      if (c.defeated || c.y < this.camY - 60 || c.y > this.camY + this.visibleWorldH + 60) continue;
      this.drawCrow(ctx, c);
    }

    this.drawTrail(ctx);

    if (this.state !== 'GAME_OVER' || this.py < this.camY + this.visibleWorldH + 40) {
      this.drawSunbird(ctx, this.px, this.py);
      if (this.px < 26) this.drawSunbird(ctx, this.px + WORLD_W + BIRD_RADIUS * 2, this.py);
      if (this.px > WORLD_W - 26) this.drawSunbird(ctx, this.px - (WORLD_W + BIRD_RADIUS * 2), this.py);
    }

    for (const r of this.rings) {
      if (r.y < this.camY - 60 || r.y > this.camY + this.visibleWorldH + 60) continue;
      this.drawWindRing(ctx, r, 'front');
    }

    this.drawParticles(ctx);
    this.drawPopups(ctx);

    ctx.restore();
    ctx.restore();
  }

  private drawRain(ctx: CanvasRenderingContext2D) {
    ctx.save();
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.28)';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    for (const d of this.rainDrops) {
      const rx = ((d.x - this.globalTime * 0.22 * d.speed) % 1 + 1) % 1 * this.viewW;
      const ry = ((d.y + this.globalTime * 0.95 * d.speed) % 1) * this.viewH;
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 5, ry + d.len);
    }
    ctx.stroke();
    ctx.restore();
  }

  private drawEmbers(ctx: CanvasRenderingContext2D) {
    ctx.save();
    ctx.fillStyle = 'rgba(253, 186, 116, 0.52)';
    for (const e of this.embers) {
      const ex = (e.x + Math.sin(this.globalTime * 1.4 + e.len) * 0.02) * this.viewW;
      const ey = ((e.y - this.globalTime * e.speed) % 1 + 1) % 1 * this.viewH;
      ctx.beginPath();
      ctx.arc(ex, ey, e.len, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  private drawAurora(ctx: CanvasRenderingContext2D) {
    ctx.save();
    for (let b = 0; b < 3; b++) {
      const grad = ctx.createLinearGradient(0, this.viewH * 0.05, 0, this.viewH * 0.45);
      grad.addColorStop(0, 'rgba(52, 211, 153, 0)');
      grad.addColorStop(0.5, b === 1 ? 'rgba(56, 189, 248, 0.14)' : 'rgba(52, 211, 153, 0.16)');
      grad.addColorStop(1, 'rgba(16, 185, 129, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      const baseY = this.viewH * (0.14 + b * 0.09);
      ctx.moveTo(0, baseY + 120);
      for (let x = 0; x <= this.viewW; x += 48) {
        const wave = Math.sin(x * 0.005 + this.globalTime * (0.35 + b * 0.12) + b * 2) * 34;
        ctx.lineTo(x, baseY + wave);
      }
      ctx.lineTo(this.viewW, baseY + 150);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  private drawAngularCloud(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    fill: string,
    shade: string
  ) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.moveTo(-w * 0.5, h * 0.4);
    ctx.lineTo(-w * 0.34, -h * 0.15);
    ctx.lineTo(-w * 0.1, -h * 0.15);
    ctx.lineTo(w * 0.05, -h * 0.52);
    ctx.lineTo(w * 0.28, -h * 0.2);
    ctx.lineTo(w * 0.5, h * 0.4);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = shade;
    ctx.beginPath();
    ctx.moveTo(-w * 0.5, h * 0.4);
    ctx.lineTo(-w * 0.18, h * 0.15);
    ctx.lineTo(w * 0.5, h * 0.15);
    ctx.lineTo(w * 0.5, h * 0.4);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  private drawMesas(ctx: CanvasRenderingContext2D, baseY: number, color: string, scale: number) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, this.viewH + 120);
    const steps = 10;
    for (let i = 0; i <= steps; i++) {
      const px = (i / steps) * this.viewW;
      const peak = Math.sin(i * 1.45 + scale * 3) * 58 + Math.cos(i * 2.6) * 28;
      ctx.lineTo(px, baseY - Math.max(0, peak + 40) * scale);
    }
    ctx.lineTo(this.viewW, this.viewH + 120);
    ctx.closePath();
    ctx.fill();
  }

  private drawPlatform(ctx: CanvasRenderingContext2D, p: Platform, palette: BiomePalette) {
    ctx.save();
    const { x, y, w, h, kind } = p;

    ctx.fillStyle = 'rgba(4, 24, 34, 0.22)';
    ctx.beginPath();
    ctx.moveTo(x + 8, y + h + 5);
    ctx.lineTo(x + w - 8, y + h + 5);
    ctx.lineTo(x + w * 0.65, y + h + 16);
    ctx.lineTo(x + w * 0.35, y + h + 16);
    ctx.closePath();
    ctx.fill();

    if (kind === 'fragile') ctx.fillStyle = '#b4533c';
    else if (kind === 'moving') ctx.fillStyle = '#336b7e';
    else if (kind === 'boost') ctx.fillStyle = '#0f766e';
    else ctx.fillStyle = palette.platformSide;

    ctx.beginPath();
    ctx.moveTo(x, y + 6);
    ctx.lineTo(x + w, y + 6);
    ctx.lineTo(x + w - 10, y + h + 8);
    ctx.lineTo(x + w * 0.55, y + h + 14);
    ctx.lineTo(x + 12, y + h + 6);
    ctx.closePath();
    ctx.fill();

    if (kind === 'fragile') ctx.fillStyle = '#e7a98a';
    else if (kind === 'moving') ctx.fillStyle = '#d8eef2';
    else if (kind === 'boost') ctx.fillStyle = '#99f6e4';
    else ctx.fillStyle = palette.platformTop;

    ctx.beginPath();
    ctx.roundRect(x, y, w, 9, 4);
    ctx.fill();

    ctx.fillStyle =
      kind === 'fragile'
        ? '#9a3412'
        : kind === 'moving'
          ? '#0284c7'
          : kind === 'boost'
            ? '#10b981'
            : palette.platformTrim;
    ctx.fillRect(x + 8, y + 6, w - 16, 3);

    if (kind === 'fragile') {
      ctx.strokeStyle = '#7c2d12';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(x + w * 0.36, y);
      ctx.lineTo(x + w * 0.43, y + 9);
      ctx.lineTo(x + w * 0.39, y + 17);
      ctx.moveTo(x + w * 0.68, y + 1);
      ctx.lineTo(x + w * 0.62, y + 12);
      ctx.stroke();
    }

    if (kind === 'moving') {
      ctx.fillStyle = '#0369a1';
      const mid = x + w / 2;
      const dir = p.vx >= 0 ? 1 : -1;
      ctx.beginPath();
      ctx.moveTo(mid + dir * 8, y + 4.5);
      ctx.lineTo(mid - dir * 2, y + 1.5);
      ctx.lineTo(mid - dir * 2, y + 7.5);
      ctx.closePath();
      ctx.fill();
    }

    if (kind === 'spring') {
      const cx = x + w / 2;
      const coilH = 8 + p.springBounce * 9;
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(cx - 10, y);
      ctx.lineTo(cx + 10, y - coilH * 0.45);
      ctx.lineTo(cx - 10, y - coilH * 0.8);
      ctx.stroke();
      ctx.fillStyle = '#fef3c7';
      ctx.strokeStyle = '#b45309';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.roundRect(cx - 17, y - coilH - 5, 34, 7, 3);
      ctx.fill();
      ctx.stroke();
    }

    if (kind === 'boost') {
      const cx = x + w / 2;
      const pulse = (this.globalTime * 3) % 1;
      ctx.strokeStyle = `rgba(167, 243, 208, ${(1 - pulse).toFixed(2)})`;
      ctx.lineWidth = 2.4;
      for (let i = 0; i < 2; i++) {
        const oy = y - 8 - ((pulse + i * 0.5) % 1) * 26;
        ctx.beginPath();
        ctx.moveTo(cx - 14, oy + 6);
        ctx.lineTo(cx, oy);
        ctx.lineTo(cx + 14, oy + 6);
        ctx.stroke();
      }
    }

    ctx.restore();
  }

  private drawCollectible(ctx: CanvasRenderingContext2D, s: Shard) {
    const sy = s.y + Math.sin(s.bobPhase) * 4.5;
    ctx.save();
    ctx.translate(s.x, sy);

    if (s.powerUp) {
      const glowColor =
        s.powerUp === 'feather'
          ? 'rgba(253, 224, 71, 0.72)'
          : s.powerUp === 'shield'
            ? 'rgba(125, 211, 252, 0.72)'
            : s.powerUp === 'magnet'
              ? 'rgba(251, 113, 133, 0.72)'
              : s.powerUp === 'double'
                ? 'rgba(250, 204, 21, 0.75)'
                : 'rgba(94, 234, 212, 0.72)';

      const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 27);
      glow.addColorStop(0, glowColor);
      glow.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, 0, 27, 0, Math.PI * 2);
      ctx.fill();

      // Clean circular medallion frame.
      ctx.fillStyle = '#063342';
      ctx.strokeStyle = '#fef3c7';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      if (s.powerUp === 'feather') {
        ctx.rotate(-0.35);
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.moveTo(0, -10);
        ctx.quadraticCurveTo(8, -2, 0, 10);
        ctx.quadraticCurveTo(-8, -2, 0, -10);
        ctx.fill();
      } else if (s.powerUp === 'shield') {
        ctx.fillStyle = '#7dd3fc';
        ctx.beginPath();
        ctx.moveTo(0, -9);
        ctx.lineTo(8, -5);
        ctx.lineTo(6, 4);
        ctx.lineTo(0, 9);
        ctx.lineTo(-6, 4);
        ctx.lineTo(-8, -5);
        ctx.closePath();
        ctx.fill();
      } else if (s.powerUp === 'magnet') {
        ctx.strokeStyle = '#fb7185';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(0, -1, 6, Math.PI, 0, true);
        ctx.lineTo(6, 6);
        ctx.moveTo(-6, -1);
        ctx.lineTo(-6, 6);
        ctx.stroke();
        ctx.fillStyle = '#fef3c7';
        ctx.fillRect(-7.8, 5, 3.6, 3.5);
        ctx.fillRect(4.2, 5, 3.6, 3.5);
      } else if (s.powerUp === 'double') {
        ctx.fillStyle = '#fde047';
        ctx.font = '800 13px "Bricolage Grotesque", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('2×', 0, 1);
      } else {
        // Slow glide wing-orb icon.
        ctx.strokeStyle = '#5eead4';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(-7, 3);
        ctx.lineTo(0, -6);
        ctx.lineTo(7, 3);
        ctx.moveTo(-5, 7);
        ctx.lineTo(0, 0);
        ctx.lineTo(5, 7);
        ctx.stroke();
      }
    } else {
      const pulse = 1 + Math.sin(s.bobPhase * 1.3) * 0.08;
      ctx.scale(pulse, pulse);
      ctx.fillStyle = this.doubleTimer > 0 ? 'rgba(250, 204, 21, 0.45)' : 'rgba(251, 191, 36, 0.28)';
      ctx.beginPath();
      ctx.arc(0, 0, 14, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#fde047';
      ctx.strokeStyle = '#92400e';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, -11);
      ctx.lineTo(8, 0);
      ctx.lineTo(0, 11);
      ctx.lineTo(-8, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.moveTo(0, -11);
      ctx.lineTo(8, 0);
      ctx.lineTo(0, 2);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  private drawWindRing(ctx: CanvasRenderingContext2D, r: WindRing, half: 'back' | 'front') {
    ctx.save();
    ctx.translate(r.x, r.y);
    ctx.globalAlpha = r.passed ? 0.22 : 0.96;
    ctx.lineWidth = r.passed ? 3 : 5;
    ctx.strokeStyle = half === 'back' ? '#d97706' : '#fef08a';
    ctx.beginPath();
    if (half === 'back') ctx.ellipse(0, 0, r.rx, r.ry, 0, Math.PI, Math.PI * 2);
    else ctx.ellipse(0, 0, r.rx, r.ry, 0, 0, Math.PI);
    ctx.stroke();

    if (!r.passed && half === 'front') {
      const shimmerX = Math.cos(r.spin) * r.rx;
      const shimmerY = Math.sin(r.spin) * r.ry;
      if (shimmerY >= 0) {
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(shimmerX, shimmerY, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  private drawCrow(ctx: CanvasRenderingContext2D, c: Crow) {
    const cy = c.y + Math.sin(this.globalTime * 4 + c.bobSeed) * 6;
    const flap = Math.sin(c.wingPhase) * 11;
    const dir = c.vx >= 0 ? 1 : -1;

    ctx.save();
    ctx.translate(c.x, cy);
    ctx.scale(dir, 1);

    ctx.fillStyle = 'rgba(15, 23, 42, 0.24)';
    ctx.beginPath();
    ctx.ellipse(0, 2, 24, 15, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#334155';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-4, -2);
    ctx.lineTo(-22, -10 + flap);
    ctx.lineTo(-10, 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.moveTo(-14, 4);
    ctx.lineTo(0, -10);
    ctx.lineTo(14, -4);
    ctx.lineTo(10, 10);
    ctx.lineTo(-10, 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#fb923c';
    ctx.beginPath();
    ctx.moveTo(13, -4);
    ctx.lineTo(22, -1);
    ctx.lineTo(12, 2);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(8, -3, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  private drawTrail(ctx: CanvasRenderingContext2D) {
    if (this.trail.length < 2) return;
    ctx.save();
    const customColors = this.trailDef.colors;
    for (let i = 1; i < this.trail.length; i++) {
      const a = this.trail[i - 1];
      const b = this.trail[i];
      const t = 1 - b.age / 0.28;
      if (t <= 0) continue;

      if (this.boostTimer > 0) {
        ctx.strokeStyle = `rgba(254, 240, 138, ${t * 0.85})`;
      } else if (customColors.length > 0) {
        ctx.strokeStyle = customColors[i % customColors.length];
      } else if (this.slowTimer > 0) {
        ctx.strokeStyle = 'rgba(94, 234, 212, 0.78)';
      } else {
        ctx.strokeStyle = this.skin.trailStart;
      }

      ctx.globalAlpha = t * (this.dashActiveTimer > 0 || this.boostTimer > 0 ? 0.95 : 0.68);
      ctx.lineWidth = (this.boostTimer > 0 ? 18 : 11) * t;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawSunbird(ctx: CanvasRenderingContext2D, x: number, y: number) {
    const skin = this.skin;
    const flap = Math.sin(this.wingPhase) * (this.pvy < 0 ? 12 : 5);
    const tilt = Math.max(-0.42, Math.min(0.42, this.pvx / 980));

    ctx.save();
    ctx.translate(x, y);

    if (this.boostTimer > 0) {
      const aura = ctx.createRadialGradient(0, 0, 10, 0, 0, 40);
      aura.addColorStop(0, 'rgba(254, 240, 138, 0.58)');
      aura.addColorStop(1, 'rgba(251, 191, 36, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 0, 40, 0, Math.PI * 2);
      ctx.fill();
    }

    if (this.magnetTimer > 0) {
      const pulse = 26 + Math.sin(this.globalTime * 8) * 6;
      ctx.strokeStyle = 'rgba(251, 113, 133, 0.45)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, pulse, 0, Math.PI * 2);
      ctx.stroke();
    }

    if (this.hasShield) {
      ctx.strokeStyle = 'rgba(125, 211, 252, 0.9)';
      ctx.fillStyle = 'rgba(125, 211, 252, 0.16)';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(0, 0, 29, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    ctx.rotate(tilt);
    ctx.scale(this.facing * this.squashX, this.squashY);

    ctx.lineJoin = 'round';
    ctx.strokeStyle = skin.outline;
    ctx.lineWidth = 2.1;

    ctx.fillStyle = skin.bodyDark;
    ctx.beginPath();
    ctx.moveTo(-2, -2);
    ctx.lineTo(-22, -16 + flap * 0.85);
    ctx.lineTo(-8, 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = skin.wingAccent;
    ctx.beginPath();
    ctx.moveTo(-10, 6);
    ctx.lineTo(-25, 19);
    ctx.lineTo(-14, 15);
    ctx.lineTo(-18, 24);
    ctx.lineTo(-4, 11);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = skin.bodyMid;
    ctx.beginPath();
    ctx.moveTo(-13, 8);
    ctx.lineTo(-4, -9);
    ctx.lineTo(10, -13);
    ctx.lineTo(15, -4);
    ctx.lineTo(9, 10);
    ctx.lineTo(-6, 13);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = skin.bodyLight;
    ctx.beginPath();
    ctx.moveTo(-2, -8);
    ctx.lineTo(10, -13);
    ctx.lineTo(14, -4);
    ctx.lineTo(4, 3);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = skin.bodyLight;
    ctx.beginPath();
    ctx.moveTo(14, -8);
    ctx.lineTo(26, -6);
    ctx.lineTo(14, -2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = skin.outline;
    ctx.beginPath();
    ctx.arc(9, -6, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(9.8, -6.8, 0.9, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = skin.bodyLight;
    ctx.beginPath();
    ctx.moveTo(2, -1);
    ctx.lineTo(-19, -22 + flap);
    ctx.lineTo(-26, -6 + flap * 0.7);
    ctx.lineTo(-6, 8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = skin.wingAccent;
    ctx.beginPath();
    ctx.moveTo(-4, -3);
    ctx.lineTo(-17, -14 + flap * 0.9);
    ctx.lineTo(-15, -4 + flap * 0.7);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }

  private drawParticles(ctx: CanvasRenderingContext2D) {
    for (const p of this.particles) {
      const t = 1 - p.life / p.maxLife;
      ctx.save();
      ctx.globalAlpha = Math.max(0, t);
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);

      if (p.shape === 'ring') {
        const radius = p.size * (0.4 + (1 - t) * 1.45);
        ctx.strokeStyle = p.color;
        ctx.lineWidth = Math.max(1, 5 * t);
        ctx.beginPath();
        ctx.arc(0, 0, radius, 0, Math.PI * 2);
        ctx.stroke();
      } else if (p.shape === 'diamond') {
        const s = p.size * t;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.moveTo(0, -s);
        ctx.lineTo(s * 0.75, 0);
        ctx.lineTo(0, s);
        ctx.lineTo(-s * 0.75, 0);
        ctx.closePath();
        ctx.fill();
      } else if (p.shape === 'chunk') {
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size * 0.5, -p.size * 0.35, p.size, p.size * 0.7);
      } else {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(0, 0, p.size * t, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  private drawPopups(ctx: CanvasRenderingContext2D) {
    for (const pop of this.popups) {
      const t = 1 - pop.life / pop.maxLife;
      ctx.save();
      ctx.globalAlpha = Math.min(1, t * 1.6);
      ctx.font = `700 ${Math.round(16 * pop.scale)}px "Bricolage Grotesque", sans-serif`;
      ctx.textAlign = 'center';
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(4, 28, 38, 0.78)';
      ctx.strokeText(pop.text, pop.x, pop.y);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, pop.x, pop.y);
      ctx.restore();
    }
  }
}
