import { expect, test } from '@playwright/test';
import {
  FINAL_MESSAGES,
  goToQuestion,
  openWithProgress,
  solveLevel,
  solvedProgress,
  wordOnBoard,
} from './support';

test('completes the whole game using only hints', async ({ page }) => {
  // Every letter is revealed through its own hint dialog, so this playthrough is long.
  test.setTimeout(900_000);
  await page.goto('./');
  await page.getByRole('button', { name: 'Começar nossa aventura' }).click();
  await page.getByRole('button', { name: /Nível 1/ }).click();

  for (const levelId of [1, 2, 3, 4] as const) {
    await solveLevel(page, levelId, { hints: true });
    if (levelId < 4) await page.getByRole('button', { name: 'Ir para o próximo nível' }).click();
  }
  await page.getByRole('button', { name: 'Descobrir o grande segredo' }).click();
  await expect(page.getByRole('heading', { name: FINAL_MESSAGES.unknown })).toBeVisible();
});

test('the first hint for the dream car reveals 1998', async ({ page }) => {
  await page.goto('./#/nivel/1');
  await goToQuestion(page, 1, 'papai-10');
  await page.getByRole('button', { name: 'Dica' }).click();
  await expect(page.getByRole('dialog').getByText(/esportivo japonês da Honda/)).toBeVisible();
  expect(await wordOnBoard(page, 1, 'papai-10')).toBe('__________1998');
});

test('the first hint for the favourite food reveals DE FRANGO', async ({ page }) => {
  await openWithProgress(page, solvedProgress([1]), '#/nivel/2');
  await goToQuestion(page, 2, 'mamae-4');
  await page.getByRole('button', { name: 'Dica' }).click();
  await expect(page.getByRole('dialog').getByText(/frango e batata palha/)).toBeVisible();
  expect(await wordOnBoard(page, 2, 'mamae-4')).toBe('________DEFRANGO');
});

test('the first hint for the profession reveals TÉCNICA DE', async ({ page }) => {
  await openWithProgress(page, solvedProgress([1]), '#/nivel/2');
  await goToQuestion(page, 2, 'mamae-6');
  await page.getByRole('button', { name: 'Dica' }).click();
  await expect(page.getByRole('dialog').getByText(/cuidado e à saúde/)).toBeVisible();
  expect(await wordOnBoard(page, 2, 'mamae-6')).toBe('TECNICADE__________');
});

test('the trick question accepts AMOR', async ({ page }) => {
  await openWithProgress(page, solvedProgress([1, 2]), '#/nivel/3');
  await goToQuestion(page, 3, 'gravidez-7');
  await page.getByTestId('crossword-input').focus();
  await page.keyboard.type('amor');
  expect(await wordOnBoard(page, 3, 'gravidez-7')).toBe('AMOR');
  await expect(page.getByText('1 de 10', { exact: true })).toBeVisible();
});
