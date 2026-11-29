import { expect, test } from '@playwright/test';
import { openWithProgress, solvedProgress } from './support';

const WIDTHS = [320, 375, 390, 430, 768, 1024, 1440];

for (const width of WIDTHS) {
  test(`has no page-level horizontal scrolling and readable cells at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: width < 768 ? 740 : 900 });
    for (const hash of ['#/', '#/niveis', '#/jornada']) {
      await page.goto(`./${hash}`);
      await page.waitForTimeout(150);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      );
      expect(overflow, hash).toBeLessThanOrEqual(0);
    }
    await openWithProgress(page, solvedProgress([1, 2, 3]), '#/nivel/2');
    const cell = page.locator('[data-cell]').first();
    const box = await cell.boundingBox();
    expect(box!.width).toBeGreaterThanOrEqual(28);
    const question = await page.locator('section[aria-label="Pergunta atual"]').boundingBox();
    expect(question!.y + question!.height).toBeLessThanOrEqual((width < 768 ? 740 : 900) + 1);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
  });
}

test('the board can be played with the keyboard alone', async ({ page }) => {
  await page.goto('./#/nivel/1');
  const input = page.getByTestId('crossword-input');
  await expect(input).toBeFocused();
  await page.keyboard.press('Tab');
  await page.keyboard.press('Shift+Tab');
  await expect(input).toBeFocused();
  await page.keyboard.type('OUTUBRO');
  await expect(page.getByText('1 de 10', { exact: true })).toBeVisible();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('question-text')).not.toHaveText('');
});

test.describe('reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });

  test('stops ambient loops but keeps the game fully playable', async ({ page }) => {
    await page.goto('./');
    const duration = await page
      .locator('.animate-float')
      .first()
      .evaluate((el) => getComputedStyle(el).animationDuration);
    expect(parseFloat(duration)).toBeLessThan(0.01);
    await expect(page.locator('.animate-rise').first()).toBeHidden();

    await openWithProgress(page, solvedProgress([1, 2, 3, 4]), '#/nivel/4/concluido');
    await expect(page.getByRole('heading', { name: 'Nível concluído!' })).toBeVisible();
    await page.getByRole('button', { name: 'Descobrir o grande segredo' }).click();
    await expect(
      page.getByRole('heading', { name: 'O grande segredo ainda está guardado!' }),
    ).toBeVisible();
  });
});
