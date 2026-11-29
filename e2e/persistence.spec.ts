import { expect, test } from '@playwright/test';
import { STORAGE_KEY, wordOnBoard } from './support';

test('keeps letters after refreshing in the middle of a level', async ({ page }) => {
  await page.goto('./#/nivel/1');
  await page.getByTestId('crossword-input').focus();
  await page.keyboard.type('OUT');
  expect(await wordOnBoard(page, 1, 'papai-1')).toBe('OUT____');

  await page.reload();
  expect(await wordOnBoard(page, 1, 'papai-1')).toBe('OUT____');
  await expect(page.getByTestId('question-text')).toHaveText('Em qual mês o papai nasceu?');
});

test('restores progress when the app is reopened', async ({ context, page }) => {
  await page.goto('./#/nivel/1');
  await page.getByTestId('crossword-input').focus();
  await page.keyboard.type('OUTUBRO');
  await expect(page.getByText('1 de 10', { exact: true })).toBeVisible();
  await page.close();

  const reopened = await context.newPage();
  await reopened.goto('./');
  await reopened.getByRole('button', { name: 'Continuar nossa aventura' }).click();
  await reopened
    .getByRole('button', { name: /Nível 1: Conhecendo o papai. Em andamento. 1 de 10/ })
    .click();
  expect(await wordOnBoard(reopened, 1, 'papai-1')).toBe('OUTUBRO');
});

test('ignores corrupted saved data and starts fresh', async ({ page }) => {
  await page.goto('./');
  await page.evaluate((key) => localStorage.setItem(key, '{broken'), STORAGE_KEY);
  await page.reload();
  await expect(page.getByRole('button', { name: 'Começar nossa aventura' })).toBeVisible();
});

test('restarting asks for confirmation', async ({ page }) => {
  await page.goto('./#/nivel/1');
  await page.getByTestId('crossword-input').focus();
  await page.keyboard.type('OUTUBRO');
  await page.goto('./');
  await page.getByRole('button', { name: 'Recomeçar a aventura' }).click();
  const dialog = page.getByRole('dialog', { name: 'Recomeçar a aventura?' });
  await dialog.getByRole('button', { name: 'Cancelar' }).click();
  await expect(page.getByRole('button', { name: 'Continuar nossa aventura' })).toBeVisible();

  await page.getByRole('button', { name: 'Recomeçar a aventura' }).click();
  await dialog.getByRole('button', { name: 'Sim, recomeçar' }).click();
  await expect(page.getByRole('button', { name: 'Começar nossa aventura' })).toBeVisible();
});
