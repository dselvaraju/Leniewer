import { defineConfig } from '@playwright/test';

/**
 * Performance smoke tests and end-to-end flows. Expects the dev server (pnpm dev) on :3000 and
 * Orthanc with the synthetic fixtures loaded (see README "Performance tests").
 */
export default defineConfig({
  testDir: '..',
  testMatch: ['perf/**/*.spec.ts', 'e2e/**/*.spec.ts', 'unit/**/*.spec.ts'],
  timeout: 120_000,
  retries: 0,
  // Timings are only meaningful when nothing else loads images at the same time.
  workers: 1,
  reporter: [['list']],
  use: {
    baseURL: process.env.LENIEWER_URL ?? 'http://localhost:3000',
    viewport: { width: 1920, height: 1080 },
    launchOptions: {
      executablePath: process.env.CHROME_PATH || undefined,
      // Software WebGL so the test runs on CI machines without a GPU.
      args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
    },
  },
});
