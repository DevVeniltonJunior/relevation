import { expect, test } from '@playwright/test';
import { openWithProgress, solvedProgress } from './support';

test('a locked level cannot be opened from the list or by URL', async ({ page }) => {
  await page.goto('./#/niveis');
  const level3 = page.getByRole('button', { name: /Nível 3: Nossa gravidez. Bloqueado/ });
  await expect(level3).toHaveAttribute('aria-disabled', 'true');
  // aria-disabled keeps the card focusable so it can explain why it is locked.
  await level3.click({ force: true });
  await expect(page.getByText(/Complete o nível anterior/)).toBeVisible();
  await expect(page.getByTestId('question-text')).toHaveCount(0);

  await page.goto('./#/nivel/3');
  await page.reload();
  await expect(page).toHaveURL(/#\/niveis\?aviso=locked$/);
  await expect(page.getByText(/Complete o nível anterior/)).toBeVisible();
});

test('the reveal cannot be reached before all 40 words are found', async ({ page }) => {
  await page.goto('./#/segredo');
  await page.reload();
  await expect(page).toHaveURL(/#\/niveis\?aviso=finale-locked$/);
  await expect(page.getByText(/depois que as 40 palavras/)).toBeVisible();

  await openWithProgress(page, solvedProgress([1, 2, 3]), '#/segredo');
  await expect(page.getByText(/depois que as 40 palavras/)).toBeVisible();
  await expect(page.getByText('Parabéns!')).toHaveCount(0);
});

test('completed levels stay available for review and the journey shows real progress', async ({
  page,
}) => {
  await openWithProgress(page, solvedProgress([1, 2, 3]), '#/niveis');
  await expect(
    page.getByRole('button', { name: /Nível 1: Conhecendo o papai. Concluído. 10 de 10/ }),
  ).toBeVisible();
  await expect(page.getByRole('button', { name: /Nível 4: Nosso bebê. Disponível/ })).toBeVisible();

  await page.getByRole('button', { name: /Nível 2/ }).click();
  await expect(page.getByText('10 de 10', { exact: true })).toBeVisible();

  await page.goto('./#/jornada');
  await expect(page.getByTestId('overall-percent')).toHaveText('75%');
  await expect(page.getByText('30 de 40 palavras descobertas')).toBeVisible();
});
