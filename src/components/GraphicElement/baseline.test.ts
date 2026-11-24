import {
  chromium,
  firefox,
  webkit,
  type Browser,
  type BrowserContext,
  type Page,
} from '@playwright/test';
import { renderToString } from 'react-dom/server';
import { createServer, type ViteDevServer } from 'vite';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';

const RED = 'rgb(218, 66, 54)';
const SHEET = '<link rel="stylesheet" href="/src/components/GraphicElement/graphic-element.css?direct">';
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
    let tail = '';

    beforeAll(async () => {
      server = await createServer({
        configFile: false,
        appType: 'custom',
        server: { host: '127.0.0.1', port: 0 },
      });
      server.middlewares.use('/baseline', (_request, response) => {
        response.setHeader('Content-Type', 'text/html; charset=utf-8');
        response.end(
          `<!doctype html><html lang="en"><head>${head}</head><body><div id="root">${markup}</div>${tail}</body></html>`
        );
      });
      await server.listen();
      const fixture = await server.ssrLoadModule('/tests/fixtures/graphic-element.ts');
      markup = renderToString(fixture.graphicElements());
      browser = await engine.launch();
    }, 30000);

    afterEach(async () => {
      await context?.close();
    });
    afterAll(async () => {
      await browser?.close();
      await server?.close();
    });

    async function open(extraHead = '', javaScriptEnabled = false, extraTail = '') {
      head = extraHead;
      tail = extraTail;
      context = await browser.newContext({ javaScriptEnabled });
      page = await context.newPage();
      await page.goto(`${server.resolvedUrls!.local[0]}baseline`);
    }

    const style = (selector: string, property: 'fill' | 'stroke') =>
      page.locator(selector).evaluate((el, p) => getComputedStyle(el).getPropertyValue(p), property);

    it('is styled from the stylesheet without JavaScript', async () => {
      await open(SHEET);
      expect(await style('#solid .rk-graphic-element__shape', 'fill')).toBe(RED);
      expect(await style('#outline .rk-graphic-element__shape', 'fill')).toBe('none');
      expect(await style('#outline .rk-graphic-element__shape', 'stroke')).toBe(RED);
      expect(await style('#iso [data-face="front"]', 'fill')).toBe(FACE_FRONT);
      expect(await style('#iso [data-face="top"]', 'fill')).toBe(FACE_TOP);
      expect(await style('#iso [data-face="right"]', 'fill')).toBe(RED);
    });

    it('hydrates without errors', async () => {
      await open('', true);
      const errors: string[] = [];
      page.on('pageerror', (error) => errors.push(error.message));
      page.on('console', (message) => {
        if (message.type() === 'error' || message.type() === 'warning') errors.push(message.text());
      });
      await page.addScriptTag({
        type: 'module',
        content:
          "import { hydrateGraphicElements } from '/tests/fixtures/graphic-element.ts'; hydrateGraphicElements(); window.hydrated = true;",
      });
      await page.waitForFunction(() => (window as unknown as { hydrated?: boolean }).hydrated);
      await page.waitForTimeout(200);
      expect(errors).toEqual([]);
    });

    it('keeps consumer overrides working with the stylesheet loaded', async () => {
      await open(
        SHEET + '<style>.custom path { fill: rgb(0, 0, 255); }</style>'
      );
      expect(await style('#custom [data-face="front"]', 'fill')).toBe('rgb(0, 0, 255)');
    });

    it.each(['before', 'after'])(
      'ranks the stylesheet above ds.utils when Digdir CSS loads %s it',
      async (order) => {
        const digdir =
          '<style>@layer ds.theme, ds.base, ds.components, ds.utils;' +
          '@layer ds.utils { .rk-graphic-element__shape { fill: rgb(0, 0, 255); } }</style>';
        await open(order === 'before' ? digdir + SHEET : SHEET, false, order === 'after' ? digdir : '');
        expect(await style('#solid .rk-graphic-element__shape', 'fill')).toBe(RED);
      }
    );

    it('lets consumer CSS loaded after the stylesheet override it', async () => {
      await open(SHEET + '<style>.rk-graphic-element__shape { fill: rgb(0, 0, 255); }</style>');
      expect(await style('#solid .rk-graphic-element__shape', 'fill')).toBe('rgb(0, 0, 255)');
    });
  }
);
