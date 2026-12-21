import { test, expect } from '@playwright/test';

// Screenshots catch layout and graphic changes that axe contrast checks miss.
// Refresh the Footer baseline when the copyright year changes.
const STORIES = [
  'components-button--primary',
  'components-alert--info',
  'components-header--default',
  'components-footer--default',
  'components-donor--default',
  'components-card--default',
  'components-tag--colors',
  'components-datepicker--calendar-with-selected-date',
  'components-select--default',
  'components-table--zebra-striped',
  'components-tabs--default',
  'components-badge--with-count',
  'components-graphicelement--all-shapes-and-variants',
  'components-switch--grouped',
  'components-textfield--default',
  'components-field--affix-examples',
  'components-fieldset--with-textfields',
  'components-textfield--affix-states',
  'components-avatarstack--default',
  'components-avatarstack--fixed',
  'components-details--default-open',
  'components-details--tinted-group',
  'components-details--tinted-without-frame',
];

// Pass the scheme through globals so the decorator applies it to the preview root.
const SCHEMES = [
  { mode: 'light', suffix: '' },
  { mode: 'dark', suffix: '--dark' },
] as const;

for (const id of STORIES) {
  for (const { mode, suffix } of SCHEMES) {
    test(`story ${id} (${mode})`, async ({ page }) => {
    await page.goto(`/iframe.html?id=${id}&viewMode=story&globals=mode:${mode}`);
    await page.waitForSelector('#storybook-root > *');
    // Reserve scrollbar space so changes in content height cannot shift centered layouts.
    await page.addStyleTag({ content: 'html { overflow-y: scroll !important; }' });
    // Request each weight because document.fonts.ready can resolve before CSS requests the font.
    await page.evaluate(() =>
      Promise.all(
        ['400', '500', '600', '700'].map((w) => document.fonts.load(`${w} 16px "Source Sans 3"`)),
      ),
    );
    await page.waitForFunction(() => document.fonts.check('400 16px "Source Sans 3"'));
    // The decorator applies the scheme after rendering on #storybook-root or its fallback, <html>.
    // Wait for it so dark screenshots cannot capture the initial light theme.
    await page.waitForFunction(
      (expected) =>
        [document.getElementById('storybook-root'), document.documentElement].some(
          (el) => el?.getAttribute('data-color-scheme') === expected,
        ),
      mode,
    );
    // Capture only the story so unrelated page layout changes cannot cause false failures.
    await expect(page.locator('#storybook-root')).toHaveScreenshot(`${id}${suffix}.png`);
    });
  }
}
