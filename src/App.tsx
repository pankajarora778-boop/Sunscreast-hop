import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { GameCanvas } from './components/GameCanvas';
import {
  ActiveHud,
  GameOverModal,
  LevelsSheet,
  MissionsSheet,
  OfflineIndicator,
  PauseModal,
  PlayStoreSheet,
  ShopSheet,
  TitleOverlay,
} from './components/Overlays';
import { SoundEngine } from './game/audio';
import {
  BIOMES,
  BOOSTERS,
  loadPlayerSave,
  pickDailyMissions,
  savePlayerSave,
  SKINS,
  TRAILS,
  UPGRADES,
} from './game/data';
import type { EngineLoadout, SuncrestEngine } from './game/engine';
import type {
  BoosterId,
  GameState,
  HudSnapshot,
  MissionProgress,
  PlayerSave,
  RunSummary,
  UpgradeId,
} from './game/types';

type ActiveSheet = 'none' | 'shop' | 'levels' | 'missions' | 'playstore';

const INITIAL_HUD: HudSnapshot = {
  score: 0,
  altitude: 0,
  runShards: 0,
  combo: 0,
  dashCharges: 2,
  maxDashCharges: 2,
  dashRechargeRatio: 1,
  boostTimer: 0,
  hasShield: false,
  activePowerUps: [],
  biomeName: 'Dawn Terraces',
  levelNumber: 1,
  bestScore: 0,
};

export default function App() {
  const sound = useMemo(() => new SoundEngine(), []);
  const engineRef = useRef<SuncrestEngine | null>(null);

  const [save, setSave] = useState<PlayerSave>(() => {
    const loaded = loadPlayerSave();
    sound.setMuted(loaded.muted);
    return loaded;
  });

  const [armedBoosters, setArmedBoosters] = useState<Record<BoosterId, boolean>>({
    startShield: false,
    startMagnet: false,
    headstart: false,
  });

  const [gameState, setGameState] = useState<GameState>('TITLE_MENU');
  const [hud, setHud] = useState<HudSnapshot>({ ...INITIAL_HUD, bestScore: save.bestScore });
  const [summary, setSummary] = useState<RunSummary | null>(null);
  const [sheet, setSheet] = useState<ActiveSheet>('none');
  const [showHint, setShowHint] = useState(true);

  const dailyMissions = useMemo(() => pickDailyMissions(save.missionsDay), [save.missionsDay]);

  const loadout: EngineLoadout = useMemo(
    () => ({
      skinId: save.equippedSkin,
      trailId: save.equippedTrail,
      upgrades: save.upgrades,
      startLevel: save.selectedStartLevel,
    }),
    [save.equippedSkin, save.equippedTrail, save.selectedStartLevel, save.upgrades]
  );

  const updateSave = useCallback((updater: (prev: PlayerSave) => PlayerSave) => {
    setSave((prev) => {
      const next = updater(prev);
      savePlayerSave(next);
      return next;
    });
  }, []);

  const claimableMissions = useMemo(() => {
    return dailyMissions.filter((def) => {
      const prog = save.missions.find((m) => m.id === def.id);
      return prog && !prog.claimed && prog.progress >= def.target;
    }).length;
  }, [dailyMissions, save.missions]);

  const armedBoostersCount = useMemo(
    () =>
      (Object.keys(armedBoosters) as BoosterId[]).filter(
        (id) => armedBoosters[id] && (save.boosters[id] ?? 0) > 0
      ).length,
    [armedBoosters, save.boosters]
  );

  const handleEngineReady = useCallback((engine: SuncrestEngine | null) => {
    engineRef.current = engine;
  }, []);

  const handleStartPlay = useCallback(() => {
    // Consume any armed boosters that the player actually owns.
    const toUse: Record<BoosterId, boolean> = {
      startShield: armedBoosters.startShield && save.boosters.startShield > 0,
      startMagnet: armedBoosters.startMagnet && save.boosters.startMagnet > 0,
      headstart: armedBoosters.headstart && save.boosters.headstart > 0,
    };

    if (toUse.startShield || toUse.startMagnet || toUse.headstart) {
      updateSave((prev) => ({
        ...prev,
        boosters: {
          startShield: Math.max(0, prev.boosters.startShield - (toUse.startShield ? 1 : 0)),
          startMagnet: Math.max(0, prev.boosters.startMagnet - (toUse.startMagnet ? 1 : 0)),
          headstart: Math.max(0, prev.boosters.headstart - (toUse.headstart ? 1 : 0)),
        },
      }));
      setArmedBoosters({ startShield: false, startMagnet: false, headstart: false });
    }

    setSheet('none');
    setSummary(null);
    setShowHint(true);
    setGameState('PLAYING');
    engineRef.current?.startNewRun(toUse);
  }, [armedBoosters, save.boosters, updateSave]);

  const handleRevive = useCallback(() => {
    if (!summary || !summary.canRevive || save.shards < summary.reviveCost) return;
    updateSave((prev) => ({
      ...prev,
      shards: Math.max(0, prev.shards - summary.reviveCost),
    }));
    setSummary(null);
    setGameState('PLAYING');
    engineRef.current?.reviveRun();
  }, [save.shards, summary, updateSave]);

  const handleTogglePause = useCallback(() => {
    if (!engineRef.current) return;
    sound.click();
    const next = engineRef.current.togglePause();
    setGameState(next);
  }, [sound]);

  const handleReturnHome = useCallback(() => {
    sound.click();
    setSummary(null);
    setSheet('none');
    setGameState('TITLE_MENU');
    engineRef.current?.returnToTitle();
  }, [sound]);

  const handleToggleMute = useCallback(() => {
    updateSave((prev) => {
      const nextMuted = !prev.muted;
      sound.setMuted(nextMuted);
      if (!nextMuted) {
        sound.unlock();
        sound.click();
      }
      return { ...prev, muted: nextMuted };
    });
  }, [sound, updateSave]);

  const handleDash = useCallback(() => {
    engineRef.current?.triggerDash();
  }, []);

  const handleLevelReached = useCallback(
    (level: number) => {
      updateSave((prev) => {
        if (prev.unlockedLevels.includes(level)) return prev;
        return {
          ...prev,
          unlockedLevels: [...prev.unlockedLevels, level].sort((a, b) => a - b),
        };
      });
    },
    [updateSave]
  );

  const handleGameOver = useCallback(
    (run: RunSummary) => {
      setSummary(run);
      setGameState('GAME_OVER');
      updateSave((prev) => {
        const updatedMissions: MissionProgress[] = dailyMissions.map((def) => {
          const existing = prev.missions.find((m) => m.id === def.id) ?? {
            id: def.id,
            progress: 0,
            claimed: false,
          };
          if (existing.claimed) return existing;

          let nextProgress = existing.progress;
          if (def.metric === 'altitude') {
            nextProgress = Math.max(nextProgress, run.altitude);
          } else if (def.metric === 'score') {
            nextProgress = Math.max(nextProgress, run.score);
          } else if (def.metric === 'shards') {
            nextProgress = Math.min(def.target, nextProgress + run.shardsEarned);
          } else if (def.metric === 'rings') {
            nextProgress = Math.min(def.target, nextProgress + run.ringsPassed);
          } else if (def.metric === 'stomps') {
            nextProgress = Math.min(def.target, nextProgress + run.stomps);
          } else if (def.metric === 'powerups') {
            nextProgress = Math.min(def.target, nextProgress + run.powerUpsCollected);
          }

          return { ...existing, progress: nextProgress };
        });

        return {
          ...prev,
          bestScore: Math.max(prev.bestScore, run.score),
          bestAltitude: Math.max(prev.bestAltitude, run.altitude),
          shards: prev.shards + run.shardsEarned,
          totalRuns: prev.totalRuns + 1,
          missions: updatedMissions,
        };
      });
    },
    [dailyMissions, updateSave]
  );

  const handleBuyOrEquipSkin = useCallback(
    (skinId: string) => {
      const skin = SKINS.find((s) => s.id === skinId);
      if (!skin) return;
      sound.unlock();
      updateSave((prev) => {
        if (prev.unlockedSkins.includes(skinId)) {
          sound.click();
          return { ...prev, equippedSkin: skinId };
        }
        if (prev.shards < skin.cost) return prev;
        sound.milestone();
        return {
          ...prev,
          shards: prev.shards - skin.cost,
          unlockedSkins: [...prev.unlockedSkins, skinId],
          equippedSkin: skinId,
        };
      });
    },
    [sound, updateSave]
  );

  const handleBuyOrEquipTrail = useCallback(
    (trailId: string) => {
      const trail = TRAILS.find((t) => t.id === trailId);
      if (!trail) return;
      sound.unlock();
      updateSave((prev) => {
        if (prev.unlockedTrails.includes(trailId)) {
          sound.click();
          return { ...prev, equippedTrail: trailId };
        }
        if (prev.shards < trail.cost) return prev;
        sound.milestone();
        return {
          ...prev,
          shards: prev.shards - trail.cost,
          unlockedTrails: [...prev.unlockedTrails, trailId],
          equippedTrail: trailId,
        };
      });
    },
    [sound, updateSave]
  );

  const handleBuyUpgrade = useCallback(
    (upgradeId: UpgradeId) => {
      const def = UPGRADES.find((u) => u.id === upgradeId);
      if (!def) return;
      sound.unlock();
      updateSave((prev) => {
        const curLevel = prev.upgrades[upgradeId] ?? 0;
        if (curLevel >= def.maxLevel) return prev;
        const cost = def.costs[curLevel];
        if (prev.shards < cost) return prev;
        sound.milestone();
        return {
          ...prev,
          shards: prev.shards - cost,
          upgrades: { ...prev.upgrades, [upgradeId]: curLevel + 1 },
        };
      });
    },
    [sound, updateSave]
  );

  const handleBuyBooster = useCallback(
    (boosterId: BoosterId) => {
      const def = BOOSTERS.find((b) => b.id === boosterId);
      if (!def) return;
      sound.unlock();
      updateSave((prev) => {
        if (prev.shards < def.cost) return prev;
        sound.click();
        return {
          ...prev,
          shards: prev.shards - def.cost,
          boosters: { ...prev.boosters, [boosterId]: (prev.boosters[boosterId] ?? 0) + 1 },
        };
      });
      setArmedBoosters((prev) => ({ ...prev, [boosterId]: true }));
    },
    [sound, updateSave]
  );

  const handleToggleArmBooster = useCallback(
    (boosterId: BoosterId) => {
      sound.unlock();
      sound.click();
      setArmedBoosters((prev) => ({ ...prev, [boosterId]: !prev[boosterId] }));
    },
    [sound]
  );

  const handleSelectOrUnlockLevel = useCallback(
    (level: number) => {
      const biome = BIOMES.find((b) => b.level === level);
      if (!biome) return;
      sound.unlock();
      updateSave((prev) => {
        if (prev.unlockedLevels.includes(level)) {
          sound.click();
          return { ...prev, selectedStartLevel: level };
        }
        if (prev.shards < biome.unlockCost) return prev;
        sound.milestone();
        return {
          ...prev,
          shards: prev.shards - biome.unlockCost,
          unlockedLevels: [...prev.unlockedLevels, level].sort((a, b) => a - b),
          selectedStartLevel: level,
        };
      });
    },
    [sound, updateSave]
  );

  const handleClaimMission = useCallback(
    (missionId: string) => {
      const def = dailyMissions.find((m) => m.id === missionId);
      if (!def) return;
      sound.unlock();
      sound.milestone();
      updateSave((prev) => {
        const entry = prev.missions.find((m) => m.id === missionId);
        if (!entry || entry.claimed || entry.progress < def.target) return prev;
        return {
          ...prev,
          shards: prev.shards + def.reward,
          missions: prev.missions.map((m) =>
            m.id === missionId ? { ...m, claimed: true } : m
          ),
        };
      });
    },
    [dailyMissions, sound, updateSave]
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (sheet !== 'none') setSheet('none');
        else if (gameState === 'PLAYING' || gameState === 'PAUSED') handleTogglePause();
      } else if ((e.key === 'p' || e.key === 'P') && (gameState === 'PLAYING' || gameState === 'PAUSED')) {
        handleTogglePause();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [gameState, handleTogglePause, sheet]);

  const callbacks = useMemo(
    () => ({
      onHudUpdate: (snapshot: HudSnapshot) => setHud(snapshot),
      onGameOver: handleGameOver,
      onLevelReached: handleLevelReached,
      onFirstMove: () => setShowHint(false),
    }),
    [handleGameOver, handleLevelReached]
  );

  return (
    <main className="relative h-dvh w-full overflow-hidden bg-[#064559]">
      <GameCanvas
        sound={sound}
        loadout={loadout}
        bestScore={save.bestScore}
        bestAltitude={save.bestAltitude}
        callbacks={callbacks}
        onEngineReady={handleEngineReady}
      />

      {gameState === 'TITLE_MENU' && (
        <TitleOverlay
          save={save}
          claimableMissions={claimableMissions}
          armedBoostersCount={armedBoostersCount}
          onPlay={handleStartPlay}
          onOpenShop={() => {
            sound.unlock();
            sound.click();
            setSheet('shop');
          }}
          onOpenLevels={() => {
            sound.unlock();
            sound.click();
            setSheet('levels');
          }}
          onOpenMissions={() => {
            sound.unlock();
            sound.click();
            setSheet('missions');
          }}
          onOpenPlayStore={() => {
            sound.unlock();
            sound.click();
            setSheet('playstore');
          }}
          onToggleMute={handleToggleMute}
        />
      )}

      {gameState === 'PLAYING' && (
        <ActiveHud
          hud={hud}
          muted={save.muted}
          showHint={showHint}
          onToggleMute={handleToggleMute}
          onPause={handleTogglePause}
          onDash={handleDash}
        />
      )}

      {gameState === 'PAUSED' && (
        <PauseModal
          onResume={handleTogglePause}
          onRestart={handleStartPlay}
          onHome={handleReturnHome}
        />
      )}

      {gameState === 'GAME_OVER' && summary && (
        <GameOverModal
          summary={summary}
          bestScore={save.bestScore}
          totalShards={save.shards}
          onRevive={handleRevive}
          onPlayAgain={handleStartPlay}
          onOpenShop={() => {
            sound.click();
            setSheet('shop');
          }}
          onOpenLevels={() => {
            sound.click();
            setSheet('levels');
          }}
          onHome={handleReturnHome}
        />
      )}

      {sheet === 'shop' && (
        <ShopSheet
          save={save}
          armedBoosters={armedBoosters}
          onClose={() => setSheet('none')}
          onBuyOrEquipSkin={handleBuyOrEquipSkin}
          onBuyOrEquipTrail={handleBuyOrEquipTrail}
          onBuyUpgrade={handleBuyUpgrade}
          onBuyBooster={handleBuyBooster}
          onToggleArmBooster={handleToggleArmBooster}
        />
      )}

      {sheet === 'levels' && (
        <LevelsSheet
          save={save}
          onClose={() => setSheet('none')}
          onSelectOrUnlockLevel={handleSelectOrUnlockLevel}
        />
      )}

      {sheet === 'missions' && (
        <MissionsSheet
          missions={dailyMissions}
          progressList={save.missions}
          onClose={() => setSheet('none')}
          onClaim={handleClaimMission}
        />
      )}

      {sheet === 'playstore' && <PlayStoreSheet onClose={() => setSheet('none')} />}

      <OfflineIndicator />
    </main>
  );
}
