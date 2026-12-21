import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { defineConfig } from 'vitest/config';

import { storybookTest } from '@storybook/addon-vitest/vitest-plugin';
import { playwright } from '@vitest/browser-playwright';

const dirname =
  typeof __dirname !== 'undefined' ? __dirname : path.dirname(fileURLToPath(import.meta.url));

// Run the same stories under each theme so axe checks contrast beyond the default light palette.
function storybookProject(name: string, env?: Record<string, string>) {
  return {
    extends: './.storybook/vite.config.ts',
    plugins: [storybookTest({ configDir: path.join(dirname, '.storybook') })],
    test: {
      name,
      env,
      browser: {
        enabled: true,
        headless: true,
        provider: playwright(),
        instances: [{ browser: 'chromium' as const }],
        connectTimeout: 120000,
      },
      api: {
        host: '127.0.0.1',
      },
      testTimeout: 30000,
      fileParallelism: false,
      setupFiles: [name === 'storybook' ? '.storybook/vitest.setup.ts' : '.storybook/vitest.setup.theme.ts'],
    },
  };
}

export default defineConfig({
  test: {
    projects: [
      {
        test: {
          name: 'unit',
          include: ['src/**/*.test.ts', 'tests/tooling/**/*.test.ts'],
          environment: 'node',
          // The build isolation check loads vite-plugin-dts, which creates a TypeScript program.
          // On busy machines this can exceed Vitest's default timeout.
          testTimeout: 30000,
        },
      },
      storybookProject('storybook'),
      storybookProject('storybook-dark', { VITE_RK_TEST_COLOR_SCHEME: 'dark' }),
      storybookProject('storybook-rust', { VITE_RK_TEST_COLOR: 'secondary-color-rust' }),
    ],
  },
});
