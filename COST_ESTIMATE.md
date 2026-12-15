# Cost estimate

Last checked: 15 December 2026. Budget rule from the brief: £0 additional spend unless the owner approves.

## Current monthly cost: £0 in new spend

| Item | Service | Plan | Cost | Notes |
| --- | --- | --- | --- | --- |
| SuggestionsBlog hosting | GitHub Pages | Free (public repo) | £0 | Private repo + Pages needs a paid GitHub plan |
| CI/CD | GitHub Actions | Free for public repos | £0 | Private repos get a monthly minutes allowance; heavy e2e runs count against it |
| Domain `suggestionsblog.co.uk` | Existing registrar | Existing | Owner's existing renewal | Not changed by this project |
| Analytics | None live | | £0 | Self-hosted worker or Cloudflare Web Analytics are free; Plausible is paid |

## Proposed stack (needs approval, B1): expected £0 at current traffic

Limits quoted from official pages on 14–15 December 2026. Re-check before relying on them.

| Need | Service | Free allowance | Paid step | Source |
| --- | --- | --- | --- | --- |
| Static hosting, both sites | Cloudflare Pages / Workers static assets | Static asset requests free and unlimited | | [Workers pricing](https://developers.cloudflare.com/workers/platform/pricing/) |
| API and admin Workers | Cloudflare Workers | 100,000 requests/day, 10 ms CPU per invocation | Workers Paid from US$5/month per account | [Workers pricing](https://developers.cloudflare.com/workers/platform/pricing/) |
| Leads, clicks, orders, analytics | Cloudflare D1 | 5 million rows read/day, 100,000 rows written/day, 5 GB total, 10 databases. On Free, queries fail after the daily limit until 00:00 UTC | Included in Workers Paid with higher limits | [D1 pricing](https://developers.cloudflare.com/d1/platform/pricing/) |
| Alternative database (not recommended, D35) | Supabase | 500 MB database, 50,000 MAU, 5 GB egress, 1 GB storage, 2 active projects; **paused after 1 week of inactivity** | Pro from US$25/month | [Supabase pricing](https://supabase.com/pricing) |
| Admin authentication | Cloudflare Access (Zero Trust) | Free tier for small teams | | Verify seat limit before Phase 6 |
| Spam protection | Cloudflare Turnstile | Free | | Verify before Phase 3 |
| Local AI | Ollama on owner's PC | £0 (electricity only) | | 4 GB VRAM: 3–4B quantised models on GPU; 7–8B models mostly on CPU, slow |
| Paid AI APIs | Claude / OpenAI / Gemini | None assumed | Pay per token | Off by default; budget = 0 until set |

## One-off and future costs (owner decision, none committed)

| Item | When | Notes |
| --- | --- | --- |
| Inclusive Inventions domain | Phase 3 | Prices for .com, .co.uk, .ai, .tech, .io to be researched; .ai and .io are usually much dearer to renew |
| Stripe | Phase 4 | No monthly fee; per-transaction fees from Stripe's UK pricing page, to be quoted at Phase 4 |
| Email mailboxes | Phase 7 | Cloudflare Email Routing (forwarding only) is free; sending from the domain needs a provider |
| GitHub paid plan | Only if repos must be private while still on GitHub Pages | Avoided by moving hosting to Cloudflare |
| Legal review of policies | Before payments / lead storage | Professional fee |

## Thresholds that would trigger spend

- More than ~100,000 API Worker requests a day (well beyond current traffic): Workers Paid, US$5/month.
- Paid AI use: only after the owner sets a monthly budget in the automation config.
