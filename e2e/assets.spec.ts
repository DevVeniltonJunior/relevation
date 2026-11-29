import { expect, test } from '@playwright/test';
import { openWithProgress, solvedProgress } from './support';

test('every asset loads from the GitHub Pages repository subpath', async ({ page, baseURL }) => {
  const base = new URL(baseURL!);
  const failures: string[] = [];
  const outside: string[] = [];
  page.on('response', (response) => {
    const url = new URL(response.url());
    if (url.origin !== base.origin) {
      outside.push(response.url());
      return;
    }
    if (!url.pathname.startsWith(base.pathname)) outside.push(response.url());
    if (response.status() >= 400) failures.push(`${response.status()} ${response.url()}`);
  });

  await openWithProgress(page, solvedProgress([1, 2, 3, 4]), '#/');
  for (const hash of ['#/niveis', '#/nivel/2', '#/nivel/1/concluido', '#/jornada', '#/segredo']) {
    await page.goto(`./${hash}`);
    await page.waitForLoadState('networkidle');
  }

  expect(failures).toEqual([]);
  expect(outside).toEqual([]);
  const fonts = await page.evaluate(async () => {
    await document.fonts.ready;
    return {
      display: document.fonts.check('32px Pacifico'),
      body: document.fonts.check('16px "Nunito Variable"'),
    };
  });
  expect(fonts).toEqual({ display: true, body: true });
  const favicon = await page.request.get(new URL('favicon.svg', baseURL).href);
  expect(favicon.status()).toBe(200);
});

test('refreshing any screen never produces a 404', async ({ page }) => {
  for (const hash of ['#/niveis', '#/nivel/1', '#/jornada', '#/segredo']) {
    const response = await page.goto(`./${hash}`);
    expect(response?.status() ?? 200).toBeLessThan(400);
    await page.reload();
    await expect(page.locator('main')).toBeVisible();
  }
});
