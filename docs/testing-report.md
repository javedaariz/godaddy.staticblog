# Testing report

All results below were produced by running the commands; nothing is assumed.

## Phase 1 (9 December 2026, branch `claude/project-thread-siua2z`)

| Check | Command | Result |
| --- | --- | --- |
| Type check | `npm run check` | 0 errors, 0 warnings (hints only: deprecated `z.string().url()`) |
| Unit tests | `npm test` | **50 passed, 0 failed** (27 existing pricing/finder + 23 new) |
| Build | `npm run build` | Passed, 66 pages |
| Internal links | postbuild `check-links.mjs` | 117 HTML files, 0 broken |
| SEO | postbuild `check-seo.mjs` (new) | 54 indexable pages, 12 noindex, 0 problems |
| Dependencies | `npm audit` | 0 vulnerabilities |
| Browser smoke test | Playwright, Chromium, 7 pages desktop + home on iPhone 13 | Rendered, 0 console errors |

New tests:

- `tests/outbound.test.ts` (10): host allow-listing, https only, no credentials, affiliate links require an approved programme, official links never `sponsored`, registry has no commission data, **ranking and pricing code cannot import affiliate data**, checkout host allow-list.
- `tests/enquiry.test.ts` (6): required fields, invalid email/service/budget, length limits including extreme input, honeypot spam, refusal of passwords/keys/connection strings.
- `tests/scoring.test.ts` (3): published weights match the brief and sum to 100.
- `tests/redirects.test.ts` (4): no chains, nothing redirected to the homepage, path format, old blog URLs kept.

Phase 5 added the Playwright E2E suite in CI, axe accessibility checks and Lighthouse lab runs; Phase 3 added the external link checker.

## Phase 7 (10 December 2026)

| Check | Command | Result |
| --- | --- | --- |
| Type check | `npm run check` | 0 errors |
| Unit tests | `npm test` | 106 passed (8 new in `tests/share.test.ts`: link round-trips, unknown prices stay unknown, tampered links cleaned, same-site links only, plain-text capped summaries) |
| Build, links, SEO | `npm run build` | 0 broken links, 0 SEO problems |
| Browser tests | `npm run test:e2e` | 175 passed, 1 skipped (18 new in `e2e/results.spec.ts`, desktop and mobile) |
| Secret scan | `npm run check:secrets` | nothing found |
| Email form (manual) | build with a test `PUBLIC_RESULTS_EMAIL_ACTION`, intercepted in Playwright | validation errors shown; valid submit posts email, consent, tool, link and summary only |

## Phase 5 (9 December 2026)

| Check | Command | Result |
| --- | --- | --- |
| Type check | `npm run check` | 0 errors |
| Unit tests | `npm test` | 98 passed |
| Build | `npm run build` | 0 broken links, SEO 0 problems |
| Secret scan | `npm run check:secrets` | 259 tracked files, nothing found |
| Browser tests | `npm run test:e2e` (Playwright, Chromium, desktop + Pixel 7) | 157 passed, 1 skipped (mobile-menu test on desktop) |
| Accessibility | axe-core WCAG 2.0–2.2 A/AA on 19 page types, light and dark | 0 violations after fixes |
| Lighthouse (lab) | `npm run lighthouse`, mobile, simulated throttling, local server | See below |

Browser suite covers: every page type loads with one h1, canonical, no console errors (including CSP violations), no failed requests and no horizontal scroll; 404 status; robots and sitemap; Software Finder ranking, URL sharing, legacy links and validation; ROI and cost calculator validation; search, theme toggle, mobile menu; planned templates not buyable; no analytics when unconfigured; old URLs redirect; markup injection through every URL parameter; CSP present on every page.

Fixed during Phase 5:
- Search dialog needed two Escape presses to close (the search box used the first one). Now closes on the first.
- Logo link and search button had accessible names that didn't match their visible text (WCAG 2.5.3), on every page.
- Inline `onsubmit=` handlers replaced with scripts so the new CSP can block all inline handlers.

### Lighthouse lab results (9 December 2026, Lighthouse 13.7.0)

Lab data from one run on one machine, served locally with simulated mobile throttling. Not real-visitor (field) data; real-world numbers will differ.

| Page | Perf | A11y | Best practices | SEO | LCP | CLS | TBT |
| --- | --- | --- | --- | --- | --- | --- | --- |
| / | 100 | 100 | 100 | 100 | 1.5 s | 0 | 0 ms |
| /find/?niche=software | 99 | 100 | 100 | 100 | 1.7 s | 0 | 0 ms |
| /tools/software-cost-calculator/ | 98 | 100 | 100 | 100 | 1.1 s | 0.084 | 0 ms |
| /tools/ai-automation-roi-calculator/ | 100 | 100 | 100 | 100 | 1.1 s | 0 | 0 ms |
| /software/best-accounting-software-for-sole-traders/ | 100 | 100 | 100 | 100 | 1.2 s | 0 | 0 ms |
| /tech-ai/how-ai-is-changing-work/ | 100 | 100 | 100 | 100 | 1.1 s | 0 | 0 ms |
| /services/architecture-review/ | 100 | 100 | 100 | 100 | 1.1 s | 0 | 0 ms |

Not covered by automation: screen-reader walkthroughs (VoiceOver/NVDA), real-device testing, field Core Web Vitals (need analytics or Search Console data).

## Phase 4 (9 December 2026)

| Check | Command | Result |
| --- | --- | --- |
| Type check | `npm run check` | 0 errors |
| Unit tests | `npm test` | 98 passed, 0 failed |
| Default build (nothing configured) | `npm run build` | No analytics script, no newsletter or waitlist form; 0 broken links, SEO 0 problems |
| Configured build | build with test values for Plausible, newsletter (+ double opt-in), waitlist and enquiry | Script and forms render; privacy policy names Plausible |
| Browser events | Playwright with the Plausible script stubbed | `finder_completed {niche, job}`, `calculator_completed {tool}`, `outbound_click {product, placement}` recorded; no typed values; 0 console errors |

New tests: `tests/analytics.test.ts` (11): analytics off unless valid, provider configs, event allow-list (incl. `__proto__`), property allow-list and value rules, no personal-data property names, https-only form endpoints, affiliate readiness rules, registry consistency, enquiry time trap and link limit.

## Phase 3 (9 December 2026)

| Check | Command | Result |
| --- | --- | --- |
| Type check | `npm run check` | 0 errors |
| Unit tests | `npm test` | 87 passed, 0 failed |
| Build + internal links | `npm run build` | 119 HTML files, 0 broken links; SEO 0 problems |
| Preview guard | `SHOW_UNPUBLISHED=1 npm run build` with a temporary draft review, then the SEO check without the flag | Preview page rendered noindex with banner and "no overall score"; SEO check reported it as a problem, as intended. Temporary file deleted |
| Browser | Playwright: review page in preview, scoring page | 0 console errors |
| Freshness report | `npm run report:freshness` | Runs; flags the Sage plan, which has no source recorded |
| External links | `npm run check:external` | Not run here (this environment cannot reach external sites); runs in the weekly workflow |

New tests: `tests/editorial.test.ts` (12): lifecycle visibility, future dates, preview mode, no skipping fact check, review-due rules, category weights sum to 100, review score only with hands-on evidence and all criteria, weighted average, 30 valid briefs, brief internal links exist, briefs outside `src/content`.

## Phase 2 (9 December 2026)

| Check | Command | Result |
| --- | --- | --- |
| Type check | `npm run check` | 0 errors |
| Unit tests | `npm test` | 75 passed, 0 failed |
| Build + internal links | `npm run build` | 118 HTML files, 0 broken links |
| SEO check | postbuild | 55 indexable, 12 noindex, 0 problems |
| Browser smoke test | Playwright, Chromium, finder (desktop + mobile), ROI calculator, cost calculator | Rendered, 0 console errors |

New tests:

- `tests/software-finder-v2.test.ts` (17): must-haves exclude confirmed-missing plans, unknown must-haves go to needs checking, business type and price preference rules, weights applied, ranking ties by cost, over-budget alternatives with the gap explained, seat limits, promotional vs post-offer cost, zero budget admits only free plans, scores stay within 0–100 for extreme inputs, catalogue integrity (every plan has a product, unknowns are `null`, price history dated and sourced).
- `tests/roi.test.ts` (7): productivity value kept separate from cash savings, worked example checked by hand, zero costs without division by zero, maintenance larger than savings, validation of missing/negative/too-large/non-integer values, extreme inputs stay finite.
- `tests/pricing.test.ts`: per-user cost, including unknown seat pricing.
- `tests/outbound.test.ts`: independence test now covers the product catalogue, finder plan data and ROI code.

Screenshots: `/mnt/project-files/suggestions-redesign/phase2/`.

## Phase 0 baseline (9 December 2026)

27/27 tests passed, build passed (40 pages), 91 HTML files with 0 broken links, 0 vulnerabilities.
