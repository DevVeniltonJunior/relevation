import { defineConfig, devices } from '@playwright/test';
import base from './playwright.config';

/** Captures the screens used for visual review into docs/screenshots. */
export default defineConfig({
  ...base,
  testIgnore: undefined,
  testMatch: 'screenshots.spec.ts',
  retries: 0,
  reporter: 'list',
  projects: [
    {
      name: 'mobile',
      use: { ...devices['iPhone 14'], defaultBrowserType: 'chromium', deviceScaleFactor: 2 },
    },
    {
      name: 'desktop',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } },
    },
  ],
});
