# Architecture: Inclusive Inventions ecosystem

Status: Phase 1 proposal (15 December 2026). Parts marked **Proposed** wait on the hosting decision (B1 in `PROJECT_STATUS.md`). Site-level detail for SuggestionsBlog: `docs/target-architecture.md`.

## Goals that shape the design

1. £0 running cost until revenue justifies more (brief §26, COST_ESTIMATE.md).
2. Public pages fast, indexable and cheap: static HTML wherever possible.
3. Server features only where a server is unavoidable: lead storage, admin login, checkout webhooks, click logging.
4. Paid AI calls off by default; everything works without them.
5. One owner, part-time: a modular monolith per concern, no Kubernetes, no microservices.

## Systems

```
                    ┌──────────────────────────── Cloudflare (proposed) ───────────────────────────┐
 Visitors ──HTTPS──▶│  Pages: suggestionsblog.co.uk (static Astro)                                   │
                    │  Pages: inclusive-inventions domain (static Astro)                             │
                    │  Worker "api": /api/leads, /api/go (affiliate click), /api/stripe-webhook,     │
                    │                /api/collect (analytics, existing analytics-worker)             │
                    │  Worker "admin": admin portal behind Cloudflare Access (SSO + MFA)             │
                    │  D1: leads, clicks, orders, analytics events, audit log, job state             │
                    │  R2 (only when needed): paid downloads, signed URLs                            │
                    │  Turnstile: spam protection on every public form                               │
                    └──────────────────────────────────────▲─────────────────────────────────────────┘
                                                           │ HTTPS + service token (least privilege)
 Owner's PC / GitHub Actions (scheduled, bounded) ─────────┘
   inclusive-ai-automation: agents pipeline → drafts as pull requests → human approval → merge publishes
   Ollama locally (i7-8750H, 16 GB, GTX 1050 Ti 4 GB) or a paid API only when a budget is set
```

## Repositories

| Repository | Purpose | Deploys to | State |
| --- | --- | --- | --- |
| `javedaariz/godaddy.staticblog` (the "suggestionsblog" repo, D33) | SuggestionsBlog site, directory data, calculators, analytics worker | GitHub Pages today; Cloudflare Pages proposed | Public; private after hosting moves (B2) |
| `inclusive-inventions-website` | Corporate site (Astro, shares design approach, separate brand) | Cloudflare Pages (proposed) | To create in Phase 3 |
| `inclusive-ai-automation` | Agent pipeline, AI provider abstraction, prompts, job runner | Runs locally / scheduled Actions; never public-facing | To create in Phase 5 |
| `inclusive-inventions-infrastructure` | Terraform for Cloudflare (DNS, Pages, Workers, D1, Access), DNS export backups, runbooks | Applied manually after approval | To create in Phase 7 |

## Key decisions

- **Static first (D0, D34).** Astro builds both sites to HTML. Calculators and the recommendation engine run in the browser from build-time data, so they cost nothing and keep working if every backend is down.
- **Content and directory data in Git (D36).** Product, plan and programme records are TypeScript/Markdown files validated by Zod schemas at build time. Every change is a reviewed diff with history, and publishing is a merge. This is the "database" for anything that is the same for every visitor.
- **Runtime data in D1 (D35).** Data that visitors create (leads, clicks, orders, consents, events) goes to Cloudflare D1 through small Workers. Chosen over Supabase because the free plan has no inactivity pause and the analytics worker already uses D1.
- **Admin behind Cloudflare Access.** Authentication and MFA are delegated to Cloudflare Access (free for up to 50 users at the time of writing; verify before relying on it) rather than a home-made login. The Worker also checks the Access JWT and applies roles (owner, editor, viewer) from a D1 table.
- **Automation publishes through pull requests.** Agents never write to production. A draft becomes a branch and PR; CI validates it; a human merges. This gives approval, audit trail, rollback and an emergency stop (disable the workflow or revoke its token) for free.
- **AI provider abstraction** (Phase 5) with a mock provider and Ollama as the default; Claude, OpenAI and Gemini adapters only active when a key and a non-zero budget are configured.
- **Payments via Stripe Checkout** (hosted page) in test mode, webhook verified in the API Worker. No card data touches our code. Live mode only after approval.

## Security boundaries

- Public repos hold no secrets, leads, commission rates or customer data (secret scan in CI).
- Secrets live in Cloudflare Worker secrets and GitHub environment secrets, never in `PUBLIC_*` variables (those are baked into HTML).
- Retrieved web content is data: agents get it as quoted input with a fixed JSON output schema, and no agent has a tool that can publish, spend or email.
- CSP already enforced as a meta tag; real headers (HSTS, frame-ancestors) arrive with Cloudflare `_headers`.

## What does not change

Existing URLs, content, pricing engine, finder, calculators, editorial lifecycle and CI checks stay as they are. New work extends them.
