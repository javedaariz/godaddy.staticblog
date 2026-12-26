import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadEnv } from 'vite';
import { redirects } from './src/data/redirects.mjs';
import { adsConfig, adsTxt, relaxPage } from './src/lib/ads.ts';

// Forms that post with fetch() (the service enquiry form) need their endpoint's origin in
// connect-src. Only a plain https origin is added, and only when the variable is set.
const env = { ...loadEnv(process.env.NODE_ENV ?? 'production', process.cwd(), 'PUBLIC_'), ...process.env };
const fetchFormOrigins = [env.PUBLIC_ENQUIRY_ACTION].flatMap((v) => {
  try {
    const u = new URL(String(v ?? '').trim());
    return u.protocol === 'https:' && !u.username && !u.password ? [u.origin] : [];
  } catch {
    return [];
  }
});

// The self-hosted analytics collector (analytics-worker/) receives beacons, so its origin goes in
// connect-src too. Same rules as src/lib/analytics.ts: https, or http://localhost for local testing.
const analyticsOrigin = (() => {
  if (String(env.PUBLIC_ANALYTICS_PROVIDER ?? '').trim().toLowerCase() !== 'self') return [];
  try {
    const u = new URL(String(env.PUBLIC_ANALYTICS_ENDPOINT ?? '').trim());
    const local = u.protocol === 'http:' && /^(localhost|127\.0\.0\.1)$/.test(u.hostname);
    return (u.protocol === 'https:' || local) && !u.username && !u.password ? [u.origin] : [];
  } catch {
    return [];
  }
})();

// Cloudflare Turnstile (spam check on the enquiry form) loads a script and an iframe from
// challenges.cloudflare.com, so both are allowed only when a site key is configured.
const turnstile = /^[0-9A-Za-z_-]{10,100}$/.test(String(env.PUBLIC_TURNSTILE_SITE_KEY ?? '').trim()) ? ['https://challenges.cloudflare.com'] : [];

// Keep every page marked noindex (empty hubs, planned products, 404) out of the sitemap.
// The sitemap is written after all pages are built, so the filter reads the generated HTML.
const isNoindex = (page) => {
  const file = `./dist${new URL(page).pathname}index.html`;
  return existsSync(file) && /<meta name="robots" content="noindex/.test(readFileSync(file, 'utf8'));
};

// <lastmod> for articles and buying guides, from each file's updatedDate, so Google recrawls a guide
// soon after its prices or picks change. Pages without content dates get no lastmod (better than a
// build date that changes on every deploy, which Google learns to ignore).
const lastmod = new Map();
for (const [dir, key] of [['posts', 'category'], ['suggestions', 'niche'], ['reviews', null]]) {
  const base = `./src/content/${dir}`;
  if (!existsSync(base)) continue;
  for (const f of readdirSync(base).filter((x) => x.endsWith('.md'))) {
    const fm = readFileSync(`${base}/${f}`, 'utf8').split(/^---$/m)[1] ?? '';
    const field = (k) => fm.match(new RegExp(`^${k}:\\s*['"]?([^'"\\n]+)`, 'm'))?.[1]?.trim();
    const updated = field('updatedDate');
    const section = key ? field(key) : 'reviews';
    if (updated && section && !Number.isNaN(Date.parse(updated))) lastmod.set(`/${section}/${f.replace(/\.md$/, '')}/`, new Date(updated).toISOString());
  }
}

// Design prototypes (src/prototypes/) are local-only. They are injected in `astro dev`, or in a
// build only when PREVIEW_DESIGNS=1 is set. CI and the deploy workflow never set it, so the
// prototypes are not built, deployed, indexed or listed in the sitemap.
const designPreviews = {
  name: 'design-previews',
  hooks: {
    'astro:config:setup': ({ command, injectRoute }) => {
      if (command !== 'dev' && process.env.PREVIEW_DESIGNS !== '1') return;
      injectRoute({ pattern: '/preview/', entrypoint: './src/prototypes/index.astro' });
      for (const d of ['a', 'b', 'c']) injectRoute({ pattern: `/preview/design-${d}/`, entrypoint: `./src/prototypes/design-${d}.astro` });
    },
  },
};

// Display ads (src/lib/ads.ts): writes /ads.txt once there is a publisher id, and widens the
// Content Security Policy on pages that contain a Google ad unit. Does nothing when ads are off.
const displayAds = {
  name: 'display-ads',
  hooks: {
    'astro:build:done': ({ dir }) => {
      const ads = adsConfig(env);
      const out = fileURLToPath(dir);
      const txt = adsTxt(ads);
      if (txt) writeFileSync(`${out}ads.txt`, txt);
      if (!ads.live) return;
      // Old addresses such as /blog.html/ are folders, so check the entry type, not only the name.
      for (const f of readdirSync(out, { recursive: true, withFileTypes: true }).filter((x) => x.isFile() && x.name.endsWith('.html'))) {
        const path = join(f.parentPath, f.name);
        const html = relaxPage(readFileSync(path, 'utf8'));
        if (html) writeFileSync(path, html);
      }
    },
  },
};

// https://astro.build/config
export default defineConfig({
  site: 'https://www.suggestionsblog.co.uk',
  trailingSlash: 'always',
  build: { format: 'directory' },
  redirects,
  integrations: [
    designPreviews,
    displayAds,
    sitemap({
      filter: (page) => !isNoindex(page) && !new URL(page).pathname.startsWith('/preview/'),
      serialize: (item) => {
        const date = lastmod.get(new URL(item.url).pathname);
        return date ? { ...item, lastmod: date } : item;
      },
    }),
  ],
  prefetch: { prefetchAll: false },
  // Prism uses classes, not inline styles, so code blocks work under the CSP below.
  markdown: { syntaxHighlight: 'prism' },
  // Content Security Policy as a <meta> tag (GitHub Pages cannot send headers). Astro hashes
  // its own scripts and styles; anything else is blocked. Inline style="" attributes are
  // allowed (low risk); inline event handlers are not, so never add onclick= etc.
  security: {
    csp: {
      algorithm: 'SHA-256',
      directives: [
        "default-src 'self'",
        "img-src 'self' data: https:",
        "font-src 'self'",
        ["connect-src 'self' https://plausible.io https://cloudflareinsights.com", ...fetchFormOrigins, ...analyticsOrigin].join(' '),
        "form-action 'self' https:",
        "base-uri 'self'",
        "object-src 'none'",
        ...(turnstile.length ? [`frame-src ${turnstile.join(' ')}`] : []),
        "upgrade-insecure-requests",
      ],
      scriptDirective: { resources: ["'self'", 'https://plausible.io', 'https://static.cloudflareinsights.com', ...turnstile] },
      styleDirective: { resources: ["'self'", { resource: "'unsafe-inline'", kind: 'attribute' }] },
    },
  },
});
