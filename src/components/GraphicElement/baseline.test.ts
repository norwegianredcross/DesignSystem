import {
  chromium,
  firefox,
  webkit,
  type Browser,
  type BrowserContext,
  type Page,
} from '@playwright/test';
import { createServer, type ViteDevServer } from 'vite';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';

// GraphicElement renders its own CSS as a layered <style>, so a consumer that
// never imports styles.css still gets the brand colours, before and without
// JavaScript. Without styles.css there are no --ds-* tokens, so the shapes
// fall back to the hex values in graphic-element.css.
const RED = 'rgb(218, 66, 54)';
const FACE_FRONT = 'rgb(238, 171, 166)';
const FACE_TOP = 'rgb(229, 119, 111)';

describe.each([chromium, firefox, webkit].map((engine) => ({ engine, name: engine.name() })))(
  'GraphicElement baseline: $name',
  { timeout: 30000 },
  ({ engine }) => {
    let server: ViteDevServer;
    let browser: Browser;
    let context: BrowserContext;
    let page: Page;
    let markup: string;
    let head = '';

    beforeAll(async () => {
      server = await createServer({
        configFile: false,
        appType: 'custom',
        server: { host: '127.0.0.1', port: 0 },
      });
      server.middlewares.use('/baseline', (_request, response) => {
        response.setHeader('Content-Type', 'text/html; charset=utf-8');
        response.end(
          `<!doctype html><html lang="en"><head>${head}</head><body>${markup}</body></html>`
        );
      });
      await server.listen();
      const fixture = await server.ssrLoadModule('/tests/fixtures/graphic-element.ts');
      markup = fixture.renderGraphicElements();
      browser = await engine.launch();
    }, 30000);

    afterEach(async () => {
      await context?.close();
    });
    afterAll(async () => {
      await browser?.close();
      await server?.close();
    });

    async function open(extraHead = '') {
      head = extraHead;
      context = await browser.newContext({ javaScriptEnabled: false });
      page = await context.newPage();
      await page.goto(`${server.resolvedUrls!.local[0]}baseline`);
    }

    const style = (selector: string, property: 'fill' | 'stroke') =>
      page.locator(selector).evaluate((el, p) => getComputedStyle(el).getPropertyValue(p), property);

    it('is styled without styles.css or JavaScript', async () => {
      await open();
      expect(await style('#solid .rk-graphic-element__shape', 'fill')).toBe(RED);
      expect(await style('#outline .rk-graphic-element__shape', 'fill')).toBe('none');
      expect(await style('#outline .rk-graphic-element__shape', 'stroke')).toBe(RED);
      expect(await style('#iso [data-face="front"]', 'fill')).toBe(FACE_FRONT);
      expect(await style('#iso [data-face="top"]', 'fill')).toBe(FACE_TOP);
      expect(await style('#iso [data-face="right"]', 'fill')).toBe(RED);
    });

    it('lets plain consumer CSS override the fallback', async () => {
      await open('<style>.rk-graphic-element__shape { fill: rgb(0, 0, 255); }</style>');
      expect(await style('#solid .rk-graphic-element__shape', 'fill')).toBe('rgb(0, 0, 255)');
    });
  }
);
