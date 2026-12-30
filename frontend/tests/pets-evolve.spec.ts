import { test, expect, type Page, type Route } from '@playwright/test'

// A pet that has earned a stage keeps its old look until the owner presses
// Evolve, and every part of /pets agrees on which stage it is at.

const USER_ID = 'pets-evolve-user-id'
const NOW = '2026-08-05T10:00:00.000Z'

const user = {
  id: USER_ID, aud: 'authenticated', role: 'authenticated', email: 'evolve@example.com',
  user_metadata: { full_name: 'Evolve Tester', onboarded_at: '2026-01-01T00:00:00.000Z' },
}

const bolt = {
  id: 'pet-bolt', pet_id: 'broski_2', species_id: 'hyper_hamster', pet_name: 'Bolt',
  rarity: 'uncommon', stage: 'baby', mood: 'idle', evolution_count: 0, last_evolved_at: null as string | null,
  mint_tx_hash: '0xbolt', ipfs_cid: 'cid', chain_id: 84532, created_at: NOW, cosmetics: {}, xp: 3182,
  hunger: 50, hunger_updated_at: NOW, cleanliness: 50, cleanliness_updated_at: NOW,
  happiness: 50, happiness_updated_at: NOW, last_play_at: null,
}

async function json(route: Route, body: unknown) {
  await route.fulfill({
    status: route.request().method() === 'OPTIONS' ? 204 : 200,
    contentType: 'application/json',
    headers: {
      'access-control-allow-origin': route.request().headers()['origin'] ?? 'http://localhost:5173',
      'access-control-allow-credentials': 'true',
      'access-control-allow-headers': '*',
      'access-control-allow-methods': 'GET,POST,PATCH,DELETE,OPTIONS',
    },
    body: route.request().method() === 'OPTIONS' ? '' : JSON.stringify(body),
  })
}

async function openPets(page: Page, evolveResult: Record<string, unknown> = { ok: true }) {
  const pet = { ...bolt }
  const calls: unknown[] = []

  await page.route('**/auth/v1/**', (route) =>
    json(route, /token|session/.test(route.request().url())
      ? { access_token: 'jwt', token_type: 'bearer', expires_in: 3600, refresh_token: 'r', user }
      : user))
  await page.route('**/rest/v1/**', async (route) => {
    const path = new URL(route.request().url()).pathname
    const one = Boolean(route.request().headers()['accept']?.includes('vnd.pgrst.object'))
    if (path.endsWith('/rpc/evolve_pet') && route.request().method() === 'POST') {
      calls.push(route.request().postDataJSON())
      if (evolveResult.ok) Object.assign(pet, { stage: 'shipper', evolution_count: 1, last_evolved_at: NOW })
      return json(route, evolveResult)
    }
    if (path.endsWith('/users')) {
      const row = { id: USER_ID, email: user.email, broski_tokens: 200, role: 'student', created_at: NOW }
      return json(route, one ? row : [row])
    }
    if (path.endsWith('/user_xp')) {
      const row = { user_id: USER_ID, total_xp: 3182, streak_days: 2 }
      return json(route, one ? row : [row])
    }
    if (path.endsWith('/pets')) return json(route, [pet])
    return json(route, one || path.includes('/rpc/') ? null : [])
  })

  await page.goto('/login')
  await page.fill('input[name="email"]', user.email)
  await page.fill('input[name="password"]', 'Password123!')
  await page.click('button[type="submit"]')
  await expect(page).toHaveURL(/\/dashboard/, { timeout: 20_000 })
  await page.goto('/pets')
  await expect(page.getByText('Stage: Baby')).toBeVisible({ timeout: 20_000 })
  return calls
}

const heroArt = (page: Page) => page.getByTestId('pet-portrait-art')
const chatButton = (page: Page) => page.getByRole('button', { name: /open chat with/i })

test('every part of the page agrees while a stage is waiting', async ({ page }) => {
  await openPets(page)

  await expect(heroArt(page)).toHaveAttribute('src', '/pets/hyper_hamster/evo1.webp')
  await expect(page.locator('[aria-current="step"]')).toContainText('Baby')
  await expect(page.getByText('Ready to evolve: Shipper')).toBeVisible()
  await expect(page.getByText('Ready now:')).toContainText('Shipper')
  await expect(page.getByText(/evolves automatically|automatically levels up|multiplied BROski/i)).toHaveCount(0)

  // The button comes before the picture, so nobody has to scroll to find it.
  const button = await page.getByRole('button', { name: /evolve into shipper/i }).boundingBox()
  const art = await heroArt(page).boundingBox()
  expect(button!.y).toBeLessThan(art!.y)
})

test('pressing Evolve reveals the new look everywhere', async ({ page }) => {
  const calls = await openPets(page)
  await page.getByRole('button', { name: /evolve into shipper/i }).click()

  const reveal = page.getByRole('dialog', { name: /bolt evolved/i })
  await expect(reveal).toBeVisible()
  await expect(reveal.getByRole('img', { name: /shipper/i })).toHaveAttribute('src', '/pets/hyper_hamster/evo4.webp')
  expect(calls).toEqual([{ p_pet_id: 'pet-bolt' }])

  await reveal.getByRole('button', { name: /meet the new bolt/i }).click()
  await expect(reveal).toHaveCount(0)
  await expect(heroArt(page)).toHaveAttribute('src', '/pets/hyper_hamster/evo4.webp')
  await expect(page.locator('[aria-current="step"]')).toContainText('Shipper')
  await expect(page.getByRole('button', { name: /evolve into/i })).toHaveCount(0)
  await expect(chatButton(page).locator('img').first()).toHaveAttribute('src', '/pets/hyper_hamster/evo4.webp')
})

test('a failed evolve says so and changes nothing', async ({ page }) => {
  await openPets(page, { ok: false, error: 'not_enough_xp' })
  await page.getByRole('button', { name: /evolve into shipper/i }).click()

  await expect(page.getByText(/evolving didn't work/i)).toBeVisible()
  await expect(page.getByRole('dialog', { name: /evolved/i })).toHaveCount(0)
  await expect(heroArt(page)).toHaveAttribute('src', '/pets/hyper_hamster/evo1.webp')
})

test('the chat bubble shows the pet itself', async ({ page }) => {
  await openPets(page)
  const art = chatButton(page).getByTestId('pet-bubble').locator('img').last()
  await expect(art).toHaveAttribute('src', '/pets/hyper_hamster/evo1.webp')
  await expect.poll(() => art.evaluate((i: HTMLImageElement) => i.naturalWidth)).toBeGreaterThan(0)
})

test('signed-out visitors see one demo pet at one stage', async ({ page }) => {
  await page.goto('/pets')
  await expect(page.getByText('Stage: Learner')).toBeVisible({ timeout: 20_000 })
  await expect(page.locator('[aria-current="step"]')).toContainText('Learner')
  await expect(page.getByRole('heading', { name: /evolution path/i })).toHaveCount(1)
  await expect(page.getByText('broski_demo')).toHaveCount(0)
  await expect(page.getByText(/forever/i)).toHaveCount(0)
})

test('every species has all five pictures', async ({ request }) => {
  const species = [
    'apex_dragon', 'blizzard_lizard', 'chaos_cat', 'cyber_fox', 'gigabyte_guinea_pig',
    'hyper_beam_bunny', 'hyper_hamster', 'hyperfocus_horse', 'power_pup', 'sonic_spider',
  ]
  for (const s of species) {
    for (let n = 1; n <= 5; n++) {
      const res = await request.get(`/pets/${s}/evo${n}.webp`)
      expect(res.headers()['content-type'], `${s} evo${n}`).toBe('image/webp')
    }
  }
})
