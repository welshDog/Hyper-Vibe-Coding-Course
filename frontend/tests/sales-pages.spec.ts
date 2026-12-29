import { test, expect } from '@playwright/test';

// These courses have no lessons yet, so their pages must not show a price or offer a start.
for (const path of ['/courses/html-css', '/courses/component-chaos', '/courses/full-stack']) {
  test(`${path} says coming soon and points to the real course`, async ({ page }) => {
    await page.goto(path);
    const sales = page.locator('main').filter({ hasText: 'What you will ship' }).last();
    await expect(sales.getByText('Coming soon', { exact: true })).toBeVisible();
    await expect(sales).not.toContainText('£');
    await expect(sales.getByRole('link', { name: /start this track/i })).toHaveCount(0);
    await expect(sales.getByRole('link', { name: /open now/i })).toHaveAttribute('href', '/courses');
  });
}
