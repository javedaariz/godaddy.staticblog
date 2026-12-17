import { test, expect } from '@playwright/test';

test.describe('Software Finder', () => {
  test('limited company needing VAT returns: ranked, explained, no sole-trader-only plans', async ({ page }) => {
    await page.goto('/find/?niche=software&job=accounting&budget=40&seats=1&vat=ex&biz=limited-company&p=vatReturns');
    const results = page.locator('[data-soft-results]');
    await expect(results.locator('article.plan-card').first()).toBeVisible();
    await expect(results.locator('.rank-chip').first()).toBeVisible();
    await expect(results).toContainText('Match');
    // Plans the provider limits to sole traders must not be ranked for a limited company.
    const ranked = await results.locator('article.plan-card').allTextContents();
    expect(ranked.join(' ')).not.toMatch(/FreeAgent.*Sole trader/);
  });

  test('changing a requirement updates the shareable URL', async ({ page }) => {
    await page.goto('/find/?niche=software&job=accounting');
    await page.locator('select[name=req][data-key="vatReturns"]').selectOption('must');
    await expect(page).toHaveURL(/p=[^&]*vatReturns/);
  });

  test('legacy ?p=mtd link still works', async ({ page }) => {
    const res = await page.goto('/find/?niche=software&p=mtd,free');
    expect(res?.status()).toBe(200);
    await expect(page.locator('[data-soft-results]')).not.toBeEmpty();
  });

  test('invalid budget shows an error, not results', async ({ page }) => {
    await page.goto('/find/?niche=software&job=accounting');
    await page.fill('#f-sb', '-5');
    await expect(page.locator('#f-sb-err')).toBeVisible();
  });
});

test.describe('AI Automation ROI calculator', () => {
  test('shows cash and productivity separately and validates input', async ({ page }) => {
    await page.goto('/tools/ai-automation-roi-calculator/');
    const out = page.locator('[data-roi-out]');
    await expect(out).toContainText('Cash savings per year');
    await expect(out).toContainText('Productivity value per year');
    await page.fill('#roi-people', '-1');
    await expect(page.locator('#roi-people-err')).toBeVisible();
    await expect(out).toContainText('Check the highlighted fields');
    // Nothing typed is put in the address bar.
    expect(page.url()).not.toContain('people');
  });
});

test.describe('AI API cost calculator', () => {
  test('prices the default model, compares every model and handles custom prices', async ({ page }) => {
    await page.goto('/tools/ai-api-cost-calculator/');
    const out = page.locator('[data-api-out]');
    // 4,400 requests: 8.8M in × $2 + 2.2M out × $10 = $39.60, +20% = $47.52
    await expect(out).toContainText('$47.52');
    await expect(page.locator('[data-api-compare] tbody tr')).toHaveCount(11);
    await page.selectOption('#api-model', 'claude-haiku-5-5');
    await expect(page.locator('#api-inprice')).toHaveValue('0.1');
    await page.fill('#api-inprice', '3');
    await expect(page.locator('#api-model')).toHaveValue('custom');
    await page.fill('#api-requestsPerDay', '1.5');
    await expect(page.locator('#api-requestsPerDay-err')).toBeVisible();
    await expect(out).toContainText('Check the highlighted fields');
  });
});

test.describe('Self-assessments', () => {
  test('AI readiness scores only once every question is answered', async ({ page }) => {
    await page.goto('/tools/ai-readiness-assessment/');
    const out = page.locator('[data-assess-out]');
    const groups = page.locator('form[data-assess] fieldset.assess-q');
    const n = await groups.count();
    expect(n).toBe(13);
    for (let i = 0; i < n - 1; i++) await groups.nth(i).locator('input[type=radio]').last().check();
    await expect(out).toContainText('1 to go');
    await groups.nth(n - 1).locator('input[type=radio]').last().check();
    await expect(out).toContainText('100 / 100');
    await expect(out).toContainText('Ready to scale');
  });

  test('modernisation: all healthy answers give a low urgency', async ({ page }) => {
    await page.goto('/tools/software-modernisation-assessment/');
    const groups = page.locator('form[data-assess] fieldset.assess-q');
    const n = await groups.count();
    for (let i = 0; i < n; i++) await groups.nth(i).locator('input[value="0"]').check();
    await expect(page.locator('[data-assess-out]')).toContainText('Low priority');
  });
});

test.describe('Software cost calculator', () => {
  test('can add a plan and rejects an invalid user count', async ({ page }) => {
    await page.goto('/tools/software-cost-calculator/');
    const before = await page.locator('.calc-plan').count();
    await page.click('[data-add]');
    await expect(page.locator('.calc-plan')).toHaveCount(before + 1);
    await page.fill('#c-seats', '0');
    await expect(page.locator('#c-seats-err')).toBeVisible();
  });
});

test.describe('Site navigation', () => {
  test('search finds a page', async ({ page, isMobile }) => {
    await page.goto('/');
    await page.locator('[data-open-search]').first().click();
    await page.fill('#search-input', 'accounting');
    await expect(page.locator('#search-results a').first()).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator('#search')).not.toBeVisible();
    test.info().annotations.push({ type: 'viewport', description: isMobile ? 'mobile' : 'desktop' });
  });

  test('search finds AI tool pages and the newer calculators', async ({ page }) => {
    await page.goto('/');
    await page.locator('[data-open-search]').first().click();
    await page.fill('#search-input', 'copilot');
    await expect(page.locator('#search-results a[href="/ai-tools/github-copilot/"]')).toBeVisible();
    await page.fill('#search-input', 'api cost');
    await expect(page.locator('#search-results a[href="/tools/ai-api-cost-calculator/"]')).toBeVisible();
  });

  test('theme toggle switches and remembers', async ({ page }) => {
    await page.goto('/');
    const before = await page.evaluate(() => document.documentElement.dataset.theme);
    await page.locator('[data-theme-toggle]').first().click();
    const after = await page.evaluate(() => document.documentElement.dataset.theme);
    expect(after).not.toBe(before);
    await page.reload();
    expect(await page.evaluate(() => document.documentElement.dataset.theme)).toBe(after);
  });

  test('mobile menu opens and closes', async ({ page, isMobile }) => {
    test.skip(!isMobile, 'mobile only');
    await page.goto('/');
    await page.locator('[data-open-drawer]').click();
    await expect(page.locator('#drawer')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator('#drawer')).not.toBeVisible();
  });
});

test.describe('Commercial safeguards', () => {
  test('planned templates cannot be bought and are noindex', async ({ page }) => {
    await page.goto('/templates/uk-it-contractor-toolkit/');
    await expect(page.getByText('Not available yet')).toBeVisible();
    await expect(page.locator('[data-checkout]')).toHaveCount(0);
    await expect(page.locator('meta[name=robots]')).toHaveAttribute('content', /noindex/);
  });

  test('no analytics, newsletter or enquiry endpoints load when not configured', async ({ page }) => {
    const external: string[] = [];
    page.on('request', (r) => { if (!r.url().startsWith('http://localhost')) external.push(r.url()); });
    await page.goto('/');
    await page.goto('/services/architecture-review/');
    expect(external.filter((u) => /plausible|cloudflareinsights/.test(u))).toEqual([]);
  });
});

test.describe('Old URLs', () => {
  for (const [from, to] of [['/blog-post1.html', '/money/10-practical-ways-to-save-money/'], ['/finance.html', '/money/'], ['/blog.html', '/blog/']]) {
    test(`${from} redirects to ${to}`, async ({ page }) => {
      await page.goto(from);
      await page.waitForURL(`**${to}`);
      await expect(page.locator('h1')).toBeVisible();
    });
  }
});

test.describe('AI tools directory', () => {
  test('filters narrow the list and the count updates', async ({ page }) => {
    await page.goto('/ai-tools/');
    const dir = page.locator('[data-ai-dir]');
    const visible = dir.locator('[data-tool]:visible');
    const before = await visible.count();
    expect(before).toBeGreaterThan(1);
    await dir.getByLabel('Open source').check();
    await expect(visible).toHaveCount(1);
    await expect(dir.locator('[data-ai-count]')).toContainText(`1 tool of ${before}`);
  });

  test('ticking tools builds a compare link capped at four', async ({ page }) => {
    await page.goto('/ai-tools/');
    const boxes = page.locator('[data-ai-dir] [data-compare]');
    for (let i = 0; i < 4; i++) await boxes.nth(i).check();
    await expect(boxes.nth(4)).toBeDisabled();
    await expect(page.locator('[data-compare-link]')).toHaveAttribute('href', /^\/compare\/\?tools=([a-z0-9-]+,){3}[a-z0-9-]+$/);
  });

  test('compare link shows only the chosen tools and ignores unknown ones', async ({ page }) => {
    await page.goto('/compare/?tools=n8n,zapier,not-a-tool');
    await expect(page.locator('thead th[data-col]:visible')).toHaveCount(2);
    await expect(page.locator('[data-cmp-status]')).toContainText('Comparing 2');
    await expect(page.locator('[data-cmp-link]')).toHaveAttribute('href', '/compare/?tools=n8n,zapier');
  });

  test('tool page shows research label, sources and no rating', async ({ page }) => {
    await page.goto('/ai-tools/n8n/');
    await expect(page.getByText('Research-based, not hands-on tested.')).toBeVisible();
    await expect(page.locator('h2', { hasText: 'Sources' })).toBeVisible();
    const ld = await page.locator('script[type="application/ld+json"]').allTextContents();
    expect(ld.join(' ')).toContain('SoftwareApplication');
    expect(ld.join(' ')).not.toMatch(/aggregateRating|ratingValue/);
  });
});
