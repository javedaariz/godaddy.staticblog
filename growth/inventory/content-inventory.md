# Content inventory

Snapshot: 17 December 2026, built from `main` at `b24a92e` and compared with the live site. Per-URL detail (title and description lengths, H1, word count, structured data, external hosts, redirect target) is in [`2026-12-17-url-inventory.csv`](2026-12-17-url-inventory.csv). Regenerate by building and running the inventory script described in the daily report.

## Repository vs live site

| Check | Repository build | Live (www.suggestionsblog.co.uk) | Result |
| --- | --- | --- | --- |
| Sitemap URLs | 85 | 85 | **Identical** set (diffed URL by URL) |
| Search index (`/search-index.json`) | 57 entries | 57 entries, same URLs | Identical |
| Homepage price date | "Prices last checked 9 Dec 2026" | Same | Identical (and misleading, see issues) |
| Privacy policy analytics wording | Self-hosted panel variant | Self-hosted panel variant (updated 13 Dec) | Consistent with `PUBLIC_ANALYTICS_PROVIDER=self` |

**No stale deployment found.** Latest merge (PR #41, 17 Dec 19:07 UTC) changed only the analytics worker, which does not affect page output. Only some pages were fetched directly from the live site; the comparison relies on the sitemap, search index, homepage and privacy page.

## Totals

| Item | Count | Notes |
| --- | --- | --- |
| HTML files built | 158 | Includes redirect stubs and legacy pages |
| Indexable pages in sitemap | 85 | |
| Noindex pages (built, not redirects) | 15 | 8 templates "in preparation", `/automation/`, `/developers/`, `/remote-work/`, `/reviews/`, `/deals/`, `/newsletter/`, `/404.html` |
| Redirect stubs | 45 | From `src/data/redirects.mjs` (legacy URLs and alias routes); also emitted to `_redirects` for Cloudflare |
| Legacy pages indexable but **not in sitemap** | 13 | `/age_calculator.html`, `/bmi_calculator.html`, `/calculator.html`, `/calculator_scientific.html`, `/currency_converter.html`, `/date_difference_calculator.html`, `/loan_emi_calculator.html`, `/time_zone_converter.html`, `/tip_calculator.html`, `/unit_converter.html`, `/CheapestCoastalTowns.html` (no meta description), `/tourist-spots-explorer/Index.html`, `/tourist-spots-explorer/tourist_spots.html` |

## Articles (14 posts, all last updated 18 Nov 2026)

| Category | Articles |
| --- | --- |
| freelancer-finance (5) | making-tax-digital-2027-are-you-in; mtd-quarterly-deadlines-2027-28; financial-planning-for-uk-freelancers; digital-vs-physical-products; how-online-stores-build-customer-trust |
| money (3) | 10-practical-ways-to-save-money; cash-isa-limit-stays-20000; tax-on-savings-interest-april-2027 |
| tech-ai (2) | how-ai-is-changing-work; productivity-tools-for-professionals (these two are the homepage's "Published" AI guides) |
| health (2) | daily-habits-for-sustainable-health; nutrition-tips-for-busy-professionals |
| learn (2) | online-learning-platforms; staying-motivated-in-self-paced-learning |

## Comparisons / buying guides (4)

| URL | Products | Updated | Prices checked | Evidence |
| --- | --- | --- | --- | --- |
| /software/best-accounting-software-for-sole-traders/ | 4 (FreeAgent, Xero, QuickBooks, Clear Books) | 14 Dec | 9 Dec | Research |
| /software/best-mtd-software-for-sole-traders/ | 6 | 14 Dec | 14 Dec | Research |
| /mobiles/best-phones-under-500/ | 5 | 8 Dec | 8 Dec | — |
| /cars/best-cheap-new-cars-under-20000/ | 6 | 8 Dec | 8 Dec | — |

`src/content/reviews/` is empty; `/reviews/` is noindex.

## Categories and hubs

Niches: `/software/`, `/mobiles/`, `/cars/`. Guide categories: `/freelancer-finance/`, `/money/`, `/tech-ai/`, `/health/`, `/learn/`, `/remote-work/` (noindex, no posts). Sections: `/ai-tools/` (indexable), `/automation/` and `/developers/` (noindex, planned content only). Also `/comparisons/`, `/discover/` (software directory), `/blog/`, `/sitemap/`.

## Software catalogue (`src/data/products.ts`, `software-plans.ts`)

7 products, 15 plans. Re-verified today (17 Dec) on provider pages: Xero (Simple, Ignite, Grow), FreeAgent (sole trader monthly/annual), Clear Books (3 sole trader plans), QuickBooks (still no Sole Trader price shown), Sage Sole Trader (Free and paid), Square Appointments (3 plans). Not re-checked today: Zoho Invoice.

| Product | Plans | Verification |
| --- | --- | --- |
| Xero | 3 | partial |
| FreeAgent | 2 | partial |
| Clear Books | 3 | partial |
| QuickBooks | 1 (price null) | **unverified** |
| Sage Accounting | 2 | partial |
| Zoho Invoice | 1 | partial |
| Square Appointments | 3 | partial |

Plans seen on provider pages today but **not in the catalogue**: QuickBooks Simple Start (£18), FreeAgent Landlord (£10), Clear Books Property Free/Property, Sage Start/Standard/Plus, Xero Comprehensive/Ultimate.

## AI tools directory

Published (8): Claude, GitHub Copilot, n8n, Zapier, Ollama, Gemini, ElevenLabs, Notion. In research, not built (3): ChatGPT, Make, Perplexity. Populated categories: 9. Audience pages: 4. `/compare/` (up to 4 tools).

## Calculators and tools

Current (5): `/tools/software-cost-calculator/`, `/tools/ai-automation-roi-calculator/`, `/tools/ai-api-cost-calculator/`, `/tools/ai-readiness-assessment/`, `/tools/software-modernisation-assessment/`. Plus `/find/` (Software Finder) and `/compare/`. Legacy (10): the root `*.html` calculators listed above.

## Services and public consulting prices (8)

Technology consultation £49; AI and business automation assessment £149; Software architecture review £299; Legacy .NET migration assessment £499; Private AI implementation assessment £499; Workflow automation implementation from £750; Cloud cost optimisation and Custom software development: price on request. Each fixed price is also published as `Offer` structured data.

## Templates / digital products (8)

All noindex, "In preparation" or not yet available.

## Commercial links

- **Affiliate links live: 0.** All 17 registered programmes are `not-applied`; no page carries `rel="sponsored"` (only the policy pages mention the term).
- Outbound provider links (plain): Xero, FreeAgent, Clear Books, QuickBooks (3 pages each), Sage (2), Zoho and Square (only `/discover/`), AI tool sites (1 each), phone retailers (Google Store, Currys, Mi, OnePlus, Argos).
- 41 distinct external hosts in total (full list per page in the CSV).

## Authors

1 team byline: `/authors/editorial-team/` (ProfilePage + Organization), `/authors/` index. Personal name removed from the site on 17 Dec 2026; the old author URL 301-redirects to the team page.

## Metadata records (from the build's SEO check and the CSV)

- 85 indexable pages: all have a unique title, description and canonical (build check: 0 problems).
- Titles over 60 characters: homepage (70). Others ≤60.
- `/tools/software-cost-calculator/` had no BreadcrumbList (fixed on the Day 1 branch).
- Legacy `.html` pages are outside the SEO check's scope; one has no description.

## Sitemap

`/sitemap-index.xml` → `/sitemap-0.xml`, 85 URLs. `lastmod` is set only for posts and comparisons. Noindex pages are excluded correctly. Legacy `.html` pages are not listed (they are indexable by default).

## Analytics integrations

| Integration | State |
| --- | --- |
| Self-hosted cookieless panel (Cloudflare Worker + D1) | Live (privacy policy confirms) |
| Plausible | Supported, not configured |
| Cloudflare Web Analytics beacon | Supported, not configured |
| Google Analytics / GTM | Not present |
| Search Console | Domain verification TXT exists; no data access here |
| Second worker deployment (`--env inclusive`) | For the Inclusive Inventions site |
