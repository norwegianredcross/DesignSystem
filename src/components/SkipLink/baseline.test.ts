import {
  chromium,
  firefox,
  webkit,
  type Browser,
  type BrowserContext,
  type Page,
} from '@playwright/test';
import { createElement, Fragment } from 'react';
import { renderToString } from 'react-dom/server';
import { createServer, type ViteDevServer } from 'vite';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';

// Real fragment navigation, which the Storybook test cannot do: the link must move focus on its own.
describe.each([chromium, firefox, webkit].map((engine) => ({ engine, name: engine.name() })))(
  'SkipLink baseline: $name',
  { timeout: 30000 },
  ({ engine }) => {
    let server: ViteDevServer;
    let browser: Browser;
    let context: BrowserContext;
    let page: Page;
    let markup: string;

    beforeAll(async () => {
      server = await createServer({
        configFile: false,
        appType: 'custom',
        esbuild: { jsx: 'automatic' },
        cacheDir: `node_modules/.vite-skip-link-${engine.name()}`,
        server: { host: '127.0.0.1', port: 0 },
      });
      server.middlewares.use('/baseline', (_request, response) => {
        response.setHeader('Content-Type', 'text/html; charset=utf-8');
        response.end(
          `<!doctype html><html lang="nb"><head><title>SkipLink baseline</title><link rel="stylesheet" href="/src/styles.css"></head><body>${markup}</body></html>`
        );
      });
      await server.listen();
      const { SkipLink } = await server.ssrLoadModule('/src/components/SkipLink/index.tsx');
      markup = renderToString(
        createElement(
          Fragment,
          null,
          createElement(SkipLink, { href: '#main-content' }, 'Hopp til hovedinnhold'),
          createElement('nav', null, createElement('a', { href: '/annet' }, 'Annen lenke')),
          createElement(
            'main',
            { id: 'main-content', tabIndex: -1 },
            createElement('p', null, 'Hovedinnholdet.')
          )
        )
      );
      browser = await engine.launch();
    }, 30000);

    afterEach(async () => {
      await context?.close();
    });
    afterAll(async () => {
      await browser?.close();
      await server?.close();
    });

    // SkipLink has no script of its own: the server HTML is what the browser navigates with.
    it('is the first tab stop and moves focus to main with native fragment navigation', async () => {
      context = await browser.newContext({ javaScriptEnabled: false });
      page = await context.newPage();
      await page.goto(`${server.resolvedUrls!.local[0]}baseline`);
      const link = page.getByRole('link', { name: 'Hopp til hovedinnhold' });
      const main = page.locator('#main-content');

      expect((await link.boundingBox())?.width ?? 0).toBeLessThanOrEqual(1);
      // WebKit only tabs to links with Alt held, as Safari does.
      await page.keyboard.press(engine === webkit ? 'Alt+Tab' : 'Tab');
      await expect.poll(() => link.evaluate((el) => el === document.activeElement)).toBe(true);
      expect((await link.boundingBox())?.width ?? 0).toBeGreaterThan(1);

      await page.keyboard.press('Enter');
      await expect.poll(() => page.url()).toMatch(/#main-content$/);
      await expect.poll(() => main.evaluate((el) => el === document.activeElement)).toBe(true);
      expect((await link.boundingBox())?.width ?? 0).toBeLessThanOrEqual(1);
    });
  }
);
