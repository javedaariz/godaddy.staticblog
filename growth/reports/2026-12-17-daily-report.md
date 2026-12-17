# Daily implementation report: Day 1, 17 December 2026

Scope: market intelligence, website audit and weekly growth plan. Nothing was published or deployed. All changes are on branch `claude/project-thread-nbnrmx` for review.

## Deliverables

| Deliverable | Location |
| --- | --- |
| Market intelligence | `growth/research/2026-12-17-market-intelligence.md` |
| Competitor gap analysis | `growth/competitors/2026-12-17-gap-analysis.md` |
| Current performance (no data; export steps) | `growth/analytics/current-performance.md` |
| Content inventory + per-URL CSV | `growth/inventory/content-inventory.md`, `growth/inventory/2026-12-17-url-inventory.csv` |
| Opportunity backlog (18 scored) | `growth/backlog/opportunity-backlog.md` |
| Weekly content calendar | `growth/calendar/weekly-content-calendar.md` |
| Affiliate register | Private: project files `growth/private/affiliate-programme-register.md`. Public-safe: `src/data/affiliate.ts`, `docs/AFFILIATE_ONBOARDING.md` |
| Operating rules and scoring method | `growth/README.md` (no `CLAUDE.md` existed) |

## Investigations requested in the brief

| Topic | Verdict | Evidence |
| --- | --- | --- |
| Stale deployment | **Not found.** Live sitemap (85 URLs) and live search index (57 entries) are identical to the repository build | URL-by-URL diff of live `sitemap-0.xml` vs build; live `search-index.json` URL list |
| Homepage pricing verification date | **Confirmed defect.** Homepage said "Prices last checked 9 Dec 2026". The value came from whichever comparison sorted first by `updatedDate`; two pages tie on 14 Dec, so it showed the accounting page's 9 Dec check while the MTD page was checked 14 Dec and phones/cars 8 Dec. **Fixed** to show the range ("Prices checked between 8 Dec 2026 and 14 Dec 2026") | `src/pages/index.astro` (old line 16); live homepage text |
| Unverified QuickBooks information | **Confirmed, and correctly labelled.** QuickBooks' own sole trader pricing page shows no Sole Trader price (reproduced in a real browser today; only Simple Start £18 is priced). Our pages say so. The directory badge "Not yet verified" is accurate. A third-party site quotes £10 without a primary source: not to be used. The page title "FreeAgent vs Xero vs QuickBooks" promises a comparison we can't complete on price | Browser snapshot of quickbooks.intuit.com/uk/pricing/sole-trader/ (17 Dec) |
| Global search states | **Confirmed defect.** The header search index (57 entries) omitted the whole AI tools directory and three of the five calculators: "claude", "copilot", "chatgpt", "n8n", "zapier", "ollama", "api cost", "invoice" and "readiness" returned nothing, on live and in the build. **Fixed**: index now has 83 entries (8 AI tools, 9 categories, 4 audience pages, `/compare/`, `/ai-tools/free/`, 3 calculators). "chatgpt" and "invoice" still return nothing because no such pages exist. Also noted: without JavaScript the hero search posts to `/sitemap/`, which ignores `q` (acceptable fallback, not changed) | Query test script against the built and live index; new e2e test |
| Unfinished AI articles | **Confirmed (honestly labelled).** The homepage AI block shows 4 "Being researched" titles (Best AI tools for UK small businesses, Best AI tools for developers, Claude Code vs GitHub Copilot, Run AI locally) next to two generic 18 Nov posts labelled "Published", while 8 published AI tool pages are not linked from that block. Not a factual error, but weak relevance. Proposed fix in backlog #17 (owner to approve homepage changes) | `src/data/sections.ts` `planned`; homepage |
| Public consulting prices | **Confirmed risk, owner decision.** Fixed prices £49–£499 and "from £750" are public and in `Offer` structured data, with no statement on VAT. `docs/manual-actions.md` still has "Confirm your VAT position" unticked, and company details (B4) are outstanding. If the business becomes VAT-registered, displayed prices must state whether VAT is included. Not changed | `src/content/services/*.md`, `src/pages/services/[slug].astro` |

## Other audit findings

- 13 legacy root pages (`/age_calculator.html` etc.) are indexable but outside the sitemap; `/CheapestCoastalTowns.html` has no meta description. Owner decision: keep, noindex or redirect (backlog #18).
- Homepage `<title>` is 70 characters (others ≤60). Not changed: positioning decision.
- No live affiliate links (0 `rel="sponsored"` links on content pages), consistent with all programmes `not-applied`.
- Square and Zoho are linked only from `/discover/`: no booking or invoicing comparison exists yet.
- The 14 posts were all last updated 18 Nov 2026; the MTD "are you in?" post lacks the 10 Dec HMRC exemption update.
- Catalogue gaps vs provider pages: QuickBooks Simple Start, FreeAgent Landlord, Clear Books Property plans, Clear Books 50% intro offer.

## Changes made (branch, not deployed)

1. `src/pages/search-index.json.ts`: AI tools, categories, audience pages, `/compare/`, `/ai-tools/free/`, AI API cost calculator, AI readiness and modernisation assessments added to header search.
2. `src/pages/index.astro`, `src/lib/home-data.ts`: price-check date shows the range across all published comparisons.
3. `src/pages/tools/software-cost-calculator/index.astro`: shared `Breadcrumbs` component (adds BreadcrumbList structured data, matches other tools).
4. Catalogue maintenance (prices re-read on provider pages today, **no price changed**): source and `lastVerified` dates moved to 2026-12-17 for Xero, FreeAgent, Clear Books, QuickBooks (still no price shown), Sage Sole Trader and Square Appointments; AI API prices (Anthropic, OpenAI, Google) re-verified and `PRICES_VERIFIED` set to 2026-12-17. Zoho and FreeAgent features page not re-checked. Comparison front matter (`pricesChecked`) deliberately not changed: those dates describe each article's own check, and moving them belongs with the content updates.
5. `src/data/affiliate.ts`: ElevenLabs (PartnerStack, not-applied) and Notion (closed to new affiliates, plain links) registered. `docs/AFFILIATE_ONBOARDING.md` updated.
6. `e2e/journeys.spec.ts`: test that search finds an AI tool page and the AI API cost calculator.
7. `growth/` folder with all deliverables.

## Tests

| Check | Result |
| --- | --- |
| Unit tests (`npm test`) | 171 passed, 0 failed |
| Type check (`astro check`) | 0 errors, 0 warnings |
| Build + link check + SEO check | 158 HTML files, 0 broken internal links; 85 indexable, 15 noindex, 0 problems |
| Playwright (journeys + smoke, desktop and mobile) | 101 passed, 1 skipped (existing skip) |
| Secret scan | 380 files, nothing found |
| Not run | Accessibility (axe) and results e2e suites; Lighthouse |

## Limits of today's work

- No Search Console, Bing or analytics-panel data: Task 2 is export instructions only.
- No keyword tool: demand evidence is regulatory dates, official updates and current SERP competition, never volumes.
- Web search runs from the US; UK rankings will differ.
- Some research used cached copies of provider pages (each stamped 15–17 Dec by the fetch tool); QuickBooks was confirmed live in a browser.
- Ollama and other GitHub-hosted release notes could not be read from this session.

## Five highest-priority actions for Day 2

1. **Owner: review and merge the Day 1 PR** (search fix and price-date fix are live-site defects).
2. **Catalogue additions** (backlog #7): QuickBooks Simple Start, FreeAgent Landlord, Clear Books Property plans and the Clear Books intro offer, with tests. Unblocks the two page improvements.
3. **Update the MTD "are you in?" article** with the 10 Dec 2026 HMRC exemption changes and the 31 Jan / 6 Apr dates (backlog #2), then start the MTD-by-situation improvement (#1).
4. **Owner: export Search Console** (7/28/90 days and the 28-day comparison) or connect a Search Console connector, so Day 3 can rank pages by real impressions.
5. **Owner: apply to Xero (PartnerStack) and Sage UK (Impact)**, the two programmes that cover live pages; then confirm VAT position so service prices can state VAT treatment.
