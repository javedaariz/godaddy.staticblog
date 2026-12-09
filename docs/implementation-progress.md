# Implementation progress

Resume point for any new session. Update at the end of every working session.

| Phase | Status | Branch / PR | Notes |
| --- | --- | --- | --- |
| 0 Audit | Merged (PR 6) | | Seven Phase 0 docs |
| 1 Revenue-ready website | Merged (PR 7) | | Built on Option A (static + hosted services) and GitHub Pages while D1–D4 are open |
| 2 Interactive tools | Merged (PR 14, deploy fixed in PR 15) | | Software Finder weighted ranking, product catalogue with price history, ROI calculator, per-user costs |
| 3 Editorial platform | **In review** | `claude/project-thread-siua2z` | Lifecycle, templates, reviews, freshness and link reports, 30 briefs, issue templates |
| 4 Monetisation | Not started | | Needs provider accounts (forms, newsletter, checkout, affiliate networks) |
| 5 Release readiness | Not started | | |

## Phase 1 summary

Done: design tokens (navy/teal), eight-section navigation, new homepage with hidden-when-empty sections, hubs for AI Tools / Automation / Developer Hub, Business Software relabel of `/software/`, Comparisons index, 8 service pages with enquiry form, Templates storefront (8 planned products, none purchasable), affiliate registry + outbound link component + disclosure components, author page, scoring methodology page, "How we make money" page, updated editorial policy, privacy and about pages, breadcrumbs component with BreadcrumbList data, sitemap excludes every noindex page, post-build SEO check, type check, Dependabot, `npm audit` in CI, `.env.example`.

Not done in Phase 1 (deliberately): per-page OG images (moved to Phase 5), Cloudflare `_headers` (waits for D2), old file clean-up (waits for D4).

## Phase 2 summary

Done:
- **Software Finder** (`/find/`, renamed from Budget Finder): business type, free/paid preference, per-requirement *nice to have / must have* across features, integrations, security and hosting. Must-haves and published business-type limits are eligibility constraints. Eligible plans are ranked by a 0–100 match score (features 35, budget 25, team 15, security 15, integrations 10, from `src/data/scoring.ts`), then by cost. Each result explains what is confirmed, missing and unknown, and shows first-year cost, monthly cost after any offer, per-user cost and amount due today. Plans with unknown must-haves or incomplete prices go to "needs checking", never ranked. When nothing is eligible the closest alternatives appear with "relax this must-have" buttons. Old links (`?p=mtd,free`) still work.
- **Product catalogue** (`src/data/products.ts`): 7 products with explicit `null` for unknowns, verification and editorial status. Plans carry `productId`, `suitableFor` and a `priceHistory` of dated, sourced price records.
- **AI Automation ROI Calculator** (`/tools/ai-automation-roi-calculator/`): separates productivity value (time freed) from cash savings, includes setup and maintenance time, validates every input, handles zero and extreme values, shows payback only when there is a cash return. Inputs are not put in the URL.
- **Software Subscription Cost Calculator:** per-user monthly cost card and table column when seats > 1 (only for plans whose seat pricing is confirmed).
- Scoring page explains the finder match score and why it is not a review score or a "best" claim.

Not done (deliberately): saved comparisons, email results and PDF export (need a backend or hosted service, D1), more products beyond accounting/invoicing/booking (Phase 3 content).

## Next step

## Phase 3 summary

Done:
- **Editorial lifecycle** (`src/lib/editorial.ts`): `status` on posts, comparisons and reviews: brief → draft → in-review → fact-check → published → needs-update → archived. Only published and needs-update are built; future `pubDate` is held back. `needs-update` pages show a notice. `SHOW_UNPUBLISHED=1 npm run dev` previews unpublished pages locally (noindex, red banner); the SEO check fails any production build that contains one.
- **Content types and templates:** `type` field on posts (guide, news, pricing-guide, tutorial, case-study, developer-tutorial, architecture-guide) and comparisons (comparison, best-of, alternatives). Writing templates for all ten page types in `docs/content-templates/`.
- **Reviews** collection and `/reviews/` pages: evidence level (hands-on, partial, research, pending), plan, access, dates and task log. Category methodologies for accounting, AI tools, automation and developer tools in `src/data/scoring.ts` (each sums to 100, published on the scoring page). An overall score shows only with hands-on evidence and every criterion scored. The schema rejects hands-on without a date and completed tasks, and research/pending reviews that list completed tasks. No reviews are published yet, so `/reviews/` is noindex and out of the sitemap.
- **Freshness report** (`npm run report:freshness`): plan prices older than 90 days, comparison/review prices, pages past `reviewBy` or not updated for 180 days. Shown in every CI run's summary.
- **External link checker** (`npm run check:external`) and a weekly **Content health** workflow that opens or updates one issue when something is due.
- **30 editorial briefs** in `editorial/briefs/` (outside `src/content`, never built), validated by tests; `docs/content-calendar.md` is generated from them (`npm run calendar`).
- **GitHub:** issue templates (content brief, content update, price change, bug), PR template, and 10 labels (created).

Not done: branch protection (API blocked here; steps in `manual-actions.md`), browser CMS (optional, needs a decision).

## Next step

Owner reviews the Phase 3 PR, turns on branch protection, answers D1/D2. Then Phase 4 (needs provider accounts) or start writing from the calendar.
