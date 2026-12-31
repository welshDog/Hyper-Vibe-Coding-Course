import { test, expect } from '@playwright/test'

// Paying without an account must lead to making one, with the right email.
test('someone who paid signed out is told to sign up with the same email', async ({ page }) => {
  await page.goto('/payment-success')
  await expect(page.getByRole('heading', { name: 'One more step' })).toBeVisible({ timeout: 20_000 })
  await expect(page.getByText('same email you paid with')).toBeVisible()
  await expect(page.getByRole('link', { name: 'Log in', exact: true }).last()).toHaveAttribute('href', '/login')
  await page.getByRole('link', { name: 'Create my account →' }).click()
  await expect(page).toHaveURL(/\/register$/)
})
