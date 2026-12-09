// URL parameters feed several tools. None may inject markup or script.
import { test, expect } from '@playwright/test';

const payload = encodeURIComponent('"><img src=x id=pwned onerror="window.__xss=1">');
const urls = [
  `/find/?niche=software&job=${payload}&p=${payload}&n=${payload}&biz=${payload}&price=${payload}&budget=${payload}&seats=${payload}`,
  `/find/?niche=${payload}`,
  `/tools/software-cost-calculator/?plans=${payload},xero-simple`,
  `/discover/?job=${payload}`,
  `/ask/?niche=${payload}`,
];

urls.forEach((u, i) => {
  test(`no injection from URL parameters (${i + 1}: ${u.split('?')[0]})`, async ({ page }) => {
    let dialog = false;
    page.on('dialog', async (d) => { dialog = true; await d.dismiss(); });
    await page.goto(u);
    await page.waitForTimeout(300);
    expect(await page.evaluate(() => (window as unknown as { __xss?: number }).__xss)).toBeUndefined();
    await expect(page.locator('#pwned')).toHaveCount(0);
    expect(dialog).toBe(false);
  });
});

test('every page sends a Content Security Policy', async ({ page }) => {
  for (const u of ['/', '/find/', '/tools/ai-automation-roi-calculator/', '/services/architecture-review/']) {
    await page.goto(u);
    const csp = await page.locator('meta[http-equiv="content-security-policy"]').getAttribute('content');
    expect(csp).toContain("object-src 'none'");
    expect(csp).toContain("base-uri 'self'");
    expect(csp).not.toMatch(/script-src[^;]*'unsafe-inline'/);
  }
});
