import { test, expect, type Page } from '@playwright/test'

// Dashboard and Profile show the real course, badges and purchases.

const user = {
  id: 'learner', aud: 'authenticated', role: 'authenticated', email: 'learner@example.com',
  user_metadata: { full_name: 'Learner', onboarded_at: '2026-01-01T00:00:00.000Z' },
}
const profile = { id: user.id, email: user.email, full_name: 'Learner', role: 'student', broski_tokens: 120, created_at: '2026-07-01T12:00:00Z' }
const part = (value: object) => Buffer.from(JSON.stringify(value)).toString('base64url')
// Shaped like a sign-in token so it survives a page reload. It opens nothing.
const TOKEN = [part({ alg: 'HS256', typ: 'JWT' }), part({ sub: user.id, role: 'authenticated', exp: 4102444800 }), 'c2ln'].join('.')

// Out of order on purpose: M10 must not come before M2.
const lessons = [1, 10, 11, 12, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => ({ id: `m${n}`, code: `M${n}`, title: `Lesson title ${n}`, emoji: '🌱', slug: `lesson-${n}` }))
const finished = (n: number, day: number) => ({ module_id: `m${n}`, completed_at: `2026-12-${String(day).padStart(2, '0')}T12:00:00Z`, xp_awarded: 10, coins_awarded: 5 })
const bought = (id: string, name: string, category: string, metadata: object = {}, used_at: string | null = null) =>
  ({ id, item_id: id, spent_tokens: 30, purchased_at: '2026-12-01T10:00:00Z', used_at, fulfillment_metadata: null, shop_items: { name, category, metadata } })

async function open(page: Page, path: string, data: { done?: object[]; purchases?: object[]; broken?: boolean } = {}) {
  const headers = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' }
  await page.route('**/auth/v1/**', (route) => {
    const signIn = new URL(route.request().url()).pathname.endsWith('/token')
    return route.fulfill({ headers, json: signIn ? { access_token: TOKEN, token_type: 'bearer', expires_in: 3600, refresh_token: 'fake', user } : user })
  })
  await page.route('**/rest/v1/**', (route) => {
    const table = new URL(route.request().url()).pathname.split('/').pop()
    const one = Boolean(route.request().headers()['accept']?.includes('vnd.pgrst.object'))
    if (table === 'users') return route.fulfill({ headers, json: one ? profile : [profile] })
    if (table === 'hv_modules') return route.fulfill({ headers, json: lessons })
    if (table === 'module_completions') {
      return data.broken && route.request().method() === 'GET'
        ? route.fulfill({ headers, status: 500, json: { message: 'down' } })
        : route.fulfill({ headers, json: data.done ?? [] })
    }
    if (table === 'shop_purchases') return route.fulfill({ headers, json: data.purchases ?? [] })
    // An old course, joined and never started. It must stay off both pages.
    if (table === 'enrollments') return route.fulfill({ headers, json: [{ id: 'e1', course_id: 'c1', progress_percentage: 0, courses: { title: 'Component Chaos Lab' } }] })
    if (table === 'get_or_create_referral_code') return route.fulfill({ headers, json: 'REF-CODE' })
    return route.fulfill({ headers, json: one ? null : [] })
  })
  await page.goto('/login')
  await page.fill('input[name="email"]', user.email)
  await page.fill('input[name="password"]', 'Password123')
  await page.click('button[type="submit"]')
  await expect(page).toHaveURL(/\/dashboard/, { timeout: 20_000 })
  if (path !== '/dashboard') await page.goto(path)
  await expect(page.getByRole('heading', { name: 'My learning' })).toBeVisible({ timeout: 20_000 })
}

test('Dashboard points at the next real lesson', async ({ page }) => {
  await open(page, '/dashboard', { done: [finished(1, 1)] })
  const card = page.getByTestId('my-course')
  await expect(card).toContainText('Carry on here')
  await expect(card).toContainText('Lesson title 2')
  await expect(card).toContainText('1 of 12 lessons finished')
  await expect(card.getByRole('link')).toHaveAttribute('href', '/courses/lesson-2')
  await expect(page.getByText('Component Chaos Lab')).toHaveCount(0)
})

test('a brand new student is told where to start', async ({ page }) => {
  await open(page, '/dashboard')
  await expect(page.getByTestId('my-course')).toContainText('Start here')
  await expect(page.getByTestId('my-course').getByRole('link')).toHaveAttribute('href', '/courses/lesson-1')
})

test('Profile shows real badges, and how to get the rest', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await open(page, '/profile', { done: [finished(1, 1), finished(2, 2), finished(3, 3), finished(4, 3)] })
  await expect(page.getByText('4/12', { exact: true })).toBeVisible()
  const badge = (name: string) => page.getByRole('listitem').filter({ hasText: name })
  for (const name of ['First Vibe', 'Shipper', 'On a Roll']) await expect(badge(name)).toContainText('✓ Earned')
  await expect(badge('Halfway There')).toContainText('Finish 6 lessons')
  await expect(badge('Locked In')).toContainText('7 days in a row')
  await expect(badge('Hyper')).toContainText('Finish all 12 lessons')
  await expect(page.getByText('Component Chaos Lab')).toHaveCount(0)
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0)
})

test('finishing everything leads to the certificate', async ({ page }) => {
  await open(page, '/profile', { done: lessons.map((_, i) => finished(i + 1, i + 1)) })
  await expect(page.getByTestId('my-course').getByRole('link', { name: /certificate/ })).toHaveAttribute('href', '/courses/complete')
  await expect(page.getByText('✓ Earned')).toHaveCount(6)
})

test('purchases have their names and say what to do with them', async ({ page }) => {
  await open(page, '/profile', { purchases: [
    bought('1', 'Flame Aura', 'pet_aura'),
    bought('2', 'Hyper Kibble', 'pet_boost', { effect_type: 'boost' }),
    bought('3', 'Hyper Donut', 'food', { effect_type: 'feed' }, '2026-12-02T10:00:00Z'),
    bought('4', 'Redemption Core', 'sacred'),
    bought('5', 'The Deploy Button', 'toys'),
    bought('6', 'Agent Sandbox Access', 'agent_access', { type: 'agent_access' }),
    bought('7', 'Code Review', 'coaching'),
  ] })
  const row = (name: string) => page.getByRole('row').filter({ hasText: name })
  await expect(row('Flame Aura').getByRole('link', { name: 'Put it on your pet →' })).toHaveAttribute('href', '/pets')
  await expect(row('Hyper Kibble').getByRole('link', { name: 'Use it on your pet →' })).toHaveAttribute('href', '/pets')
  await expect(row('Hyper Donut')).toContainText('Used')
  await expect(row('Redemption Core')).toContainText('In your collection')
  await expect(row('The Deploy Button')).toContainText('In your collection')
  await expect(row('Agent Sandbox Access')).toContainText('Not ready yet')
  await expect(row('Code Review')).toHaveCount(0)
  await page.getByRole('button', { name: 'Show all 7 purchases' }).click()
  await expect(row('Code Review')).toContainText("We'll message you on Discord")
})

test('if progress will not load, nobody is told they have none', async ({ page }) => {
  await open(page, '/profile', { broken: true })
  await expect(page.getByText("Couldn't load your lessons just now.")).toBeVisible({ timeout: 20_000 })
  await expect(page.getByText("Couldn't load your badges just now.")).toBeVisible()
})

if (process.env.SHOTS) {
  for (const [path, width] of [['/dashboard', 1366], ['/profile', 1366], ['/profile', 390]] as const) {
    test(`picture ${path} ${width}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 })
      await open(page, path, { done: [finished(1, 1), finished(2, 2), finished(3, 3)], purchases: [
        bought('1', 'Flame Aura', 'pet_aura'), bought('2', 'Hyper Kibble', 'pet_boost', { effect_type: 'boost' }),
        bought('3', 'Hyper Donut', 'food', { effect_type: 'feed' }, 'x'), bought('4', 'Redemption Core', 'sacred')] })
      await page.waitForTimeout(1200)
      await page.screenshot({ path: `${process.env.SHOTS}/dp${path.slice(1)}-${width}.png`, fullPage: true })
    })
  }
}

test('deleting an account needs the word typed, then signs out', async ({ page }) => {
  let calls = 0
  let answer: object = { error: 'monthly_plan' }
  await open(page, '/profile')
  await page.route('**/rest/v1/rpc/delete_my_account', (route) => {
    if (route.request().method() === 'POST') calls++
    return route.fulfill({ headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' }, json: answer })
  })
  await page.getByRole('button', { name: 'Delete my account' }).click()
  const last = page.getByRole('button', { name: 'Delete for good' })
  await expect(last).toBeDisabled()
  if (process.env.SHOTS) await page.locator('section', { has: last }).screenshot({ path: `${process.env.SHOTS}/delete.png` })
  await page.getByRole('button', { name: 'Keep my account' }).click()
  await page.getByRole('button', { name: 'Delete my account' }).click()

  await page.getByLabel('Type the word delete').fill('Delete ')
  await last.click()
  await expect(page.getByRole('alert')).toContainText('nothing was deleted')
  expect(calls).toBe(1)

  answer = { deleted: true }
  await last.click()
  await expect(page.getByRole('heading', { name: 'Your account is deleted' })).toBeVisible({ timeout: 20_000 })
  await expect(page).toHaveURL(/\/account-deleted$/)
  expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => k.includes('auth-token')))).toEqual([])
})
