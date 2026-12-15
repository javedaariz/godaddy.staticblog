# Implementation progress

Resume point for any new session. Update at the end of every working session.

| Phase | Status | Branch / PR | Notes |
| --- | --- | --- | --- |
| 0 Audit | Merged (PR 6) | | Seven Phase 0 docs |
| 1 Revenue-ready website | Merged (PR 7) | | Built on Option A (static + hosted services) and GitHub Pages while D1–D4 are open |
| 2 Interactive tools | Merged (PR 14, deploy fixed in PR 15) | | Software Finder weighted ranking, product catalogue with price history, ROI calculator, per-user costs |
| 3 Editorial platform | Merged (PR 16) | | Lifecycle, templates, reviews, freshness and link reports, 30 briefs, issue templates |
| 4 Monetisation | Merged (PR 18; built, switched off) | | Each integration switches on with repository variables; see `docs/monetisation-setup.md` |
| 5 Release readiness | Merged (PR 19) | | Browser, accessibility and security tests in CI, CSP, Lighthouse lab runs, rollback and release docs |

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

Owner reviews the Phase 3 PR, turns on branch protection, answers D1/D2.

## Phase 4 summary

Built and switched off until you add settings:
- **Cookieless analytics** (Plausible or Cloudflare Web Analytics) with a fixed event allow-list (`src/lib/analytics.ts`). Properties are limited per event to short plain values, so nothing typed into a tool or form can be sent. Tool events fire once per page after a person changes an input. Privacy policy updates itself.
- **Newsletter** needs both the form URL and `PUBLIC_NEWSLETTER_DOUBLE_OPT_IN=true`; copy explains the confirmation email. Provider named in the privacy policy.
- **Enquiry spam protection:** honeypot plus a 3-second minimum fill time and a 3-link limit.
- **Template waiting lists** (`PUBLIC_WAITLIST_ACTION`), `product_viewed` and `checkout_started` events; Buy still requires `status: available` and an allow-listed checkout.
- **Affiliate readiness:** an approved programme must record network, terms URL, website channel and a check within a year, or the build refuses its links; freshness report warns. Make, Zapier and n8n added to the registry (not applied).
- Form endpoints must be plain https. All new variables in `.env.example` and the deploy workflow.

## Next step

Owner picks an analytics provider, sets up the newsletter and applies to affiliate programmes (`docs/monetisation-setup.md`). Then Phase 5.

## Phase 5 summary

Done: Playwright browser suite (desktop + mobile) and axe accessibility checks on 19 page types in light and dark themes, both in CI; Content Security Policy on every page; secret scan in CI; CI token set to read-only; injection tests for every URL parameter; robots/sitemap/redirect checks; Lighthouse lab script and manual workflow; security review (`docs/security-review.md`); rollback and release checklist (`docs/deployment-guide.md`). Fixed: search Escape, two accessible-name mismatches, inline handlers.

Still open: security headers that need a host which can send them (D2), branch protection (owner), per-page social images (not started), screen-reader and real-device checks.

## Next step

Owner reviews the Phase 5 PR. Remaining owner decisions: D1 backend, D2 hosting (also unlocks headers and a private repo), analytics provider, newsletter, affiliate applications.

## Phase 6 (plan only)

`docs/phase-6-future-options.md`: eight future options (saved/emailed reports, PDF export, more developer tools, AI-assisted recommendations, accounts, premium, private AI and migration products), each with the evidence needed, a cheap test, a proposed go threshold, design notes and risks. Nothing built. Recommended next: switch on analytics; optionally build saved/emailed reports and PDF export (small, no backend).

## Phase 7: saved, emailed and printable results (10 December 2026)

Options A and B from `docs/phase-6-future-options.md`, no backend:

- **Copy link to this result** on the Software Finder (also on niche hub finders) and the 12-month cost calculator. The calculator link now carries seats, VAT and any edited prices, so a shared link reopens the exact comparison. Old `?plans=` links still work. If the clipboard is blocked, the link is shown to copy by hand.
- **Print or save as PDF** on the finder, cost calculator and ROI calculator, with a print stylesheet (no header, footer, menus or buttons; a dated summary box at the top; cards don't split across pages). The ROI calculator has no link or email, so its figures stay on the device (D16).
- **Email me this result** (optional): appears only when `PUBLIC_RESULTS_EMAIL_ACTION` is set. Requires a consent tick, has a honeypot, sends only a plain-text summary and the link. Privacy policy text appears with it.
- New event `result_shared` (`tool`, `method`: link, print or email) to measure the Phase 6 go thresholds.
- Fixed: with the strict CSP, the enquiry and spreadsheet email forms could not have sent once switched on. The enquiry form's endpoint origin is now added to `connect-src` at build time; the spreadsheet form submits natively.

## Ecosystem brief, Phase 1 (15 December 2026)

The owner replaced the brief with the "Inclusive Inventions – AI Digital Business Ecosystem" prompt. Phase numbering restarts under that brief; the resume point is now `PROJECT_STATUS.md` at the repo root. Phase 1 (audit, recovery branch `backup/pre-ecosystem-2026-12-15`, architecture, plan, costs, security policy) is on `claude/ecosystem-phase-1`.
