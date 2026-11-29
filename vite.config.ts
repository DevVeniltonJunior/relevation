import { fileURLToPath, URL } from 'node:url';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vitest/config';

// GitHub Pages serves repository sites under /<repo>/, so the deploy workflow sets BASE_PATH.
const base = process.env.BASE_PATH ?? '/';

export default defineConfig({
  base,
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  build: {
    target: 'es2020',
    assetsInlineLimit: 0,
  },
  test: {
    globals: true,
    coverage: {
      provider: 'v8',
      include: ['src/domain/**', 'src/config/environment.ts', 'src/lib/**', 'src/app/guards.ts'],
      exclude: ['**/*.test.ts', '**/*.test.tsx', '**/types.ts'],
      thresholds: { lines: 90, functions: 90, branches: 90, statements: 90 },
    },
    projects: [
      {
        extends: true,
        test: {
          name: 'unit',
          environment: 'node',
          include: ['src/**/*.test.ts'],
        },
      },
      {
        extends: true,
        test: {
          name: 'integration',
          environment: 'jsdom',
          include: ['src/**/*.test.tsx'],
          setupFiles: ['src/tests/setup.ts'],
        },
      },
    ],
  },
});
