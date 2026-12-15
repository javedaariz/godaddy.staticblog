# Security policy

## Reporting a vulnerability

Please do not open a public issue. Use GitHub's private vulnerability reporting (Security tab > Report a vulnerability) on this repository, or the contact address on https://www.suggestionsblog.co.uk/contact/. We aim to acknowledge reports within 5 working days.

## Supported versions

Only the current `main` branch (what is deployed) is supported.

## What this repository must never contain

- API keys, tokens, passwords, private keys or `.env` files (`.gitignore` excludes `.env`; `npm run check:secrets` runs in CI).
- Affiliate commission rates, lead or customer data, or anything personal. This repository is public.
- Secrets in `PUBLIC_*` variables: those are embedded in the built HTML.

Secrets belong in GitHub environment secrets (deploy) or Cloudflare Worker secrets (runtime).

## Controls in place (verified 15 December 2026)

| Control | Where |
| --- | --- |
| Content Security Policy (meta tag; hashed scripts, no inline handlers) | `astro.config.mjs` |
| Secret scan on every push | `scripts/check-secrets.mjs`, `.github/workflows/ci.yml` |
| `npm audit --audit-level=high` blocks CI | `.github/workflows/ci.yml` |
| Dependabot (npm, GitHub Actions) | `.github/dependabot.yml` |
| Injection tests for every URL parameter; CSP tests | `e2e/security.spec.ts` |
| Form endpoints must be plain https; honeypot and timing checks | `src/lib/forms.ts`, `src/lib/enquiry.ts` |
| Read-only CI token | `permissions: contents: read` in CI |
| Affiliate links only for approved programmes, `rel="sponsored"` | `src/data/affiliate.ts`, build check |

Known open items: security headers (HSTS, frame-ancestors) need a host that can send them (B1); branch protection on `main` is not yet enabled; 4 moderate build-time advisories in css-what (no non-breaking fix yet). Detail: `docs/security-review.md`, `docs/security-and-privacy.md`.
