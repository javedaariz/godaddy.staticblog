# Implementation progress

Resume point for any new session. Update at the end of every working session.

| Phase | Status | Branch / PR | Notes |
| --- | --- | --- | --- |
| 0 Audit | Merged (PR 6) | | Seven Phase 0 docs |
| 1 Revenue-ready website | **In review** | `claude/project-thread-siua2z` | Built on Option A (static + hosted services) and GitHub Pages, the recommended defaults, while D1–D4 are open. Nothing here depends on a backend |
| 2 Interactive tools | Not started | | Software Finder weighted ranking, product catalogue, ROI calculator |
| 3 Editorial platform | Not started | | |
| 4 Monetisation | Not started | | Needs provider accounts (forms, newsletter, checkout, affiliate networks) |
| 5 Release readiness | Not started | | |

## Phase 1 summary

Done: design tokens (navy/teal), eight-section navigation, new homepage with hidden-when-empty sections, hubs for AI Tools / Automation / Developer Hub, Business Software relabel of `/software/`, Comparisons index, 8 service pages with enquiry form, Templates storefront (8 planned products, none purchasable), affiliate registry + outbound link component + disclosure components, author page, scoring methodology page, "How we make money" page, updated editorial policy, privacy and about pages, breadcrumbs component with BreadcrumbList data, sitemap excludes every noindex page, post-build SEO check, type check, Dependabot, `npm audit` in CI, `.env.example`.

Not done in Phase 1 (deliberately): per-page OG images (moved to Phase 5), Cloudflare `_headers` (waits for D2), old file clean-up (waits for D4).

## Next step

Owner reviews the Phase 1 PR (especially service copy and prices), sets `PUBLIC_ENQUIRY_ACTION` or `PUBLIC_CONTACT_EMAIL`, answers D1–D4. Then Phase 2 on a new branch.
