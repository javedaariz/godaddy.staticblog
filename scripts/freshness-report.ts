// Content freshness report: prices and pages that are due a re-check.
// Run: npm run report:freshness  (prints Markdown; also writes to the GitHub job summary in CI)
// Options: --price-days=90 --page-days=180 --fail (exit 1 when anything is due)
import { readdirSync, readFileSync, appendFileSync } from 'node:fs';
import { parse } from 'yaml';
import { softwarePlans } from '../src/data/software-plans.ts';
import { programmes } from '../src/data/affiliate.ts';
import { programmeIssues } from '../src/lib/outbound.ts';
import { daysBetween, reviewDue, isLive, type Status } from '../src/lib/editorial.ts';

const arg = (k: string, d: number) => Number(process.argv.find((a) => a.startsWith(`--${k}=`))?.split('=')[1] ?? d);
const priceDays = arg('price-days', 90);
const pageDays = arg('page-days', 180);
const now = new Date();
const rows: string[][] = [];

for (const p of softwarePlans) {
  const dates = p.sources.map((s) => new Date(s.checked));
  const oldest = dates.length ? new Date(Math.min(...dates.map(Number))) : null;
  const age = oldest ? daysBetween(oldest, now) : null;
  if (age === null || age > priceDays) rows.push(['Plan price', `${p.product} ${p.plan}`, oldest ? oldest.toISOString().slice(0, 10) : 'never', age === null ? 'no source' : `${age} days`]);
}

for (const p of programmes) {
  const issues = programmeIssues(p, now);
  if (issues.length) rows.push(['Affiliate programme', p.name, p.lastVerified ?? 'never', issues.join('; ')]);
  else if (p.status === 'approved' && p.lastVerified && daysBetween(new Date(p.lastVerified), now) > 335) rows.push(['Affiliate programme', p.name, p.lastVerified, 'terms due a re-check within 30 days']);
}

function frontMatter(file: string) {
  return parse(readFileSync(file, 'utf8').split('---')[1]) as Record<string, unknown>;
}
const d = (v: unknown) => (v ? new Date(String(v)) : undefined);
for (const [dir, label] of [['src/content/suggestions', 'Comparison'], ['src/content/posts', 'Article'], ['src/content/reviews', 'Review']] as const) {
  let files: string[] = [];
  try { files = readdirSync(dir).filter((f) => f.endsWith('.md')); } catch { continue; }
  for (const f of files) {
    const m = frontMatter(`${dir}/${f}`);
    const status = (m.status as Status) ?? 'published';
    if (!isLive({ status, draft: Boolean(m.draft) }, { now })) continue;
    const prices = d(m.pricesChecked);
    if (prices && daysBetween(prices, now) > priceDays) rows.push([`${label} prices`, f, prices.toISOString().slice(0, 10), `${daysBetween(prices, now)} days`]);
    if (status === 'needs-update') rows.push([`${label}`, f, '', 'marked needs-update']);
    else if (reviewDue({ updatedDate: d(m.updatedDate), reviewBy: d(m.reviewBy) }, now, pageDays)) rows.push([`${label} review`, f, String(m.reviewBy ?? m.updatedDate ?? ''), m.reviewBy ? 'reviewBy passed' : `not updated for ${pageDays}+ days`]);
  }
}

const out = [
  `## Content freshness report (${now.toISOString().slice(0, 10)})`,
  '',
  `Prices older than ${priceDays} days and pages not updated for ${pageDays} days (or past their reviewBy date).`,
  '',
  ...(rows.length
    ? ['| What | Item | Last checked | Why |', '| --- | --- | --- | --- |', ...rows.map((r) => `| ${r.join(' | ')} |`)]
    : ['Nothing is due a re-check.']),
  '',
].join('\n');
console.log(out);
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, out);
if (process.argv.includes('--fail') && rows.length) process.exit(1);
