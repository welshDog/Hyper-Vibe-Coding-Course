import { readFileSync } from 'node:fs'
import { test, expect, type Page } from '@playwright/test'

// Lesson 1's "make it now" box: change real code, watch the page change.

const STARTER = `<h1>Hello, I made this!</h1>
<p>My first web page.</p>
<button onclick="say.textContent = '🎉 It works!'">Press me</button>
<p id="say"></p>

<style>
  body {
    background: purple;
    color: white;
  }
</style>`

const lesson = {
  id: 'mod-1', code: 'M1', title: 'First', emoji: null, level: 'Beginner', xp_reward: 30, coin_reward: 10,
  slug: 'first', summary: null, script_path: 'x', content: '# First\n\nHello.\n\n```make-it-now\n' + STARTER + '\n```\n',
}

// The live site's own security rules, so the preview is tested under them.
const rules = JSON.stringify(JSON.parse(readFileSync(new URL('../vercel.json', import.meta.url), 'utf8')))
const csp = /"Content-Security-Policy","value":"([^"]+)"/.exec(rules)![1]

// Not a real key: only shaped like one, so the sign-in survives a page reload.
const part = (value: object) => Buffer.from(JSON.stringify(value)).toString('base64url')
const TOKEN = [part({ alg: 'HS256', typ: 'JWT' }), part({ sub: 'maker', role: 'authenticated', exp: 4102444800 }), 'c2ln'].join('.')

async function openLesson(page: Page, content = lesson.content) {
  const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' }
  const user = {
    id: 'maker', aud: 'authenticated', role: 'authenticated', email: 'maker@example.com',
    user_metadata: { full_name: 'Maker', onboarded_at: '2026-01-01T00:00:00.000Z' },
  }
  await page.route('**/auth/v1/**', (route) => {
    const signIn = new URL(route.request().url()).pathname.endsWith('/token')
    const session = { access_token: TOKEN, token_type: 'bearer', expires_in: 3600, refresh_token: 'fake', user }
    return route.fulfill({ status: 200, headers: cors, json: signIn ? session : user })
  })
  await page.route('**/rest/v1/**', (route) => {
    const path = new URL(route.request().url()).pathname
    const one = Boolean(route.request().headers()['accept']?.includes('vnd.pgrst.object'))
    const profile = { id: user.id, email: user.email, full_name: 'Maker', role: 'student', broski_tokens: 0 }
    const row = path.endsWith('/hv_modules') ? { ...lesson, content } : path.endsWith('/users') ? profile : null
    return route.fulfill({
      status: 200,
      headers: cors,
      json: one ? row : row ? [row] : [],
    })
  })
  await page.route('**/courses/first', async (route) => {
    const response = await route.fetch()
    await route.fulfill({ response, headers: { ...response.headers(), 'content-security-policy': csp } })
  })
  // Lessons are for signed-in students.
  await page.goto('/login')
  await page.fill('input[name="email"]', user.email)
  await page.fill('input[name="password"]', 'Password123')
  await page.click('button[type="submit"]')
  await expect(page).toHaveURL(/\/dashboard/, { timeout: 20_000 })
  await page.goto('/courses/first')
  const box = page.getByTestId('make-it-now')
  // A real lesson shows one part at a time, so walk to the box.
  const next = page.getByRole('button', { name: /^next/i })
  await expect(box.or(next).first()).toBeVisible({ timeout: 20_000 })
  for (let i = 0; i < 8 && !(await box.isVisible()); i++) await next.click()
  await expect(box).toBeVisible({ timeout: 20_000 })
  return { box, code: box.getByLabel('Your code'), made: box.frameLocator('iframe[title="Your page"]') }
}

test('changing the code changes the page, and doing all three wins', async ({ page }) => {
  const { box, code, made } = await openLesson(page)
  await expect(made.getByRole('heading')).toHaveText('Hello, I made this!')
  await expect(box.getByText('You made this!')).toHaveCount(0)

  await code.fill(STARTER.replace('Hello, I made this!', 'Dogs rule').replace('purple', 'te'))
  await expect(made.getByRole('heading')).toHaveText('Dogs rule')
  await expect(box.getByRole('listitem', { name: 'Change the words: done' })).toBeVisible()
  // Half a colour name is not a colour yet.
  await expect(box.getByRole('listitem', { name: 'Change the colour: to do' })).toBeVisible()

  await code.fill(STARTER.replace('Hello, I made this!', 'Dogs rule').replace('purple', 'teal'))
  await expect(made.locator('body')).toHaveCSS('background-color', 'rgb(0, 128, 128)')
  await expect(box.getByRole('listitem', { name: 'Change the colour: done' })).toBeVisible()

  await made.getByRole('button', { name: 'Press me' }).click()
  await expect(made.getByText('🎉 It works!')).toBeVisible()
  await expect(box.getByRole('status')).toContainText('You made this!')
})

test('the work survives leaving the page, and starting again can be undone', async ({ page }) => {
  const { box, code, made } = await openLesson(page)
  await code.fill(STARTER.replace('Hello, I made this!', 'Keep me'))
  await expect(made.getByRole('heading')).toHaveText('Keep me')
  await page.reload()
  await expect(made.getByRole('heading')).toHaveText('Keep me', { timeout: 20_000 })

  await box.getByRole('button', { name: 'Start again' }).click()
  await expect(code).toHaveValue(STARTER)
  await box.getByRole('button', { name: 'Put mine back' }).click()
  await expect(made.getByRole('heading')).toHaveText('Keep me')
})

test('Save my page gives a file that works on its own', async ({ page, context }) => {
  const { box, code } = await openLesson(page)
  await code.fill(STARTER.replace('Hello, I made this!', 'Café 🐾'))
  const [download] = await Promise.all([page.waitForEvent('download'), box.getByRole('button', { name: 'Save my page' }).click()])
  expect(download.suggestedFilename()).toBe('my-first-page.html')
  const html = readFileSync(await download.path(), 'utf8')
  const alone = await context.newPage()
  await alone.setContent(html)
  await expect(alone.getByRole('heading')).toHaveText('Café 🐾')
  await alone.getByRole('button').click()
  await expect(alone.getByText('🎉 It works!')).toBeVisible()
  expect(html).not.toContain('postMessage')
})

test('code in the box cannot reach the site, and it fits a phone', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  const { code, made } = await openLesson(page)
  await code.fill('<h1>x</h1><p id="out"></p><script>try { out.textContent = "in: " + parent.document.title } catch { out.textContent = "kept out" }</script>')
  await expect(made.getByText('kept out')).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0)
})

test('the real lesson 1 text starts with the box, before anything to install', async ({ page }) => {
  const sql = readFileSync(new URL('../../supabase/migrations/20261230220000_lesson_1_make_it_now.sql', import.meta.url), 'utf8')
  const { code, made } = await openLesson(page, /content = \$hv\$(.*?)\$hv\$/s.exec(sql)![1])
  await expect(page.getByRole('heading', { name: 'Step 1 — Make Something First' })).toBeVisible()
  await expect(code).toHaveValue(STARTER)
  await expect(made.getByRole('heading')).toHaveText('Hello, I made this!')
})

test('the real lesson 1 opens with the box, with nothing to click first', async ({ page }) => {
  const sql = readFileSync(new URL('../../supabase/migrations/20261231030000_lesson_1_make_first.sql', import.meta.url), 'utf8')
  const { made } = await openLesson(page, sql.split('$hv$')[1])
  await expect(made.getByRole('heading')).toHaveText('Hello, I made this!')
  // Same part of the lesson as its title, so nobody had to press Next.
  await expect(page.getByText("Let's make a web page first.")).toBeVisible()
  await expect(page.getByText('Module: M1')).toBeVisible()
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/lesson1.png`, fullPage: true })
})
