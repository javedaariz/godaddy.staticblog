// Post-build SEO checks on dist/. Fails the build on:
// - an indexable page without a <title>, meta description, canonical, or exactly one <h1>
// - duplicate titles or descriptions across indexable pages
// - a noindex page listed in the sitemap
// - a canonical that does not match the page URL
// - an indexable page without a self-referencing hreflang="en-GB" link
// - invalid JSON-LD, or Product/Review markup with a rating (we never publish aggregate ratings)
// - an unpublished preview page in a build (SHOW_UNPUBLISHED must never be set for deploys)
// Redirect stubs and legacy files copied from public/ are skipped.
import { readdirSync, readFileSync, statSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';

const dist = resolve('dist');
const SITE = 'https://www.suggestionsblog.co.uk';
const pages = [];
(function walk(dir) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p);
    else if (name === 'index.html' || name === '404.html') pages.push(p);
  }
})(dist);

const problems = [];
const titles = new Map();
const descs = new Map();
const noindex = new Set();
let checked = 0;
const get = (html, re) => html.match(re)?.[1];

for (const file of pages) {
  const html = readFileSync(file, 'utf8');
  const rel = '/' + file.slice(dist.length + 1).replace(/index\.html$/, '');
  if (/<meta http-equiv="refresh"/.test(html)) continue; // redirect stub
  if (html.includes('data-unpublished-preview') && process.env.SHOW_UNPUBLISHED !== '1') problems.push(`${rel}: unpublished preview page in a production build`);
  if (!/<meta name="robots"/.test(html)) continue; // legacy file not using our layout
  const isNoindex = /<meta name="robots" content="noindex/.test(html);
  if (isNoindex) { noindex.add(SITE + rel); continue; }
  checked++;
  const title = get(html, /<title>([^<]*)<\/title>/);
  const desc = get(html, /<meta name="description" content="([^"]*)"/);
  const canon = get(html, /<link rel="canonical" href="([^"]*)"/);
  const h1s = (html.match(/<h1[\s>]/g) || []).length;
  if (!title) problems.push(`${rel}: missing <title>`);
  if (!desc) problems.push(`${rel}: missing meta description`);
  else if (desc.length < 50 || desc.length > 170) problems.push(`${rel}: description length ${desc.length} (aim 70-160)`);
  if (!canon) problems.push(`${rel}: missing canonical`);
  else if (canon !== SITE + rel) problems.push(`${rel}: canonical ${canon} does not match`);
  if (canon && !html.includes(`<link rel="alternate" hreflang="en-GB" href="${canon}">`)) problems.push(`${rel}: missing self-referencing hreflang en-GB`);
  if (h1s !== 1) problems.push(`${rel}: ${h1s} <h1> elements (want exactly 1)`);
  if (title) titles.set(title, [...(titles.get(title) || []), rel]);
  if (desc) descs.set(desc, [...(descs.get(desc) || []), rel]);
  for (const m of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    let data;
    try { data = JSON.parse(m[1]); } catch { problems.push(`${rel}: invalid JSON-LD`); continue; }
    const s = JSON.stringify(data);
    if (/"aggregateRating"|"reviewRating"/.test(s)) problems.push(`${rel}: rating markup found; only publish with genuine visible reviews`);
  }
}
for (const [t, list] of titles) if (list.length > 1) problems.push(`Duplicate title "${t}": ${list.join(', ')}`);
for (const [d, list] of descs) if (list.length > 1) problems.push(`Duplicate description on: ${list.join(', ')}`);

const smFiles = readdirSync(dist).filter((f) => /^sitemap-\d+\.xml$/.test(f));
for (const f of smFiles) {
  const xml = readFileSync(join(dist, f), 'utf8');
  for (const m of xml.matchAll(/<loc>([^<]+)<\/loc>/g)) {
    if (noindex.has(m[1])) problems.push(`Sitemap lists noindex page ${m[1]}`);
    const path = new URL(m[1]).pathname;
    if (!existsSync(join(dist, path, 'index.html'))) problems.push(`Sitemap lists missing page ${m[1]}`);
  }
}

for (const p of problems) console.error('SEO  ' + p);
console.log(`SEO check: ${checked} indexable pages, ${noindex.size} noindex, ${smFiles.length} sitemap file(s). Problems: ${problems.length}`);
process.exit(problems.length ? 1 : 0);
