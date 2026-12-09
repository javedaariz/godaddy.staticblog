// Automated accessibility checks (axe-core, WCAG 2.2 A and AA rules). Automated checks find
// roughly a third of issues; keyboard and screen-reader checks are in docs/testing-report.md.
import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { pages } from './pages';

for (const theme of ['light', 'dark'] as const) {
  for (const p of pages) {
    test(`${p.name} has no WCAG A/AA violations (${theme})`, async ({ page }) => {
      await page.addInitScript((t) => localStorage.setItem('sb-theme', t), theme);
      await page.goto(p.path);
      await page.waitForLoadState('networkidle');
      const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
      const summary = r.violations.map((v) => `${v.impact} ${v.id}: ${v.help} (${v.nodes.length}) e.g. ${v.nodes[0]?.target.join(' ')}`);
      expect(summary).toEqual([]);
    });
  }
}
