import { createContext, useContext } from 'react';
import type { LevelId } from '@/domain/game/content';
import type { GameDefinition } from '@/domain/game/definition';
import type { GameProgress, LevelProgress } from '@/domain/game/progress';

export interface GameContextValue {
  game: GameDefinition;
  progress: GameProgress;
  hasProgress: boolean;
  updateLevel: (levelId: LevelId, update: (progress: LevelProgress) => LevelProgress) => void;
  setCurrentLevel: (levelId: LevelId) => void;
  markFinalRevealViewed: () => void;
  restart: () => void;
}

export const GameContext = createContext<GameContextValue | null>(null);

export function useGame(): GameContextValue {
  const context = useContext(GameContext);
  if (!context) throw new Error('useGame must be used inside <GameProvider>');
  return context;
}
