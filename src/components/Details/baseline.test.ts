import { chromium, firefox, webkit, expect, type Browser, type BrowserContext } from '@playwright/test';
import type { ViteDevServer } from 'vite';
import { beforeAll, afterAll, afterEach, describe, it } from 'vitest';
import { startDetailsPreview } from '../../../scripts/details-preview.mjs';

describe.each([chromium, firefox, webkit].map(engine => ({ engine, name: engine.name() })))(
  'Details native baseline: $name', ({ engine }) => {
    let server: ViteDevServer;
    let browser: Browser;
    let context: BrowserContext;

    beforeAll(async () => {
      server = await startDetailsPreview();
      browser = await engine.launch();
    }, 30000);
    afterEach(async () => { await context?.close(); });
    afterAll(async () => { await browser?.close(); await server?.close(); });

    it.each([true, false])('opens, closes and reaches content without JS (CSS: %s)', async styled => {
      context = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 320, height: 800 } });
      const page = await context.newPage();
      await page.goto(`${server.resolvedUrls!.local[0]}baseline${styled ? '' : '?unstyled'}`);
      for (const variant of ['default', 'tinted']) {
        const group = page.getByRole('region', { name: variant, exact: true });
        const rows = group.locator('details');
        const first = rows.nth(0);
        const summary = first.locator('summary');
        const contentLink = first.getByRole('link');
        await expect(contentLink).toBeHidden();
        await expect(rows.nth(1)).toHaveAttribute('open', '');
        await expect(rows.nth(1).getByText('Du får opplæring og støtte fra andre frivillige.')).toBeVisible();
        await summary.focus();
        await page.keyboard.press('Enter');
        await expect(first).toHaveAttribute('open', '');
        await expect(contentLink).toBeVisible();
        await page.keyboard.press(engine === webkit ? 'Alt+Tab' : 'Tab');
        await expect(contentLink).toBeFocused();
        await page.keyboard.press('Enter');
        await expect(page).toHaveURL(/#kontakt$/);
        await summary.focus();
        await page.keyboard.press('Space');
        await expect(first).not.toHaveAttribute('open');
        await expect(contentLink).toBeHidden();
        await summary.click();
        await expect(first).toHaveAttribute('open', '');
        await expect(rows.nth(1)).toHaveAttribute('open', '');
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
        expect(overflow).toBe(false);
      }
    });

    const borderWidth = (page: import('@playwright/test').Page) => page.evaluate(() => {
      const probe = document.createElement('div');
      probe.style.width = 'var(--ds-border-width-default)';
      document.body.append(probe);
      const width = getComputedStyle(probe).width;
      probe.remove();
      return width;
    });

    it('joins rows in a group with straight separators and draws no hover border under the content', async () => {
      context = await browser.newContext({ javaScriptEnabled: false });
      const page = await context.newPage();
      await page.goto(`${server.resolvedUrls!.local[0]}baseline`);
      const rows = page.getByRole('region', { name: 'default', exact: true }).locator('details');
      const row = rows.nth(1);
      const summary = row.locator('summary');
      const width = await borderWidth(page);
      await expect(row).toHaveCSS('border-top-width', width);
      await expect(row).toHaveCSS('border-bottom-width', '0px');
      await expect(row).toHaveCSS('border-top-left-radius', '0px');
      await expect(summary).toHaveCSS('border-top-left-radius', '0px');
      await expect(rows.nth(0)).toHaveCSS('border-top-left-radius', '20px');
      await expect(rows.nth(0)).toHaveCSS('border-bottom-left-radius', '0px');
      await expect(rows.nth(2)).toHaveCSS('border-bottom-left-radius', '20px');
      const border = await row.evaluate(node => getComputedStyle(node).borderTopColor);
      const background = await summary.evaluate(node => getComputedStyle(node).backgroundColor);
      await summary.hover();
      await expect(row).not.toHaveCSS('border-top-color', border);
      await expect(row).toHaveCSS('border-bottom-width', '0px');
      await expect(summary).not.toHaveCSS('background-color', background);
      await summary.click();
      await page.mouse.move(0, 0);
      await expect(row).toHaveCSS('border-top-left-radius', '0px');
      await expect(row).toHaveCSS('border-bottom-left-radius', '0px');
      await expect(rows.nth(2)).toHaveCSS('border-top-width', width);
      await expect(rows.nth(2)).toHaveCSS('border-bottom-width', '0px');
      await summary.focus();
      await page.keyboard.press('Space');
      await expect(row).toHaveAttribute('open', '');
      await page.keyboard.press(engine === webkit ? 'Alt+Tab' : 'Tab');
      await page.keyboard.press(engine === webkit ? 'Alt+Shift+Tab' : 'Shift+Tab');
      await expect(summary).toBeFocused();
      await expect(summary).toHaveCSS('outline-style', 'solid');
    });

    it('keeps the inner corners of a tinted group square and limits hover to the summary', async () => {
      context = await browser.newContext({ javaScriptEnabled: false });
      const page = await context.newPage();
      await page.goto(`${server.resolvedUrls!.local[0]}baseline`);
      const rows = page.getByRole('region', { name: 'tinted', exact: true }).locator('details');
      const first = rows.nth(0).locator('summary');
      const middle = rows.nth(1).locator('summary');
      const panel = rows.nth(1);
      const closedIcon = await first.evaluate(node => getComputedStyle(node, '::before').maskImage);
      const openIcon = await middle.evaluate(node => getComputedStyle(node, '::before').maskImage);
      expect(closedIcon).not.toBe('none');
      expect(openIcon).not.toBe('none');
      expect(openIcon).not.toBe(closedIcon);
      await expect(middle).toHaveCSS('border-top-left-radius', '0px');
      await expect(rows.nth(0)).toHaveCSS('border-top-left-radius', '20px');
      await expect(rows.nth(2)).toHaveCSS('border-top-left-radius', '0px');
      await expect(rows.nth(2)).toHaveCSS('border-bottom-left-radius', '20px');
      await page.getByRole('heading', { level: 1 }).hover();
      const closedColor = await first.evaluate(node => getComputedStyle(node).backgroundColor);
      const openColor = await middle.evaluate(node => getComputedStyle(node).backgroundColor);
      const panelColor = await panel.evaluate(node => getComputedStyle(node).backgroundColor);
      expect(closedColor).toBe(panelColor);
      expect(openColor).not.toBe(closedColor);
      await first.hover();
      await expect(first).toHaveCSS('background-color', openColor);
      await expect(rows.nth(0)).toHaveCSS('background-color', panelColor);
      await middle.hover();
      await expect(first).toHaveCSS('background-color', closedColor);
      await expect(middle).not.toHaveCSS('background-color', openColor);
      await expect(middle).not.toHaveCSS('background-color', closedColor);
      await expect(panel).toHaveCSS('background-color', panelColor);
      await first.click();
      expect(await first.evaluate(node => getComputedStyle(node, '::before').maskImage)).toBe(openIcon);
      await expect(first).toHaveCSS('border-bottom-left-radius', '0px');
      await expect(rows.nth(1)).toHaveAttribute('open', '');
    });

    it('draws one separator between rows of different variants, in either order', async () => {
      context = await browser.newContext({ javaScriptEnabled: false });
      const page = await context.newPage();
      await page.goto(`${server.resolvedUrls!.local[0]}baseline`);
      const width = await borderWidth(page);
      const rows = page.getByRole('region', { name: 'mixed', exact: true }).locator('details');
      for (const index of [1, 2]) {
        await expect(rows.nth(index)).toHaveCSS('border-top-width', width);
        await expect(rows.nth(index - 1)).toHaveCSS('border-bottom-width', '0px');
      }
    });

    it('gives the first row in a card a strong top edge on hover and Figma heights at every size', async () => {
      context = await browser.newContext({ javaScriptEnabled: false });
      const page = await context.newPage();
      await page.goto(`${server.resolvedUrls!.local[0]}baseline`);
      const summary = page.getByRole('region', { name: 'tinted', exact: true }).locator('summary').first();
      await expect(summary).toHaveCSS('box-shadow', 'none');
      await summary.hover();
      await expect(summary).not.toHaveCSS('box-shadow', 'none');
      const mixed = page.getByRole('region', { name: 'mixed', exact: true });
      for (const [size, height] of [['sm', 53], ['md', 60], ['lg', 70]] as const) {
        await mixed.evaluate((node, value) => node.setAttribute('data-size', value), size);
        const box = await mixed.locator('summary').first().boundingBox();
        expect(Math.round(box!.height)).toBe(height);
      }
    });

    it('puts supporting text on its own line under the title, in plain HTML', async () => {
      context = await browser.newContext({ javaScriptEnabled: false });
      const page = await context.newPage();
      await page.goto(`${server.resolvedUrls!.local[0]}baseline`);
      const summary = page.getByRole('region', { name: 'supporting', exact: true }).locator('summary');
      const small = summary.locator('small');
      await expect(small).toHaveCSS('display', 'block');
      await expect(small).toHaveCSS('font-size', '14px');
      const title = await summary.locator('span').boundingBox();
      const note = await small.boundingBox();
      expect(note!.y).toBeGreaterThan(title!.y + 10);
      expect(Math.round(note!.x)).toBe(Math.round(title!.x));
    });

    it('rounds a single row on its own, with its summary following the row', async () => {
      context = await browser.newContext({ javaScriptEnabled: false });
      const page = await context.newPage();
      await page.goto(`${server.resolvedUrls!.local[0]}baseline`);
      const row = page.getByRole('region', { name: 'supporting', exact: true }).locator('details');
      const summary = row.locator('summary');
      await expect(row).toHaveCSS('border-top-left-radius', '0px');
      await expect(row).toHaveCSS('border-bottom-left-radius', '8px');
      await summary.click();
      await page.mouse.move(0, 0);
      await expect(row).toHaveCSS('border-top-left-radius', '20px');
      await expect(summary).toHaveCSS('border-top-left-radius', '20px');
      await expect(summary).toHaveCSS('border-bottom-left-radius', '0px');
      await expect(row).toHaveCSS('border-bottom-left-radius', '20px');
    });

    it('keeps a card with its own radius on its corners when the first row is hovered', async () => {
      context = await browser.newContext({ javaScriptEnabled: false });
      const page = await context.newPage();
      await page.goto(`${server.resolvedUrls!.local[0]}baseline`);
      const region = page.getByRole('region', { name: 'tinted', exact: true });
      await region.locator('.ds-card').evaluate(node => (node as HTMLElement).style.setProperty('--dsc-card-border-radius', '40px'));
      const first = region.locator('details').first();
      await expect(first).toHaveCSS('border-top-left-radius', '40px');
      await first.locator('summary').hover();
      await expect(first).toHaveCSS('border-top-left-radius', '40px');
      await expect(first.locator('summary')).toHaveCSS('border-top-left-radius', '40px');
    });

    it('rounds a tinted row the same at the top and the bottom', async () => {
      context = await browser.newContext({ javaScriptEnabled: false });
      const page = await context.newPage();
      await page.goto(`${server.resolvedUrls!.local[0]}baseline`);
      const row = page.getByRole('region', { name: 'tinted-alone', exact: true }).locator('details');
      await expect(row).toHaveCSS('border-top-left-radius', '20px');
      await expect(row).toHaveCSS('border-bottom-left-radius', '20px');
      await expect(row.locator('summary')).toHaveCSS('border-bottom-left-radius', '20px');
    });
  }
);
