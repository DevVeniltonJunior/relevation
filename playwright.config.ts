import { defineConfig, devices } from '@playwright/test';

/**
 * Each gender configuration is a separate production build (see
 * scripts/build-e2e.mjs) served on its own port under the GitHub Pages subpath.
 */
export const E2E_SERVERS = {
  unknown: 'http://localhost:4310/revelacao/',
  boy: 'http://localhost:4311/revelacao/',
  girl: 'http://localhost:4312/revelacao/',
} as const;

const server = (gender: keyof typeof E2E_SERVERS, port: number) => ({
  command: `npx vite preview --outDir dist-e2e/${gender} --port ${port} --strictPort`,
  url: E2E_SERVERS[gender],
  env: { BASE_PATH: '/revelacao/' },
  reuseExistingServer: !process.env.CI,
  timeout: 60_000,
});

export default defineConfig({
  testDir: 'e2e',
  testIgnore: '**/screenshots.spec.ts',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  timeout: 120_000,
  use: {
    trace: 'retain-on-failure',
    locale: 'pt-BR',
  },
  webServer: [server('unknown', 4310), server('boy', 4311), server('girl', 4312)],
  projects: [
    {
      name: 'unknown',
      testMatch: /(game|navigation|hints|persistence|accessibility|assets)\.spec\.ts/,
      use: { ...devices['Desktop Chrome'], baseURL: E2E_SERVERS.unknown },
      metadata: { gender: 'unknown' },
    },
    {
      name: 'boy',
      testMatch: /(game|reveal)\.spec\.ts/,
      use: { ...devices['Desktop Chrome'], baseURL: E2E_SERVERS.boy },
      metadata: { gender: 'boy' },
    },
    {
      name: 'girl',
      testMatch: /(game|reveal)\.spec\.ts/,
      use: { ...devices['Desktop Chrome'], baseURL: E2E_SERVERS.girl },
      metadata: { gender: 'girl' },
    },
    {
      name: 'mobile-android',
      testMatch: /mobile\.spec\.ts/,
      use: { ...devices['Pixel 7'], baseURL: E2E_SERVERS.unknown },
    },
    {
      name: 'mobile-ios',
      testMatch: /mobile\.spec\.ts/,
      use: { ...devices['iPhone 14'], baseURL: E2E_SERVERS.unknown },
    },
  ],
});
