import React, { useState } from 'react';
import {
  Check,
  Compass,
  Copy,
  Download,
  Feather,
  Gem,
  Heart,
  Lock,
  Magnet,
  Pause,
  Play,
  RotateCcw,
  Shield,
  Smartphone,
  Sparkles,
  Store,
  Target,
  Volume2,
  VolumeX,
  Wind,
  X,
  Zap,
} from 'lucide-react';
import { BIOMES, BOOSTERS, getBiomeByLevel, SKINS, TRAILS, UPGRADES } from '../game/data';
import type {
  BoosterId,
  HudSnapshot,
  MissionDef,
  MissionProgress,
  PlayerSave,
  RunSummary,
  UpgradeId,
} from '../game/types';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';
import { BirdPreview } from './BirdPreview';

/* ---------------- Active Play HUD ---------------- */

interface ActiveHudProps {
  hud: HudSnapshot;
  muted: boolean;
  showHint: boolean;
  onToggleMute: () => void;
  onPause: () => void;
  onDash: () => void;
}

export const ActiveHud: React.FC<ActiveHudProps> = ({
  hud,
  muted,
  showHint,
  onToggleMute,
  onPause,
  onDash,
}) => {
  const dashAvailable = hud.dashCharges > 0;
  const ringCircumference = 2 * Math.PI * 24;
  const fillRatio =
    hud.dashCharges >= hud.maxDashCharges
      ? 1
      : (hud.dashCharges + hud.dashRechargeRatio) / hud.maxDashCharges;

  return (
    <>
      <div className="pointer-events-none fixed top-0 left-0 right-0 z-20 pt-safe px-safe">
        <div className="mx-auto flex max-w-2xl items-start justify-between gap-3">
          <div className="flex flex-col gap-1.5">
            <div className="flex items-baseline gap-2.5 rounded-xl bg-[#042a37]/72 px-3.5 py-2 backdrop-blur-md">
              <span className="font-display text-2xl font-bold leading-none tabular-nums text-[#fef3c7]">
                {hud.score.toLocaleString()}
              </span>
              <span className="text-xs font-medium text-[#d8eef2]/85 tabular-nums whitespace-nowrap">
                {hud.altitude}m · Lv {hud.levelNumber}
              </span>
              <span aria-hidden="true" className="text-[#d8eef2]/35">
                ·
              </span>
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#fde047] tabular-nums whitespace-nowrap">
                <Gem className="h-3.5 w-3.5" aria-hidden="true" />
                {hud.runShards}
              </span>
              {hud.combo > 1 && (
                <>
                  <span aria-hidden="true" className="text-[#d8eef2]/35">
                    ·
                  </span>
                  <span className="text-xs font-bold text-[#fbbf24] tabular-nums whitespace-nowrap">
                    ×{hud.combo}
                  </span>
                </>
              )}
            </div>

            {/* Active power-up timers */}
            {(hud.hasShield || hud.boostTimer > 0 || hud.activePowerUps.length > 0) && (
              <div className="flex flex-wrap items-center gap-1.5">
                {hud.hasShield && (
                  <span className="inline-flex items-center gap-1 rounded-lg bg-[#042a37]/72 px-2 py-1 text-[11px] font-semibold text-[#7dd3fc] backdrop-blur-sm">
                    <Shield className="h-3 w-3" aria-hidden="true" />
                    Shield
                  </span>
                )}
                {hud.boostTimer > 0 && (
                  <span className="inline-flex items-center gap-1 rounded-lg bg-[#042a37]/72 px-2 py-1 text-[11px] font-semibold text-[#fde047] tabular-nums backdrop-blur-sm">
                    <Zap className="h-3 w-3" aria-hidden="true" />
                    {Math.ceil(hud.boostTimer)}s
                  </span>
                )}
                {hud.activePowerUps.map((p) => {
                  const color =
                    p.kind === 'magnet'
                      ? 'text-[#fda4af]'
                      : p.kind === 'double'
                        ? 'text-[#fde047]'
                        : 'text-[#5eead4]';
                  const label = p.kind === 'magnet' ? 'Magnet' : p.kind === 'double' ? '2×' : 'Glide';
                  return (
                    <span
                      key={p.kind}
                      className={`inline-flex items-center gap-1 rounded-lg bg-[#042a37]/72 px-2 py-1 text-[11px] font-semibold tabular-nums backdrop-blur-sm ${color}`}
                    >
                      {p.kind === 'magnet' && <Magnet className="h-3 w-3" aria-hidden="true" />}
                      {p.kind === 'double' && <Sparkles className="h-3 w-3" aria-hidden="true" />}
                      {p.kind === 'slow' && <Feather className="h-3 w-3" aria-hidden="true" />}
                      {label} {Math.ceil(p.remaining)}s
                    </span>
                  );
                })}
              </div>
            )}
          </div>

          <div className="pointer-events-auto flex items-center gap-1.5">
            <button
              type="button"
              onClick={onToggleMute}
              aria-label={muted ? 'Unmute sound' : 'Mute sound'}
              className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#042a37]/72 text-[#fdfaf5] backdrop-blur-md transition hover:bg-[#063c4f] active:scale-95 focus-visible:outline-2 focus-visible:outline-[#fbbf24]"
            >
              {muted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
            </button>
            <button
              type="button"
              onClick={onPause}
              aria-label="Pause game"
              className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#042a37]/72 text-[#fdfaf5] backdrop-blur-md transition hover:bg-[#063c4f] active:scale-95 focus-visible:outline-2 focus-visible:outline-[#fbbf24]"
            >
              <Pause className="h-5 w-5" />
            </button>
          </div>
        </div>
      </div>

      {showHint && (
        <div className="pointer-events-none fixed bottom-24 left-0 right-0 z-20 flex justify-center px-4">
          <div className="rounded-lg bg-[#042a37]/68 px-3.5 py-2 text-xs font-medium text-[#fef3c7] backdrop-blur-sm">
            Drag to steer · Tap Dash or Space to soar
          </div>
        </div>
      )}

      <div className="pointer-events-none fixed bottom-0 right-0 z-20 pb-safe px-safe">
        <button
          type="button"
          onPointerDown={(e) => {
            e.stopPropagation();
            onDash();
          }}
          aria-label={`Wind dash, ${hud.dashCharges} charges ready`}
          className={`pointer-events-auto relative flex h-16 w-16 flex-col items-center justify-center rounded-full backdrop-blur-md transition active:scale-90 focus-visible:outline-2 focus-visible:outline-[#fde047] ${
            dashAvailable
              ? 'bg-[#f59e0b]/92 text-[#042a37] shadow-lg shadow-amber-950/35'
              : 'bg-[#042a37]/65 text-[#d8eef2]/55'
          }`}
        >
          <svg
            className="pointer-events-none absolute inset-0 -rotate-90"
            viewBox="0 0 60 60"
            aria-hidden="true"
          >
            <circle
              cx="30"
              cy="30"
              r="24"
              fill="none"
              stroke="currentColor"
              strokeOpacity="0.22"
              strokeWidth="3"
            />
            <circle
              cx="30"
              cy="30"
              r="24"
              fill="none"
              stroke={dashAvailable ? '#fef3c7' : '#fbbf24'}
              strokeWidth="3"
              strokeLinecap="round"
              strokeDasharray={ringCircumference}
              strokeDashoffset={ringCircumference * (1 - fillRatio)}
            />
          </svg>
          <Wind className="h-5 w-5" aria-hidden="true" />
          <span className="mt-0.5 text-[10px] font-bold leading-none tabular-nums">
            {hud.dashCharges}/{hud.maxDashCharges}
          </span>
        </button>
      </div>
    </>
  );
};

/* ---------------- Title Menu Overlay ---------------- */

interface TitleOverlayProps {
  save: PlayerSave;
  claimableMissions: number;
  armedBoostersCount: number;
  onPlay: () => void;
  onOpenShop: () => void;
  onOpenLevels: () => void;
  onOpenMissions: () => void;
  onOpenPlayStore: () => void;
  onToggleMute: () => void;
}

export const TitleOverlay: React.FC<TitleOverlayProps> = ({
  save,
  claimableMissions,
  armedBoostersCount,
  onPlay,
  onOpenShop,
  onOpenLevels,
  onOpenMissions,
  onOpenPlayStore,
  onToggleMute,
}) => {
  const startRealm = getBiomeByLevel(save.selectedStartLevel);

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between pt-safe pb-safe px-safe">
      <div className="mx-auto flex w-full max-w-4xl items-center justify-between">
        <div className="flex items-center gap-2 rounded-xl bg-[#042a37]/65 px-3 py-2 text-xs font-semibold text-[#fde047] tabular-nums backdrop-blur-md">
          <Gem className="h-4 w-4" aria-hidden="true" />
          <span>{save.shards.toLocaleString()}</span>
        </div>

        <button
          type="button"
          onClick={onToggleMute}
          aria-label={save.muted ? 'Unmute sound' : 'Mute sound'}
          className="pointer-events-auto flex h-11 w-11 items-center justify-center rounded-xl bg-[#042a37]/65 text-[#fdfaf5] backdrop-blur-md transition hover:bg-[#063c4f] active:scale-95 focus-visible:outline-2 focus-visible:outline-[#fbbf24]"
        >
          {save.muted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
        </button>
      </div>

      <div className="mx-auto flex w-full max-w-md flex-col items-center text-center animate-pop">
        <img
          src="/pwa-192x192.png"
          alt="Suncrest Hop emblem"
          referrerPolicy="no-referrer"
          className="mb-4 h-20 w-20 rounded-2xl shadow-xl shadow-[#042a37]/45"
        />
        <h1
          className="font-display text-5xl font-extrabold tracking-tight text-[#fef3c7] drop-shadow-[0_4px_16px_rgba(4,26,35,0.65)] sm:text-6xl"
          style={{ textWrap: 'balance' }}
        >
          Suncrest Hop
        </h1>
        <p className="mt-2 max-w-xs text-sm font-medium text-[#fdfaf5]/90 drop-shadow-[0_2px_8px_rgba(4,26,35,0.65)]">
          Climb 8 sunlit sky realms, chain power-ups, and spend shards on upgrades.
        </p>

        {(save.bestScore > 0 || save.selectedStartLevel > 1) && (
          <p className="mt-3 text-xs font-medium text-[#fde68a] tabular-nums drop-shadow-[0_1px_6px_rgba(4,26,35,0.75)]">
            {save.bestScore > 0 ? `Best ${save.bestScore.toLocaleString()} · ${save.bestAltitude}m` : ''}
            {save.bestScore > 0 && save.selectedStartLevel > 1 ? ' · ' : ''}
            {save.selectedStartLevel > 1 ? `Start Lv ${startRealm.level} ${startRealm.name}` : ''}
          </p>
        )}
      </div>

      <div className="pointer-events-auto mx-auto w-full max-w-sm space-y-2.5 animate-pop">
        <button
          type="button"
          onClick={onPlay}
          className="flex h-14 w-full items-center justify-center gap-2.5 rounded-2xl bg-[#f59e0b] px-6 font-display text-xl font-bold text-[#042a37] shadow-lg shadow-amber-950/35 transition hover:bg-[#fbbf24] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#fef3c7]"
        >
          <Play className="h-5 w-5 fill-current" aria-hidden="true" />
          Start Flight
          {armedBoostersCount > 0 && (
            <span className="text-xs font-bold text-[#042a37]/75">
              ({armedBoostersCount} boost{armedBoostersCount > 1 ? 's' : ''})
            </span>
          )}
        </button>

        <div className="grid grid-cols-4 gap-1.5">
          <button
            type="button"
            onClick={onOpenShop}
            className="flex h-12 flex-col items-center justify-center gap-0.5 rounded-xl bg-[#042a37]/76 px-2 text-[11px] font-semibold text-[#fdfaf5] backdrop-blur-md transition hover:bg-[#063c4f] active:scale-[0.98] whitespace-nowrap"
          >
            <Store className="h-4 w-4 text-[#fbbf24]" aria-hidden="true" />
            Shop
          </button>

          <button
            type="button"
            onClick={onOpenLevels}
            className="flex h-12 flex-col items-center justify-center gap-0.5 rounded-xl bg-[#042a37]/76 px-2 text-[11px] font-semibold text-[#fdfaf5] backdrop-blur-md transition hover:bg-[#063c4f] active:scale-[0.98] whitespace-nowrap"
          >
            <Compass className="h-4 w-4 text-[#5eead4]" aria-hidden="true" />
            Levels
          </button>

          <button
            type="button"
            onClick={onOpenMissions}
            className="flex h-12 flex-col items-center justify-center gap-0.5 rounded-xl bg-[#042a37]/76 px-2 text-[11px] font-semibold text-[#fdfaf5] backdrop-blur-md transition hover:bg-[#063c4f] active:scale-[0.98] whitespace-nowrap"
          >
            <Target className="h-4 w-4 text-[#34d399]" aria-hidden="true" />
            <span>
              Goals{claimableMissions > 0 ? ` (${claimableMissions})` : ''}
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenPlayStore}
            className="flex h-12 flex-col items-center justify-center gap-0.5 rounded-xl bg-[#042a37]/76 px-2 text-[11px] font-semibold text-[#fdfaf5] backdrop-blur-md transition hover:bg-[#063c4f] active:scale-[0.98] whitespace-nowrap"
          >
            <Smartphone className="h-4 w-4 text-[#7dd3fc]" aria-hidden="true" />
            App
          </button>
        </div>
      </div>
    </div>
  );
};

/* ---------------- Pause Modal ---------------- */

interface PauseModalProps {
  onResume: () => void;
  onRestart: () => void;
  onHome: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({ onResume, onRestart, onHome }) => (
  <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#021922]/70 p-4 backdrop-blur-sm">
    <div className="w-full max-w-xs rounded-2xl bg-[#073444] p-6 text-center shadow-2xl animate-pop">
      <h2 className="font-display text-2xl font-bold text-[#fef3c7]">Paused</h2>
      <p className="mt-1 text-xs text-[#d8eef2]/75">Catch your breath above the clouds.</p>
      <div className="mt-5 space-y-2.5">
        <button
          type="button"
          onClick={onResume}
          className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#f59e0b] font-semibold text-[#042a37] transition hover:bg-[#fbbf24] active:scale-[0.98]"
        >
          <Play className="h-4 w-4 fill-current" aria-hidden="true" />
          Resume
        </button>
        <button
          type="button"
          onClick={onRestart}
          className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#0b4a60] text-sm font-semibold text-[#fdfaf5] transition hover:bg-[#0e5a74] active:scale-[0.98]"
        >
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          Restart
        </button>
        <button
          type="button"
          onClick={onHome}
          className="flex h-11 w-full items-center justify-center rounded-xl text-sm font-medium text-[#d8eef2]/80 transition hover:bg-white/5 hover:text-white"
        >
          Title Screen
        </button>
      </div>
    </div>
  </div>
);

/* ---------------- Game Over Modal ---------------- */

interface GameOverModalProps {
  summary: RunSummary;
  bestScore: number;
  totalShards: number;
  onRevive: () => void;
  onPlayAgain: () => void;
  onOpenShop: () => void;
  onOpenLevels: () => void;
  onHome: () => void;
}

export const GameOverModal: React.FC<GameOverModalProps> = ({
  summary,
  bestScore,
  totalShards,
  onRevive,
  onPlayAgain,
  onOpenShop,
  onOpenLevels,
  onHome,
}) => {
  const canAffordRevive = summary.canRevive && totalShards >= summary.reviveCost;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#021922]/72 p-4 backdrop-blur-sm">
      <div className="w-full max-w-sm rounded-2xl bg-[#073444] p-6 shadow-2xl animate-pop">
        <div className="text-center">
          <p className="text-xs font-medium text-[#fbbf24]">
            {summary.isNewBestScore
              ? `New personal best · Lv ${summary.levelNumber}`
              : `Level ${summary.levelNumber} · ${summary.biomeName}`}
          </p>
          <h2 className="mt-1 font-display text-5xl font-extrabold tabular-nums text-[#fef3c7]">
            {summary.score.toLocaleString()}
          </h2>
          <p className="mt-1.5 text-xs text-[#d8eef2]/75 tabular-nums">
            Best {bestScore.toLocaleString()} · Banked {totalShards.toLocaleString()} shards
          </p>
        </div>

        <div className="mt-5 grid grid-cols-4 divide-x divide-white/10 rounded-xl bg-[#042430] py-3 text-center">
          <div>
            <div className="text-base font-bold tabular-nums text-[#fdfaf5]">{summary.altitude}m</div>
            <div className="text-[11px] text-[#d8eef2]/65">Climb</div>
          </div>
          <div>
            <div className="text-base font-bold tabular-nums text-[#fde047]">+{summary.shardsEarned}</div>
            <div className="text-[11px] text-[#d8eef2]/65">Shards</div>
          </div>
          <div>
            <div className="text-base font-bold tabular-nums text-[#34d399]">{summary.ringsPassed}</div>
            <div className="text-[11px] text-[#d8eef2]/65">Rings</div>
          </div>
          <div>
            <div className="text-base font-bold tabular-nums text-[#7dd3fc]">{summary.powerUpsCollected}</div>
            <div className="text-[11px] text-[#d8eef2]/65">Boosts</div>
          </div>
        </div>

        {summary.canRevive && (
          <button
            type="button"
            disabled={!canAffordRevive}
            onClick={onRevive}
            className={`mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-xl text-sm font-bold tabular-nums transition ${
              canAffordRevive
                ? 'bg-[#10b981] text-[#042a37] hover:bg-[#34d399] active:scale-[0.98]'
                : 'bg-white/8 text-[#d8eef2]/40 cursor-not-allowed'
            }`}
          >
            <Heart className="h-4 w-4 fill-current" aria-hidden="true" />
            Revive & Keep Climbing ({summary.reviveCost} shards)
          </button>
        )}

        <button
          type="button"
          onClick={onPlayAgain}
          className="mt-2.5 flex h-13 w-full items-center justify-center gap-2 rounded-xl bg-[#f59e0b] font-display text-lg font-bold text-[#042a37] transition hover:bg-[#fbbf24] active:scale-[0.98]"
        >
          <RotateCcw className="h-5 w-5" aria-hidden="true" />
          Play Again
        </button>

        <div className="mt-3 grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={onOpenShop}
            className="h-11 rounded-xl bg-[#0b4a60] text-xs font-semibold text-[#fdfaf5] transition hover:bg-[#0e5a74]"
          >
            Shop
          </button>
          <button
            type="button"
            onClick={onOpenLevels}
            className="h-11 rounded-xl bg-[#0b4a60] text-xs font-semibold text-[#fdfaf5] transition hover:bg-[#0e5a74]"
          >
            Levels
          </button>
          <button
            type="button"
            onClick={onHome}
            className="h-11 rounded-xl bg-[#0b4a60]/60 text-xs font-medium text-[#d8eef2]/85 transition hover:bg-[#0b4a60]"
          >
            Home
          </button>
        </div>
      </div>
    </div>
  );
};

/* ---------------- Unified Shop Sheet (Skins | Upgrades | Boosts | Trails) ---------------- */

type ShopTab = 'upgrades' | 'boosts' | 'skins' | 'trails';

interface ShopSheetProps {
  save: PlayerSave;
  armedBoosters: Record<BoosterId, boolean>;
  onClose: () => void;
  onBuyOrEquipSkin: (skinId: string) => void;
  onBuyOrEquipTrail: (trailId: string) => void;
  onBuyUpgrade: (upgradeId: UpgradeId) => void;
  onBuyBooster: (boosterId: BoosterId) => void;
  onToggleArmBooster: (boosterId: BoosterId) => void;
}

export const ShopSheet: React.FC<ShopSheetProps> = ({
  save,
  armedBoosters,
  onClose,
  onBuyOrEquipSkin,
  onBuyOrEquipTrail,
  onBuyUpgrade,
  onBuyBooster,
  onToggleArmBooster,
}) => {
  const [tab, setTab] = useState<ShopTab>('upgrades');

  const tabs: { id: ShopTab; label: string }[] = [
    { id: 'upgrades', label: 'Upgrades' },
    { id: 'boosts', label: 'Boosts' },
    { id: 'skins', label: 'Skins' },
    { id: 'trails', label: 'Trails' },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#021922]/72 sm:items-center sm:p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-t-3xl bg-[#073444] p-5 pb-safe shadow-2xl sm:rounded-2xl animate-sheet"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-display text-xl font-bold text-[#fef3c7]">Shard Workshop</h2>
            <p className="mt-0.5 flex items-center gap-1 text-xs font-medium text-[#fde047] tabular-nums">
              <Gem className="h-3.5 w-3.5" aria-hidden="true" />
              {save.shards.toLocaleString()} shards available
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close shop"
            className="flex h-11 w-11 items-center justify-center rounded-xl text-[#d8eef2]/80 hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Segmented filter tabs */}
        <div className="mt-3 grid grid-cols-4 gap-1 rounded-xl bg-[#042430] p-1">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`h-9 rounded-lg text-xs font-semibold transition whitespace-nowrap ${
                tab === t.id
                  ? 'bg-[#0e5a74] text-[#fef3c7]'
                  : 'text-[#d8eef2]/65 hover:text-[#fdfaf5]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="mt-3 max-h-[56vh] divide-y divide-white/8 overflow-y-auto pr-0.5">
          {tab === 'upgrades' &&
            UPGRADES.map((u) => {
              const level = save.upgrades[u.id] ?? 0;
              const isMax = level >= u.maxLevel;
              const cost = isMax ? 0 : u.costs[level];
              const canAfford = !isMax && save.shards >= cost;

              return (
                <div key={u.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-sm text-[#fdfaf5] truncate">{u.name}</span>
                      <span className="text-[11px] font-medium text-[#5eead4] tabular-nums">
                        Lv {level}/{u.maxLevel}
                      </span>
                    </div>
                    <p className="text-xs text-[#d8eef2]/70 truncate">{u.tagline}</p>
                    <div className="mt-1.5 flex gap-1">
                      {Array.from({ length: u.maxLevel }).map((_, i) => (
                        <span
                          key={i}
                          className={`h-1.5 flex-1 rounded-full ${
                            i < level ? 'bg-[#34d399]' : 'bg-white/12'
                          }`}
                        />
                      ))}
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={isMax || !canAfford}
                    onClick={() => onBuyUpgrade(u.id)}
                    className={`h-10 shrink-0 rounded-xl px-3.5 text-xs font-semibold tabular-nums transition whitespace-nowrap ${
                      isMax
                        ? 'bg-[#10b981]/20 text-[#6ee7b7]'
                        : canAfford
                          ? 'bg-[#f59e0b] text-[#042a37] hover:bg-[#fbbf24]'
                          : 'bg-white/8 text-[#d8eef2]/40 cursor-not-allowed'
                    }`}
                  >
                    {isMax ? (
                      'Maxed'
                    ) : (
                      <span className="inline-flex items-center gap-1">
                        <Gem className="h-3 w-3" aria-hidden="true" />
                        {cost}
                      </span>
                    )}
                  </button>
                </div>
              );
            })}

          {tab === 'boosts' &&
            BOOSTERS.map((b) => {
              const owned = save.boosters[b.id] ?? 0;
              const armed = armedBoosters[b.id];
              const canAfford = save.shards >= b.cost;

              return (
                <div key={b.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-sm text-[#fdfaf5] truncate">{b.name}</span>
                      <span className="text-[11px] font-medium text-[#fde68a] tabular-nums">
                        Owned {owned}
                      </span>
                    </div>
                    <p className="text-xs text-[#d8eef2]/70 truncate">{b.tagline}</p>
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5">
                    {owned > 0 && (
                      <button
                        type="button"
                        onClick={() => onToggleArmBooster(b.id)}
                        className={`h-10 rounded-xl px-2.5 text-xs font-semibold transition whitespace-nowrap ${
                          armed
                            ? 'bg-[#34d399] text-[#042a37]'
                            : 'bg-[#0b4a60] text-[#fdfaf5] hover:bg-[#0f5e7a]'
                        }`}
                      >
                        {armed ? 'Armed' : 'Use'}
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={!canAfford}
                      onClick={() => onBuyBooster(b.id)}
                      className={`h-10 rounded-xl px-3 text-xs font-semibold tabular-nums transition whitespace-nowrap ${
                        canAfford
                          ? 'bg-[#f59e0b] text-[#042a37] hover:bg-[#fbbf24]'
                          : 'bg-white/8 text-[#d8eef2]/40 cursor-not-allowed'
                      }`}
                    >
                      <span className="inline-flex items-center gap-1">
                        <Gem className="h-3 w-3" aria-hidden="true" />
                        {b.cost}
                      </span>
                    </button>
                  </div>
                </div>
              );
            })}

          {tab === 'skins' &&
            SKINS.map((skin) => {
              const unlocked = save.unlockedSkins.includes(skin.id);
              const equipped = save.equippedSkin === skin.id;
              const canAfford = save.shards >= skin.cost;

              return (
                <div key={skin.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-[#042430]">
                      <BirdPreview skin={skin} size={48} />
                    </div>
                    <div className="min-w-0">
                      <div className="font-semibold text-sm text-[#fdfaf5] truncate">{skin.name}</div>
                      <div className="text-xs text-[#d8eef2]/70 truncate">{skin.tagline}</div>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={!unlocked && !canAfford}
                    onClick={() => onBuyOrEquipSkin(skin.id)}
                    className={`h-10 shrink-0 rounded-xl px-3.5 text-xs font-semibold tabular-nums transition whitespace-nowrap ${
                      equipped
                        ? 'bg-[#10b981]/25 text-[#6ee7b7]'
                        : unlocked
                          ? 'bg-[#0b4a60] text-[#fdfaf5] hover:bg-[#0f5e7a]'
                          : canAfford
                            ? 'bg-[#f59e0b] text-[#042a37] hover:bg-[#fbbf24]'
                            : 'bg-white/8 text-[#d8eef2]/40 cursor-not-allowed'
                    }`}
                  >
                    {equipped ? (
                      <span className="inline-flex items-center gap-1">
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        Equipped
                      </span>
                    ) : unlocked ? (
                      'Equip'
                    ) : (
                      <span className="inline-flex items-center gap-1">
                        <Gem className="h-3 w-3" aria-hidden="true" />
                        {skin.cost}
                      </span>
                    )}
                  </button>
                </div>
              );
            })}

          {tab === 'trails' &&
            TRAILS.map((trail) => {
              const unlocked = save.unlockedTrails.includes(trail.id);
              const equipped = save.equippedTrail === trail.id;
              const canAfford = save.shards >= trail.cost;
              const previewBg =
                trail.colors.length >= 2
                  ? `linear-gradient(90deg, ${trail.colors.join(', ')})`
                  : 'linear-gradient(90deg, #fde68a, #f59e0b)';

              return (
                <div key={trail.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <div className="flex h-12 w-14 shrink-0 items-center justify-center rounded-xl bg-[#042430] px-2">
                      <span
                        className="h-3 w-full rounded-full"
                        style={{ background: previewBg }}
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="font-semibold text-sm text-[#fdfaf5] truncate">{trail.name}</div>
                      <div className="text-xs text-[#d8eef2]/70 truncate">{trail.tagline}</div>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={!unlocked && !canAfford}
                    onClick={() => onBuyOrEquipTrail(trail.id)}
                    className={`h-10 shrink-0 rounded-xl px-3.5 text-xs font-semibold tabular-nums transition whitespace-nowrap ${
                      equipped
                        ? 'bg-[#10b981]/25 text-[#6ee7b7]'
                        : unlocked
                          ? 'bg-[#0b4a60] text-[#fdfaf5] hover:bg-[#0f5e7a]'
                          : canAfford
                            ? 'bg-[#f59e0b] text-[#042a37] hover:bg-[#fbbf24]'
                            : 'bg-white/8 text-[#d8eef2]/40 cursor-not-allowed'
                    }`}
                  >
                    {equipped ? (
                      <span className="inline-flex items-center gap-1">
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        Equipped
                      </span>
                    ) : unlocked ? (
                      'Equip'
                    ) : (
                      <span className="inline-flex items-center gap-1">
                        <Gem className="h-3 w-3" aria-hidden="true" />
                        {trail.cost}
                      </span>
                    )}
                  </button>
                </div>
              );
            })}
        </div>
      </div>
    </div>
  );
};

/* ---------------- Levels / Sky Realms Sheet ---------------- */

interface LevelsSheetProps {
  save: PlayerSave;
  onClose: () => void;
  onSelectOrUnlockLevel: (level: number) => void;
}

export const LevelsSheet: React.FC<LevelsSheetProps> = ({
  save,
  onClose,
  onSelectOrUnlockLevel,
}) => (
  <div
    className="fixed inset-0 z-50 flex items-end justify-center bg-[#021922]/72 sm:items-center sm:p-4 backdrop-blur-sm"
    onClick={onClose}
  >
    <div
      className="w-full max-w-md rounded-t-3xl bg-[#073444] p-5 pb-safe shadow-2xl sm:rounded-2xl animate-sheet"
      onClick={(e) => e.stopPropagation()}
    >
      <div className="flex items-center justify-between border-b border-white/10 pb-3">
        <div>
          <h2 className="font-display text-xl font-bold text-[#fef3c7]">Sky Realms</h2>
          <p className="mt-0.5 text-xs text-[#d8eef2]/75 tabular-nums">
            Reach a level once or unlock early with shards ({save.shards.toLocaleString()} left)
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close levels"
          className="flex h-11 w-11 items-center justify-center rounded-xl text-[#d8eef2]/80 hover:bg-white/10 hover:text-white"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="mt-3 max-h-[60vh] space-y-2.5 overflow-y-auto pr-0.5">
        {BIOMES.map((b) => {
          const unlocked = save.unlockedLevels.includes(b.level);
          const selected = save.selectedStartLevel === b.level;
          const canAfford = save.shards >= b.unlockCost;

          return (
            <div
              key={b.level}
              className="flex items-center justify-between gap-3 rounded-xl bg-[#042430] p-3"
            >
              <div className="flex items-center gap-3 min-w-0 flex-1">
                <div
                  className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg font-display text-base font-extrabold text-[#fef3c7] shadow-inner"
                  style={{
                    background: `linear-gradient(180deg, ${b.skyTop} 0%, ${b.skyMid} 60%, ${b.skyHorizon} 100%)`,
                  }}
                >
                  {unlocked ? b.level : <Lock className="h-4 w-4 text-white/80" aria-hidden="true" />}
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-[#fdfaf5] truncate">
                    {b.level}. {b.name}
                  </div>
                  <div className="text-[11px] text-[#d8eef2]/70 tabular-nums truncate">
                    {b.minAltitude}m start · Bonus +{b.level * 5} shards
                  </div>
                </div>
              </div>

              <button
                type="button"
                disabled={!unlocked && !canAfford}
                onClick={() => onSelectOrUnlockLevel(b.level)}
                className={`h-10 shrink-0 rounded-xl px-3.5 text-xs font-semibold tabular-nums transition whitespace-nowrap ${
                  selected
                    ? 'bg-[#10b981]/25 text-[#6ee7b7]'
                    : unlocked
                      ? 'bg-[#0b4a60] text-[#fdfaf5] hover:bg-[#0f5e7a]'
                      : canAfford
                        ? 'bg-[#f59e0b] text-[#042a37] hover:bg-[#fbbf24]'
                        : 'bg-white/8 text-[#d8eef2]/40 cursor-not-allowed'
                }`}
              >
                {selected ? (
                  'Selected'
                ) : unlocked ? (
                  'Start Here'
                ) : (
                  <span className="inline-flex items-center gap-1">
                    <Gem className="h-3 w-3" aria-hidden="true" />
                    {b.unlockCost}
                  </span>
                )}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  </div>
);

/* ---------------- Missions Sheet ---------------- */

interface MissionsSheetProps {
  missions: MissionDef[];
  progressList: MissionProgress[];
  onClose: () => void;
  onClaim: (missionId: string) => void;
}

export const MissionsSheet: React.FC<MissionsSheetProps> = ({
  missions,
  progressList,
  onClose,
  onClaim,
}) => (
  <div
    className="fixed inset-0 z-50 flex items-end justify-center bg-[#021922]/72 sm:items-center sm:p-4 backdrop-blur-sm"
    onClick={onClose}
  >
    <div
      className="w-full max-w-md rounded-t-3xl bg-[#073444] p-5 pb-safe shadow-2xl sm:rounded-2xl animate-sheet"
      onClick={(e) => e.stopPropagation()}
    >
      <div className="flex items-center justify-between border-b border-white/10 pb-3">
        <div>
          <h2 className="font-display text-xl font-bold text-[#fef3c7]">Daily Goals</h2>
          <p className="mt-0.5 text-xs text-[#d8eef2]/70">Fresh rewards every day</p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close missions"
          className="flex h-11 w-11 items-center justify-center rounded-xl text-[#d8eef2]/80 hover:bg-white/10 hover:text-white"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="mt-3 space-y-3">
        {missions.map((def) => {
          const entry = progressList.find((p) => p.id === def.id) ?? {
            id: def.id,
            progress: 0,
            claimed: false,
          };
          const pct = Math.min(100, Math.round((entry.progress / def.target) * 100));
          const complete = entry.progress >= def.target;

          return (
            <div key={def.id} className="rounded-xl bg-[#042430] p-3.5">
              <div className="flex items-center justify-between gap-3">
                <span className="text-sm font-medium text-[#fdfaf5]">{def.title}</span>
                <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-[#fde047] tabular-nums">
                  <Gem className="h-3.5 w-3.5" aria-hidden="true" />+{def.reward}
                </span>
              </div>

              <div className="mt-2.5 flex items-center gap-3">
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-white/10">
                  <div
                    className="h-full rounded-full bg-[#34d399] transition-all duration-300"
                    style={{ width: `${pct}%` }}
                  />
                </div>
                {complete && !entry.claimed ? (
                  <button
                    type="button"
                    onClick={() => onClaim(def.id)}
                    className="h-8 shrink-0 rounded-lg bg-[#f59e0b] px-3 text-xs font-bold text-[#042a37] hover:bg-[#fbbf24]"
                  >
                    Claim
                  </button>
                ) : (
                  <span className="w-16 shrink-0 text-right text-xs font-medium text-[#d8eef2]/75 tabular-nums">
                    {entry.claimed ? 'Claimed' : `${Math.min(entry.progress, def.target)}/${def.target}`}
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  </div>
);

/* ---------------- Install & Google Play Packaging Sheet ---------------- */

interface PlayStoreSheetProps {
  onClose: () => void;
}

export const PlayStoreSheet: React.FC<PlayStoreSheetProps> = ({ onClose }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'error'>('idle');
  const [downloading, setDownloading] = useState<string | null>(null);
  const [downloadError, setDownloadError] = useState<string | null>(null);

  const triggerBlobDownload = async (url: string, filename: string) => {
    setDownloading(filename);
    setDownloadError(null);
    try {
      const res = await fetch(url, { cache: 'no-store' });
      if (!res.ok) throw new Error('Download failed');
      const blob = await res.blob();
      const objectUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = objectUrl;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1500);
    } catch {
      setDownloadError(`Could not save ${filename}. Open it directly from your app URL.`);
    } finally {
      setDownloading(null);
    }
  };

  const handleCopyOmid = async () => {
    try {
      const res = await fetch('/omid-service-fixed.js', { cache: 'no-store' });
      if (!res.ok) throw new Error('Failed to load script');
      const text = await res.text();
      await navigator.clipboard.writeText(text);
      setCopyState('copied');
      window.setTimeout(() => setCopyState('idle'), 2000);
    } catch {
      setCopyState('error');
      window.setTimeout(() => setCopyState('idle'), 2500);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#021922]/72 sm:items-center sm:p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-t-3xl bg-[#073444] p-5 pb-safe shadow-2xl sm:rounded-2xl animate-sheet"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <div>
            <h2 className="font-display text-xl font-bold text-[#fef3c7]">Install & Google Play</h2>
            <p className="mt-0.5 text-xs text-[#d8eef2]/70">
              Offline-ready app and Play Store package guide
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close install guide"
            className="flex h-11 w-11 items-center justify-center rounded-xl text-[#d8eef2]/80 hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 max-h-[65vh] space-y-4 overflow-y-auto text-sm text-[#d8eef2]/90">
          {!isInstalled && isInstallable && (
            <button
              type="button"
              onClick={() => void install()}
              className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#f59e0b] font-semibold text-[#042a37] transition hover:bg-[#fbbf24]"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              Install App on Device
            </button>
          )}

          {!isInstalled && isIOS && !isInstallable && (
            <div className="rounded-xl bg-[#042430] p-3.5 text-xs leading-relaxed">
              <p className="font-semibold text-[#fef3c7]">Install on iPhone or iPad</p>
              <p className="mt-1 text-[#d8eef2]/80">
                Tap Share in Safari, then choose Add to Home Screen to launch Suncrest Hop fullscreen offline.
              </p>
            </div>
          )}

          {isInstalled && (
            <div className="rounded-xl bg-[#042430] p-3.5 text-xs text-[#6ee7b7]">
              Suncrest Hop is installed and ready to play offline.
            </div>
          )}

          <button
            type="button"
            disabled={downloading === 'suncrest-hop-game.zip'}
            onClick={() => void triggerBlobDownload('/suncrest-hop-game.zip', 'suncrest-hop-game.zip')}
            className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#0b4a60] font-semibold text-[#fef3c7] transition hover:bg-[#0f5e7a] disabled:opacity-60"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            {downloading === 'suncrest-hop-game.zip'
              ? 'Preparing ZIP...'
              : 'Download Game Files (.zip)'}
          </button>

          {downloadError && (
            <p className="rounded-lg bg-[#7c2d12]/60 px-3 py-2 text-xs text-[#fed7aa]">
              {downloadError}
            </p>
          )}

          <div className="space-y-2 rounded-xl bg-[#042430] p-3.5 text-xs leading-relaxed">
            <p className="font-semibold text-[#fef3c7]">Publish to Google Play (AAB)</p>
            <p className="text-[#d8eef2]/80">1. Deploy this app over HTTPS using Publish.</p>
            <p className="text-[#d8eef2]/80">
              2. Paste the live URL into PWABuilder or run Bubblewrap CLI to generate a signed Android App Bundle (.aab).
            </p>
            <p className="text-[#d8eef2]/80">
              3. Replace the package name and SHA-256 fingerprint in{' '}
              <span className="font-mono text-[#fde68a]">.well-known/assetlinks.json</span> for fullscreen launch.
            </p>
          </div>

          <div className="flex items-center justify-between gap-2 border-t border-white/10 pt-3">
            <div className="text-xs text-[#d8eef2]/75 truncate">Repaired OMID script (v1.3.20)</div>
            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                onClick={() => void handleCopyOmid()}
                className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg bg-[#0b4a60] px-2.5 text-xs font-semibold text-[#fdfaf5] hover:bg-[#0f5e7a]"
              >
                {copyState === 'copied' ? (
                  <Check className="h-3.5 w-3.5 text-[#6ee7b7]" aria-hidden="true" />
                ) : (
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                {copyState === 'copied' ? 'Copied' : copyState === 'error' ? 'Failed' : 'Copy JS'}
              </button>
              <button
                type="button"
                disabled={downloading === 'omid-service-fixed.js'}
                onClick={() => void triggerBlobDownload('/omid-service-fixed.js', 'omid-service-fixed.js')}
                className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg bg-[#0b4a60] px-2.5 text-xs font-semibold text-[#fdfaf5] hover:bg-[#0f5e7a] disabled:opacity-60"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                {downloading === 'omid-service-fixed.js' ? 'Saving...' : 'Download'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ---------------- Offline Indicator ---------------- */

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div className="pointer-events-none fixed bottom-4 left-4 z-50 rounded-lg bg-[#b45309] px-3 py-1.5 text-xs font-medium text-[#fef3c7] shadow-lg">
      Offline mode · Progress saves locally
    </div>
  );
};
