import { test, expect, type Route, type Page } from '@playwright/test';

const fulfillJson = async (route: Route, payload: unknown, status = 200) => {
  const origin = route.request().headers()['origin'] ?? 'http://localhost:5173';
  await route.fulfill({
    status,
    contentType: 'application/json',
    headers: {
      'access-control-allow-origin': origin,
      'access-control-allow-credentials': 'true',
      'access-control-allow-headers': '*',
      'access-control-allow-methods': 'GET,POST,PATCH,DELETE,OPTIONS',
      'access-control-expose-headers': 'content-range',
      vary: 'origin',
    },
    body: JSON.stringify(payload),
  });
};

const wantsObject = (route: Route) =>
  Boolean(route.request().headers()['accept']?.includes('application/vnd.pgrst.object+json'));

test.describe('/courses/:slug — Module Detail', () => {
  const user = {
    id: 'test-user-id',
    email: 'test@example.com',
    fullName: 'Test User',
  };

  const navigateClient = async (page: Page, path: string) => {
    await page.evaluate((nextPath) => {
      window.history.pushState({}, '', nextPath);
      window.dispatchEvent(new PopStateEvent('popstate'));
    }, path);
  };

  const modules = [
    {
      id: 'mod-1',
      code: 'M1',
      title: 'Module 1',
      emoji: '📦',
      level: 'Beginner',
      xp_reward: 100,
      coin_reward: 50,
      slug: 'm1',
      summary: 'Summary for M1',
      script_path: 'modules/m1.md',
      content: '# Module 1\n\nWelcome to M1.',
    },
    {
      id: 'mod-2',
      code: 'M2',
      title: 'Module 2',
      emoji: '🌱',
      level: 'Beginner',
      xp_reward: 100,
      coin_reward: 50,
      slug: 'm2',
      summary: 'Summary for M2',
      script_path: 'modules/m2.md',
      content: '# Module 2\n\nWelcome to M2.',
    },
  ];

  // Only served by slug, so the courses page in the other tests keeps its two lessons.
  const steppedModule = {
    ...modules[0],
    id: 'mod-stepped',
    slug: 'stepped',
    content: '# Module 1\n\nThe intro.\n\n---\n\n## Learn\n\nThe goals.\n\n## Do it\n\n### Step 1\n\nThe doing.',
  };

  let failModuleContentOnce = false;

  const installSupabaseMocks = async (
    page: Page,
    options: {
      authenticated: boolean;
      quizDelayMs?: number;
      review?: unknown[];
      finished?: string[];
      completeModuleResponse?: {
        status: 'completed' | 'already_completed' | 'failed_quiz';
        xp: number;
        coins: number;
        quiz_score?: number;
      };
    },
  ) => {
    await page.route('**/auth/v1/**', async (route) => {
      const request = route.request();
      const url = new URL(request.url());
      const method = request.method();
      const origin = request.headers()['origin'] ?? 'http://localhost:5173';

      if (method === 'OPTIONS') {
        await route.fulfill({
          status: 204,
          headers: {
            'access-control-allow-origin': origin,
            'access-control-allow-credentials': 'true',
            'access-control-allow-headers': request.headers()['access-control-request-headers'] ?? '*',
            'access-control-allow-methods': 'GET,POST,PATCH,DELETE,OPTIONS',
            vary: 'origin',
          },
          body: '',
        });
        return;
      }

      if (url.pathname.startsWith('/auth/v1/token')) {
        await fulfillJson(route, {
          access_token: 'fake-jwt-token',
          token_type: 'bearer',
          expires_in: 3600,
          refresh_token: 'fake-refresh-token',
          user: {
            id: user.id,
            aud: 'authenticated',
            role: 'authenticated',
            email: user.email,
            // onboarded_at present => Login routes to /dashboard (the onboarding gate in Auth.tsx)
            user_metadata: { full_name: user.fullName, onboarded_at: '2026-05-01T00:00:00.000Z' },
          },
        });
        return;
      }

      if (url.pathname.startsWith('/auth/v1/user')) {
        if (!options.authenticated) {
          await fulfillJson(route, {}, 401);
          return;
        }
        await fulfillJson(route, {
          id: user.id,
          aud: 'authenticated',
          role: 'authenticated',
          email: user.email,
          user_metadata: { full_name: user.fullName, onboarded_at: '2026-05-01T00:00:00.000Z' },
        });
        return;
      }

      if (url.pathname.startsWith('/auth/v1/logout')) {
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
        });
        return;
      }

      await fulfillJson(route, {});
    });

    await page.route('**/rest/v1/**', async (route) => {
      const request = route.request();
      const url = new URL(request.url());
      const method = request.method();
      const asObject = wantsObject(route);

      if (method === 'OPTIONS') {
        const origin = request.headers()['origin'] ?? 'http://localhost:5173';
        await route.fulfill({
          status: 204,
          headers: {
            'access-control-allow-origin': origin,
            'access-control-allow-credentials': 'true',
            'access-control-allow-headers': request.headers()['access-control-request-headers'] ?? '*',
            'access-control-allow-methods': 'GET,POST,PATCH,DELETE,OPTIONS',
            vary: 'origin',
          },
          body: '',
        });
        return;
      }

      if (url.pathname.startsWith('/rest/v1/hv_modules')) {
        if (failModuleContentOnce && url.search.includes('content')) {
          failModuleContentOnce = false;
          await fulfillJson(route, { message: 'permission denied for column content' }, 403);
          return;
        }
        if (url.search.includes('slug=eq.')) {
          const row = [...modules, steppedModule].find((m) => url.searchParams.get('slug') === `eq.${m.slug}`) ?? modules[0];
          await fulfillJson(route, asObject ? row : [row]);
          return;
        }
        await fulfillJson(route, modules);
        return;
      }

      // Quiz reads go through get_quiz_for_module(), which strips answer_index
      // server-side — the client never receives correct answers directly.
      if (url.pathname.startsWith('/rest/v1/rpc/get_quiz_for_module')) {
        if (!options.authenticated) {
          await fulfillJson(route, { message: 'Authentication required to load a quiz.' }, 403);
          return;
        }
        if (options.quizDelayMs) {
          await new Promise((resolve) => setTimeout(resolve, options.quizDelayMs));
        }
        await fulfillJson(route, {
          title: 'Quiz: Module 1',
          questions: [
            {
              id: 'q1',
              type: 'multiple_choice',
              prompt: 'What is 2 + 2?',
              choices: ['3', '4'],
              explanation: '2 + 2 = 4',
            },
          ],
        });
        return;
      }

      if (url.pathname.startsWith('/rest/v1/rpc/get_quiz_review')) {
        await fulfillJson(route, options.review ?? { message: 'no such function' }, options.review ? 200 : 404);
        return;
      }

      // Grading + reward now happens inside complete_module() itself against
      // raw submitted answers — this mock stands in for a passing attempt.
      if (url.pathname.startsWith('/rest/v1/rpc/complete_module')) {
        await fulfillJson(route, options.completeModuleResponse ?? {
          status: 'completed',
          xp: modules[0].xp_reward,
          coins: modules[0].coin_reward,
          quiz_score: 100,
        });
        return;
      }

      if (url.pathname.startsWith('/rest/v1/hv_quizzes')) {
        // No longer read directly by the app (superseded by the RPC above);
        // left as a harmless fallback.
        await fulfillJson(route, asObject ? null : []);
        return;
      }

      if (url.pathname.startsWith('/rest/v1/module_completions')) {
        await fulfillJson(route, asObject ? null : (options.finished ?? []).map((id, n) => ({ module_id: id, completed_at: `2026-12-2${n + 1}T12:00:00Z`, xp_awarded: 100, coins_awarded: 50 })));
        return;
      }

      if (url.pathname.startsWith('/rest/v1/users')) {
        if (!options.authenticated) {
          await fulfillJson(route, asObject ? null : []);
          return;
        }
        const payload = {
          id: user.id,
          email: user.email,
          full_name: user.fullName,
          role: 'student',
          broski_tokens: 120,
          avatar_url: null,
          created_at: new Date().toISOString(),
        };
        await fulfillJson(route, asObject ? payload : [payload]);
        return;
      }

      if (url.pathname.startsWith('/rest/v1/user_xp')) {
        if (!options.authenticated) {
          await fulfillJson(route, asObject ? null : []);
          return;
        }
        const payload = {
          user_id: user.id,
          total_xp: 350,
          level: 3,
          streak_days: 3,
          last_active: new Date().toISOString(),
        };
        await fulfillJson(route, asObject ? payload : [payload]);
        return;
      }

      if (url.pathname.startsWith('/rest/v1/enrollments')) {
        await fulfillJson(route, asObject ? null : []);
        return;
      }

      if (url.pathname.startsWith('/rest/v1/rpc/get_or_create_referral_code')) {
        await fulfillJson(route, 'REFTEST');
        return;
      }

      if (url.pathname.startsWith('/rest/v1/referrals')) {
        if (method === 'HEAD') {
          const origin = request.headers()['origin'] ?? 'http://localhost:5173';
          await route.fulfill({
            status: 200,
            headers: {
              'access-control-allow-origin': origin,
              'access-control-allow-credentials': 'true',
              'access-control-allow-headers': '*',
              'access-control-allow-methods': 'GET,POST,PATCH,DELETE,OPTIONS',
              'access-control-expose-headers': 'content-range',
              'content-range': '0-0/0',
              vary: 'origin',
            },
            body: '',
          });
          return;
        }
        await fulfillJson(route, asObject ? null : []);
        return;
      }

      if (url.pathname.startsWith('/rest/v1/rifts')) {
        await fulfillJson(route, asObject ? null : []);
        return;
      }

      if (url.pathname.startsWith('/rest/v1/user_loyalty_tier')) {
        await fulfillJson(route, asObject ? null : []);
        return;
      }

      await fulfillJson(route, asObject ? null : []);
    });
  };

  const loginAsTestUser = async (page: Page) => {
    await installSupabaseMocks(page, { authenticated: true });
    await page.goto('/login');
    await page.fill('input[name="email"]', user.email);
    await page.fill('input[name="password"]', 'Password123');
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL(/\/dashboard/);
    // Generous timeout — the dashboard's HUD/data render can lag under full-suite parallel load
    await expect(page.getByRole('button', { name: /sign out/i })).toBeVisible({ timeout: 15_000 });
  };

  test('loads module content without auth', async ({ page }) => {
    await installSupabaseMocks(page, { authenticated: false });
    await page.goto('/courses');
    await expect(page.locator('[data-testid="module-card"]').first()).toBeVisible();
    await page.locator('[data-testid="module-card"]').first().getByRole('link', { name: /start quest/i }).click();
    await expect(page.getByRole('link', { name: /back to modules/i })).toBeVisible({ timeout: 15_000 });
    await expect(page.getByRole('heading', { level: 1, name: /module 1/i })).toBeVisible();
  });

  test('shows login prompt for quiz when not authenticated', async ({ page }) => {
    await installSupabaseMocks(page, { authenticated: false });
    await page.goto('/courses');
    await expect(page.locator('[data-testid="module-card"]').first()).toBeVisible();
    await page.locator('[data-testid="module-card"]').first().getByRole('link', { name: /start quest/i }).click();
    await expect(page.getByRole('link', { name: /back to modules/i })).toBeVisible({ timeout: 15_000 });
    const hasQuiz = await page.locator('[data-testid="quiz"]').isVisible().catch(() => false);
    const hasLoginPrompt = await page.getByText(/log in to take the quiz/i).isVisible().catch(() => false);
    expect(hasQuiz || hasLoginPrompt).toBeTruthy();
  });

  test('shows the Finish lesson button when authenticated', async ({ page }) => {
    await loginAsTestUser(page);
    await navigateClient(page, '/courses');
    await expect(page.locator('[data-testid="module-card"]').first()).toBeVisible();
    await page.locator('[data-testid="module-card"]').first().getByRole('link', { name: /start quest/i }).click();
    await expect(page.getByRole('button', { name: /finish lesson/i })).toBeVisible({ timeout: 15_000 });
  });

  test('shows loading state when module route chunk is delayed', async ({ page }) => {
    await installSupabaseMocks(page, { authenticated: false });
    await page.goto('/courses');
    await expect(page.locator('[data-testid="module-card"]').first()).toBeVisible();

    await page.route('**/src/pages/CourseModule.tsx*', async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 1500));
      await route.continue();
    });

    await page.locator('[data-testid="module-card"]').first().getByRole('link', { name: /start quest/i }).click();
    await expect(page.getByTestId('route-loading')).toBeVisible();
  });

  test('recovers module content when first content fetch fails', async ({ page }) => {
    failModuleContentOnce = true;
    await loginAsTestUser(page);
    await navigateClient(page, '/courses');
    await expect(page.locator('[data-testid="module-card"]').first()).toBeVisible();
    await page.locator('[data-testid="module-card"]').first().getByRole('link', { name: /start quest/i }).click();
    await expect(page.getByText('Welcome to M1.')).toBeVisible({ timeout: 15_000 });
  });

  test('shows quiz loading state while hv_quizzes is pending, then renders the quiz', async ({ page }) => {
    await installSupabaseMocks(page, { authenticated: true, quizDelayMs: 1500 });
    await page.goto('/login');
    await page.fill('input[name="email"]', user.email);
    await page.fill('input[name="password"]', 'Password123');
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL(/\/dashboard/);
    await navigateClient(page, '/courses/m1');

    const quizCard = page.getByTestId('quiz');
    await expect(quizCard).toContainText('Loading quiz...', { timeout: 15_000 });
    await expect(quizCard).not.toContainText('Quiz coming soon.');
    await expect(quizCard).toContainText('Quiz: Module 1', { timeout: 15_000 });
  });

  test('does not reveal quiz explanations in the active module flow even when the RPC sends them', async ({ page }) => {
    await installSupabaseMocks(page, {
      authenticated: true,
      completeModuleResponse: {
        status: 'failed_quiz',
        xp: 0,
        coins: 0,
        quiz_score: 0,
      },
    });
    await page.goto('/login');
    await page.fill('input[name="email"]', user.email);
    await page.fill('input[name="password"]', 'Password123');
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL(/\/dashboard/);
    await navigateClient(page, '/courses/m1');

    await page.getByLabel('4').check();
    await page.getByRole('button', { name: /finish lesson/i }).click();
    await expect(page.getByText(/you got 0%/i)).toBeInViewport();
    await expect(page.getByTestId('lesson-finish')).toHaveCount(0);

    const quizCard = page.getByTestId('quiz');
    await expect(quizCard).not.toContainText('2 + 2 = 4');
    await expect(page.getByText(/review the explanations below/i)).toHaveCount(0);
  });

  test('finishing a lesson celebrates in view and leads straight to the next one', async ({ page }) => {
    await loginAsTestUser(page);
    await navigateClient(page, '/courses/m1');

    const finish = page.getByRole('button', { name: /finish lesson/i });
    await expect(finish).toBeDisabled();
    await page.getByLabel('4').check();
    await finish.click();

    const card = page.getByTestId('lesson-finish');
    await expect(card).toContainText('Lesson 1 done!');
    await expect(card).toContainText('+100 XP');
    await expect(card).toContainText('Every answer right');
    await expect(page.getByTestId('look-again')).toHaveCount(0);
    await expect(card).toBeInViewport();
    await expect(card).toBeFocused();

    await card.getByRole('link', { name: /start lesson 2/i }).click();
    await expect(page).toHaveURL(/\/courses\/m2$/);
    await expect(page.getByText('Welcome to M2.')).toBeVisible();
    await expect(page.getByTestId('lesson-finish')).toHaveCount(0);
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
  });

  for (const reviewWorks of [true, false]) {
    test(`a pass with a miss shows the score${reviewWorks ? ' and the question to look at again' : ', even if the review fails to load'}`, async ({ page }) => {
      await loginAsTestUser(page);
      await installSupabaseMocks(page, {
        authenticated: true,
        completeModuleResponse: { status: 'completed', xp: 100, coins: 50, quiz_score: 75 },
        review: reviewWorks
          ? [{ id: 'q1', prompt: 'What is 2 + 2?', your_answer: '3', right_answer: '4', explanation: 'Two pairs make four.' }]
          : undefined,
      });
      await navigateClient(page, '/courses/m1');
      const reviewRequest = page.waitForRequest('**/rpc/get_quiz_review');
      await page.getByLabel('3', { exact: true }).check();
      await page.getByRole('button', { name: /finish lesson/i }).click();

      const card = page.getByTestId('lesson-finish');
      await expect(card).toContainText("Quiz: 75%. That's a pass.");
      expect((await reviewRequest).postDataJSON()).toEqual({ p_module_id: 'mod-1', p_answers: { q1: 0 } });
      if (reviewWorks) {
        await expect(page.getByTestId('look-again')).toContainText('One to look at again');
        await expect(page.getByTestId('look-again')).toContainText('Right answer: 4');
        await expect(page.getByTestId('look-again')).toContainText('Two pairs make four.');
        // Trying the other answer afterwards must not ask for a new review.
        let askedAgain = false;
        page.on('request', (r) => { if (r.url().includes('get_quiz_review')) askedAgain = true; });
        await page.getByLabel('4', { exact: true }).check();
        await page.waitForTimeout(500);
        expect(askedAgain).toBe(false);
      } else {
        await expect(page.getByTestId('look-again')).toHaveCount(0);
      }
      await expect(card.getByRole('link', { name: /start lesson 2/i })).toBeVisible();
    });
  }

  const loginHaving = async (page: Page, finished: string[]) => {
    await loginAsTestUser(page);
    await installSupabaseMocks(page, { authenticated: true, finished });
  };

  test('a finished lesson offers a free pet, but only to someone without one', async ({ page }) => {
    await loginHaving(page, ['mod-1']);
    let pets: unknown[] = [];
    await page.route('**/rest/v1/pets**', (route) => fulfillJson(route, pets));
    await page.route('**/rest/v1/module_completions**', (route) =>
      fulfillJson(route, [{ id: 'done-1', module_id: 'mod-1', completed_at: '2026-12-29T12:00:00Z' }]));
    await navigateClient(page, '/courses/m1');
    const card = page.getByTestId('lesson-finish');
    await expect(card.getByRole('link', { name: /hatch it now/i })).toHaveAttribute('href', '/pets');

    pets = [{ id: 'p1', pet_id: 'broski_1', species_id: 'power_pup', pet_name: 'Luna', rarity: 'rare', stage: 'baby', mood: 'idle', evolution_count: 0, xp: 5, mint_tx_hash: '0x1', ipfs_cid: 'c', chain_id: 84532, created_at: '2026-12-01T00:00:00Z' }];
    await navigateClient(page, '/courses');
    await expect(page.getByTestId('module-card').first()).toBeVisible();
    const asked = page.waitForResponse('**/rest/v1/pets**');
    await navigateClient(page, '/courses/m1');
    await asked;
    await expect(card).toBeVisible();
    await expect(card.getByText(/free pet/i)).toHaveCount(0);
  });

  test('finishing the course leads to a certificate, even when the last lesson done is not the final one', async ({ page, browserName }) => {
    await loginHaving(page, ['mod-2']);
    await navigateClient(page, '/courses/m1');
    await page.getByLabel('4').check();
    await page.getByRole('button', { name: /finish lesson/i }).click();
    const card = page.getByTestId('lesson-finish');
    await expect(card).toContainText("That's all 2 lessons");
    await expect(card.getByRole('link', { name: /start lesson/i })).toHaveCount(0);

    await installSupabaseMocks(page, { authenticated: true, finished: ['mod-1', 'mod-2'] });
    await card.getByRole('link', { name: /get your certificate/i }).click();
    await expect(page.getByRole('heading', { level: 1, name: /you finished the whole course/i })).toBeVisible();
    await expect(page.getByText('200 XP and 100 BROski$', { exact: false })).toBeVisible();
    const certificate = page.getByTestId('certificate');
    await expect(certificate).toContainText('Test User');
    await expect(certificate).toContainText('22 December 2026');
    await page.getByLabel(/name on your certificate/i).fill('Sparky');
    await expect(certificate).toContainText('Sparky');
    await expect(certificate).not.toContainText('Test User');

    // Printing shows the certificate, once, and nothing else. (Only Chromium can make PDFs here.)
    if (browserName === 'chromium') {
      const pdf = (await page.pdf({ format: 'A4' })).toString('latin1');
      expect(pdf.match(/\/Type\s*\/Page\b/g)).toHaveLength(1);
    }
    await page.emulateMedia({ media: 'print' });
    await expect(certificate.getByText('Sparky')).toBeVisible();
    await expect(page.getByRole('heading', { level: 1, name: /you finished the whole course/i })).toBeHidden();
  });

  test('skipping ahead to the final lesson sends you back to the one you missed', async ({ page }) => {
    await loginHaving(page, []);
    await navigateClient(page, '/courses/m2');
    await page.getByLabel('4').check();
    await page.getByRole('button', { name: /finish lesson/i }).click();
    await expect(page.getByTestId('lesson-finish').getByRole('link', { name: /start lesson 1/i })).toBeVisible();
  });

  test('no certificate until every lesson is done', async ({ page }) => {
    await loginHaving(page, ['mod-1']);
    await navigateClient(page, '/courses/complete');
    await expect(page.getByRole('heading', { name: /just 1 lesson to go/i })).toBeVisible();
    await expect(page.getByRole('link', { name: /start lesson 2/i })).toBeVisible();
    await expect(page.getByTestId('certificate')).toHaveCount(0);
  });

  test('courses page offers the certificate when all is done, and confetti respects reduced motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await loginHaving(page, ['mod-1', 'mod-2']);
    await navigateClient(page, '/courses');
    await page.getByTestId('all-done').getByRole('link', { name: /see your certificate/i }).click();
    await expect(page.getByTestId('certificate')).toBeVisible();
    await expect(page.getByTestId('confetti')).toBeHidden();
  });

  test('shows one step at a time, remembers the place, and ends on the quiz', async ({ page }) => {
    await loginAsTestUser(page);
    await navigateClient(page, '/courses/stepped');

    await expect(page.getByText('Part 1 of 4')).toBeVisible();
    await expect(page.getByText('The intro.')).toBeVisible();
    await expect(page.getByText('The goals.')).toHaveCount(0);
    await expect(page.getByTestId('quiz')).toHaveCount(0);
    await expect(page.getByRole('button', { name: /back/i })).toHaveCount(0);

    await page.getByRole('button', { name: 'Next →' }).click();
    await expect(page.getByText('The goals.')).toBeVisible();
    await expect(page.getByText('The intro.')).toHaveCount(0);

    // Leave and come back: same step.
    await navigateClient(page, '/courses');
    await expect(page.getByTestId('module-card').first()).toBeVisible();
    await navigateClient(page, '/courses/stepped');
    await expect(page.getByText('Part 2 of 4')).toBeVisible();

    // A section title with nothing under it stays with its first step.
    await page.getByRole('button', { name: 'Next →' }).click();
    await expect(page.getByRole('heading', { name: 'Do it' })).toBeVisible();
    await expect(page.getByText('The doing.')).toBeVisible();

    await page.getByRole('button', { name: /on to the quiz/i }).click();
    await expect(page.getByText('Part 4 of 4')).toBeVisible();
    await page.getByLabel('4', { exact: true }).check();
    await page.getByRole('button', { name: /finish lesson/i }).click();
    await expect(page.getByTestId('lesson-finish')).toContainText('Lesson 1 done!');
  });

  test('can show the whole lesson instead, and remembers that choice', async ({ page }) => {
    await loginAsTestUser(page);
    await navigateClient(page, '/courses/stepped');
    await page.getByRole('button', { name: /show the whole lesson/i }).click();
    await expect(page.getByText('The intro.')).toBeVisible();
    await expect(page.getByText('The doing.')).toBeVisible();
    await expect(page.getByTestId('quiz')).toBeVisible();

    await navigateClient(page, '/courses');
    await expect(page.getByTestId('module-card').first()).toBeVisible();
    await navigateClient(page, '/courses/stepped');
    await expect(page.getByText('The doing.')).toBeVisible();

    await page.getByRole('button', { name: /one part at a time/i }).click();
    await expect(page.getByText('Part 1 of 4')).toBeVisible();
  });

  test('courses page points at the first unfinished lesson, and only when signed in', async ({ page }) => {
    await loginAsTestUser(page);
    await page.route('**/rest/v1/module_completions**', (route) => fulfillJson(route, [{ module_id: 'mod-1' }]));
    await navigateClient(page, '/courses');
    const carryOn = page.getByTestId('carry-on');
    await expect(carryOn).toContainText('Carry on here');
    await carryOn.getByRole('link', { name: /start lesson 2/i }).click();
    await expect(page).toHaveURL(/\/courses\/m2$/);
  });

  test('top bar shows a real streak, and a finished look at the top level', async ({ page }) => {
    await loginAsTestUser(page);
    // The database says 3 days here, but no lesson has been finished.
    await expect(page.getByText('350 / 500')).toBeVisible();
    await expect(page.getByText(/-day streak/)).toHaveCount(0);

    const now = new Date();
    const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1, 12);
    await page.route('**/rest/v1/module_completions**', (route) =>
      fulfillJson(route, [now, yesterday].map((d, n) => ({ module_id: `mod-${n + 1}`, completed_at: d.toISOString() }))),
    );
    await page.route('**/rest/v1/user_xp**', (route) => {
      const row = { user_id: user.id, total_xp: 4005, level: 8 };
      return fulfillJson(route, wantsObject(route) ? row : [row]);
    });
    await page.goto('/courses');
    await expect(page.getByText('4,005 · Top level')).toBeVisible();
    await expect(page.getByText('2-day streak')).toBeVisible();
  });

  test('a new student with no XP row never makes the browser write XP', async ({ page }) => {
    await loginAsTestUser(page);
    const methods: string[] = [];
    await page.route('**/rest/v1/user_xp**', (route) => {
      methods.push(route.request().method());
      return fulfillJson(route, []);
    });
    await page.goto('/courses');
    await expect(page.getByText('0 / 100')).toBeVisible();
    await page.waitForLoadState('networkidle');
    expect(methods.length).toBeGreaterThan(0);
    expect(methods.filter((m) => m !== 'GET')).toEqual([]);
  });

  test('copies exactly what is in the code box, and helps when copying is blocked', async ({ page }) => {
    // A pretend clipboard, so the test never touches the real one.
    await page.addInitScript(() => {
      const w = window as unknown as { copied: string[]; blockCopy: boolean };
      w.copied = [];
      w.blockCopy = false;
      Object.defineProperty(navigator, 'clipboard', {
        value: {
          writeText: async (text: string) => {
            if (w.blockCopy) throw new Error('blocked');
            w.copied.push(text);
          },
        },
      });
    });
    await loginAsTestUser(page);
    const content = '# Boxes\n\nUse `inline` code.\n\n```bash\nnpm install\nnpm run dev\n```\n\n```html\n<h1>Hi & bye</h1>\n```';
    await page.route('**/rest/v1/hv_modules**', (route) => {
      const row = { ...modules[0], content };
      return fulfillJson(route, wantsObject(route) ? row : [row]);
    });
    await navigateClient(page, '/courses/m1');

    const boxes = page.getByTestId('code-box');
    await expect(boxes).toHaveCount(2);
    await boxes.nth(0).getByRole('button', { name: 'Copy code' }).click();
    await expect(boxes.nth(0).getByRole('button', { name: 'Copied' })).toBeVisible();
    await boxes.nth(1).getByRole('button', { name: 'Copy code' }).click();
    const copied = () => page.evaluate(() => (window as unknown as { copied: string[] }).copied);
    await expect.poll(copied).toEqual(['npm install\nnpm run dev', '<h1>Hi & bye</h1>']);
    await expect(boxes.nth(0).getByRole('button', { name: 'Copy code' })).toBeVisible();

    await page.evaluate(() => { (window as unknown as { blockCopy: boolean }).blockCopy = true; });
    await boxes.nth(0).getByRole('button', { name: 'Copy code' }).click();
    await expect(boxes.nth(0).getByRole('button', { name: /now copy it/ })).toBeVisible();
    expect(await page.evaluate(() => window.getSelection()?.toString().trim())).toBe('npm install\nnpm run dev');
  });

  test('courses page does not guess a next lesson for signed-out visitors', async ({ page }) => {
    await installSupabaseMocks(page, { authenticated: false });
    await page.goto('/courses');
    await expect(page.getByTestId('module-card').first()).toBeVisible();
    await expect(page.getByTestId('carry-on')).toHaveCount(0);
  });
});
