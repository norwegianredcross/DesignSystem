import { chromium, firefox, webkit, type Browser } from '@playwright/test';
import { createServer, type ViteDevServer } from 'vite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

const chip = (size: string, text: string) =>
  `<label class="ds-chip" data-size="${size}"><input class="ds-input" type="radio" name="lang">${text}</label>`;

// Firefox stretched chips in a flex row to the tallest one; the row below caught it.
describe.each([chromium, firefox, webkit].map((engine) => ({ engine, name: engine.name() })))(
  'Chip baseline: $name',
  ({ engine }) => {
    let server: ViteDevServer;
    let browser: Browser;

    beforeAll(async () => {
      server = await createServer({
        configFile: false,
        appType: 'custom',
        server: { host: '127.0.0.1', port: 0 },
      });
      server.middlewares.use((request, response, next) => {
        if (request.url !== '/baseline') return next();
        response.setHeader('Content-Type', 'text/html');
        response.end(
          `<!doctype html><html lang="nb"><head><link rel="stylesheet" href="/src/styles.css"><link rel="stylesheet" href="/src/rk-theme.css"></head><body>` +
            `<div id="alone" style="display:flex">${chip('md', 'Nynorsk')}</div>` +
            `<div id="mixed" style="display:flex;gap:8px">${chip('md', 'Nynorsk')}${chip('lg', 'Engelsk')}</div>` +
            `</body></html>`
        );
      });
      await server.listen();
      browser = await engine.launch();
    }, 30000);

    afterAll(async () => {
      await browser?.close();
      await server?.close();
    });

    it('keeps each chip its own height in a flex row with mixed sizes', async () => {
      const page = await browser.newPage();
      await page.goto(`${server.resolvedUrls!.local[0]}baseline`);
      await page.locator('#mixed .ds-chip').first().waitFor();
      const height = (selector: string) =>
        page.locator(selector).evaluate((element) => element.getBoundingClientRect().height);
      const alone = await height('#alone .ds-chip');
      const medium = await height('#mixed .ds-chip[data-size="md"]');
      const large = await height('#mixed .ds-chip[data-size="lg"]');
      expect(medium).toBeCloseTo(alone, 1);
      expect(large).toBeGreaterThan(medium);
      await page.close();
    }, 30000);
  }
);
