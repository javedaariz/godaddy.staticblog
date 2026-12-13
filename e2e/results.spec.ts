import { test, expect, type Page } from '@playwright/test';

// Record what would be copied, and count print calls, without touching the real clipboard
// or opening a print dialog.
async function stubBrowser(page: Page, clipboardWorks = true) {
  await page.addInitScript((ok) => {
    (window as any).__copied = [];
    (window as any).__printed = 0;
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: (t: string) => (ok ? ((window as any).__copied.push(t), Promise.resolve()) : Promise.reject(new Error('denied'))) },
      configurable: true,
    });
    window.print = () => { (window as any).__printed++; };
  }, clipboardWorks);
}
const copied = (page: Page) => page.evaluate(() => (window as any).__copied as string[]);

test.describe('Saved results', () => {
  test('finder: copied link reopens the same answers and results', async ({ page }) => {
    await stubBrowser(page);
    await page.goto('/find/?niche=software&job=accounting&budget=40&seats=2');
    await page.locator('select[name=req][data-key="vatReturns"]').selectOption('must');
    await expect(page.locator('article.plan-card').first()).toBeVisible();
    const firstCard = await page.locator('article.plan-card header').first().textContent();
    await page.getByRole('button', { name: 'Copy link to this result' }).click();
    await expect(page.getByRole('status').filter({ hasText: 'Link copied' })).toBeVisible();
    const [link] = await copied(page);
    expect(link).toMatch(/^http:\/\/localhost:4322\/find\/\?/);
    expect(link).toContain('seats=2');
    expect(link).toMatch(/p=[^&]*vatReturns/);

    await page.goto(link);
    await expect(page.locator('#f-sb')).toHaveValue('40');
    await expect(page.locator('select[name=req][data-key="vatReturns"]')).toHaveValue('must');
    await expect(page.locator('article.plan-card header').first()).toHaveText(firstCard!);
  });

  test('finder on a niche page links back to that page, not the global finder', async ({ page }) => {
    await stubBrowser(page);
    await page.goto('/software/');
    const btn = page.getByRole('button', { name: 'Copy link to this result' });
    test.skip((await btn.count()) === 0, 'No finder on this hub');
    await btn.click();
    const [link] = await copied(page);
    expect(new URL(link).pathname).toBe('/software/');
  });

  test('cost calculator: edited prices survive the copied link', async ({ page }) => {
    await stubBrowser(page);
    await page.goto('/tools/software-cost-calculator/');
    await page.fill('#c-seats', '3');
    const plan = page.locator('.calc-plan').first();
    await plan.locator('[data-k=price]').fill('23.45');
    await page.getByRole('button', { name: 'Copy link to this result' }).click();
    const [link] = await copied(page);
    expect(link).toContain('calc=');
    expect(link).toContain('seats=3');

    await page.goto(link);
    await expect(page.locator('#c-seats')).toHaveValue('3');
    await expect(page.locator('.calc-plan').first().locator('[data-k=price]')).toHaveValue('23.45');
    await expect(page.locator('.calc-plan')).toHaveCount(2);
  });

  test('cost calculator: unedited checked plans make a short link, and old ?plans= links still work', async ({ page }) => {
    await stubBrowser(page);
    await page.goto('/tools/software-cost-calculator/');
    await page.getByRole('button', { name: 'Copy link to this result' }).click();
    const [link] = await copied(page);
    expect(link).toMatch(/\?plans=[a-z0-9-]+%2C[a-z0-9-]+$/);
    await page.goto(link);
    await expect(page.locator('.calc-plan')).toHaveCount(2);
    await expect(page.locator('.calc-plan').first().locator('[data-k=preset]')).not.toHaveValue('');
  });

  test('a tampered calculator link falls back safely', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto('/tools/software-cost-calculator/?calc=%3Cscript%3E&seats=-1');
    await expect(page.locator('.calc-plan')).toHaveCount(2);
    await expect(page.locator('#c-seats')).toHaveValue('1');
    expect(errors).toEqual([]);
  });

  test('when the clipboard is blocked, the link is shown to copy by hand', async ({ page }) => {
    await stubBrowser(page, false);
    await page.goto('/find/?niche=software&job=accounting');
    await page.getByRole('button', { name: 'Copy link to this result' }).click();
    const box = page.getByLabel('Link to this result');
    await expect(box).toBeVisible();
    await expect(box).toHaveValue(/\/find\/\?niche=software/);
  });

  test('print button opens the print dialog and fills the printed summary', async ({ page }) => {
    await stubBrowser(page);
    await page.goto('/find/?niche=software&job=accounting&budget=40');
    await page.getByRole('button', { name: 'Print or save as PDF' }).click();
    expect(await page.evaluate(() => (window as any).__printed)).toBe(1);
    await page.evaluate(() => window.dispatchEvent(new Event('beforeprint')));
    await page.emulateMedia({ media: 'print' });
    const printed = page.locator('[data-ra-print-box]');
    await expect(printed).toBeVisible();
    await expect(printed).toContainText('Software Finder');
    await expect(page.locator('.finder-form')).toBeHidden();
    await expect(page.locator('header.hdr')).toBeHidden();
    await expect(page.getByRole('button', { name: 'Print or save as PDF' })).toBeHidden();
  });

  test('ROI calculator offers print only: no link, no email', async ({ page }) => {
    await page.goto('/tools/ai-automation-roi-calculator/');
    await expect(page.getByRole('button', { name: 'Print or save as PDF' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Copy link to this result' })).toHaveCount(0);
    await expect(page.getByText('Email me this result')).toHaveCount(0);
  });

  test('no email form when no form service is configured', async ({ page }) => {
    await page.goto('/tools/software-cost-calculator/');
    await expect(page.locator('[data-ra-form]')).toHaveCount(0);
  });
});
