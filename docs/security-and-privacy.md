# Security and privacy

Status: Phase 0 review and plan. **Not legal advice.** Items marked ⚖️ need your input or a legal review before publishing.

## 1. Current position

- Static site, no server code, no cookies set by the site, no analytics, no accounts.
- Personal data the site can receive today: email addresses and free-text questions via third-party form endpoints (newsletter, `/ask/`, spreadsheet offer). The data lands in those providers, not in the repo.
- Public GitHub repository. Git history is permanent and world-readable.
- `npm audit`: 0 known vulnerabilities on 9 Dec 2026.
- No Content-Security-Policy or other custom headers (GitHub Pages cannot set them).
- Legacy browser tools call third-party APIs (exchange rates, countries, weather, Unsplash images), exposing visitors' IP addresses to those services.

## 2. Controls to implement

| Control | Option A (static + hosted) | Phase |
| --- | --- | --- |
| Input validation | All calculators and the finder validate in pure functions with tests for zero, negative, missing and extreme values | 2 |
| Output encoding / XSS | Astro escapes by default. Ban `set:html` except for JSON-LD built from typed data; test that front matter strings are escaped | 1 |
| CSP and security headers | `public/_headers` on Cloudflare Pages: CSP with hashes for inline scripts, HSTS, `X-Content-Type-Options`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, `frame-ancestors 'none'` | 1 (needs hosting decision) |
| CSRF | Not applicable to static pages; hosted form providers handle their own | — |
| SQL injection | No database in Option A. In Option B, parameterised D1 queries only | — |
| Sessions and access control | Admin via GitHub (2FA required on your account) + branch protection on `main`; Git CMS uses GitHub OAuth | 3 |
| Rate limiting and spam | Hosted form provider's spam filter + honeypot field; Cloudflare Turnstile if supported by the provider. Option B adds per-IP rate limits | 4 |
| Secret management | Only public endpoints as `PUBLIC_*` variables. Real secrets live in the provider dashboards or Cloudflare encrypted variables. `.env` already ignored; add `.env.example` with placeholders | 1 |
| Dependency scanning | Enable Dependabot alerts and security updates; `npm audit --audit-level=high` in CI | 1 |
| Outbound links | Build-time validation: `https:` only, host on an allow-list per product, no user-supplied redirect parameters (so no open redirect is possible) | 1 |
| Payments | Hosted merchant-of-record checkout only. No card data touches the site. Webhook signature verification and idempotency only if Option B is chosen | 4 |
| Downloads | Delivered by the checkout provider's signed, expiring links. Paid files are never placed in `public/` or the repo | 4 |
| Error handling and logs | No server logs in Option A. Option B: redact emails and free text from logs | — |

## 3. Privacy and consent

### Analytics

Recommended: **cookieless analytics** (our own panel in `analytics-worker/`, see `docs/visitor-analytics.md`; Cloudflare Web Analytics; or Plausible) that stores nothing on the device. Under PECR the consent rule applies to storing or reading information on a device, so a tool that does neither does not need a consent banner, though it must still be described in the privacy notice.

The Data (Use and Access) Act 2025 adds a PECR exception for storage used solely for statistical analytics to improve a service, with clear information and a simple, free opt-out instead of consent ([GOV.UK factsheet](https://www.gov.uk/government/publications/data-use-and-access-act-2025-factsheets/data-use-and-access-act-factsheet-pec-regulations)). ⚖️ Confirm the commencement date and the ICO's final guidance before relying on it; the cookieless route avoids depending on it.

Any advertising or cookie-based tool: blocked until opt-in consent, with withdrawal as easy as giving consent (a persistent "Privacy settings" link in the footer). Not proposed now.

### Events

Allow-listed event names and properties only. Never send: email, name, free text, calculator inputs, budget figures, company names. Affiliate clicks are recorded as clicks, never as sales.

### Forms and leads

- Collect the minimum: name, business email, company, service, budget range, description.
- Warn on the form: do not send source code, credentials or customer data.
- Separate, unticked checkbox for marketing; enquiry handling relies on legitimate interests / pre-contract steps. ⚖️
- Retention proposal: enquiries deleted 24 months after last contact unless a client relationship follows. ⚖️
- Newsletter: double opt-in via the provider; unsubscribe link in every email (PECR).

## 4. Policy drafts needed (Phase 1, marked for review)

| Document | Must reflect | Needs from you ⚖️ |
| --- | --- | --- |
| Privacy notice | Real processors (host, form tool, newsletter, analytics, checkout), lawful bases, retention, rights, ICO complaint route | Legal name or trading name, contact address, whether you are registered with the ICO (data protection fee) |
| Cookie / storage notice | What is (not) stored, opt-out | Final analytics choice |
| Affiliate and advertising disclosure | ASA/CAP: identify ads before engagement; link-level labels; article-level notices | Which programmes are approved |
| Digital product terms | Licence, delivery, refunds and the 14-day cancellation right for digital content (lost only with express consent and acknowledgement at checkout), VAT handling | Business identity; MoR choice (MoR is seller of record) |
| Consulting terms | Scope, deliverables, exclusions, cancellation, payment, liability | Business identity, insurance position |
| Terms of use | Tool limitations, "not financial/tax advice" | |

## 5. Secrets and the public repository

- Never commit: API keys, webhook secrets, affiliate dashboard credentials, commission rates or private terms, lead exports, customer names, unpublished product files.
- Add a CI secret-scanning step (GitHub secret scanning is free for public repos; enable push protection in repo settings).
- If a secret is ever committed: rotate it first, then clean history.
