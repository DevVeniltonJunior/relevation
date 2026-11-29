import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { LevelId } from '@/domain/game/content';
import type { GameDefinition } from '@/domain/game/definition';
import { emptyProgress, hasAnyProgress } from '@/domain/game/progress';
import type { ProgressStore } from '@/lib/storage/persistence';
import { GameContext, type GameContextValue } from './game-context';

export function GameProvider({
  game,
  store,
  children,
}: {
  game: GameDefinition;
  store: ProgressStore;
  children: ReactNode;
}) {
  const [progress, setProgress] = useState(() => store.load());
  const loaded = useRef(true);

  useEffect(() => {
    // Skip the initial render: it only mirrors what was just loaded.
    if (loaded.current) {
      loaded.current = false;
      return;
    }
    store.save(progress);
  }, [progress, store]);

  const updateLevel = useCallback<GameContextValue['updateLevel']>((levelId, update) => {
    setProgress((current) => {
      const next = update(current.levels[levelId]);
      return next === current.levels[levelId]
        ? current
        : { ...current, levels: { ...current.levels, [levelId]: next } };
    });
  }, []);

  const setCurrentLevel = useCallback((levelId: LevelId) => {
    setProgress((current) =>
      current.currentLevelId === levelId ? current : { ...current, currentLevelId: levelId },
    );
  }, []);

  const markFinalRevealViewed = useCallback(() => {
    setProgress((current) =>
      current.finalRevealViewed ? current : { ...current, finalRevealViewed: true },
    );
  }, []);

  const restart = useCallback(() => {
    store.clear();
    setProgress(emptyProgress());
  }, [store]);

  const value = useMemo(
    () => ({
      game,
      progress,
      hasProgress: hasAnyProgress(progress),
      updateLevel,
      setCurrentLevel,
      markFinalRevealViewed,
      restart,
    }),
    [game, progress, updateLevel, setCurrentLevel, markFinalRevealViewed, restart],
  );

  return <GameContext.Provider value={value}>{children}</GameContext.Provider>;
}
