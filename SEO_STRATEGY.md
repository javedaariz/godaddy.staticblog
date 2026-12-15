# SEO strategy: SuggestionsBlog

Last updated: 15 December 2026 (ecosystem Phase 2). No rankings, traffic or search volumes are claimed here: Search Console is not connected yet, so there is no data to quote.

## Technical foundation (built and checked on every build)

| Requirement | How it is met | Check |
| --- | --- | --- |
| Static, server-rendered HTML | Astro static build; directory, compare table and calculators work without JavaScript | e2e smoke tests |
| Unique titles and descriptions | `Base.astro`; title kept under ~60 characters when branded | `scripts/check-seo.mjs` |
| Canonicals, hreflang en-GB, Open Graph, Twitter cards | `Base.astro` | `check-seo.mjs` |
| XML sitemap, noindex pages excluded | `@astrojs/sitemap` with a noindex filter (D12), `lastmod` from content dates | `check-seo.mjs`, e2e |
| robots.txt | `src/pages/robots.txt.ts`: everything allowed except `/preview/` | e2e |
| Breadcrumbs + BreadcrumbList | `Breadcrumbs.astro` on every inner page | |
| Structured data | WebSite and Organization (every page), Article, FAQPage, ItemList (lists, comparisons), BreadcrumbList, SoftwareApplication (AI tool pages, with Offers only for confirmed prices, **no ratings**) | e2e asserts no rating markup |
| Redirects | `src/data/redirects.mjs`: legacy URLs and the brief's alias routes (D37) | `tests/redirects.test.ts` (no chains) |
| Broken links | Internal: every build. External: `npm run check:external` and the weekly Content health workflow | |
| Thin pages | Hubs, categories, audience pages, reviews, deals and newsletter stay noindex until they list real, verified content | `check-seo.mjs` |
| Freshness | `updatedDate`, `pricesChecked` and per-price `checked` dates shown on pages; freshness report in CI | |
| Accessibility and Core Web Vitals | axe tests in light and dark, desktop and mobile; Lighthouse workflow (lab data) | CI |

Pending: real 301s and security headers (need Cloudflare hosting, B1); IndexNow (needs a key file and a post-deploy ping, Phase 7); Search Console and Bing verification (owner, steps below).

## URL plan

Existing URLs are kept. The brief's route names map as follows: new pages at `/ai-tools/categories/`, `/ai-tools/free/`, `/ai-tools/for-business/`, `/ai-tools/for-developers/`, `/ai-tools/for-content-creators/`, `/ai-tools/for-students/`, `/ai-tools/<tool>/`, `/compare/`, `/cookie-policy/`, `/newsletter/`, `/deals/`. Aliases redirect to existing pages: `/business-software/`, `/developer-tools/`, `/calculators/`, `/digital-products/`, `/guides/`, `/affiliate-disclosure/`, `/privacy-policy/`. Not created yet because there is no content for them: `/accounting-software/` (accounting comparisons live under `/software/`), `/crm-software/`, `/web-hosting/`. They will be added with their first verified comparison, rather than as empty pages.

## Keyword research framework (no invented numbers)

1. **Sources allowed:** Google Search Console queries and impressions for this site; Bing Webmaster Tools; Google Trends (relative interest only); autocomplete and "People also ask" as evidence of questions; customer questions from the `/ask/` form and enquiries. Paid tools only if the owner subscribes.
2. **Record per topic** in `editorial/briefs/`: primary query, intent (informational, commercial, transactional), evidence and where it came from, competing page types, our unique angle (data, calculator, UK pricing), monetisation route, and `searchDemand: not researched` until a real source is cited.
3. **Prioritise** by: commercial intent × our ability to add original value (verified UK prices, a calculator, a comparison table) × monetisation route available (approved affiliate, own service, template). Volume is a tiebreaker only once Search Console data exists.
4. **Review monthly** once Search Console is connected: queries with impressions but low CTR get title/description work; pages on page 2 get content and internal links.

## Topic clusters

Each cluster has a hub, comparison pages, individual tool pages and a calculator where one fits:

- AI tools for small businesses (hub `/ai-tools/for-business/`, ROI calculator)
- Free AI tools (`/ai-tools/free/`)
- AI tools for developers and AI coding assistants (`/ai-tools/for-developers/`, `/developers/`)
- AI automation and n8n vs Make vs Zapier (`/automation/`, `/ai-tools/categories/automation/`)
- Local and private AI (`/ai-tools/categories/local-open-source/`, private AI assessment service)
- UK accounting and MTD software (`/software/`, Software Finder, cost calculator)
- Software subscription costs (cost calculator, `/discover/`)

## Internal linking rules

Every tool page links to its category, alternatives and the compare tool. Every list links to each tool. Hubs link to their calculators and the matching service. New articles must link to at least one tool page or calculator and be linked from their hub.

## Search Console and Bing (owner actions)

1. Search Console: add a **Domain property** for `suggestionsblog.co.uk` and verify with the DNS TXT record it gives you at your DNS provider. Then submit `https://www.suggestionsblog.co.uk/sitemap-index.xml`.
2. Bing Webmaster Tools: sign in and choose "Import from Google Search Console" (fastest), or verify with its DNS record, then submit the same sitemap.
3. Tell me when both are verified so the monthly review can use real query data.

## Never

Keyword stuffing, doorway or near-duplicate location pages, cloaking, bought or exchanged links, fake reviews or ratings, auto-published AI filler, or rating markup without hands-on evidence.
