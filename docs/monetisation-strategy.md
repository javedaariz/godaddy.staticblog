# Monetisation strategy

Status: Phase 0 proposal. Prices below are the ones you proposed; all stay configurable. No revenue is forecast or promised.

## 1. Principles

1. **Commercial relationships never touch rankings or scores.** Finder weights and review scores are computed from product data only. The ranking code has no access to affiliate data, and a test enforces it.
2. **Disclose before engagement.** Article-level notice above the first affiliate link, plus a label next to each paid link ("Affiliate link" / "Ad"). The footer note is extra, never the only disclosure (ASA/CAP).
3. **Nothing is for sale until it exists.** A digital product shows "Planned" or "Join the waiting list" until the deliverable is finished and approved by you.
4. **No fake signals.** No invented ratings, testimonials, customer counts or "most popular" badges.

## 2. Affiliate marketing

### How links work

| State | Link | `rel` | Label |
| --- | --- | --- | --- |
| No programme / not approved | Official provider URL | `noopener` (add `nofollow` only if we choose to) | none |
| Approved programme | Network/provider tracking URL from your dashboard | `sponsored noopener` | "Affiliate link" next to the button + page notice |

- Destinations are stored in `src/data/affiliate.ts` (public-safe: programme, status, URL, product ids, last verified). Commission rates and terms notes stay in your affiliate dashboards or a private sheet, never in this public repo.
- No cloaking that hides the destination from users; if a `/go/` path is ever used it will be checked against each programme's terms first. Default is direct links.
- Build validation: URL must be `https:`, host must match the product's allowed hosts, no unknown query parameters.
- Click tracking: one cookieless analytics event `affiliate_click` with product id and placement only.

### Programmes to research and apply for (status unknown until checked)

Ordered by fit with existing content. Approval criteria, commission and UK availability must be verified on each programme's own terms page before applying; nothing here assumes approval.

1. Accounting: Xero, FreeAgent, QuickBooks UK, Sage, Clear Books (direct or via networks such as Awin / Impact / PartnerStack).
2. Automation: Make, Zapier, n8n Cloud.
3. CRM and booking: HubSpot, Pipedrive, Zoho, Square (if a programme exists).
4. Developer and cloud: hosting providers and developer tools with public partner programmes.

**Manual action for you:** create accounts on the networks and apply. I cannot apply on your behalf (it needs your identity, tax and bank details).

## 3. Digital products

| Product | Proposed price | Suggested order | Why |
| --- | --- | --- | --- |
| Business Software Selection Spreadsheet | £9 | **1st** | Builds on the existing cost-comparison .xlsx and finder logic; fastest to finish honestly |
| UK IT Contractor Toolkit | £19 | 2nd | Strong audience fit; any tax figures need verified tax-year rules |
| Legacy Application Migration Checklist | £19 | 3rd | Feeds the migration assessment |
| Technical Architect Interview Guide | £19 | | Your expertise |
| AI Business Automation Toolkit | £29 | | Pairs with automation hub |
| Software Architecture Templates | £29 | | |
| .NET Microservices Starter Kit | £49 | | Needs a real, maintained codebase and licence |
| Software Architect Complete Toolkit | £79 | Last | Bundle once components exist |

Checkout: a **merchant of record** (Lemon Squeezy, Paddle or Payhip) is recommended over raw Stripe because it handles UK and international VAT on digital goods, invoicing, delivery and refunds. Fees and terms change; compare current pricing before choosing. The site only links to the hosted checkout. Integration stays switched off until you provide an account and approve the configuration.

## 4. Consulting and services

| Offer | Price | Page content |
| --- | --- | --- |
| Technology consultation | On request | 45-minute call, written follow-up |
| Automation assessment | On request | Process review, tool shortlist, cost estimate |
| Architecture review | On request | Written review against agreed scope |
| Legacy migration assessment | On request | Inventory, risks, options, estimate |
| Private AI assessment | On request | Use cases, data constraints, hosting options |
| Workflow implementation | On request | Fixed-scope build |
| Custom software development | On request | Enquiry only |

Consulting fees are not published on the site; every service shows "Priced on request" and is quoted in writing. Each page: scope, deliverables, exclusions, timeline, price (configurable in front matter, currently `null`), "what not to send us", enquiry form. ⚖️ VAT position: if you are not VAT registered, prices are as shown; if you are, state "+ VAT" or include it. Needs your confirmation.

Funnel: tool or comparison page → relevant service card (non-intrusive, below the result) → service page → enquiry. The technology consultation is the low-friction entry point.

## 5. Newsletter

Provider with double opt-in and UK/EU data handling (e.g. Buttondown, MailerLite). Lead magnet: the free cost-comparison spreadsheet (already built). Separate consent from enquiries.

## 6. Display advertising

Built on 26 December 2026 and switched off (`docs/monetisation-setup.md` §7): at most one labelled advert per guide or comparison, none on the homepage, finder, calculators, services or enquiry pages. Still not worth switching on until traffic justifies it. Direct sponsors (§8) use the same position and need no cookies.

## 7. Measurement

Events (no personal data): `finder_started`, `finder_completed`, `calculator_completed`, `comparison_viewed`, `affiliate_click`, `product_viewed`, `checkout_started`, `enquiry_submitted`, `newsletter_confirmed`. Confirmed purchases come only from the checkout provider's reports (or its webhook under Option B), never from click counts.
