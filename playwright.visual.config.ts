import { defineConfig } from '@playwright/test';

// Regenerate baselines in Linux CI because font rendering varies by platform.
// Allow a few antialiased pixels while keeping small color changes detectable.
export default defineConfig({
  testDir: 'tests/visual',
  snapshotPathTemplate: '{testDir}/__screenshots__/{arg}{ext}',
  timeout: 60_000,
  retries: 0,
  use: {
    viewport: { width: 1280, height: 800 },
    deviceScaleFactor: 1,
    browserName: 'chromium',
    reducedMotion: 'reduce',
    baseURL: 'http://127.0.0.1:6106',
  },
  expect: {
    toHaveScreenshot: {
      animations: 'disabled',
      caret: 'hide',
      maxDiffPixelRatio: 0.002,
      threshold: 0.01,
    },
  },
  webServer: {
    command: 'node scripts/serve-static.mjs storybook-build 6106',
    url: 'http://127.0.0.1:6106/iframe.html',
    reuseExistingServer: !process.env.CI,
    timeout: 30_000,
  },
});
