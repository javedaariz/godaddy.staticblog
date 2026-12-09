import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { existsSync, readFileSync } from 'node:fs';
import { redirects } from './src/data/redirects.mjs';

// Keep every page marked noindex (empty hubs, planned products, 404) out of the sitemap.
// The sitemap is written after all pages are built, so the filter reads the generated HTML.
const isNoindex = (page) => {
  const file = `./dist${new URL(page).pathname}index.html`;
  return existsSync(file) && /<meta name="robots" content="noindex/.test(readFileSync(file, 'utf8'));
};

// https://astro.build/config
export default defineConfig({
  site: 'https://www.suggestionsblog.co.uk',
  trailingSlash: 'always',
  build: { format: 'directory' },
  redirects,
  integrations: [sitemap({ filter: (page) => !isNoindex(page) })],
  prefetch: { prefetchAll: false },
});
