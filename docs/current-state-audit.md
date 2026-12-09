# Current-state audit

Phase 0 audit of `javedaariz/godaddy.staticblog` (www.suggestionsblog.co.uk).
Audited on 9 December 2026 at commit `8122328` (main, after PR 5 merged).

Everything below was read from the repository or produced by running commands in it. Nothing here comes from Search Console, analytics or server logs: no such access was available, and the live site could not be reached from the audit environment (its network policy blocks the domain). Statements about live behaviour are marked **verify on live**.

## 1. Summary

| Area | Finding | Severity |
| --- | --- | --- |
| Stack | Astro 7.4 static site, TypeScript, Markdown content collections, no client framework. Healthy and current. | OK |
| Hosting | GitHub Pages via Actions. Merging to `main` publishes. No server, no functions, no custom HTTP headers. | Constraint |
| Backend | None. No database, API, authentication or server-side storage. | **Blocking for admin, leads, payments** |
| Repository visibility | **Public.** Anything committed is world-readable, including history. | **High: rules out storing commissions, leads or admin data in the repo** |
| Content | 14 guide posts, 3 comparison pages (software, cars, mobiles), 1 software calculator, 10 legacy calculators. | Small but clean |
| Budget Finder | Deterministic, tested software flow (accounting, invoicing, booking) with eligibility rules and an "unknown" state. Good base for the Software Finder. | Strong |
| Pricing engine | Integer pence, explicit VAT basis, promotions, seats, add-ons, `null` = unknown. 27 passing tests. | Strong |
| Affiliate | No programmes. One `link` field renders `rel="sponsored noopener"`. Article-level disclosure exists but only when `affiliate: true`. | Gap |
| SEO | Canonicals, OG, sitemap, robots, Article/Breadcrumb/ItemList/FAQ JSON-LD, noindex on empty hubs. | Good |
| Analytics / consent | None installed. Privacy policy says so. Legacy tools call third-party APIs from the browser. | Gap (and a privacy note) |
| Tests | Node built-in test runner, 27 unit tests, post-build internal link check. No E2E, accessibility or SEO tests. | Partial |
| Dependencies | `npm audit`: 0 vulnerabilities. Four patch updates available. | OK |
| Dead files | 41 root-level legacy HTML files (incl. `topics/`), a `Knowledge_Hub_Website/` copy and a root `tourist-spots-explorer/` duplicate are in the repo but are not built or deployed. | Housekeeping |

## 2. Repository and Git status

- Branches: `main`, `claude/project-thread-siua2z` (this work, identical to `main` at the start).
- Working tree clean. No stashes.
- The user's local folder `D:\Code\BloggingSite` was checked: it is **empty** (no clone, no uncommitted edits), so there is nothing local to preserve.
- 198 tracked files outside `node_modules`.

## 3. Technology stack

| Layer | What is there | Version |
| --- | --- | --- |
| Framework | Astro, static output, `trailingSlash: 'always'`, `build.format: 'directory'` | 7.4.13 (7.4.14 available) |
| Language | TypeScript (strict tsconfig), plain JS in `<script>` blocks | via Astro |
| Content | Astro content collections (`glob` loader) with Zod schemas: `posts`, `suggestions` | |
| Styling | One global stylesheet `src/styles/global.css` (456 lines), self-hosted Inter variable font | `@fontsource-variable/inter` 5.3.0 |
| Integrations | `@astrojs/sitemap`, `@astrojs/rss` | 3.7.6, 4.0.19 |
| Runtime | Node ≥ 22.12 (`engines`). Audit ran on Node 22.23.5, npm 10.9.9 | |
| Python scripts | `make-spreadsheet.py`, `check-spreadsheet.py` (openpyxl + LibreOffice for the .xlsx) | |

There is no backend tier: no API routes, no server adapter, no database, no ORM, no authentication, no sessions.

## 4. Architecture

```
src/content/posts/*.md          guide articles (14)
src/content/suggestions/*.md    "which should I buy" comparisons (3)
src/data/site.ts                brand, author, categories, nav, env-driven form endpoints
src/data/niches.ts              cars | mobiles | software niche config
src/data/software-plans.ts      15 software plans, prices in pence, sources and check dates
src/data/redirects.mjs          legacy URL map
src/lib/pricing.ts              pricing engine (pure, tested)
src/lib/software-finder.ts      eligibility and ranking for the software finder (pure, tested)
src/components/suggest/*        Finder, CompareTable, Evidence, Score, ScoreMethod, ProductCard...
src/layouts/                    Base, Post, Suggestion
src/pages/                      routes (see §6)
public/                         copied as-is: legacy calculators, tourist explorer, CNAME, og image, .xlsx
scripts/                        redirects generator, link checker, OG image, spreadsheet tools
tests/                          pricing.test.ts, software-finder.test.ts
```

Forms all post to third-party endpoints configured through repository variables at build time:

| Variable | Used by | Behaviour if unset |
| --- | --- | --- |
| `PUBLIC_NEWSLETTER_ACTION` | Newsletter box | Hidden on the live site |
| `PUBLIC_ASK_ACTION` | `/ask/` form | Falls back to `mailto:` |
| `PUBLIC_CONTACT_EMAIL` | `/ask/`, contact | Form hidden if both unset |
| `PUBLIC_SPREADSHEET_FORM_ACTION` | Spreadsheet email offer | Direct download only |

Whether these variables are set in the repository is not visible from here (**verify in GitHub settings**).

## 5. Content inventory

### Comparisons (`src/content/suggestions`)

| Page | Niche | Updated | Evidence | Notes |
| --- | --- | --- | --- | --- |
| `/software/best-accounting-software-for-sole-traders/` | software | 2026-12-09 | research | Plan-level pricing, sources, scoring framework with no published totals, hands-on trial protocol ready but not run |
| `/cars/best-cheap-new-cars-under-20000/` | cars | 2026-12-08 | research | |
| `/mobiles/best-phones-under-500/` | mobiles | 2026-12-08 | research | |

### Guides (`src/content/posts`), all updated 2026-11-18, none draft, none affiliate

| Category | Posts |
| --- | --- |
| freelancer-finance | making-tax-digital-2027-are-you-in, mtd-quarterly-deadlines-2027-28, financial-planning-for-uk-freelancers, digital-vs-physical-products, how-online-stores-build-customer-trust |
| money | 10-practical-ways-to-save-money, cash-isa-limit-stays-20000, tax-on-savings-interest-april-2027 |
| tech-ai | how-ai-is-changing-work, productivity-tools-for-professionals |
| health | daily-habits-for-sustainable-health, nutrition-tips-for-busy-professionals |
| learn | online-learning-platforms, staying-motivated-in-self-paced-learning |
| remote-work | none (hub is noindexed) |

The full URL-by-URL classification is in `docs/url-migration-plan.md`.

## 6. Routes and URL structure

40 Astro pages built, 91 HTML files in `dist/` including redirect stubs and legacy files.

- Home `/`, hubs `/<category>/` and `/<niche>/` (shared dynamic route `src/pages/[category]/index.astro`), articles `/<category>/<slug>/`.
- `/find/` Budget Finder, `/tools/` and `/tools/software-cost-calculator/`, `/ask/`, `/about/`, `/contact/`, `/privacy/`, `/terms/`, `/editorial-policy/`, `/editorial-policy/software-tests/`, `/sitemap/`, `/blog/`, `/rss.xml`, `/404.html`.
- Legacy calculators served from `public/` as flat `.html` files (`/loan_emi_calculator.html` etc.), plus `/tourist-spots-explorer/` and `/CheapestCoastalTowns.html`.
- 38 legacy URLs redirect via Astro's meta-refresh pages. Note: Astro writes these as directories, e.g. `dist/blog-post1.html/index.html`. On GitHub Pages a request for `/blog-post1.html` should be answered with a 301 to `/blog-post1.html/` and then a meta refresh, i.e. a two-hop redirect. **Verify on live.** Cloudflare Pages would use the generated `public/_redirects` for a single real 301.

## 7. Budget Finder (existing)

- `src/components/suggest/Finder.astro` (344 lines): one form for all niches. URL-synced parameters `niche`, `budget`, `p`, plus `job`, `seats`, `vat` for software. Works without JS for cars and mobiles.
- Software flow (`src/lib/software-finder.ts`): filters plans by job, prices each with the shared engine, then sorts into `fits`, `overBudget`, `closest`, `unknown`, `fails` and an `unmet` explanation. **Required features are already eligibility constraints**, and unknown values are never treated as passing. Ranking within `fits` is by cost only; there is no weighted suitability score yet.
- Coverage: 3 jobs, 6 features, 15 plans from Xero, FreeAgent, Clear Books, QuickBooks, Sage, Zoho Invoice and Square Appointments, all checked 2026-12-09.
- Gaps against the brief: no business type, integrations, hosting, security, optional-feature or free/paid inputs; no weighted ranking; no per-user cost output; single-category (one job at a time).

## 8. Affiliate integrations

- No affiliate programmes are joined and no affiliate IDs exist anywhere in the repo.
- `product.link` renders a "Check price" button with `rel="sponsored noopener"` and `target="_blank"` whether or not it is an affiliate link. That is over-labelling when a link is an ordinary official link, and does not yet distinguish paid from unpaid links.
- Disclosure: a page-level notice shows only when front matter sets `affiliate: true`. No link-level labels.
- No outbound click tracking, no URL allow-listing.

## 9. SEO implementation

Present: unique `<title>` and description per page (Zod enforces title ≤ 70, description 70–160), canonical URLs, `robots` meta, `noindex` on empty hubs and 404, Open Graph and Twitter card with one default image, `en-GB`, sitemap index via `@astrojs/sitemap` with empty hubs filtered, `robots.txt` (generated route plus a stale root copy not deployed), RSS, JSON-LD: WebSite, Organization, Article, BreadcrumbList, ItemList, FAQPage, CollectionPage, WebApplication.

Gaps:

- No author page or `Person` page beyond `/about/`; author is a single hard-coded object.
- No per-page OG images.
- Visible breadcrumbs exist only on some templates (**verify per template in Phase 1**).
- FAQPage rich results are now restricted by Google to government and health sites, so the markup is harmless but brings no rich result.
- No Product or Review markup (correct for now: no hands-on reviews exist).
- No image pipeline (`astro:assets`) in use; the site has very few images.
- Core Web Vitals not measured. No field data available.

## 10. Analytics and consent

- No analytics, tag manager, advertising or consent banner. The privacy page states that no cookies are set.
- Legacy tools in `public/` call third-party APIs from the reader's browser: `api.exchangerate.host`, `api.exchangerate-api.com` (currency converter), `restcountries.com`, `api.open-meteo.com`, `images.unsplash.com` (tourist explorer). This sends the reader's IP address to those services and should be mentioned in the privacy notice or the tools retired.

## 11. Hosting and deployment

- `.github/workflows/ci.yml`: on pull requests and non-main pushes runs `npm ci`, `npm test`, `npm run build` (with link check), uploads a `site-preview` artifact.
- `.github/workflows/deploy.yml`: on push to `main`, builds with the four `PUBLIC_*` variables and deploys to GitHub Pages.
- Custom domain `www.suggestionsblog.co.uk` via `public/CNAME`. HTTPS enforcement and apex redirect **verify on live** (the Pages API is not available from here).
- GitHub Pages limits: no custom response headers (no CSP, HSTS preload or Permissions-Policy beyond GitHub's defaults), no real 301s, no server code, no rate limiting, no per-branch previews.

## 12. Tests and baseline (executed 9 Dec 2026)

| Command | Result |
| --- | --- |
| `npm ci` | Succeeded |
| `npm test` | **27 tests, 27 passed, 0 failed** (pricing engine and finder) |
| `npm run build` | **Succeeded**, 40 pages in ~1.1 s; prebuild wrote 39 redirects to `public/_redirects` |
| postbuild link check | **91 HTML files, 0 broken internal links** |
| `npm audit` | **0 vulnerabilities** |
| `npm outdated` | astro 7.4.13→7.4.14, @astrojs/sitemap 3.7.6→3.7.7, @astrojs/rss 4.0.19→4.0.20, @fontsource-variable/inter 5.3.0→5.3.1 (all patch) |
| `astro check` | **Not run**: needs `@astrojs/check` and `typescript` as dev dependencies, which are not installed. Proposed for Phase 1. |

No E2E, accessibility, SEO, redirect or consent tests exist.

## 13. Security observations

- No secrets found in the repo. Form endpoints come from repository variables, which is right for public endpoints.
- Public repository: never commit API keys, commission rates, lead data, unpublished commercial terms or customer information. Git history is permanent.
- No CSP. Inline `<script>` blocks are used by the Finder and calculator, so a CSP would need hashes or `'unsafe-inline'` until scripts are bundled.
- The `/ask/` form posts directly to a third-party endpoint with no spam protection on our side (relies on the provider).
- Legacy `public/` tools are unaudited third-party-calling scripts.

## 14. Brand assets

- `public/favicon.svg` (an "S" mark), `public/og-default.png` (generated by `scripts/make-og.mjs`), theme colour `#1f7a66` (teal). No logo file beyond the favicon. The brief's deep navy plus teal fits the existing teal.

## 15. Risks found

1. **No backend.** Admin dashboard, authentication, lead storage, rate limiting, payment webhooks and pricing history cannot run on GitHub Pages. This is the central architectural decision (see `docs/target-architecture.md`).
2. **Public repo.** Commission data and leads must live outside Git.
3. **Thin evidence base.** One software comparison, no hands-on tests yet. Pushing many "best X" pages before evidence exists risks thin-content and trust problems.
4. **Two-hop legacy redirects** on GitHub Pages (to verify).
5. **Scope.** The brief describes roughly 6 phases of work; revenue in 7–30 days depends on affiliate approvals and traffic that the site does not yet have. No revenue or ranking outcome can be promised.
