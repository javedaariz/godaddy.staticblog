# Implementation progress

Resume point for any new session. Update at the end of every working session.

| Phase | Status | Branch / PR | Notes |
| --- | --- | --- | --- |
| 0 Audit | Merged (PR 6) | | Seven Phase 0 docs |
| 1 Revenue-ready website | Merged (PR 7) | | Built on Option A (static + hosted services) and GitHub Pages while D1–D4 are open |
| 2 Interactive tools | **In review** | `claude/project-thread-siua2z` | Software Finder weighted ranking, product catalogue with price history, ROI calculator, per-user costs |
| 3 Editorial platform | Not started | | |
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

Owner reviews the Phase 2 PR, answers D1–D4. Then Phase 3 on the same branch name after merge.
