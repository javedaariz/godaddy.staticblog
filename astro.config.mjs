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

// https://astro.build/config
export default defineConfig({
  site: 'https://www.suggestionsblog.co.uk',
  trailingSlash: 'always',
  build: { format: 'directory' },
  redirects,
  integrations: [designPreviews, sitemap({ filter: (page) => !isNoindex(page) && !new URL(page).pathname.startsWith('/preview/') })],
  prefetch: { prefetchAll: false },
});
