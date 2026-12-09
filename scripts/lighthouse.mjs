// Lighthouse lab runs against the built site (dist/), served locally like GitHub Pages.
// Run: npm run build && npm run lighthouse   (CHROME_PATH=/path/to/chrome if needed)
// These are LAB results on one machine with simulated mobile throttling. They are not
// field data from real visitors and will differ between runs and machines.
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync, appendFileSync } from 'node:fs';
import lighthouse from 'lighthouse';
import * as chromeLauncher from 'chrome-launcher';

const pages = ['/', '/find/?niche=software', '/tools/software-cost-calculator/', '/tools/ai-automation-roi-calculator/', '/software/best-accounting-software-for-sole-traders/', '/tech-ai/how-ai-is-changing-work/', '/services/architecture-review/'];
const port = 4323;
const server = spawn(process.execPath, ['scripts/serve-dist.mjs'], { env: { ...process.env, PORT: String(port) }, stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 800));

const chrome = await chromeLauncher.launch({ chromePath: process.env.CHROME_PATH, chromeFlags: ['--headless=new', '--no-sandbox'] });
const rows = [];
mkdirSync('lighthouse-report', { recursive: true });
try {
  for (const path of pages) {
    const r = await lighthouse(`http://localhost:${port}${path}`, { port: chrome.port, output: 'html', logLevel: 'error' });
    const c = r.lhr.categories;
    const a = r.lhr.audits;
    const s = (k) => Math.round((c[k]?.score ?? 0) * 100);
    rows.push([path, s('performance'), s('accessibility'), s('best-practices'), s('seo'), a['largest-contentful-paint'].displayValue, a['cumulative-layout-shift'].displayValue, a['total-blocking-time'].displayValue]);
    writeFileSync(`lighthouse-report/${path.replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '') || 'home'}.html`, r.report);
  }
} finally {
  await chrome.kill();
  server.kill();
}
const out = [
  `## Lighthouse lab results (${new Date().toISOString().slice(0, 10)}, Lighthouse ${(await import('lighthouse/package.json', { with: { type: 'json' } })).default.version}, mobile, simulated throttling)`,
  '',
  'Lab data from one run on one machine, served locally. Not real-visitor (field) data.',
  '',
  '| Page | Perf | A11y | Best practices | SEO | LCP | CLS | TBT |',
  '| --- | --- | --- | --- | --- | --- | --- | --- |',
  ...rows.map((r) => `| ${r.join(' | ')} |`),
  '',
].join('\n');
console.log(out);
writeFileSync('lighthouse-report/summary.md', out);
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, out);
