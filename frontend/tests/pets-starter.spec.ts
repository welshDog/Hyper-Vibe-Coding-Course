// The free first pet: finish a lesson, pick a pet, name it. No coins, no wallet.
import { test, expect, type Page, type Route } from '@playwright/test'

const FAKE_USER_ID = 'pets-starter-user-id'
const FAKE_JWT = 'pets-starter-jwt'

async function fulfillJson(route: Route, payload: unknown, status = 200) {
  const origin = route.request().headers()['origin'] ?? 'http://localhost:5173'
  await route.fulfill({
    status,
    contentType: 'application/json',
    headers: {
      'access-control-allow-origin': origin,
      'access-control-allow-credentials': 'true',
      'access-control-allow-headers': '*',
      'access-control-allow-methods': 'GET,POST,PATCH,DELETE,OPTIONS',
      vary: 'origin',
    },
    body: JSON.stringify(payload),
  })
}

async function allowCors(route: Route) {
  const origin = route.request().headers()['origin'] ?? 'http://localhost:5173'
  await route.fulfill({
    status: 204,
    headers: {
      'access-control-allow-origin': origin,
      'access-control-allow-credentials': 'true',
      'access-control-allow-headers': '*',
      'access-control-allow-methods': 'GET,POST,PATCH,DELETE,OPTIONS',
      vary: 'origin',
    },
    body: '',
  })
}

function setupAuthMock(page: Page) {
  return page.route('**/auth/v1/**', async (route) => {
    if (route.request().method() === 'OPTIONS') { await allowCors(route); return }
    const url = new URL(route.request().url())
    const user = {
      id: FAKE_USER_ID, aud: 'authenticated', role: 'authenticated', email: 'selection@example.com',
      user_metadata: { full_name: 'Selection Tester', onboarded_at: '2026-01-01T00:00:00.000Z' },
    }
    if (url.pathname.startsWith('/auth/v1/token') || url.pathname.startsWith('/auth/v1/session')) {
      await fulfillJson(route, {
        access_token: FAKE_JWT, token_type: 'bearer', expires_in: 3600, refresh_token: 'selection-refresh', user,
      })
      return
    }
    if (url.pathname.startsWith('/auth/v1/user')) { await fulfillJson(route, user); return }
    await fulfillJson(route, {})
  })
}

const STARTER = {
  id: 'pet-sparkle', pet_id: 'starter_0f8b2c1e', is_starter: true, species_id: 'power_pup', pet_name: 'Sparkle',
  rarity: 'common', stage: 'baby', mood: 'idle', evolution_count: 0, last_evolved_at: null,
  mint_tx_hash: null, ipfs_cid: null, chain_id: null, wallet_address: null, created_at: '2026-12-30T10:00:00.000Z',
  cosmetics: {}, xp: 30,
  hunger: 50, hunger_updated_at: '2026-12-30T10:00:00.000Z',
  cleanliness: 50, cleanliness_updated_at: '2026-12-30T10:00:00.000Z',
  happiness: 50, happiness_updated_at: '2026-12-30T10:00:00.000Z',
  last_play_at: null,
}

type World = { lessonsDone: number; claimAnswer?: unknown; claims: unknown[]; hatched: boolean }

/** A student with 10 coins and no wallet, as after lesson 1. */
async function setupRestMock(page: Page, world: World) {
  await page.route('**/rest/v1/**', async (route) => {
    if (route.request().method() === 'OPTIONS') { await allowCors(route); return }
    const path = new URL(route.request().url()).pathname.replace('/rest/v1/', '')
    const one = Boolean(route.request().headers()['accept']?.includes('application/vnd.pgrst.object+json'))
    if (path === 'rpc/claim_starter_pet') {
      world.claims.push(route.request().postDataJSON())
      const answer = world.claimAnswer ?? { ok: true, id: STARTER.id }
      if ((answer as { ok: boolean }).ok) world.hatched = true
      await fulfillJson(route, answer); return
    }
    if (path === 'pets' || path === 'top_pets') { await fulfillJson(route, world.hatched ? [STARTER] : []); return }
    if (path === 'module_completions') {
      await fulfillJson(route, Array.from({ length: world.lessonsDone }, (_, n) => ({ module_id: `mod-${n + 1}`, completed_at: '2026-12-30T09:00:00.000Z', xp_awarded: 30, coins_awarded: 10 }))); return
    }
    if (path === 'hv_modules') {
      await fulfillJson(route, [
        { id: 'mod-2', code: 'M2', title: 'Second', emoji: null, slug: 'second' },
        { id: 'mod-1', code: 'M1', title: 'First', emoji: null, slug: 'first' },
      ]); return
    }
    const row = path === 'users' ? { id: FAKE_USER_ID, email: 'selection@example.com', broski_tokens: 10, role: 'student', created_at: '2026-12-30T00:00:00.000Z' }
      : path === 'user_xp' ? { user_id: FAKE_USER_ID, total_xp: 30, streak_days: 1 } : null
    await fulfillJson(route, one ? row : row ? [row] : [])
  })
}

async function signIn(page: Page) {
  await page.goto('/login')
  await page.fill('input[name="email"]', 'selection@example.com')
  await page.fill('input[name="password"]', 'Password123!')
  await page.click('button[type="submit"]')
  await expect(page).toHaveURL(/\/dashboard/, { timeout: 20_000 })
}

async function openPets(page: Page, options: Partial<World> = {}) {
  const world: World = { lessonsDone: 1, claims: [], hatched: false, ...options }
  await setupAuthMock(page)
  await setupRestMock(page, world)
  await signIn(page)
  await page.goto('/pets')
  return world
}

test('one lesson done: pick, name and hatch a free pet with no coins or wallet', async ({ page }) => {
  const world = await openPets(page)
  await expect(page.getByRole('heading', { name: /hatch your free pet/i })).toBeVisible({ timeout: 20_000 })

  // Only the 7 pets with no XP lock are offered.
  await expect(page.getByRole('button', { name: /^choose/i })).toHaveCount(7)
  await expect(page.getByRole('button', { name: /unlocks at/i })).toHaveCount(0)
  // None of the blockchain words on the way.
  await expect(page.getByText(/connect wallet|basescan/i).filter({ visible: true })).toHaveCount(0)

  await page.getByRole('button', { name: 'Choose Power Pup' }).click()
  const name = page.getByLabel(/name your power pup/i)
  await name.fill('   ')
  await expect(page.getByRole('button', { name: /give your pet a name first/i })).toBeDisabled()
  await name.fill('  Sparkle ')
  await page.getByRole('button', { name: /hatch sparkle/i }).click()

  await expect(page.getByRole('status').filter({ hasText: 'Sparkle hatched!' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Sparkle', exact: true })).toBeVisible()
  await expect(page.getByRole('heading', { name: /pet care/i })).toBeVisible()
  await expect(page.getByRole('heading', { name: /hatch your free pet/i })).toHaveCount(0)
  expect(world.claims).toEqual([{ p_species_id: 'power_pup', p_pet_name: 'Sparkle' }])

  // Still there on the next visit. A free pet has no blockchain page and no
  // useful id, here or in Top evolvers.
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Sparkle', exact: true })).toBeVisible({ timeout: 20_000 })
  await page.locator('summary').filter({ hasText: 'Top evolvers' }).click()
  await expect(page.getByText('🥇 Top evolver')).toBeVisible()
  await expect(page.getByRole('link', { name: /basescan/i })).toHaveCount(0)
  await expect(page.getByText(/starter_/)).toHaveCount(0)
})

test('no lesson done yet: the page points at lesson 1', async ({ page }) => {
  await openPets(page, { lessonsDone: 0 })
  await expect(page.getByText(/finish your first lesson, then come back/i)).toBeVisible({ timeout: 20_000 })
  await expect(page.getByRole('link', { name: /go to your first lesson/i })).toHaveAttribute('href', '/courses/first')
  await expect(page.getByRole('button', { name: /^choose/i })).toHaveCount(0)
})

test('a refused hatch says why and keeps what was typed', async ({ page }) => {
  await openPets(page, { claimAnswer: { ok: false, error: 'already_have_pet' } })
  await page.getByRole('button', { name: 'Choose Chaos Cat' }).click({ timeout: 20_000 })
  await page.getByLabel(/name your chaos cat/i).fill('Zed')
  await page.getByRole('button', { name: /hatch zed/i }).click()
  await expect(page.getByRole('alert').filter({ hasText: /already have a pet/i })).toBeVisible()
  await expect(page.getByLabel(/name your chaos cat/i)).toHaveValue('Zed')
})

test('hatched but the pet list fails to load: it says so, and Try again works', async ({ page }) => {
  await openPets(page)
  await page.getByRole('button', { name: 'Choose Power Pup' }).click({ timeout: 20_000 })
  await page.getByLabel(/name your power pup/i).fill('Sparkle')
  let broken = true
  await page.route('**/rest/v1/pets**', async (route) => {
    if (broken) await fulfillJson(route, { message: 'down' }, 500)
    else await route.fallback()
  })
  await page.getByRole('button', { name: /hatch sparkle/i }).click()

  await expect(page.getByText('Sparkle hatched!', { exact: false })).toBeVisible({ timeout: 20_000 })
  await expect(page.getByText(/couldn't load your pets/i)).toBeVisible()
  broken = false
  await page.getByRole('button', { name: /try again/i }).click()
  await expect(page.getByRole('heading', { name: 'Sparkle', exact: true })).toBeVisible()
})
