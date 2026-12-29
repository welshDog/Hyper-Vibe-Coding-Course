import { test, expect } from '@playwright/test';
import { lessonStreak } from '../src/lib/streak';
import { isLiveLink } from '../src/lib/stripe-links';

const at = (year: number, month: number, day: number, hour = 12) => new Date(year, month - 1, day, hour).toISOString();

test.describe('lesson streak', () => {
  const now = new Date(2026, 11, 29, 9);

  test('counts days in a row, not lessons', () => {
    expect(lessonStreak([at(2026, 12, 28), at(2026, 12, 28, 20), at(2026, 12, 29, 1)], now)).toBe(2);
  });

  test('yesterday keeps a streak alive, a missed day ends it', () => {
    expect(lessonStreak([at(2026, 12, 27), at(2026, 12, 28)], now)).toBe(2);
    expect(lessonStreak([at(2026, 12, 26), at(2026, 12, 27)], now)).toBe(0);
    expect(lessonStreak([at(2026, 12, 26), at(2026, 12, 28), at(2026, 12, 29)], now)).toBe(2);
  });

  test('nothing finished is no streak, and it runs over a new year', () => {
    expect(lessonStreak([], now)).toBe(0);
    expect(lessonStreak([at(2026, 12, 30), at(2026, 12, 31), at(2027, 1, 1)], new Date(2027, 0, 1, 18))).toBe(3);
  });
});

test('only real Stripe links can open a plan', () => {
  expect(isLiveLink('https://buy.stripe.com/abc123')).toBe(true);
  expect(isLiveLink('https://buy.stripe.com/test_abc123')).toBe(false);
  expect(isLiveLink('')).toBe(false);
  expect(isLiveLink(undefined)).toBe(false);
});

test('pricing says the course is free and never leads to a test checkout', async ({ page }) => {
  await page.goto('/pricing');
  await expect(page.getByRole('heading', { name: 'The whole course is free' })).toBeVisible();
  // Starter has a Stripe test link in the test setup, Pro has a real-looking one.
  await expect(page.locator('a[href*="/test_"]')).toHaveCount(0);
  await expect(page.getByRole('article').filter({ hasText: 'Starter' })).toContainText('Opening soon');
  await expect(page.getByRole('link', { name: /Get Pro/ })).toHaveAttribute('href', 'https://buy.stripe.com/e2e');
  await page.getByRole('link', { name: /Start lesson 1/ }).click();
  await expect(page).toHaveURL(/\/courses$/);
});
