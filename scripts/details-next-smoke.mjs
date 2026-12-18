import { expect } from '@playwright/test';

export async function verifyNextDetails(page, origin) {
  for (const styled of [true, false]) {
    if (!styled) await page.route('**/*.css*', route => route.fulfill({ contentType: 'text/css', body: '' }));
    try {
      await page.goto(`${origin}/details/`);
      const rows = page.locator('main details');
      const first = rows.first();
      const summary = first.locator('summary');
      await expect(rows.nth(1)).toHaveAttribute('open', '');
      if (styled) {
        await expect(summary).toHaveCSS('border-top-left-radius', '20px');
        await expect(summary).toHaveCSS('padding-top', '16px');
      }
      await summary.focus();
      await page.keyboard.press('Enter');
      await expect(first).toHaveAttribute('open', '');
      await expect(first.getByRole('link', { name: 'Contact us' })).toBeVisible();
      await page.keyboard.press('Space');
      await expect(first).not.toHaveAttribute('open');
      await summary.click();
      await first.getByRole('link', { name: 'Contact us' }).click();
      await expect(page.getByRole('heading', { name: 'About page' })).toBeVisible();
    } finally {
      if (!styled) await page.unroute('**/*.css*');
    }
  }
}
