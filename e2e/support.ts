import { expect, type Page } from '@playwright/test';
import { GAME } from '../src/config/game';
import type { CellKey } from '../src/domain/crossword/types';
import type { LevelId } from '../src/domain/game/content';
import { getLevel } from '../src/domain/game/definition';
import { emptyProgress, type GameProgress } from '../src/domain/game/progress';
import { serializeProgress, STORAGE_KEY } from '../src/lib/storage/persistence';

export { GAME, STORAGE_KEY };

/** Progress where the given levels are fully solved, as the app would save it. */
export function solvedProgress(levelIds: readonly LevelId[]): GameProgress {
  const progress = emptyProgress();
  for (const id of levelIds) {
    const entries: Partial<Record<CellKey, string>> = {};
    for (const cell of getLevel(GAME, id).board.cells.values()) entries[cell.key] = cell.solution;
    progress.levels[id] = { entries, revealed: [], hinted: [], selectedWordId: null };
  }
  return progress;
}

/** Seeds saved progress before the app boots, then opens `hash`. */
export async function openWithProgress(
  page: Page,
  progress: GameProgress,
  hash = '#/',
  site = './',
): Promise<void> {
  await page.goto(site);
  // replaceState avoids a hashchange, so the running app cannot redirect before the reload.
  await page.evaluate(
    ([key, value, target]) => {
      localStorage.setItem(key!, value!);
      history.replaceState(null, '', target);
    },
    [STORAGE_KEY, serializeProgress(GAME, progress), hash],
  );
  await page.reload();
}

export function questionText(page: Page) {
  return page.getByTestId('question-text');
}

export async function goToQuestion(page: Page, levelId: LevelId, wordId: string): Promise<void> {
  const question = getLevel(GAME, levelId).words.get(wordId)!.question.question;
  // The input's accessible name follows the selection immediately, unlike the
  // animated question card, so it is the reliable source of the active clue.
  const input = page.getByTestId('crossword-input');
  for (let i = 0; i < 10; i++) {
    if ((await input.getAttribute('aria-label'))?.includes(question)) break;
    await page.getByRole('button', { name: 'Próxima pergunta' }).click();
  }
  await expect(input).toHaveAttribute('aria-label', new RegExp(escapeRegExp(question)));
  await expect(questionText(page)).toHaveText(question);
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export async function wordOnBoard(page: Page, levelId: LevelId, wordId: string): Promise<string> {
  const word = getLevel(GAME, levelId).board.wordsById.get(wordId)!;
  await page.locator(`[data-cell="${word.cells[0]}"]`).waitFor();
  const letters = await page.evaluate(
    (keys) =>
      keys.map(
        (key) =>
          document.querySelector(`[data-cell="${key}"] > span:not(.absolute)`)?.textContent || '_',
      ),
    word.cells as string[],
  );
  return letters.join('');
}

/**
 * Solves a level from an empty board, either by typing every answer or by
 * using only hints. Cells shared with already-solved words are skipped,
 * exactly like a player's cursor does.
 */
export async function solveLevel(
  page: Page,
  levelId: LevelId,
  { hints = false } = {},
): Promise<void> {
  const level = getLevel(GAME, levelId);
  const filled = new Set<CellKey>();
  const input = page.getByTestId('crossword-input');

  for (const wordId of level.wordIds) {
    const word = level.board.wordsById.get(wordId)!;
    await goToQuestion(page, levelId, wordId);

    if (hints) {
      // Each request reveals one letter and closes the dialog; the first one also
      // fills any special segment, so those cells need no request of their own.
      const unresolved = word.cells.filter((key) => !filled.has(key));
      const segment = new Set(level.words.get(wordId)!.autoRevealCells);
      const requests = unresolved.filter((key) => !segment.has(key)).length;
      const dialog = page.getByRole('dialog', { name: 'Dica' });
      for (let i = 0; i < requests; i++) {
        await page.getByRole('button', { name: 'Dica' }).click();
        await expect(dialog.getByText(level.words.get(wordId)!.question.hint)).toBeVisible();
        await dialog.getByRole('button', { name: 'Revelar uma letra' }).click();
        await expect(dialog).toBeHidden();
      }
      if (requests === 0 && unresolved.length > 0) {
        // The segment alone completes the word: just opening the hint is enough.
        await page.getByRole('button', { name: 'Dica' }).click();
        await dialog.getByRole('button', { name: 'Fechar' }).click();
      }
    } else {
      const missing = word.cells
        .filter((key) => !filled.has(key))
        .map((key) => level.board.cells.get(key)!.solution);
      await input.focus();
      await page.keyboard.type(missing.join(''));
    }

    word.cells.forEach((key) => filled.add(key));
    if (wordId !== level.wordIds.at(-1)) {
      await expect(page.locator(`[data-cell="${word.cells[0]}"]`)).toHaveAttribute(
        'data-state',
        'solved',
      );
    }
  }
  await expect(page.getByRole('heading', { name: 'Nível concluído!' })).toBeVisible({
    timeout: 10_000,
  });
}

export const FINAL_MESSAGES = {
  unknown: 'O grande segredo ainda está guardado!',
  boy: 'É um menino!',
  girl: 'É uma menina!',
} as const;

export type Gender = keyof typeof FINAL_MESSAGES;
