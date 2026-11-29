import { expect, test, type Page } from '@playwright/test';
import { E2E_SERVERS } from '../playwright.config';
import type { LevelId } from '../src/domain/game/content';
import { goToQuestion, openWithProgress, solvedProgress } from './support';

const OUT = 'docs/screenshots';

async function shot(page: Page, name: string, settle = 1200) {
  await page.waitForTimeout(settle);
  await page.screenshot({ path: `${OUT}/${name}-${test.info().project.name}.png` });
}

test('captures every screen', async ({ page }) => {
  test.setTimeout(180_000);

  await page.goto(E2E_SERVERS.unknown);
  await shot(page, '01-welcome');

  await openWithProgress(page, solvedProgress([1]), '#/niveis', E2E_SERVERS.unknown);
  await shot(page, '02-levels');

  // Level 1 is shown completed (review mode); the others empty, as when first opened.
  for (const levelId of [1, 2, 3, 4] as const) {
    const solved: LevelId[] =
      levelId === 1 ? [1] : [1, 2, 3].filter((id): id is LevelId => id < levelId);
    await openWithProgress(page, solvedProgress(solved), `#/nivel/${levelId}`, E2E_SERVERS.unknown);
    await shot(page, `03-board-level-${levelId}`);
  }

  await openWithProgress(page, solvedProgress([]), '#/nivel/1', E2E_SERVERS.unknown);
  await page.getByTestId('crossword-input').focus();
  await page.keyboard.type('OUTUBRO');
  await page.waitForTimeout(400);
  await shot(page, '04-correct-word', 300);
  await page.keyboard.type('VOLANTX');
  await shot(page, '05-incorrect-word', 250);

  await goToQuestion(page, 1, 'papai-10');
  await page.getByRole('button', { name: 'Dica' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await shot(page, '06-hint-dialog', 600);

  await openWithProgress(page, solvedProgress([1]), '#/nivel/1/concluido', E2E_SERVERS.unknown);
  await shot(page, '07-level-complete', 2200);

  await openWithProgress(page, solvedProgress([1, 2, 3]), '#/jornada', E2E_SERVERS.unknown);
  await shot(page, '08-journey', 1400);

  await openWithProgress(page, solvedProgress([1, 2, 3, 4]), '#/segredo', E2E_SERVERS.unknown);
  await shot(page, '09-secret-kept', 1600);

  await openWithProgress(page, solvedProgress([1, 2, 3, 4]), '#/segredo', E2E_SERVERS.boy);
  await expect(page.getByRole('timer')).toHaveText('3', { timeout: 10_000 });
  await shot(page, '10-countdown', 300);
  await expect(page.getByRole('heading', { name: 'É um menino!' })).toBeVisible({
    timeout: 10_000,
  });
  await shot(page, '11-reveal-boy', 1800);
  await shot(page, '12-reveal-boy-settled', 3500);

  await openWithProgress(
    page,
    { ...solvedProgress([1, 2, 3, 4]), finalRevealViewed: true },
    '#/segredo',
    E2E_SERVERS.girl,
  );
  await shot(page, '13-reveal-girl', 1800);
});
