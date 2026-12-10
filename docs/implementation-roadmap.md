# Implementation roadmap

Status: Phase 0 complete, awaiting approval. Estimates are working sessions of focused implementation, assuming Option A (static + hosted services) from `docs/target-architecture.md`. They exclude your own time for content, testing evidence, account sign-ups and reviews.

Each phase ships as small pull requests on a feature branch. Merging to `main` publishes, so each PR waits for your review.

## Phase 0 — Audit (this PR)

Docs: current-state audit, business strategy, target architecture, roadmap, URL migration, security and privacy, monetisation. Baseline: 27/27 tests pass, build passes, 0 broken links, 0 vulnerabilities.

## Phase 1 — Revenue-ready website (≈ 3–4 sessions)

| # | Work | Revenue link |
| --- | --- | --- |
| 1.1 | Design tokens: deep navy primary, teal accent (keeps current teal), neutral surfaces, AA contrast checked | Trust |
| 1.2 | Header and navigation: AI Tools, Business Software, Automation, Comparisons, Free Tools, Developer Hub, Templates, Services; mobile menu | |
| 1.3 | Homepage: hero with new copy, finder entry, categories, comparisons, tools, services CTA, newsletter, editorial trust, footer. Sections hide when empty | All |
| 1.4 | Category hubs (noindex until populated) | SEO |
| 1.5 | Author page, editorial policy update, public scoring methodology page, disclosure page | Trust / E-E-A-T |
| 1.6 | Affiliate link component + disclosure components + link registry with build validation | Affiliate |
| 1.7 | Services section: 7 pages from typed content, configurable prices, enquiry form via hosted provider (disabled until endpoint set) | **Consulting** |
| 1.8 | Templates storefront: product pages with "Planned" status, waiting-list via newsletter; no checkout | Products |
| 1.9 | SEO: author/Person data, per-page OG images, visible breadcrumbs everywhere, sitemap/redirect tests | SEO |
| 1.10 | Tooling: `@astrojs/check` + `typescript` dev deps, `.env.example`, Dependabot, `npm audit` in CI, patch updates | Quality |
| 1.11 | If approved: Cloudflare Pages config with `_headers` (CSP etc.) and real 301s | Security / SEO |

Dependencies on you: hosting decision, author bio, business identity for terms, form and newsletter provider accounts.

## Phase 2 — Interactive tools (≈ 3–4 sessions)

1. Intelligent Software Finder: extend `software-finder.ts` with the full input set, eligibility constraints, configurable weights, per-user/post-promo costs, explanations, closest alternatives. Ranking tests including "affiliate data cannot change rank".
2. Structured product catalogue collection with explicit unknowns and price history.
3. AI Automation ROI Calculator (separates productivity value from cash savings).
4. Software Subscription Cost Calculator: extend the existing 12-month calculator.
5. Phase-2 tools from the brief (contractor rate, AI model usage, migration estimator, cloud vs on-prem, readiness assessment) follow in priority order. The contractor tax calculator ships only with verified tax-year rules.

## Phase 3 — Editorial platform (≈ 2–3 sessions)

- Content templates: review, comparison, best-of, alternatives, pricing guide, tutorial, case study, developer tutorial, architecture guide, tool landing, digital product, service.
- Review collection with evidence levels (hands-on / research / partial / pending) and category-specific scoring; scores render only with complete evidence.
- Editorial lifecycle `status` field, build excludes non-published, GitHub labels and issue templates for each stage, branch protection on `main`.
- Git-based CMS (Sveltia or Decap) for editing in the browser, if you want one.
- Pricing verification report generated at build time (plans older than N days) and a broken external link checker (scheduled CI job).
- 30 editorial briefs as draft-only content (never built as pages), plus `docs/content-calendar.md`.

## Phase 4 — Monetisation and measurement (≈ 1–2 sessions, after accounts exist)

- Switch on approved affiliate links.
- Hosted checkout links for finished products only.
- Lead capture endpoint live with spam protection.
- Newsletter live with double opt-in.
- Cookieless analytics with the event allow-list.

## Phase 5 — Quality and release readiness (≈ 1–2 sessions)

Security review, Playwright E2E and axe accessibility tests, Lighthouse lab runs (labelled lab data), SEO validation, redirect tests, deployment and rollback docs.

## Phase 6 — Future (documented only)

Premium subscriptions, AI-assisted recommendations, customer accounts, saved reports, more developer tools, private AI products, migration products. Each needs demand evidence and separate approval. Option B (Cloudflare Functions + D1) is the natural path if accounts or a custom admin become necessary.

Detailed options, evidence thresholds and cheap tests: `docs/phase-6-future-options.md`.

## Order of work for fastest honest revenue

1. Services pages + enquiry form (1.7) and homepage (1.3).
2. Affiliate components (1.6) while programme applications are pending.
3. First digital product (spreadsheet) finished by you, then checkout (Phase 4 slice).
4. Finder and ROI calculator (Phase 2) to attract traffic that converts into 1–3.

## Rollback

Every phase is a set of PRs. Rolling back = reverting the merge commit on `main`, which redeploys the previous build. No database migrations exist under Option A.
