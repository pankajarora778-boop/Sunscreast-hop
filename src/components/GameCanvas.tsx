import React, { useEffect, useRef } from 'react';
import { SoundEngine } from '../game/audio';
import { SuncrestEngine, type EngineCallbacks, type EngineLoadout } from '../game/engine';

interface GameCanvasProps {
  sound: SoundEngine;
  loadout: EngineLoadout;
  bestScore: number;
  bestAltitude: number;
  callbacks: EngineCallbacks;
  onEngineReady: (engine: SuncrestEngine | null) => void;
}

export const GameCanvas: React.FC<GameCanvasProps> = ({
  sound,
  loadout,
  bestScore,
  bestAltitude,
  callbacks,
  onEngineReady,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<SuncrestEngine | null>(null);
  const callbacksRef = useRef(callbacks);
  callbacksRef.current = callbacks;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const engine = new SuncrestEngine(
      canvas,
      {
        onHudUpdate: (s) => callbacksRef.current.onHudUpdate(s),
        onGameOver: (sum) => callbacksRef.current.onGameOver(sum),
        onLevelReached: (lvl) => callbacksRef.current.onLevelReached(lvl),
        onFirstMove: () => callbacksRef.current.onFirstMove?.(),
      },
      sound
    );
    engine.setLoadout(loadout);
    engine.setRecords(bestScore, bestAltitude);
    engineRef.current = engine;
    onEngineReady(engine);

    return () => {
      engine.destroy();
      engineRef.current = null;
      onEngineReady(null);
    };
    // Mount engine once; loadout/records sync in effects below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sound]);

  useEffect(() => {
    engineRef.current?.setLoadout(loadout);
  }, [loadout]);

  useEffect(() => {
    engineRef.current?.setRecords(bestScore, bestAltitude);
  }, [bestScore, bestAltitude]);

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 h-full w-full block cursor-grab active:cursor-grabbing"
      aria-label="Suncrest Hop game canvas"
    />
  );
};
