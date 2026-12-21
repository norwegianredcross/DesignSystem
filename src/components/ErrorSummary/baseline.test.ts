import {
  chromium,
  firefox,
  webkit,
  type Browser,
  type BrowserContext,
  type Page,
} from '@playwright/test';
import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { createServer, type ViteDevServer } from 'vite';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';

// Real fragment navigation, which the Storybook test cannot do: a summary link must move focus to its field.
describe.each([chromium, firefox, webkit].map((engine) => ({ engine, name: engine.name() })))(
  'ErrorSummary baseline: $name',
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
        cacheDir: `node_modules/.vite-error-summary-${engine.name()}`,
        server: { host: '127.0.0.1', port: 0 },
      });
      server.middlewares.use('/baseline', (_request, response) => {
        response.setHeader('Content-Type', 'text/html; charset=utf-8');
        response.end(
          `<!doctype html><html lang="nb"><head><title>ErrorSummary baseline</title><link rel="stylesheet" href="/src/styles.css"></head><body>${markup}</body></html>`
        );
      });
      await server.listen();
      const { ErrorSummary } = await server.ssrLoadModule('/src/components/ErrorSummary/index.tsx');
      const { Textfield } = await server.ssrLoadModule('/src/components/Textfield/index.tsx');
      markup = renderToString(
        createElement(
          'form',
          null,
          createElement(Textfield, { label: 'Fornavn', id: 'fornavn', error: 'Skriv inn fornavnet ditt' }),
          createElement(Textfield, { label: 'Telefon', id: 'telefon', error: 'Telefonnummer kan kun inneholde siffer' }),
          createElement(
            ErrorSummary,
            null,
            createElement(ErrorSummary.Heading, null, 'For å gå videre må du rette opp følgende:'),
            createElement(
              ErrorSummary.List,
              null,
              createElement(ErrorSummary.Item, null, createElement(ErrorSummary.Link, { href: '#telefon' }, 'Telefonnummer kan kun inneholde siffer'))
            )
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

    it('a summary link moves focus to its field with native fragment navigation', async () => {
      context = await browser.newContext({ javaScriptEnabled: false });
      page = await context.newPage();
      await page.goto(`${server.resolvedUrls!.local[0]}baseline`);
      await page.getByRole('link', { name: 'Telefonnummer kan kun inneholde siffer' }).click();
      await expect.poll(() => page.url()).toMatch(/#telefon$/);
      await expect.poll(() => page.locator('#telefon').evaluate((el) => el === document.activeElement)).toBe(true);
    });
  }
);
