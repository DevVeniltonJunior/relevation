import { expect, test } from '@playwright/test';
import { FINAL_MESSAGES, STORAGE_KEY, solveLevel, type Gender } from './support';

// Runs once per build: unknown, boy and girl.
test('completes all four levels by typing every answer and reaches the configured finale', async ({
  page,
}, testInfo) => {
  const gender = testInfo.project.metadata.gender as Gender;
  const title = await (async () => {
    await page.goto('./');
    return page.title();
  })();

  await page.getByRole('button', { name: 'Começar nossa aventura' }).click();
  await page.getByRole('button', { name: /Nível 1: Conhecendo o papai/ }).click();

  for (const levelId of [1, 2, 3, 4] as const) {
    await solveLevel(page, levelId);
    if (levelId < 4) await page.getByRole('button', { name: 'Ir para o próximo nível' }).click();
  }

  await page.getByRole('button', { name: 'Descobrir o grande segredo' }).click();

  if (gender === 'unknown') {
    await expect(page.getByRole('heading', { name: FINAL_MESSAGES.unknown })).toBeVisible();
    await expect(page.getByText('Em breve, vamos descobrir juntos!')).toBeVisible();
    await expect(page.getByText('A revelação será em:')).toHaveCount(0);
  } else {
    await expect(page.getByRole('heading', { name: 'Parabéns!' })).toBeVisible();
    await expect(page.getByText('A revelação será em:')).toBeVisible();
    // Nothing gender-specific exists in the DOM or the title before the reveal.
    expect(await page.content()).not.toMatch(/menin[oa]/i);
    expect(await page.title()).toBe(title);

    await expect(page.getByRole('heading', { name: FINAL_MESSAGES[gender] })).toBeVisible({
      timeout: 15_000,
    });
    await expect(page.getByRole('button', { name: 'Ver nossa jornada' })).toBeVisible({
      timeout: 6_000,
    });
  }

  expect(await page.title()).toBe(title);
  const saved = await page.evaluate((key) => localStorage.getItem(key), STORAGE_KEY);
  expect(saved).not.toMatch(/boy|girl|menin|gender/i);
});
