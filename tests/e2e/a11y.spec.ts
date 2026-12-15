import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

// WCAG 2.1 A/AA checks on pages a guest can open. Signed-in pages are covered once the
// E2E job runs against a full stack with TEST_USER_* (see .github/workflows/e2e.yml).
const publicPages = ['/', '/login', '/register', '/projects', '/privacy', '/terms', '/forgot-password'];

test.use({ storageState: { cookies: [], origins: [] } });

for (const path of publicPages) {
  test(`no WCAG A/AA violations on ${path}`, async ({ page }) => {
    await page.goto(path);
    await page.waitForLoadState('load');
    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze();
    const summary = results.violations.map((v) => `${v.id} (${v.impact}): ${v.nodes.length} node(s)`);
    expect(summary).toEqual([]);
  });
}
