# Decision log

| ID | Date | Decision | Status | Recommendation |
| --- | --- | --- | --- | --- |
| D0 | 2026-12-09 | Keep Astro static site and the existing pricing engine; no rewrite | Adopted (brief) | |
| D1 | 2026-12-09 | Where server-side features live (admin, leads, checkout, affiliate admin) | **Decided 2026-12-15: Cloudflare Workers + D1** | Option A: static site + hosted services now; Cloudflare Functions + D1 later if needed |
| D2 | 2026-12-09 | Hosting: GitHub Pages or Cloudflare Pages | **Decided 2026-12-15: Cloudflare Pages** (cut-over pending owner go-ahead) | Cloudflare Pages (real 301s, security headers, previews; free). Requires a DNS change |
| D3 | 2026-12-09 | Repository visibility | Owner chose private | Switch only after confirming GitHub Pages works on the plan (private Pages needs a paid plan) or after moving hosting to Cloudflare Pages (D2). Never store commissions, leads or secrets in Git regardless |
| D4 | 2026-12-09 | Legacy root files not deployed (41 HTML + old site copies) | Done (owner asked to fix the repo) | Deleted; still in Git history. Nothing deployed referenced them |
| D5 | 2026-12-09 | Checkout provider for digital products | Deferred to Phase 4 | Merchant of record (Lemon Squeezy, Paddle or Payhip) |
| D6 | 2026-12-09 | Analytics provider | Deferred to Phase 4 | Cookieless (Cloudflare Web Analytics or Plausible) |
| D7 | 2026-12-09 | `/software/` URL kept and relabelled "Business Software" rather than moved | Proposed | Avoids redirecting a page published days ago |
| D8 | 2026-12-09 | Phase 1 built against Option A and GitHub Pages while D1/D2 are open | Adopted (owner asked to start Phase 1) | Nothing built in Phase 1 needs a backend; switching to Cloudflare Pages later only adds `_headers` |
| D9 | 2026-12-09 | Consulting enquiries go to a hosted form service (`PUBLIC_ENQUIRY_ACTION`), mailto fallback, hidden if neither is set | Adopted | No lead data in the repo or on our infrastructure |
| D10 | 2026-12-09 | Digital products are "proposed" with planned prices; a Buy button only renders for status `available` with an allow-listed hosted checkout URL, licence and refund terms (enforced by the content schema) | Adopted | |
| D11 | 2026-12-09 | Affiliate links: direct links (no cloaking), `rel="sponsored"` plus visible label only when the programme is approved; build fails otherwise. All programmes currently `not-applied` | Adopted | |
| D12 | 2026-12-09 | Sitemap excludes any page whose built HTML is noindex (replaces the hard-coded empty-hub list) | Adopted | |
| D13 | 2026-12-09 | Finder match score (0–100) is separate from the editorial review score and never labelled "best"; ties broken by lower first-year cost | Adopted | Explained at `/editorial-policy/scoring/#finder` |
| D14 | 2026-12-09 | A must-have that is unconfirmed for a plan sends it to "needs checking" rather than excluding or ranking it | Adopted | Unknowns are shown, never guessed |
| D15 | 2026-12-09 | `/find/` renamed "Software Finder" (URL unchanged; still covers cars and phones) | Adopted | No redirect needed |
| D16 | 2026-12-09 | ROI calculator inputs are not written to the URL | Adopted | Salary and cost figures can be sensitive business data |
| D17 | 2026-12-09 | Editorial `status` replaces `draft` for posts, comparisons and reviews; missing status = published so old files keep working; `draft: true` still hides | Adopted | |
| D18 | 2026-12-09 | Review scores need hands-on evidence plus every criterion scored; enforced in code and schema | Adopted | Matches "never describe a product as best without evidence" |
| D19 | 2026-12-09 | Category scoring methodologies for accounting, AI tools, automation, developer tools | Proposed | Owner to confirm the weights before the first review is published |
| D20 | 2026-12-09 | Briefs live in `editorial/briefs/`, outside `src/content`, so they can never be built; search demand is "not researched" until checked | Adopted | |
| D21 | 2026-12-09 | Browser CMS (Sveltia/Decap) not added | Deferred | Needs GitHub sign-in setup; add only if wanted |
| D22 | 2026-12-09 | Homepage design | Owner chose Design A, Modern Indigo Marketplace | Applied site-wide; see `docs/design-system.md` |
| D23 | 2026-12-09 | Theme switch via `html[data-theme]` with a header toggle, defaulting to the system preference | Adopted | |
| D24 | 2026-12-09 | New `/discover/` software directory; its compare tray hands off to the cost calculator | Adopted | No new URLs replace old ones |
| D25 | 2026-12-09 | Site search uses a static JSON index of published pages, lazy-loaded | Adopted | Pagefind later if full-text search is needed |
| D22 | 2026-12-09 | Analytics: cookieless only, off by default, fixed event allow-list with per-event property allow-list | Adopted | Provider (Plausible or Cloudflare) is the owner's choice (D6) |
| D23 | 2026-12-09 | Newsletter sign-up only shows when double opt-in is confirmed by a separate variable | Adopted | Avoids promising a confirmation email that isn't sent |
| D24 | 2026-12-09 | Approved affiliate programmes must record network, terms, website channel and a check within 365 days before links can be paid | Adopted | |
| D25 | 2026-12-09 | Content Security Policy as a `<meta>` tag via Astro `security.csp`; inline style attributes allowed, inline scripts only by hash | Adopted | Headers (frame-ancestors, HSTS) wait for D2 |
| D26 | 2026-12-09 | Browser and accessibility tests run in the required CI job, so a failing journey blocks merging once branch protection is on | Adopted | |
| D27 | 2026-12-09 | Lighthouse runs on demand (manual workflow), results labelled lab data | Adopted | Field data needs analytics or Search Console |
| D28 | 2026-12-10 | Phase 6 options stay unbuilt until each meets its evidence threshold and you approve it; AI recommendations, accounts and premium require Option B (D1) and Cloudflare hosting (D2) | Proposed | Thresholds in `docs/phase-6-future-options.md` are proposals for you to adjust |
| D29 | 2026-12-10 | Saved results live in the link, not on a server. The ROI calculator gets print only, no link or email (keeps D16) | Adopted | Edited calculator prices travel as validated base64url JSON (`?calc=`); unedited checked plans stay `?plans=` |
| D30 | 2026-12-10 | "Email me this result" posts natively to a form service in a new tab; needs a consent tick and sends only a summary and the link | Adopted | Hidden until `PUBLIC_RESULTS_EMAIL_ACTION` is set |
| D32 | 2026-12-13 | Own visitor analytics panel: Cloudflare Worker + D1, cookieless, no IP storage (daily-salted hash), city-level location from Cloudflare, raw event log with CSV export, admin audit log and ingest validation counts, 13-month retention, GPC and on-site opt-out respected | Adopted (owner asked for a panel with visitors, location and audit) | Third option for D6 (`PUBLIC_ANALYTICS_PROVIDER=self`); off until the owner deploys it. Works on GitHub Pages or Cloudflare Pages |
| D31 | 2026-12-10 | Forms that use `fetch()` get their endpoint origin added to the CSP `connect-src` at build time; the spreadsheet form now submits natively | Adopted | Fixes a latent bug: with the strict CSP, those forms could not have sent once switched on |
| D33 | 2026-12-15 | Reuse this repository as the "suggestionsblog" repo of the ecosystem brief (no duplicate) | Adopted | |
| D34 | 2026-12-15 | Both sites static Astro; server features in Cloudflare Workers + D1 | Proposed | Needs D1/D2 (B1 in `PROJECT_STATUS.md`) |
| D35 | 2026-12-15 | Cloudflare D1 preferred over Supabase for runtime data | Proposed | Supabase free projects pause after 1 week of inactivity |
| D36 | 2026-12-15 | Directory data stays as schema-validated files in Git; runtime data in D1 | Proposed | |
| D37 | 2026-12-15 | Brief routes that duplicate existing pages become aliases (redirects), not moves; `/compare/` is a new AI tools comparison page | Adopted | Keeps indexed URLs |
| D38 | 2026-12-15 | AI tool prices kept in the provider's published currency, never converted | Adopted | |
| D39 | 2026-12-15 | AI tool records are built only when published with sources, verified date, confirmed features and a limitation | Adopted | Enforced by `validateAiTool` |
| D40 | 2026-12-15 | robots.txt keeps allowing all crawlers until the owner decides on AI training agents | Proposed | See `AI_SEARCH_OPTIMISATION.md` |
| D41 | 2026-12-26 | Display ads (AdSense) built but off; need publisher id, ad unit and a published consent message. Pages with an ad unit get a looser CSP because Google supports no allow-list and static pages can't send nonces | Adopted | One advert per page, never on forms or calculators |
| D42 | 2026-12-26 | Direct sponsors: labelled, dated, text-only, never on a page comparing their own product; no paid placement in rankings | Proposed | Owner to confirm the excluded categories on `/advertise/` |
| D43 | 2026-12-26 | Deals come from plan records and expire 30 days after they were last confirmed | Adopted | |
