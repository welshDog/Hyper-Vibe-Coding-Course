import { test, expect, type Page } from '@playwright/test'

// Home and Tokens should only promise things that really happen.

const user = {
  id: 'honest', aud: 'authenticated', role: 'authenticated', email: 'honest@example.com',
  user_metadata: { full_name: 'Honest', onboarded_at: '2026-01-01T00:00:00.000Z' },
}
const profile = { id: user.id, email: user.email, full_name: 'Honest', role: 'student', broski_tokens: 2000 }
const history = [
  { id: 't1', user_id: user.id, amount: -20, reason: 'shop_purchase', created_at: '2026-12-01T10:00:00Z' },
  ...Array.from({ length: 10 }, (_, i) => ({ id: `p${i}`, user_id: user.id, amount: 100, reason: '💰 starter tier purchase — Stripe price price_123', created_at: '2026-11-01T10:00:00Z' })),
]

// Shaped like a sign-in token so it survives a page reload. It opens nothing.
const part = (value: object) => Buffer.from(JSON.stringify(value)).toString('base64url')
const TOKEN = [part({ alg: 'HS256', typ: 'JWT' }), part({ sub: user.id, role: 'authenticated', exp: 4102444800 }), 'c2ln'].join('.')

async function openTokens(page: Page) {
  const headers = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' }
  await page.route('**/auth/v1/**', (route) => {
    const signIn = new URL(route.request().url()).pathname.endsWith('/token')
    return route.fulfill({
      headers,
      json: signIn ? { access_token: TOKEN, token_type: 'bearer', expires_in: 3600, refresh_token: 'fake', user } : user,
    })
  })
  await page.route('**/rest/v1/**', (route) => {
    const path = new URL(route.request().url()).pathname
    const one = Boolean(route.request().headers()['accept']?.includes('vnd.pgrst.object'))
    if (path.endsWith('/users')) return route.fulfill({ headers, json: one ? profile : [profile] })
    if (path.endsWith('/token_transactions')) return route.fulfill({ headers, json: history })
    if (path.endsWith('/hv_modules')) return route.fulfill({ headers, json: [{ id: 'm1', code: 'M1', title: 'Your First Vibe', emoji: null, slug: 'x' }] })
    if (path.endsWith('/module_completions')) return route.fulfill({ headers, json: [{ module_id: 'm1', completed_at: '2026-12-02T10:00:00Z', xp_awarded: 30, coins_awarded: 10 }] })
    if (path.endsWith('/get_or_create_referral_code')) return route.fulfill({ headers, json: 'REF-CODE' })
    return route.fulfill({ headers, json: one ? null : [] })
  })
  // The other tests run with coin packs open. The live site has them closed, so close them here.
  await page.route('**/src/pages/TokensPage.tsx*', async (route) => {
    const response = await route.fetch()
    const body = (await response.text()).replace(/("VITE_TOKEN_PACKS_OPEN":\s*)"true"/, '$1"false"')
    await route.fulfill({ response, body })
  })
  await page.goto('/login')
  await page.fill('input[name="email"]', user.email)
  await page.fill('input[name="password"]', 'Password123')
  await page.click('button[type="submit"]')
  await expect(page).toHaveURL(/\/dashboard/, { timeout: 20_000 })
  await page.goto('/tokens')
  await expect(page.getByRole('heading', { name: 'How to earn' })).toBeVisible({ timeout: 20_000 })
}

test('Home shows real lessons and drops the made-up claims', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible({ timeout: 20_000 })
  await expect(page.locator('a[href="/courses/designing-your-focus-zone"]')).toHaveCount(1)
  await expect(page.locator('a[href="/courses/full-stack-vibe"]')).toHaveCount(1)
  await expect(page.locator('a[href="/courses/soulful-entities-ai-pets"]')).toHaveCount(1)
  // The sample progress card has to say it is a sample.
  await expect(page.getByText('EXAMPLE · AFTER LESSON 3')).toBeVisible()
  await expect(page.locator('body')).not.toContainText(/29 AI agents|on-chain|you sleep|systems green|agent listen|Qwen|· LIVE/i)
})

test('Tokens lists only rewards and buys that exist, and sells nothing while payments are closed', async ({ page }) => {
  await openTokens(page)
  await expect(page.getByText('+10 to +160')).toBeVisible()
  // Newest first, with lesson coins in among the rest.
  await expect(page.getByRole('row').nth(1)).toContainText('📚 Your First Vibe')
  await expect(page.getByRole('row').nth(1)).toContainText('+10')
  await expect(page.getByRole('row').nth(2)).toContainText('🛒 Shop purchase')
  await expect(page.getByRole('row')).toHaveCount(11)
  await page.getByRole('button', { name: 'Show all 12' }).click()
  await expect(page.getByRole('row')).toHaveCount(13)
  await expect(page.locator('main')).not.toContainText('price_123')
  await expect(page.getByRole('button', { name: /^Buy for/ })).toHaveCount(0)
  await expect(page.getByText('token packs')).toHaveCount(0)
  await expect(page.locator('main')).not.toContainText(/capstone|streak \+|7-day|1-to-1|Prompt Pack|deep-dive|both win/i)
})

test('the old waitlist link goes to the open course, and Pricing promises real help', async ({ page }) => {
  await page.goto('/early-access')
  await expect(page).toHaveURL(/:\d+\/$/, { timeout: 20_000 })
  await page.goto('/pricing')
  await expect(page.getByText('Ask in our Discord')).toBeVisible({ timeout: 20_000 })
  await expect(page.locator('body')).not.toContainText('24/7')
})

test('Privacy says pet chat goes to Anthropic', async ({ page }) => {
  await page.goto('/privacy')
  await expect(page.getByRole('heading', { name: /Pet Chat Uses AI/ })).toBeVisible({ timeout: 20_000 })
  await expect(page.getByText(/Your message goes to Claude, an AI made by Anthropic/)).toBeVisible()
})

test('Privacy and Terms give the real contact address', async ({ page }) => {
  for (const path of ['/privacy', '/terms']) {
    await page.goto(path)
    await expect(page.getByRole('link', { name: 'hello@hypervibe.online' })).toHaveAttribute('href', 'mailto:hello@hypervibe.online', { timeout: 20_000 })
  }
})
