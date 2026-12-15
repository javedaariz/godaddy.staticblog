# Project status: Inclusive Inventions digital business ecosystem

Last updated: 15 December 2026 (Phase 2 of the expanded brief in progress).
Brief: the "Inclusive Inventions – AI Digital Business Ecosystem" master prompt (two websites, shared automation platform, four repositories).

This file is the resume point. Update it at the end of every working session.

## Where things stand

SuggestionsBlog is not starting from zero. Between 9 and 14 December 2026, 25 merged pull requests already rebuilt it as a static Astro site with a software finder, two calculators, a product catalogue, an affiliate registry, editorial workflow, service pages and a cookieless analytics worker. History of that work: `docs/implementation-progress.md` and `docs/decision-log.md` (D0–D32).

The expanded brief adds a second website, a shared AI automation platform, an admin portal, lead management, payments and subscriptions. Most of those need a server and a database, which the current hosting (GitHub Pages) cannot provide. That is the main blocker, described under "Blockers".

## Phase 1 audit results (15 December 2026, commit `88b7385` on `main`)

Everything here was run in this session, not copied from older docs.

| Check | Result |
| --- | --- |
| Repository | `javedaariz/godaddy.staticblog`, **public**, default branch `main` |
| Stack | Astro 7.4 static output, TypeScript, Markdown content collections, no client framework. Node 22 |
| Hosting | GitHub Pages via `.github/workflows/deploy.yml`, custom domain `www.suggestionsblog.co.uk` (`public/CNAME`). Merging to `main` publishes |
| Server-side code | `analytics-worker/` (Cloudflare Worker + D1), written but not deployed. Nothing else |
| Database | None in production. Product, plan and affiliate data are typed files in `src/data/` |
| Unit tests | `npm test`: **124 passed, 0 failed** |
| Type check | `npm run check`: 0 errors, 0 warnings, 13 hints |
| Build | `npm run build`: 70 pages built; link check 121 HTML files, 0 broken internal links; SEO check 57 indexable pages, 13 noindex, 0 problems |
| Secret scan | `npm run check:secrets`: 294 tracked files, nothing found |
| Dependencies | `npm audit`: 4 moderate (css-what via svgo via astro, build-time only). No high or critical. The only offered fix downgrades Astro to 5.x, so it is not applied |
| End-to-end tests | Not run here (Playwright browsers not installed in this environment). CI runs them on every PR; the last 3 CI runs on PR branches passed |
| Latest deploy | "Deploy to GitHub Pages" on `main`, 14 Dec 2026, success |
| Live site | Reachable; title, canonical, robots and `sitemap-index.xml` match the built output |
| Analytics | None live. Plausible, Cloudflare Web Analytics or the self-hosted worker can be switched on with variables |
| Affiliate programmes | 17 registered, **all `not-applied`**. No affiliate links are live |
| Branch protection on `main` | **Not set** (confirmed via API). Owner action |
| Branches | `main`, `develop`, `modern-rebuild`, `site-fixes`, 8 `claude/*`, 4 Dependabot |

### Public URLs (sitemap, 57 indexable)

`/`, `/about/`, `/ai-tools/`, `/ask/`, `/authors/`, `/authors/javed/`, `/blog/`, `/comparisons/`, `/contact/`, `/disclosure/`, `/discover/`, `/editorial-policy/` (+ `scoring/`, `software-tests/`), `/find/`, `/privacy/`, `/services/` (+ 8 service pages), `/sitemap/`, `/templates/`, `/terms/`, `/tools/` (+ `ai-automation-roi-calculator/`, `software-cost-calculator/`), category hubs `/cars/`, `/mobiles/`, `/software/`, `/money/`, `/freelancer-finance/`, `/tech-ai/`, `/health/`, `/learn/`, plus 14 guides and 4 comparisons under those hubs. Legacy calculators (`/age_calculator.html` etc.) and legacy redirects (`src/data/redirects.mjs`) are kept.

## Completed in Phase 1

- Located the SuggestionsBlog source and confirmed GitHub push access.
- Baseline verified (table above).
- **Recovery branch pushed:** `backup/pre-ecosystem-2026-12-15` at `88b7385` (current `main`). Roll back with a PR from it, or redeploy it via Actions > Deploy > Run workflow on that branch after allowing it in the Pages environment.
- Feature branch `claude/ecosystem-phase-1` with this file, `ARCHITECTURE.md`, `IMPLEMENTATION_PLAN.md`, `COST_ESTIMATE.md`, `SECURITY.md`, `CONTRIBUTING.md`, `ENVIRONMENT_SETUP.md`.
- Free-tier limits for the proposed backend checked on official pages (see `COST_ESTIMATE.md`).

## Phase 2 (branch `claude/ecosystem-phase-2`)

Done and tested:
- AI tool data model with the brief's fields (`src/data/ai-tools.ts`), 19-category taxonomy, validator.
- Records researched from official pages on 15 Dec 2026. Published: Claude, GitHub Copilot, n8n, Zapier, Ollama. Held in research (prices not readable on their pages): ChatGPT, Make, Perplexity. Cursor not added: its pricing URL redirected to another company's site when checked, so it needs a manual check.
- Pages: `/ai-tools/` directory with filters (search, category, audience, free, paid, API, local/self-hosted, open source) and compare ticks; `/ai-tools/<tool>/` with SoftwareApplication data (no ratings); `/ai-tools/categories/` and per-category pages; `/ai-tools/free/`; four audience pages; `/compare/` (up to four tools, shareable link, works without JavaScript); `/cookie-policy/`; `/newsletter/` and `/deals/` (noindex until live or verified); `/llms.txt`; seven alias redirects.
- `SEO_STRATEGY.md`, `AI_SEARCH_OPTIMISATION.md`.
- Tests: unit 140 passed (16 new for the directory); type check 0 errors; build 149 HTML files, 0 broken links, SEO check 75 indexable / 16 noindex / 0 problems; Playwright 215 passed, 1 skipped (desktop and mobile, axe in light and dark, 4 new directory journeys).

Not done in Phase 2: `/accounting-software/`, `/crm-software/`, `/web-hosting/` (no verified content yet), more tool records, homepage "featured AI tools" block, IndexNow (Phase 7).

## Cloudflare foundation (branch `claude/cloudflare-foundation`)

Done and tested:
- `leads-worker/`: Cloudflare Worker + D1 for enquiries. Server-side validation shared with the site, credential refusal, Turnstile, per-visitor rate limit with no IP stored, lead pipeline statuses, admin API (token), CSV export, deletion, audit table, 730-day retention cron, optional webhook with no personal data. Docs: `docs/leads-worker.md`.
- Enquiry form: timeline and contact-method fields, Turnstile widget and CSP entries only when a site key is set, server error messages shown, elapsed-time field for the server.
- Privacy policy switches its enquiry wording when the form posts to our own worker.
- `public/_headers` (HSTS, frame-ancestors, nosniff, referrer and permissions policies, immutable asset caching).
- Workflows: Deploy to Cloudflare Pages (production on main, previews on PRs) and Deploy leads worker; both do nothing until the secrets are set. CI type-checks the worker.
- `DOMAIN_AND_DNS_GUIDE.md`: DNS export, Pages project, zone setup, cut-over, verification, rollback.
- Tests: 153 unit tests pass (13 new for the worker); worker run end to end on local D1 with `wrangler dev`; type check 0 errors; build 0 broken links, SEO 0 problems.

## Cloudflare account (15 Dec 2026)

- Pages project `suggestionsblog` connected to this repo (production branch `main`, `npm run build`, output `dist`, `NODE_VERSION=22`). First build passed its link and SEO checks; https://suggestionsblog.pages.dev serves the site with the `_headers` and 46 `_redirects` rules.
- Zone `suggestionsblog.co.uk` added on the Free plan, status pending: **nameservers are still GoDaddy's** (`ns49/ns50.domaincontrol.com`), so nothing live has changed. Cloudflare's nameservers would be `edward.ns.cloudflare.com` and `margaret.ns.cloudflare.com`. Bot preference sync to robots.txt and site insight sharing were left off.
- DNS scan matches public DNS: 4 GitHub Pages A records on the apex, `www` CNAME to `javedaariz.github.io`, `_dmarc` TXT, Google site verification TXT, GoDaddy `_domainconnect` CNAME. No MX records exist, so no email service depends on this zone today.
- Turnstile widget and D1 `inclusive-leads` created; see `docs/leads-worker.md` for what is left.
- **Cut-over done (15 Dec 2026).** The owner switched the nameservers at GoDaddy to Cloudflare and the zone went active at 12:34 UTC. `www.suggestionsblog.co.uk` and the apex are Pages custom domains, and a Redirect Rule sends the apex to `www` (301, query string kept). The original DNS records are saved for rollback. The GitHub Pages workflow still runs but no longer serves the domain.
- Leads Worker `inclusive-leads` is deployed by Workers Builds, with the `ADMIN_TOKEN` and `TURNSTILE_SECRET` secrets set. The Pages variables `PUBLIC_ENQUIRY_ACTION` and `PUBLIC_TURNSTILE_SITE_KEY` are set, so the live form posts to the Worker. An end-to-end test lead is still to be sent from a normal browser.
- Inclusive Inventions site: Pages project `inclusive-inventions` (repo `inclusive-inventions-website`, staging with `PUBLIC_NOINDEX=1`). Its origin is added to the Worker's `ALLOWED_ORIGINS`, and its hostname to the Turnstile widget. The owner bought `inclusiveinventions.com` and `inclusiveinventions.co.uk` through Cloudflare Registrar on 15 Dec. `www.inclusiveinventions.com` is the main address; the apex and both .co.uk hosts 301 to it.

## Outstanding (by phase, details in `IMPLEMENTATION_PLAN.md`)

- Phase 2: AI tools directory and its routes (`/ai-tools/free/`, `/ai-tools/for-*`, `/ai-tools/categories/`, `/compare/`), route aliases from the brief, `/calculators/`, `/digital-products/`, `/guides/`, `/newsletter/`, `/cookie-policy/`.
- Phase 3: Inclusive Inventions corporate site: built in `inclusive-inventions-website`, staging on Cloudflare Pages; domain still to choose and buy.
- Phase 4: more calculators, AFFILIATE_ONBOARDING.md, Stripe test mode.
- Phase 5: `inclusive-ai-automation` repository (agents, provider abstraction, approval queue).
- Phase 6: admin portal, lead management.
- Phase 7–8: repositories, staging, DNS, production validation.

## Blockers

| # | Blocker | Blocks | Who |
| --- | --- | --- | --- |
| B1 | **Resolved 15 Dec: owner chose Cloudflare.** Remaining: owner sets up the Cloudflare account, Pages project and DNS cut-over (`DOMAIN_AND_DNS_GUIDE.md`); cut-over itself needs a go-ahead. Original issue: GitHub Pages serves static files only: no admin login, lead storage, payments, subscriptions or webhooks, and no real 301s or security headers. The brief's preferred setup (Cloudflare Pages/Workers) needs the `suggestionsblog.co.uk` DNS moved or pointed at Cloudflare | Phases 3 (lead forms with server validation), 4 (checkout), 6 (admin), private repo | Owner approval |
| B2 | **Repository visibility.** The brief asks for private repos; `godaddy.staticblog` is public. Private GitHub Pages needs a paid GitHub plan, so making it private today would take the site offline. Safe order: move hosting (B1), then make it private | Storing commission rates or any business data in Git | Owner approval |
| B3 | **New repositories.** `inclusive-inventions-website` created by the owner on 15 Dec. Still to create: `inclusive-ai-automation`, `inclusive-inventions-infrastructure` is authorised by the brief and will be done when each phase starts, so they don't sit empty | Phases 3, 5, 7 | None (Claude) |
| B4 | Company details: registration number, registered office, VAT status, ICO fee status | Legal pages, footers, checkout | Owner |
| B5 | Accounts: Cloudflare, Stripe (test mode), Google Search Console, Bing Webmaster Tools, affiliate networks, email provider | Phases 4–8 | Owner |
| B6 | Domain for Inclusive Inventions (availability and price check, then purchase) | Phase 3 go-live (the site can be built and previewed first) | Claude researches, owner buys |
| B7 | Branch protection on `main` cannot be set from this environment | Safe merging | Owner (steps in `docs/manual-actions.md`) |

## Decisions

Existing decisions D0–D32: `docs/decision-log.md`. New in this phase:

| ID | Decision | Status |
| --- | --- | --- |
| D33 | Reuse `javedaariz/godaddy.staticblog` as the "suggestionsblog" repository (brief §4: reuse, don't duplicate). Renaming it is optional and cosmetic | Adopted |
| D34 | Keep Astro static for public pages of both sites. Server features go in Cloudflare Workers + D1 (already used by the analytics worker), not a separate ASP.NET or Node server | Adopted (owner chose Cloudflare, 15 Dec) |
| D35 | Use Cloudflare D1 over Supabase for leads, clicks and admin data: same account as hosting, free plan has no inactivity pause, already in the codebase. Supabase pauses free projects after 1 week of inactivity, which would break lead capture on a quiet site | Adopted |
| D36 | Directory data stays as typed, validated files in Git (built into static pages, fast and indexable). "Database-driven" is met by a schema-validated data layer; runtime data (clicks, leads, orders) lives in D1 | Proposed |
| D37 | Routes from the brief that duplicate existing URLs (`/affiliate-disclosure`, `/privacy-policy`, `/business-software`, `/developer-tools`, `/calculators`, `/digital-products`, `/guides`) redirect to the existing pages, not moves, so indexed URLs keep their rankings. `/compare/` became a new AI tools comparison page instead of an alias | Adopted (Phase 2) |
| D38 | AI tool prices are stored and shown in the currency the provider publishes (USD, EUR, GBP), never converted | Adopted |
| D39 | A tool record is built into pages only when `editorial: published`, with sources, a verified date, confirmed features and at least one limitation; enforced by `validateAiTool` and tests | Adopted |
| D40 | robots.txt keeps allowing all crawlers, including AI search and training agents, until the owner decides otherwise (`AI_SEARCH_OPTIMISATION.md`) | Proposed |

## Risks

- Scope: the brief describes several months of work. Shipping order follows "operational MVP first" (brief §33): directory and affiliate content before admin and subscriptions.
- Revenue depends on affiliate approvals and traffic, neither of which exists yet. No affiliate programme has been applied to.
- Public repo: commission data, leads or keys must never be committed while it is public (enforced by secret scan; affiliate registry deliberately holds no commission data).
- Legal pages are drafts and need human legal review before payments or lead storage go live.
- css-what moderate advisory stays until Astro ships an svgo update.

## Next actions

1. Owner: decide hosting (B1). Recommendation: Cloudflare Pages for both sites, Workers + D1 for server features.
2. Claude: finish Phase 2 (more verified tool records, homepage featured tools), then Phase 3 (Inclusive Inventions site).
3. Owner: turn on branch protection for `main` (B7).

## Documentation map

The brief's required documents, and where each lives today.

| Required | Location | State |
| --- | --- | --- |
| README.md | `README.md` | Exists (SuggestionsBlog developer guide) |
| PROJECT_STATUS.md | this file | New |
| ARCHITECTURE.md | `ARCHITECTURE.md` (ecosystem), `docs/target-architecture.md` (site detail) | New |
| BUSINESS_STRATEGY.md | `docs/business-strategy.md`, `docs/monetisation-strategy.md` | Exists; ecosystem update in Phase 3 |
| IMPLEMENTATION_PLAN.md | `IMPLEMENTATION_PLAN.md` | New |
| DEPLOYMENT_GUIDE.md | `docs/deployment-guide.md` | Exists; update in Phase 7 |
| DOMAIN_AND_DNS_GUIDE.md | | Phase 3/7 |
| AFFILIATE_ONBOARDING.md | | Phase 4 |
| AI_AUTOMATION_GUIDE.md | | Phase 5 (automation repo) |
| SEO_STRATEGY.md | `SEO_STRATEGY.md` | New (Phase 2) |
| AI_SEARCH_OPTIMISATION.md | `AI_SEARCH_OPTIMISATION.md` | New (Phase 2) |
| CONTENT_STRATEGY.md | `docs/content-calendar.md`, `editorial/briefs/` (30 briefs) | Phase 4 (60 topics) |
| SECURITY.md | `SECURITY.md`, `docs/security-review.md`, `docs/security-and-privacy.md` | New policy file |
| TEST_REPORT.md | `docs/testing-report.md` | Exists; refreshed each phase |
| COST_ESTIMATE.md | `COST_ESTIMATE.md` | New |
| ENVIRONMENT_SETUP.md | `ENVIRONMENT_SETUP.md` | New |
| ADMIN_USER_GUIDE.md | | Phase 6 |
| MAINTENANCE_GUIDE.md | | Phase 8 |
| BACKUP_AND_RECOVERY.md | | Phase 7 (recovery branch exists now) |
| LAUNCH_CHECKLIST.md | `docs/deployment-guide.md` (release checklist) | Phase 8 |
