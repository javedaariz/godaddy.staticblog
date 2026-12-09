// Checks external links in the built site (dist/). Run after `npm run build`.
// Used by the weekly "Content health" workflow; not part of the normal build because
// third-party sites can be slow or block automated requests.
// Output: Markdown table of failures (stdout and GitHub job summary). Exit 1 if any fail.
import { readdirSync, readFileSync, statSync, appendFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const dist = resolve('dist');
const OWN = /^https?:\/\/(www\.)?suggestionsblog\.co\.uk/;
const links = new Map(); // url -> Set(page)
(function walk(dir) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p);
    else if (name.endsWith('.html')) {
      const html = readFileSync(p, 'utf8');
      if (/<meta http-equiv="refresh"/.test(html)) continue;
      const page = '/' + p.slice(dist.length + 1).replace(/index\.html$/, '');
      for (const m of html.matchAll(/<a\s[^>]*href="(https?:\/\/[^"#]+)/g)) {
        const url = m[1].replace(/&amp;/g, '&');
        if (OWN.test(url)) continue;
        if (!links.has(url)) links.set(url, new Set());
        links.get(url).add(page);
      }
    }
  }
})(dist);

const UA = 'Mozilla/5.0 (compatible; SuggestionsBlogLinkCheck/1.0)';
async function check(url) {
  for (const method of ['HEAD', 'GET']) {
    try {
      const res = await fetch(url, { method, redirect: 'follow', signal: AbortSignal.timeout(15000), headers: { 'user-agent': UA } });
      if (res.ok) return { ok: true, status: res.status };
      // Many sites refuse HEAD or bots; only a GET result counts as a failure.
      if (method === 'GET') return { ok: false, status: res.status };
    } catch (e) {
      if (method === 'GET') return { ok: false, status: e.name === 'TimeoutError' ? 'timeout' : 'error' };
    }
  }
}

const urls = [...links.keys()];
const results = [];
const CONCURRENCY = 8;
for (let i = 0; i < urls.length; i += CONCURRENCY) {
  const batch = urls.slice(i, i + CONCURRENCY);
  results.push(...(await Promise.all(batch.map(async (u) => ({ url: u, ...(await check(u)) })))));
}
// 401/403/429 usually mean "blocks bots", not "broken"; list them separately.
const blocked = results.filter((r) => !r.ok && [401, 403, 429].includes(r.status));
const broken = results.filter((r) => !r.ok && ![401, 403, 429].includes(r.status));
const table = (list) => ['| Status | URL | Pages |', '| --- | --- | --- |', ...list.map((r) => `| ${r.status} | ${r.url} | ${[...links.get(r.url)].slice(0, 3).join(', ')} |`)];
const out = [
  `## External links (${new Date().toISOString().slice(0, 10)})`,
  '',
  `Checked ${urls.length} unique external links. Broken: ${broken.length}. Refused automated check: ${blocked.length}.`,
  '',
  ...(broken.length ? ['### Broken', '', ...table(broken), ''] : []),
  ...(blocked.length ? ['### Refused automated check (check by hand)', '', ...table(blocked), ''] : []),
].join('\n');
console.log(out);
writeFileSync('external-links-report.md', out);
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, out);
process.exit(broken.length ? 1 : 0);
