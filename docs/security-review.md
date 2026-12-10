# Security review (Phase 5, 9 December 2026)

Scope: the static site in this repository, its build and deploy pipeline, and the browser code. There is no server, database or user account system (Option A). Reviewed by reading the code and by automated tests; this is not a penetration test.

## Summary

| Area | Finding | Status |
| --- | --- | --- |
| Content Security Policy | None before Phase 5; GitHub Pages cannot send headers | **Fixed**: CSP `<meta>` on every page via Astro's `security.csp` (hashed scripts and styles, no `unsafe-inline` scripts, `object-src 'none'`, `base-uri 'self'`, `upgrade-insecure-requests`). Inline `onsubmit=` handlers removed. Browser tests fail on any CSP violation (console error) |
| Cross-site scripting via URL parameters | Finder, cost calculator, discover and ask pages read URL parameters and render HTML | Checked: values are validated against known keys or escaped. Browser tests inject markup through every parameter and assert nothing executes |
| `set:html` | Only for JSON-LD (`JSON.stringify`) and built-in SVG icons | No user input reaches it |
| Secrets in the repository | Public repo | `npm run check:secrets` in CI scans every tracked file for key/token patterns and `.env` files. No secrets found. Site needs no secrets (all variables are public endpoints) |
| Dependencies | | `npm audit --audit-level=high` in CI (0 vulnerabilities); Dependabot weekly; TypeScript major updates held until `@astrojs/check` supports them |
| CI token permissions | `ci.yml` had no `permissions` block | **Fixed**: `contents: read`. Deploy has only `pages`/`id-token` write; content-health has `issues: write` to file its report |
| Third-party GitHub Actions | Official `actions/*` only, referenced by major-version tag | Accepted: Dependabot updates them. Pin to commit SHAs if the repo ever uses third-party actions |
| Forms | Posted to hosted form services; no data stored by the site | https-only endpoints enforced; honeypot, time trap, link limit and credential detection on enquiries |
| Analytics | | Cookieless, off by default, event and property allow-lists (no typed values, emails or names) |
| Outbound links | | `noopener` on all, `sponsored nofollow` plus an "Ad" label only for approved affiliate programmes with tracking details, host allow-lists, build fails on mismatches |
| Payments | | No payment handling on the site. Buy buttons only for `available` products and allow-listed hosted checkouts |
| Clickjacking | `frame-ancestors` cannot be set in a `<meta>` CSP | Open: needs a header. Possible on Cloudflare Pages (`_headers`), not on GitHub Pages (D2). Low risk: no logged-in actions to hijack |
| HSTS, `X-Content-Type-Options`, `Referrer-Policy` headers | GitHub Pages sets HTTPS and some headers itself; custom headers not possible | Open, same as above |
| Branch protection | Not enabled | Owner action (see `manual-actions.md`) |

## How to keep it this way

- Never add `onclick=`/`onsubmit=` attributes or `javascript:` links: use an Astro `<script>`. The CSP will block them and the browser tests will fail.
- Never put user input into `innerHTML` without `esc()`; prefer building elements with `textContent`.
- Never add an API key, token or webhook secret to this site. If a feature needs one, it needs a backend (decision D1).
- Keep `npm audit`, the secret scan and the browser tests required in CI.
