# Implementation plan

Brief: "Inclusive Inventions – AI Digital Business Ecosystem" (replaces the earlier SuggestionsBlog-only brief). Written 15 December 2026 after the Phase 1 audit in `PROJECT_STATUS.md`.

Principle (brief §33): ship an operational MVP first. Content, directory and affiliate pages earn before admin portals and subscriptions do, so they come first.

## Gap analysis against the brief

"Have" means it exists and was verified by build or tests on 15 December 2026.

| Brief § | Requirement | Have | Gap | Phase |
| --- | --- | --- | --- | --- |
| 4 | Four private repos, branches, CI, Dependabot, secret scan, rollback | 1 public repo, `main` + `develop`, CI (audit, secrets, types, unit, build, e2e, a11y), Dependabot, deploy workflow, recovery branch | 3 new repos; branch protection; release tags; private visibility (after B1) | 3, 5, 7 |
| 5 | Redesigned discovery platform, search, light/dark, newsletter, marketplace | Design A applied, theme toggle, static search index, newsletter (off until configured), templates storefront | Positioning copy update; featured AI tools; "trending" (needs analytics data first) | 2 |
| 6 | 27 routes | 14 exist under the same or similar paths | New: `/ai-tools/categories/`, `/ai-tools/free/`, `/ai-tools/for-business/`, `/for-developers/`, `/for-content-creators/`, `/for-students/`, `/accounting-software/`, `/crm-software/`, `/web-hosting/`, `/deals/`, `/newsletter/`, `/cookie-policy/`. Aliases (D37): `/compare/`→`/comparisons/`, `/business-software/`→`/software/`, `/developer-tools/`→`/developers/`, `/calculators/`→`/tools/`, `/digital-products/`→`/templates/`, `/guides/`→`/blog/`, `/affiliate-disclosure/`→`/disclosure/`, `/privacy-policy/`→`/privacy/` | 2 |
| 7 | AI tools directory, 19 categories, 25 fields, filters | Product catalogue (8 records, software only) with `null` = unknown; `/discover/` directory with compare tray | AI tool schema and category taxonomy; first verified records; filter UI; category and audience pages | 2 |
| 8 | Recommendation wizard, deterministic scoring, optional AI | Software Finder (weighted 0–100 match, must-haves, unknowns, first-year cost, tests) for accounting/invoicing/booking | Extend to AI tool categories; optional AI explanation behind a flag (Phase 5) | 2, 5 |
| 9 | Affiliate programme database, onboarding doc, click tracking | Registry of 17 programmes (all not applied), `rel="sponsored"`, labels, build-time enforcement | AFFILIATE_ONBOARDING.md with verified AI/SaaS programmes; click logging Worker (`/api/go`) | 4 |
| 10 | 12 calculators | 2 (ROI, 12-month software cost) + Software Finder | AI API cost calculator first (high intent, no backend), then budget, readiness, hosting, website and agent cost estimators | 4 |
| 11–13 | Inclusive Inventions corporate site, 24 routes, service pages | 8 service pages on SuggestionsBlog | New repo and site; move or cross-link services; founder profile without fabricated clients | 3 |
| 14 | Lead generation, server validation, lead dashboard | Enquiry form to a hosted form service, honeypot, timing check | Leads Worker + D1 + Turnstile; status pipeline; dashboard | 3 (forms), 6 (dashboard) |
| 15–16 | Technical SEO, schema, AI search, llms.txt, IndexNow | Canonicals, OG, sitemap, robots, Article/Breadcrumb/ItemList/FAQ JSON-LD, SEO check in build | Organization/WebSite/SoftwareApplication/Service schema; SEO_STRATEGY.md; AI_SEARCH_OPTIMISATION.md; crawler policy review; llms.txt (experimental); IndexNow on deploy | 2 |
| 17 | 60 topics, 15 prioritised, templates, drafts | 30 briefs, 10 templates, content calendar generator | 30 more briefs in the new clusters; drafts for the first 15 | 4 |
| 18–20 | Automation platform, 16 agents, provider abstraction, scheduled workflows | Weekly content-health workflow, freshness and external-link reports | New repo: pipeline, providers (mock, Ollama, Claude, OpenAI, Gemini), budgets, PR-based publishing | 5 |
| 21 | Admin portal with RBAC and MFA | Analytics panel (in analytics-worker, not deployed) | Admin Worker behind Cloudflare Access | 6 |
| 22–23 | Marketplace with Stripe test mode, subscriptions | Product pages with status gating; Buy only with an allow-listed checkout | Stripe Checkout test mode, webhook, signed downloads; subscriptions only after demand evidence | 4 (marketplace), 6+ (subscriptions) |
| 24–25 | Marketing exports, cross-site links | None | Agent 12/13 outputs; contextual cross-links once the corporate site exists | 3, 5 |
| 26–28 | Hosting, domain, DNS, email | GitHub Pages + existing domain | Cloudflare decision (B1); domain research; DNS export before any change; email routing | 3, 7 |
| 29 | GA4, Search Console, Bing, consent | Cookieless analytics options; consent not needed for them | GA4 only with a consent banner (cookies); Search Console and Bing verification instructions | 2, 6 |
| 30–32 | Security, accessibility, testing | CSP, secret scan, audit, axe and Playwright in CI | Security headers (after B1), API/auth/payment tests as those features arrive | Each phase |

## Phases

### Phase 1: Discovery and foundation (this branch)
Done: audit, recovery branch, gap analysis, architecture, cost estimate, security policy, contributing guide, environment setup. Exit: PR merged by owner; hosting decision recorded.

### Phase 2: SuggestionsBlog directory and SEO (next, no backend needed)
1. AI tool data model (`src/data/ai-tools/`) with the brief's 25 fields, Zod validation, `null` for unknowns, source and verification date required for any price.
2. 19-category taxonomy; `/ai-tools/categories/` and one page per category with at least one verified tool (empty categories stay noindex, as hubs do today).
3. Audience and price pages: `/ai-tools/free/`, `/for-business/`, `/for-developers/`, `/for-content-creators/`, `/for-students/`.
4. Filters (price, free plan, API, local/open-source, privacy, audience) as progressive enhancement over static lists.
5. Up to 4-way comparison reusing the existing compare tray.
6. First 10–15 tool records researched from official pages (ChatGPT, Claude, Gemini, Perplexity, Copilot, GitHub Copilot, Cursor, n8n, Make, Zapier, ElevenLabs, Canva, Notion, Ollama...).
7. Route aliases (D37), `/cookie-policy/`, `/newsletter/`, `/deals/` (noindex until it has a verified deal).
8. Organization, WebSite and SoftwareApplication JSON-LD; SEO_STRATEGY.md; AI_SEARCH_OPTIMISATION.md; llms.txt; crawler policy.
9. Tests: schema, filters, routes, redirects, e2e journeys for directory and compare.

### Phase 3: Inclusive Inventions website
Create repo; Astro site; service pages from the brief's catalogue limited to services the owner confirms; founder profile; lead forms (hosted form service until the leads Worker exists); domain research (no purchase); preview build artefact; DOMAIN_AND_DNS_GUIDE.md.

### Phase 4: Monetisation
AFFILIATE_ONBOARDING.md; AI API cost calculator and further calculators; marketplace with Stripe test mode (once hosting allows a webhook); 60-topic calendar and first drafts.

### Phase 5: AI automation
`inclusive-ai-automation` repo: provider abstraction with mock and Ollama defaults, budgets at zero, structured outputs, agent pipeline producing PRs, approval via PR review, job state and locking, AI_AUTOMATION_GUIDE.md.

### Phase 6: Administration
Admin Worker behind Cloudflare Access: leads, clicks, analytics, affiliate status, agent runs, costs, audit log, emergency stop. ADMIN_USER_GUIDE.md.

### Phase 7: Deployment (approval required)
Cloudflare Pages projects, staging per branch, DNS export then cut-over, security headers, private repos, Terraform in the infrastructure repo, BACKUP_AND_RECOVERY.md.

### Phase 8: Production validation
Full test run, Lighthouse and accessibility on live URLs, Search Console and Bing submission, MAINTENANCE_GUIDE.md, LAUNCH_CHECKLIST.md, TEST_REPORT.md.

## Approval gates (never done without the owner)

DNS or nameserver changes; buying a domain or any service; enabling billing or live payments; accepting affiliate or provider terms; changing repo visibility; merging to `main` (publishes); sending email to anyone.
