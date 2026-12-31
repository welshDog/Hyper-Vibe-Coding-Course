import { test, expect, type Route } from '@playwright/test';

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

test.describe('/courses — Module List Page', () => {
  const user = {
    id: 'test-user-id',
    email: 'test@example.com',
    fullName: 'Test User',
  };

  const navigateClient = async (page: any, path: string) => {
    await page.evaluate((nextPath: string) => {
      window.history.pushState({}, '', nextPath);
      window.dispatchEvent(new PopStateEvent('popstate'));
    }, path);
  };

  const modules = Array.from({ length: 12 }, (_, idx) => {
    const n = idx + 1;
    return {
      id: `mod-${n}`,
      code: `M${n}`,
      title: `Module ${n}`,
      emoji: '📦',
      level: 'Beginner',
      xp_reward: 100,
      coin_reward: 50,
      slug: `m${n}`,
      summary: `Summary for M${n}`,
      script_path: `modules/m${n}.md`,
      content: `# Module ${n}\n\nWelcome to M${n}.`,
    };
  });

  const installSupabaseMocks = async (page: any, options: { authenticated: boolean; enrollments?: unknown[] }) => {
    await page.route('**/auth/v1/**', async (route: Route) => {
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

    await page.route('**/rest/v1/**', async (route: Route) => {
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
        if (url.search.includes('slug=eq.')) {
          const slug = decodeURIComponent((url.search.match(/slug=eq\.([^&]+)/)?.[1] ?? '').trim());
          const mod = modules.find((m) => m.slug === slug) ?? modules[0];
          await fulfillJson(route, asObject ? mod : [mod]);
          return;
        }
        await fulfillJson(route, modules);
        return;
      }

      if (url.pathname.startsWith('/rest/v1/module_completions')) {
        if (!options.authenticated) {
          await fulfillJson(route, asObject ? null : []);
          return;
        }
        const payload = [{ id: 'mc-1', user_id: user.id, module_id: modules[0].id }];
        await fulfillJson(route, asObject ? payload[0] : payload);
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
        await fulfillJson(route, asObject ? payload : [payload], method === 'POST' ? 201 : 200);
        return;
      }

      if (url.pathname.startsWith('/rest/v1/enrollments')) {
        await fulfillJson(route, asObject ? null : options.enrollments ?? []);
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

  const loginAsTestUser = async (page: any, enrollments: unknown[] = []) => {
    await installSupabaseMocks(page, { authenticated: true, enrollments });
    await page.goto('/login');
    await page.fill('input[name="email"]', user.email);
    await page.fill('input[name="password"]', 'Password123');
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL(/\/dashboard/);
    // Generous timeout — the dashboard's HUD/data render can lag under full-suite parallel load
    await expect(page.getByRole('button', { name: /sign out/i })).toBeVisible({ timeout: 15_000 });
  };

  test('loads course grid without auth', async ({ page }) => {
    await installSupabaseMocks(page, { authenticated: false });
    await page.goto('/courses');
    await expect(page.getByRole('heading', { name: /pick a module/i })).toBeVisible();
    await expect(page.locator('[data-testid="module-card"]').first()).toBeVisible();
  });

  test('shows M1 through M12 module codes', async ({ page }) => {
    await installSupabaseMocks(page, { authenticated: false });
    await page.goto('/courses');
    for (const code of ['M1', 'M2', 'M3', 'M12']) {
      await expect(page.getByText(code, { exact: true })).toBeVisible();
    }
  });

  test('Start Module button links to correct slug', async ({ page }) => {
    await installSupabaseMocks(page, { authenticated: false });
    await page.goto('/courses');
    const firstCard = page.locator('[data-testid="module-card"]').first();
    const link = firstCard.getByRole('link', { name: /start quest/i });
    await expect(link).toHaveAttribute('href', /\/courses\//);
  });

  test('shows completion progress when authenticated', async ({ page }) => {
    await loginAsTestUser(page);
    await navigateClient(page, '/courses');
    await expect(page.getByText(/module progress/i)).toBeVisible();
  });

  // The old catalogue sold courses with no lessons in them, so its pages now lead here.
  for (const oldPath of ['/catalog', '/catalog/1', '/learn/1', '/learn/1?preview=true']) {
    test(`old page ${oldPath} leads to the real course`, async ({ page }) => {
      await installSupabaseMocks(page, { authenticated: false });
      await page.goto(oldPath);
      await expect(page).toHaveURL(/\/courses$/);
      await expect(page.locator('[data-testid="module-card"]').first()).toBeVisible();
    });
  }

  test('someone enrolled in an old course is sent to the real course', async ({ page }) => {
    await loginAsTestUser(page, [
      {
        id: 'enrollment-1',
        user_id: user.id,
        course_id: '1',
        progress_percentage: 0,
        enrolled_at: new Date().toISOString(),
        courses: { id: '1', title: 'Old Course', thumbnail_url: null },
      },
    ]);

    // The old course is gone from both pages. The next real lesson is there instead.
    const course = page.getByTestId('my-course');
    await expect(course.getByRole('link')).toHaveAttribute('href', `/courses/${modules[1].slug}`);
    await expect(page.getByText('Old Course')).toHaveCount(0);

    await navigateClient(page, '/profile');
    await expect(page.getByRole('heading', { name: 'Badges' })).toBeVisible();
    await expect(page.getByText('Old Course')).toHaveCount(0);
    await course.getByRole('link').click();
    await expect(page).toHaveURL(new RegExp(`/courses/${modules[1].slug}$`));
  });
});
