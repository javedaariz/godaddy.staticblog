# Decision log

| ID | Date | Decision | Status | Recommendation |
| --- | --- | --- | --- | --- |
| D0 | 2026-12-09 | Keep Astro static site and the existing pricing engine; no rewrite | Adopted (brief) | |
| D1 | 2026-12-09 | Where server-side features live (admin, leads, checkout, affiliate admin) | **Open** | Option A: static site + hosted services now; Cloudflare Functions + D1 later if needed |
| D2 | 2026-12-09 | Hosting: GitHub Pages or Cloudflare Pages | **Open** | Cloudflare Pages (real 301s, security headers, previews; free). Requires a DNS change |
| D3 | 2026-12-09 | Repository visibility (currently public) | **Open** | Either is workable; never store commissions, leads or secrets in Git regardless |
| D4 | 2026-12-09 | Legacy root files not deployed (41 HTML + old site copies) | **Open** | Move to `archive/` or delete in a separate PR |
| D5 | 2026-12-09 | Checkout provider for digital products | Deferred to Phase 4 | Merchant of record (Lemon Squeezy, Paddle or Payhip) |
| D6 | 2026-12-09 | Analytics provider | Deferred to Phase 4 | Cookieless (Cloudflare Web Analytics or Plausible) |
| D7 | 2026-12-09 | `/software/` URL kept and relabelled "Business Software" rather than moved | Proposed | Avoids redirecting a page published days ago |
