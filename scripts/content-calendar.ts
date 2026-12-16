// Regenerates docs/content-calendar.md from editorial/briefs/. Run: npm run calendar
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { parse } from 'yaml';

const dir = 'editorial/briefs';
const briefs = readdirSync(dir).filter((f) => f.endsWith('.md')).map((f) => ({ slug: f.replace(/\.md$/, ''), ...parse(readFileSync(`${dir}/${f}`, 'utf8').split('---')[1]) }));
briefs.sort((a, b) => String(a.targetMonth).localeCompare(String(b.targetMonth)) || a.priority - b.priority || a.title.localeCompare(b.title));
const months = [...new Set(briefs.map((b) => String(b.targetMonth)))];
const name = (m: string) => new Date(`${m}-01T00:00:00Z`).toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' });
const lines = [
  '# Content calendar',
  '',
  'Generated from `editorial/briefs/` by `npm run calendar`. Edit the briefs, not this file.',
  '',
  'Briefs are planning files only: they live outside `src/content/`, so they are never built. To start writing, copy the matching template from `docs/content-templates/` into the right collection with `status: draft`, and open an issue with the "Content brief" template to track it through review and fact check.',
  '',
  'Priority: 1 = do first. Search demand is "not researched" until checked in a keyword tool; we do not estimate it.',
  '',
  `${briefs.length} topics in total.`,
  '',
  '## First to write',
  '',
  'The priority 1 briefs, in order. They support the free tools, the main comparisons and the services, and every one can be fully sourced from official pages or our own tests. Drafts are written to `status: draft` and are never published without review.',
  '',
  ...briefs.filter((b) => b.priority === 1).map((b, i) => `${i + 1}. [${b.title}](../editorial/briefs/${b.slug}.md) (${name(String(b.targetMonth))})`),
  '',
];
for (const m of months) {
  lines.push(`## ${name(m)}`, '', '| P | Title | Type | Section | Status | Evidence needed |', '| --- | --- | --- | --- | --- | --- |');
  for (const b of briefs.filter((x) => String(x.targetMonth) === m)) lines.push(`| ${b.priority} | [${b.title}](../editorial/briefs/${b.slug}.md) | ${b.type} | ${b.section} | ${b.status} | ${b.evidenceNeeded.join('; ')} |`);
  lines.push('');
}
writeFileSync('docs/content-calendar.md', lines.join('\n'));
console.log(`Wrote docs/content-calendar.md (${briefs.length} briefs, ${months.length} months)`);
