import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from '@/app/App';
import type { BabyGender } from '@/config/environment';
import { GAME } from '@/config/game';
import type { CellKey } from '@/domain/crossword/types';
import type { LevelId } from '@/domain/game/content';
import { getLevel } from '@/domain/game/definition';
import type { GameProgress } from '@/domain/game/progress';
import { createProgressStore, serializeProgress, STORAGE_KEY } from '@/lib/storage/persistence';
import { memoryStorage } from './memory-storage';

interface RenderOptions {
  hash?: string;
  progress?: GameProgress;
  gender?: BabyGender;
  storage?: Storage;
}

export function renderApp({
  hash = '#/',
  progress,
  gender = 'unknown',
  storage,
}: RenderOptions = {}) {
  window.history.replaceState(null, '', `/${hash}`);
  const backing =
    storage ?? memoryStorage(progress ? { [STORAGE_KEY]: serializeProgress(GAME, progress) } : {});
  const user = userEvent.setup();
  const result = render(
    <App game={GAME} store={createProgressStore(GAME, backing)} gender={gender} />,
  );
  return { ...result, user, storage: backing };
}

export function cellElement(container: HTMLElement, key: CellKey): HTMLElement {
  const element = container.querySelector<HTMLElement>(`[data-cell="${key}"]`);
  if (!element) throw new Error(`Cell ${key} not rendered`);
  return element;
}

/** Letters currently shown in the cells of a word, with "_" for empty cells. */
export function wordOnBoard(container: HTMLElement, levelId: LevelId, wordId: string): string {
  const word = getLevel(GAME, levelId).board.wordsById.get(wordId)!;
  return word.cells
    .map(
      (key) => cellElement(container, key).querySelector('span:not(.absolute)')?.textContent || '_',
    )
    .join('');
}

export function crosswordInput(): HTMLInputElement {
  return screen.getByTestId('crossword-input') as HTMLInputElement;
}
