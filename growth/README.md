# Growth workspace

Research, planning and reporting for SuggestionsBlog's organic growth. Nothing in this folder is built into the site.

**Note (17 Dec 2026):** the Day 1 brief asked to read `CLAUDE.md` and existing growth-management instructions. No `CLAUDE.md` and no growth folder existed on any branch of this repository, so the rules below are taken from the existing strategy documents: `SEO_STRATEGY.md`, `AI_SEARCH_OPTIMISATION.md`, `docs/content-calendar.md`, `docs/AFFILIATE_ONBOARDING.md`, `docs/monetisation-strategy.md` and the editorial policy. If the owner keeps a `CLAUDE.md` locally, commit it so future runs follow it.

## Folders

| Folder | Contents |
| --- | --- |
| `research/` | Dated market-intelligence reports (`YYYY-MM-DD-market-intelligence.md`) |
| `competitors/` | Dated competitor gap analyses |
| `analytics/` | `current-performance.md`: Search Console and analytics findings, or export instructions when no data is available |
| `inventory/` | Content inventory and per-URL CSV snapshots |
| `backlog/` | Opportunity backlog with scores |
| `calendar/` | Weekly content calendar |
| `reports/` | Daily implementation reports |

The **affiliate programme register with commission terms is private** and is kept outside this public repository (project shared files: `growth/private/affiliate-programme-register.md`). The public-safe registry stays in `src/data/affiliate.ts` and `docs/AFFILIATE_ONBOARDING.md`.

## Standing rules

1. Do not invent data: no search volumes, rankings, traffic or prices without a cited, dated source.
2. An issue is "confirmed" only when reproduced or backed by evidence; otherwise "suspected".
3. Improve an existing page before proposing a new one for the same intent.
4. Never copy competitor text; build original angles (first-year cost, worked examples, UK specifics, privacy).
5. No publishing or deploying without the owner's approval. Merging to `main` deploys.
6. Never store commission rates, payout terms or credentials in this repository.

## Opportunity scoring method

Formalises `SEO_STRATEGY.md` §3 ("commercial intent × ability to add original value × monetisation route; volume only as a tiebreaker once Search Console data exists").

| Factor | 1 | 3 | 5 |
| --- | --- | --- | --- |
| **I: Commercial intent** | Informational, no product decision | Researching options | Ready to choose or buy (best/vs/pricing) |
| **V: Original value we can add** | Same as competitors | Some original data or angle | Verified UK prices + calculator/first-year cost + gap competitors leave |
| **M: Monetisation route** | None | Indirect (service lead, newsletter) | Active, UK-eligible affiliate or own service directly relevant |
| **E: Evidence confidence** (multiplier) | 0.6 weak (assumption) | 0.8 moderate (SERP/competitor/seasonal evidence) | 1.0 strong (official deadline, Search Console data) |

**Score = I × V × M × E** (max 125). Bands: **P1 ≥ 60**, **P2 40–59**, **P3 < 40**. Effort (S ≤ 0.5 day, M 1–2 days, L 3+ days or needs hands-on testing) decides order within a band and weekly capacity. Time-limited opportunities (deadlines) may jump a band, which is noted.
