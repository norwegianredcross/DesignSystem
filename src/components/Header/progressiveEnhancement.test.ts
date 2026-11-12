import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { chromium, firefox, webkit, expect as browserExpect, type Browser, type BrowserContext, type Page } from '@playwright/test';
import { createServer, type ViteDevServer } from 'vite';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import type { HeaderProps } from './index';

// Browser startup and cold Vite transforms need the same budget as the
// Storybook browser projects. Readiness is asserted separately below.
describe.each([chromium, firefox, webkit].map((engine) => ({ engine, name: engine.name() })))('Header baseline: $name', { timeout: 30000 }, ({ engine }) => {
  let browser: Browser;
  let server: ViteDevServer;
  let context: BrowserContext;
  let page: Page;
  let html: string;
  let renderHeaderWithLogo: typeof import('../../../tests/fixtures/header-hydration').renderHeaderWithLogo;
  let renderHeader: typeof import('../../../tests/fixtures/header-hydration').renderHeader;

  beforeAll(async () => {
    server = await createServer({ configFile: false, appType: 'custom',
      cacheDir: `node_modules/.vite-header-${engine.name()}`,
      // Pre-bundle up front. Dependencies Vite first discovers during a
      // hydration make it re-optimize and reload the page mid-test, which
      // timed out or hung on the shared Azure agents.
      optimizeDeps: {
        include: ['react', 'react-dom/client', 'react/jsx-dev-runtime', '@digdir/designsystemet-react', '@navikt/aksel-icons'],
      },
      server: { host: '127.0.0.1', port: 0 },
    });
    server.middlewares.use('/header-test.html', (_request, response) => {
      response.setHeader('Content-Type', 'text/html; charset=utf-8');
      response.end(html);
    });
    await server.listen();
    ({ renderHeader, renderHeaderWithLogo } = await server.ssrLoadModule('/tests/fixtures/header-hydration.ts'));
    browser = await engine.launch();
  }, 30000);
  afterEach(async () => { await context?.close(); });
  afterAll(async () => { await browser?.close(); await server?.close(); });

  async function render({ width = 375, styled = true, javaScriptEnabled = false, props = {} as HeaderProps, multiple = false, height = 800, offset = 0, logo = false } = {}) {
    html = `<!doctype html><html lang="en" data-color-scheme="dark"><head>${styled ? '<link rel="stylesheet" href="/src/styles.css"><link rel="stylesheet" href="/src/components/Header/header.css?direct">' : ''}</head><body><div style="height:${offset}px"></div><div id="root">${renderToString(multiple ? createElement('div', null, renderHeader(props), renderHeader(props)) : logo ? renderHeaderWithLogo(props) : renderHeader(props))}</div><main><h1 id="volunteer">Volunteer page</h1><a href="#after">After header</a></main></body></html>`;
    context = await browser.newContext({ javaScriptEnabled, viewport: { width, height } });
    page = await context.newPage();
    await page.goto(`${server.resolvedUrls!.local[0]}header-test.html`);
  }

  it.each(['default', 'compact'] as const)('keeps the %s logo and controls within a narrow viewport after hydration', async (variant) => {
    const props = { variant, showSearch: true };
    await render({ width: 320, javaScriptEnabled: true, props, logo: true });
    const errors: string[] = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
    const logo = page.getByRole('link', { name: 'Partner home' });
    await logo.focus();
    await page.addScriptTag({ type: 'module', content: `import { hydrateHeaderWithLogo } from '/tests/fixtures/header-hydration.ts'; hydrateHeaderWithLogo(${JSON.stringify(props)});` });
    await browserExpect(page.locator('header')).toHaveAttribute('data-enhanced', 'true');
    await browserExpect(logo).toBeFocused();
    for (const width of [320, 375, 1280]) {
      await page.setViewportSize({ width, height: 800 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
      await browserExpect(logo).toBeInViewport();
      await browserExpect(page.getByRole('button', { name: 'Meny', exact: true })).toBeInViewport();
    }
    expect(errors).toEqual([]);
  });

  it.each([375, 850, 851, 1280])('renders the logo slot and desktop visibility without JS at %ipx', async (width) => {
    await render({ width, props: {
      secondaryLogo: createElement('a', { href: '#partner' }, 'Partner home'),
      showSecondaryLogo: false,
    } });
    const logo = page.getByRole('link', { name: 'Partner home', includeHidden: true });
    if (width > 850) {
      await browserExpect(logo).toBeHidden();
      await page.setViewportSize({ width: 375, height: 800 });
    }
    await browserExpect(logo).toBeVisible();
    await logo.click();
    await browserExpect(page).toHaveURL(/#partner$/);
  });

  it.each(['default', 'compact'] as const)('keeps a %s logo slot usable without CSS or JS', async (variant) => {
    await render({ styled: false, props: {
      variant,
      secondaryLogo: createElement('a', { href: '#partner' }, 'Partner home'),
    } });
    await page.getByRole('link', { name: 'Partner home' }).click();
    await browserExpect(page).toHaveURL(/#partner$/);
  });

  it.each([375, 1280])('opens menu links and follows their destinations without JS at %ipx', async (width) => {
    await render({ width });
    await page.getByRole('button', { name: /meny/i }).click();
    await browserExpect(page.getByRole('link', { name: 'Contact' })).toBeVisible();
    if (width === 375) {
      await page.getByRole('link', { name: 'Volunteer', exact: true }).click();
      await browserExpect(page).toHaveURL(/#volunteer$/);
    }
  });

  it.each([
    { width: 1280, height: 800, offset: 620 },
    { width: 375, height: 320, offset: 160 },
  ])('keeps an offset menu reachable in a $width × $height viewport', async (viewport) => {
    await render(viewport);
    await page.getByRole('button', { name: 'Meny', exact: true }).click();
    const menu = page.getByRole('region', { name: 'Meny', exact: true });
    await browserExpect(menu).toBeInViewport({ ratio: 1 });
    const contact = page.getByRole('link', { name: 'Contact', exact: true });
    await contact.click();
    await browserExpect(page).toHaveURL(/#contact$/);
    await page.getByRole('button', { name: /lukk meny/i }).click();
    await browserExpect(menu).toBeHidden();
  });

  it('lets users reach the last link in a long mobile menu without JS', async () => {
    await render({ height: 320, props: {
      navItems: Array.from({ length: 25 }, (_, index) => ({ label: `Destination ${index}`, href: `#destination-${index}` })),
    } });
    await page.getByRole('button', { name: 'Meny', exact: true }).focus();
    await page.keyboard.press('Enter');
    await browserExpect(page.getByRole('region', { name: 'Meny', exact: true })).toBeInViewport({ ratio: 1 });
    const last = page.getByRole('link', { name: 'Destination 24', exact: true });
    await last.focus();
    await browserExpect(last).toBeInViewport({ ratio: 1, timeout: 2000 });
    await page.keyboard.press('Enter');
    await browserExpect(page).toHaveURL(/#destination-24$/);
    await page.keyboard.press('Escape');
    await browserExpect(page.getByRole('button', { name: 'Meny', exact: true })).toBeFocused({ timeout: 2000 });
  });

  it.each([false, true])('keeps named navigation usable without CSS (hydrated: %s)', async (javaScriptEnabled) => {
    await render({ styled: false, javaScriptEnabled });
    if (javaScriptEnabled) {
      await page.addScriptTag({ type: 'module', content: `import { hydrateHeader } from '/tests/fixtures/header-hydration.ts'; hydrateHeader();` });
      await browserExpect(page.locator('header')).toHaveAttribute('data-enhanced', 'true', { timeout: 10000 });
    }
    // Disable every stylesheet.
    await page.evaluate(() => { for (const sheet of document.styleSheets) sheet.disabled = true; });
    await page.getByRole('button', { name: 'Meny', exact: true }).click();
    await browserExpect(page.getByRole('navigation', { name: 'Hovednavigasjon', exact: true })).toBeVisible();
    await browserExpect(page.getByRole('navigation', { name: 'Menynavigasjon', exact: true })).toBeVisible();
    await page.getByRole('link', { name: 'Contact', exact: true }).click();
    await browserExpect(page).toHaveURL(/#contact$/);
  });

  it('keeps mobile navigation available when showMenuButton is false', async () => {
    await render({ props: { showMenuButton: false } });
    await page.getByRole('button', { name: /meny/i }).click();
    await browserExpect(page.getByRole('link', { name: 'Volunteer', exact: true })).toBeVisible();
  });

  it('opens and closes by keyboard without JavaScript', async () => {
    await render();
    const toggle = page.getByRole('button', { name: /meny/i });
    await toggle.focus();
    await page.keyboard.press('Enter');
    await browserExpect(page.getByRole('link', { name: 'Contact' })).toBeVisible();
    // macOS WebKit uses Option+Tab to include links and buttons in navigation.
    const tab = engine === webkit && process.platform === 'darwin' ? 'Alt+Tab' : 'Tab';
    await page.keyboard.press(tab);
    await browserExpect(page.getByRole('button', { name: /lukk meny/i })).toBeFocused();
    await page.keyboard.press(tab);
    await browserExpect(page.getByRole('link', { name: 'Contact' })).toBeFocused();
    await page.keyboard.press('Escape');
    await browserExpect(page.getByRole('link', { name: 'Contact' })).toBeHidden();
    await browserExpect(toggle).toBeFocused();
  });

  it('keeps navigation usable when both CSS and JavaScript are missing', async () => {
    await render({ styled: false });
    await page.getByRole('button', { name: /meny/i }).click();
    await page.getByRole('link', { name: 'Contact' }).click();
    await browserExpect(page).toHaveURL(/#contact$/);
  });

  it('closes through the native close button and light dismissal', async () => {
    await render();
    const toggle = page.getByRole('button', { name: 'Meny', exact: true });
    await toggle.click();
    await page.getByRole('button', { name: /lukk meny/i }).click();
    await browserExpect(page.getByRole('link', { name: 'Contact' })).toBeHidden();
    await toggle.click();
    await page.mouse.click(10, 790);
    await browserExpect(page.getByRole('link', { name: 'Contact' })).toBeHidden();
  });

  it('keeps independent menu targets and positions for multiple Headers', async () => {
    await render({ multiple: true });
    const headers = page.getByRole('banner');
    for (const index of [0, 1]) {
      const header = headers.nth(index);
      await header.getByRole('button', { name: 'Meny', exact: true }).click();
      await browserExpect(header.getByRole('link', { name: 'Contact' })).toBeVisible();
      await browserExpect(headers.nth(1 - index).getByRole('link', { name: 'Contact' })).toBeHidden();
      const headerBounds = await header.boundingBox();
      const menuBounds = await header.locator('[popover]').boundingBox();
      expect(menuBounds!.y).toBeGreaterThan(headerBounds!.y);
      expect(menuBounds!.y).toBeLessThanOrEqual(headerBounds!.y + headerBounds!.height);
      await browserExpect(header.getByRole('region', { name: 'Meny', exact: true })).toBeInViewport({ ratio: 1 });
      await header.getByRole('button', { name: /lukk meny/i }).click();
    }
  });

  it('adapts navigation to viewport changes without JavaScript', async () => {
    await render({ width: 1280, props: { showMenuButton: false } });
    await browserExpect(page.getByRole('link', { name: 'Volunteer', exact: true })).toBeVisible();
    await browserExpect(page.getByRole('button', { name: 'Meny', exact: true })).toBeHidden();
    await page.setViewportSize({ width: 375, height: 800 });
    await page.getByRole('button', { name: 'Meny', exact: true }).click();
    await browserExpect(page.getByRole('link', { name: 'Volunteer', exact: true })).toBeVisible();
  });

  it('provides working login links and defers callback-only controls', async () => {
    await render({ props: { showSearch: true, showCta: true, showThemeToggle: true,
      showHeaderExtension: true, showLanguageSwitch: true, showLogin: true, loginHref: '#login' } });
    await browserExpect(page.getByRole('button', { name: /søk|støtt/i })).toHaveCount(0);
    await browserExpect(page.getByRole('switch')).toHaveCount(0);
    await page.getByRole('link', { name: /logg inn/i }).click();
    await browserExpect(page).toHaveURL(/#login$/);
  });

  it('renders the CTA as a working link before JavaScript when ctaHref is set', async () => {
    await render({ props: { showCta: true, ctaHref: '#gi-gave' } });
    const cta = page.getByRole('link', { name: /støtt oss/i });
    await browserExpect(cta).toHaveAttribute('href', '#gi-gave');
    await cta.click();
    await browserExpect(page).toHaveURL(/#gi-gave$/);
  });

  it('switches language through real links without JavaScript when languageHrefs is set', async () => {
    await render({ width: 1280, props: { showHeaderExtension: true, showLanguageSwitch: true,
      languageHrefs: { NO: '#no', EN: '#en' } } });
    await page.getByRole('button', { name: 'Velg språk' }).first().click();
    const english = page.getByRole('link', { name: 'English (EN)' }).first();
    await browserExpect(english).toHaveAttribute('hreflang', 'en');
    await english.click();
    await browserExpect(page).toHaveURL(/#en$/);
  });

  it('closes the language menu with Escape and a click outside without JavaScript', async () => {
    await render({ width: 1280, props: { showHeaderExtension: true, showLanguageSwitch: true,
      languageHrefs: { NO: '#no', EN: '#en' } } });
    const trigger = page.getByRole('button', { name: 'Velg språk' }).first();
    const english = page.getByRole('link', { name: 'English (EN)' }).first();
    await trigger.click();
    await browserExpect(english).toBeVisible();
    await page.keyboard.press('Escape');
    await browserExpect(english).toBeHidden();
    await trigger.click();
    await browserExpect(english).toBeVisible();
    await page.mouse.click(5, 700);
    await browserExpect(english).toBeHidden();
  });

  it.each([
    { where: 'extension bar', width: 1280 },
    { where: 'menu', width: 375 },
  ])('opens, dismisses and follows the language switch in the $where after hydration', async ({ where, width }) => {
    const props: HeaderProps = { showHeaderExtension: true, showLanguageSwitch: true, languageHrefs: { NO: '#no', EN: '#en' } };
    await render({ width, javaScriptEnabled: true, props });
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
    await page.addScriptTag({ type: 'module', content: `import { hydrateHeader } from '/tests/fixtures/header-hydration.ts'; hydrateHeader(${JSON.stringify(props)});` });
    await browserExpect(page.locator('header')).toHaveAttribute('data-enhanced', 'true', { timeout: 10000 });
    const menu = page.getByRole('region', { name: 'Meny', exact: true });
    if (where === 'menu') await page.getByRole('button', { name: 'Meny', exact: true }).click();
    const scope = where === 'menu' ? menu : page.locator('.rk-header__extension');
    const trigger = scope.getByRole('button', { name: 'Velg språk' });
    const english = scope.getByRole('link', { name: 'English (EN)' });
    const tab = engine === webkit && process.platform === 'darwin' ? 'Alt+Tab' : 'Tab';

    await trigger.click();
    await browserExpect(english).toBeVisible();
    await page.keyboard.press(tab);
    await page.keyboard.press(tab);
    await browserExpect(english).toBeFocused();
    await page.keyboard.press('Escape');
    await browserExpect(english).toBeHidden();
    await browserExpect(trigger).toBeFocused();
    if (where === 'menu') await browserExpect(menu).toBeVisible();

    await page.keyboard.press('Enter');
    await browserExpect(english).toBeVisible();
    if (where === 'menu') await menu.click({ position: { x: 5, y: 5 } });
    else await page.mouse.click(5, 5);
    await browserExpect(english).toBeHidden();

    await trigger.focus();
    await page.keyboard.press('Enter');
    await page.keyboard.press(tab);
    await page.keyboard.press(tab);
    await page.keyboard.press('Enter');
    await browserExpect(page).toHaveURL(/#en$/);
    expect(errors).toEqual([]);
  });

  it('links to the search page before JavaScript when searchHref is set', async () => {
    await render({ props: { showSearch: true, searchHref: '/sok' } });
    const search = page.getByRole('link', { name: 'Søk', exact: true });
    await browserExpect(search).toHaveAttribute('href', '/sok');
    await search.click();
    await browserExpect(page).toHaveURL(/\/sok$/);
  });

  it('submits search to searchHref and renders suggestions as links after hydration', async () => {
    const props: HeaderProps = { showSearch: true, searchHref: '/sok',
      searchItems: [{ id: '1', title: 'Frivillig', path: '/frivillig' }] };
    await render({ javaScriptEnabled: true, props });
    await page.addScriptTag({ type: 'module', content: `import { hydrateHeader } from '/tests/fixtures/header-hydration.ts'; hydrateHeader(${JSON.stringify(props)});` });
    await browserExpect(page.locator('header')).toHaveAttribute('data-enhanced', 'true', { timeout: 10000 });
    await page.getByRole('button', { name: 'Åpne søk' }).click();
    await page.getByRole('searchbox').fill('Frivi');
    await browserExpect(page.getByRole('link', { name: 'Frivillig' })).toHaveAttribute('href', '/frivillig');
    await page.getByRole('searchbox').press('Enter');
    await browserExpect(page).toHaveURL(/\/sok\?q=Frivi$/);
  });

  it('keeps the query parameters and fragment of searchHref when submitting', async () => {
    // A GET form replaces the action's query, and a fragment must stay last.
    const props: HeaderProps = { showSearch: true, searchHref: '/sok?scope=artikler#treff' };
    await render({ javaScriptEnabled: true, props });
    await page.addScriptTag({ type: 'module', content: `import { hydrateHeader } from '/tests/fixtures/header-hydration.ts'; hydrateHeader(${JSON.stringify(props)});` });
    await browserExpect(page.locator('header')).toHaveAttribute('data-enhanced', 'true', { timeout: 10000 });
    await page.getByRole('button', { name: 'Åpne søk' }).click();
    await page.getByRole('searchbox').fill('røde kors');
    await page.getByRole('searchbox').press('Enter');
    await browserExpect(page).toHaveURL(/\/sok\?scope=artikler&q=r%C3%B8de\+kors#treff$/);
  });

  it.each([undefined, 'dark'] as const)('preserves a pre-opened menu when hydrating a dark page (scheme: %s)', async (colorScheme) => {
    const picture = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="20" height="20"/%3E';
    const props: HeaderProps = { colorScheme, secondaryLogo: true, secondaryLogoSrc: `${picture}#light`,
      secondaryLogoSrcDark: `${picture}#dark`, secondaryLogoAlt: 'Partner',
      showHeaderExtension: true, showModeToggle: true };
    await render({ javaScriptEnabled: true, props });
    await browserExpect(page.getByRole('img', { name: 'Partner' })).toHaveAttribute('src', `${picture}#${colorScheme ?? 'light'}`);
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
    await page.getByRole('button', { name: /meny/i }).click();
    await page.getByRole('link', { name: 'Contact' }).focus();
    await page.addScriptTag({ type: 'module', content: `import { hydrateHeader } from '/tests/fixtures/header-hydration.ts'; hydrateHeader(${JSON.stringify(props)});` });
    await browserExpect(page.locator('header')).toHaveAttribute('data-enhanced', 'true', { timeout: 10000 });
    await browserExpect(page.getByRole('link', { name: 'Contact' })).toBeVisible();
    await browserExpect(page.getByRole('link', { name: 'Contact' })).toBeFocused();
    await browserExpect(page.getByRole('img', { name: 'Partner' })).toHaveAttribute('src', `${picture}#dark`);
    expect(errors).toEqual([]);
  });
});

describe('Header language switch ids', () => {
  it('stay unique and paired across React roots with similar prefixes', async () => {
    const { renderHeader } = await import('../../../tests/fixtures/header-hydration');
    const props: HeaderProps = { showHeaderExtension: true, showLanguageSwitch: true, languageHrefs: { NO: '#no', EN: '#en' } };
    const html = ['header.1-', 'header1-']
      .map((identifierPrefix) => renderToString(renderHeader(props), { identifierPrefix }))
      .join('');
    const targets = [...html.matchAll(/class="ds-button rk-header__language-link"[^>]*popovertarget="([^"]+)"/gi)].map((m) => m[1]);
    const dropdowns = [...html.matchAll(/<div class="ds-dropdown" id="([^"]+)"/gi)].map((m) => m[1]);
    expect(targets).toHaveLength(4);
    expect(new Set(targets).size).toBe(4);
    expect(dropdowns).toEqual(targets);
  });
});
