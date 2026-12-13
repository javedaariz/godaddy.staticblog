import { test, expect } from '@playwright/test';
import { pages } from './pages';

for (const p of pages) {
  test(`${p.name} loads cleanly`, async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    const failed: string[] = [];
    page.on('response', (r) => { if (r.url().startsWith('http://localhost') && r.status() >= 400) failed.push(`${r.status()} ${r.url()}`); });
    const res = await page.goto(p.path);
    expect(res?.status()).toBe(200);
    await expect(page.locator('h1')).toHaveCount(1);
    // The brand is added to <title> only when it fits in 60 characters (Base.astro), so a long
    // title may not carry it. Check the title is set and short enough, and the brand is in og:site_name.
    const title = await page.title();
    expect(title.trim().length).toBeGreaterThan(0);
    expect(title.length).toBeLessThanOrEqual(75);
    expect(await page.locator('meta[property="og:site_name"]').getAttribute('content')).toBe('Suggestions Blog');
    expect(await page.locator('link[rel=canonical]').getAttribute('href')).toMatch(/^https:\/\/www\.suggestionsblog\.co\.uk\//);
    // No horizontal scrolling at this viewport.
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(1);
    expect(failed).toEqual([]);
    expect(errors).toEqual([]);
  });
}

test('404 page is served for unknown URLs', async ({ page }) => {
  const res = await page.goto('/this-page-does-not-exist/');
  expect(res?.status()).toBe(404);
  await expect(page.locator('h1')).toBeVisible();
});

test('robots.txt and sitemap are served and point at the live domain', async ({ request }) => {
  const robots = await request.get('/robots.txt');
  expect(robots.status()).toBe(200);
  expect(await robots.text()).toContain('Sitemap: https://www.suggestionsblog.co.uk/sitemap-index.xml');
  const sm = await request.get('/sitemap-0.xml');
  expect(sm.status()).toBe(200);
  const xml = await sm.text();
  expect(xml).toContain('<loc>https://www.suggestionsblog.co.uk/</loc>');
  expect(xml).not.toContain('/templates/uk-it-contractor-toolkit/'); // noindex pages stay out
  expect(xml).not.toContain('/preview/');
});
