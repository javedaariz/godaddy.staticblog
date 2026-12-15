# Environment setup

## Local development (Windows 11, macOS or Linux)

1. Install Node.js 22.12 or later (`node -v`). Git, and optionally Python 3 with `openpyxl` and LibreOffice for the spreadsheet scripts.
2. Clone: `git clone https://github.com/javedaariz/godaddy.staticblog.git` and `cd godaddy.staticblog`.
3. `npm ci`
4. `copy .env.example .env` (Windows) or `cp .env.example .env`. Leave values empty to keep optional features off.
5. `npm run dev` and open http://localhost:4321. `SHOW_UNPUBLISHED=1 npm run dev` also shows drafts.
6. Browser tests: `npx playwright install chromium`, then `npm run build && npm run test:e2e`.

## Variables

All site variables are public (`PUBLIC_*`) and listed with comments in `.env.example`. In GitHub they are repository **variables** (Settings > Secrets and variables > Actions > Variables), read by `.github/workflows/deploy.yml`. There are no secrets in the static site.

Server-side secrets (Phase 3 onwards: Turnstile secret, Stripe test keys and webhook secret, AI provider keys) will be Cloudflare Worker secrets set with `wrangler secret put`, and GitHub environment secrets for deploy tokens. They are never written to files in the repo.

## Environments

| Environment | Today | Proposed (after B1) |
| --- | --- | --- |
| Development | `npm run dev` on your machine | Same, plus `wrangler dev` for Workers with a local D1 |
| Preview / staging | `site-preview` artefact on each CI run | Cloudflare Pages preview URL per branch; staging Workers with a separate D1 database |
| Production | GitHub Pages from `main` | Cloudflare Pages from `main`; production Workers and D1 |

## Local AI (Phase 5)

The owner's PC (i7-8750H, 16 GB RAM, GTX 1050 Ti 4 GB) can run Ollama. Check free disk space before pulling any model (`ollama list` shows sizes); run one model at a time and avoid running it alongside builds.
