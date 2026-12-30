import { test, expect, type Page } from '@playwright/test'

// Pet Boosters do what they say. The pretend database below answers like
// use_pet_booster(); the real rules are checked in supabase/tests/working_boosters.sql.

const user = {
  id: 'booster', aud: 'authenticated', role: 'authenticated', email: 'booster@example.com',
  user_metadata: { full_name: 'Booster', onboarded_at: '2026-01-01T00:00:00.000Z' },
}
const profile = { id: user.id, email: user.email, full_name: 'Booster', role: 'student', broski_tokens: 500 }
const part = (value: object) => Buffer.from(JSON.stringify(value)).toString('base64url')
// Shaped like a sign-in token so it survives a page reload. It opens nothing.
const TOKEN = [part({ alg: 'HS256', typ: 'JWT' }), part({ sub: user.id, role: 'authenticated', exp: 4102444800 }), 'c2ln'].join('.')

const old = '2026-08-01T00:00:00.000Z'
const newPet = () => ({
  id: 'pet-1', pet_id: 'starter_1', is_starter: true, species_id: 'power_pup', pet_name: 'Sparkle', rarity: 'common',
  stage: 'baby', mood: 'idle', evolution_count: 0, last_evolved_at: null, mint_tx_hash: null, ipfs_cid: null, chain_id: null,
  created_at: old, cosmetics: {}, xp: 100, hunger: 50, hunger_updated_at: old, cleanliness: 50, cleanliness_updated_at: old,
  happiness: 50, happiness_updated_at: old, last_play_at: null, xp_boost_until: null as string | null,
  care_boost_until: null as string | null, party_until: null as string | null, is_quantum: false,
})
const owned = (id: string, name: string, booster: string) =>
  ({ id, item_id: `item-${booster}`, shop_items: { id: `item-${booster}`, name, image_url: null, metadata: { effect_type: 'boost', booster } } })
const hours = (n: number) => new Date(Date.now() + n * 3_600_000).toISOString()

async function openPets(page: Page, bag: ReturnType<typeof owned>[], pet = newPet(), answer?: object) {
  const headers = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' }
  await page.route('**/auth/v1/**', (route) => {
    const signIn = new URL(route.request().url()).pathname.endsWith('/token')
    return route.fulfill({ headers, json: signIn ? { access_token: TOKEN, token_type: 'bearer', expires_in: 3600, refresh_token: 'fake', user } : user })
  })
  await page.route('**/rest/v1/**', (route) => {
    const path = new URL(route.request().url()).pathname
    const one = Boolean(route.request().headers()['accept']?.includes('vnd.pgrst.object'))
    if (path.endsWith('/users')) return route.fulfill({ headers, json: one ? profile : [profile] })
    if (path.endsWith('/pets')) return route.fulfill({ headers, json: [pet] })
    if (path.endsWith('/shop_purchases')) return route.fulfill({ headers, json: bag })
    if (path.endsWith('/rpc/use_pet_booster') && route.request().method() === 'POST') {
      if (answer) return route.fulfill({ headers, json: answer })
      const { p_purchase_id } = route.request().postDataJSON()
      const [used] = bag.splice(bag.findIndex((b) => b.id === p_purchase_id), 1)
      const booster = used.shop_items.metadata.booster
      if (booster === 'evolve') Object.assign(pet, { stage: 'learner', xp: 500, evolution_count: 1 })
      if (booster === 'double_xp') pet.xp_boost_until = hours(48)
      if (booster === 'care_x5') Object.assign(pet, { care_boost_until: hours(24), hunger: 100, hunger_updated_at: hours(0) })
      if (booster === 'party') Object.assign(pet, { party_until: hours(24), happiness: 100, happiness_updated_at: hours(24) })
      if (booster === 'quantum') pet.is_quantum = true
      if (booster === 'feast') Object.assign(pet, { hunger: 100, hunger_updated_at: hours(0) })
      return route.fulfill({ headers, json: { ok: true, booster, stage: pet.stage } })
    }
    return route.fulfill({ headers, json: one ? null : [] })
  })
  await page.goto('/login')
  await page.fill('input[name="email"]', user.email)
  await page.fill('input[name="password"]', 'Password123')
  await page.click('button[type="submit"]')
  await expect(page).toHaveURL(/\/dashboard/, { timeout: 20_000 })
  await page.goto('/pets')
  await expect(page.getByRole('heading', { name: 'Pet Care' })).toBeVisible({ timeout: 20_000 })
  return page.getByTestId('pet-boosters')
}
const useIt = (page: Page, name: string) => page.getByRole('button', { name: `Use ${name} on Sparkle` })

test('timed boosters show what they do and how long is left', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  const panel = await openPets(page, [
    owned('a', 'XP Booster', 'double_xp'), owned('b', 'XP Booster', 'double_xp'),
    owned('c', 'Hyper Kibble', 'care_x5'), owned('d', 'Happiness Max', 'party'),
  ])
  await expect(panel.getByText('XP Booster ×2')).toBeVisible()
  await useIt(page, 'XP Booster').click()
  await expect(panel.getByRole('status')).toHaveText('Double XP is on! Lessons feed Sparkle twice as much for 48 hours.')
  await expect(panel.getByText(/⚡ Double XP · 4[78]h left/)).toBeVisible()
  await expect(panel.getByText('XP Booster', { exact: true })).toBeVisible() // one used, one left

  await useIt(page, 'Hyper Kibble').click()
  await expect(panel.getByText(/🍖 5× care XP · 2[34]h left/)).toBeVisible()
  await expect(page.getByRole('progressbar', { name: 'Hunger' })).toHaveAttribute('aria-valuenow', '100')

  await expect(page.getByTestId('pet-portrait-party')).toHaveCount(0)
  await useIt(page, 'Happiness Max').click()
  await expect(page.getByTestId('pet-portrait-party')).toBeVisible()
  await expect(page.getByTestId('pet-care-section').getByText('Hype')).toBeVisible()
  await expect(page.getByRole('progressbar', { name: 'Happiness' })).toHaveAttribute('aria-valuenow', '100')
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0)
})

test('the potion evolves the pet with the big reveal, and the shard makes it glow', async ({ page }) => {
  await openPets(page, [owned('p', 'Evolution Potion', 'evolve'), owned('q', 'Quantum Shard', 'quantum')])
  await useIt(page, 'Evolution Potion').click()
  const reveal = page.getByRole('dialog', { name: 'Sparkle evolved!' })
  await expect(reveal).toBeVisible()
  await expect(reveal).toContainText('Learner')
  await reveal.getByRole('button').click()

  await expect(page.getByTestId('pet-portrait-quantum')).toHaveCount(0)
  await useIt(page, 'Quantum Shard').click()
  await expect(page.getByTestId('pet-portrait-quantum')).toBeAttached()
  await expect(page.getByText('🔷 Quantum', { exact: true })).toBeVisible()
})

test('a booster that would be wasted is kept, with a reason', async ({ page }) => {
  const panel = await openPets(page, [owned('p', 'Evolution Potion', 'evolve')], { ...newPet(), xp: 600 }, { ok: false, error: 'evolve_free_first' })
  await useIt(page, 'Evolution Potion').click()
  await expect(panel.getByRole('status')).toContainText('can already evolve for free')
  await expect(useIt(page, 'Evolution Potion')).toBeEnabled()
})

test('no boosters and nothing running means no panel', async ({ page }) => {
  const panel = await openPets(page, [], { ...newPet(), xp_boost_until: old })
  await expect(panel).toHaveCount(0)
})

if (process.env.SHOTS) {
  for (const width of [1366, 390]) {
    test(`picture ${width}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 })
      await openPets(page, [owned('p', 'Evolution Potion', 'evolve'), owned('a', 'XP Booster', 'double_xp'), owned('t', 'Legendary Vibe Treat', 'feast')],
        { ...newPet(), is_quantum: true, party_until: hours(23.5), care_boost_until: hours(5), happiness: 100, happiness_updated_at: hours(23.5) })
      await page.waitForTimeout(1500)
      await page.screenshot({ path: `${process.env.SHOTS}/boost-${width}.png`, fullPage: true })
    })
  }
}
