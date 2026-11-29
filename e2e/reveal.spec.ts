import { expect, test } from '@playwright/test';
import { E2E_SERVERS } from '../playwright.config';
import { getLevel } from '../src/domain/game/definition';
import {
  FINAL_MESSAGES,
  GAME,
  STORAGE_KEY,
  openWithProgress,
  solvedProgress,
  type Gender,
} from './support';

test('progress completed on the unknown deployment unlocks the reveal after the gender is configured', async ({
  page,
}, testInfo) => {
  const gender = testInfo.project.metadata.gender as Exclude<Gender, 'unknown'>;

  // 1. A player finishes the game while the gender is still unknown.
  await openWithProgress(page, solvedProgress([1, 2, 3, 4]), '#/segredo', E2E_SERVERS.unknown);
  await expect(page.getByRole('heading', { name: FINAL_MESSAGES.unknown })).toBeVisible();
  const saved = await page.evaluate((key) => localStorage.getItem(key), STORAGE_KEY);

  // 2. The site is redeployed with the gender; the same browser storage carries over.
  await page.goto('./');
  await page.evaluate(([key, value]) => localStorage.setItem(key!, value!), [STORAGE_KEY, saved!]);
  await page.reload();
  await page.getByRole('button', { name: 'Continuar nossa aventura' }).click();
  await page.getByRole('button', { name: 'Descobrir o grande segredo' }).click();

  await expect(page.getByText('A revelação será em:')).toBeVisible();
  await expect(page.getByRole('heading', { name: FINAL_MESSAGES[gender] })).toBeVisible({
    timeout: 15_000,
  });
});

test('returning players see the reveal again without replaying the game', async ({
  page,
}, testInfo) => {
  const gender = testInfo.project.metadata.gender as Exclude<Gender, 'unknown'>;
  await openWithProgress(
    page,
    { ...solvedProgress([1, 2, 3, 4]), finalRevealViewed: true },
    '#/segredo',
  );
  await expect(page.getByRole('heading', { name: FINAL_MESSAGES[gender] })).toBeVisible();
  await page.getByRole('button', { name: 'Assistir à revelação de novo' }).click();
  await expect(page.getByText('A revelação será em:')).toBeVisible();
  await expect(page.getByRole('heading', { name: FINAL_MESSAGES[gender] })).toBeVisible({
    timeout: 15_000,
  });
});

test.describe('reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });

  test('keeps the countdown and reveal understandable without motion', async ({
    page,
  }, testInfo) => {
    const gender = testInfo.project.metadata.gender as Exclude<Gender, 'unknown'>;
    await openWithProgress(page, solvedProgress([1, 2, 3, 4]), '#/segredo');
    await expect(page.getByText('A revelação será em:')).toBeVisible();
    await expect(page.getByRole('timer')).toHaveText('5', { timeout: 5_000 });
    await expect(page.getByRole('heading', { name: FINAL_MESSAGES[gender] })).toBeVisible({
      timeout: 15_000,
    });
    // Confetti and star bursts are not rendered at all for reduced-motion users.
    await expect(page.locator('.fixed.inset-0.z-20')).toHaveCount(0);
  });
});

test('the final level can only lead to the reveal after the last word', async ({ page }) => {
  const progress = solvedProgress([1, 2, 3]);
  await openWithProgress(page, progress, '#/segredo');
  await expect(page.getByText(/depois que as 40 palavras/)).toBeVisible();
  expect(getLevel(GAME, 4).wordIds).toHaveLength(10);
});
