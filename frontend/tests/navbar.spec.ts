import { test, expect, type Page, type Route } from '@playwright/test'

// The top menu stays on one line at every width, signed in or out. When the
// links don't fit, they move into the menu button instead of wrapping.

const NOW = '2026-08-05T10:00:00.000Z'
const user = {
  id: 'navbar-user-id', aud: 'authenticated', role: 'authenticated', email: 'navbar@example.com',
  user_metadata: { full_name: 'Bartholomew-Alexander Tester', onboarded_at: NOW },
}

async function json(route: Route, body: unknown) {
  const preflight = route.request().method() === 'OPTIONS'
  await route.fulfill({
    status: preflight ? 204 : 200,
    contentType: 'application/json',
    headers: {
      'access-control-allow-origin': route.request().headers()['origin'] ?? 'http://localhost:5173',
      'access-control-allow-credentials': 'true',
      'access-control-allow-headers': '*',
      'access-control-allow-methods': 'GET,POST,PATCH,DELETE,OPTIONS',
    },
    body: preflight ? '' : JSON.stringify(body),
  })
}

async function signIn(page: Page) {
  await page.route('**/auth/v1/**', (route) =>
    json(route, /token|session/.test(route.request().url())
      ? { access_token: 'jwt', token_type: 'bearer', expires_in: 3600, refresh_token: 'r', user }
      : user))
  await page.route('**/rest/v1/**', (route) => {
    const path = new URL(route.request().url()).pathname
    const one = Boolean(route.request().headers()['accept']?.includes('vnd.pgrst.object'))
    if (path.endsWith('/module_completions')) {
      const twelveDays = Array.from({ length: 12 }, (_, d) => ({ completed_at: new Date(Date.now() - d * 86_400_000).toISOString() }))
      return json(route, twelveDays)
    }
    const row = path.endsWith('/users')
      ? { id: user.id, email: user.email, full_name: user.user_metadata.full_name, broski_tokens: 12363, role: 'student', avatar_url: null, created_at: NOW }
      : path.endsWith('/user_xp') ? { user_id: user.id, total_xp: 4005, streak_days: 0 }
      : path.endsWith('/user_loyalty_tier') ? { tier: 'silver' }
      : null
    return json(route, one ? row : row ? [row] : [])
  })
  await page.goto('/login')
  await page.fill('input[name="email"]', user.email)
  await page.fill('input[name="password"]', 'Password123!')
  await page.click('button[type="submit"]')
  await expect(page).toHaveURL(/\/dashboard/, { timeout: 20_000 })
}

async function expectOneTidyLine(page: Page, width: number) {
  await page.setViewportSize({ width, height: 800 })
  const wrapped = await page.locator('nav').first().evaluate((nav) => {
    const bar = nav.firstElementChild!.firstElementChild!
    return [...bar.querySelectorAll('a, button, span')]
      .filter((el) => el.checkVisibility() && el.textContent?.trim())
      .filter((el) => {
        const range = document.createRange()
        range.selectNodeContents(el)
        const tops = [...range.getClientRects()].filter((r) => r.width > 0)
        return Math.max(...tops.map((r) => r.top)) >= Math.min(...tops.map((r) => r.bottom))
      })
      .map((el) => el.textContent)
  })
  expect(wrapped, `wrapped at ${width}px`).toEqual([])
  // 56px is the space the page leaves for the XP bar.
  const hud = await page.getByTestId('hud-bar').boundingBox()
  expect(hud!.height, `XP bar height at ${width}px`).toBeLessThanOrEqual(56)
  const spill = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  expect(spill, `sideways scroll at ${width}px`).toBeLessThanOrEqual(0)
}

test('signed-in menu stays on one line at every width', async ({ page }) => {
  await signIn(page)
  await page.goto('/courses')
  await expect(page.getByRole('button', { name: /sign out/i })).toBeVisible({ timeout: 20_000 })
  await expect(page.getByTestId('hud-bar')).toContainText('12-day streak')
  await expect(page.locator('nav').first().getByText('Silver')).toBeVisible()
  for (const width of [1504, 1366, 1280, 1279, 1024, 768, 640, 390]) await expectOneTidyLine(page, width)
})

test('signed-out menu stays on one line at every width', async ({ page }) => {
  await page.goto('/courses')
  await expect(page.getByRole('link', { name: 'Sign in' }).first()).toBeVisible({ timeout: 20_000 })
  for (const width of [1504, 1280, 1024, 1023, 768, 640, 390]) await expectOneTidyLine(page, width)
})

test('the menu button holds everything on smaller screens', async ({ page }) => {
  await signIn(page)
  await page.setViewportSize({ width: 1024, height: 768 })
  await page.goto('/courses')
  await page.getByRole('button', { name: 'Open menu' }).click({ timeout: 20_000 })
  const nav = page.locator('nav').first()
  for (const name of ['Courses', 'Vibe Labs', 'Pets', 'Pricing', 'Leaderboard', 'Dashboard', 'Shop'])
    await expect(nav.getByRole('link', { name })).toBeVisible()
  await expect(nav.getByRole('button', { name: 'Sign out' })).toBeVisible()
  await nav.getByRole('link', { name: /your profile/i }).click()
  await expect(page).toHaveURL(/\/profile/)
})

// Screen readers only announce a change if the status area was already there.
test('the account status area stays on the page for screen readers', async ({ page }) => {
  await signIn(page)
  await page.setViewportSize({ width: 1366, height: 800 })
  await page.goto('/courses')
  await expect(page.getByRole('button', { name: /sign out/i })).toBeVisible({ timeout: 20_000 })
  const status = page.locator('nav').first().getByRole('status')
  await expect(status).toHaveCount(1)
  await expect(status).toHaveAttribute('data-auth-status', 'signed-in')
  const box = await status.boundingBox()
  expect(box!.width, 'hidden from sight').toBeLessThanOrEqual(1)
})
