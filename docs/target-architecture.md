# Target architecture

Status: **proposal for approval** (Phase 0). Nothing here is implemented yet.

## 1. Principles applied

- Keep Astro, TypeScript, Markdown collections and the tested pricing engine. No rewrite.
- Static generation for every public page (best for SEO, cost and security).
- Add server-side capability only where a feature genuinely needs it, and only after approval.
- Deterministic rules for the finder, calculators and scores. No paid AI API in the request path.
- Nothing private in the public Git repository.

## 2. The core decision: where do server-side features live?

Several requested features cannot run on a static GitHub Pages site because they need a server, a secret or private storage:

| Feature | Needs |
| --- | --- |
| Admin dashboard, editorial workflow, roles | Authentication, authorisation, private storage |
| Affiliate management (commission terms) | Private storage (repo is public) |
| Lead capture with rate limiting and storage | Server endpoint, storage, spam control |
| Digital product checkout and secure downloads | Payment provider, webhook verification, signed URLs |
| Pricing history | Storage (Git can do this publicly) |
| Security headers (CSP, HSTS) | Control over HTTP headers |
| Real 301 redirects | Host-level redirects |

### Options

| | A. Static + hosted services (recommended now) | B. Cloudflare Pages + Functions + D1 | C. Separate app server + Postgres |
| --- | --- | --- | --- |
| Public site | Astro static, unchanged | Astro static, unchanged | Astro static or SSR |
| Hosting | Cloudflare Pages (free) *or* stay on GitHub Pages | Cloudflare Pages | VPS / Azure App Service / Fly |
| Real 301s, CSP headers | Yes on Cloudflare (`_redirects`, `_headers`); no on GitHub Pages | Yes | Yes |
| Admin and editorial | Git-based: content files + pull requests + a Git CMS (Sveltia/Decap) behind GitHub login | Custom admin on Functions + D1 with Cloudflare Access | Full custom admin |
| Private data (commissions, leads) | Lives in the hosted tools (form service, affiliate networks, spreadsheet/Airtable) | D1 database | Postgres |
| Lead capture | Hosted form (Tally / Formspree / Basin) with their spam protection | Own endpoint + Turnstile + rate limit | Own endpoint |
| Checkout | Merchant-of-record hosted checkout (Lemon Squeezy, Paddle or Payhip) with their delivery | Same, plus own webhook → D1 | Same |
| Running cost | £0 hosting; form/newsletter free tiers; MoR fee per sale | £0–£5/month at this scale | £5–£30+/month plus maintenance |
| Build effort | Lowest | Medium | Highest |
| Time to revenue | Fastest | Weeks | Slowest |

### Recommendation

**Option A for Phases 1–4, on Cloudflare Pages, with Option B kept as a planned step** once there is evidence it is needed (for example more than a handful of leads a week, more than one editor, or the Git workflow becoming the bottleneck).

Why: every revenue stream in the first 30 days (affiliate links, a first digital product, consulting enquiries, newsletter) can be served by hosted tools without building and securing auth, a database and an admin UI. Building a custom admin before there is content or traffic to manage would delay revenue and add a security surface.

Moving hosting from GitHub Pages to Cloudflare Pages is itself a decision for you: it gives real 301s, security headers, branch preview URLs and a path to Functions, at no cost, but means changing DNS for the domain. GitHub Pages stays workable if you prefer not to change DNS; we lose headers and real redirects.

**Decisions needed from you** (also in the approval summary):

1. Backend approach: A (recommended), B or C.
2. Hosting: move to Cloudflare Pages (recommended) or stay on GitHub Pages.
3. Repository: keep public, or make private. A private repo does not remove the need for Option A/B for leads, but it would allow non-secret commercial notes (not credentials) in Git. GitHub Pages on a private repo needs a paid GitHub plan; Cloudflare Pages does not.

## 3. Target structure (Option A)

```
src/
  content/
    posts/            guides and tutorials (existing)
    suggestions/      comparisons (existing, renamed in UI to "Comparisons")
    reviews/          NEW single-product reviews
    briefs/           NEW editorial briefs (draft only, never built as pages)
    products/         NEW software product catalogue (one YAML/MD per product)
    digital-products/ NEW storefront items (status: proposed | in-progress | available)
    services/         NEW consulting offers (prices configurable)
    authors/          NEW author profiles
  data/
    software-plans.ts existing; becomes the ProductPlan source, linked to products/
    affiliate.ts      NEW public-safe affiliate link registry (no commission data)
    scoring.ts        NEW category scoring methodologies and weights
    finder-weights.ts NEW configurable ranking weights
  lib/
    pricing.ts        existing engine, extended (per-user, post-promo, known extras)
    software-finder.ts existing, extended with weighted ranking
    calculators/      NEW pure functions per tool, each with tests
    analytics.ts      NEW provider-agnostic event layer, consent-aware
    outbound.ts       NEW link validation, rel attributes, disclosure labels
  components/         existing + Disclosure, AffiliateLink, ServiceCard, ProductTile, AuthorBox...
  pages/
    ai-tools/ software/ automation/ comparisons/ tools/ developers/ templates/ services/ authors/ ...
tests/                unit (node:test) + e2e (Playwright) + a11y (axe) + seo checks
public/_headers       NEW security headers (Cloudflare)
```

## 4. Data model mapping

The brief lists 20 entities. On Option A they map to typed content collections (validated by Zod at build time) or to external systems. "Public" means it can appear in the repo and on the site.

| Entity | Where | Notes |
| --- | --- | --- |
| Product | `content/products/*.yaml` | All fields in the brief; unknown = `null` with a reason; verification status and date |
| ProductCategory | `data/categories.ts` | AI tools, accounting, CRM, automation... |
| ProductPlan | `data/software-plans.ts` (existing) | Already in pence with VAT basis and sources |
| ProductFeature | per-category feature vocabulary in `data/features.ts` | true / false / null per plan |
| PricingHistory | Git history + an appended `priceHistory[]` per plan | Each change keeps the old price and date; Git provides the audit trail |
| ProductReview, ReviewEvidence, ReviewScore | `content/reviews/*.md` with typed evidence and per-criterion scores | Score only renders if every criterion has evidence |
| Comparison | `content/suggestions/*.md` (existing) | |
| Article | `content/posts/*.md` (existing) | |
| Author | `content/authors/*.md` | |
| SourceReference | inline typed `sources[]` (existing pattern) | URL + title + checked date |
| AffiliatePartner, AffiliateLink | **public part** in `data/affiliate.ts` (programme name, approval status, destination URL, rel); **private part** (commission, terms notes) in your affiliate network dashboards or a private sheet | Commission never in the repo, never affects ranking code |
| DigitalProduct | `content/digital-products/*.md` | Status gates whether a Buy button shows |
| ServiceOffering | `content/services/*.md` | Prices configurable in front matter |
| Lead | Hosted form service inbox | Option B moves this to D1 |
| NewsletterSubscriber | Newsletter provider (Buttondown/MailerLite etc.) | Never stored in the repo |
| EditorialTask | GitHub Issues with labels for each lifecycle stage | Free, auditable |
| ContentRevision | Git commits and pull requests | Full history and review |

Editorial lifecycle: `Draft → Research → Verification → Editorial Review → Approved → Published → Update Required` becomes a `status` field in front matter plus matching GitHub labels. Only `published` content is built as an indexable page; anything else is excluded at build time. "Only authorised users may publish" is enforced by branch protection on `main` (merge = publish) with you as the required reviewer.

## 5. Intelligent Software Finder

Extend, do not replace, `src/lib/software-finder.ts`:

1. Inputs: business type, category (job), monthly budget, users, mandatory features, optional features, integrations, hosting preference, security requirements, free/paid preference.
2. Eligibility (hard constraints): job, every mandatory feature confirmed `true`, seat capacity, hosting/security musts. Unknown → "needs checking" group, never "eligible".
3. Ranking of eligible plans by configurable weights (`data/finder-weights.ts`): feature 35, budget 25, team size 15, security/privacy 15, integrations 10. Pure function, unit tested, with a test asserting that changing affiliate data cannot change rank order.
4. Outputs per result: monthly, first-year, post-promotion, per-user, known extras, VAT basis, why it matches, met and missing items, unknowns, source and check date.
5. No exact match: "closest alternatives" with unmet requirements and budget gap (the existing `closest`/`unmet` logic already does part of this).
6. Runs entirely in the browser. No inputs leave the device.

## 6. Analytics

`lib/analytics.ts` exposes `track(event, props)` with a fixed allow-list of events and props (no free text, no calculator inputs, no personal data). The provider is pluggable. Recommended: a cookieless tool (Cloudflare Web Analytics free, or Plausible paid) so no consent banner is needed for analytics; if a cookie-based tool or advertising is ever added, it loads only after consent. See `docs/security-and-privacy.md`.

## 7. What is deliberately not proposed

Microservices, message brokers, extra databases, a custom payment system, server-side AI calls, user accounts, scraping. Phase 6 items stay documented only.
