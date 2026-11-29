import { expect, test } from '@playwright/test';
import { wordOnBoard } from './support';
import { GAME } from './support';
import { getLevel } from '../src/domain/game/definition';

const firstCell = getLevel(GAME, 1).board.wordsById.get('papai-1')!.cells[0]!;

test('tapping a cell focuses the hidden input configured for mobile keyboards', async ({
  page,
}) => {
  await page.goto('./#/nivel/1');
  const input = page.getByTestId('crossword-input');
  await expect(input).not.toBeFocused();
  await expect(page.getByRole('button', { name: 'Abrir teclado' })).toBeVisible();

  await page.locator(`[data-cell="${firstCell}"]`).tap();
  await expect(input).toBeFocused();
  await expect(input).toHaveAttribute('autocapitalize', 'characters');
  await expect(input).toHaveAttribute('autocomplete', 'off');
  await expect(input).toHaveAttribute('inputmode', 'text');
  const fontSize = await input.evaluate((el) => getComputedStyle(el).fontSize);
  expect(parseFloat(fontSize)).toBeGreaterThanOrEqual(16);
});

test('accepts text from a virtual keyboard and deletes with backspace', async ({ page }) => {
  await page.goto('./#/nivel/1');
  await page.getByRole('button', { name: 'Abrir teclado' }).tap();
  const input = page.getByTestId('crossword-input');
  await expect(input).toBeFocused();

  // Virtual keyboards deliver composed text through input events, often with accents.
  for (const char of ['o', 'u', 't']) await page.keyboard.insertText(char);
  expect(await wordOnBoard(page, 1, 'papai-1')).toBe('OUT____');

  // A virtual backspace empties the field instead of sending a usable key code.
  await input.evaluate((el: HTMLInputElement) => {
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!;
    setter.call(el, '');
    el.dispatchEvent(new Event('input', { bubbles: true }));
  });
  expect(await wordOnBoard(page, 1, 'papai-1')).toBe('OU_____');

  for (const char of ['T', 'U', 'B', 'R', 'Ó']) await page.keyboard.insertText(char);
  await expect(page.getByText('1 de 10', { exact: true })).toBeVisible();
});

test('keeps the question card and active cell inside the viewport', async ({ page }) => {
  await page.goto('./#/nivel/1');
  await page.locator(`[data-cell="${firstCell}"]`).tap();
  const viewport = page.viewportSize()!;
  const question = await page.locator('section[aria-label="Pergunta atual"]').boundingBox();
  expect(question!.y + question!.height).toBeLessThanOrEqual(viewport.height + 1);
  const cell = await page.locator(`[data-cell="${firstCell}"]`).boundingBox();
  expect(cell!.y).toBeGreaterThanOrEqual(0);
  expect(cell!.y + cell!.height).toBeLessThanOrEqual(question!.y);
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
});
